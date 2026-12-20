import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { browser } from '$app/environment';
import { get, writable } from 'svelte/store';
import { preferences } from '../stores/preferences';
import { location } from '../stores/location';
import { weather } from '../stores/weather';
import { fetchWeather } from './weather';
import {
	buildDailyNotificationSchedule,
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
		shortsTemp: number;
		sweaterTemp: number;
		jacketTemp: number;
		heavyJacketTemp: number;
		accessoriesTemp: number;
		umbrellaProb: number;
		coveredUntilDate?: string;
	}): Promise<{ scheduled: boolean; nextRunHours?: number }>;
	openBatteryOptimizationSettings(): Promise<{ opened: boolean }>;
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

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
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

		if (Capacitor.getPlatform() === 'android' && typeof LocalNotifications.checkExactNotificationSetting === 'function') {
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
				if (nativeStatus.exactAlarmGranted) exactAlarmState = 'granted';
			} catch {
				// Native bridge only exists inside compiled Android APK
			}
		}

		notificationStatus.update((s) => ({
			...s,
			platform: Capacitor.getPlatform() as 'android' | 'ios',
			permissionState: perm.display === 'granted' ? 'granted' : perm.display === 'denied' ? 'denied' : 'prompt',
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

export async function scheduleDailyNotification() {
	if (!browser) return;

	const prefs = get(preferences);
	const loc = get(location);

	if (!prefs.notificationsEnabled || loc.lat === null || loc.lon === null) {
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

	try {
		// Prefer already-loaded fresh weather for matching unit system, or fetch 14-day forecast
		const currentWeather = get(weather).data;
		const forecastData =
			currentWeather && !currentWeather.isOfflineFallback && currentWeather.unitSystem === prefs.unitSystem
				? currentWeather
				: await fetchWeather(loc.lat, loc.lon, prefs.unitSystem);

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

			if (scheduleItems.length > 0) {
				await LocalNotifications.schedule({
					notifications: scheduleItems.map((item) => ({
						id: item.id,
						title: item.title,
						body: item.body,
						channelId: CHANNEL_ID,
						schedule: {
							at: item.scheduledAt,
							allowWhileIdle: true
						}
					}))
				});
			}

			// Keep Android WorkManager daily worker synced so fresh weather keeps pushing
			// notifications indefinitely even if the user never opens the app for weeks.
			if (Capacitor.getPlatform() === 'android') {
				try {
					const forecastOnly = scheduleItems.filter((item) => !item.isRefreshReminder);
					const coveredUntilDate =
						forecastOnly.length > 0 ? forecastOnly[forecastOnly.length - 1].dateStr : '';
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

		notificationStatus.update((s) => ({
			...s,
			scheduledCount: scheduleItems.length,
			lastSyncedAt: new Date().toISOString(),
			upcoming: scheduleItems
		}));
	} catch {
		// Fallback to whatever weather data is in store so UI preview remains populated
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
		nextItem?.body ?? 'Sweater & Light Jacket with long pants. Your daily WearCast notifications are working.';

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
			message: 'Browser notification permission was denied. You can still inspect the full 14-day queue below.'
		};
	}

	return {
		sent: false,
		message: 'This browser does not support native Web Notifications.'
	};
}

let lifecycleBound = false;

/**
 * Keeps the 14-day notification queue topped up whenever the user returns to the app,
 * changes location, or adjusts clothing thresholds/notification time.
 */
export function initNotificationLifecycle() {
	if (!browser || lifecycleBound) return;
	lifecycleBound = true;

	let rescheduleTimer: ReturnType<typeof setTimeout> | null = null;
	const debouncedReschedule = () => {
		if (rescheduleTimer) clearTimeout(rescheduleTimer);
		rescheduleTimer = setTimeout(() => {
			scheduleDailyNotification();
		}, 450);
	};

	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') {
			refreshAndroidDiagnostics();
			debouncedReschedule();
		}
	});

	location.subscribe((loc) => {
		if (loc.lat !== null && loc.lon !== null) {
			debouncedReschedule();
		}
	});

	preferences.subscribe(() => {
		debouncedReschedule();
	});

	refreshAndroidDiagnostics();
}
