import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { UnitSystem } from '../utils/utci';
import type { ActivityProfile } from '../utils/recommendation';
import {
	applyThresholdUpdate,
	clampSensitivity,
	clampUmbrellaProb,
	defaultPreferences,
	isValidTime,
	resetThresholdsPreservingDelivery,
	sanitizePreferences,
	THRESHOLD_BOUNDS_C,
	type Preferences,
	type ThresholdKey
} from '../utils/preferences-model';

export {
	applyThresholdUpdate,
	defaultPreferences,
	resetThresholdsPreservingDelivery,
	sanitizePreferences,
	THRESHOLD_BOUNDS_C,
	type Preferences,
	type ThresholdKey
};

function loadInitialPreferences(): Preferences {
	if (!browser) return { ...defaultPreferences };
	try {
		const raw = window.localStorage.getItem('wearcast-prefs');
		if (!raw) return { ...defaultPreferences };
		return sanitizePreferences(JSON.parse(raw));
	} catch {
		return { ...defaultPreferences };
	}
}

export const preferences = writable<Preferences>(loadInitialPreferences());

export function updateThreshold(key: ThresholdKey, celsiusValue: number) {
	preferences.update((prefs) => applyThresholdUpdate(prefs, key, celsiusValue));
}

export function setUnitSystem(unitSystem: UnitSystem) {
	preferences.update((prefs) => (prefs.unitSystem === unitSystem ? prefs : { ...prefs, unitSystem }));
}

export function setActivityProfile(activityProfile: ActivityProfile) {
	preferences.update((prefs) =>
		prefs.activityProfile === activityProfile ? prefs : { ...prefs, activityProfile }
	);
}

export function setNotificationsEnabled(notificationsEnabled: boolean) {
	preferences.update((prefs) =>
		prefs.notificationsEnabled === notificationsEnabled
			? prefs
			: { ...prefs, notificationsEnabled }
	);
}

export function setNotificationTime(rawTime: string) {
	if (!isValidTime(rawTime)) return;
	preferences.update((prefs) =>
		prefs.notificationTime === rawTime ? prefs : { ...prefs, notificationTime: rawTime }
	);
}

export function setUmbrellaProb(rawProb: number) {
	const umbrellaProb = clampUmbrellaProb(rawProb);
	preferences.update((prefs) =>
		prefs.umbrellaProb === umbrellaProb ? prefs : { ...prefs, umbrellaProb }
	);
}

export function setSensitivity(rawCelsius: number) {
	const sensitivity = clampSensitivity(rawCelsius);
	preferences.update((prefs) =>
		prefs.sensitivity === sensitivity ? prefs : { ...prefs, sensitivity }
	);
}

/**
 * Nudges sensitivity by `deltaCelsius`, clamped to [-5, +5]°C.
 * Returns `{ changed, value }` so UI feedback can indicate when a limit is reached.
 */
export function nudgeSensitivity(deltaCelsius: number): { changed: boolean; value: number } {
	let result = { changed: false, value: 0 };
	preferences.update((prefs) => {
		const next = clampSensitivity(Math.round((prefs.sensitivity + deltaCelsius) * 2) / 2);
		result = { changed: next !== prefs.sensitivity, value: next };
		return next === prefs.sensitivity ? prefs : { ...prefs, sensitivity: next };
	});
	return result;
}

export function resetPreferences() {
	preferences.update((prefs) => resetThresholdsPreservingDelivery(prefs));
}

if (browser) {
	preferences.subscribe((value) => {
		try {
			window.localStorage.setItem('wearcast-prefs', JSON.stringify(value));
		} catch {
			// Ignore storage quota errors
		}
	});
}
