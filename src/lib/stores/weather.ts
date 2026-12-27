import { writable, get } from 'svelte/store';
import { browser } from '$app/environment';
import { location } from './location';
import { isSameCity, makeCityKey } from '../utils/city-match';
import { buildFallbackWeather, fetchWeather, resolveLiveHourIndex, type WeatherData } from '../utils/weather';
import {
	findCachedCityWeather,
	upsertCachedCityEntry,
	WEATHER_MAX_OFFLINE_AGE_MS,
	type CachedCityEntry
} from '../utils/weather-cache';
import { getWeatherCodeInfo, type WeatherIconKind } from '../utils/utci';

export {
	findCachedCityWeather,
	upsertCachedCityEntry,
	WEATHER_MAX_OFFLINE_AGE_MS,
	type CachedCityEntry
};

export interface WeatherState {
	data: WeatherData | null;
	loading: boolean;
	error: string | null;
	lastUpdated: string | null;
}

export interface CachedCityPreview {
	tempC: number;
	utciC: number;
	icon: WeatherIconKind;
	label: string;
}

const CACHE_KEY = 'wearcast-weather-cache-v4';
export const WEATHER_STALE_MS = 30 * 60 * 1000; // 30 minutes

function readCacheMap(): CachedCityEntry[] {
	if (!browser) return [];
	try {
		const raw = window.localStorage.getItem(CACHE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(
			(entry): entry is CachedCityEntry =>
				typeof entry === 'object' &&
				entry !== null &&
				typeof entry.lat === 'number' &&
				typeof entry.lon === 'number' &&
				typeof entry.savedAt === 'number' &&
				entry.data?.schemaVersion === 3 &&
				typeof entry.data?.lat === 'number' &&
				typeof entry.data?.lon === 'number' &&
				Array.isArray(entry.data?.hourly?.utci) &&
				entry.data.hourly.utci.length > 0
		);
	} catch {
		return [];
	}
}

export const cachedCityEntries = writable<CachedCityEntry[]>(readCacheMap());

function readCachedWeather(
	lat: number,
	lon: number,
	maxAgeMs = WEATHER_MAX_OFFLINE_AGE_MS
): WeatherData | null {
	return findCachedCityWeather(readCacheMap(), lat, lon, Date.now(), maxAgeMs);
}

function writeCachedWeather(lat: number, lon: number, data: WeatherData) {
	if (!browser) return;
	try {
		const updated = upsertCachedCityEntry(readCacheMap(), lat, lon, data);
		window.localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
		cachedCityEntries.set(updated);
	} catch {
		// Ignore quota errors
	}
}

/**
 * Extracts a compact current temperature and icon preview for a saved city from local cache.
 */
export function getCachedCityPreview(
	entries: CachedCityEntry[],
	lat: number,
	lon: number,
	now: Date = new Date()
): CachedCityPreview | null {
	const data = findCachedCityWeather(entries, lat, lon, now.getTime());
	if (!data) return null;
	const liveIdx = resolveLiveHourIndex(data, now);
	const fetchedMs = Date.parse(data.fetchedAt);
	const useHourly = !Number.isNaN(fetchedMs) && now.getTime() - fetchedMs >= 45 * 60 * 1000;
	const tempC = useHourly ? (data.hourly.temp[liveIdx] ?? data.current.temp) : data.current.temp;
	const utciC = useHourly ? (data.hourly.utci[liveIdx] ?? data.current.utci) : data.current.utci;
	const code = useHourly
		? (data.hourly.weatherCode[liveIdx] ?? data.current.weatherCode)
		: data.current.weatherCode;
	const isDay = useHourly ? (data.hourly.isDay[liveIdx] ?? data.current.isDay) : data.current.isDay;
	const info = getWeatherCodeInfo(code, isDay);
	return {
		tempC,
		utciC,
		icon: info.icon,
		label: info.label
	};
}

export function isWeatherFresh(data: WeatherData | null, maxAgeMs = WEATHER_STALE_MS): boolean {
	if (!data || data.isOfflineFallback || data.isStaleCache) return false;
	const fetchedMs = Date.parse(data.fetchedAt);
	if (Number.isNaN(fetchedMs)) return false;
	return Date.now() - fetchedMs < maxAgeMs;
}

export const weather = writable<WeatherState>({
	data: null,
	loading: false,
	error: null,
	lastUpdated: null
});

let activeRequestId = 0;
let activeController: AbortController | null = null;

export async function updateWeather(options: { force?: boolean } = {}) {
	const loc = get(location);
	if (loc.lat === null || loc.lon === null) return;

	const cached = readCachedWeather(loc.lat, loc.lon);
	const currentData = get(weather).data;
	const currentMatchesCity = currentData !== null && isSameCity(currentData, loc);

	if (
		!options.force &&
		cached &&
		currentMatchesCity &&
		currentData.fetchedAt === cached.fetchedAt &&
		isWeatherFresh(cached)
	) {
		return;
	}

	const reqId = ++activeRequestId;
	if (activeController) {
		activeController.abort();
	}
	const controller = new AbortController();
	activeController = controller;

	const loadingData = cached ?? (currentMatchesCity ? currentData : null);
	weather.set({
		data: loadingData,
		loading: true,
		error: null,
		lastUpdated: loadingData?.fetchedAt ?? null
	});

	try {
		const data = await fetchWeather(loc.lat, loc.lon, controller.signal);
		if (reqId !== activeRequestId) return;
		writeCachedWeather(loc.lat, loc.lon, data);
		weather.set({
			data,
			loading: false,
			error: null,
			lastUpdated: data.fetchedAt
		});
	} catch (e: unknown) {
		if (reqId !== activeRequestId) return;
		const message = e instanceof Error ? e.message : 'Unable to fetch live weather.';
		if (cached) {
			weather.set({
				data: { ...cached, isStaleCache: true, isOfflineFallback: false },
				loading: false,
				error: message,
				lastUpdated: cached.fetchedAt
			});
		} else {
			weather.set({
				data: null,
				loading: false,
				error: message,
				lastUpdated: null
			});
		}
	} finally {
		if (activeController === controller) {
			activeController = null;
		}
	}
}

/**
 * Explicit opt-in for users offline with no cached forecast for the selected city.
 */
export function loadSeasonalOfflineEstimate() {
	const loc = get(location);
	if (loc.lat === null || loc.lon === null) return;
	const estimate = buildFallbackWeather(loc.lat, new Date(), loc.lon);
	weather.set({
		data: estimate,
		loading: false,
		error: 'Offline seasonal estimate loaded',
		lastUpdated: estimate.fetchedAt
	});
}

let weatherLifecycleBound = false;

/**
 * Initializes weather fetching for location changes and foreground resumes when data
 * becomes stale. Unit-system toggles never refetch because WeatherData is canonical SI.
 */
export function initWeatherLifecycle() {
	if (!browser || weatherLifecycleBound) return;
	weatherLifecycleBound = true;

	let lastCoordsKey = '';
	location.subscribe((loc) => {
		if (loc.lat !== null && loc.lon !== null) {
			const coordsKey = makeCityKey(loc.lat, loc.lon);
			if (coordsKey !== lastCoordsKey) {
				lastCoordsKey = coordsKey;
				updateWeather({ force: true });
			}
		}
	});

	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') {
			const current = get(weather).data;
			if (!isWeatherFresh(current)) {
				updateWeather();
			}
		}
	});

	window.addEventListener('online', () => {
		const current = get(weather).data;
		if (!current || current.isStaleCache || current.isOfflineFallback || !isWeatherFresh(current)) {
			updateWeather({ force: true });
		}
	});
}
