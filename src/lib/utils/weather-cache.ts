import { isSameCity, makeCityKey } from './city-match';
import type { WeatherData } from './weather';

export const MAX_CACHED_CITIES = 6;
export const WEATHER_MAX_OFFLINE_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours

export interface CachedCityEntry {
	key: string;
	lat: number;
	lon: number;
	savedAt: number;
	data: WeatherData;
}

/**
 * Pure cache insertion using unified `isSameCity` deduplication so nearby GPS fixes
 * never occupy duplicate slots in the bounded LRU cache.
 */
export function upsertCachedCityEntry(
	existing: CachedCityEntry[],
	lat: number,
	lon: number,
	data: WeatherData,
	savedAt: number = Date.now(),
	maxCities = MAX_CACHED_CITIES
): CachedCityEntry[] {
	const key = makeCityKey(lat, lon);
	const deduplicated = existing.filter((e) => !isSameCity(e, { lat, lon }));
	return [{ key, lat, lon, savedAt, data }, ...deduplicated].slice(0, maxCities);
}

/**
 * Pure cache lookup using unified `isSameCity` tolerance and max-age filtering.
 */
export function findCachedCityWeather(
	entries: CachedCityEntry[],
	lat: number,
	lon: number,
	nowMs: number = Date.now(),
	maxAgeMs = WEATHER_MAX_OFFLINE_AGE_MS
): WeatherData | null {
	const match = entries.find(
		(e) => isSameCity(e, { lat, lon }) && nowMs - e.savedAt <= maxAgeMs
	);
	return match ? match.data : null;
}
