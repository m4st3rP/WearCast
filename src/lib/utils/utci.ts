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

export function convertTempFromCelsius(c: number, unitSystem: 'metric' | 'imperial'): number {
	const value = unitSystem === 'imperial' ? celsiusToFahrenheit(c) : c;
	return Math.round(value * 10) / 10;
}

/**
 * Estimates the Universal Thermal Climate Index (UTCI, °C) from standard meteorological
 * observations provided by Open-Meteo:
 * - tempC: 2m air temperature (°C)
 * - relativeHumidity: 2m relative humidity (0..100%)
 * - windSpeedKmh: 10m wind speed (km/h)
 * - shortwaveRadiation: surface solar irradiance (W/m², optional)
 *
 * Combines saturation vapor pressure (Magnus formula), solar mean radiant temperature
 * elevation (dTmrt), convective wind cooling (ISO/UTCI 10m wind effect), and humid heat
 * load so outdoor dress advice reflects sun, wind, and humidity accurately.
 */
export function calculateUtciCelsius(
	tempC: number,
	relativeHumidity: number,
	windSpeedKmh: number,
	shortwaveRadiation = 0
): number {
	const rh = Math.max(5, Math.min(100, Number.isFinite(relativeHumidity) ? relativeHumidity : 50));
	const windMs = Math.max(0.5, Math.min(17, (Number.isFinite(windSpeedKmh) ? windSpeedKmh : 5) / 3.6));
	const solar = Math.max(0, Math.min(1100, Number.isFinite(shortwaveRadiation) ? shortwaveRadiation : 0));

	// Saturation vapor pressure (hPa) & actual vapor pressure (hPa)
	const es = 6.1094 * Math.exp((17.625 * tempC) / (tempC + 243.04));
	const vp = (rh / 100) * es;

	// Mean radiant temperature delta above air temp driven by direct/diffuse shortwave radiation
	// Clear midday sun (~600-800 W/m²) raises Tmrt by ~14-22°C; calm wind preserves solar warmth.
	const windAttenuation = 1 / (1 + 0.08 * windMs);
	const dTmrt = solar > 10 ? Math.min(28, (solar / 32) * windAttenuation) : -1.2;

	// Radiant contribution to UTCI (~0.24°C per °C of dTmrt in UTCI reference tables)
	const radiationEffect = 0.24 * dTmrt;

	// Convective wind chill cooling relative to reference calm 0.5 m/s
	const windDelta = Math.max(0, windMs - 0.5);
	let windEffect = 0;
	if (tempC < 24) {
		// Stronger cooling as air temp drops further below skin comfort (~33°C)
		const coldPotential = (24 - tempC) / 24;
		windEffect = -(0.55 + 1.15 * coldPotential) * Math.pow(windDelta, 0.68);
	} else if (tempC < 34) {
		// Gentle breeze cools mildly warm air
		windEffect = -0.35 * Math.pow(windDelta, 0.5);
	} else {
		// Hot dry winds above skin temperature slightly increase heat stress
		windEffect = 0.22 * Math.pow(windDelta, 0.5);
	}

	// Humidity effect: noticeable above ~18°C, amplifies sultry heat stress above 24°C
	let humidityEffect = 0;
	if (tempC >= 18) {
		const excessTemp = tempC - 18;
		const excessVp = Math.max(0, vp - 12);
		humidityEffect = 0.045 * excessVp * (1 + excessTemp * 0.075);
	} else if (tempC < 8 && rh > 80) {
		// Damp cold feels slightly sharper
		humidityEffect = -0.04 * (rh - 80);
	}

	const utci = tempC + radiationEffect + windEffect + humidityEffect;
	return Math.round(utci * 10) / 10;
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
