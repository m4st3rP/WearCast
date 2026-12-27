import { writable, get } from 'svelte/store';
import { browser } from '$app/environment';
import type { UnitSystem } from '../utils/utci';
import type { ActivityProfile } from '../utils/recommendation';
import {
	applyThresholdUpdate,
	clampScheduleHours,
	clampSensitivity,
	clampUmbrellaProb,
	defaultPreferences,
	isValidTime,
	resetThresholdsPreservingDelivery,
	resolveScheduleWindow,
	sanitizePreferences,
	THRESHOLD_BOUNDS_C,
	type Preferences,
	type SchedulePreset,
	type ThresholdKey
} from '../utils/preferences-model';
import {
	appendCalibrationEntry,
	classifyConditionBucket,
	removeCalibrationEntry,
	sanitizeCalibrationLog,
	type CalibrationEntry,
	type CalibrationVerdict
} from '../utils/calibration';

export {
	applyThresholdUpdate,
	defaultPreferences,
	resetThresholdsPreservingDelivery,
	resolveScheduleWindow,
	sanitizePreferences,
	THRESHOLD_BOUNDS_C,
	type Preferences,
	type SchedulePreset,
	type ThresholdKey
};

const PREFS_STORAGE_KEY = 'wearcast-prefs';
const CALIBRATION_STORAGE_KEY = 'wearcast-calibration-log';

function loadInitialPreferences(): Preferences {
	if (!browser) return { ...defaultPreferences };
	try {
		const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
		if (!raw) return { ...defaultPreferences };
		return sanitizePreferences(JSON.parse(raw));
	} catch {
		return { ...defaultPreferences };
	}
}

function loadInitialCalibrationLog(): CalibrationEntry[] {
	if (!browser) return [];
	try {
		const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
		if (!raw) return [];
		return sanitizeCalibrationLog(JSON.parse(raw));
	} catch {
		return [];
	}
}

export const preferences = writable<Preferences>(loadInitialPreferences());
export const calibrationLog = writable<CalibrationEntry[]>(loadInitialCalibrationLog());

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

export function setSchedulePreset(schedulePreset: SchedulePreset) {
	preferences.update((prefs) =>
		prefs.schedulePreset === schedulePreset ? prefs : { ...prefs, schedulePreset }
	);
}

export function setCustomScheduleWindow(startHour: number, endHour: number) {
	const clamped = clampScheduleHours(startHour, endHour);
	preferences.update((prefs) => ({
		...prefs,
		schedulePreset: 'custom',
		customWindowStart: clamped.startHour,
		customWindowEnd: clamped.endHour
	}));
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
export function nudgeSensitivity(deltaCelsius: number): {
	changed: boolean;
	previous: number;
	value: number;
} {
	let result = { changed: false, previous: 0, value: 0 };
	preferences.update((prefs) => {
		const next = clampSensitivity(Math.round((prefs.sensitivity + deltaCelsius) * 2) / 2);
		result = { changed: next !== prefs.sensitivity, previous: prefs.sensitivity, value: next };
		return next === prefs.sensitivity ? prefs : { ...prefs, sensitivity: next };
	});
	return result;
}

/**
 * Records a comfort calibration verdict, nudges sensitivity when needed, and returns
 * the logged entry so the UI can offer an immediate one-click Undo.
 */
export function recordComfortFeedback(params: {
	verdict: CalibrationVerdict;
	deltaC: number;
	utciC: number;
	windKmh: number;
}): { changed: boolean; entry: CalibrationEntry } {
	const before = get(preferences).sensitivity;
	let changed = false;
	let after = before;

	if (params.deltaC !== 0) {
		const res = nudgeSensitivity(params.deltaC);
		changed = res.changed;
		after = res.value;
	}

	const entry: CalibrationEntry = {
		id: `cal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
		timestamp: new Date().toISOString(),
		verdict: params.verdict,
		deltaC: params.deltaC,
		previousSensitivity: before,
		newSensitivity: after,
		conditionBucket: classifyConditionBucket(params.utciC, params.windKmh),
		utciC: params.utciC,
		windKmh: params.windKmh
	};

	calibrationLog.update((log) => appendCalibrationEntry(log, entry));
	return { changed, entry };
}

/**
 * Undoes a specific calibration entry, restoring the prior sensitivity value.
 */
export function undoComfortFeedback(entry: CalibrationEntry) {
	setSensitivity(entry.previousSensitivity);
	calibrationLog.update((log) => removeCalibrationEntry(log, entry.id));
}

export function clearCalibrationLog() {
	calibrationLog.set([]);
}

export function resetPreferences() {
	preferences.update((prefs) => resetThresholdsPreservingDelivery(prefs));
}

if (browser) {
	preferences.subscribe((value) => {
		try {
			window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(value));
		} catch {
			// Ignore storage quota errors
		}
	});

	calibrationLog.subscribe((entries) => {
		try {
			window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(entries));
		} catch {
			// Ignore storage quota errors
		}
	});
}
