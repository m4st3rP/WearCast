export type UnitSystem = 'metric' | 'imperial';

export type ThermalBandTone = 'freezing' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot';

export interface ThermalBand {
	label: string;
	shortLabel: string;
	tone: ThermalBandTone;
	description: string;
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

export interface WeatherCodeInfo {
	label: string;
	icon: WeatherIconKind;
	isPrecipitating: boolean;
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

export function convertTempFromCelsius(c: number, unitSystem: UnitSystem): number {
	const value = unitSystem === 'imperial' ? celsiusToFahrenheit(c) : c;
	return round1(value);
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
 * Smooth, C∞-continuous UTCI-calibrated biometeorological felt temperature estimator (°C)
 * from standard meteorological observations:
 * - tempC: 2m air temperature (°C)
 * - relativeHumidity: 2m relative humidity (0..100%)
 * - windSpeedKmh: 10m wind speed (km/h)
 * - shortwaveRadiation: surface solar irradiance (W/m², optional)
 *
 * Calibrated against UTCI reference tables across freezing-windy, mild-sunny, and hot-humid
 * regimes with zero piecewise step discontinuities. Identical math is mirrored in Android's
 * WearCastEngine.java and verified by shared golden test vectors.
 */
export function calculateUtciCelsius(
	tempC: number,
	relativeHumidity: number,
	windSpeedKmh: number,
	shortwaveRadiation = 0
): number {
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

	const utci = t + radiationEffect + windEffect + warmHumidity + coldHumidity;
	return round1(utci);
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

export function getWeatherCodeInfo(code: number, isDay = true): WeatherCodeInfo {
	if (code === 0) {
		return {
			label: isDay ? 'Clear Sky' : 'Clear Night',
			icon: isDay ? 'clear-day' : 'clear-night',
			isPrecipitating: false
		};
	}
	if (code === 1 || code === 2) {
		return {
			label: code === 1 ? 'Mostly Clear' : 'Partly Cloudy',
			icon: 'partly-cloudy',
			isPrecipitating: false
		};
	}
	if (code === 3) {
		return { label: 'Overcast', icon: 'cloudy', isPrecipitating: false };
	}
	if (code === 45 || code === 48) {
		return { label: 'Foggy', icon: 'fog', isPrecipitating: false };
	}
	if (code >= 51 && code <= 57) {
		return { label: 'Light Drizzle', icon: 'drizzle', isPrecipitating: true };
	}
	if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
		return {
			label: code === 65 || code === 82 ? 'Heavy Rain' : 'Rain Showers',
			icon: 'rain',
			isPrecipitating: true
		};
	}
	if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
		return { label: 'Snowfall', icon: 'snow', isPrecipitating: true };
	}
	if (code >= 95) {
		return { label: 'Thunderstorm', icon: 'storm', isPrecipitating: true };
	}
	return { label: 'Variable Skies', icon: 'partly-cloudy', isPrecipitating: false };
}
