import type { ActivityProfile } from './recommendation';
import { fahrenheitToCelsius, round1, type UnitSystem } from './utci';

export type SchedulePreset = 'now' | 'commute' | 'workday' | 'evening' | 'custom';

export interface ScheduleWindow {
	preset: SchedulePreset;
	startHour: number; // 0..23
	endHour: number; // 1..23
	label: string;
	shortRange: string;
}

/**
 * All temperature thresholds and sensitivity are canonically stored in °C.
 * `unitSystem` is strictly a display/input formatting preference.
 */
export interface Preferences {
	schemaVersion: 2;
	shortsTemp: number; // °C
	sweaterTemp: number; // °C
	jacketTemp: number; // °C
	heavyJacketTemp: number; // °C
	accessoriesTemp: number; // °C
	umbrellaProb: number; // % (10..100)
	notificationsEnabled: boolean;
	notificationTime: string; // HH:mm
	unitSystem: UnitSystem;
	sensitivity: number; // °C (-5..+5; positive = feels colder)
	activityProfile: ActivityProfile;
	schedulePreset: SchedulePreset;
	customWindowStart: number; // 0..22
	customWindowEnd: number; // 1..23
}

export type ThresholdKey =
	| 'shortsTemp'
	| 'sweaterTemp'
	| 'jacketTemp'
	| 'heavyJacketTemp'
	| 'accessoriesTemp';

export const THRESHOLD_BOUNDS_C: Record<ThresholdKey, { min: number; max: number }> = {
	shortsTemp: { min: 10, max: 35 },
	sweaterTemp: { min: 10, max: 30 },
	jacketTemp: { min: 0, max: 25 },
	heavyJacketTemp: { min: -10, max: 15 },
	accessoriesTemp: { min: -20, max: 10 }
};

export const SCHEDULE_PRESETS: Record<
	Exclude<SchedulePreset, 'now' | 'custom'>,
	{ startHour: number; endHour: number; label: string }
> = {
	commute: { startHour: 7, endHour: 19, label: 'Commute' },
	workday: { startHour: 8, endHour: 18, label: 'Workday' },
	evening: { startHour: 17, endHour: 23, label: 'Evening' }
};

export const defaultPreferences: Preferences = {
	schemaVersion: 2,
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
	activityProfile: 'casual',
	schedulePreset: 'now',
	customWindowStart: 8,
	customWindowEnd: 18
};

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

export function isValidTime(value: unknown): value is string {
	return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function clampSensitivity(value: number): number {
	if (!Number.isFinite(value)) return defaultPreferences.sensitivity;
	return Math.round(clamp(value, -5, 5) * 10) / 10;
}

export function clampUmbrellaProb(value: number): number {
	if (!Number.isFinite(value)) return defaultPreferences.umbrellaProb;
	return Math.round(clamp(value, 10, 100) / 5) * 5;
}

export function clampScheduleHours(
	startRaw: number,
	endRaw: number
): { startHour: number; endHour: number } {
	const start = Number.isFinite(startRaw) ? Math.floor(clamp(startRaw, 0, 22)) : 8;
	const end = Number.isFinite(endRaw) ? Math.floor(clamp(endRaw, start + 1, 23)) : Math.max(start + 1, 18);
	return { startHour: start, endHour: end };
}

function padHour(h: number): string {
	return `${String(h).padStart(2, '0')}:00`;
}

/**
 * Resolves the active out-of-house schedule window for display and weather slicing.
 * For 'now', returns null (meaning live Now + 8h lookahead).
 */
export function resolveScheduleWindow(
	prefs: Pick<Preferences, 'schedulePreset' | 'customWindowStart' | 'customWindowEnd'>
): ScheduleWindow | null {
	if (prefs.schedulePreset === 'now') return null;
	if (prefs.schedulePreset === 'custom') {
		const { startHour, endHour } = clampScheduleHours(
			prefs.customWindowStart,
			prefs.customWindowEnd
		);
		return {
			preset: 'custom',
			startHour,
			endHour,
			label: 'Custom Window',
			shortRange: `${padHour(startHour)}–${padHour(endHour)}`
		};
	}
	const presetCfg = SCHEDULE_PRESETS[prefs.schedulePreset];
	return {
		preset: prefs.schedulePreset,
		startHour: presetCfg.startHour,
		endHour: presetCfg.endHour,
		label: presetCfg.label,
		shortRange: `${padHour(presetCfg.startHour)}–${padHour(presetCfg.endHour)}`
	};
}

/**
 * Enforces valid bounds, strict monotonic spacing (at least 1°C separation)
 * across layered top thresholds (heavyJacketTemp < jacketTemp < sweaterTemp),
 * and prevents contradictory heavy-coat + shorts overlaps (shortsTemp >= heavyJacketTemp + 2).
 */
export function applyThresholdUpdate(
	prefs: Preferences,
	key: ThresholdKey,
	rawCelsius: number
): Preferences {
	const bounds = THRESHOLD_BOUNDS_C[key];
	const clamped = round1(
		clamp(Number.isFinite(rawCelsius) ? rawCelsius : prefs[key], bounds.min, bounds.max)
	);
	const next: Preferences = { ...prefs, [key]: clamped };

	if (key === 'heavyJacketTemp') {
		if (next.jacketTemp < next.heavyJacketTemp + 1) {
			next.jacketTemp = round1(
				clamp(
					next.heavyJacketTemp + 1,
					THRESHOLD_BOUNDS_C.jacketTemp.min,
					THRESHOLD_BOUNDS_C.jacketTemp.max
				)
			);
		}
		if (next.sweaterTemp < next.jacketTemp + 1) {
			next.sweaterTemp = round1(
				clamp(
					next.jacketTemp + 1,
					THRESHOLD_BOUNDS_C.sweaterTemp.min,
					THRESHOLD_BOUNDS_C.sweaterTemp.max
				)
			);
		}
		if (next.shortsTemp < next.heavyJacketTemp + 2) {
			next.shortsTemp = round1(
				clamp(
					next.heavyJacketTemp + 2,
					THRESHOLD_BOUNDS_C.shortsTemp.min,
					THRESHOLD_BOUNDS_C.shortsTemp.max
				)
			);
		}
	} else if (key === 'jacketTemp') {
		if (next.heavyJacketTemp > next.jacketTemp - 1) {
			next.heavyJacketTemp = round1(
				clamp(
					next.jacketTemp - 1,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.min,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.max
				)
			);
		}
		if (next.sweaterTemp < next.jacketTemp + 1) {
			next.sweaterTemp = round1(
				clamp(
					next.jacketTemp + 1,
					THRESHOLD_BOUNDS_C.sweaterTemp.min,
					THRESHOLD_BOUNDS_C.sweaterTemp.max
				)
			);
		}
	} else if (key === 'sweaterTemp') {
		if (next.jacketTemp > next.sweaterTemp - 1) {
			next.jacketTemp = round1(
				clamp(
					next.sweaterTemp - 1,
					THRESHOLD_BOUNDS_C.jacketTemp.min,
					THRESHOLD_BOUNDS_C.jacketTemp.max
				)
			);
		}
		if (next.heavyJacketTemp > next.jacketTemp - 1) {
			next.heavyJacketTemp = round1(
				clamp(
					next.jacketTemp - 1,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.min,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.max
				)
			);
		}
	} else if (key === 'shortsTemp') {
		if (next.heavyJacketTemp > next.shortsTemp - 2) {
			next.heavyJacketTemp = round1(
				clamp(
					next.shortsTemp - 2,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.min,
					THRESHOLD_BOUNDS_C.heavyJacketTemp.max
				)
			);
		}
	}

	return next;
}

/**
 * Validates, migrates (v1 Imperial °F -> v2 canonical °C), clamps, and enforces
 * strict monotonic ordering on persisted preferences JSON.
 */
export function sanitizePreferences(
	parsed: Record<string, unknown> | null | undefined
): Preferences {
	if (!parsed || typeof parsed !== 'object') {
		return { ...defaultPreferences };
	}

	const unitSystem: UnitSystem = parsed.unitSystem === 'imperial' ? 'imperial' : 'metric';
	const isLegacyV1Imperial = parsed.schemaVersion !== 2 && unitSystem === 'imperial';

	const readTempC = (key: ThresholdKey): number => {
		const raw = parsed[key];
		if (typeof raw !== 'number' || !Number.isFinite(raw)) {
			return defaultPreferences[key];
		}
		const celsius = isLegacyV1Imperial ? round1(fahrenheitToCelsius(raw)) : round1(raw);
		const bounds = THRESHOLD_BOUNDS_C[key];
		return clamp(celsius, bounds.min, bounds.max);
	};

	const rawSensitivity =
		typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)
			? clampSensitivity(parsed.sensitivity)
			: defaultPreferences.sensitivity;

	const rawUmbrella =
		typeof parsed.umbrellaProb === 'number' && Number.isFinite(parsed.umbrellaProb)
			? clampUmbrellaProb(parsed.umbrellaProb)
			: defaultPreferences.umbrellaProb;

	const validPreset: SchedulePreset =
		parsed.schedulePreset === 'commute' ||
		parsed.schedulePreset === 'workday' ||
		parsed.schedulePreset === 'evening' ||
		parsed.schedulePreset === 'custom'
			? parsed.schedulePreset
			: 'now';

	const customBounds = clampScheduleHours(
		typeof parsed.customWindowStart === 'number'
			? parsed.customWindowStart
			: defaultPreferences.customWindowStart,
		typeof parsed.customWindowEnd === 'number'
			? parsed.customWindowEnd
			: defaultPreferences.customWindowEnd
	);

	let sanitized: Preferences = {
		schemaVersion: 2,
		shortsTemp: readTempC('shortsTemp'),
		sweaterTemp: readTempC('sweaterTemp'),
		jacketTemp: readTempC('jacketTemp'),
		heavyJacketTemp: readTempC('heavyJacketTemp'),
		accessoriesTemp: readTempC('accessoriesTemp'),
		umbrellaProb: rawUmbrella,
		notificationsEnabled:
			typeof parsed.notificationsEnabled === 'boolean'
				? parsed.notificationsEnabled
				: defaultPreferences.notificationsEnabled,
		notificationTime: isValidTime(parsed.notificationTime)
			? parsed.notificationTime
			: defaultPreferences.notificationTime,
		unitSystem,
		sensitivity: rawSensitivity,
		activityProfile:
			parsed.activityProfile === 'commute' || parsed.activityProfile === 'active'
				? parsed.activityProfile
				: 'casual',
		schedulePreset: validPreset,
		customWindowStart: customBounds.startHour,
		customWindowEnd: customBounds.endHour
	};

	sanitized = applyThresholdUpdate(sanitized, 'heavyJacketTemp', sanitized.heavyJacketTemp);
	sanitized = applyThresholdUpdate(sanitized, 'jacketTemp', sanitized.jacketTemp);
	sanitized = applyThresholdUpdate(sanitized, 'sweaterTemp', sanitized.sweaterTemp);
	sanitized = applyThresholdUpdate(sanitized, 'shortsTemp', sanitized.shortsTemp);

	return sanitized;
}

export function resetThresholdsPreservingDelivery(prefs: Preferences): Preferences {
	return {
		...defaultPreferences,
		unitSystem: prefs.unitSystem,
		notificationsEnabled: prefs.notificationsEnabled,
		notificationTime: prefs.notificationTime,
		schedulePreset: prefs.schedulePreset,
		customWindowStart: prefs.customWindowStart,
		customWindowEnd: prefs.customWindowEnd
	};
}
