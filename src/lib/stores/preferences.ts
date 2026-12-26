import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { UnitSystem } from '../utils/utci';
import {
	applyThresholdUpdate,
	defaultPreferences,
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

export function toggleUnitSystem() {
	preferences.update((prefs) => ({
		...prefs,
		unitSystem: prefs.unitSystem === 'metric' ? 'imperial' : 'metric'
	}));
}

export function nudgeSensitivity(deltaCelsius: number) {
	preferences.update((prefs) => {
		const next = Math.max(-5, Math.min(5, Math.round((prefs.sensitivity + deltaCelsius) * 2) / 2));
		return { ...prefs, sensitivity: next };
	});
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
