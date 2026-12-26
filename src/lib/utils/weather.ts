import { calculateUtciCelsius, round1 } from './utci';

/**
 * All temperatures in WeatherData are canonically stored in °C and wind speeds in km/h.
 * Unit conversion (°C/°F, km/h/mph) happens exclusively at the UI presentation layer.
 */
export interface DailyForecastDay {
	date: string; // YYYY-MM-DD in location timezone
	weatherCode: number;
	tempMax: number; // °C
	tempMin: number; // °C
	feelsLikeMax: number; // °C
	feelsLikeMin: number; // °C
	utciMax: number; // °C
	utciMin: number; // °C
	precipProbMax: number; // %
	precipSum: number; // mm
	windMax: number; // km/h
	uvMax: number;
}

export interface WeatherData {
	schemaVersion: 2;
	timezone: string;
	utcOffsetSeconds: number;
	currentDate: string; // YYYY-MM-DD in location timezone
	fetchedAt: string; // ISO UTC timestamp
	isOfflineFallback?: boolean;
	isStaleCache?: boolean;
	current: {
		time: string; // YYYY-MM-DDTHH:mm in location timezone
		temp: number; // °C
		feelsLike: number; // °C
		utci: number; // °C
		humidity: number; // %
		weatherCode: number;
		windSpeed: number; // km/h
		uvIndex: number;
		isDay: boolean;
		precipitation: number; // mm
	};
	daily: {
		precipProbMax: number;
		tempMax: number; // °C
		tempMin: number; // °C
		feelsLikeMax: number; // °C
		feelsLikeMin: number; // °C
		uvMax: number;
	};
	dailyDays: DailyForecastDay[];
	hourly: {
		time: string[];
		temp: number[]; // °C
		feelsLike: number[]; // °C
		utci: number[]; // °C
		humidity: number[]; // %
		windSpeed: number[]; // km/h
		precipProb: number[]; // %
		uvIndex: number[];
		weatherCode: number[];
		isDay: boolean[];
	};
}

const FETCH_TIMEOUT_MS = 12_000;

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
 * Computes the current calendar date (YYYY-MM-DD) in a target UTC offset (in seconds)
 * so cached weather payloads stay aligned with the queried city's timezone.
 */
export function getDateKeyForUtcOffset(utcOffsetSeconds: number, now: Date = new Date()): string {
	const shifted = new Date(now.getTime() + utcOffsetSeconds * 1000);
	const yyyy = shifted.getUTCFullYear();
	const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
	const dd = String(shifted.getUTCDate()).padStart(2, '0');
	return `${yyyy}-${mm}-${dd}`;
}

/**
 * Fetches 14 days of hourly and daily weather from Open-Meteo in canonical SI units (°C, km/h)
 * and computes UTCI locally. Includes an AbortController timeout so slow mobile networks
 * never hang indefinitely.
 */
export async function fetchWeather(
	lat: number,
	lon: number,
	signal?: AbortSignal
): Promise<WeatherData> {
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

	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
	const onExternalAbort = () => controller.abort();
	if (signal) {
		if (signal.aborted) controller.abort();
		else signal.addEventListener('abort', onExternalAbort, { once: true });
	}

	let res: Response;
	try {
		res = await fetch(url, { signal: controller.signal });
	} catch (err) {
		if (controller.signal.aborted && !signal?.aborted) {
			throw new Error('Weather request timed out. Check your connection.');
		}
		throw err;
	} finally {
		clearTimeout(timeoutId);
		if (signal) signal.removeEventListener('abort', onExternalAbort);
	}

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
	const currentFeelsC =
		data.current?.apparent_temperature ?? hourlyFeelsC[currentIdx] ?? currentTempC;
	const currentHumidity = data.current?.relative_humidity_2m ?? hourlyHumidity[currentIdx] ?? 55;
	const currentWindKmh = data.current?.wind_speed_10m ?? hourlyWindKmh[currentIdx] ?? 8;
	const currentSolar = hourlySolar[currentIdx] ?? 0;
	const currentUtciC = calculateUtciCelsius(
		currentTempC,
		currentHumidity,
		currentWindKmh,
		currentSolar
	);

	const utcOffsetSeconds =
		typeof data.utc_offset_seconds === 'number' && Number.isFinite(data.utc_offset_seconds)
			? data.utc_offset_seconds
			: 0;
	const currentTimeStr: string =
		data.current?.time || hourlyTime[currentIdx] || new Date().toISOString().slice(0, 16);
	const currentDate = currentTimeStr.slice(0, 10);

	const dailyDates: string[] = data.daily?.time ?? [];
	const dailyDays: DailyForecastDay[] = dailyDates.map((dateStr, idx) => {
		const dayUtcIs: number[] = [];
		for (let h = 0; h < hourlyTime.length; h++) {
			if (hourlyTime[h].startsWith(dateStr)) {
				dayUtcIs.push(hourlyUtciC[h]);
			}
		}
		const dayUtciMinC =
			dayUtcIs.length > 0
				? Math.min(...dayUtcIs)
				: (data.daily.apparent_temperature_min?.[idx] ?? 10);
		const dayUtciMaxC =
			dayUtcIs.length > 0
				? Math.max(...dayUtcIs)
				: (data.daily.apparent_temperature_max?.[idx] ?? 18);

		return {
			date: dateStr,
			weatherCode: data.daily.weather_code?.[idx] ?? 2,
			tempMax: round1(data.daily.temperature_2m_max?.[idx] ?? 18),
			tempMin: round1(data.daily.temperature_2m_min?.[idx] ?? 10),
			feelsLikeMax: round1(data.daily.apparent_temperature_max?.[idx] ?? 18),
			feelsLikeMin: round1(data.daily.apparent_temperature_min?.[idx] ?? 10),
			utciMax: round1(dayUtciMaxC),
			utciMin: round1(dayUtciMinC),
			precipProbMax: Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0),
			precipSum: round1(data.daily.precipitation_sum?.[idx] ?? 0),
			windMax: round1(data.daily.wind_speed_10m_max?.[idx] ?? 10),
			uvMax: round1(data.daily.uv_index_max?.[idx] ?? 2)
		};
	});

	const todayDaily =
		dailyDays.find((d) => d.date === currentDate) ??
		dailyDays[0] ?? {
			precipProbMax: 0,
			tempMax: round1(currentTempC + 3),
			tempMin: round1(currentTempC - 3),
			feelsLikeMax: round1(currentFeelsC + 3),
			feelsLikeMin: round1(currentFeelsC - 3),
			uvMax: round1(hourlyUv[currentIdx] ?? 1)
		};

	return {
		schemaVersion: 2,
		timezone: data.timezone || 'UTC',
		utcOffsetSeconds,
		currentDate,
		fetchedAt: new Date().toISOString(),
		isOfflineFallback: false,
		isStaleCache: false,
		current: {
			time: currentTimeStr,
			temp: round1(currentTempC),
			feelsLike: round1(currentFeelsC),
			utci: round1(currentUtciC),
			humidity: Math.round(currentHumidity),
			weatherCode: data.current?.weather_code ?? hourlyCode[currentIdx] ?? 2,
			windSpeed: round1(currentWindKmh),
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
			temp: hourlyTempC.map((t) => round1(t ?? 15)),
			feelsLike: hourlyFeelsC.map((t) => round1(t ?? 15)),
			utci: hourlyUtciC,
			humidity: hourlyHumidity.map((h) => Math.round(h ?? 55)),
			windSpeed: hourlyWindKmh.map((w) => round1(w ?? 8)),
			precipProb: hourlyPrecipProb.map((p) => Math.round(p ?? 0)),
			uvIndex: hourlyUv.map((u) => round1(u ?? 0)),
			weatherCode: hourlyCode,
			isDay: hourlyIsDayNum.map((v) => v === 1)
		}
	};
}

/**
 * Generates a deterministic, hemisphere- and season-aware offline estimate in canonical SI
 * units (°C, km/h) for opt-in offline previews and deterministic unit tests.
 */
export function buildFallbackWeather(lat: number, now: Date = new Date()): WeatherData {
	const absLat = Math.abs(lat);
	const month = now.getMonth(); // 0..11
	// Peak summer around July (month 6) in northern hemisphere, January (month 0) in southern
	const seasonalPhase = ((month - (lat >= 0 ? 6 : 0)) / 12) * Math.PI * 2;
	const seasonalAmplitude = absLat < 15 ? 2 : absLat < 35 ? 7 : 11;
	const annualMeanC = absLat > 55 ? 7 : absLat > 40 ? 12 : absLat > 25 ? 19 : 26;
	const baseMeanC = annualMeanC + Math.cos(seasonalPhase) * seasonalAmplitude;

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
			const tempC = round1(baseMeanC + dayOffset + diurnal);
			const humidity = rainDay ? 78 : h >= 12 && h <= 17 ? 52 : 66;
			const windKmh = rainDay ? 21 : 12 + (h % 5);
			const isDay = h >= 7 && h <= 18;
			const solar = isDay
				? Math.max(0, Math.sin(((h - 7) / 11) * Math.PI) * (rainDay ? 140 : 540))
				: 0;
			const utciC = calculateUtciCelsius(tempC, humidity, windKmh, solar);
			const feelsC = round1(tempC - (windKmh > 15 ? 1.5 : 0.4));
			const precipProb = rainDay ? (h >= 11 && h <= 18 ? 65 : 35) : 10;
			const uv = isDay ? round1((solar / 600) * 6) : 0;
			const code = rainDay ? (h >= 11 && h <= 18 ? 61 : 3) : h >= 10 && h <= 16 ? 1 : 2;

			dayTempsC.push(tempC);
			dayUtcIsC.push(utciC);

			hourlyTemp.push(tempC);
			hourlyFeels.push(feelsC);
			hourlyUtci.push(utciC);
			hourlyHumidity.push(humidity);
			hourlyWind.push(windKmh);
			hourlyPrecipProb.push(precipProb);
			hourlyUv.push(uv);
			hourlyCode.push(code);
			hourlyIsDay.push(isDay);
		}

		dailyDays.push({
			date: dateStr,
			weatherCode: rainDay ? 61 : 2,
			tempMax: round1(Math.max(...dayTempsC)),
			tempMin: round1(Math.min(...dayTempsC)),
			feelsLikeMax: round1(Math.max(...dayTempsC) - 0.5),
			feelsLikeMin: round1(Math.min(...dayTempsC) - 1.2),
			utciMax: round1(Math.max(...dayUtcIsC)),
			utciMin: round1(Math.min(...dayUtcIsC)),
			precipProbMax: rainDay ? 65 : 15,
			precipSum: rainDay ? 4.2 : 0,
			windMax: rainDay ? 22 : 16,
			uvMax: rainDay ? 2.1 : 5.2
		});
	}

	const curHour = now.getHours();
	const today = dailyDays[0];
	const utcOffsetSeconds = -now.getTimezoneOffset() * 60;

	return {
		schemaVersion: 2,
		timezone: 'local',
		utcOffsetSeconds,
		currentDate: today.date,
		fetchedAt: now.toISOString(),
		isOfflineFallback: true,
		isStaleCache: false,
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
