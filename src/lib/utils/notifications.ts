import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { browser } from '$app/environment';
import { get, writable } from 'svelte/store';
import { preferences, type Preferences } from '../stores/preferences';
import { location } from '../stores/location';
import { isWeatherFresh, weather } from '../stores/weather';
import { fetchWeather } from './weather';
import {
	buildDailyNotificationSchedule,
	getCoveredUntilDate,
	type ScheduledOutfitNotification
} from './schedule';

const CHANNEL_ID = 'wearcast-daily';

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
		shortsTemp: number; // Canonical °C
		sweaterTemp: number; // Canonical °C
		jacketTemp: number; // Canonical °C
		heavyJacketTemp: number; // Canonical °C
		accessoriesTemp: number; // Canonical °C
		umbrellaProb: number;
		coveredUntilDate?: string;
	}): Promise<{ scheduled: boolean; nextRunHours?: number }>;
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

export async function refreshAndroidDiagnostics() {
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
				perm.display === 'granted' ? 'granted' : perm.display === 'denied' ? 'denied' : 'prompt',
			exactAlarmState,
			backgroundWorkerActive: workerScheduled,
			ignoringBatteryOptimizations
		}));
	} catch {
		// Ignore diagnostics errors
	}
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

function buildScheduleSignature(
	prefs: Preferences,
	lat: number | null,
	lon: number | null,
	name: string | null,
	fetchedAt: string | null
): string {
	return JSON.stringify([
		prefs.notificationsEnabled,
		prefs.notificationTime,
		prefs.unitSystem,
		prefs.sensitivity,
		prefs.activityProfile,
		prefs.shortsTemp,
		prefs.sweaterTemp,
		prefs.jacketTemp,
		prefs.heavyJacketTemp,
		prefs.accessoriesTemp,
		prefs.umbrellaProb,
		lat !== null ? lat.toFixed(3) : null,
		lon !== null ? lon.toFixed(3) : null,
		name,
		fetchedAt
	]);
}

let lastScheduledSignature = '';

export async function scheduleDailyNotification(options: { force?: boolean } = {}) {
	if (!browser) return;

	const prefs = get(preferences);
	const loc = get(location);
	const currentWeatherState = get(weather);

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

	const sig = buildScheduleSignature(
		prefs,
		loc.lat,
		loc.lon,
		loc.name,
		currentWeatherState.data?.fetchedAt ?? null
	);
	if (!options.force && sig === lastScheduledSignature) {
		return;
	}

	try {
		// Reuse fresh weather already fetched by weather store to avoid duplicate HTTP requests
		let forecastData = currentWeatherState.data;
		if (!forecastData || (!isWeatherFresh(forecastData) && options.force)) {
			// If weather store is already actively loading on startup, defer until weather store emits
			if (currentWeatherState.loading && !options.force) {
				return;
			}
			forecastData = await fetchWeather(loc.lat, loc.lon);
		}

		if (!forecastData) return;

		const scheduleItems = buildDailyNotificationSchedule(
			forecastData,
			prefs,
			prefs.notificationTime,
			loc.name
		);

		if (Capacitor.isNativePlatform()) {
			await ensureAndroidChannel();

			const pending = await LocalNotifications.getPending();
			if (pending.notifications.length > 0) {
				await LocalNotifications.cancel(pending);
			}

			const currentDiagnostics = get(notificationStatus);
			const allowExact =
				Capacitor.getPlatform() !== 'android' || currentDiagnostics.exactAlarmState === 'granted';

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

			// Sync Android background worker starting cleanly after the covered reminder date (Day 16+)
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
			forecastData.fetchedAt
		);

		notificationStatus.update((s) => ({
			...s,
			scheduledCount: scheduleItems.length,
			lastSyncedAt: new Date().toISOString(),
			upcoming: scheduleItems
		}));
	} catch {
		const fallbackWeather = get(weather).data;
		if (fallbackWeather) {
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

let lifecycleBound = false;

/**
 * Keeps the 14-day notification queue synced cleanly when fresh weather arrives,
 * location changes, or notification/threshold preferences settle.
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
		}, delayMs);
	};

	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') {
			refreshAndroidDiagnostics();
			debouncedReschedule(400);
		}
	});

	weather.subscribe((w) => {
		if (w.data && !w.loading) {
			debouncedReschedule(200);
		}
	});

	preferences.subscribe(() => {
		debouncedReschedule(800);
	});

	refreshAndroidDiagnostics();
}
