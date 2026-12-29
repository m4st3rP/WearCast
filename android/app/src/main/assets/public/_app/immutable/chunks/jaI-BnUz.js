import { D as if_block, E as clsx, H as template_effect, J as first_child, M as from_svg, Z as sibling, at as reset, c as get, f as set_attribute, i as prop, it as next, k as append, l as writable, q as child, y as set_class } from "./-MMVJuln.js";
import "./CsadJ53v.js";
import "./BynlILVK.js";
// src/lib/utils/city-match.ts
var CITY_MATCH_TOLERANCE = .03;
function makeCityKey(lat, lon) {
	return `${lat.toFixed(3)},${lon.toFixed(3)}`;
}
/**
* Compares two coordinates using both latitude and longitude so distinct cities
* sharing a name (e.g. London, UK vs London, Ontario) never collide.
*/
function isSameCity(a, b, tolerance = CITY_MATCH_TOLERANCE) {
	if (a.lat === null || a.lon === null || b.lat === null || b.lon === null) return false;
	return Math.abs(a.lat - b.lat) < tolerance && Math.abs(a.lon - b.lon) < tolerance;
}
function mergeCityLists(saved, quick, max = 6) {
	const merged = [...saved];
	for (const q of quick) if (!merged.some((s) => isSameCity(s, q))) merged.push(q);
	return merged.slice(0, max);
}
// src/lib/stores/location.ts
var QUICK_CITIES = [
	{
		name: "Berlin",
		country: "Germany",
		lat: 52.52,
		lon: 13.405
	},
	{
		name: "London",
		country: "United Kingdom",
		lat: 51.5074,
		lon: -.1278
	},
	{
		name: "New York",
		country: "United States",
		lat: 40.7128,
		lon: -74.006
	},
	{
		name: "Tokyo",
		country: "Japan",
		lat: 35.6762,
		lon: 139.6503
	},
	{
		name: "Zurich",
		country: "Switzerland",
		lat: 47.3769,
		lon: 8.5417
	}
];
var SEARCH_TIMEOUT_MS = 1e4;
var REVERSE_GEO_TIMEOUT_MS = 5e3;
var defaultLocation = {
	lat: QUICK_CITIES[0].lat,
	lon: QUICK_CITIES[0].lon,
	name: QUICK_CITIES[0].name,
	country: QUICK_CITIES[0].country,
	error: null,
	loading: false,
	searchResults: null,
	savedCities: QUICK_CITIES.slice(0, 3)
};
function loadInitialLocation() {
	try {
		const raw = window.localStorage.getItem("wearcast-location");
		if (!raw) return defaultLocation;
		const parsed = JSON.parse(raw);
		if (typeof parsed?.lat === "number" && Number.isFinite(parsed.lat) && typeof parsed?.lon === "number" && Number.isFinite(parsed.lon)) {
			const savedCities = Array.isArray(parsed.savedCities) ? parsed.savedCities.filter((c) => typeof c === "object" && c !== null && typeof c.name === "string" && typeof c.lat === "number" && typeof c.lon === "number") : [];
			return {
				...defaultLocation,
				lat: parsed.lat,
				lon: parsed.lon,
				name: parsed.name || "Saved Location",
				country: parsed.country || null,
				savedCities: savedCities.length > 0 ? savedCities : defaultLocation.savedCities
			};
		}
		return defaultLocation;
	} catch {
		return defaultLocation;
	}
}
var location = writable(loadInitialLocation());
location.subscribe((value) => {
	if (value.lat !== null && value.lon !== null) try {
		window.localStorage.setItem("wearcast-location", JSON.stringify({
			lat: value.lat,
			lon: value.lon,
			name: value.name,
			country: value.country,
			savedCities: value.savedCities
		}));
	} catch {}
});
function upsertSavedCity(existing, city) {
	return [city, ...existing.filter((c) => !isSameCity(c, city))].slice(0, 6);
}
/**
* Resolves GPS coordinates into a human-readable city and region name using BigDataCloud's
* keyless client reverse-geocoding API, gracefully falling back to formatted coordinates offline.
*/
async function reverseGeocodeCoordinates(lat, lon) {
	const fallback = {
		name: "Current Location",
		country: `${lat.toFixed(2)}, ${lon.toFixed(2)}`
	};
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), REVERSE_GEO_TIMEOUT_MS);
	try {
		const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
		const res = await fetch(url, { signal: controller.signal });
		if (!res.ok) return fallback;
		const data = await res.json();
		const placeName = typeof data.city === "string" && data.city.trim() || typeof data.locality === "string" && data.locality.trim() || typeof data.principalSubdivision === "string" && data.principalSubdivision.trim() || "";
		if (!placeName) return fallback;
		return {
			name: placeName,
			country: [data.principalSubdivision && data.principalSubdivision !== placeName ? String(data.principalSubdivision).trim() : "", data.countryName ? String(data.countryName).trim() : ""].filter(Boolean).join(", ") || fallback.country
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
function requestLocation() {
	if (!("geolocation" in navigator)) {
		location.update((l) => ({
			...l,
			loading: false,
			error: "Geolocation is not supported on this device."
		}));
		return Promise.resolve(false);
	}
	location.update((l) => ({
		...l,
		loading: true,
		error: null
	}));
	return new Promise((resolve) => {
		navigator.geolocation.getCurrentPosition(async (position) => {
			const lat = Math.round(position.coords.latitude * 1e3) / 1e3;
			const lon = Math.round(position.coords.longitude * 1e3) / 1e3;
			const resolvedPlace = await reverseGeocodeCoordinates(lat, lon);
			const gpsCity = {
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
		}, (error) => {
			location.update((l) => ({
				...l,
				loading: false,
				error: error.message || "Unable to read GPS location. Try searching for your city."
			}));
			resolve(false);
		}, {
			enableHighAccuracy: false,
			timeout: 1e4,
			maximumAge: 3e5
		});
	});
}
var activeSearchId = 0;
var activeSearchController = null;
async function searchLocation(query, options = {}) {
	const trimmed = query.trim();
	if (!trimmed) {
		location.update((l) => ({
			...l,
			error: options.silentEmpty ? null : "Enter a city name to search.",
			searchResults: null,
			loading: false
		}));
		return;
	}
	const searchId = ++activeSearchId;
	if (activeSearchController) activeSearchController.abort();
	const controller = new AbortController();
	activeSearchController = controller;
	const timeoutId = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
	location.update((l) => ({
		...l,
		loading: true,
		error: null
	}));
	try {
		const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`, { signal: controller.signal });
		if (searchId !== activeSearchId) return;
		if (!res.ok) throw new Error("Geocoding unavailable");
		const data = await res.json();
		if (searchId !== activeSearchId) return;
		if (data.results && data.results.length > 0) {
			const results = data.results.map((r) => ({
				name: r.name,
				lat: r.latitude,
				lon: r.longitude,
				country: [r.admin1, r.country].filter(Boolean).join(", ")
			}));
			location.update((l) => ({
				...l,
				searchResults: results,
				loading: false,
				error: null
			}));
		} else location.update((l) => ({
			...l,
			error: `No cities matched "${trimmed}".`,
			loading: false,
			searchResults: []
		}));
	} catch {
		if (searchId !== activeSearchId) return;
		const localMatches = QUICK_CITIES.filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()) || c.country.toLowerCase().includes(trimmed.toLowerCase()));
		if (localMatches.length > 0) location.update((l) => ({
			...l,
			searchResults: localMatches,
			loading: false,
			error: null
		}));
		else location.update((l) => ({
			...l,
			error: "Could not reach city search. Check your connection or pick a saved city.",
			loading: false,
			searchResults: null
		}));
	} finally {
		clearTimeout(timeoutId);
		if (activeSearchController === controller) activeSearchController = null;
	}
}
function setLocationManual(name, lat, lon, country = "") {
	location.update((l) => ({
		...l,
		lat,
		lon,
		name,
		country: country || null,
		error: null,
		loading: false,
		searchResults: null,
		savedCities: upsertSavedCity(l.savedCities, {
			name,
			country,
			lat,
			lon
		})
	}));
}
function pinSavedCity(city) {
	location.update((l) => ({
		...l,
		savedCities: upsertSavedCity(l.savedCities, city)
	}));
}
function removeSavedCity(city) {
	location.update((l) => {
		const remaining = l.savedCities.filter((c) => !isSameCity(c, city));
		return {
			...l,
			savedCities: remaining
		};
	});
}
function clearSearchResults() {
	location.update((l) => ({
		...l,
		searchResults: null,
		error: null
	}));
}
// src/lib/utils/utci.ts
function celsiusToFahrenheit(c) {
	return c * 9 / 5 + 32;
}
function fahrenheitToCelsius(f) {
	return (f - 32) * 5 / 9;
}
function kmhToMph(kmh) {
	return kmh * .621371;
}
function round1(n) {
	return Math.round(n * 10) / 10;
}
function displayTempFromCelsius(c, unitSystem) {
	return Math.round(unitSystem === "imperial" ? celsiusToFahrenheit(c) : c);
}
function celsiusFromDisplayTemp(displayTemp, unitSystem) {
	return round1(unitSystem === "imperial" ? fahrenheitToCelsius(displayTemp) : displayTemp);
}
function formatTempFromCelsius(c, unitSystem) {
	const unitSym = unitSystem === "imperial" ? "°F" : "°C";
	return `${displayTempFromCelsius(c, unitSystem)}${unitSym}`;
}
function formatTempDeltaFromCelsius(deltaC, unitSystem, options = {}) {
	const unitSym = unitSystem === "imperial" ? "°F" : "°C";
	const scaled = unitSystem === "imperial" ? deltaC * 1.8 : deltaC;
	let value;
	if (options.allowHalf) value = Math.round(scaled * 2) / 2;
	else value = Math.round(scaled);
	if (options.minOne && Math.abs(value) < 1) value = value < 0 ? -1 : 1;
	return `${options.signed && value > 0 ? "+" : ""}${value}${unitSym}`;
}
function convertWindFromKmh(kmh, unitSystem) {
	return round1(unitSystem === "imperial" ? kmhToMph(kmh) : kmh);
}
function formatWindFromKmh(kmh, unitSystem) {
	return `${Math.round(convertWindFromKmh(kmh, unitSystem))} ${unitSystem === "imperial" ? "mph" : "km/h"}`;
}
function smoothPositive(x, smoothness) {
	return .5 * (x + Math.sqrt(x * x + smoothness));
}
/**
* Computes the smooth C∞-continuous UTCI-calibrated felt temperature (°C) along with its
* individual physical contributors (wind chill/warming, solar/sky radiation, humidity load).
* Identical math is mirrored in Android's WearCastEngine.java and verified by golden vectors.
*/
function calculateUtciBreakdown(tempC, relativeHumidity, windSpeedKmh, shortwaveRadiation = 0) {
	const t = Number.isFinite(tempC) ? Math.max(-50, Math.min(50, tempC)) : 15;
	const rh = Math.max(5, Math.min(100, Number.isFinite(relativeHumidity) ? relativeHumidity : 50));
	const windMs = Math.max(.5, Math.min(17, (Number.isFinite(windSpeedKmh) ? windSpeedKmh : 5) / 3.6));
	const solar = Math.max(0, Math.min(1100, Number.isFinite(shortwaveRadiation) ? shortwaveRadiation : 0));
	const es = 6.1094 * Math.exp(17.625 * t / (t + 243.04));
	const vp = rh / 100 * es;
	const windAttenuation = 1 / (1 + .08 * windMs);
	const radiationEffect = .25 * (-1.2 * Math.exp(-solar / 25) + 28 * Math.tanh(solar / 32 * windAttenuation / 28));
	const windDelta = Math.max(0, windMs - .5);
	const softBelowSkin = smoothPositive(34 - t, 16);
	const windEffect = (t - 34) / 34 * (1.15 + 1.25 * (softBelowSkin / 34)) * Math.pow(windDelta, .65);
	const warmGate = 1 / (1 + Math.exp(-(t - 20) / 3.5));
	const excessVp = smoothPositive(vp - 12, 9);
	const warmExcessT = smoothPositive(t - 20, 9);
	const warmHumidity = warmGate * .095 * excessVp * (1 + warmExcessT * .06);
	const coldGate = 1 / (1 + Math.exp((t - 6) / 2.5));
	const dampExcess = smoothPositive(rh - 75, 25);
	const humidityEffect = warmHumidity + -.028 * coldGate * dampExcess;
	const utci = round1(t + radiationEffect + windEffect + humidityEffect);
	return {
		airTempC: round1(t),
		utciC: utci,
		totalDeltaC: round1(utci - t),
		windEffectC: round1(windEffect),
		radiationEffectC: round1(radiationEffect),
		humidityEffectC: round1(humidityEffect)
	};
}
/**
* Smooth, C∞-continuous UTCI-calibrated biometeorological felt temperature estimator (°C).
*/
function calculateUtciCelsius(tempC, relativeHumidity, windSpeedKmh, shortwaveRadiation = 0) {
	return calculateUtciBreakdown(tempC, relativeHumidity, windSpeedKmh, shortwaveRadiation).utciC;
}
/**
* Formats a concise human-readable explanation of why UTCI differs from air temperature.
* Example: "Wind −4°C · Sun +2°C" or "Close to air temperature".
*/
function formatUtciBreakdown(breakdown, unitSystem) {
	const items = [];
	if (Math.abs(breakdown.windEffectC) >= .4) items.push({
		label: "Wind",
		deltaC: breakdown.windEffectC
	});
	if (Math.abs(breakdown.radiationEffectC) >= .4) items.push({
		label: breakdown.radiationEffectC > 0 ? "Sun" : "Sky",
		deltaC: breakdown.radiationEffectC
	});
	if (Math.abs(breakdown.humidityEffectC) >= .4) items.push({
		label: "Humidity",
		deltaC: breakdown.humidityEffectC
	});
	if (items.length === 0) return "Matches air temperature closely";
	items.sort((a, b) => Math.abs(b.deltaC) - Math.abs(a.deltaC));
	return items.map((item) => {
		const scaled = unitSystem === "imperial" ? item.deltaC * 1.8 : item.deltaC;
		const rounded = Math.round(scaled);
		if (rounded === 0) {
			const halfVal = Math.round(scaled * 2) / 2;
			const formatted = `${halfVal > 0 ? "+" : ""}${halfVal}${unitSystem === "imperial" ? "°F" : "°C"}`.replace("-", "−");
			return `${item.label} ${formatted}`;
		}
		const formatted = `${rounded > 0 ? "+" : ""}${rounded}${unitSystem === "imperial" ? "°F" : "°C"}`.replace("-", "−");
		return `${item.label} ${formatted}`;
	}).join(" · ");
}
function getThermalBand(utciCelsius) {
	if (utciCelsius <= -5) return {
		label: "Severe Cold",
		shortLabel: "Freezing",
		tone: "freezing",
		description: "Sub-zero wind chill — full thermal insulation and wind protection needed."
	};
	if (utciCelsius <= 4) return {
		label: "Cold",
		shortLabel: "Cold",
		tone: "cold",
		description: "Crisp winter feel — insulated coat and warm layers recommended."
	};
	if (utciCelsius <= 12) return {
		label: "Chilly",
		shortLabel: "Chilly",
		tone: "cool",
		description: "Brisk air — a jacket or layered mid-layer keeps you comfortable."
	};
	if (utciCelsius <= 19) return {
		label: "Mild & Comfortable",
		shortLabel: "Mild",
		tone: "mild",
		description: "Easy transitional weather — light layering adapts to shade and sun."
	};
	if (utciCelsius <= 26) return {
		label: "Warm",
		shortLabel: "Warm",
		tone: "warm",
		description: "Pleasant warmth — single breathable layer works best."
	};
	return {
		label: "Hot",
		shortLabel: "Hot",
		tone: "hot",
		description: "High thermal load — ultra-light, airy fabrics and sun protection."
	};
}
function classifyPrecipKind(weatherCode) {
	if (weatherCode === 56 || weatherCode === 57 || weatherCode === 66 || weatherCode === 67) return "freezing";
	if (weatherCode >= 71 && weatherCode <= 77 || weatherCode === 85 || weatherCode === 86) return "snow";
	if (weatherCode >= 51 && weatherCode <= 55 || weatherCode >= 61 && weatherCode <= 65 || weatherCode >= 80 && weatherCode <= 82 || weatherCode >= 95) return "rain";
	return "none";
}
function getWeatherCodeInfo(code, isDay = true) {
	if (code === 0) return {
		label: isDay ? "Clear Sky" : "Clear Night",
		icon: isDay ? "clear-day" : "clear-night",
		isPrecipitating: false,
		precipKind: "none",
		isHeavyPrecip: false
	};
	if (code === 1 || code === 2) return {
		label: code === 1 ? "Mostly Clear" : "Partly Cloudy",
		icon: "partly-cloudy",
		isPrecipitating: false,
		precipKind: "none",
		isHeavyPrecip: false
	};
	if (code === 3) return {
		label: "Overcast",
		icon: "cloudy",
		isPrecipitating: false,
		precipKind: "none",
		isHeavyPrecip: false
	};
	if (code === 45 || code === 48) return {
		label: "Foggy",
		icon: "fog",
		isPrecipitating: false,
		precipKind: "none",
		isHeavyPrecip: false
	};
	if (code === 56 || code === 57) return {
		label: "Freezing Drizzle",
		icon: "snow",
		isPrecipitating: true,
		precipKind: "freezing",
		isHeavyPrecip: code === 57
	};
	if (code >= 51 && code <= 55) return {
		label: "Light Drizzle",
		icon: "drizzle",
		isPrecipitating: true,
		precipKind: "rain",
		isHeavyPrecip: false
	};
	if (code === 66 || code === 67) return {
		label: code === 67 ? "Heavy Freezing Rain" : "Freezing Rain",
		icon: "snow",
		isPrecipitating: true,
		precipKind: "freezing",
		isHeavyPrecip: code === 67
	};
	if (code >= 61 && code <= 65 || code >= 80 && code <= 82) {
		const heavy = code === 65 || code === 82;
		return {
			label: heavy ? "Heavy Rain" : "Rain Showers",
			icon: "rain",
			isPrecipitating: true,
			precipKind: "rain",
			isHeavyPrecip: heavy
		};
	}
	if (code >= 71 && code <= 77 || code === 85 || code === 86) {
		const heavy = code === 75 || code === 86;
		return {
			label: heavy ? "Heavy Snow" : "Snowfall",
			icon: "snow",
			isPrecipitating: true,
			precipKind: "snow",
			isHeavyPrecip: heavy
		};
	}
	if (code >= 95) return {
		label: "Thunderstorm",
		icon: "storm",
		isPrecipitating: true,
		precipKind: "rain",
		isHeavyPrecip: true
	};
	return {
		label: "Variable Skies",
		icon: "partly-cloudy",
		isPrecipitating: false,
		precipKind: "none",
		isHeavyPrecip: false
	};
}
// src/lib/utils/weather.ts
var FETCH_TIMEOUT_MS = 12e3;
/**
* Computes the current calendar date (YYYY-MM-DD) in a target UTC offset (in seconds)
* so cached weather payloads stay aligned with the queried city's live timezone.
*/
function getDateKeyForUtcOffset(utcOffsetSeconds, now = /* @__PURE__ */ new Date()) {
	const shifted = new Date(now.getTime() + utcOffsetSeconds * 1e3);
	return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}
/**
* Computes the current local hour string (YYYY-MM-DDTHH:00) in a target UTC offset
* so stale cached forecasts advance through their hourly timeline rather than freezing.
*/
function getLocalHourIsoForUtcOffset(utcOffsetSeconds, now = /* @__PURE__ */ new Date()) {
	const shifted = new Date(now.getTime() + utcOffsetSeconds * 1e3);
	return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}T${String(shifted.getUTCHours()).padStart(2, "0")}:00`;
}
/**
* Matches an ISO local timestamp (e.g. "2026-12-20T14:15")
* against `hourly.time` (e.g. "2026-12-20T14:00") without UTC drift.
*/
function findCurrentHourIndex(hourlyTimes, currentLocalTime) {
	if (hourlyTimes.length === 0) return 0;
	if (currentLocalTime && currentLocalTime.length >= 13) {
		const targetHour = `${currentLocalTime.slice(0, 13)}:00`;
		const exactIdx = hourlyTimes.indexOf(targetHour);
		if (exactIdx !== -1) return exactIdx;
		let closestTargetIdx = 0;
		for (let i = 0; i < hourlyTimes.length; i++) if (hourlyTimes[i] <= targetHour) closestTargetIdx = i;
		else break;
		return closestTargetIdx;
	}
	const nowMs = Date.now();
	let closestIdx = 0;
	let smallestDiff = 1e400;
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
* Resolves the live current hour index in a WeatherData payload.
* When live/fresh, aligns with Open-Meteo's `current.time`; when cached/stale,
* advances cleanly to the city's current clock hour using `utcOffsetSeconds`.
*/
function resolveLiveHourIndex(weather, now = /* @__PURE__ */ new Date()) {
	const liveCityHourIso = getLocalHourIsoForUtcOffset(weather.utcOffsetSeconds, now);
	const fetchedMs = Date.parse(weather.fetchedAt);
	if (Boolean(weather.isStaleCache) || !Number.isNaN(fetchedMs) && now.getTime() - fetchedMs >= 27e5) {
		const exactLive = weather.hourly.time.indexOf(liveCityHourIso);
		if (exactLive !== -1) return exactLive;
		return findCurrentHourIndex(weather.hourly.time, liveCityHourIso);
	}
	return findCurrentHourIndex(weather.hourly.time, weather.current.time);
}
/**
* Fetches 14 days of hourly and daily weather from Open-Meteo in canonical SI units (°C, km/h)
* and computes UTCI-calibrated felt temperature locally. Includes an AbortController timeout
* so slow mobile networks never hang indefinitely.
*/
async function fetchWeather(lat, lon, signal) {
	const url = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
		latitude: String(lat),
		longitude: String(lon),
		current: "temperature_2m,relative_humidity_2m,is_day,precipitation,weather_code,wind_speed_10m",
		hourly: "temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,shortwave_radiation,uv_index,is_day",
		daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset",
		forecast_days: "14",
		timezone: "auto"
	}).toString()}`;
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
	const onExternalAbort = () => controller.abort();
	if (signal) {
		if (signal.aborted) controller.abort();
		else signal.addEventListener("abort", onExternalAbort, { once: true });
	}
	let res;
	try {
		res = await fetch(url, { signal: controller.signal });
	} catch (err) {
		if (controller.signal.aborted && !signal?.aborted) throw new Error("Weather request timed out. Check your connection.");
		throw err;
	} finally {
		clearTimeout(timeoutId);
		if (signal) signal.removeEventListener("abort", onExternalAbort);
	}
	if (!res.ok) {
		let reason = `Weather service returned HTTP ${res.status}`;
		try {
			const errJson = await res.json();
			if (errJson?.reason) reason = errJson.reason;
		} catch {}
		throw new Error(reason);
	}
	const data = await res.json();
	const hourlyTime = data.hourly?.time ?? [];
	const hourlyTempC = data.hourly?.temperature_2m ?? [];
	const hourlyHumidity = data.hourly?.relative_humidity_2m ?? [];
	const hourlyWindKmh = data.hourly?.wind_speed_10m ?? [];
	const hourlySolar = data.hourly?.shortwave_radiation ?? [];
	const hourlyPrecipProb = data.hourly?.precipitation_probability ?? [];
	const hourlyPrecipMm = data.hourly?.precipitation ?? [];
	const hourlyUv = data.hourly?.uv_index ?? [];
	const hourlyCode = data.hourly?.weather_code ?? [];
	const hourlyIsDayNum = data.hourly?.is_day ?? [];
	const hourlyUtciC = hourlyTime.map((_, i) => calculateUtciCelsius(hourlyTempC[i] ?? 15, hourlyHumidity[i] ?? 55, hourlyWindKmh[i] ?? 8, hourlySolar[i] ?? 0));
	const currentIdx = findCurrentHourIndex(hourlyTime, data.current?.time);
	const currentTempC = data.current?.temperature_2m ?? hourlyTempC[currentIdx] ?? 15;
	const currentHumidity = data.current?.relative_humidity_2m ?? hourlyHumidity[currentIdx] ?? 55;
	const currentWindKmh = data.current?.wind_speed_10m ?? hourlyWindKmh[currentIdx] ?? 8;
	const currentSolar = hourlySolar[currentIdx] ?? 0;
	const currentUtciC = calculateUtciCelsius(currentTempC, currentHumidity, currentWindKmh, currentSolar);
	const utcOffsetSeconds = typeof data.utc_offset_seconds === "number" && Number.isFinite(data.utc_offset_seconds) ? data.utc_offset_seconds : 0;
	const currentTimeStr = data.current?.time || hourlyTime[currentIdx] || (/* @__PURE__ */ new Date()).toISOString().slice(0, 16);
	const currentDate = currentTimeStr.slice(0, 10);
	const dailyDates = data.daily?.time ?? [];
	const dailySunrise = data.daily?.sunrise ?? [];
	const dailySunset = data.daily?.sunset ?? [];
	const dailyDays = dailyDates.map((dateStr, idx) => {
		const dayUtcIs = [];
		for (let h = 0; h < hourlyTime.length; h++) if (hourlyTime[h].startsWith(dateStr)) dayUtcIs.push(hourlyUtciC[h]);
		const dayUtciMinC = dayUtcIs.length > 0 ? Math.min(...dayUtcIs) : data.daily.temperature_2m_min?.[idx] ?? 10;
		const dayUtciMaxC = dayUtcIs.length > 0 ? Math.max(...dayUtcIs) : data.daily.temperature_2m_max?.[idx] ?? 18;
		return {
			date: dateStr,
			weatherCode: data.daily.weather_code?.[idx] ?? 2,
			tempMax: round1(data.daily.temperature_2m_max?.[idx] ?? 18),
			tempMin: round1(data.daily.temperature_2m_min?.[idx] ?? 10),
			utciMax: round1(dayUtciMaxC),
			utciMin: round1(dayUtciMinC),
			precipProbMax: Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0),
			precipSum: round1(data.daily.precipitation_sum?.[idx] ?? 0),
			windMax: round1(data.daily.wind_speed_10m_max?.[idx] ?? 10),
			uvMax: round1(data.daily.uv_index_max?.[idx] ?? 2),
			sunrise: dailySunrise[idx] ?? void 0,
			sunset: dailySunset[idx] ?? void 0
		};
	});
	const todayDaily = dailyDays.find((d) => d.date === currentDate) ?? dailyDays[0] ?? {
		precipProbMax: 0,
		tempMax: round1(currentTempC + 3),
		tempMin: round1(currentTempC - 3),
		uvMax: round1(hourlyUv[currentIdx] ?? 1),
		sunrise: void 0,
		sunset: void 0
	};
	return {
		schemaVersion: 3,
		lat,
		lon,
		timezone: data.timezone || "UTC",
		utcOffsetSeconds,
		currentDate,
		fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
		isOfflineFallback: false,
		isStaleCache: false,
		current: {
			time: currentTimeStr,
			temp: round1(currentTempC),
			utci: round1(currentUtciC),
			humidity: Math.round(currentHumidity),
			weatherCode: data.current?.weather_code ?? hourlyCode[currentIdx] ?? 2,
			windSpeed: round1(currentWindKmh),
			uvIndex: round1(hourlyUv[currentIdx] ?? 1),
			isDay: (data.current?.is_day ?? hourlyIsDayNum[currentIdx] ?? 1) === 1,
			precipitation: round1(data.current?.precipitation ?? hourlyPrecipMm[currentIdx] ?? 0),
			shortwaveRadiation: Math.round(currentSolar)
		},
		daily: {
			precipProbMax: todayDaily.precipProbMax,
			tempMax: todayDaily.tempMax,
			tempMin: todayDaily.tempMin,
			uvMax: todayDaily.uvMax,
			sunrise: todayDaily.sunrise,
			sunset: todayDaily.sunset
		},
		dailyDays,
		hourly: {
			time: hourlyTime,
			temp: hourlyTempC.map((t) => round1(t ?? 15)),
			utci: hourlyUtciC,
			humidity: hourlyHumidity.map((h) => Math.round(h ?? 55)),
			windSpeed: hourlyWindKmh.map((w) => round1(w ?? 8)),
			precipProb: hourlyPrecipProb.map((p) => Math.round(p ?? 0)),
			precipitation: hourlyTime.map((_, i) => round1(hourlyPrecipMm[i] ?? 0)),
			shortwaveRadiation: hourlyTime.map((_, i) => Math.round(hourlySolar[i] ?? 0)),
			uvIndex: hourlyUv.map((u) => round1(u ?? 0)),
			weatherCode: hourlyCode.map((c) => c ?? 2),
			isDay: hourlyIsDayNum.map((v) => v === 1)
		}
	};
}
/**
* Generates a deterministic, hemisphere- and season-aware offline estimate in canonical SI
* units (°C, km/h) for opt-in offline previews and deterministic unit tests.
*/
function buildFallbackWeather(lat, now = /* @__PURE__ */ new Date(), lon = 0) {
	const absLat = Math.abs(lat);
	const seasonalPhase = (now.getMonth() - (lat >= 0 ? 6 : 0)) / 12 * Math.PI * 2;
	const baseMeanC = (absLat > 55 ? 7 : absLat > 40 ? 12 : absLat > 25 ? 19 : 26) + Math.cos(seasonalPhase) * (absLat < 15 ? 2 : absLat < 35 ? 7 : 11);
	const hourlyTime = [];
	const hourlyTemp = [];
	const hourlyUtci = [];
	const hourlyHumidity = [];
	const hourlyWind = [];
	const hourlyPrecipProb = [];
	const hourlyPrecipMm = [];
	const hourlySolar = [];
	const hourlyUv = [];
	const hourlyCode = [];
	const hourlyIsDay = [];
	const dailyDays = [];
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
	for (let d = 0; d < 14; d++) {
		const dayDate = new Date(startOfToday);
		dayDate.setDate(startOfToday.getDate() + d);
		const dateStr = `${dayDate.getFullYear()}-${String(dayDate.getMonth() + 1).padStart(2, "0")}-${String(dayDate.getDate()).padStart(2, "0")}`;
		const dayOffset = Math.sin(d / 7 * Math.PI * 2) * 3;
		const rainDay = d % 4 === 1;
		const dayTempsC = [];
		const dayUtcIsC = [];
		for (let h = 0; h < 24; h++) {
			const hh = String(h).padStart(2, "0");
			hourlyTime.push(`${dateStr}T${hh}:00`);
			const diurnal = -Math.cos((h - 5) / 24 * Math.PI * 2) * 4.5;
			const tempC = round1(baseMeanC + dayOffset + diurnal);
			const humidity = rainDay ? 78 : h >= 12 && h <= 17 ? 52 : 66;
			const windKmh = rainDay ? 21 : 12 + h % 5;
			const isDay = h >= 7 && h <= 18;
			const solar = isDay ? Math.round(Math.max(0, Math.sin((h - 7) / 11 * Math.PI) * (rainDay ? 140 : 540))) : 0;
			const utciC = calculateUtciCelsius(tempC, humidity, windKmh, solar);
			const precipProb = rainDay ? h >= 11 && h <= 18 ? 65 : 35 : 10;
			const precipMm = rainDay && h >= 11 && h <= 18 ? 1.2 : 0;
			const uv = isDay ? round1(solar / 600 * 6) : 0;
			const code = rainDay ? h >= 11 && h <= 18 ? tempC <= .5 ? 73 : 61 : 3 : h >= 10 && h <= 16 ? 1 : 2;
			dayTempsC.push(tempC);
			dayUtcIsC.push(utciC);
			hourlyTemp.push(tempC);
			hourlyUtci.push(utciC);
			hourlyHumidity.push(humidity);
			hourlyWind.push(windKmh);
			hourlyPrecipProb.push(precipProb);
			hourlyPrecipMm.push(precipMm);
			hourlySolar.push(solar);
			hourlyUv.push(uv);
			hourlyCode.push(code);
			hourlyIsDay.push(isDay);
		}
		const meanTemp = dayTempsC.reduce((a, b) => a + b, 0) / dayTempsC.length;
		dailyDays.push({
			date: dateStr,
			weatherCode: rainDay ? meanTemp <= .5 ? 73 : 61 : 2,
			tempMax: round1(Math.max(...dayTempsC)),
			tempMin: round1(Math.min(...dayTempsC)),
			utciMax: round1(Math.max(...dayUtcIsC)),
			utciMin: round1(Math.min(...dayUtcIsC)),
			precipProbMax: rainDay ? 65 : 15,
			precipSum: rainDay ? 4.2 : 0,
			windMax: rainDay ? 22 : 16,
			uvMax: rainDay ? 2.1 : 5.2,
			sunrise: `${dateStr}T07:05`,
			sunset: `${dateStr}T18:40`
		});
	}
	const curHour = now.getHours();
	const today = dailyDays[0];
	return {
		schemaVersion: 3,
		lat,
		lon,
		timezone: "local",
		utcOffsetSeconds: -now.getTimezoneOffset() * 60,
		currentDate: today.date,
		fetchedAt: now.toISOString(),
		isOfflineFallback: true,
		isStaleCache: false,
		current: {
			time: hourlyTime[curHour] || hourlyTime[0],
			temp: hourlyTemp[curHour],
			utci: hourlyUtci[curHour],
			humidity: hourlyHumidity[curHour],
			weatherCode: hourlyCode[curHour],
			windSpeed: hourlyWind[curHour],
			uvIndex: hourlyUv[curHour],
			isDay: hourlyIsDay[curHour],
			precipitation: hourlyPrecipMm[curHour],
			shortwaveRadiation: hourlySolar[curHour]
		},
		daily: {
			precipProbMax: today.precipProbMax,
			tempMax: today.tempMax,
			tempMin: today.tempMin,
			uvMax: today.uvMax,
			sunrise: today.sunrise,
			sunset: today.sunset
		},
		dailyDays,
		hourly: {
			time: hourlyTime,
			temp: hourlyTemp,
			utci: hourlyUtci,
			humidity: hourlyHumidity,
			windSpeed: hourlyWind,
			precipProb: hourlyPrecipProb,
			precipitation: hourlyPrecipMm,
			shortwaveRadiation: hourlySolar,
			uvIndex: hourlyUv,
			weatherCode: hourlyCode,
			isDay: hourlyIsDay
		}
	};
}
var WEATHER_MAX_OFFLINE_AGE_MS = 1728e5;
/**
* Pure cache insertion using unified `isSameCity` deduplication so nearby GPS fixes
* never occupy duplicate slots in the bounded LRU cache.
*/
function upsertCachedCityEntry(existing, lat, lon, data, savedAt = Date.now(), maxCities = 6) {
	const key = makeCityKey(lat, lon);
	const deduplicated = existing.filter((e) => !isSameCity(e, {
		lat,
		lon
	}));
	return [{
		key,
		lat,
		lon,
		savedAt,
		data
	}, ...deduplicated].slice(0, maxCities);
}
/**
* Pure cache lookup using unified `isSameCity` tolerance and max-age filtering.
*/
function findCachedCityWeather(entries, lat, lon, nowMs = Date.now(), maxAgeMs = WEATHER_MAX_OFFLINE_AGE_MS) {
	const match = entries.find((e) => isSameCity(e, {
		lat,
		lon
	}) && nowMs - e.savedAt <= maxAgeMs);
	return match ? match.data : null;
}
// src/lib/stores/weather.ts
var CACHE_KEY = "wearcast-weather-cache-v4";
var WEATHER_STALE_MS = 18e5;
function readCacheMap() {
	try {
		const raw = window.localStorage.getItem(CACHE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((entry) => typeof entry === "object" && entry !== null && typeof entry.lat === "number" && typeof entry.lon === "number" && typeof entry.savedAt === "number" && entry.data?.schemaVersion === 3 && typeof entry.data?.lat === "number" && typeof entry.data?.lon === "number" && Array.isArray(entry.data?.hourly?.utci) && entry.data.hourly.utci.length > 0);
	} catch {
		return [];
	}
}
var cachedCityEntries = writable(readCacheMap());
function readCachedWeather(lat, lon, maxAgeMs = WEATHER_MAX_OFFLINE_AGE_MS) {
	return findCachedCityWeather(readCacheMap(), lat, lon, Date.now(), maxAgeMs);
}
function writeCachedWeather(lat, lon, data) {
	try {
		const updated = upsertCachedCityEntry(readCacheMap(), lat, lon, data);
		window.localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
		cachedCityEntries.set(updated);
	} catch {}
}
/**
* Extracts a compact current temperature and icon preview for a saved city from local cache.
*/
function getCachedCityPreview(entries, lat, lon, now = /* @__PURE__ */ new Date()) {
	const data = findCachedCityWeather(entries, lat, lon, now.getTime());
	if (!data) return null;
	const liveIdx = resolveLiveHourIndex(data, now);
	const fetchedMs = Date.parse(data.fetchedAt);
	const useHourly = !Number.isNaN(fetchedMs) && now.getTime() - fetchedMs >= 27e5;
	const tempC = useHourly ? data.hourly.temp[liveIdx] ?? data.current.temp : data.current.temp;
	const utciC = useHourly ? data.hourly.utci[liveIdx] ?? data.current.utci : data.current.utci;
	const info = getWeatherCodeInfo(useHourly ? data.hourly.weatherCode[liveIdx] ?? data.current.weatherCode : data.current.weatherCode, useHourly ? data.hourly.isDay[liveIdx] ?? data.current.isDay : data.current.isDay);
	return {
		tempC,
		utciC,
		icon: info.icon,
		label: info.label
	};
}
function isWeatherFresh(data, maxAgeMs = WEATHER_STALE_MS) {
	if (!data || data.isOfflineFallback || data.isStaleCache) return false;
	const fetchedMs = Date.parse(data.fetchedAt);
	if (Number.isNaN(fetchedMs)) return false;
	return Date.now() - fetchedMs < maxAgeMs;
}
var weather = writable({
	data: null,
	loading: false,
	error: null,
	lastUpdated: null
});
var activeRequestId = 0;
var activeController = null;
async function updateWeather(options = {}) {
	const loc = get(location);
	if (loc.lat === null || loc.lon === null) return;
	const cached = readCachedWeather(loc.lat, loc.lon);
	const currentData = get(weather).data;
	const currentMatchesCity = currentData !== null && isSameCity(currentData, loc);
	if (!options.force && cached && currentMatchesCity && currentData.fetchedAt === cached.fetchedAt && isWeatherFresh(cached)) return;
	const reqId = ++activeRequestId;
	if (activeController) activeController.abort();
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
	} catch (e) {
		if (reqId !== activeRequestId) return;
		const message = e instanceof Error ? e.message : "Unable to fetch live weather.";
		if (cached) weather.set({
			data: {
				...cached,
				isStaleCache: true,
				isOfflineFallback: false
			},
			loading: false,
			error: message,
			lastUpdated: cached.fetchedAt
		});
		else weather.set({
			data: null,
			loading: false,
			error: message,
			lastUpdated: null
		});
	} finally {
		if (activeController === controller) activeController = null;
	}
}
/**
* Explicit opt-in for users offline with no cached forecast for the selected city.
*/
function loadSeasonalOfflineEstimate() {
	const loc = get(location);
	if (loc.lat === null || loc.lon === null) return;
	const estimate = buildFallbackWeather(loc.lat, /* @__PURE__ */ new Date(), loc.lon);
	weather.set({
		data: estimate,
		loading: false,
		error: "Offline seasonal estimate loaded",
		lastUpdated: estimate.fetchedAt
	});
}
var weatherLifecycleBound = false;
/**
* Initializes weather fetching for location changes and foreground resumes when data
* becomes stale. Unit-system toggles never refetch because WeatherData is canonical SI.
*/
function initWeatherLifecycle() {
	if (weatherLifecycleBound) return;
	weatherLifecycleBound = true;
	let lastCoordsKey = "";
	location.subscribe((loc) => {
		if (loc.lat !== null && loc.lon !== null) {
			const coordsKey = makeCityKey(loc.lat, loc.lon);
			if (coordsKey !== lastCoordsKey) {
				lastCoordsKey = coordsKey;
				updateWeather({ force: true });
			}
		}
	});
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") {
			if (!isWeatherFresh(get(weather).data)) updateWeather();
		}
	});
	window.addEventListener("online", () => {
		const current = get(weather).data;
		if (!current || current.isStaleCache || current.isOfflineFallback || !isWeatherFresh(current)) updateWeather({ force: true });
	});
}
// src/lib/utils/preferences-model.ts
var THRESHOLD_BOUNDS_C = {
	shortsTemp: {
		min: 10,
		max: 35
	},
	sweaterTemp: {
		min: 10,
		max: 30
	},
	jacketTemp: {
		min: 0,
		max: 25
	},
	heavyJacketTemp: {
		min: -10,
		max: 15
	},
	accessoriesTemp: {
		min: -20,
		max: 10
	}
};
var SCHEDULE_PRESETS = {
	commute: {
		startHour: 7,
		endHour: 19,
		label: "Commute"
	},
	workday: {
		startHour: 8,
		endHour: 18,
		label: "Workday"
	},
	evening: {
		startHour: 17,
		endHour: 23,
		label: "Evening"
	}
};
var defaultPreferences = {
	schemaVersion: 2,
	shortsTemp: 22,
	sweaterTemp: 19,
	jacketTemp: 14,
	heavyJacketTemp: 4,
	accessoriesTemp: 0,
	umbrellaProb: 40,
	notificationsEnabled: true,
	notificationTime: "07:00",
	unitSystem: "metric",
	sensitivity: 0,
	activityProfile: "casual",
	schedulePreset: "now",
	customWindowStart: 8,
	customWindowEnd: 18
};
function clamp(val, min, max) {
	return Math.max(min, Math.min(max, val));
}
function isValidTime(value) {
	return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
function clampSensitivity(value) {
	if (!Number.isFinite(value)) return defaultPreferences.sensitivity;
	return Math.round(clamp(value, -5, 5) * 10) / 10;
}
function clampUmbrellaProb(value) {
	if (!Number.isFinite(value)) return defaultPreferences.umbrellaProb;
	return Math.round(clamp(value, 10, 100) / 5) * 5;
}
function clampScheduleHours(startRaw, endRaw) {
	const start = Number.isFinite(startRaw) ? Math.floor(clamp(startRaw, 0, 22)) : 8;
	return {
		startHour: start,
		endHour: Number.isFinite(endRaw) ? Math.floor(clamp(endRaw, start + 1, 23)) : Math.max(start + 1, 18)
	};
}
function padHour(h) {
	return `${String(h).padStart(2, "0")}:00`;
}
/**
* Resolves the active out-of-house schedule window for display and weather slicing.
* For 'now', returns null (meaning live Now + 8h lookahead).
*/
function resolveScheduleWindow(prefs) {
	if (prefs.schedulePreset === "now") return null;
	if (prefs.schedulePreset === "custom") {
		const { startHour, endHour } = clampScheduleHours(prefs.customWindowStart, prefs.customWindowEnd);
		return {
			preset: "custom",
			startHour,
			endHour,
			label: "Custom Window",
			shortRange: `${padHour(startHour)}–${padHour(endHour)}`
		};
	}
	const presetCfg = SCHEDULE_PRESETS[prefs.schedulePreset];
	return {
		preset: prefs.schedulePreset,
		startHour: presetCfg.startHour,
		endHour: presetCfg.endHour,
		label: presetCfg.label,
		shortRange: `${padHour(presetCfg.startHour)}–${padHour(presetCfg.endHour)}`
	};
}
/**
* Enforces valid bounds, strict monotonic spacing (at least 1°C separation)
* across layered top thresholds (heavyJacketTemp < jacketTemp < sweaterTemp),
* and prevents contradictory heavy-coat + shorts overlaps (shortsTemp >= heavyJacketTemp + 2).
*/
function applyThresholdUpdate(prefs, key, rawCelsius) {
	const bounds = THRESHOLD_BOUNDS_C[key];
	const clamped = round1(clamp(Number.isFinite(rawCelsius) ? rawCelsius : prefs[key], bounds.min, bounds.max));
	const next = {
		...prefs,
		[key]: clamped
	};
	if (key === "heavyJacketTemp") {
		if (next.jacketTemp < next.heavyJacketTemp + 1) next.jacketTemp = round1(clamp(next.heavyJacketTemp + 1, THRESHOLD_BOUNDS_C.jacketTemp.min, THRESHOLD_BOUNDS_C.jacketTemp.max));
		if (next.sweaterTemp < next.jacketTemp + 1) next.sweaterTemp = round1(clamp(next.jacketTemp + 1, THRESHOLD_BOUNDS_C.sweaterTemp.min, THRESHOLD_BOUNDS_C.sweaterTemp.max));
		if (next.shortsTemp < next.heavyJacketTemp + 2) next.shortsTemp = round1(clamp(next.heavyJacketTemp + 2, THRESHOLD_BOUNDS_C.shortsTemp.min, THRESHOLD_BOUNDS_C.shortsTemp.max));
	} else if (key === "jacketTemp") {
		if (next.heavyJacketTemp > next.jacketTemp - 1) next.heavyJacketTemp = round1(clamp(next.jacketTemp - 1, THRESHOLD_BOUNDS_C.heavyJacketTemp.min, THRESHOLD_BOUNDS_C.heavyJacketTemp.max));
		if (next.sweaterTemp < next.jacketTemp + 1) next.sweaterTemp = round1(clamp(next.jacketTemp + 1, THRESHOLD_BOUNDS_C.sweaterTemp.min, THRESHOLD_BOUNDS_C.sweaterTemp.max));
	} else if (key === "sweaterTemp") {
		if (next.jacketTemp > next.sweaterTemp - 1) next.jacketTemp = round1(clamp(next.sweaterTemp - 1, THRESHOLD_BOUNDS_C.jacketTemp.min, THRESHOLD_BOUNDS_C.jacketTemp.max));
		if (next.heavyJacketTemp > next.jacketTemp - 1) next.heavyJacketTemp = round1(clamp(next.jacketTemp - 1, THRESHOLD_BOUNDS_C.heavyJacketTemp.min, THRESHOLD_BOUNDS_C.heavyJacketTemp.max));
	} else if (key === "shortsTemp") {
		if (next.heavyJacketTemp > next.shortsTemp - 2) next.heavyJacketTemp = round1(clamp(next.shortsTemp - 2, THRESHOLD_BOUNDS_C.heavyJacketTemp.min, THRESHOLD_BOUNDS_C.heavyJacketTemp.max));
	}
	return next;
}
/**
* Validates, migrates (v1 Imperial °F -> v2 canonical °C), clamps, and enforces
* strict monotonic ordering on persisted preferences JSON.
*/
function sanitizePreferences(parsed) {
	if (!parsed || typeof parsed !== "object") return { ...defaultPreferences };
	const unitSystem = parsed.unitSystem === "imperial" ? "imperial" : "metric";
	const isLegacyV1Imperial = parsed.schemaVersion !== 2 && unitSystem === "imperial";
	const readTempC = (key) => {
		const raw = parsed[key];
		if (typeof raw !== "number" || !Number.isFinite(raw)) return defaultPreferences[key];
		const celsius = isLegacyV1Imperial ? round1(fahrenheitToCelsius(raw)) : round1(raw);
		const bounds = THRESHOLD_BOUNDS_C[key];
		return clamp(celsius, bounds.min, bounds.max);
	};
	const rawSensitivity = typeof parsed.sensitivity === "number" && Number.isFinite(parsed.sensitivity) ? clampSensitivity(parsed.sensitivity) : defaultPreferences.sensitivity;
	const rawUmbrella = typeof parsed.umbrellaProb === "number" && Number.isFinite(parsed.umbrellaProb) ? clampUmbrellaProb(parsed.umbrellaProb) : defaultPreferences.umbrellaProb;
	const validPreset = parsed.schedulePreset === "commute" || parsed.schedulePreset === "workday" || parsed.schedulePreset === "evening" || parsed.schedulePreset === "custom" ? parsed.schedulePreset : "now";
	const customBounds = clampScheduleHours(typeof parsed.customWindowStart === "number" ? parsed.customWindowStart : defaultPreferences.customWindowStart, typeof parsed.customWindowEnd === "number" ? parsed.customWindowEnd : defaultPreferences.customWindowEnd);
	let sanitized = {
		schemaVersion: 2,
		shortsTemp: readTempC("shortsTemp"),
		sweaterTemp: readTempC("sweaterTemp"),
		jacketTemp: readTempC("jacketTemp"),
		heavyJacketTemp: readTempC("heavyJacketTemp"),
		accessoriesTemp: readTempC("accessoriesTemp"),
		umbrellaProb: rawUmbrella,
		notificationsEnabled: typeof parsed.notificationsEnabled === "boolean" ? parsed.notificationsEnabled : defaultPreferences.notificationsEnabled,
		notificationTime: isValidTime(parsed.notificationTime) ? parsed.notificationTime : defaultPreferences.notificationTime,
		unitSystem,
		sensitivity: rawSensitivity,
		activityProfile: parsed.activityProfile === "commute" || parsed.activityProfile === "active" ? parsed.activityProfile : "casual",
		schedulePreset: validPreset,
		customWindowStart: customBounds.startHour,
		customWindowEnd: customBounds.endHour
	};
	sanitized = applyThresholdUpdate(sanitized, "heavyJacketTemp", sanitized.heavyJacketTemp);
	sanitized = applyThresholdUpdate(sanitized, "jacketTemp", sanitized.jacketTemp);
	sanitized = applyThresholdUpdate(sanitized, "sweaterTemp", sanitized.sweaterTemp);
	sanitized = applyThresholdUpdate(sanitized, "shortsTemp", sanitized.shortsTemp);
	return sanitized;
}
function resetThresholdsPreservingDelivery(prefs) {
	return {
		...defaultPreferences,
		unitSystem: prefs.unitSystem,
		notificationsEnabled: prefs.notificationsEnabled,
		notificationTime: prefs.notificationTime,
		schedulePreset: prefs.schedulePreset,
		customWindowStart: prefs.customWindowStart,
		customWindowEnd: prefs.customWindowEnd
	};
}
function classifyConditionBucket(utciC, windKmh) {
	if (utciC <= 12) return windKmh >= 20 ? "cold-windy" : "cold-calm";
	if (utciC <= 21) return "mild";
	return "warm";
}
function appendCalibrationEntry(history, entry) {
	return [entry, ...history].slice(0, 20);
}
function removeCalibrationEntry(history, entryId) {
	return history.filter((e) => e.id !== entryId);
}
function sanitizeCalibrationLog(raw) {
	if (!Array.isArray(raw)) return [];
	return raw.filter((item) => typeof item === "object" && item !== null && typeof item.id === "string" && typeof item.timestamp === "string" && (item.verdict === "cold" || item.verdict === "right" || item.verdict === "warm") && typeof item.deltaC === "number" && typeof item.previousSensitivity === "number" && typeof item.newSensitivity === "number" && typeof item.utciC === "number" && typeof item.windKmh === "number").slice(0, 20);
}
/**
* Detects recurring comfort patterns in specific weather conditions so WearCast can suggest
* targeted threshold adjustments instead of only shifting the global sensitivity slider.
*/
function deriveCalibrationInsight(history) {
	if (history.length < 2) return null;
	const counts = {
		"cold-windy": {
			cold: 0,
			warm: 0
		},
		"cold-calm": {
			cold: 0,
			warm: 0
		},
		mild: {
			cold: 0,
			warm: 0
		},
		warm: {
			cold: 0,
			warm: 0
		}
	};
	for (const entry of history.slice(0, 12)) {
		if (entry.verdict === "cold") counts[entry.conditionBucket].cold++;
		if (entry.verdict === "warm") counts[entry.conditionBucket].warm++;
	}
	if (counts["cold-windy"].cold >= 2 && counts["cold-windy"].cold > counts["cold-windy"].warm) return "You often feel cold in windy weather — consider raising your Light Jacket or Heavy Coat threshold in Settings.";
	if (counts["cold-calm"].cold >= 2 && counts["cold-calm"].cold > counts["cold-calm"].warm) return "You tend to feel chilly on calm cold days — raising your Sweater or Coat threshold in Settings can add warmth.";
	if (counts.mild.warm >= 2 && counts.mild.warm > counts.mild.cold) return "You often run warm in mild weather — lowering your Sweater or Shorts threshold in Settings can keep outfits lighter.";
	if (counts.mild.cold >= 2 && counts.mild.cold > counts.mild.warm) return "You often feel cool in mild weather — raising your Sweater threshold in Settings may suit you better.";
	if (counts.warm.warm >= 2 && counts.warm.warm > counts.warm.cold) return "You run warm in hot weather — lowering your Shorts threshold in Settings will switch to summer wear earlier.";
	return null;
}
function formatConditionBucket(bucket) {
	switch (bucket) {
		case "cold-windy": return "Cold & Windy";
		case "cold-calm": return "Cold & Calm";
		case "mild": return "Mild";
		case "warm": return "Warm";
	}
}
// src/lib/stores/preferences.ts
var PREFS_STORAGE_KEY = "wearcast-prefs";
var CALIBRATION_STORAGE_KEY = "wearcast-calibration-log";
function loadInitialPreferences() {
	try {
		const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
		if (!raw) return { ...defaultPreferences };
		return sanitizePreferences(JSON.parse(raw));
	} catch {
		return { ...defaultPreferences };
	}
}
function loadInitialCalibrationLog() {
	try {
		const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
		if (!raw) return [];
		return sanitizeCalibrationLog(JSON.parse(raw));
	} catch {
		return [];
	}
}
var preferences = writable(loadInitialPreferences());
var calibrationLog = writable(loadInitialCalibrationLog());
function updateThreshold(key, celsiusValue) {
	preferences.update((prefs) => applyThresholdUpdate(prefs, key, celsiusValue));
}
function setUnitSystem(unitSystem) {
	preferences.update((prefs) => prefs.unitSystem === unitSystem ? prefs : {
		...prefs,
		unitSystem
	});
}
function setActivityProfile(activityProfile) {
	preferences.update((prefs) => prefs.activityProfile === activityProfile ? prefs : {
		...prefs,
		activityProfile
	});
}
function setSchedulePreset(schedulePreset) {
	preferences.update((prefs) => prefs.schedulePreset === schedulePreset ? prefs : {
		...prefs,
		schedulePreset
	});
}
function setCustomScheduleWindow(startHour, endHour) {
	const clamped = clampScheduleHours(startHour, endHour);
	preferences.update((prefs) => ({
		...prefs,
		schedulePreset: "custom",
		customWindowStart: clamped.startHour,
		customWindowEnd: clamped.endHour
	}));
}
function setNotificationsEnabled(notificationsEnabled) {
	preferences.update((prefs) => prefs.notificationsEnabled === notificationsEnabled ? prefs : {
		...prefs,
		notificationsEnabled
	});
}
function setNotificationTime(rawTime) {
	if (!isValidTime(rawTime)) return;
	preferences.update((prefs) => prefs.notificationTime === rawTime ? prefs : {
		...prefs,
		notificationTime: rawTime
	});
}
function setUmbrellaProb(rawProb) {
	const umbrellaProb = clampUmbrellaProb(rawProb);
	preferences.update((prefs) => prefs.umbrellaProb === umbrellaProb ? prefs : {
		...prefs,
		umbrellaProb
	});
}
function setSensitivity(rawCelsius) {
	const sensitivity = clampSensitivity(rawCelsius);
	preferences.update((prefs) => prefs.sensitivity === sensitivity ? prefs : {
		...prefs,
		sensitivity
	});
}
/**
* Nudges sensitivity by `deltaCelsius`, clamped to [-5, +5]°C.
* Returns `{ changed, value }` so UI feedback can indicate when a limit is reached.
*/
function nudgeSensitivity(deltaCelsius) {
	let result = {
		changed: false,
		previous: 0,
		value: 0
	};
	preferences.update((prefs) => {
		const next = clampSensitivity(Math.round((prefs.sensitivity + deltaCelsius) * 2) / 2);
		result = {
			changed: next !== prefs.sensitivity,
			previous: prefs.sensitivity,
			value: next
		};
		return next === prefs.sensitivity ? prefs : {
			...prefs,
			sensitivity: next
		};
	});
	return result;
}
/**
* Records a comfort calibration verdict, nudges sensitivity when needed, and returns
* the logged entry so the UI can offer an immediate one-click Undo.
*/
function recordComfortFeedback(params) {
	const before = get(preferences).sensitivity;
	let changed = false;
	let after = before;
	if (params.deltaC !== 0) {
		const res = nudgeSensitivity(params.deltaC);
		changed = res.changed;
		after = res.value;
	}
	const entry = {
		id: `cal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
		timestamp: (/* @__PURE__ */ new Date()).toISOString(),
		verdict: params.verdict,
		deltaC: params.deltaC,
		previousSensitivity: before,
		newSensitivity: after,
		conditionBucket: classifyConditionBucket(params.utciC, params.windKmh),
		utciC: params.utciC,
		windKmh: params.windKmh
	};
	calibrationLog.update((log) => appendCalibrationEntry(log, entry));
	return {
		changed,
		entry
	};
}
/**
* Undoes a specific calibration entry, restoring the prior sensitivity value.
*/
function undoComfortFeedback(entry) {
	setSensitivity(entry.previousSensitivity);
	calibrationLog.update((log) => removeCalibrationEntry(log, entry.id));
}
function clearCalibrationLog() {
	calibrationLog.set([]);
}
function resetPreferences() {
	preferences.update((prefs) => resetThresholdsPreservingDelivery(prefs));
}
preferences.subscribe((value) => {
	try {
		window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(value));
	} catch {}
});
calibrationLog.subscribe((entries) => {
	try {
		window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(entries));
	} catch {}
});
// src/lib/utils/recommendation.ts
var ACTIVITY_METABOLIC_SHIFT_C = {
	casual: 0,
	commute: 2,
	active: 5.5
};
/**
* Maps perceived UTCI (°C) onto a 0..100 scale spanning -10°C (Freezing) to +32°C (Hot)
* for the Today dashboard's UTCI Comfort Band Scale.
*/
function calculateComfortPositionPct(perceivedUtciC) {
	const pct = (perceivedUtciC - -10) / 42 * 100;
	return Math.round(Math.max(2, Math.min(98, pct)));
}
/**
* Computes the closest reachable clothing tier transition (warmer or cooler) symmetrically,
* gracefully skipping any dead-zone tiers if two thresholds are equal.
*/
function buildNextTierHint(perceivedUtciC, thresholdsC, unitSystem) {
	const heavy = Math.min(thresholdsC.heavyJacket, thresholdsC.jacket, thresholdsC.sweater);
	const jacket = Math.max(heavy, Math.min(thresholdsC.jacket, thresholdsC.sweater));
	const sweater = Math.max(jacket, thresholdsC.sweater);
	const shorts = thresholdsC.shorts;
	const candidates = [];
	if (perceivedUtciC <= heavy) {
		const warmerTarget = jacket > heavy ? "Light Jacket" : sweater > heavy ? "Sweater / Hoodie" : "T-Shirt";
		candidates.push({
			delta: Math.max(.1, heavy - perceivedUtciC),
			direction: "warmer",
			target: warmerTarget
		});
	} else if (perceivedUtciC <= jacket) {
		candidates.push({
			delta: Math.max(.1, perceivedUtciC - heavy),
			direction: "cooler",
			target: "Heavy Winter Coat"
		});
		const warmerTarget = sweater > jacket ? "Sweater / Hoodie" : "T-Shirt";
		candidates.push({
			delta: Math.max(.1, jacket - perceivedUtciC),
			direction: "warmer",
			target: warmerTarget
		});
	} else if (perceivedUtciC <= sweater) {
		const coolerTarget = jacket > heavy ? "Light Jacket" : "Heavy Winter Coat";
		candidates.push({
			delta: Math.max(.1, perceivedUtciC - jacket),
			direction: "cooler",
			target: coolerTarget
		});
		candidates.push({
			delta: Math.max(.1, sweater - perceivedUtciC),
			direction: "warmer",
			target: "T-Shirt"
		});
	} else {
		const coolerTarget = sweater > jacket ? "Sweater / Hoodie" : jacket > heavy ? "Light Jacket" : "Heavy Winter Coat";
		candidates.push({
			delta: Math.max(.1, perceivedUtciC - sweater),
			direction: "cooler",
			target: coolerTarget
		});
	}
	if (perceivedUtciC < shorts) candidates.push({
		delta: Math.max(.1, shorts - perceivedUtciC),
		direction: "warmer",
		target: "Shorts"
	});
	else candidates.push({
		delta: Math.max(.1, perceivedUtciC - shorts),
		direction: "cooler",
		target: "Long Pants"
	});
	candidates.sort((a, b) => a.delta - b.delta);
	const nearest = candidates[0];
	return `${formatTempDeltaFromCelsius(nearest.delta, unitSystem, { minOne: true })} ${nearest.direction} switches to ${nearest.target}`;
}
/**
* Resolves the dominant precipitation type across a list of WMO weather codes.
* Freezing rain/drizzle takes highest hazard priority, followed by snow, then rain.
*/
function resolveDominantPrecipKind(weatherCodes) {
	let dominant = "none";
	for (const code of weatherCodes) {
		const kind = classifyPrecipKind(code);
		if (kind === "freezing") return "freezing";
		if (kind === "snow") dominant = "snow";
		else if (kind === "rain" && dominant === "none") dominant = "rain";
	}
	return dominant;
}
/**
* Pure SI UTCI outfit recommendation for a single point in time.
* Inputs: utci (°C), precipProb (%), windSpeed (km/h), uvIndex, weatherCode (WMO), precipMm (mm/h).
*/
function getPointRecommendation(input, prefs, activityOverride) {
	const activity = activityOverride ?? prefs.activityProfile ?? "casual";
	const utciC = input.utci;
	const windKmh = input.windSpeed ?? 0;
	const uvIndex = input.uvIndex ?? 0;
	const precipMm = input.precipMm ?? 0;
	const codeInfo = input.weatherCode !== void 0 ? getWeatherCodeInfo(input.weatherCode, true) : null;
	const shortsTempC = prefs.shortsTemp;
	const sweaterTempC = prefs.sweaterTemp;
	const jacketTempC = prefs.jacketTemp;
	const heavyJacketTempC = prefs.heavyJacketTemp;
	const accessoriesTempC = prefs.accessoriesTemp;
	const metabolicShift = ACTIVITY_METABOLIC_SHIFT_C[activity] ?? 0;
	const perceivedUtciC = round1(utciC - (prefs.sensitivity || 0) + metabolicShift);
	const codePrecipKind = input.precipKindOverride ?? codeInfo?.precipKind ?? "none";
	const hasMeaningfulPrecip = input.precipProb >= prefs.umbrellaProb || precipMm >= .4 || codePrecipKind !== "none";
	const isFreezingPrecip = hasMeaningfulPrecip && codePrecipKind === "freezing";
	const isSnowing = hasMeaningfulPrecip && codePrecipKind === "snow";
	const isLiquidRain = hasMeaningfulPrecip && !isSnowing && !isFreezingPrecip;
	const isPrecip = isLiquidRain || isSnowing || isFreezingPrecip;
	const isHeavyPrecip = isPrecip && (precipMm >= 4 || Boolean(codeInfo?.isHeavyPrecip));
	const isWindy = windKmh >= 24;
	const isUmbrellaUnsafeWind = windKmh >= 35;
	const isHighUv = uvIndex >= 5;
	const wearShorts = perceivedUtciC >= shortsTempC && !isSnowing && !isFreezingPrecip;
	let bottoms = wearShorts ? "Shorts" : "Long Pants";
	const bottomIcon = wearShorts ? "shorts" : "pants";
	if (!wearShorts && (perceivedUtciC <= heavyJacketTempC - 6 || isSnowing && perceivedUtciC <= 0)) bottoms = "Insulated / Lined Pants";
	else if (!wearShorts && isHeavyPrecip && isLiquidRain) bottoms = "Water-Resistant Pants";
	let tops = "T-Shirt";
	let baseLayer = "T-Shirt";
	let outerLayer = "No outer layer needed";
	let topIcon = "tshirt";
	const needsHoodedShell = isPrecip && (isUmbrellaUnsafeWind || isHeavyPrecip);
	if (perceivedUtciC <= heavyJacketTempC || isSnowing || isFreezingPrecip) {
		if (perceivedUtciC <= heavyJacketTempC) {
			baseLayer = "Warm Sweater";
			tops = isPrecip ? "Sweater & Insulated Waterproof Coat" : "Sweater & Heavy Winter Coat";
			outerLayer = isPrecip ? "Insulated Waterproof Coat" : "Heavy Winter Coat";
			topIcon = "heavy-jacket";
		} else {
			baseLayer = activity === "active" ? "Thermal Long Sleeve" : "Warm Sweater";
			tops = "Sweater & Insulated Waterproof Coat";
			outerLayer = "Insulated Waterproof Shell";
			topIcon = "heavy-jacket";
		}
	} else if (perceivedUtciC <= jacketTempC) {
		if (isPrecip) {
			baseLayer = activity === "active" ? "Breathable Long Sleeve" : "Sweater / Mid-layer";
			if (needsHoodedShell) {
				tops = activity === "active" ? "Long Sleeve & Hooded Waterproof Shell" : "Sweater & Hooded Waterproof Shell";
				outerLayer = "Hooded Waterproof Shell";
			} else {
				tops = activity === "active" ? "Long Sleeve & Rain Shell" : "Sweater & Rain Jacket";
				outerLayer = "Waterproof Rain Shell";
			}
			topIcon = "rain-jacket";
		} else if (isWindy || activity === "active") {
			baseLayer = activity === "active" ? "Breathable Long Sleeve" : "Sweater / Mid-layer";
			tops = activity === "active" ? "Long Sleeve & Wind Shell" : "Sweater & Windbreaker";
			outerLayer = "Windproof Shell Jacket";
			topIcon = "light-jacket";
		} else {
			baseLayer = "Sweater / Mid-layer";
			tops = "Sweater & Light Jacket";
			outerLayer = "Light Jacket";
			topIcon = "light-jacket";
		}
	} else if (perceivedUtciC <= sweaterTempC) {
		if (isPrecip) {
			baseLayer = "T-Shirt";
			tops = needsHoodedShell ? "T-Shirt & Hooded Waterproof Shell" : "T-Shirt & Rain Jacket";
			outerLayer = needsHoodedShell ? "Hooded Waterproof Shell" : "Breathable Rain Shell";
			topIcon = "rain-jacket";
		} else if (isWindy) {
			baseLayer = "Long Sleeve";
			tops = "Long Sleeve & Light Wind Shell";
			outerLayer = "Light Wind Shell";
			topIcon = "light-jacket";
		} else {
			baseLayer = activity === "active" ? "Breathable Long-Sleeve Top" : "Sweater / Hoodie";
			tops = baseLayer;
			outerLayer = "Mid-layer only";
			topIcon = "sweater";
		}
	} else if (isPrecip) {
		baseLayer = activity === "active" ? "Moisture-Wicking Tee" : "T-Shirt";
		tops = needsHoodedShell ? "T-Shirt & Hooded Waterproof Shell" : "T-Shirt & Light Rain Shell";
		outerLayer = needsHoodedShell ? "Hooded Waterproof Shell" : "Packable Rain Shell";
		topIcon = "rain-jacket";
	} else {
		baseLayer = activity === "active" ? "Moisture-Wicking Tee" : "T-Shirt";
		tops = baseLayer;
		outerLayer = "No outer layer needed";
		topIcon = "tshirt";
	}
	let footwear = "Everyday Sneakers";
	if (isFreezingPrecip) footwear = "High-Traction Waterproof Boots";
	else if (isSnowing) footwear = "Waterproof Snow / Traction Boots";
	else if (perceivedUtciC <= heavyJacketTempC - 2) footwear = "Insulated Boots & Warm Socks";
	else if (isHeavyPrecip) footwear = "Waterproof Boots";
	else if (isLiquidRain) footwear = "Waterproof Shoes or Boots";
	else if (activity === "active") footwear = "Breathable Running Shoes";
	else if (perceivedUtciC >= shortsTempC + 5) footwear = "Light Breathable Sneakers or Sandals";
	const accessories = [];
	if (perceivedUtciC <= accessoriesTempC || isSnowing || isFreezingPrecip) {
		accessories.push("Warm Gloves", "Beanie / Knit Hat");
		if (perceivedUtciC <= accessoriesTempC - 4) accessories.push("Scarf or Neck Gaiter");
	}
	if (isLiquidRain && !isUmbrellaUnsafeWind) accessories.push("Compact Umbrella");
	if (isHighUv && !isPrecip) accessories.push("Sunglasses & SPF");
	return {
		tops,
		baseLayer,
		topIcon,
		outerLayer,
		bottoms,
		bottomIcon,
		footwear,
		accessories,
		accessoriesText: accessories.length > 0 ? accessories.join(" · ") : "None needed",
		perceivedUtciC,
		thermalBand: getThermalBand(perceivedUtciC),
		comfortPositionPct: calculateComfortPositionPct(perceivedUtciC),
		nextTierHint: buildNextTierHint(perceivedUtciC, {
			heavyJacket: heavyJacketTempC,
			jacket: jacketTempC,
			sweater: sweaterTempC,
			shorts: shortsTempC
		}, prefs.unitSystem),
		isRaining: isLiquidRain,
		isSnowing,
		isFreezingPrecip,
		isHeavyPrecip,
		isWindy,
		isUmbrellaUnsafeWind,
		isHighUv,
		precipKind: isFreezingPrecip ? "freezing" : isSnowing ? "snow" : isLiquidRain ? "rain" : "none"
	};
}
function getHourFromIso(iso) {
	const match = iso.match(/T(\d{2})/);
	return match ? Number(match[1]) : 12;
}
function getDateFromIso(iso) {
	return iso.slice(0, 10);
}
function classifyHourPhase(hour) {
	if (hour < 6) return {
		kind: "overnight",
		baseLabel: "Overnight",
		timeRange: "00:00–05:00"
	};
	if (hour <= 11) return {
		kind: "morning",
		baseLabel: "Morning",
		timeRange: "06:00–11:00"
	};
	if (hour <= 17) return {
		kind: "afternoon",
		baseLabel: "Afternoon",
		timeRange: "12:00–17:00"
	};
	return {
		kind: "evening",
		baseLabel: "Evening",
		timeRange: "18:00–23:00"
	};
}
/**
* Computes a representative daytime UTCI (°C) for multi-hour waking windows
* using the 35th percentile so morning chill is respected without forcing a winter
* coat headline on a warm spring afternoon.
*/
function computeRepresentativeDayUtci(hourlyUtciC) {
	if (hourlyUtciC.length === 0) return 15;
	const sorted = [...hourlyUtciC].sort((a, b) => a - b);
	return round1(sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * .35))]);
}
/**
* Computes the full outfit recommendation across a weather forecast window,
* including strictly chronological phases, unified wind/precip/snow/UV scoping, and
* coherent layering advice.
*/
function getRecommendation(weather, prefs, activityOverride, mode = "current") {
	const hourly = weather.hourly;
	if (!hourly || hourly.time.length === 0) {
		const fallback = getPointRecommendation({
			utci: weather.current.utci,
			precipProb: weather.daily.precipProbMax,
			windSpeed: weather.current.windSpeed,
			uvIndex: weather.current.isDay ? weather.current.uvIndex : 0,
			weatherCode: weather.current.weatherCode,
			precipMm: weather.current.precipitation
		}, prefs, activityOverride);
		return {
			...fallback,
			representativeUtciC: weather.current.utci,
			effectivePrecipProb: weather.daily.precipProbMax,
			effectivePrecipMm: weather.current.precipitation ?? 0,
			effectiveWindKmh: weather.current.windSpeed,
			summary: `${fallback.tops} with ${fallback.bottoms.toLowerCase()}.`,
			layeringAdvice: null,
			phases: [],
			advisories: []
		};
	}
	const startDateStr = weather.currentDate || getDateFromIso(hourly.time[0]);
	const nearTermEnd = mode === "current" ? Math.min(hourly.time.length, 8) : hourly.time.length;
	const activePrecipSlice = hourly.precipProb.slice(0, nearTermEnd);
	const activePrecipMmSlice = (hourly.precipitation ?? []).slice(0, nearTermEnd);
	const activeWindSlice = hourly.windSpeed.slice(0, nearTermEnd);
	const activeCodeSlice = hourly.weatherCode.slice(0, nearTermEnd);
	const effectivePrecip = activePrecipSlice.length > 0 ? Math.max(...activePrecipSlice) : weather.daily.precipProbMax;
	const effectivePrecipMm = activePrecipMmSlice.length > 0 ? round1(Math.max(mode === "current" ? weather.current.precipitation ?? 0 : 0, ...activePrecipMmSlice)) : round1(weather.current.precipitation ?? 0);
	const effectiveWind = activeWindSlice.length > 0 ? Math.max(mode === "current" ? weather.current.windSpeed : 0, ...activeWindSlice) : weather.current.windSpeed;
	const codesToInspect = mode === "current" ? [weather.current.weatherCode, ...activeCodeSlice] : activeCodeSlice;
	const dominantPrecipKind = resolveDominantPrecipKind(codesToInspect);
	const representativeCode = codesToInspect.some((code) => getWeatherCodeInfo(code, true).isHeavyPrecip) ? codesToInspect.find((c) => getWeatherCodeInfo(c, true).isHeavyPrecip) ?? weather.current.weatherCode : weather.current.weatherCode;
	let effectiveUv = 0;
	for (let i = 0; i < nearTermEnd; i++) {
		const isRelevantDay = mode === "day" || getDateFromIso(hourly.time[i]) === startDateStr;
		const isDaylight = hourly.isDay?.[i] ?? true;
		if (isRelevantDay && isDaylight) effectiveUv = Math.max(effectiveUv, hourly.uvIndex?.[i] ?? 0);
	}
	const representativeUtciC = mode === "day" ? computeRepresentativeDayUtci(hourly.utci) : weather.current.utci;
	const baseOutfit = getPointRecommendation({
		utci: representativeUtciC,
		precipProb: effectivePrecip,
		windSpeed: effectiveWind,
		uvIndex: effectiveUv,
		weatherCode: representativeCode,
		precipMm: effectivePrecipMm,
		precipKindOverride: dominantPrecipKind !== "none" ? dominantPrecipKind : void 0
	}, prefs, activityOverride);
	const orderedBuckets = [];
	let seenNonOvernightBucket = false;
	for (let idx = 0; idx < hourly.time.length; idx++) {
		const t = hourly.time[idx];
		const dateStr = getDateFromIso(t);
		const meta = classifyHourPhase(getHourFromIso(t));
		if (meta.kind === "overnight" && (mode === "day" || seenNonOvernightBucket)) continue;
		if (meta.kind !== "overnight") seenNonOvernightBucket = true;
		const key = `${dateStr}|${meta.kind}`;
		let bucket = orderedBuckets[orderedBuckets.length - 1];
		if (!bucket || bucket.key !== key) {
			bucket = {
				key,
				dateStr,
				meta,
				indices: []
			};
			orderedBuckets.push(bucket);
		}
		bucket.indices.push(idx);
	}
	const phases = [];
	for (const bucket of orderedBuckets.slice(0, 3)) {
		if (bucket.indices.length === 0) continue;
		const avgUtci = bucket.indices.reduce((sum, i) => sum + hourly.utci[i], 0) / bucket.indices.length;
		const bucketPrecip = Math.max(...bucket.indices.map((i) => hourly.precipProb[i] ?? 0));
		const bucketPrecipMm = Math.max(0, ...bucket.indices.map((i) => hourly.precipitation?.[i] ?? 0));
		const bucketWind = Math.max(...bucket.indices.map((i) => hourly.windSpeed?.[i] ?? 0));
		const bucketUv = Math.max(0, ...bucket.indices.map((i) => hourly.isDay?.[i] ? hourly.uvIndex?.[i] ?? 0 : 0));
		const bucketPrecipKind = resolveDominantPrecipKind(bucket.indices.map((i) => hourly.weatherCode?.[i] ?? 2));
		const phaseRec = getPointRecommendation({
			utci: avgUtci,
			precipProb: bucketPrecip,
			windSpeed: bucketWind,
			uvIndex: bucketUv,
			precipMm: bucketPrecipMm,
			precipKindOverride: bucketPrecipKind !== "none" ? bucketPrecipKind : void 0
		}, prefs, activityOverride);
		const label = bucket.dateStr !== startDateStr ? `Tomorrow ${bucket.meta.baseLabel}` : bucket.meta.baseLabel;
		phases.push({
			label,
			timeRange: bucket.meta.timeRange,
			dateStr: bucket.dateStr,
			utci: round1(avgUtci),
			perceivedUtci: phaseRec.perceivedUtciC,
			precipProb: bucketPrecip,
			tops: phaseRec.tops,
			bottoms: phaseRec.bottoms,
			isRaining: phaseRec.isRaining,
			isSnowing: phaseRec.isSnowing || phaseRec.isFreezingPrecip
		});
	}
	let layeringAdvice = null;
	if (phases.length >= 2) {
		const warmest = phases.reduce((a, b) => b.perceivedUtci > a.perceivedUtci ? b : a);
		const coolest = phases.reduce((a, b) => b.perceivedUtci < a.perceivedUtci ? b : a);
		const swingC = Math.abs(warmest.perceivedUtci - coolest.perceivedUtci);
		const distinctTops = new Set(phases.map((p) => p.tops));
		if (distinctTops.size > 1 || swingC >= 6) {
			const coolStr = formatTempFromCelsius(coolest.perceivedUtci, prefs.unitSystem);
			const warmStr = formatTempFromCelsius(warmest.perceivedUtci, prefs.unitSystem);
			const deltaStr = formatTempDeltaFromCelsius(swingC, prefs.unitSystem, { minOne: true });
			const rangeDesc = coolStr === warmStr ? `around ${coolStr}` : `${coolStr} to ${warmStr}`;
			const warmestIsHeavyCoat = /heavy winter coat|insulated waterproof coat/i.test(warmest.tops);
			if (coolest.tops !== warmest.tops && !warmest.isRaining && !warmest.isSnowing && !warmestIsHeavyCoat && swingC >= 3) layeringAdvice = `Feels ${coolStr} (${coolest.label.toLowerCase()}) to ${warmStr} (${warmest.label.toLowerCase()}) — layer so you can shed to ${warmest.tops.toLowerCase()}.`;
			else if (coolest.tops !== warmest.tops && (warmest.isRaining || warmest.isSnowing)) layeringAdvice = `Feels ${rangeDesc} — dress in adaptable layers and pack ${warmest.isSnowing ? "winter waterproof gear" : "rain gear"} for ${warmest.label.toLowerCase()}.`;
			else if ((coolest.isRaining || coolest.isSnowing) && !warmest.isRaining && !warmest.isSnowing) layeringAdvice = `${coolest.isSnowing ? "Snow" : "Showers"} likely in the ${coolest.label.toLowerCase()} (${rangeDesc}) — bring waterproof protection early.`;
			else if (distinctTops.size > 1) layeringAdvice = `Conditions shift across the window (${rangeDesc}) — keep a packable outer layer ready.`;
			else layeringAdvice = `Feels ${coolStr} (${coolest.label.toLowerCase()}) to ${warmStr} (${warmest.label.toLowerCase()}) — a ${deltaStr} swing; keep layers adjustable.`;
		}
	}
	const advisories = [];
	if (baseOutfit.isFreezingPrecip) advisories.push("Freezing rain or icy drizzle expected — wear high-traction waterproof boots and skip the umbrella.");
	else if (baseOutfit.isSnowing) advisories.push(`Snowfall expected (${effectivePrecip}% chance) — waterproof traction boots and insulated shell advised over an umbrella.`);
	else if (baseOutfit.isRaining && baseOutfit.isUmbrellaUnsafeWind) advisories.push(`Strong gusts (${formatWindFromKmh(effectiveWind, prefs.unitSystem)}) with rain — skip the umbrella and wear a hooded waterproof shell.`);
	else if (baseOutfit.isHeavyPrecip) advisories.push(`Heavy rain expected (${effectivePrecipMm > 0 ? `${effectivePrecipMm} mm/h · ` : ""}${effectivePrecip}% chance) — full waterproof shell and boots advised.`);
	else if (effectivePrecip >= prefs.umbrellaProb) advisories.push(`Rain likely (${effectivePrecip}% chance) — bring waterproof outer layer or umbrella.`);
	if (effectiveWind >= 24 && !(baseOutfit.isRaining && baseOutfit.isUmbrellaUnsafeWind)) advisories.push(`Breezy conditions up to ${formatWindFromKmh(effectiveWind, prefs.unitSystem)} — a wind-resistant shell helps.`);
	if (effectiveUv >= 5 && !baseOutfit.isRaining && !baseOutfit.isSnowing && !baseOutfit.isFreezingPrecip) advisories.push(`Elevated UV index (${Math.round(effectiveUv)}) — sunglasses and sunscreen advised.`);
	const summaryParts = [`${baseOutfit.tops} with ${baseOutfit.bottoms.toLowerCase()}.`];
	if (layeringAdvice) summaryParts.push(layeringAdvice);
	else if (baseOutfit.accessories.length > 0) summaryParts.push(`Bring: ${baseOutfit.accessories.join(", ")}.`);
	return {
		...baseOutfit,
		representativeUtciC,
		effectivePrecipProb: effectivePrecip,
		effectivePrecipMm,
		effectiveWindKmh: effectiveWind,
		summary: summaryParts.join(" "),
		layeringAdvice,
		phases,
		advisories
	};
}
var REFRESH_REMINDER_ID = 9001;
function parseNotificationTime(notificationTime) {
	const [rawHours, rawMinutes] = (notificationTime || "07:00").split(":").map(Number);
	return {
		hours: Number.isFinite(rawHours) ? Math.min(23, Math.max(0, Math.floor(rawHours))) : 7,
		minutes: Number.isFinite(rawMinutes) ? Math.min(59, Math.max(0, Math.floor(rawMinutes))) : 0
	};
}
function parseIsoDateParts(dateStr) {
	const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return null;
	return {
		year: Number(match[1]),
		month: Number(match[2]),
		day: Number(match[3])
	};
}
function formatDateKey(year, month, day) {
	const dt = new Date(year, month - 1, day);
	return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
function formatLocalDateKey(date) {
	return formatDateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}
/**
* Computes day difference (dateB - dateA) in whole calendar days using UTC midnight
* so DST transitions never cause off-by-one errors.
*/
function diffCalendarDays(dateStrA, dateStrB) {
	const a = parseIsoDateParts(dateStrA);
	const b = parseIsoDateParts(dateStrB);
	if (!a || !b) return 0;
	const msA = Date.UTC(a.year, a.month - 1, a.day);
	const msB = Date.UTC(b.year, b.month - 1, b.day);
	return Math.round((msB - msA) / 864e5);
}
/**
* Slices a specific YYYY-MM-DD calendar day out of a multi-day WeatherData payload
* so each day's recommendation reflects either the user's custom out-of-house window
* (e.g. 08:00–18:00) or default waking hours (targetHour..22:00).
*/
function buildDayWeatherSlice(weather, dateStr, targetHour, windowRange) {
	const indices = [];
	for (let i = 0; i < weather.hourly.time.length; i++) if (weather.hourly.time[i].startsWith(dateStr)) indices.push(i);
	if (indices.length === 0) return null;
	const startHour = windowRange ? Math.max(0, Math.min(22, windowRange.startHour)) : Math.min(20, Math.max(6, targetHour));
	const endHour = windowRange ? Math.max(startHour + 1, Math.min(23, windowRange.endHour)) : 22;
	const wakeIndices = indices.filter((idx) => {
		const m = weather.hourly.time[idx].match(/T(\d{2})/);
		const hour = m ? Number(m[1]) : 12;
		return hour >= startHour && hour <= endHour;
	});
	const activeIndices = wakeIndices.length > 0 ? wakeIndices : indices;
	const firstIdx = activeIndices[0];
	const matchingDaily = weather.dailyDays.find((d) => d.date === dateStr);
	const precipMax = matchingDaily?.precipProbMax ?? Math.max(...activeIndices.map((i) => weather.hourly.precipProb[i] ?? 0));
	return {
		...weather,
		currentDate: dateStr,
		current: {
			...weather.current,
			time: weather.hourly.time[firstIdx],
			temp: weather.hourly.temp[firstIdx],
			utci: weather.hourly.utci[firstIdx],
			humidity: weather.hourly.humidity[firstIdx] ?? weather.current.humidity,
			windSpeed: weather.hourly.windSpeed[firstIdx] ?? weather.current.windSpeed,
			uvIndex: weather.hourly.uvIndex[firstIdx] ?? weather.current.uvIndex,
			weatherCode: weather.hourly.weatherCode[firstIdx] ?? weather.current.weatherCode,
			isDay: weather.hourly.isDay[firstIdx] ?? true,
			precipitation: weather.hourly.precipitation?.[firstIdx] ?? 0,
			shortwaveRadiation: weather.hourly.shortwaveRadiation?.[firstIdx] ?? 0
		},
		daily: matchingDaily ? {
			precipProbMax: matchingDaily.precipProbMax,
			tempMax: matchingDaily.tempMax,
			tempMin: matchingDaily.tempMin,
			uvMax: matchingDaily.uvMax,
			sunrise: matchingDaily.sunrise,
			sunset: matchingDaily.sunset
		} : {
			...weather.daily,
			precipProbMax: precipMax
		},
		hourly: {
			time: activeIndices.map((i) => weather.hourly.time[i]),
			temp: activeIndices.map((i) => weather.hourly.temp[i]),
			utci: activeIndices.map((i) => weather.hourly.utci[i]),
			humidity: activeIndices.map((i) => weather.hourly.humidity[i]),
			windSpeed: activeIndices.map((i) => weather.hourly.windSpeed[i]),
			precipProb: activeIndices.map((i) => weather.hourly.precipProb[i]),
			precipitation: weather.hourly.precipitation ? activeIndices.map((i) => weather.hourly.precipitation[i] ?? 0) : void 0,
			shortwaveRadiation: weather.hourly.shortwaveRadiation ? activeIndices.map((i) => weather.hourly.shortwaveRadiation[i] ?? 0) : void 0,
			uvIndex: activeIndices.map((i) => weather.hourly.uvIndex[i]),
			weatherCode: activeIndices.map((i) => weather.hourly.weatherCode[i]),
			isDay: activeIndices.map((i) => weather.hourly.isDay[i])
		}
	};
}
/**
* Returns the last device-local calendar date (YYYY-MM-DD) covered by Capacitor local
* notifications (including the Day-15 refresh reminder).
*/
function getCoveredUntilDate(scheduleItems) {
	if (scheduleItems.length === 0) return "";
	return formatLocalDateKey(scheduleItems[scheduleItems.length - 1].scheduledAt);
}
/**
* Computes a deterministic notification ID from a YYYY-MM-DD calendar date so Android's
* daily fresh WorkManager alert cleanly replaces that exact day's offline fallback alarm
* with zero duplicates.
*/
function notificationIdForDate(dateStr) {
	const parts = parseIsoDateParts(dateStr);
	if (!parts) return 7001;
	return parts.year * 1e4 + parts.month * 100 + parts.day;
}
/**
* Builds up to 14 days of forecast-aligned daily outfit notifications plus a Day-15
* renewal reminder, aligning against the city's LIVE calendar date (via `utcOffsetSeconds`)
* so cached forecasts never shift yesterday's weather onto today.
*/
function buildDailyNotificationSchedule(weather, prefs, notificationTime, locationName, now = /* @__PURE__ */ new Date()) {
	const { hours, minutes } = parseNotificationTime(notificationTime);
	const results = [];
	const unitSym = prefs.unitSystem === "metric" ? "°C" : "°F";
	const locSuffix = locationName ? ` · ${locationName}` : "";
	const liveCityToday = getDateKeyForUtcOffset(weather.utcOffsetSeconds, now);
	const forecastDays = weather.dailyDays.filter((day) => diffCalendarDays(liveCityToday, day.date) >= 0).slice(0, 14);
	const customWin = prefs.schedulePreset && prefs.schedulePreset !== "now" ? resolveScheduleWindow({
		schedulePreset: prefs.schedulePreset,
		customWindowStart: prefs.customWindowStart ?? 8,
		customWindowEnd: prefs.customWindowEnd ?? 18
	}) : null;
	for (let i = 0; i < forecastDays.length; i++) {
		const day = forecastDays[i];
		if (!parseIsoDateParts(day.date)) continue;
		const relativeOffset = diffCalendarDays(liveCityToday, day.date);
		if (relativeOffset < 0) continue;
		const scheduledAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + relativeOffset, hours, minutes, 0, 0);
		if (scheduledAt.getTime() <= now.getTime()) continue;
		const daySlice = buildDayWeatherSlice(weather, day.date, hours, customWin);
		if (!daySlice) continue;
		const rec = getRecommendation(daySlice, prefs, void 0, "day");
		const dayLabel = relativeOffset === 0 ? "Today's Outfit" : relativeOffset === 1 ? "Tomorrow's Outfit" : `${scheduledAt.toLocaleDateString(void 0, { weekday: "short" })} Outfit`;
		const tempRange = `${displayTempFromCelsius(daySlice.daily.tempMin, prefs.unitSystem)}–${displayTempFromCelsius(daySlice.daily.tempMax, prefs.unitSystem)}${unitSym}`;
		results.push({
			id: notificationIdForDate(formatLocalDateKey(scheduledAt)),
			dateStr: day.date,
			scheduledAt,
			title: `${dayLabel} (${tempRange})${locSuffix}`,
			body: rec.summary
		});
	}
	if (results.length > 0) {
		const lastItem = results[results.length - 1];
		const lastDate = lastItem.scheduledAt;
		const reminderDate = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate() + 1, hours, minutes, 0, 0);
		const lastParts = parseIsoDateParts(lastItem.dateStr);
		const reminderDateStr = lastParts ? formatDateKey(lastParts.year, lastParts.month, lastParts.day + 1) : formatLocalDateKey(reminderDate);
		results.push({
			id: REFRESH_REMINDER_ID,
			dateStr: reminderDateStr,
			scheduledAt: reminderDate,
			title: `Refresh WearCast Forecast${locSuffix}`,
			body: "Open WearCast to fetch fresh 14-day weather and keep daily outfit alerts accurate.",
			isRefreshReminder: true
		});
	}
	return results;
}
/**
* Pure guard verifying whether a weather payload is eligible to drive scheduled alarms
* for the target city (must match coordinates and never be a fabricated seasonal estimate).
*/
function isSchedulableForecastForLocation(forecast, loc) {
	if (!forecast || forecast.isOfflineFallback) return false;
	return isSameCity(forecast, loc);
}
function buildScheduleSignature(prefs, lat, lon, name, fetchedAt, exactAlarmState = "unknown") {
	return JSON.stringify([
		prefs.notificationsEnabled,
		prefs.notificationTime,
		prefs.unitSystem,
		prefs.sensitivity,
		prefs.activityProfile,
		prefs.schedulePreset,
		prefs.customWindowStart,
		prefs.customWindowEnd,
		prefs.shortsTemp,
		prefs.sweaterTemp,
		prefs.jacketTemp,
		prefs.heavyJacketTemp,
		prefs.accessoriesTemp,
		prefs.umbrellaProb,
		lat !== null ? lat.toFixed(3) : null,
		lon !== null ? lon.toFixed(3) : null,
		name,
		fetchedAt,
		exactAlarmState
	]);
}
// src/lib/components/Icons.svelte
var root = from_svg(`<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>`, 1);
var root_1 = from_svg(`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>`);
var root_2 = from_svg(`<path d="M12 2v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="M20 12h2"></path><path d="m19.07 4.93-1.41 1.41"></path><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"></path><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"></path>`, 1);
var root_3 = from_svg(`<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path>`);
var root_4 = from_svg(`<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="M4 18h16"></path><path d="M6 21h12"></path>`, 1);
var root_5 = from_svg(`<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="M8 19v2"></path><path d="M12 17v4"></path><path d="M16 19v2"></path>`, 1);
var root_6 = from_svg(`<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="M8 19h.01"></path><path d="M12 17h.01"></path><path d="M12 21h.01"></path><path d="M16 19h.01"></path>`, 1);
var root_7 = from_svg(`<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="m13 12-3 5h4l-3 5"></path>`, 1);
var root_8 = from_svg(`<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path>`);
var root_9 = from_svg(`<path d="M16 3a4 4 0 0 1-8 0L4 5l-2 9 3 1 1-5v11h12V10l1 5 3-1-2-9-4-2Z"></path><path d="M8 21h8"></path>`, 1);
var root_10 = from_svg(`<path d="M6.5 13h4"></path><path d="M13.5 13h4"></path>`, 1);
var root_11 = from_svg(`<path d="M9 3c0-1 .8-1.5 3-1.5S15 2 15 3"></path>`);
var root_12 = from_svg(`<path d="M15 3a3 3 0 0 1-6 0L4.5 5 2 14l3 1 1.5-5V21h11V10l1.5 5 3-1L19.5 5 15 3Z"></path><path d="M12 6v15"></path><!><!>`, 1);
var root_13 = from_svg(`<path d="M5 4h14l1 12-6-1-2-5-2 5-6 1L5 4Z"></path><path d="M5 8h14"></path>`, 1);
var root_14 = from_svg(`<path d="M6 3h12l1 18h-5l-2-10-2 10H5L6 3Z"></path><path d="M6 7h12"></path>`, 1);
var root_15 = from_svg(`<path d="M4 16v2a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-1a3 3 0 0 0-2.5-2.96L14 13l-2-4H7v4l-3 3Z"></path>`);
var root_16 = from_svg(`<path d="M22 12a10.06 10.06 0 0 0-20 0Z"></path><path d="M12 12v8a2 2 0 0 0 4 0"></path><path d="M12 2v1"></path>`, 1);
var root_17 = from_svg(`<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>`, 1);
var root_18 = from_svg(`<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>`, 1);
var root_19 = from_svg(`<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path>`, 1);
var root_20 = from_svg(`<rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M16 2v4"></path><path d="M8 2v4"></path><path d="M3 10h18"></path>`, 1);
var root_21 = from_svg(`<line x1="21" x2="14" y1="4" y2="4"></line><line x1="10" x2="3" y1="4" y2="4"></line><line x1="21" x2="12" y1="12" y2="12"></line><line x1="8" x2="3" y1="12" y2="12"></line><line x1="21" x2="16" y1="20" y2="20"></line><line x1="12" x2="3" y1="20" y2="20"></line><line x1="14" x2="14" y1="2" y2="6"></line><line x1="8" x2="8" y1="10" y2="14"></line><line x1="16" x2="16" y1="18" y2="22"></line>`, 1);
var root_22 = from_svg(`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>`, 1);
var root_23 = from_svg(`<path d="M20 6 9 17l-5-5"></path>`);
var root_24 = from_svg(`<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"></path><path d="M9.6 4.6A2 2 0 1 1 11 8H2"></path><path d="M12.6 19.4A2 2 0 1 0 14 16H2"></path>`, 1);
var root_25 = from_svg(`<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>`);
var root_26 = from_svg(`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`, 1);
var root_27 = from_svg(`<circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>`, 1);
var root_28 = from_svg(`<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline>`, 1);
var root_29 = from_svg(`<path d="m6 9 6 6 6-6"></path>`);
var root_30 = from_svg(`<path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>`, 1);
var root_31 = from_svg(`<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>`);
var root_32 = from_svg(`<path d="M3 7v6h6"></path><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"></path>`, 1);
var root_33 = from_svg(`<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><rect width="16" height="13" x="4" y="7" rx="2"></rect><path d="M10 12h4"></path>`, 1);
var root_34 = from_svg(`<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>`, 1);
var root_35 = from_svg(`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>`, 1);
var root_36 = from_svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><!></svg>`);
function Icons($$anchor, $$props) {
	let size = prop($$props, "size", 3, 20), className = prop($$props, "class", 3, "");
	var svg = root_36();
	var node = child(svg);
	var consequent = ($$anchor) => {
		var fragment = root();
		next(8);
		append($$anchor, fragment);
	};
	var consequent_1 = ($$anchor) => {
		var path = root_1();
		append($$anchor, path);
	};
	var consequent_2 = ($$anchor) => {
		var fragment_1 = root_2();
		next(5);
		append($$anchor, fragment_1);
	};
	var consequent_3 = ($$anchor) => {
		var path_1 = root_3();
		append($$anchor, path_1);
	};
	var consequent_4 = ($$anchor) => {
		var fragment_2 = root_4();
		next(2);
		append($$anchor, fragment_2);
	};
	var consequent_5 = ($$anchor) => {
		var fragment_3 = root_5();
		next(3);
		append($$anchor, fragment_3);
	};
	var consequent_6 = ($$anchor) => {
		var fragment_4 = root_6();
		next(4);
		append($$anchor, fragment_4);
	};
	var consequent_7 = ($$anchor) => {
		var fragment_5 = root_7();
		next();
		append($$anchor, fragment_5);
	};
	var consequent_8 = ($$anchor) => {
		var path_2 = root_8();
		append($$anchor, path_2);
	};
	var consequent_9 = ($$anchor) => {
		var fragment_6 = root_9();
		next();
		append($$anchor, fragment_6);
	};
	var consequent_12 = ($$anchor) => {
		var fragment_7 = root_12();
		var node_1 = sibling(first_child(fragment_7), 2);
		var consequent_10 = ($$anchor) => {
			var fragment_8 = root_10();
			next();
			append($$anchor, fragment_8);
		};
		if_block(node_1, ($$render) => {
			if ($$props.name === "heavy-jacket") $$render(consequent_10);
		});
		var node_2 = sibling(node_1);
		var consequent_11 = ($$anchor) => {
			var path_3 = root_11();
			append($$anchor, path_3);
		};
		if_block(node_2, ($$render) => {
			if ($$props.name === "rain-jacket") $$render(consequent_11);
		});
		append($$anchor, fragment_7);
	};
	var consequent_13 = ($$anchor) => {
		var fragment_9 = root_13();
		next();
		append($$anchor, fragment_9);
	};
	var consequent_14 = ($$anchor) => {
		var fragment_10 = root_14();
		next();
		append($$anchor, fragment_10);
	};
	var consequent_15 = ($$anchor) => {
		var path_4 = root_15();
		append($$anchor, path_4);
	};
	var consequent_16 = ($$anchor) => {
		var fragment_11 = root_16();
		next(2);
		append($$anchor, fragment_11);
	};
	var consequent_17 = ($$anchor) => {
		var fragment_12 = root_17();
		next();
		append($$anchor, fragment_12);
	};
	var consequent_18 = ($$anchor) => {
		var fragment_13 = root_18();
		next();
		append($$anchor, fragment_13);
	};
	var consequent_19 = ($$anchor) => {
		var fragment_14 = root_19();
		next(3);
		append($$anchor, fragment_14);
	};
	var consequent_20 = ($$anchor) => {
		var fragment_15 = root_20();
		next(3);
		append($$anchor, fragment_15);
	};
	var consequent_21 = ($$anchor) => {
		var fragment_16 = root_21();
		next(8);
		append($$anchor, fragment_16);
	};
	var consequent_22 = ($$anchor) => {
		var fragment_17 = root_22();
		next();
		append($$anchor, fragment_17);
	};
	var consequent_23 = ($$anchor) => {
		var path_5 = root_23();
		append($$anchor, path_5);
	};
	var consequent_24 = ($$anchor) => {
		var fragment_18 = root_24();
		next(2);
		append($$anchor, fragment_18);
	};
	var consequent_25 = ($$anchor) => {
		var path_6 = root_25();
		append($$anchor, path_6);
	};
	var consequent_26 = ($$anchor) => {
		var fragment_19 = root_26();
		next();
		append($$anchor, fragment_19);
	};
	var consequent_27 = ($$anchor) => {
		var fragment_20 = root_27();
		next();
		append($$anchor, fragment_20);
	};
	var consequent_28 = ($$anchor) => {
		var fragment_21 = root_28();
		next();
		append($$anchor, fragment_21);
	};
	var consequent_29 = ($$anchor) => {
		var path_7 = root_29();
		append($$anchor, path_7);
	};
	var consequent_30 = ($$anchor) => {
		var fragment_22 = root_30();
		next(2);
		append($$anchor, fragment_22);
	};
	var consequent_31 = ($$anchor) => {
		var polygon = root_31();
		append($$anchor, polygon);
	};
	var consequent_32 = ($$anchor) => {
		var fragment_23 = root_32();
		next();
		append($$anchor, fragment_23);
	};
	var consequent_33 = ($$anchor) => {
		var fragment_24 = root_33();
		next(2);
		append($$anchor, fragment_24);
	};
	var consequent_34 = ($$anchor) => {
		var fragment_25 = root_34();
		next();
		append($$anchor, fragment_25);
	};
	var consequent_35 = ($$anchor) => {
		var fragment_26 = root_35();
		next();
		append($$anchor, fragment_26);
	};
	if_block(node, ($$render) => {
		if ($$props.name === "clear-day" || $$props.name === "sun-uv") $$render(consequent);
		else if ($$props.name === "clear-night") $$render(consequent_1, 1);
		else if ($$props.name === "partly-cloudy") $$render(consequent_2, 2);
		else if ($$props.name === "cloudy") $$render(consequent_3, 3);
		else if ($$props.name === "fog") $$render(consequent_4, 4);
		else if ($$props.name === "drizzle" || $$props.name === "rain") $$render(consequent_5, 5);
		else if ($$props.name === "snow") $$render(consequent_6, 6);
		else if ($$props.name === "storm") $$render(consequent_7, 7);
		else if ($$props.name === "tshirt") $$render(consequent_8, 8);
		else if ($$props.name === "sweater") $$render(consequent_9, 9);
		else if ($$props.name === "light-jacket" || $$props.name === "rain-jacket" || $$props.name === "heavy-jacket") $$render(consequent_12, 10);
		else if ($$props.name === "shorts") $$render(consequent_13, 11);
		else if ($$props.name === "pants") $$render(consequent_14, 12);
		else if ($$props.name === "footwear") $$render(consequent_15, 13);
		else if ($$props.name === "umbrella" || $$props.name === "accessories") $$render(consequent_16, 14);
		else if ($$props.name === "pin") $$render(consequent_17, 15);
		else if ($$props.name === "search") $$render(consequent_18, 16);
		else if ($$props.name === "refresh") $$render(consequent_19, 17);
		else if ($$props.name === "calendar") $$render(consequent_20, 18);
		else if ($$props.name === "sliders") $$render(consequent_21, 19);
		else if ($$props.name === "bell") $$render(consequent_22, 20);
		else if ($$props.name === "check") $$render(consequent_23, 21);
		else if ($$props.name === "wind") $$render(consequent_24, 22);
		else if ($$props.name === "droplet" || $$props.name === "humidity") $$render(consequent_25, 23);
		else if ($$props.name === "close") $$render(consequent_26, 24);
		else if ($$props.name === "compass") $$render(consequent_27, 25);
		else if ($$props.name === "home") $$render(consequent_28, 26);
		else if ($$props.name === "chevron-down") $$render(consequent_29, 27);
		else if ($$props.name === "trash") $$render(consequent_30, 28);
		else if ($$props.name === "star") $$render(consequent_31, 29);
		else if ($$props.name === "undo") $$render(consequent_32, 30);
		else if ($$props.name === "suitcase") $$render(consequent_33, 31);
		else if ($$props.name === "clock") $$render(consequent_34, 32);
		else if ($$props.name === "copy") $$render(consequent_35, 33);
	});
	reset(svg);
	template_effect(() => {
		set_attribute(svg, "width", size());
		set_attribute(svg, "height", size());
		set_class(svg, 0, clsx(className()));
	});
	append($$anchor, svg);
}
export { removeSavedCity as $, cachedCityEntries as A, calculateUtciBreakdown as B, setUnitSystem as C, formatConditionBucket as D, deriveCalibrationInsight as E, updateWeather as F, formatUtciBreakdown as G, displayTempFromCelsius as H, weather as I, round1 as J, formatWindFromKmh as K, fetchWeather as L, initWeatherLifecycle as M, isWeatherFresh as N, THRESHOLD_BOUNDS_C as O, loadSeasonalOfflineEstimate as P, pinSavedCity as Q, getDateKeyForUtcOffset as R, setUmbrellaProb as S, updateThreshold as T, formatTempDeltaFromCelsius as U, celsiusFromDisplayTemp as V, formatTempFromCelsius as W, clearSearchResults as X, QUICK_CITIES as Y, location as Z, setCustomScheduleWindow as _, diffCalendarDays as a, setSchedulePreset as b, parseNotificationTime as c, calibrationLog as d, requestLocation as et, clearCalibrationLog as f, setActivityProfile as g, resetPreferences as h, buildScheduleSignature as i, mergeCityLists as it, getCachedCityPreview as j, resolveScheduleWindow as k, getPointRecommendation as l, recordComfortFeedback as m, buildDailyNotificationSchedule as n, setLocationManual as nt, getCoveredUntilDate as o, preferences as p, getWeatherCodeInfo as q, buildDayWeatherSlice as r, isSameCity as rt, isSchedulableForecastForLocation as s, Icons as t, searchLocation as tt, getRecommendation as u, setNotificationTime as v, undoComfortFeedback as w, setSensitivity as x, setNotificationsEnabled as y, resolveLiveHourIndex as z };
