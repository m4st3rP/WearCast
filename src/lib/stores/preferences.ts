import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { ActivityProfile } from '../utils/recommendation';

export interface Preferences {
	shortsTemp: number; // UTCI threshold for shorts
	sweaterTemp: number; // UTCI threshold for sweater/hoodie
	jacketTemp: number; // UTCI threshold for light jacket
	heavyJacketTemp: number; // UTCI threshold for heavy jacket
	accessoriesTemp: number; // UTCI threshold for gloves/hats
	umbrellaProb: number; // recommend umbrella if precipitation prob >=
	notificationsEnabled: boolean;
	notificationTime: string; // HH:mm format
	unitSystem: 'metric' | 'imperial';
	sensitivity: number; // -5 to +5 °C offset (positive = feels colder)
	activityProfile: ActivityProfile;
}

export type ThresholdKey =
	| 'shortsTemp'
	| 'sweaterTemp'
	| 'jacketTemp'
	| 'heavyJacketTemp'
	| 'accessoriesTemp';

export const defaultPreferences: Preferences = {
	shortsTemp: 22,
	sweaterTemp: 19,
	jacketTemp: 14,
	heavyJacketTemp: 4,
	accessoriesTemp: 0,
	umbrellaProb: 40,
	notificationsEnabled: true,
	notificationTime: '07:00',
	unitSystem: 'metric',
	sensitivity: 0,
	activityProfile: 'casual'
};

function loadInitialPreferences(): Preferences {
	if (!browser) return { ...defaultPreferences };
	try {
		const raw = window.localStorage.getItem('wearcast-prefs');
		if (!raw) return { ...defaultPreferences };
		const parsed = JSON.parse(raw);
		return {
			shortsTemp:
				typeof parsed?.shortsTemp === 'number' ? parsed.shortsTemp : defaultPreferences.shortsTemp,
			sweaterTemp:
				typeof parsed?.sweaterTemp === 'number' ? parsed.sweaterTemp : defaultPreferences.sweaterTemp,
			jacketTemp:
				typeof parsed?.jacketTemp === 'number' ? parsed.jacketTemp : defaultPreferences.jacketTemp,
			heavyJacketTemp:
				typeof parsed?.heavyJacketTemp === 'number'
					? parsed.heavyJacketTemp
					: defaultPreferences.heavyJacketTemp,
			accessoriesTemp:
				typeof parsed?.accessoriesTemp === 'number'
					? parsed.accessoriesTemp
					: defaultPreferences.accessoriesTemp,
			umbrellaProb:
				typeof parsed?.umbrellaProb === 'number'
					? parsed.umbrellaProb
					: defaultPreferences.umbrellaProb,
			notificationsEnabled:
				typeof parsed?.notificationsEnabled === 'boolean'
					? parsed.notificationsEnabled
					: defaultPreferences.notificationsEnabled,
			notificationTime:
				typeof parsed?.notificationTime === 'string'
					? parsed.notificationTime
					: defaultPreferences.notificationTime,
			unitSystem: parsed?.unitSystem === 'imperial' ? 'imperial' : 'metric',
			sensitivity:
				typeof parsed?.sensitivity === 'number' ? parsed.sensitivity : defaultPreferences.sensitivity,
			activityProfile:
				parsed?.activityProfile === 'commute' || parsed?.activityProfile === 'active'
					? parsed.activityProfile
					: 'casual'
		};
	} catch {
		return { ...defaultPreferences };
	}
}

export const preferences = writable<Preferences>(loadInitialPreferences());

/**
 * Updates a temperature threshold while gently keeping the layered top thresholds
 * monotonically ordered (heavyJacketTemp <= jacketTemp <= sweaterTemp) so sliders
 * never create dead zones.
 */
export function updateThreshold(key: ThresholdKey, value: number) {
	preferences.update((prefs) => {
		const next = { ...prefs, [key]: value };

		if (key === 'heavyJacketTemp') {
			if (next.jacketTemp < value) next.jacketTemp = value;
			if (next.sweaterTemp < next.jacketTemp) next.sweaterTemp = next.jacketTemp;
		} else if (key === 'jacketTemp') {
			if (next.heavyJacketTemp > value) next.heavyJacketTemp = value;
			if (next.sweaterTemp < value) next.sweaterTemp = value;
		} else if (key === 'sweaterTemp') {
			if (next.jacketTemp > value) next.jacketTemp = value;
			if (next.heavyJacketTemp > next.jacketTemp) next.heavyJacketTemp = next.jacketTemp;
		}

		return next;
	});
}

export function toggleUnitSystem() {
	preferences.update((prefs) => {
		const newSystem = prefs.unitSystem === 'metric' ? 'imperial' : 'metric';
		const toMetric = newSystem === 'metric';

		const convert = (temp: number) =>
			toMetric ? Math.round(((temp - 32) * 5) / 9) : Math.round((temp * 9) / 5 + 32);

		return {
			...prefs,
			unitSystem: newSystem,
			shortsTemp: convert(prefs.shortsTemp),
			sweaterTemp: convert(prefs.sweaterTemp),
			jacketTemp: convert(prefs.jacketTemp),
			heavyJacketTemp: convert(prefs.heavyJacketTemp),
			accessoriesTemp: convert(prefs.accessoriesTemp)
		};
	});
}

export function nudgeSensitivity(deltaCelsius: number) {
	preferences.update((prefs) => {
		const next = Math.max(-5, Math.min(5, Math.round((prefs.sensitivity + deltaCelsius) * 2) / 2));
		return { ...prefs, sensitivity: next };
	});
}

export function resetPreferences() {
	preferences.set({ ...defaultPreferences });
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
