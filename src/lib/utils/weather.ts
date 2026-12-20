import { calculateUtciCelsius, convertTempFromCelsius } from './utci';

export interface DailyForecastDay {
	date: string; // YYYY-MM-DD in location timezone
	weatherCode: number;
	tempMax: number;
	tempMin: number;
	feelsLikeMax: number;
	feelsLikeMin: number;
	utciMax: number;
	utciMin: number;
	precipProbMax: number;
	precipSum: number;
	windMax: number;
	uvMax: number;
}

export interface WeatherData {
	timezone: string;
	fetchedAt: string;
	unitSystem: 'metric' | 'imperial';
	isOfflineFallback?: boolean;
	current: {
		time: string;
		temp: number;
		feelsLike: number;
		utci: number;
		humidity: number;
		weatherCode: number;
		windSpeed: number;
		uvIndex: number;
		isDay: boolean;
		precipitation: number;
	};
	daily: {
		precipProbMax: number;
		tempMax: number;
		tempMin: number;
		feelsLikeMax: number;
		feelsLikeMin: number;
		uvMax: number;
	};
	dailyDays: DailyForecastDay[];
	hourly: {
		time: string[];
		temp: number[];
		feelsLike: number[];
		utci: number[];
		humidity: number[];
		windSpeed: number[];
		precipProb: number[];
		uvIndex: number[];
		weatherCode: number[];
		isDay: boolean[];
	};
}

function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

function kmhToUnit(kmh: number, unitSystem: 'metric' | 'imperial'): number {
	return round1(unitSystem === 'imperial' ? kmh * 0.621371 : kmh);
}

/**
 * Matches Open-Meteo's local `current.time` (e.g. "2026-12-20T14:15")
 * against `hourly.time` (e.g. "2026-12-20T14:00") without UTC drift.
 */
export function findCurrentHourIndex(hourlyTimes: string[], currentLocalTime?: string): number {
	if (hourlyTimes.length === 0) return 0;

	if (currentLocalTime && currentLocalTime.length >= 13) {
		const targetHour = `${currentLocalTime.slice(0, 13)}:00`;
		const exactIdx = hourlyTimes.indexOf(targetHour);
		if (exactIdx !== -1) return exactIdx;
	}

	const nowMs = Date.now();
	let closestIdx = 0;
	let smallestDiff = Infinity;

	for (let i = 0; i < hourlyTimes.length; i++) {
		const tMs = Date.parse(hourlyTimes[i]);
		if (Number.isNaN(tMs)) continue;
		const diff = Math.abs(tMs - nowMs);
		if (diff < smallestDiff) {
			smallestDiff = diff;
			closestIdx = i;
		}
	}

	return closestIdx;
}

/**
 * Fetches 14 days of hourly and daily weather from Open-Meteo using valid forecast fields
 * and computes UTCI locally (Open-Meteo's /v1/forecast does not expose a UTCI variable).
 */
export async function fetchWeather(
	lat: number,
	lon: number,
	unitSystem: 'metric' | 'imperial' = 'metric'
): Promise<WeatherData> {
	// Always request metric from Open-Meteo so UTCI physics run cleanly in °C & km/h,
	// then convert output temperatures/wind speeds cleanly to the user's preferred unit system.
	const params = new URLSearchParams({
		latitude: String(lat),
		longitude: String(lon),
		current:
			'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
		hourly:
			'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,shortwave_radiation,uv_index,is_day',
		daily:
			'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max',
		forecast_days: '14',
		timezone: 'auto'
	});

	const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
	const res = await fetch(url);
	if (!res.ok) {
		let reason = `Weather service returned HTTP ${res.status}`;
		try {
			const errJson = await res.json();
			if (errJson?.reason) reason = errJson.reason;
		} catch {
			// Ignore JSON parse errors on non-JSON failure responses
		}
		throw new Error(reason);
	}

	const data = await res.json();

	const hourlyTime: string[] = data.hourly?.time ?? [];
	const hourlyTempC: number[] = data.hourly?.temperature_2m ?? [];
	const hourlyFeelsC: number[] = data.hourly?.apparent_temperature ?? [];
	const hourlyHumidity: number[] = data.hourly?.relative_humidity_2m ?? [];
	const hourlyWindKmh: number[] = data.hourly?.wind_speed_10m ?? [];
	const hourlySolar: number[] = data.hourly?.shortwave_radiation ?? [];
	const hourlyPrecipProb: number[] = data.hourly?.precipitation_probability ?? [];
	const hourlyUv: number[] = data.hourly?.uv_index ?? [];
	const hourlyCode: number[] = data.hourly?.weather_code ?? [];
	const hourlyIsDayNum: number[] = data.hourly?.is_day ?? [];

	const hourlyUtciC = hourlyTime.map((_, i) =>
		calculateUtciCelsius(
			hourlyTempC[i] ?? 15,
			hourlyHumidity[i] ?? 55,
			hourlyWindKmh[i] ?? 8,
			hourlySolar[i] ?? 0
		)
	);

	const currentIdx = findCurrentHourIndex(hourlyTime, data.current?.time);
	const currentTempC = data.current?.temperature_2m ?? hourlyTempC[currentIdx] ?? 15;
	const currentFeelsC = data.current?.apparent_temperature ?? hourlyFeelsC[currentIdx] ?? currentTempC;
	const currentHumidity = data.current?.relative_humidity_2m ?? hourlyHumidity[currentIdx] ?? 55;
	const currentWindKmh = data.current?.wind_speed_10m ?? hourlyWindKmh[currentIdx] ?? 8;
	const currentSolar = hourlySolar[currentIdx] ?? 0;
	const currentUtciC = calculateUtciCelsius(currentTempC, currentHumidity, currentWindKmh, currentSolar);

	const dailyDates: string[] = data.daily?.time ?? [];
	const dailyDays: DailyForecastDay[] = dailyDates.map((dateStr, idx) => {
		// Gather daytime/full-day UTCI values matching this calendar date
		const dayUtcIs: number[] = [];
		for (let h = 0; h < hourlyTime.length; h++) {
			if (hourlyTime[h].startsWith(dateStr)) {
				dayUtcIs.push(hourlyUtciC[h]);
			}
		}
		const dayUtciMinC =
			dayUtcIs.length > 0 ? Math.min(...dayUtcIs) : (data.daily.apparent_temperature_min?.[idx] ?? 10);
		const dayUtciMaxC =
			dayUtcIs.length > 0 ? Math.max(...dayUtcIs) : (data.daily.apparent_temperature_max?.[idx] ?? 18);

		return {
			date: dateStr,
			weatherCode: data.daily.weather_code?.[idx] ?? 2,
			tempMax: convertTempFromCelsius(data.daily.temperature_2m_max?.[idx] ?? 18, unitSystem),
			tempMin: convertTempFromCelsius(data.daily.temperature_2m_min?.[idx] ?? 10, unitSystem),
			feelsLikeMax: convertTempFromCelsius(
				data.daily.apparent_temperature_max?.[idx] ?? 18,
				unitSystem
			),
			feelsLikeMin: convertTempFromCelsius(
				data.daily.apparent_temperature_min?.[idx] ?? 10,
				unitSystem
			),
			utciMax: convertTempFromCelsius(dayUtciMaxC, unitSystem),
			utciMin: convertTempFromCelsius(dayUtciMinC, unitSystem),
			precipProbMax: Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0),
			precipSum: round1(data.daily.precipitation_sum?.[idx] ?? 0),
			windMax: kmhToUnit(data.daily.wind_speed_10m_max?.[idx] ?? 10, unitSystem),
			uvMax: round1(data.daily.uv_index_max?.[idx] ?? 2)
		};
	});

	const todayDaily = dailyDays[0] ?? {
		precipProbMax: 0,
		tempMax: convertTempFromCelsius(currentTempC + 3, unitSystem),
		tempMin: convertTempFromCelsius(currentTempC - 3, unitSystem),
		feelsLikeMax: convertTempFromCelsius(currentFeelsC + 3, unitSystem),
		feelsLikeMin: convertTempFromCelsius(currentFeelsC - 3, unitSystem),
		uvMax: round1(hourlyUv[currentIdx] ?? 1)
	};

	return {
		timezone: data.timezone || 'auto',
		fetchedAt: new Date().toISOString(),
		unitSystem,
		isOfflineFallback: false,
		current: {
			time: data.current?.time || hourlyTime[currentIdx] || new Date().toISOString().slice(0, 16),
			temp: convertTempFromCelsius(currentTempC, unitSystem),
			feelsLike: convertTempFromCelsius(currentFeelsC, unitSystem),
			utci: convertTempFromCelsius(currentUtciC, unitSystem),
			humidity: Math.round(currentHumidity),
			weatherCode: data.current?.weather_code ?? hourlyCode[currentIdx] ?? 2,
			windSpeed: kmhToUnit(currentWindKmh, unitSystem),
			uvIndex: round1(hourlyUv[currentIdx] ?? 1),
			isDay: (data.current?.is_day ?? hourlyIsDayNum[currentIdx] ?? 1) === 1,
			precipitation: round1(data.current?.precipitation ?? 0)
		},
		daily: {
			precipProbMax: todayDaily.precipProbMax,
			tempMax: todayDaily.tempMax,
			tempMin: todayDaily.tempMin,
			feelsLikeMax: todayDaily.feelsLikeMax,
			feelsLikeMin: todayDaily.feelsLikeMin,
			uvMax: todayDaily.uvMax
		},
		dailyDays,
		hourly: {
			time: hourlyTime,
			temp: hourlyTempC.map((t) => convertTempFromCelsius(t, unitSystem)),
			feelsLike: hourlyFeelsC.map((t) => convertTempFromCelsius(t, unitSystem)),
			utci: hourlyUtciC.map((t) => convertTempFromCelsius(t, unitSystem)),
			humidity: hourlyHumidity.map((h) => Math.round(h)),
			windSpeed: hourlyWindKmh.map((w) => kmhToUnit(w, unitSystem)),
			precipProb: hourlyPrecipProb.map((p) => Math.round(p ?? 0)),
			uvIndex: hourlyUv.map((u) => round1(u ?? 0)),
			weatherCode: hourlyCode,
			isDay: hourlyIsDayNum.map((v) => v === 1)
		}
	};
}

/**
 * Generates deterministic, realistic offline fallback weather when network access is
 * unavailable so the UI remains usable and informative offline.
 */
export function buildFallbackWeather(
	lat: number,
	unitSystem: 'metric' | 'imperial' = 'metric'
): WeatherData {
	const now = new Date();
	const absLat = Math.abs(lat);
	const baseMeanC = absLat > 50 ? 9 : absLat > 35 ? 14 : 22;

	const hourlyTime: string[] = [];
	const hourlyTemp: number[] = [];
	const hourlyFeels: number[] = [];
	const hourlyUtci: number[] = [];
	const hourlyHumidity: number[] = [];
	const hourlyWind: number[] = [];
	const hourlyPrecipProb: number[] = [];
	const hourlyUv: number[] = [];
	const hourlyCode: number[] = [];
	const hourlyIsDay: boolean[] = [];

	const dailyDays: DailyForecastDay[] = [];

	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

	for (let d = 0; d < 14; d++) {
		const dayDate = new Date(startOfToday);
		dayDate.setDate(startOfToday.getDate() + d);
		const yyyy = dayDate.getFullYear();
		const mm = String(dayDate.getMonth() + 1).padStart(2, '0');
		const dd = String(dayDate.getDate()).padStart(2, '0');
		const dateStr = `${yyyy}-${mm}-${dd}`;

		const dayOffset = Math.sin((d / 7) * Math.PI * 2) * 3;
		const rainDay = d % 4 === 1;
		const dayTempsC: number[] = [];
		const dayUtcIsC: number[] = [];

		for (let h = 0; h < 24; h++) {
			const hh = String(h).padStart(2, '0');
			hourlyTime.push(`${dateStr}T${hh}:00`);

			// Diurnal curve: coolest at 05:00, warmest at 15:00
			const diurnal = -Math.cos(((h - 5) / 24) * Math.PI * 2) * 4.5;
			const tempC = baseMeanC + dayOffset + diurnal;
			const humidity = rainDay ? 78 : h >= 12 && h <= 17 ? 52 : 66;
			const windKmh = rainDay ? 21 : 12 + (h % 5);
			const isDay = h >= 7 && h <= 18;
			const solar = isDay ? Math.max(0, Math.sin(((h - 7) / 11) * Math.PI) * (rainDay ? 140 : 540)) : 0;
			const utciC = calculateUtciCelsius(tempC, humidity, windKmh, solar);
			const feelsC = tempC - (windKmh > 15 ? 1.5 : 0.4);
			const precipProb = rainDay ? (h >= 11 && h <= 18 ? 65 : 35) : 10;
			const uv = isDay ? round1((solar / 600) * 6) : 0;
			const code = rainDay ? (h >= 11 && h <= 18 ? 61 : 3) : h >= 10 && h <= 16 ? 1 : 2;

			dayTempsC.push(tempC);
			dayUtcIsC.push(utciC);

			hourlyTemp.push(convertTempFromCelsius(tempC, unitSystem));
			hourlyFeels.push(convertTempFromCelsius(feelsC, unitSystem));
			hourlyUtci.push(convertTempFromCelsius(utciC, unitSystem));
			hourlyHumidity.push(humidity);
			hourlyWind.push(kmhToUnit(windKmh, unitSystem));
			hourlyPrecipProb.push(precipProb);
			hourlyUv.push(uv);
			hourlyCode.push(code);
			hourlyIsDay.push(isDay);
		}

		dailyDays.push({
			date: dateStr,
			weatherCode: rainDay ? 61 : 2,
			tempMax: convertTempFromCelsius(Math.max(...dayTempsC), unitSystem),
			tempMin: convertTempFromCelsius(Math.min(...dayTempsC), unitSystem),
			feelsLikeMax: convertTempFromCelsius(Math.max(...dayTempsC) - 0.5, unitSystem),
			feelsLikeMin: convertTempFromCelsius(Math.min(...dayTempsC) - 1.2, unitSystem),
			utciMax: convertTempFromCelsius(Math.max(...dayUtcIsC), unitSystem),
			utciMin: convertTempFromCelsius(Math.min(...dayUtcIsC), unitSystem),
			precipProbMax: rainDay ? 65 : 15,
			precipSum: rainDay ? 4.2 : 0,
			windMax: kmhToUnit(rainDay ? 22 : 16, unitSystem),
			uvMax: rainDay ? 2.1 : 5.2
		});
	}

	const curHour = now.getHours();
	const today = dailyDays[0];

	return {
		timezone: 'local',
		fetchedAt: now.toISOString(),
		unitSystem,
		isOfflineFallback: true,
		current: {
			time: hourlyTime[curHour] || hourlyTime[0],
			temp: hourlyTemp[curHour],
			feelsLike: hourlyFeels[curHour],
			utci: hourlyUtci[curHour],
			humidity: hourlyHumidity[curHour],
			weatherCode: hourlyCode[curHour],
			windSpeed: hourlyWind[curHour],
			uvIndex: hourlyUv[curHour],
			isDay: hourlyIsDay[curHour],
			precipitation: 0
		},
		daily: {
			precipProbMax: today.precipProbMax,
			tempMax: today.tempMax,
			tempMin: today.tempMin,
			feelsLikeMax: today.feelsLikeMax,
			feelsLikeMin: today.feelsLikeMin,
			uvMax: today.uvMax
		},
		dailyDays,
		hourly: {
			time: hourlyTime,
			temp: hourlyTemp,
			feelsLike: hourlyFeels,
			utci: hourlyUtci,
			humidity: hourlyHumidity,
			windSpeed: hourlyWind,
			precipProb: hourlyPrecipProb,
			uvIndex: hourlyUv,
			weatherCode: hourlyCode,
			isDay: hourlyIsDay
		}
	};
}
