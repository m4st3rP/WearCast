export type CalibrationVerdict = 'cold' | 'right' | 'warm';
export type ConditionBucket = 'cold-windy' | 'cold-calm' | 'mild' | 'warm';

export interface CalibrationEntry {
	id: string;
	timestamp: string;
	verdict: CalibrationVerdict;
	deltaC: number;
	previousSensitivity: number;
	newSensitivity: number;
	conditionBucket: ConditionBucket;
	utciC: number;
	windKmh: number;
}

export const MAX_CALIBRATION_ENTRIES = 20;

export function classifyConditionBucket(utciC: number, windKmh: number): ConditionBucket {
	if (utciC <= 12) {
		return windKmh >= 20 ? 'cold-windy' : 'cold-calm';
	}
	if (utciC <= 21) {
		return 'mild';
	}
	return 'warm';
}

export function appendCalibrationEntry(
	history: CalibrationEntry[],
	entry: CalibrationEntry
): CalibrationEntry[] {
	return [entry, ...history].slice(0, MAX_CALIBRATION_ENTRIES);
}

export function removeCalibrationEntry(
	history: CalibrationEntry[],
	entryId: string
): CalibrationEntry[] {
	return history.filter((e) => e.id !== entryId);
}

export function sanitizeCalibrationLog(raw: unknown): CalibrationEntry[] {
	if (!Array.isArray(raw)) return [];
	return raw
		.filter(
			(item): item is CalibrationEntry =>
				typeof item === 'object' &&
				item !== null &&
				typeof (item as CalibrationEntry).id === 'string' &&
				typeof (item as CalibrationEntry).timestamp === 'string' &&
				((item as CalibrationEntry).verdict === 'cold' ||
					(item as CalibrationEntry).verdict === 'right' ||
					(item as CalibrationEntry).verdict === 'warm') &&
				typeof (item as CalibrationEntry).deltaC === 'number' &&
				typeof (item as CalibrationEntry).previousSensitivity === 'number' &&
				typeof (item as CalibrationEntry).newSensitivity === 'number' &&
				typeof (item as CalibrationEntry).utciC === 'number' &&
				typeof (item as CalibrationEntry).windKmh === 'number'
		)
		.slice(0, MAX_CALIBRATION_ENTRIES);
}

/**
 * Detects recurring comfort patterns in specific weather conditions so WearCast can suggest
 * targeted threshold adjustments instead of only shifting the global sensitivity slider.
 */
export function deriveCalibrationInsight(history: CalibrationEntry[]): string | null {
	if (history.length < 2) return null;

	const counts: Record<ConditionBucket, { cold: number; warm: number }> = {
		'cold-windy': { cold: 0, warm: 0 },
		'cold-calm': { cold: 0, warm: 0 },
		mild: { cold: 0, warm: 0 },
		warm: { cold: 0, warm: 0 }
	};

	for (const entry of history.slice(0, 12)) {
		if (entry.verdict === 'cold') counts[entry.conditionBucket].cold++;
		if (entry.verdict === 'warm') counts[entry.conditionBucket].warm++;
	}

	if (counts['cold-windy'].cold >= 2 && counts['cold-windy'].cold > counts['cold-windy'].warm) {
		return 'You often feel cold in windy weather — consider raising your Light Jacket or Heavy Coat threshold in Settings.';
	}
	if (counts['cold-calm'].cold >= 2 && counts['cold-calm'].cold > counts['cold-calm'].warm) {
		return 'You tend to feel chilly on calm cold days — raising your Sweater or Coat threshold in Settings can add warmth.';
	}
	if (counts.mild.warm >= 2 && counts.mild.warm > counts.mild.cold) {
		return 'You often run warm in mild weather — lowering your Sweater or Shorts threshold in Settings can keep outfits lighter.';
	}
	if (counts.mild.cold >= 2 && counts.mild.cold > counts.mild.warm) {
		return 'You often feel cool in mild weather — raising your Sweater threshold in Settings may suit you better.';
	}
	if (counts.warm.warm >= 2 && counts.warm.warm > counts.warm.cold) {
		return 'You run warm in hot weather — lowering your Shorts threshold in Settings will switch to summer wear earlier.';
	}

	return null;
}

export function formatConditionBucket(bucket: ConditionBucket): string {
	switch (bucket) {
		case 'cold-windy':
			return 'Cold & Windy';
		case 'cold-calm':
			return 'Cold & Calm';
		case 'mild':
			return 'Mild';
		case 'warm':
			return 'Warm';
	}
}
