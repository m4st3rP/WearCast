import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { isSameCity, mergeCityLists, type SavedCity } from '../utils/city-match';

export { isSameCity, mergeCityLists, type SavedCity };

export interface LocationState {
	lat: number | null;
	lon: number | null;
	name: string | null;
	country: string | null;
	isDefaultPreview: boolean;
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

const defaultLocation: LocationState = {
	lat: QUICK_CITIES[0].lat,
	lon: QUICK_CITIES[0].lon,
	name: QUICK_CITIES[0].name,
	country: QUICK_CITIES[0].country,
	isDefaultPreview: true,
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
				isDefaultPreview: Boolean(parsed.isDefaultPreview),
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
						isDefaultPreview: value.isDefaultPreview,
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
	const filtered = existing.filter((c) => !isSameCity(c, city, 0.02));
	return [city, ...filtered].slice(0, 6);
}

/**
 * Requests browser/device GPS location and resolves to `true` on success or `false` on error,
 * allowing dialogs to keep errors visible in place before closing.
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
			(position) => {
				const lat = Math.round(position.coords.latitude * 1000) / 1000;
				const lon = Math.round(position.coords.longitude * 1000) / 1000;
				const gpsCity: SavedCity = {
					name: 'Current Location',
					country: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
					lat,
					lon
				};
				location.update((l) => ({
					...l,
					lat,
					lon,
					name: gpsCity.name,
					country: gpsCity.country,
					isDefaultPreview: false,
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

export async function searchLocation(query: string) {
	const trimmed = query.trim();
	if (!trimmed) {
		location.update((l) => ({
			...l,
			error: 'Enter a city name to search.',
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
		isDefaultPreview: false,
		error: null,
		loading: false,
		searchResults: null,
		savedCities: upsertSavedCity(l.savedCities, { name, country, lat, lon })
	}));
}

export function clearSearchResults() {
	location.update((l) => ({ ...l, searchResults: null, error: null }));
}
