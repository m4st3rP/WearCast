import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { isSameCity, mergeCityLists, type SavedCity } from '../utils/city-match';

export { isSameCity, mergeCityLists, type SavedCity };

export interface LocationState {
	lat: number | null;
	lon: number | null;
	name: string | null;
	country: string | null;
	error: string | null;
	loading: boolean;
	searchResults: SavedCity[] | null;
	savedCities: SavedCity[];
}

export const QUICK_CITIES: SavedCity[] = [
	{ name: 'Berlin', country: 'Germany', lat: 52.52, lon: 13.405 },
	{ name: 'London', country: 'United Kingdom', lat: 51.5074, lon: -0.1278 },
	{ name: 'New York', country: 'United States', lat: 40.7128, lon: -74.006 },
	{ name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503 },
	{ name: 'Zurich', country: 'Switzerland', lat: 47.3769, lon: 8.5417 }
];

const SEARCH_TIMEOUT_MS = 10_000;
const REVERSE_GEO_TIMEOUT_MS = 5_000;

const defaultLocation: LocationState = {
	lat: QUICK_CITIES[0].lat,
	lon: QUICK_CITIES[0].lon,
	name: QUICK_CITIES[0].name,
	country: QUICK_CITIES[0].country,
	error: null,
	loading: false,
	searchResults: null,
	savedCities: QUICK_CITIES.slice(0, 3)
};

function loadInitialLocation(): LocationState {
	if (!browser) return defaultLocation;
	try {
		const raw = window.localStorage.getItem('wearcast-location');
		if (!raw) return defaultLocation;
		const parsed = JSON.parse(raw);
		if (
			typeof parsed?.lat === 'number' &&
			Number.isFinite(parsed.lat) &&
			typeof parsed?.lon === 'number' &&
			Number.isFinite(parsed.lon)
		) {
			const savedCities: SavedCity[] = Array.isArray(parsed.savedCities)
				? parsed.savedCities.filter(
						(c: unknown): c is SavedCity =>
							typeof c === 'object' &&
							c !== null &&
							typeof (c as SavedCity).name === 'string' &&
							typeof (c as SavedCity).lat === 'number' &&
							typeof (c as SavedCity).lon === 'number'
					)
				: [];
			return {
				...defaultLocation,
				lat: parsed.lat,
				lon: parsed.lon,
				name: parsed.name || 'Saved Location',
				country: parsed.country || null,
				savedCities: savedCities.length > 0 ? savedCities : defaultLocation.savedCities
			};
		}
		return defaultLocation;
	} catch {
		return defaultLocation;
	}
}

export const location = writable<LocationState>(loadInitialLocation());

if (browser) {
	location.subscribe((value) => {
		if (value.lat !== null && value.lon !== null) {
			try {
				window.localStorage.setItem(
					'wearcast-location',
					JSON.stringify({
						lat: value.lat,
						lon: value.lon,
						name: value.name,
						country: value.country,
						savedCities: value.savedCities
					})
				);
			} catch {
				// Ignore storage errors
			}
		}
	});
}

function upsertSavedCity(existing: SavedCity[], city: SavedCity): SavedCity[] {
	const filtered = existing.filter((c) => !isSameCity(c, city));
	return [city, ...filtered].slice(0, 6);
}

/**
 * Resolves GPS coordinates into a human-readable city and region name using BigDataCloud's
 * keyless client reverse-geocoding API, gracefully falling back to formatted coordinates offline.
 */
async function reverseGeocodeCoordinates(
	lat: number,
	lon: number
): Promise<{ name: string; country: string }> {
	const fallback = {
		name: 'Current Location',
		country: `${lat.toFixed(2)}, ${lon.toFixed(2)}`
	};

	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), REVERSE_GEO_TIMEOUT_MS);

	try {
		const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
		const res = await fetch(url, { signal: controller.signal });
		if (!res.ok) return fallback;
		const data = await res.json();
		const placeName =
			(typeof data.city === 'string' && data.city.trim()) ||
			(typeof data.locality === 'string' && data.locality.trim()) ||
			(typeof data.principalSubdivision === 'string' && data.principalSubdivision.trim()) ||
			'';
		if (!placeName) return fallback;

		const regionParts = [
			data.principalSubdivision && data.principalSubdivision !== placeName
				? String(data.principalSubdivision).trim()
				: '',
			data.countryName ? String(data.countryName).trim() : ''
		].filter(Boolean);

		return {
			name: placeName,
			country: regionParts.join(', ') || fallback.country
		};
	} catch {
		return fallback;
	} finally {
		clearTimeout(timeoutId);
	}
}

/**
 * Requests browser/device GPS location, reverse-geocodes it to a real city name when online,
 * and resolves to `true` on success or `false` on error.
 */
export function requestLocation(): Promise<boolean> {
	if (!browser || !('geolocation' in navigator)) {
		location.update((l) => ({
			...l,
			loading: false,
			error: 'Geolocation is not supported on this device.'
		}));
		return Promise.resolve(false);
	}

	location.update((l) => ({ ...l, loading: true, error: null }));

	return new Promise<boolean>((resolve) => {
		navigator.geolocation.getCurrentPosition(
			async (position) => {
				const lat = Math.round(position.coords.latitude * 1000) / 1000;
				const lon = Math.round(position.coords.longitude * 1000) / 1000;
				const resolvedPlace = await reverseGeocodeCoordinates(lat, lon);
				const gpsCity: SavedCity = {
					name: resolvedPlace.name,
					country: resolvedPlace.country,
					lat,
					lon
				};
				location.update((l) => ({
					...l,
					lat,
					lon,
					name: gpsCity.name,
					country: gpsCity.country,
					error: null,
					loading: false,
					searchResults: null,
					savedCities: upsertSavedCity(l.savedCities, gpsCity)
				}));
				resolve(true);
			},
			(error) => {
				location.update((l) => ({
					...l,
					loading: false,
					error: error.message || 'Unable to read GPS location. Try searching for your city.'
				}));
				resolve(false);
			},
			{ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
		);
	});
}

let activeSearchId = 0;
let activeSearchController: AbortController | null = null;

export async function searchLocation(query: string, options: { silentEmpty?: boolean } = {}) {
	const trimmed = query.trim();
	if (!trimmed) {
		location.update((l) => ({
			...l,
			error: options.silentEmpty ? null : 'Enter a city name to search.',
			searchResults: null,
			loading: false
		}));
		return;
	}

	const searchId = ++activeSearchId;
	if (activeSearchController) {
		activeSearchController.abort();
	}
	const controller = new AbortController();
	activeSearchController = controller;
	const timeoutId = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

	location.update((l) => ({ ...l, loading: true, error: null }));
	try {
		const res = await fetch(
			`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`,
			{ signal: controller.signal }
		);
		if (searchId !== activeSearchId) return;
		if (!res.ok) throw new Error('Geocoding unavailable');
		const data = await res.json();
		if (searchId !== activeSearchId) return;

		if (data.results && data.results.length > 0) {
			const results: SavedCity[] = data.results.map(
				(r: {
					name: string;
					latitude: number;
					longitude: number;
					country?: string;
					admin1?: string;
				}) => ({
					name: r.name,
					lat: r.latitude,
					lon: r.longitude,
					country: [r.admin1, r.country].filter(Boolean).join(', ')
				})
			);
			location.update((l) => ({ ...l, searchResults: results, loading: false, error: null }));
		} else {
			location.update((l) => ({
				...l,
				error: `No cities matched "${trimmed}".`,
				loading: false,
				searchResults: []
			}));
		}
	} catch {
		if (searchId !== activeSearchId) return;
		const localMatches = QUICK_CITIES.filter(
			(c) =>
				c.name.toLowerCase().includes(trimmed.toLowerCase()) ||
				c.country.toLowerCase().includes(trimmed.toLowerCase())
		);
		if (localMatches.length > 0) {
			location.update((l) => ({
				...l,
				searchResults: localMatches,
				loading: false,
				error: null
			}));
		} else {
			location.update((l) => ({
				...l,
				error: 'Could not reach city search. Check your connection or pick a saved city.',
				loading: false,
				searchResults: null
			}));
		}
	} finally {
		clearTimeout(timeoutId);
		if (activeSearchController === controller) {
			activeSearchController = null;
		}
	}
}

export function setLocationManual(name: string, lat: number, lon: number, country = '') {
	location.update((l) => ({
		...l,
		lat,
		lon,
		name,
		country: country || null,
		error: null,
		loading: false,
		searchResults: null,
		savedCities: upsertSavedCity(l.savedCities, { name, country, lat, lon })
	}));
}

export function pinSavedCity(city: SavedCity) {
	location.update((l) => ({
		...l,
		savedCities: upsertSavedCity(l.savedCities, city)
	}));
}

export function removeSavedCity(city: SavedCity) {
	location.update((l) => {
		const remaining = l.savedCities.filter((c) => !isSameCity(c, city));
		return {
			...l,
			savedCities: remaining
		};
	});
}

export function clearSearchResults() {
	location.update((l) => ({ ...l, searchResults: null, error: null }));
}
