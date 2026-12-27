export type UnitSystem = 'metric' | 'imperial';

export type ThermalBandTone = 'freezing' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot';

export interface ThermalBand {
	label: string;
	shortLabel: string;
	tone: ThermalBandTone;
	description: string;
}

export interface UtciBreakdown {
	airTempC: number;
	utciC: number;
	totalDeltaC: number;
	windEffectC: number;
	radiationEffectC: number;
	humidityEffectC: number;
}

export type WeatherIconKind =
	| 'clear-day'
	| 'clear-night'
	| 'partly-cloudy'
	| 'cloudy'
	| 'fog'
	| 'drizzle'
	| 'rain'
	| 'snow'
	| 'storm';

export type PrecipKind = 'none' | 'rain' | 'snow' | 'freezing';

export interface WeatherCodeInfo {
	label: string;
	icon: WeatherIconKind;
	isPrecipitating: boolean;
	precipKind: PrecipKind;
	isHeavyPrecip: boolean;
}

export function celsiusToFahrenheit(c: number): number {
	return (c * 9) / 5 + 32;
}

export function fahrenheitToCelsius(f: number): number {
	return ((f - 32) * 5) / 9;
}

export function kmhToMph(kmh: number): number {
	return kmh * 0.621371;
}

export function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

export function displayTempFromCelsius(c: number, unitSystem: UnitSystem): number {
	return Math.round(unitSystem === 'imperial' ? celsiusToFahrenheit(c) : c);
}

export function celsiusFromDisplayTemp(displayTemp: number, unitSystem: UnitSystem): number {
	const c = unitSystem === 'imperial' ? fahrenheitToCelsius(displayTemp) : displayTemp;
	return round1(c);
}

export function formatTempFromCelsius(c: number, unitSystem: UnitSystem): string {
	const unitSym = unitSystem === 'imperial' ? '°F' : '°C';
	return `${displayTempFromCelsius(c, unitSystem)}${unitSym}`;
}

export function formatTempDeltaFromCelsius(
	deltaC: number,
	unitSystem: UnitSystem,
	options: { signed?: boolean; allowHalf?: boolean; minOne?: boolean } = {}
): string {
	const unitSym = unitSystem === 'imperial' ? '°F' : '°C';
	const scaled = unitSystem === 'imperial' ? deltaC * 1.8 : deltaC;
	let value: number;
	if (options.allowHalf) {
		value = Math.round(scaled * 2) / 2;
	} else {
		value = Math.round(scaled);
	}
	if (options.minOne && Math.abs(value) < 1) {
		value = value < 0 ? -1 : 1;
	}
	const sign = options.signed && value > 0 ? '+' : '';
	return `${sign}${value}${unitSym}`;
}

export function convertWindFromKmh(kmh: number, unitSystem: UnitSystem): number {
	return round1(unitSystem === 'imperial' ? kmhToMph(kmh) : kmh);
}

export function formatWindFromKmh(kmh: number, unitSystem: UnitSystem): string {
	const val = Math.round(convertWindFromKmh(kmh, unitSystem));
	return `${val} ${unitSystem === 'imperial' ? 'mph' : 'km/h'}`;
}

function smoothPositive(x: number, smoothness: number): number {
	return 0.5 * (x + Math.sqrt(x * x + smoothness));
}

/**
 * Computes the smooth C∞-continuous UTCI-calibrated felt temperature (°C) along with its
 * individual physical contributors (wind chill/warming, solar/sky radiation, humidity load).
 * Identical math is mirrored in Android's WearCastEngine.java and verified by golden vectors.
 */
export function calculateUtciBreakdown(
	tempC: number,
	relativeHumidity: number,
	windSpeedKmh: number,
	shortwaveRadiation = 0
): UtciBreakdown {
	const t = Number.isFinite(tempC) ? Math.max(-50, Math.min(50, tempC)) : 15;
	const rh = Math.max(5, Math.min(100, Number.isFinite(relativeHumidity) ? relativeHumidity : 50));
	const windMs = Math.max(
		0.5,
		Math.min(17, (Number.isFinite(windSpeedKmh) ? windSpeedKmh : 5) / 3.6)
	);
	const solar = Math.max(
		0,
		Math.min(1100, Number.isFinite(shortwaveRadiation) ? shortwaveRadiation : 0)
	);

	// Saturation vapor pressure (Magnus formula, hPa) & actual vapor pressure (hPa)
	const es = 6.1094 * Math.exp((17.625 * t) / (t + 243.04));
	const vp = (rh / 100) * es;

	// Smooth solar mean radiant temperature elevation (dTmrt):
	// Nighttime sky cooling (-1.2°C at 0 W/m²) transitions smoothly into solar warming.
	const windAttenuation = 1 / (1 + 0.08 * windMs);
	const nightCooling = -1.2 * Math.exp(-solar / 25);
	const solarWarming = 28 * Math.tanh(((solar / 32) * windAttenuation) / 28);
	const dTmrt = nightCooling + solarWarming;
	const radiationEffect = 0.25 * dTmrt;

	// Smooth convective wind effect crossing zero naturally at skin temperature (~34°C)
	const windDelta = Math.max(0, windMs - 0.5);
	const softBelowSkin = smoothPositive(34 - t, 16);
	const windEffect =
		((t - 34) / 34) * (1.15 + 1.25 * (softBelowSkin / 34)) * Math.pow(windDelta, 0.65);

	// Smooth warm-humid heat load & damp-cold sharpness (no piecewise jumps)
	const warmGate = 1 / (1 + Math.exp(-(t - 20) / 3.5));
	const excessVp = smoothPositive(vp - 12, 9);
	const warmExcessT = smoothPositive(t - 20, 9);
	const warmHumidity = warmGate * 0.095 * excessVp * (1 + warmExcessT * 0.06);

	const coldGate = 1 / (1 + Math.exp((t - 6) / 2.5));
	const dampExcess = smoothPositive(rh - 75, 25);
	const coldHumidity = -0.028 * coldGate * dampExcess;

	const humidityEffect = warmHumidity + coldHumidity;
	const utci = round1(t + radiationEffect + windEffect + humidityEffect);

	return {
		airTempC: round1(t),
		utciC: utci,
		totalDeltaC: round1(utci - t),
		windEffectC: round1(windEffect),
		radiationEffectC: round1(radiationEffect),
		humidityEffectC: round1(humidityEffect)
	};
}

/**
 * Smooth, C∞-continuous UTCI-calibrated biometeorological felt temperature estimator (°C).
 */
export function calculateUtciCelsius(
	tempC: number,
	relativeHumidity: number,
	windSpeedKmh: number,
	shortwaveRadiation = 0
): number {
	return calculateUtciBreakdown(tempC, relativeHumidity, windSpeedKmh, shortwaveRadiation).utciC;
}

/**
 * Formats a concise human-readable explanation of why UTCI differs from air temperature.
 * Example: "Wind −4°C · Sun +2°C" or "Close to air temperature".
 */
export function formatUtciBreakdown(breakdown: UtciBreakdown, unitSystem: UnitSystem): string {
	const items: Array<{ label: string; deltaC: number }> = [];

	if (Math.abs(breakdown.windEffectC) >= 0.4) {
		items.push({ label: 'Wind', deltaC: breakdown.windEffectC });
	}
	if (Math.abs(breakdown.radiationEffectC) >= 0.4) {
		items.push({
			label: breakdown.radiationEffectC > 0 ? 'Sun' : 'Sky',
			deltaC: breakdown.radiationEffectC
		});
	}
	if (Math.abs(breakdown.humidityEffectC) >= 0.4) {
		items.push({ label: 'Humidity', deltaC: breakdown.humidityEffectC });
	}

	if (items.length === 0) {
		return 'Matches air temperature closely';
	}

	items.sort((a, b) => Math.abs(b.deltaC) - Math.abs(a.deltaC));

	return items
		.map((item) => {
			const scaled = unitSystem === 'imperial' ? item.deltaC * 1.8 : item.deltaC;
			const rounded = Math.round(scaled);
			if (rounded === 0) {
				const halfVal = Math.round(scaled * 2) / 2;
				const sign = halfVal > 0 ? '+' : '';
				const formatted = `${sign}${halfVal}${unitSystem === 'imperial' ? '°F' : '°C'}`.replace('-', '−');
				return `${item.label} ${formatted}`;
			}
			const sign = rounded > 0 ? '+' : '';
			const formatted = `${sign}${rounded}${unitSystem === 'imperial' ? '°F' : '°C'}`.replace('-', '−');
			return `${item.label} ${formatted}`;
		})
		.join(' · ');
}

export function getThermalBand(utciCelsius: number): ThermalBand {
	if (utciCelsius <= -5) {
		return {
			label: 'Severe Cold',
			shortLabel: 'Freezing',
			tone: 'freezing',
			description: 'Sub-zero wind chill — full thermal insulation and wind protection needed.'
		};
	}
	if (utciCelsius <= 4) {
		return {
			label: 'Cold',
			shortLabel: 'Cold',
			tone: 'cold',
			description: 'Crisp winter feel — insulated coat and warm layers recommended.'
		};
	}
	if (utciCelsius <= 12) {
		return {
			label: 'Chilly',
			shortLabel: 'Chilly',
			tone: 'cool',
			description: 'Brisk air — a jacket or layered mid-layer keeps you comfortable.'
		};
	}
	if (utciCelsius <= 19) {
		return {
			label: 'Mild & Comfortable',
			shortLabel: 'Mild',
			tone: 'mild',
			description: 'Easy transitional weather — light layering adapts to shade and sun.'
		};
	}
	if (utciCelsius <= 26) {
		return {
			label: 'Warm',
			shortLabel: 'Warm',
			tone: 'warm',
			description: 'Pleasant warmth — single breathable layer works best.'
		};
	}
	return {
		label: 'Hot',
		shortLabel: 'Hot',
		tone: 'hot',
		description: 'High thermal load — ultra-light, airy fabrics and sun protection.'
	};
}

export function classifyPrecipKind(weatherCode: number): PrecipKind {
	if (weatherCode === 56 || weatherCode === 57 || weatherCode === 66 || weatherCode === 67) {
		return 'freezing';
	}
	if ((weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86) {
		return 'snow';
	}
	if (
		(weatherCode >= 51 && weatherCode <= 55) ||
		(weatherCode >= 61 && weatherCode <= 65) ||
		(weatherCode >= 80 && weatherCode <= 82) ||
		weatherCode >= 95
	) {
		return 'rain';
	}
	return 'none';
}

export function getWeatherCodeInfo(code: number, isDay = true): WeatherCodeInfo {
	if (code === 0) {
		return {
			label: isDay ? 'Clear Sky' : 'Clear Night',
			icon: isDay ? 'clear-day' : 'clear-night',
			isPrecipitating: false,
			precipKind: 'none',
			isHeavyPrecip: false
		};
	}
	if (code === 1 || code === 2) {
		return {
			label: code === 1 ? 'Mostly Clear' : 'Partly Cloudy',
			icon: 'partly-cloudy',
			isPrecipitating: false,
			precipKind: 'none',
			isHeavyPrecip: false
		};
	}
	if (code === 3) {
		return {
			label: 'Overcast',
			icon: 'cloudy',
			isPrecipitating: false,
			precipKind: 'none',
			isHeavyPrecip: false
		};
	}
	if (code === 45 || code === 48) {
		return {
			label: 'Foggy',
			icon: 'fog',
			isPrecipitating: false,
			precipKind: 'none',
			isHeavyPrecip: false
		};
	}
	if (code === 56 || code === 57) {
		return {
			label: 'Freezing Drizzle',
			icon: 'snow',
			isPrecipitating: true,
			precipKind: 'freezing',
			isHeavyPrecip: code === 57
		};
	}
	if (code >= 51 && code <= 55) {
		return {
			label: 'Light Drizzle',
			icon: 'drizzle',
			isPrecipitating: true,
			precipKind: 'rain',
			isHeavyPrecip: false
		};
	}
	if (code === 66 || code === 67) {
		return {
			label: code === 67 ? 'Heavy Freezing Rain' : 'Freezing Rain',
			icon: 'snow',
			isPrecipitating: true,
			precipKind: 'freezing',
			isHeavyPrecip: code === 67
		};
	}
	if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) {
		const heavy = code === 65 || code === 82;
		return {
			label: heavy ? 'Heavy Rain' : 'Rain Showers',
			icon: 'rain',
			isPrecipitating: true,
			precipKind: 'rain',
			isHeavyPrecip: heavy
		};
	}
	if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
		const heavy = code === 75 || code === 86;
		return {
			label: heavy ? 'Heavy Snow' : 'Snowfall',
			icon: 'snow',
			isPrecipitating: true,
			precipKind: 'snow',
			isHeavyPrecip: heavy
		};
	}
	if (code >= 95) {
		return {
			label: 'Thunderstorm',
			icon: 'storm',
			isPrecipitating: true,
			precipKind: 'rain',
			isHeavyPrecip: true
		};
	}
	return {
		label: 'Variable Skies',
		icon: 'partly-cloudy',
		isPrecipitating: false,
		precipKind: 'none',
		isHeavyPrecip: false
	};
}
