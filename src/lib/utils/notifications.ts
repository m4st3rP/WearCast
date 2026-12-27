import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { browser } from '$app/environment';
import { get, writable } from 'svelte/store';
import { preferences } from '../stores/preferences';
import { location } from '../stores/location';
import { isWeatherFresh, weather } from '../stores/weather';
import { fetchWeather } from './weather';
import {
	buildDailyNotificationSchedule,
	buildDayWeatherSlice,
	buildScheduleSignature,
	getCoveredUntilDate,
	isSchedulableForecastForLocation,
	parseNotificationTime,
	type ScheduledOutfitNotification
} from './schedule';
import { getRecommendation } from './recommendation';
import { resolveScheduleWindow } from './preferences-model';
import {
	displayTempFromCelsius,
	formatTempFromCelsius,
	getWeatherCodeInfo
} from './utci';

export { buildScheduleSignature, isSchedulableForecastForLocation };

const CHANNEL_ID = 'wearcast-daily';

export interface WidgetSnapshotPayload {
	cityName: string;
	conditionLabel: string;
	tops: string;
	bottoms: string;
	feltTempText: string;
	tempRangeText: string;
	alertText: string;
	updatedAt: string;
}

interface WearCastNativePlugin {
	syncBackgroundWorker(options: {
		enabled: boolean;
		lat: number;
		lon: number;
		locationName: string;
		notificationTime: string;
		unitSystem: 'metric' | 'imperial';
		sensitivity: number;
		activityProfile: string;
		schedulePreset?: string;
		customWindowStart?: number;
		customWindowEnd?: number;
		shortsTemp: number; // Canonical °C
		sweaterTemp: number; // Canonical °C
		jacketTemp: number; // Canonical °C
		heavyJacketTemp: number; // Canonical °C
		accessoriesTemp: number; // Canonical °C
		umbrellaProb: number;
		coveredUntilDate?: string;
	}): Promise<{ scheduled: boolean; nextRunHours?: number }>;
	syncWidgetData(options: WidgetSnapshotPayload): Promise<{ updated: boolean }>;
	openBatteryOptimizationSettings(): Promise<{ opened: boolean }>;
	openExactAlarmSettings(): Promise<{ opened: boolean }>;
	getReliabilityStatus(): Promise<{
		exactAlarmGranted: boolean;
		ignoringBatteryOptimizations: boolean;
		workerScheduled: boolean;
	}>;
}

const WearCastNative = registerPlugin<WearCastNativePlugin>('WearCastNative');

export interface NotificationDiagnostics {
	platform: 'android' | 'ios' | 'web';
	permissionState: 'granted' | 'denied' | 'prompt' | 'unsupported';
	exactAlarmState: 'granted' | 'denied' | 'unknown';
	backgroundWorkerActive: boolean;
	ignoringBatteryOptimizations: boolean | null;
	scheduledCount: number;
	lastSyncedAt: string | null;
	upcoming: ScheduledOutfitNotification[];
}

export const notificationStatus = writable<NotificationDiagnostics>({
	platform: Capacitor.isNativePlatform()
		? (Capacitor.getPlatform() as 'android' | 'ios')
		: 'web',
	permissionState: 'prompt',
	exactAlarmState: 'unknown',
	backgroundWorkerActive: false,
	ignoringBatteryOptimizations: null,
	scheduledCount: 0,
	lastSyncedAt: null,
	upcoming: []
});

async function ensureAndroidChannel() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
	try {
		await LocalNotifications.createChannel({
			id: CHANNEL_ID,
			name: 'Daily Outfit Recommendations',
			description: 'Morning outfit suggestions tailored to your local UTCI forecast.',
			importance: 4,
			visibility: 1,
			vibration: true,
			lights: true
		});
	} catch {
		// Channel creation may fail on unsupported WebViews; continue gracefully
	}
}

export async function requestNotificationPermission(): Promise<
	'granted' | 'denied' | 'prompt' | 'unsupported'
> {
	if (!browser) return 'unsupported';

	if (Capacitor.isNativePlatform()) {
		await ensureAndroidChannel();
		const status = await LocalNotifications.checkPermissions();
		if (status.display === 'prompt' || status.display === 'prompt-with-rationale') {
			const requested = await LocalNotifications.requestPermissions();
			const state = requested.display === 'granted' ? 'granted' : 'denied';
			notificationStatus.update((s) => ({ ...s, permissionState: state }));
			return state;
		}
		const state = status.display === 'granted' ? 'granted' : 'denied';
		notificationStatus.update((s) => ({ ...s, permissionState: state }));
		return state;
	}

	if ('Notification' in window) {
		if (Notification.permission === 'default') {
			try {
				const perm = await Notification.requestPermission();
				const state = perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'prompt';
				notificationStatus.update((s) => ({ ...s, permissionState: state }));
				return state;
			} catch {
				return 'prompt';
			}
		}
		const state = Notification.permission === 'granted' ? 'granted' : 'denied';
		notificationStatus.update((s) => ({ ...s, permissionState: state }));
		return state;
	}

	notificationStatus.update((s) => ({ ...s, permissionState: 'unsupported' }));
	return 'unsupported';
}

let diagnosticsPromise: Promise<void> | null = null;

export async function refreshAndroidDiagnostics(): Promise<void> {
	if (!browser) return;

	if (!Capacitor.isNativePlatform()) {
		const perm =
			'Notification' in window
				? Notification.permission === 'granted'
					? 'granted'
					: Notification.permission === 'denied'
						? 'denied'
						: 'prompt'
				: 'unsupported';
		notificationStatus.update((s) => ({
			...s,
			platform: 'web',
			permissionState: perm
		}));
		return;
	}

	const task = (async () => {
		try {
			const perm = await LocalNotifications.checkPermissions();
			let exactAlarmState: 'granted' | 'denied' | 'unknown' = 'unknown';

			if (
				Capacitor.getPlatform() === 'android' &&
				typeof LocalNotifications.checkExactNotificationSetting === 'function'
			) {
				try {
					const exact = await LocalNotifications.checkExactNotificationSetting();
					exactAlarmState = exact.exact_alarm === 'granted' ? 'granted' : 'denied';
				} catch {
					exactAlarmState = 'unknown';
				}
			}

			let workerScheduled = false;
			let ignoringBatteryOptimizations: boolean | null = null;
			if (Capacitor.getPlatform() === 'android') {
				try {
					const nativeStatus = await WearCastNative.getReliabilityStatus();
					workerScheduled = nativeStatus.workerScheduled;
					ignoringBatteryOptimizations = nativeStatus.ignoringBatteryOptimizations;
					exactAlarmState = nativeStatus.exactAlarmGranted ? 'granted' : 'denied';
				} catch {
					// Native bridge only exists inside compiled Android APK
				}
			}

			notificationStatus.update((s) => ({
				...s,
				platform: Capacitor.getPlatform() as 'android' | 'ios',
				permissionState:
					perm.display === 'granted'
						? 'granted'
						: perm.display === 'denied'
							? 'denied'
							: 'prompt',
				exactAlarmState,
				backgroundWorkerActive: workerScheduled,
				ignoringBatteryOptimizations
			}));
		} catch {
			// Ignore diagnostics errors
		}
	})();

	diagnosticsPromise = task;
	await task;
}

export async function openAndroidBatterySettings(): Promise<boolean> {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return false;
	try {
		const res = await WearCastNative.openBatteryOptimizationSettings();
		return Boolean(res.opened);
	} catch {
		return false;
	}
}

export async function openAndroidExactAlarmSettings(): Promise<boolean> {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return false;
	try {
		const res = await WearCastNative.openExactAlarmSettings();
		return Boolean(res.opened);
	} catch {
		return false;
	}
}


let lastScheduledSignature = '';
let scheduleGeneration = 0;
let activeScheduleRun: Promise<void> | null = null;
let queuedForceOption: boolean | null = null;

async function runScheduleDailyNotification(options: { force?: boolean } = {}) {
	if (!browser) return;

	const runGen = ++scheduleGeneration;

	// Ensure Android exact-alarm diagnostics resolve before the first native scheduling pass
	if (Capacitor.isNativePlatform()) {
		if (!diagnosticsPromise && get(notificationStatus).exactAlarmState === 'unknown') {
			await refreshAndroidDiagnostics();
		} else if (diagnosticsPromise) {
			await diagnosticsPromise;
		}
		if (runGen !== scheduleGeneration) return;
	}

	const prefs = get(preferences);
	const loc = get(location);
	const currentWeatherState = get(weather);
	const currentDiagnostics = get(notificationStatus);

	if (!prefs.notificationsEnabled || loc.lat === null || loc.lon === null) {
		lastScheduledSignature = '';
		if (Capacitor.isNativePlatform()) {
			try {
				const pending = await LocalNotifications.getPending();
				if (pending.notifications.length > 0) {
					await LocalNotifications.cancel(pending);
				}
				if (Capacitor.getPlatform() === 'android') {
					await WearCastNative.syncBackgroundWorker({
						enabled: false,
						lat: loc.lat ?? 0,
						lon: loc.lon ?? 0,
						locationName: loc.name ?? '',
						notificationTime: prefs.notificationTime,
						unitSystem: prefs.unitSystem,
						sensitivity: prefs.sensitivity,
						activityProfile: prefs.activityProfile,
						schedulePreset: prefs.schedulePreset,
						customWindowStart: prefs.customWindowStart,
						customWindowEnd: prefs.customWindowEnd,
						shortsTemp: prefs.shortsTemp,
						sweaterTemp: prefs.sweaterTemp,
						jacketTemp: prefs.jacketTemp,
						heavyJacketTemp: prefs.heavyJacketTemp,
						accessoriesTemp: prefs.accessoriesTemp,
						umbrellaProb: prefs.umbrellaProb
					});
				}
			} catch {
				// Ignore cleanup errors when native bridge isn't present
			}
		}

		notificationStatus.update((s) => ({
			...s,
			backgroundWorkerActive: false,
			scheduledCount: 0,
			upcoming: []
		}));
		return;
	}

	const matchingCurrentData = isSchedulableForecastForLocation(currentWeatherState.data, loc)
		? currentWeatherState.data
		: null;

	// Never overwrite real scheduled alarms with fabricated seasonal estimates
	if (currentWeatherState.data?.isOfflineFallback && !options.force) {
		return;
	}

	const sig = buildScheduleSignature(
		prefs,
		loc.lat,
		loc.lon,
		loc.name,
		matchingCurrentData?.fetchedAt ?? null,
		currentDiagnostics.exactAlarmState
	);
	if (!options.force && matchingCurrentData && sig === lastScheduledSignature) {
		return;
	}

	try {
		let forecastData = matchingCurrentData;
		if (!forecastData || (!isWeatherFresh(forecastData) && options.force)) {
			// If weather store is actively loading for this city, defer until it emits
			if (currentWeatherState.loading && !options.force) {
				return;
			}
			forecastData = await fetchWeather(loc.lat, loc.lon);
			if (runGen !== scheduleGeneration) return;
		}

		if (!isSchedulableForecastForLocation(forecastData, loc)) return;

		const scheduleItems = buildDailyNotificationSchedule(
			forecastData,
			prefs,
			prefs.notificationTime,
			loc.name
		);

		if (Capacitor.isNativePlatform()) {
			await ensureAndroidChannel();
			if (runGen !== scheduleGeneration) return;

			const pending = await LocalNotifications.getPending();
			if (pending.notifications.length > 0) {
				await LocalNotifications.cancel(pending);
			}

			const latestDiagnostics = get(notificationStatus);
			const allowExact =
				Capacitor.getPlatform() !== 'android' || latestDiagnostics.exactAlarmState === 'granted';

			if (scheduleItems.length > 0) {
				try {
					await LocalNotifications.schedule({
						notifications: scheduleItems.map((item) => ({
							id: item.id,
							title: item.title,
							body: item.body,
							channelId: CHANNEL_ID,
							schedule: {
								at: item.scheduledAt,
								allowWhileIdle: allowExact
							}
						}))
					});
				} catch {
					// Fallback without allowWhileIdle if exact alarms are restricted on Android 14+
					await LocalNotifications.schedule({
						notifications: scheduleItems.map((item) => ({
							id: item.id,
							title: item.title,
							body: item.body,
							channelId: CHANNEL_ID,
							schedule: {
								at: item.scheduledAt,
								allowWhileIdle: false
							}
						}))
					});
				}
			}

			// Sync Android daily morning background worker (deduplicates with Capacitor's offline 14-day fallback)
			if (Capacitor.getPlatform() === 'android') {
				try {
					const coveredUntilDate = getCoveredUntilDate(scheduleItems);
					const workerResult = await WearCastNative.syncBackgroundWorker({
						enabled: true,
						lat: loc.lat,
						lon: loc.lon,
						locationName: loc.name ?? 'Your Location',
						notificationTime: prefs.notificationTime,
						unitSystem: prefs.unitSystem,
						sensitivity: prefs.sensitivity,
						activityProfile: prefs.activityProfile,
						schedulePreset: prefs.schedulePreset,
						customWindowStart: prefs.customWindowStart,
						customWindowEnd: prefs.customWindowEnd,
						shortsTemp: prefs.shortsTemp,
						sweaterTemp: prefs.sweaterTemp,
						jacketTemp: prefs.jacketTemp,
						heavyJacketTemp: prefs.heavyJacketTemp,
						accessoriesTemp: prefs.accessoriesTemp,
						umbrellaProb: prefs.umbrellaProb,
						coveredUntilDate
					});
					notificationStatus.update((s) => ({
						...s,
						backgroundWorkerActive: Boolean(workerResult?.scheduled)
					}));
				} catch {
					// Fallback silently when running outside compiled APK
				}
			}
		}

		lastScheduledSignature = buildScheduleSignature(
			prefs,
			loc.lat,
			loc.lon,
			loc.name,
			forecastData.fetchedAt,
			get(notificationStatus).exactAlarmState
		);

		notificationStatus.update((s) => ({
			...s,
			scheduledCount: scheduleItems.length,
			lastSyncedAt: new Date().toISOString(),
			upcoming: scheduleItems
		}));
	} catch {
		const fallbackWeather = get(weather).data;
		if (isSchedulableForecastForLocation(fallbackWeather, loc)) {
			const scheduleItems = buildDailyNotificationSchedule(
				fallbackWeather,
				prefs,
				prefs.notificationTime,
				loc.name
			);
			notificationStatus.update((s) => ({
				...s,
				scheduledCount: scheduleItems.length,
				lastSyncedAt: new Date().toISOString(),
				upcoming: scheduleItems
			}));
		}
	}
}

/**
 * Single-flight serialized entry point so concurrent triggers (visibility, weather,
 * preferences, manual sync) never interleave cancel() and schedule() operations.
 */
export async function scheduleDailyNotification(options: { force?: boolean } = {}): Promise<void> {
	if (!browser) return;

	if (activeScheduleRun) {
		queuedForceOption = Boolean(queuedForceOption || options.force);
		return activeScheduleRun;
	}

	activeScheduleRun = (async () => {
		let nextForce = Boolean(options.force);
		while (true) {
			queuedForceOption = null;
			await runScheduleDailyNotification({ force: nextForce });
			if (queuedForceOption === null) break;
			nextForce = queuedForceOption;
		}
	})().finally(() => {
		activeScheduleRun = null;
	});

	return activeScheduleRun;
}

export async function sendTestNotification(): Promise<{ sent: boolean; message: string }> {
	if (!browser) return { sent: false, message: 'Notifications are unavailable here.' };

	const status = get(notificationStatus);
	const nextItem = status.upcoming[0];
	const title = nextItem?.title ?? 'WearCast Test Alert';
	const body =
		nextItem?.body ??
		'Sweater & Light Jacket with long pants. Your daily WearCast notifications are working.';

	if (Capacitor.isNativePlatform()) {
		const perm = await requestNotificationPermission();
		if (perm !== 'granted') {
			return { sent: false, message: 'Notification permission is blocked in Android settings.' };
		}
		await ensureAndroidChannel();
		await LocalNotifications.schedule({
			notifications: [
				{
					id: 9999,
					title,
					body,
					channelId: CHANNEL_ID,
					schedule: { at: new Date(Date.now() + 1500), allowWhileIdle: true }
				}
			]
		});
		return { sent: true, message: 'Test notification scheduled to arrive in 2 seconds.' };
	}

	if ('Notification' in window) {
		const perm = await requestNotificationPermission();
		if (perm === 'granted') {
			try {
				new Notification(title, { body });
				return { sent: true, message: 'Browser test notification sent.' };
			} catch {
				return {
					sent: true,
					message: `Preview ready: "${title}" — ${body}`
				};
			}
		}
		return {
			sent: false,
			message:
				'Browser notification permission was denied. You can still inspect the full 14-day queue below.'
		};
	}

	return {
		sent: false,
		message: 'This browser does not support native Web Notifications.'
	};
}

/**
 * Pushes today's computed outfit snapshot to the Android Home Screen Widget.
 * Safe no-op on web or non-Android runtimes.
 */
export async function syncAndroidWidgetSnapshot(): Promise<void> {
	if (!browser || !Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;

	const currentWeather = get(weather).data;
	const loc = get(location);
	const prefs = get(preferences);
	if (!currentWeather || !loc.name) return;

	try {
		const { hours } = parseNotificationTime(prefs.notificationTime);
		const customWin =
			prefs.schedulePreset !== 'now' ? resolveScheduleWindow(prefs) : null;
		const slice = customWin
			? buildDayWeatherSlice(currentWeather, currentWeather.currentDate, hours, customWin)
			: null;
		const rec = slice
			? getRecommendation(slice, prefs, undefined, 'day')
			: getRecommendation(currentWeather, prefs, undefined, 'current');

		const unitSym = prefs.unitSystem === 'metric' ? '°C' : '°F';
		const minDisp = displayTempFromCelsius(currentWeather.daily.tempMin, prefs.unitSystem);
		const maxDisp = displayTempFromCelsius(currentWeather.daily.tempMax, prefs.unitSystem);
		const tempRangeText = `${minDisp}–${maxDisp}${unitSym}`;
		const feltTempText = `Feels ${formatTempFromCelsius(rec.perceivedUtciC, prefs.unitSystem)}`;
		const conditionLabel = getWeatherCodeInfo(
			currentWeather.current.weatherCode,
			currentWeather.current.isDay
		).label;

		const alertText = rec.isFreezingPrecip
			? 'Freezing rain — traction boots advised'
			: rec.isSnowing
				? `Snow ${rec.effectivePrecipProb}% · ${rec.footwear}`
				: rec.isRaining && rec.isUmbrellaUnsafeWind
					? 'Windy rain — hooded shell, skip umbrella'
					: rec.isRaining
						? `Rain ${rec.effectivePrecipProb}% · ${rec.footwear}`
						: rec.accessories.length > 0
							? `Bring: ${rec.accessories.join(', ')}`
							: rec.footwear;

		const now = new Date();
		const updatedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

		await WearCastNative.syncWidgetData({
			cityName: loc.name,
			conditionLabel,
			tops: rec.tops,
			bottoms: rec.bottoms,
			feltTempText,
			tempRangeText,
			alertText,
			updatedAt
		});
	} catch {
		// Widget bridge is only active inside the compiled Android APK
	}
}

let lifecycleBound = false;

/**
 * Keeps the 14-day notification queue and Android Home Screen Widget synced cleanly
 * when fresh weather arrives, location changes, or notification/threshold preferences settle.
 * Never prompts for permission on cold launch.
 */
export function initNotificationLifecycle() {
	if (!browser || lifecycleBound) return;
	lifecycleBound = true;

	let rescheduleTimer: ReturnType<typeof setTimeout> | null = null;
	const debouncedReschedule = (delayMs = 600) => {
		if (rescheduleTimer) clearTimeout(rescheduleTimer);
		rescheduleTimer = setTimeout(() => {
			scheduleDailyNotification();
			syncAndroidWidgetSnapshot();
		}, delayMs);
	};

	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') {
			refreshAndroidDiagnostics().then(() => debouncedReschedule(200));
		}
	});

	weather.subscribe((w) => {
		if (w.data && !w.loading && !w.data.isOfflineFallback) {
			debouncedReschedule(200);
		}
	});

	location.subscribe(() => {
		debouncedReschedule(400);
	});

	preferences.subscribe(() => {
		debouncedReschedule(800);
	});

	refreshAndroidDiagnostics();
}
