import { writable, get } from 'svelte/store';
import { browser } from '$app/environment';
import { location } from './location';
import { preferences } from './preferences';
import { buildFallbackWeather, fetchWeather, type WeatherData } from '../utils/weather';

export interface WeatherState {
	data: WeatherData | null;
	loading: boolean;
	error: string | null;
	lastUpdated: string | null;
}

const CACHE_KEY = 'wearcast-weather-cache-v2';

function readCache(lat: number, lon: number, unitSystem: 'metric' | 'imperial'): WeatherData | null {
	if (!browser) return null;
	try {
		const raw = window.localStorage.getItem(CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (
			parsed?.unitSystem === unitSystem &&
			Math.abs(parsed?.lat - lat) < 0.05 &&
			Math.abs(parsed?.lon - lon) < 0.05 &&
			parsed?.data?.hourly?.utci?.length > 0
		) {
			return parsed.data as WeatherData;
		}
	} catch {
		// Ignore corrupted cache
	}
	return null;
}

function writeCache(lat: number, lon: number, unitSystem: 'metric' | 'imperial', data: WeatherData) {
	if (!browser) return;
	try {
		window.localStorage.setItem(CACHE_KEY, JSON.stringify({ lat, lon, unitSystem, data }));
	} catch {
		// Ignore quota errors
	}
}

export const weather = writable<WeatherState>({
	data: null,
	loading: false,
	error: null,
	lastUpdated: null
});

let activeRequestId = 0;

export async function updateWeather() {
	const loc = get(location);
	const prefs = get(preferences);
	if (loc.lat === null || loc.lon === null) return;

	const reqId = ++activeRequestId;
	const cached = readCache(loc.lat, loc.lon, prefs.unitSystem);

	weather.update((w) => ({
		data: cached ?? w.data,
		loading: true,
		error: null,
		lastUpdated: cached?.fetchedAt ?? w.lastUpdated
	}));

	try {
		const data = await fetchWeather(loc.lat, loc.lon, prefs.unitSystem);
		if (reqId !== activeRequestId) return;
		writeCache(loc.lat, loc.lon, prefs.unitSystem, data);
		weather.set({
			data,
			loading: false,
			error: null,
			lastUpdated: data.fetchedAt
		});
	} catch (e: unknown) {
		if (reqId !== activeRequestId) return;
		const message = e instanceof Error ? e.message : 'Unable to fetch live weather.';
		const fallback = cached ?? buildFallbackWeather(loc.lat, prefs.unitSystem);
		weather.set({
			data: { ...fallback, isOfflineFallback: true },
			loading: false,
			error: message,
			lastUpdated: fallback.fetchedAt
		});
	}
}

if (browser) {
	let lastCoordsKey = '';
	location.subscribe((loc) => {
		if (loc.lat !== null && loc.lon !== null) {
			const coordsKey = `${loc.lat.toFixed(3)},${loc.lon.toFixed(3)}`;
			if (coordsKey !== lastCoordsKey) {
				lastCoordsKey = coordsKey;
				updateWeather();
			}
		}
	});

	let lastUnitSystem = get(preferences).unitSystem;
	preferences.subscribe((prefs) => {
		if (prefs.unitSystem !== lastUnitSystem) {
			lastUnitSystem = prefs.unitSystem;
			if (get(location).lat !== null) {
				updateWeather();
			}
		}
	});
}
