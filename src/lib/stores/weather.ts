import { writable, get } from 'svelte/store';
import { browser } from '$app/environment';
import { location } from './location';
import { buildFallbackWeather, fetchWeather, type WeatherData } from '../utils/weather';

export interface WeatherState {
	data: WeatherData | null;
	loading: boolean;
	error: string | null;
	lastUpdated: string | null;
}

const CACHE_KEY = 'wearcast-weather-cache-v3';
const MAX_CACHED_CITIES = 6;
export const WEATHER_STALE_MS = 30 * 60 * 1000; // 30 minutes
export const WEATHER_MAX_OFFLINE_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours

interface CachedCityEntry {
	key: string;
	lat: number;
	lon: number;
	savedAt: number;
	data: WeatherData;
}

function makeCityKey(lat: number, lon: number): string {
	return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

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
				entry.data?.schemaVersion === 2 &&
				Array.isArray(entry.data?.hourly?.utci) &&
				entry.data.hourly.utci.length > 0
		);
	} catch {
		return [];
	}
}

function readCachedWeather(
	lat: number,
	lon: number,
	maxAgeMs = WEATHER_MAX_OFFLINE_AGE_MS
): WeatherData | null {
	const entries = readCacheMap();
	const now = Date.now();
	const match = entries.find(
		(e) =>
			Math.abs(e.lat - lat) < 0.05 &&
			Math.abs(e.lon - lon) < 0.05 &&
			now - e.savedAt <= maxAgeMs
	);
	return match ? match.data : null;
}

function writeCachedWeather(lat: number, lon: number, data: WeatherData) {
	if (!browser) return;
	try {
		const key = makeCityKey(lat, lon);
		const existing = readCacheMap().filter((e) => e.key !== key);
		const updated: CachedCityEntry[] = [
			{ key, lat, lon, savedAt: Date.now(), data },
			...existing
		].slice(0, MAX_CACHED_CITIES);
		window.localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
	} catch {
		// Ignore quota errors
	}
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

	// Skip redundant network calls when fresh data for this exact city is already loaded
	if (!options.force && cached && currentData?.fetchedAt === cached.fetchedAt && isWeatherFresh(cached)) {
		return;
	}

	const reqId = ++activeRequestId;
	if (activeController) {
		activeController.abort();
	}
	const controller = new AbortController();
	activeController = controller;

	weather.update((w) => ({
		data: cached ?? w.data,
		loading: true,
		error: null,
		lastUpdated: cached?.fetchedAt ?? w.lastUpdated
	}));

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
			// Do not silently fabricate fake weather when offline with no cache;
			// expose the error state so the user can retry or opt into a seasonal estimate.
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
	if (loc.lat === null) return;
	const estimate = buildFallbackWeather(loc.lat);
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
			const coordsKey = `${loc.lat.toFixed(3)},${loc.lon.toFixed(3)}`;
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
