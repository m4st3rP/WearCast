import type { WeatherData } from './weather';
import { fahrenheitToCelsius, getThermalBand, type ThermalBand } from './utci';

export type ActivityProfile = 'casual' | 'commute' | 'active';

export interface RecommendationPreferences {
	shortsTemp: number;
	sweaterTemp: number;
	jacketTemp: number;
	heavyJacketTemp: number;
	accessoriesTemp: number;
	umbrellaProb: number;
	unitSystem: 'metric' | 'imperial';
	sensitivity: number; // Always stored in °C (-5 to +5; positive = feels colder)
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
	utci: number;
	precipProb: number;
	tops: string;
	bottoms: string;
}

export interface Recommendation extends OutfitSnapshot {
	summary: string;
	layeringAdvice: string | null;
	phases: DayPhaseOutfit[];
	advisories: string[];
}

export const ACTIVITY_METABOLIC_SHIFT_C: Record<ActivityProfile, number> = {
	casual: 0,
	commute: 2.0,
	active: 5.5
};

function toCelsius(temp: number, unitSystem: 'metric' | 'imperial'): number {
	return unitSystem === 'metric' ? temp : fahrenheitToCelsius(temp);
}

function deltaCToDisplay(deltaC: number, unitSystem: 'metric' | 'imperial'): string {
	const val = unitSystem === 'imperial' ? deltaC * 1.8 : deltaC;
	const rounded = Math.max(1, Math.round(val));
	return `${rounded}${unitSystem === 'imperial' ? '°F' : '°C'}`;
}

function windToKmh(windSpeed: number, unitSystem: 'metric' | 'imperial'): number {
	return unitSystem === 'metric' ? windSpeed : windSpeed * 1.60934;
}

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

function buildNextTierHint(
	perceivedUtciC: number,
	thresholdsC: {
		heavyJacket: number;
		jacket: number;
		sweater: number;
		shorts: number;
	},
	unitSystem: 'metric' | 'imperial'
): string {
	if (perceivedUtciC <= thresholdsC.heavyJacket) {
		const diff = thresholdsC.heavyJacket - perceivedUtciC + 0.5;
		return `${deltaCToDisplay(diff, unitSystem)} warmer switches to Light Jacket`;
	}
	if (perceivedUtciC <= thresholdsC.jacket) {
		const toCooler = perceivedUtciC - thresholdsC.heavyJacket;
		const toWarmer = thresholdsC.jacket - perceivedUtciC + 0.5;
		if (toCooler <= toWarmer) {
			return `${deltaCToDisplay(toCooler, unitSystem)} cooler switches to Heavy Winter Coat`;
		}
		return `${deltaCToDisplay(toWarmer, unitSystem)} warmer switches to Sweater / Hoodie`;
	}
	if (perceivedUtciC <= thresholdsC.sweater) {
		const toCooler = perceivedUtciC - thresholdsC.jacket;
		const toWarmer = thresholdsC.sweater - perceivedUtciC + 0.5;
		if (toCooler <= toWarmer) {
			return `${deltaCToDisplay(toCooler, unitSystem)} cooler switches to Light Jacket`;
		}
		return `${deltaCToDisplay(toWarmer, unitSystem)} warmer switches to T-Shirt`;
	}
	if (perceivedUtciC < thresholdsC.shorts) {
		const toShorts = thresholdsC.shorts - perceivedUtciC;
		return `${deltaCToDisplay(toShorts, unitSystem)} warmer switches to Shorts`;
	}
	const toCooler = perceivedUtciC - thresholdsC.shorts;
	return `${deltaCToDisplay(toCooler, unitSystem)} cooler switches to Long Pants`;
}

/**
 * Pure UTCI-only outfit recommendation for a single point in time.
 * Every clothing boundary maps directly to the user's temperature thresholds without
 * secondary CLO overrides.
 */
export function getPointRecommendation(
	input: {
		utci: number;
		precipProb: number;
		windSpeed?: number;
		uvIndex?: number;
	},
	prefs: RecommendationPreferences,
	activityOverride?: ActivityProfile
): OutfitSnapshot {
	const activity = activityOverride ?? prefs.activityProfile ?? 'casual';
	const utciC = toCelsius(input.utci, prefs.unitSystem);
	const windKmh = windToKmh(input.windSpeed ?? 0, prefs.unitSystem);
	const uvIndex = input.uvIndex ?? 0;

	const shortsTempC = toCelsius(prefs.shortsTemp, prefs.unitSystem);
	const sweaterTempC = toCelsius(prefs.sweaterTemp, prefs.unitSystem);
	const jacketTempC = toCelsius(prefs.jacketTemp, prefs.unitSystem);
	const heavyJacketTempC = toCelsius(prefs.heavyJacketTemp, prefs.unitSystem);
	const accessoriesTempC = toCelsius(prefs.accessoriesTemp, prefs.unitSystem);

	// Positive sensitivity means the user feels colder (subtracts from UTCI);
	// higher activity generates metabolic warmth (adds to effective UTCI).
	const metabolicShift = ACTIVITY_METABOLIC_SHIFT_C[activity] ?? 0;
	const perceivedUtciC = Math.round((utciC - (prefs.sensitivity || 0) + metabolicShift) * 10) / 10;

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
	let outerLayer = 'No outer layer needed';
	let topIcon: GarmentIconKind = 'tshirt';

	if (perceivedUtciC <= heavyJacketTempC) {
		tops = isRaining ? 'Sweater & Insulated Waterproof Coat' : 'Sweater & Heavy Winter Coat';
		outerLayer = isRaining ? 'Insulated Waterproof Coat' : 'Heavy Winter Coat';
		topIcon = 'heavy-jacket';
	} else if (perceivedUtciC <= jacketTempC) {
		if (isRaining) {
			tops = activity === 'active' ? 'Long Sleeve & Rain Shell' : 'Sweater & Rain Jacket';
			outerLayer = 'Waterproof Rain Shell';
			topIcon = 'rain-jacket';
		} else if (isWindy || activity === 'active') {
			tops = activity === 'active' ? 'Long Sleeve & Wind Shell' : 'Sweater & Windbreaker';
			outerLayer = 'Windproof Shell Jacket';
			topIcon = 'light-jacket';
		} else {
			tops = 'Sweater & Light Jacket';
			outerLayer = 'Light Jacket';
			topIcon = 'light-jacket';
		}
	} else if (perceivedUtciC <= sweaterTempC) {
		if (isRaining) {
			tops = 'T-Shirt & Rain Jacket';
			outerLayer = 'Breathable Rain Shell';
			topIcon = 'rain-jacket';
		} else if (isWindy) {
			tops = 'Long Sleeve & Light Wind Shell';
			outerLayer = 'Light Wind Shell';
			topIcon = 'light-jacket';
		} else {
			tops = activity === 'active' ? 'Breathable Long-Sleeve Top' : 'Sweater / Hoodie';
			outerLayer = 'Mid-layer only';
			topIcon = 'sweater';
		}
	} else {
		if (isRaining) {
			tops = 'T-Shirt & Light Rain Shell';
			outerLayer = 'Packable Rain Shell';
			topIcon = 'rain-jacket';
		} else {
			tops = activity === 'active' ? 'Moisture-Wicking Tee' : 'T-Shirt';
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

/**
 * Computes the full outfit recommendation across a weather forecast window,
 * including chronological Morning / Afternoon / Evening transitions and advisories.
 */
export function getRecommendation(
	weather: WeatherData,
	prefs: RecommendationPreferences,
	activityOverride?: ActivityProfile
): Recommendation {
	const hourly = weather.hourly;

	if (!hourly || hourly.time.length === 0) {
		const fallback = getPointRecommendation(
			{
				utci: weather.current.utci,
				precipProb: weather.daily.precipProbMax,
				windSpeed: weather.current.windSpeed,
				uvIndex: weather.current.uvIndex
			},
			prefs,
			activityOverride
		);
		return {
			...fallback,
			summary: `Wear ${fallback.tops} with ${fallback.bottoms.toLowerCase()}.`,
			layeringAdvice: null,
			phases: [],
			advisories: []
		};
	}

	const maxPrecip = Math.max(...hourly.precipProb, weather.daily.precipProbMax ?? 0);
	const maxWind = Math.max(
		...(hourly.windSpeed?.length ? hourly.windSpeed : [weather.current.windSpeed])
	);
	const maxUv = Math.max(...(hourly.uvIndex?.length ? hourly.uvIndex : [weather.current.uvIndex]));

	const baseOutfit = getPointRecommendation(
		{
			utci: weather.current.utci,
			precipProb: maxPrecip,
			windSpeed: weather.current.windSpeed,
			uvIndex: maxUv
		},
		prefs,
		activityOverride
	);

	// Group available hours chronologically into natural day phases
	const phaseBuckets: Array<{
		label: string;
		timeRange: string;
		indices: number[];
	}> = [
		{ label: 'Morning', timeRange: '06:00–11:00', indices: [] },
		{ label: 'Afternoon', timeRange: '12:00–17:00', indices: [] },
		{ label: 'Evening', timeRange: '18:00–23:00', indices: [] }
	];

	hourly.time.forEach((t, idx) => {
		const h = getHourFromIso(t);
		if (h >= 5 && h <= 11) phaseBuckets[0].indices.push(idx);
		else if (h >= 12 && h <= 17) phaseBuckets[1].indices.push(idx);
		else if (h >= 18 && h <= 23) phaseBuckets[2].indices.push(idx);
	});

	const phases: DayPhaseOutfit[] = [];
	for (const bucket of phaseBuckets) {
		if (bucket.indices.length === 0) continue;
		const avgUtci =
			bucket.indices.reduce((sum, i) => sum + hourly.utci[i], 0) / bucket.indices.length;
		const bucketPrecip = Math.max(...bucket.indices.map((i) => hourly.precipProb[i] ?? 0));
		const bucketWind = Math.max(...bucket.indices.map((i) => hourly.windSpeed?.[i] ?? 0));
		const phaseRec = getPointRecommendation(
			{ utci: avgUtci, precipProb: bucketPrecip, windSpeed: bucketWind },
			prefs,
			activityOverride
		);
		phases.push({
			label: bucket.label,
			timeRange: bucket.timeRange,
			utci: Math.round(avgUtci * 10) / 10,
			precipProb: bucketPrecip,
			tops: phaseRec.tops,
			bottoms: phaseRec.bottoms
		});
	}

	let layeringAdvice: string | null = null;
	if (phases.length >= 2) {
		const first = phases[0];
		const warmest = phases.reduce((a, b) => (b.utci > a.utci ? b : a));
		const coolest = phases.reduce((a, b) => (b.utci < a.utci ? b : a));
		const swingC = Math.abs(
			toCelsius(warmest.utci, prefs.unitSystem) - toCelsius(coolest.utci, prefs.unitSystem)
		);

		if (first.tops !== phases[phases.length - 1].tops || swingC >= 6) {
			const unitSym = prefs.unitSystem === 'metric' ? '°C' : '°F';
			layeringAdvice = `Feels ${Math.round(coolest.utci)}${unitSym} (${coolest.label.toLowerCase()}) to ${Math.round(warmest.utci)}${unitSym} (${warmest.label.toLowerCase()}) — layer so you can shed to ${warmest.tops.toLowerCase()}.`;
		}
	}

	const advisories: string[] = [];
	if (maxPrecip >= prefs.umbrellaProb) {
		advisories.push(`Rain likely (${maxPrecip}% chance) — bring waterproof outer layer or umbrella.`);
	}
	if (windToKmh(maxWind, prefs.unitSystem) >= 24) {
		const windUnit = prefs.unitSystem === 'metric' ? 'km/h' : 'mph';
		advisories.push(
			`Breezy conditions up to ${Math.round(maxWind)} ${windUnit} — a wind-resistant shell helps.`
		);
	}
	if (maxUv >= 5 && maxPrecip < prefs.umbrellaProb) {
		advisories.push(`Elevated UV index (${Math.round(maxUv)}) — sunglasses and sunscreen advised.`);
	}

	const summaryParts: string[] = [`${baseOutfit.tops} with ${baseOutfit.bottoms.toLowerCase()}.`];
	if (layeringAdvice) {
		summaryParts.push(layeringAdvice);
	} else if (baseOutfit.accessories.length > 0) {
		summaryParts.push(`Bring: ${baseOutfit.accessories.join(', ')}.`);
	}

	return {
		...baseOutfit,
		summary: summaryParts.join(' '),
		layeringAdvice,
		phases,
		advisories
	};
}
