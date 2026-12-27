import type { WeatherData } from './weather';
import {
	formatTempDeltaFromCelsius,
	formatTempFromCelsius,
	formatWindFromKmh,
	getThermalBand,
	round1,
	type ThermalBand,
	type UnitSystem
} from './utci';

export type ActivityProfile = 'casual' | 'commute' | 'active';
export type RecommendationMode = 'current' | 'day';

/**
 * All temperature thresholds and sensitivity are canonically stored in °C.
 * `unitSystem` controls output text formatting only.
 */
export interface RecommendationPreferences {
	shortsTemp: number; // °C
	sweaterTemp: number; // °C
	jacketTemp: number; // °C
	heavyJacketTemp: number; // °C
	accessoriesTemp: number; // °C
	umbrellaProb: number; // %
	unitSystem: UnitSystem;
	sensitivity: number; // °C (-5 to +5; positive = feels colder)
	activityProfile: ActivityProfile;
}

export type GarmentIconKind =
	| 'tshirt'
	| 'sweater'
	| 'light-jacket'
	| 'rain-jacket'
	| 'heavy-jacket'
	| 'shorts'
	| 'pants'
	| 'footwear'
	| 'umbrella'
	| 'accessories';

export interface OutfitSnapshot {
	tops: string;
	baseLayer: string;
	topIcon: GarmentIconKind;
	outerLayer: string;
	bottoms: string;
	bottomIcon: GarmentIconKind;
	footwear: string;
	accessories: string[];
	accessoriesText: string;
	perceivedUtciC: number;
	thermalBand: ThermalBand;
	comfortPositionPct: number;
	nextTierHint: string;
	isRaining: boolean;
	isWindy: boolean;
	isHighUv: boolean;
}

export interface DayPhaseOutfit {
	label: string;
	timeRange: string;
	dateStr: string;
	utci: number; // raw meteorological UTCI (°C)
	perceivedUtci: number; // effective UTCI including sensitivity + activity (°C)
	precipProb: number;
	tops: string;
	bottoms: string;
	isRaining: boolean;
}

export interface Recommendation extends OutfitSnapshot {
	summary: string;
	layeringAdvice: string | null;
	phases: DayPhaseOutfit[];
	advisories: string[];
	representativeUtciC: number;
	effectivePrecipProb: number;
	effectiveWindKmh: number;
}

export const ACTIVITY_METABOLIC_SHIFT_C: Record<ActivityProfile, number> = {
	casual: 0,
	commute: 2.0,
	active: 5.5
};

/**
 * Maps perceived UTCI (°C) onto a 0..100 scale spanning -10°C (Freezing) to +32°C (Hot)
 * for the Today dashboard's UTCI Comfort Band Scale.
 */
export function calculateComfortPositionPct(perceivedUtciC: number): number {
	const minC = -10;
	const maxC = 32;
	const pct = ((perceivedUtciC - minC) / (maxC - minC)) * 100;
	return Math.round(Math.max(2, Math.min(98, pct)));
}

/**
 * Computes the closest reachable clothing tier transition (warmer or cooler) symmetrically,
 * gracefully skipping any dead-zone tiers if two thresholds are equal.
 */
function buildNextTierHint(
	perceivedUtciC: number,
	thresholdsC: {
		heavyJacket: number;
		jacket: number;
		sweater: number;
		shorts: number;
	},
	unitSystem: UnitSystem
): string {
	const heavy = Math.min(thresholdsC.heavyJacket, thresholdsC.jacket, thresholdsC.sweater);
	const jacket = Math.max(heavy, Math.min(thresholdsC.jacket, thresholdsC.sweater));
	const sweater = Math.max(jacket, thresholdsC.sweater);
	const shorts = thresholdsC.shorts;

	const candidates: Array<{ delta: number; direction: 'warmer' | 'cooler'; target: string }> = [];

	// Top-layer transitions
	if (perceivedUtciC <= heavy) {
		const warmerTarget =
			jacket > heavy ? 'Light Jacket' : sweater > heavy ? 'Sweater / Hoodie' : 'T-Shirt';
		candidates.push({
			delta: Math.max(0.1, heavy - perceivedUtciC),
			direction: 'warmer',
			target: warmerTarget
		});
	} else if (perceivedUtciC <= jacket) {
		candidates.push({
			delta: Math.max(0.1, perceivedUtciC - heavy),
			direction: 'cooler',
			target: 'Heavy Winter Coat'
		});
		const warmerTarget = sweater > jacket ? 'Sweater / Hoodie' : 'T-Shirt';
		candidates.push({
			delta: Math.max(0.1, jacket - perceivedUtciC),
			direction: 'warmer',
			target: warmerTarget
		});
	} else if (perceivedUtciC <= sweater) {
		const coolerTarget = jacket > heavy ? 'Light Jacket' : 'Heavy Winter Coat';
		candidates.push({
			delta: Math.max(0.1, perceivedUtciC - jacket),
			direction: 'cooler',
			target: coolerTarget
		});
		candidates.push({
			delta: Math.max(0.1, sweater - perceivedUtciC),
			direction: 'warmer',
			target: 'T-Shirt'
		});
	} else {
		const coolerTarget =
			sweater > jacket
				? 'Sweater / Hoodie'
				: jacket > heavy
					? 'Light Jacket'
					: 'Heavy Winter Coat';
		candidates.push({
			delta: Math.max(0.1, perceivedUtciC - sweater),
			direction: 'cooler',
			target: coolerTarget
		});
	}

	// Bottoms transitions
	if (perceivedUtciC < shorts) {
		candidates.push({
			delta: Math.max(0.1, shorts - perceivedUtciC),
			direction: 'warmer',
			target: 'Shorts'
		});
	} else {
		candidates.push({
			delta: Math.max(0.1, perceivedUtciC - shorts),
			direction: 'cooler',
			target: 'Long Pants'
		});
	}

	candidates.sort((a, b) => a.delta - b.delta);
	const nearest = candidates[0];
	const formattedDelta = formatTempDeltaFromCelsius(nearest.delta, unitSystem, { minOne: true });
	return `${formattedDelta} ${nearest.direction} switches to ${nearest.target}`;
}

/**
 * Pure SI UTCI outfit recommendation for a single point in time.
 * Inputs: utci (°C), precipProb (%), windSpeed (km/h), uvIndex.
 */
export function getPointRecommendation(
	input: {
		utci: number; // °C
		precipProb: number; // %
		windSpeed?: number; // km/h
		uvIndex?: number;
	},
	prefs: RecommendationPreferences,
	activityOverride?: ActivityProfile
): OutfitSnapshot {
	const activity = activityOverride ?? prefs.activityProfile ?? 'casual';
	const utciC = input.utci;
	const windKmh = input.windSpeed ?? 0;
	const uvIndex = input.uvIndex ?? 0;

	const shortsTempC = prefs.shortsTemp;
	const sweaterTempC = prefs.sweaterTemp;
	const jacketTempC = prefs.jacketTemp;
	const heavyJacketTempC = prefs.heavyJacketTemp;
	const accessoriesTempC = prefs.accessoriesTemp;

	// Positive sensitivity means the user feels colder (subtracts from UTCI);
	// higher activity generates metabolic warmth (adds to effective UTCI).
	const metabolicShift = ACTIVITY_METABOLIC_SHIFT_C[activity] ?? 0;
	const perceivedUtciC = round1(utciC - (prefs.sensitivity || 0) + metabolicShift);

	const isRaining = input.precipProb >= prefs.umbrellaProb;
	const isWindy = windKmh >= 24;
	const isHighUv = uvIndex >= 5;

	// Bottoms selection
	const wearShorts = perceivedUtciC >= shortsTempC;
	let bottoms = wearShorts ? 'Shorts' : 'Long Pants';
	const bottomIcon: GarmentIconKind = wearShorts ? 'shorts' : 'pants';

	if (!wearShorts && perceivedUtciC <= heavyJacketTempC - 6) {
		bottoms = 'Insulated / Lined Pants';
	}

	// Tops & outer shell strictly driven by effective UTCI thresholds + weather modifiers
	let tops = 'T-Shirt';
	let baseLayer = 'T-Shirt';
	let outerLayer = 'No outer layer needed';
	let topIcon: GarmentIconKind = 'tshirt';

	if (perceivedUtciC <= heavyJacketTempC) {
		baseLayer = 'Warm Sweater';
		tops = isRaining ? 'Sweater & Insulated Waterproof Coat' : 'Sweater & Heavy Winter Coat';
		outerLayer = isRaining ? 'Insulated Waterproof Coat' : 'Heavy Winter Coat';
		topIcon = 'heavy-jacket';
	} else if (perceivedUtciC <= jacketTempC) {
		if (isRaining) {
			baseLayer = activity === 'active' ? 'Breathable Long Sleeve' : 'Sweater / Mid-layer';
			tops = activity === 'active' ? 'Long Sleeve & Rain Shell' : 'Sweater & Rain Jacket';
			outerLayer = 'Waterproof Rain Shell';
			topIcon = 'rain-jacket';
		} else if (isWindy || activity === 'active') {
			baseLayer = activity === 'active' ? 'Breathable Long Sleeve' : 'Sweater / Mid-layer';
			tops = activity === 'active' ? 'Long Sleeve & Wind Shell' : 'Sweater & Windbreaker';
			outerLayer = 'Windproof Shell Jacket';
			topIcon = 'light-jacket';
		} else {
			baseLayer = 'Sweater / Mid-layer';
			tops = 'Sweater & Light Jacket';
			outerLayer = 'Light Jacket';
			topIcon = 'light-jacket';
		}
	} else if (perceivedUtciC <= sweaterTempC) {
		if (isRaining) {
			baseLayer = 'T-Shirt';
			tops = 'T-Shirt & Rain Jacket';
			outerLayer = 'Breathable Rain Shell';
			topIcon = 'rain-jacket';
		} else if (isWindy) {
			baseLayer = 'Long Sleeve';
			tops = 'Long Sleeve & Light Wind Shell';
			outerLayer = 'Light Wind Shell';
			topIcon = 'light-jacket';
		} else {
			baseLayer = activity === 'active' ? 'Breathable Long-Sleeve Top' : 'Sweater / Hoodie';
			tops = baseLayer;
			outerLayer = 'Mid-layer only';
			topIcon = 'sweater';
		}
	} else {
		if (isRaining) {
			baseLayer = activity === 'active' ? 'Moisture-Wicking Tee' : 'T-Shirt';
			tops = 'T-Shirt & Light Rain Shell';
			outerLayer = 'Packable Rain Shell';
			topIcon = 'rain-jacket';
		} else {
			baseLayer = activity === 'active' ? 'Moisture-Wicking Tee' : 'T-Shirt';
			tops = baseLayer;
			outerLayer = 'No outer layer needed';
			topIcon = 'tshirt';
		}
	}

	// Footwear guidance
	let footwear = 'Everyday Sneakers';
	if (perceivedUtciC <= heavyJacketTempC - 2) {
		footwear = 'Insulated Boots & Warm Socks';
	} else if (isRaining) {
		footwear = 'Waterproof Shoes or Boots';
	} else if (activity === 'active') {
		footwear = 'Breathable Running Shoes';
	} else if (perceivedUtciC >= shortsTempC + 5) {
		footwear = 'Light Breathable Sneakers or Sandals';
	}

	// Accessories
	const accessories: string[] = [];
	if (perceivedUtciC <= accessoriesTempC) {
		accessories.push('Warm Gloves', 'Beanie / Knit Hat');
		if (perceivedUtciC <= accessoriesTempC - 4) {
			accessories.push('Scarf or Neck Gaiter');
		}
	}

	if (isRaining) {
		accessories.push('Compact Umbrella');
	}
	if (isHighUv && !isRaining) {
		accessories.push('Sunglasses & SPF');
	}

	return {
		tops,
		baseLayer,
		topIcon,
		outerLayer,
		bottoms,
		bottomIcon,
		footwear,
		accessories,
		accessoriesText: accessories.length > 0 ? accessories.join(' · ') : 'None needed',
		perceivedUtciC,
		thermalBand: getThermalBand(perceivedUtciC),
		comfortPositionPct: calculateComfortPositionPct(perceivedUtciC),
		nextTierHint: buildNextTierHint(
			perceivedUtciC,
			{
				heavyJacket: heavyJacketTempC,
				jacket: jacketTempC,
				sweater: sweaterTempC,
				shorts: shortsTempC
			},
			prefs.unitSystem
		),
		isRaining,
		isWindy,
		isHighUv
	};
}

function getHourFromIso(iso: string): number {
	const match = iso.match(/T(\d{2})/);
	return match ? Number(match[1]) : 12;
}

function getDateFromIso(iso: string): string {
	return iso.slice(0, 10);
}

interface PhaseMeta {
	kind: 'overnight' | 'morning' | 'afternoon' | 'evening';
	baseLabel: string;
	timeRange: string;
}

function classifyHourPhase(hour: number): PhaseMeta {
	if (hour < 6) {
		return { kind: 'overnight', baseLabel: 'Overnight', timeRange: '00:00–05:00' };
	}
	if (hour <= 11) {
		return { kind: 'morning', baseLabel: 'Morning', timeRange: '06:00–11:00' };
	}
	if (hour <= 17) {
		return { kind: 'afternoon', baseLabel: 'Afternoon', timeRange: '12:00–17:00' };
	}
	return { kind: 'evening', baseLabel: 'Evening', timeRange: '18:00–23:00' };
}

/**
 * Computes a representative daytime UTCI (°C) for multi-hour waking windows
 * using the 35th percentile so morning chill is respected without forcing a winter
 * coat headline on a warm spring afternoon.
 */
export function computeRepresentativeDayUtci(hourlyUtciC: number[]): number {
	if (hourlyUtciC.length === 0) return 15;
	const sorted = [...hourlyUtciC].sort((a, b) => a - b);
	const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * 0.35));
	return round1(sorted[idx]);
}

/**
 * Computes the full outfit recommendation across a weather forecast window,
 * including strictly chronological phases, unified wind/precip/UV scoping, and
 * coherent layering advice.
 */
export function getRecommendation(
	weather: WeatherData,
	prefs: RecommendationPreferences,
	activityOverride?: ActivityProfile,
	mode: RecommendationMode = 'current'
): Recommendation {
	const hourly = weather.hourly;

	if (!hourly || hourly.time.length === 0) {
		const fallback = getPointRecommendation(
			{
				utci: weather.current.utci,
				precipProb: weather.daily.precipProbMax,
				windSpeed: weather.current.windSpeed,
				uvIndex: weather.current.isDay ? weather.current.uvIndex : 0
			},
			prefs,
			activityOverride
		);
		return {
			...fallback,
			representativeUtciC: weather.current.utci,
			effectivePrecipProb: weather.daily.precipProbMax,
			effectiveWindKmh: weather.current.windSpeed,
			summary: `${fallback.tops} with ${fallback.bottoms.toLowerCase()}.`,
			layeringAdvice: null,
			phases: [],
			advisories: []
		};
	}

	const startDateStr = weather.currentDate || getDateFromIso(hourly.time[0]);

	// Scope precip, wind, and UV consistently to the same lookahead horizon
	const nearTermEnd = mode === 'current' ? Math.min(hourly.time.length, 8) : hourly.time.length;
	const activePrecipSlice = hourly.precipProb.slice(0, nearTermEnd);
	const activeWindSlice = hourly.windSpeed.slice(0, nearTermEnd);

	const effectivePrecip =
		activePrecipSlice.length > 0 ? Math.max(...activePrecipSlice) : weather.daily.precipProbMax;
	const effectiveWind =
		activeWindSlice.length > 0
			? Math.max(mode === 'current' ? weather.current.windSpeed : 0, ...activeWindSlice)
			: weather.current.windSpeed;

	// UV applies only during daylight hours within the same lookahead window & relevant day
	let effectiveUv = 0;
	for (let i = 0; i < nearTermEnd; i++) {
		const isRelevantDay = mode === 'day' || getDateFromIso(hourly.time[i]) === startDateStr;
		const isDaylight = hourly.isDay?.[i] ?? true;
		if (isRelevantDay && isDaylight) {
			effectiveUv = Math.max(effectiveUv, hourly.uvIndex?.[i] ?? 0);
		}
	}

	const representativeUtciC =
		mode === 'day' ? computeRepresentativeDayUtci(hourly.utci) : weather.current.utci;

	const baseOutfit = getPointRecommendation(
		{
			utci: representativeUtciC,
			precipProb: effectivePrecip,
			windSpeed: effectiveWind,
			uvIndex: effectiveUv
		},
		prefs,
		activityOverride
	);

	// Group hours in strict chronological order (preserving day rollover across midnight)
	const orderedBuckets: Array<{
		key: string;
		dateStr: string;
		meta: PhaseMeta;
		indices: number[];
	}> = [];
	let seenNonOvernightBucket = false;

	for (let idx = 0; idx < hourly.time.length; idx++) {
		const t = hourly.time[idx];
		const dateStr = getDateFromIso(t);
		const hour = getHourFromIso(t);
		const meta = classifyHourPhase(hour);

		// In 'day' mode skip pre-dawn overnight hours; in 'current' mode keep the full
		// initial overnight block if the window begins overnight, but skip later overnight
		// hours after daytime/evening buckets.
		if (meta.kind === 'overnight' && (mode === 'day' || seenNonOvernightBucket)) {
			continue;
		}
		if (meta.kind !== 'overnight') {
			seenNonOvernightBucket = true;
		}

		const key = `${dateStr}|${meta.kind}`;
		let bucket = orderedBuckets[orderedBuckets.length - 1];
		if (!bucket || bucket.key !== key) {
			bucket = { key, dateStr, meta, indices: [] };
			orderedBuckets.push(bucket);
		}
		bucket.indices.push(idx);
	}

	const phases: DayPhaseOutfit[] = [];
	for (const bucket of orderedBuckets.slice(0, 3)) {
		if (bucket.indices.length === 0) continue;
		const avgUtci =
			bucket.indices.reduce((sum, i) => sum + hourly.utci[i], 0) / bucket.indices.length;
		const bucketPrecip = Math.max(...bucket.indices.map((i) => hourly.precipProb[i] ?? 0));
		const bucketWind = Math.max(...bucket.indices.map((i) => hourly.windSpeed?.[i] ?? 0));
		const bucketUv = Math.max(
			0,
			...bucket.indices.map((i) => (hourly.isDay?.[i] ? (hourly.uvIndex?.[i] ?? 0) : 0))
		);
		const phaseRec = getPointRecommendation(
			{ utci: avgUtci, precipProb: bucketPrecip, windSpeed: bucketWind, uvIndex: bucketUv },
			prefs,
			activityOverride
		);
		const isNextDay = bucket.dateStr !== startDateStr;
		const label = isNextDay ? `Tomorrow ${bucket.meta.baseLabel}` : bucket.meta.baseLabel;

		phases.push({
			label,
			timeRange: bucket.meta.timeRange,
			dateStr: bucket.dateStr,
			utci: round1(avgUtci),
			perceivedUtci: phaseRec.perceivedUtciC,
			precipProb: bucketPrecip,
			tops: phaseRec.tops,
			bottoms: phaseRec.bottoms,
			isRaining: phaseRec.isRaining
		});
	}

	let layeringAdvice: string | null = null;
	if (phases.length >= 2) {
		const warmest = phases.reduce((a, b) => (b.perceivedUtci > a.perceivedUtci ? b : a));
		const coolest = phases.reduce((a, b) => (b.perceivedUtci < a.perceivedUtci ? b : a));
		const swingC = Math.abs(warmest.perceivedUtci - coolest.perceivedUtci);
		const distinctTops = new Set(phases.map((p) => p.tops));

		if (distinctTops.size > 1 || swingC >= 6) {
			const coolStr = formatTempFromCelsius(coolest.perceivedUtci, prefs.unitSystem);
			const warmStr = formatTempFromCelsius(warmest.perceivedUtci, prefs.unitSystem);
			const deltaStr = formatTempDeltaFromCelsius(swingC, prefs.unitSystem, { minOne: true });
			const rangeDesc = coolStr === warmStr ? `around ${coolStr}` : `${coolStr} to ${warmStr}`;
			const warmestIsHeavyCoat = /heavy winter coat|insulated waterproof coat/i.test(warmest.tops);

			if (coolest.tops !== warmest.tops && !warmest.isRaining && !warmestIsHeavyCoat && swingC >= 3) {
				layeringAdvice = `Feels ${coolStr} (${coolest.label.toLowerCase()}) to ${warmStr} (${warmest.label.toLowerCase()}) — layer so you can shed to ${warmest.tops.toLowerCase()}.`;
			} else if (coolest.tops !== warmest.tops && warmest.isRaining) {
				layeringAdvice = `Feels ${rangeDesc} — dress in adaptable layers and pack rain gear for ${warmest.label.toLowerCase()}.`;
			} else if (coolest.isRaining && !warmest.isRaining) {
				layeringAdvice = `Showers likely in the ${coolest.label.toLowerCase()} (${rangeDesc}) — bring waterproof protection early.`;
			} else if (distinctTops.size > 1) {
				layeringAdvice = `Conditions shift across the window (${rangeDesc}) — keep a packable outer layer ready.`;
			} else {
				layeringAdvice = `Feels ${coolStr} (${coolest.label.toLowerCase()}) to ${warmStr} (${warmest.label.toLowerCase()}) — a ${deltaStr} swing; keep layers adjustable.`;
			}
		}
	}

	const advisories: string[] = [];
	if (effectivePrecip >= prefs.umbrellaProb) {
		advisories.push(
			`Rain likely (${effectivePrecip}% chance) — bring waterproof outer layer or umbrella.`
		);
	}
	if (effectiveWind >= 24) {
		advisories.push(
			`Breezy conditions up to ${formatWindFromKmh(effectiveWind, prefs.unitSystem)} — a wind-resistant shell helps.`
		);
	}
	if (effectiveUv >= 5 && effectivePrecip < prefs.umbrellaProb) {
		advisories.push(
			`Elevated UV index (${Math.round(effectiveUv)}) — sunglasses and sunscreen advised.`
		);
	}

	const summaryParts: string[] = [`${baseOutfit.tops} with ${baseOutfit.bottoms.toLowerCase()}.`];
	if (layeringAdvice) {
		summaryParts.push(layeringAdvice);
	} else if (baseOutfit.accessories.length > 0) {
		summaryParts.push(`Bring: ${baseOutfit.accessories.join(', ')}.`);
	}

	return {
		...baseOutfit,
		representativeUtciC,
		effectivePrecipProb: effectivePrecip,
		effectiveWindKmh: effectiveWind,
		summary: summaryParts.join(' '),
		layeringAdvice,
		phases,
		advisories
	};
}
