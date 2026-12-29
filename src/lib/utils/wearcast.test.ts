import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import goldenVectors from './golden-vectors.json' with { type: 'json' };
import {
	calculateUtciBreakdown,
	calculateUtciCelsius,
	classifyPrecipKind,
	formatTempDeltaFromCelsius,
	formatTempFromCelsius,
	formatUtciBreakdown,
	getThermalBand
} from './utci';
import {
	buildFallbackWeather,
	fetchWeather,
	findCurrentHourIndex,
	getLocalHourIsoForUtcOffset,
	resolveLiveHourIndex,
	type WeatherData
} from './weather';
import {
	calculateComfortPositionPct,
	computeRepresentativeDayUtci,
	getPointRecommendation,
	getRecommendation,
	type ActivityProfile,
	type RecommendationPreferences
} from './recommendation';
import {
	buildDailyNotificationSchedule,
	buildDayWeatherSlice,
	buildScheduleSignature,
	diffCalendarDays,
	FORECAST_NOTIFICATION_HORIZON_DAYS,
	getCoveredUntilDate,
	isSchedulableForecastForLocation,
	notificationIdForDate,
	REFRESH_REMINDER_ID
} from './schedule';
import {
	applyThresholdUpdate,
	clampScheduleHours,
	defaultPreferences,
	isValidTime,
	resetThresholdsPreservingDelivery,
	resolveScheduleWindow,
	sanitizePreferences
} from './preferences-model';
import { isSameCity, mergeCityLists } from './city-match';
import { findCachedCityWeather, upsertCachedCityEntry } from './weather-cache';
import { wrapWindowFetchAssignments } from './safe-fetch-transform';
import {
	appendCalibrationEntry,
	classifyConditionBucket,
	deriveCalibrationInsight,
	removeCalibrationEntry
} from './calibration';
import { formatPackingListAsText, generatePackingList } from './packing';

const basePrefs: RecommendationPreferences = {
	shortsTemp: 22,
	sweaterTemp: 19,
	jacketTemp: 14,
	heavyJacketTemp: 4,
	accessoriesTemp: 0,
	umbrellaProb: 40,
	unitSystem: 'metric',
	sensitivity: 0,
	activityProfile: 'casual'
};

test('UTCI matches shared golden vectors, guards non-finite inputs, and has zero discontinuities', () => {
	for (const vec of goldenVectors.utciVectors) {
		const val = calculateUtciCelsius(vec.tempC, vec.rh, vec.windKmh, vec.solar);
		assert.ok(
			val >= vec.expectedMin && val <= vec.expectedMax,
			`${vec.name}: expected ${val} in [${vec.expectedMin}, ${vec.expectedMax}]`
		);
	}

	// Continuity checks across former piecewise jump boundaries (8, 18, 24, 34°C and solar=10)
	for (const boundary of [8, 18, 24, 34]) {
		const below = calculateUtciCelsius(boundary - 0.01, 85, 36, 0);
		const above = calculateUtciCelsius(boundary + 0.01, 85, 36, 0);
		assert.ok(
			Math.abs(above - below) < 0.25,
			`Discontinuity at temp=${boundary}°C: ${below} vs ${above}`
		);
	}
	const solarBelow = calculateUtciCelsius(15, 50, 10, 9.9);
	const solarAbove = calculateUtciCelsius(15, 50, 10, 10.1);
	assert.ok(Math.abs(solarAbove - solarBelow) < 0.1, 'Solar boundary must be smooth');

	// Non-finite input guard
	assert.ok(Number.isFinite(calculateUtciCelsius(Number.NaN, Number.NaN, Number.POSITIVE_INFINITY, -5)));

	assert.equal(getThermalBand(-8).tone, 'freezing');
	assert.equal(getThermalBand(16).tone, 'mild');
	assert.equal(getThermalBand(29).tone, 'hot');
});

test('outfit recommendations match shared golden vectors and canonical SI formatting', () => {
	for (const vec of goldenVectors.outfitVectors) {
		const rec = getPointRecommendation(
			{
				utci: vec.utciC,
				precipProb: vec.precipProb,
				windSpeed: vec.windKmh,
				uvIndex: vec.uvIndex,
				weatherCode: vec.weatherCode,
				precipMm: vec.precipMm
			},
			{
				...basePrefs,
				sensitivity: vec.sensitivity,
				activityProfile: vec.activity as ActivityProfile
			}
		);
		assert.equal(rec.tops, vec.expectedTops, `${vec.name} tops mismatch`);
		assert.equal(rec.bottoms, vec.expectedBottoms, `${vec.name} bottoms mismatch`);
		if (typeof vec.expectedHasUmbrella === 'boolean') {
			assert.equal(
				rec.accessories.includes('Compact Umbrella'),
				vec.expectedHasUmbrella,
				`${vec.name} umbrella expectation mismatch`
			);
		}
	}

	// Canonical SI thresholds produce identical outfits regardless of display unitSystem
	const metricRec = getPointRecommendation({ utci: 10, precipProb: 20, windSpeed: 10 }, basePrefs);
	const imperialRec = getPointRecommendation(
		{ utci: 10, precipProb: 20, windSpeed: 10 },
		{ ...basePrefs, unitSystem: 'imperial' }
	);
	assert.equal(imperialRec.tops, metricRec.tops);
	assert.equal(imperialRec.bottoms, metricRec.bottoms);
	assert.equal(imperialRec.perceivedUtciC, metricRec.perceivedUtciC);
	assert.match(imperialRec.nextTierHint, /°F/);
	assert.equal(formatTempFromCelsius(20, 'imperial'), '68°F');
	assert.equal(formatTempDeltaFromCelsius(2, 'imperial', { signed: true }), '+4°F');
});

test('buildNextTierHint skips dead-zone tiers and stays monotonic', () => {
	assert.ok(calculateComfortPositionPct(-5) < calculateComfortPositionPct(15));
	assert.ok(calculateComfortPositionPct(15) < calculateComfortPositionPct(30));

	// Equal heavyJacket and jacket thresholds: Light Jacket is unreachable, so hint skips it
	const deadZoneRec = getPointRecommendation(
		{ utci: 3, precipProb: 0 },
		{ ...basePrefs, heavyJacketTemp: 10, jacketTemp: 10, sweaterTemp: 18 }
	);
	assert.doesNotMatch(deadZoneRec.nextTierHint, /Light Jacket/);
	assert.match(deadZoneRec.nextTierHint, /Sweater \/ Hoodie/);
});

test('cross-midnight 16h window keeps phases strictly chronological and avoids nighttime SPF', () => {
	const baseWeather = buildFallbackWeather(52.52, new Date('2026-06-15T20:00:00'), 13.405);
	const startIdx = findCurrentHourIndex(baseWeather.hourly.time, '2026-06-15T20:00');
	const endIdx = Math.min(baseWeather.hourly.time.length, startIdx + 16);

	const lateEveningWindow: WeatherData = {
		...baseWeather,
		currentDate: '2026-06-15',
		current: {
			...baseWeather.current,
			time: '2026-06-15T20:00',
			isDay: false,
			uvIndex: 0
		},
		hourly: {
			time: baseWeather.hourly.time.slice(startIdx, endIdx),
			temp: baseWeather.hourly.temp.slice(startIdx, endIdx),
			utci: baseWeather.hourly.utci.slice(startIdx, endIdx),
			humidity: baseWeather.hourly.humidity.slice(startIdx, endIdx),
			windSpeed: baseWeather.hourly.windSpeed.slice(startIdx, endIdx),
			precipProb: baseWeather.hourly.precipProb.slice(startIdx, endIdx),
			uvIndex: baseWeather.hourly.uvIndex.slice(startIdx, endIdx),
			weatherCode: baseWeather.hourly.weatherCode.slice(startIdx, endIdx),
			isDay: baseWeather.hourly.isDay.slice(startIdx, endIdx)
		}
	};

	const rec = getRecommendation(lateEveningWindow, basePrefs, undefined, 'current');
	assert.equal(rec.phases[0].label, 'Evening');
	assert.equal(rec.phases[1].label, 'Tomorrow Morning');
	// At 20:00 with remaining hours on 2026-06-15 dark, should NOT recommend Sunglasses & SPF
	assert.ok(!rec.accessories.includes('Sunglasses & SPF'));
});

test('overnight window starting at 01:00 averages all overnight hours and scopes UV to 8h horizon', () => {
	const baseWeather = buildFallbackWeather(52.52, new Date('2026-06-15T01:00:00'), 13.405);
	const startIdx = findCurrentHourIndex(baseWeather.hourly.time, '2026-06-15T01:00');
	const endIdx = Math.min(baseWeather.hourly.time.length, startIdx + 16);

	const hourlySlice = {
		time: baseWeather.hourly.time.slice(startIdx, endIdx),
		temp: baseWeather.hourly.temp.slice(startIdx, endIdx),
		utci: baseWeather.hourly.utci.slice(startIdx, endIdx),
		humidity: baseWeather.hourly.humidity.slice(startIdx, endIdx),
		windSpeed: baseWeather.hourly.windSpeed.slice(startIdx, endIdx),
		precipProb: baseWeather.hourly.precipProb.slice(startIdx, endIdx),
		uvIndex: baseWeather.hourly.uvIndex.slice(startIdx, endIdx),
		weatherCode: baseWeather.hourly.weatherCode.slice(startIdx, endIdx),
		isDay: baseWeather.hourly.isDay.slice(startIdx, endIdx)
	};

	// Distinct overnight UTCI values (01:00..05:00 -> indices 0..4), average = 10°C
	hourlySlice.utci[0] = 6;
	hourlySlice.utci[1] = 8;
	hourlySlice.utci[2] = 10;
	hourlySlice.utci[3] = 12;
	hourlySlice.utci[4] = 14;
	// High UV only at index 11 (12:00, outside the 8h near-term lookahead 01:00..08:00)
	hourlySlice.uvIndex = hourlySlice.uvIndex.map((_, idx) => (idx >= 10 ? 9 : 1));
	hourlySlice.isDay = hourlySlice.time.map((t) => Number(t.slice(11, 13)) >= 6);

	const overnightWeather: WeatherData = {
		...baseWeather,
		currentDate: '2026-06-15',
		current: {
			...baseWeather.current,
			time: '2026-06-15T01:00',
			utci: 6,
			isDay: false,
			uvIndex: 0
		},
		hourly: hourlySlice
	};

	const rec = getRecommendation(overnightWeather, basePrefs, undefined, 'current');
	assert.equal(rec.phases[0].label, 'Overnight');
	assert.equal(rec.phases[0].utci, 10, 'Overnight bucket must average 01:00–05:00, not only 01:00');
	assert.equal(rec.phases[1].label, 'Morning');
	assert.equal(rec.isHighUv, false, 'Midday UV outside 8h horizon must not trigger 01:00 AM SPF');
});

test('day mode uses representative waking UTCI instead of 07:00 AM freezing outlier', () => {
	const springWeather: WeatherData = {
		schemaVersion: 3,
		lat: 52.52,
		lon: 13.405,
		timezone: 'Europe/Berlin',
		utcOffsetSeconds: 7200,
		currentDate: '2026-04-10',
		fetchedAt: '2026-04-10T05:00:00.000Z',
		current: {
			time: '2026-04-10T07:00',
			temp: 4,
			utci: 3,
			humidity: 70,
			weatherCode: 1,
			windSpeed: 10,
			uvIndex: 1,
			isDay: true,
			precipitation: 0
		},
		daily: {
			precipProbMax: 10,
			tempMax: 21,
			tempMin: 4,
			uvMax: 5
		},
		dailyDays: [
			{
				date: '2026-04-10',
				weatherCode: 1,
				tempMax: 21,
				tempMin: 4,
				utciMax: 20,
				utciMin: 3,
				precipProbMax: 10,
				precipSum: 0,
				windMax: 12,
				uvMax: 5
			}
		],
		hourly: {
			time: [
				'2026-04-10T07:00',
				'2026-04-10T09:00',
				'2026-04-10T11:00',
				'2026-04-10T13:00',
				'2026-04-10T15:00',
				'2026-04-10T17:00',
				'2026-04-10T19:00',
				'2026-04-10T21:00'
			],
			temp: [4, 9, 14, 18, 21, 19, 15, 11],
			utci: [3, 9, 14, 18, 20, 18, 14, 11],
			humidity: [75, 65, 55, 45, 42, 48, 60, 68],
			windSpeed: [10, 10, 12, 12, 10, 10, 8, 8],
			precipProb: [10, 10, 5, 5, 5, 10, 10, 10],
			uvIndex: [1, 2.5, 4.5, 5.5, 4.8, 2.2, 0.2, 0],
			weatherCode: [1, 1, 0, 0, 0, 1, 1, 0],
			isDay: [true, true, true, true, true, true, true, false]
		}
	};

	const slice = buildDayWeatherSlice(springWeather, '2026-04-10', 7)!;
	const dayRec = getRecommendation(slice, basePrefs, undefined, 'day');

	// Should NOT recommend Heavy Winter Coat for a 21°C spring day just because 07:00 AM is 3°C
	assert.equal(computeRepresentativeDayUtci(slice.hourly.utci), 11);
	assert.equal(dayRec.tops, 'Sweater & Light Jacket');
	assert.ok(dayRec.layeringAdvice !== null);
	assert.match(dayRec.layeringAdvice!, /shed to/);
});

test('layeringAdvice avoids nonsensical advice when warmest phase is rainy or tops match', () => {
	const weather = buildFallbackWeather(52.52, new Date('2026-01-15T06:00:00'), 13.405);
	// Force all waking hours freezing (-12°C morning -> -5°C afternoon, 7°C swing, same Heavy Winter Coat)
	const coldHours = weather.hourly.time
		.map((t, i) => ({ t, i }))
		.filter(({ t }) => t.startsWith(weather.currentDate))
		.map(({ i }) => i);
	for (const i of coldHours) {
		const h = Number(weather.hourly.time[i].slice(11, 13));
		weather.hourly.utci[i] = h < 12 ? -12 : -5;
		weather.hourly.precipProb[i] = 5;
	}
	const slice = buildDayWeatherSlice(weather, weather.currentDate, 7)!;
	const rec = getRecommendation(slice, basePrefs, undefined, 'day');
	assert.ok(rec.layeringAdvice !== null);
	assert.doesNotMatch(rec.layeringAdvice!, /shed to sweater & heavy winter coat/i);

	// Rainy cold morning (1°C) -> dry cold afternoon (3°C): never advise shedding to heavy winter coat
	for (const i of coldHours) {
		const h = Number(weather.hourly.time[i].slice(11, 13));
		weather.hourly.utci[i] = h < 12 ? 1 : 3;
		weather.hourly.precipProb[i] = h < 12 ? 80 : 10;
	}
	const rainyColdSlice = buildDayWeatherSlice(weather, weather.currentDate, 7)!;
	const rainyColdRec = getRecommendation(rainyColdSlice, basePrefs, undefined, 'day');
	assert.ok(rainyColdRec.layeringAdvice !== null);
	assert.doesNotMatch(rainyColdRec.layeringAdvice!, /shed to/i);
	assert.match(rainyColdRec.layeringAdvice!, /waterproof protection/i);
});

test('14-day notification schedule aligns with live city date even on stale cached weather', () => {
	const fixedMorning = new Date(2026, 6, 10, 6, 0, 0, 0);
	const weather = buildFallbackWeather(52.52, fixedMorning, 13.405);

	const fullSchedule = buildDailyNotificationSchedule(
		weather,
		basePrefs,
		'07:00',
		'Berlin',
		fixedMorning
	);

	assert.equal(fullSchedule.length, FORECAST_NOTIFICATION_HORIZON_DAYS + 1);
	assert.equal(fullSchedule[fullSchedule.length - 1].id, REFRESH_REMINDER_ID);
	assert.equal(fullSchedule[fullSchedule.length - 1].isRefreshReminder, true);
	assert.match(fullSchedule[0].title, /Today's Outfit/);
	assert.match(fullSchedule[0].title, /Berlin/);

	// coveredUntilDate must match the device-local calendar date of the final scheduled notification
	const lastScheduledAt = fullSchedule[fullSchedule.length - 1].scheduledAt;
	const expectedLocalDate = `${lastScheduledAt.getFullYear()}-${String(lastScheduledAt.getMonth() + 1).padStart(2, '0')}-${String(lastScheduledAt.getDate()).padStart(2, '0')}`;
	assert.equal(getCoveredUntilDate(fullSchedule), expectedLocalDate);

	// 24 hours later with the SAME stale cached weather object: yesterday's slice must be skipped!
	const nextMorning = new Date(2026, 6, 11, 6, 0, 0, 0);
	const staleSchedule = buildDailyNotificationSchedule(
		weather,
		basePrefs,
		'07:00',
		'Berlin',
		nextMorning
	);
	assert.equal(staleSchedule[0].dateStr, '2026-07-11');
	assert.match(staleSchedule[0].title, /Today's Outfit/);
	assert.equal(staleSchedule[0].scheduledAt.getDate(), 11);

	const afterMorning = new Date(2026, 6, 10, 9, 0, 0, 0);
	const skippedToday = buildDailyNotificationSchedule(
		weather,
		basePrefs,
		'07:00',
		'Berlin',
		afterMorning
	);
	assert.equal(skippedToday.length, FORECAST_NOTIFICATION_HORIZON_DAYS);
	assert.match(skippedToday[0].title, /Tomorrow's Outfit/);
	assert.equal(diffCalendarDays('2026-07-10', '2026-07-12'), 2);
});

test('resolveLiveHourIndex advances stale cached forecasts to the current city hour', () => {
	const cachedAtMorning = new Date('2026-06-15T08:00:00Z');
	const weather = buildFallbackWeather(51.5074, cachedAtMorning, -0.1278);
	weather.utcOffsetSeconds = 0;

	const fiveHoursLater = new Date('2026-06-15T13:20:00Z');
	assert.equal(getLocalHourIsoForUtcOffset(0, fiveHoursLater), '2026-06-15T13:00');
	const liveIdx = resolveLiveHourIndex(weather, fiveHoursLater);
	assert.equal(weather.hourly.time[liveIdx], '2026-06-15T13:00');
});

test('preferences migration converts v1 Imperial thresholds, enforces spacing, and validates time', () => {
	const migrated = sanitizePreferences({
		unitSystem: 'imperial',
		shortsTemp: 72,
		sweaterTemp: 66,
		jacketTemp: 57,
		heavyJacketTemp: 39,
		accessoriesTemp: 32,
		umbrellaProb: 45,
		sensitivity: 1.5,
		activityProfile: 'commute'
	});

	assert.equal(migrated.schemaVersion, 2);
	assert.equal(migrated.unitSystem, 'imperial');
	assert.ok(Math.abs(migrated.shortsTemp - 22.2) < 0.2);
	assert.ok(Math.abs(migrated.heavyJacketTemp - 3.9) < 0.2);
	assert.ok(migrated.heavyJacketTemp < migrated.jacketTemp);
	assert.ok(migrated.jacketTemp < migrated.sweaterTemp);
	assert.ok(migrated.shortsTemp >= migrated.heavyJacketTemp + 2);

	// Strict >= 1°C spacing enforced when raising heavyJacketTemp above jacketTemp
	const pushed = applyThresholdUpdate(defaultPreferences, 'heavyJacketTemp', 15);
	assert.ok(pushed.jacketTemp >= 16);
	assert.ok(pushed.sweaterTemp >= 17);
	assert.ok(pushed.shortsTemp >= pushed.heavyJacketTemp + 2);

	// Lowering shortsTemp below heavyJacketTemp + 2 pushes heavyJacketTemp down to preserve gap
	const lowShorts = applyThresholdUpdate(
		{ ...defaultPreferences, heavyJacketTemp: 10 },
		'shortsTemp',
		10
	);
	assert.equal(lowShorts.shortsTemp, 10);
	assert.equal(lowShorts.heavyJacketTemp, 8);
	assert.ok(lowShorts.shortsTemp >= lowShorts.heavyJacketTemp + 2);

	assert.equal(isValidTime('07:30'), true);
	assert.equal(isValidTime('23:59'), true);
	assert.equal(isValidTime(''), false);
	assert.equal(isValidTime('24:00'), false);
	assert.equal(isValidTime('7:00'), false);

	// Reset preserves user's unitSystem and notification settings
	const reset = resetThresholdsPreservingDelivery({
		...defaultPreferences,
		unitSystem: 'imperial',
		notificationsEnabled: false,
		notificationTime: '08:30',
		sensitivity: 3.5
	});
	assert.equal(reset.unitSystem, 'imperial');
	assert.equal(reset.notificationsEnabled, false);
	assert.equal(reset.notificationTime, '08:30');
	assert.equal(reset.sensitivity, 0);
});

test('city matching and weather cache LRU deduplicate nearby GPS coordinates cleanly', () => {
	const londonUk = { name: 'London', country: 'United Kingdom', lat: 51.5074, lon: -0.1278 };
	const londonOntario = { name: 'London', country: 'Ontario, Canada', lat: 42.9849, lon: -81.2453 };

	assert.equal(isSameCity(londonUk, londonOntario), false);
	const merged = mergeCityLists([londonOntario], [londonUk], 6);
	assert.equal(merged.length, 2);

	// Two GPS readings 0.01° apart should replace the same LRU entry rather than duplicate
	const w1 = buildFallbackWeather(52.52, new Date('2026-06-15T10:00:00Z'), 13.405);
	const w2 = buildFallbackWeather(52.528, new Date('2026-06-15T11:00:00Z'), 13.412);
	let cache = upsertCachedCityEntry([], 52.52, 13.405, w1);
	cache = upsertCachedCityEntry(cache, 52.528, 13.412, w2);
	assert.equal(cache.length, 1);
	assert.equal(findCachedCityWeather(cache, 52.52, 13.405)?.fetchedAt, w2.fetchedAt);
});

test('notification guards block mismatched-city or fallback weather and include exactAlarmState', () => {
	const berlinLoc = { lat: 52.52, lon: 13.405, name: 'Berlin', isAuto: false };
	const berlinWeather = buildFallbackWeather(52.52, new Date('2026-06-15T06:00:00Z'), 13.405);
	const liveBerlinWeather: WeatherData = { ...berlinWeather, isOfflineFallback: false };
	const tokyoLiveWeather: WeatherData = {
		...buildFallbackWeather(35.6762, new Date('2026-06-15T06:00:00Z'), 139.6503),
		isOfflineFallback: false
	};

	assert.equal(isSchedulableForecastForLocation(berlinWeather, berlinLoc), false);
	assert.equal(isSchedulableForecastForLocation(tokyoLiveWeather, berlinLoc), false);
	assert.equal(isSchedulableForecastForLocation(liveBerlinWeather, berlinLoc), true);

	const sigGranted = buildScheduleSignature(
		defaultPreferences,
		berlinLoc.lat,
		berlinLoc.lon,
		berlinLoc.name,
		liveBerlinWeather.fetchedAt,
		'granted'
	);
	const sigDenied = buildScheduleSignature(
		defaultPreferences,
		berlinLoc.lat,
		berlinLoc.lon,
		berlinLoc.name,
		liveBerlinWeather.fetchedAt,
		'denied'
	);
	assert.notEqual(sigGranted, sigDenied);
});

test('fetchWeather parses Open-Meteo payloads with null values and reports HTTP/timeout errors', async () => {
	const originalFetch = globalThis.fetch;
	try {
		const mockPayload = {
			timezone: 'Europe/Berlin',
			utc_offset_seconds: 7200,
			current: {
				time: '2026-06-15T12:00',
				temperature_2m: 20,
				relative_humidity_2m: 50,
				weather_code: 1,
				wind_speed_10m: 12,
				is_day: 1,
				precipitation: 0
			},
			hourly: {
				time: ['2026-06-15T12:00', '2026-06-15T13:00'],
				temperature_2m: [20, null],
				relative_humidity_2m: [50, null],
				wind_speed_10m: [12, null],
				shortwave_radiation: [500, null],
				precipitation_probability: [10, null],
				uv_index: [5.5, null],
				weather_code: [1, null],
				is_day: [1, null]
			},
			daily: {
				time: ['2026-06-15'],
				weather_code: [1],
				temperature_2m_max: [23],
				temperature_2m_min: [14],
				precipitation_probability_max: [20],
				precipitation_sum: [0],
				wind_speed_10m_max: [15],
				uv_index_max: [6]
			}
		};

		globalThis.fetch = (async () =>
			new Response(JSON.stringify(mockPayload), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})) as unknown as typeof fetch;

		const ok = await fetchWeather(52.52, 13.405);
		assert.equal(ok.schemaVersion, 3);
		assert.equal(ok.lat, 52.52);
		assert.equal(ok.lon, 13.405);
		assert.equal(ok.hourly.temp.length, 2);
		assert.ok(Number.isFinite(ok.hourly.utci[1]), 'Null hourly readings must fall back cleanly');

		globalThis.fetch = (async () => new Response('Server Error', { status: 503 })) as unknown as typeof fetch;
		await assert.rejects(() => fetchWeather(52.52, 13.405), /HTTP 503/);

		const externalAbort = new AbortController();
		globalThis.fetch = ((_input: unknown, init?: RequestInit) =>
			new Promise((_resolve, reject) => {
				init?.signal?.addEventListener('abort', () => {
					const err = new Error('aborted');
					err.name = 'AbortError';
					reject(err);
				});
			})) as unknown as typeof fetch;
		const abortedPromise = fetchWeather(52.52, 13.405, externalAbort.signal);
		externalAbort.abort();
		await assert.rejects(() => abortedPromise, { name: 'AbortError' });
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test('safe-fetch-transform handles regex literals safely and transforms SvelteKit fetcher.js', () => {
	// Must ignore non-function identifier RHS
	const simpleAssign = 'window.fetch = customFetch; const x = 1;';
	assert.equal(wrapWindowFetchAssignments(simpleAssign).count, 0);

	// Must skip regex literals containing braces inside the wrapped function body
	const withRegex = 'window.fetch = function(input) { const r = /\\{foo\\}/g; return input; };';
	const res = wrapWindowFetchAssignments(withRegex);
	assert.equal(res.count, 1);
	assert.ok(res.code.includes('__safeAssignWindowFetch'));
	assert.ok(res.code.includes('/\\{foo\\}/g'));

	// Verify against the actual installed SvelteKit client fetcher.js
	const fetcherPath = path.resolve(
		process.cwd(),
		'node_modules/@sveltejs/kit/src/runtime/client/fetcher.js'
	);
	if (fs.existsSync(fetcherPath)) {
		const rawFetcher = fs.readFileSync(fetcherPath, 'utf8');
		const transformed = wrapWindowFetchAssignments(rawFetcher);
		assert.ok(
			transformed.count >= 1,
			'Expected SvelteKit fetcher.js to contain at least one window.fetch assignment'
		);
	}
});

test('seasonal offline estimate reflects hemisphere and season', () => {
	const berlinJan = buildFallbackWeather(52.52, new Date('2026-01-15T12:00:00'), 13.405);
	const berlinJul = buildFallbackWeather(52.52, new Date('2026-07-15T12:00:00'), 13.405);
	assert.ok(
		berlinJul.daily.tempMax > berlinJan.daily.tempMax + 10,
		`Expected July (${berlinJul.daily.tempMax}°C) >> January (${berlinJan.daily.tempMax}°C) in Berlin`
	);

	const sydneyJan = buildFallbackWeather(-33.8688, new Date('2026-01-15T12:00:00'), 151.2093);
	const sydneyJul = buildFallbackWeather(-33.8688, new Date('2026-07-15T12:00:00'), 151.2093);
	assert.ok(
		sydneyJan.daily.tempMax > sydneyJul.daily.tempMax + 8,
		`Expected January (${sydneyJan.daily.tempMax}°C) >> July (${sydneyJul.daily.tempMax}°C) in Sydney`
	);
});

test('UTCI breakdown attributes wind, sun, and humidity deltas and matches calculateUtciCelsius', () => {
	const windySunny = calculateUtciBreakdown(12, 55, 32, 620);
	const scalar = calculateUtciCelsius(12, 55, 32, 620);
	assert.equal(windySunny.utciC, scalar);
	assert.ok(windySunny.windEffectC < -2, 'Expected negative wind chill delta');
	assert.ok(windySunny.radiationEffectC > 1, 'Expected positive solar warming delta');

	const summaryMetric = formatUtciBreakdown(windySunny, 'metric');
	assert.match(summaryMetric, /Wind [−-]\d+°C/);
	assert.match(summaryMetric, /Sun \+\d+°C/);

	const summaryImperial = formatUtciBreakdown(windySunny, 'imperial');
	assert.match(summaryImperial, /°F/);
});

test('snow, freezing rain, heavy rain, and high-wind gusts adapt outerwear, footwear, and umbrella advice', () => {
	assert.equal(classifyPrecipKind(73), 'snow');
	assert.equal(classifyPrecipKind(67), 'freezing');
	assert.equal(classifyPrecipKind(63), 'rain');
	assert.equal(classifyPrecipKind(1), 'none');

	// Freezing rain (WMO 67): high-traction boots, insulated waterproof coat, NO umbrella
	const freezingRain = getPointRecommendation(
		{ utci: 0, precipProb: 85, windSpeed: 18, weatherCode: 67, precipMm: 2.0 },
		basePrefs
	);
	assert.equal(freezingRain.isFreezingPrecip, true);
	assert.equal(freezingRain.footwear, 'High-Traction Waterproof Boots');
	assert.equal(freezingRain.accessories.includes('Compact Umbrella'), false);
	assert.ok(freezingRain.accessories.includes('Warm Gloves'));

	// Heavy rain (WMO 65 / 5.5 mm/h): water-resistant pants, waterproof boots, hooded shell
	const heavyRain = getPointRecommendation(
		{ utci: 12, precipProb: 90, windSpeed: 18, weatherCode: 65, precipMm: 5.5 },
		basePrefs
	);
	assert.equal(heavyRain.isHeavyPrecip, true);
	assert.equal(heavyRain.bottoms, 'Water-Resistant Pants');
	assert.equal(heavyRain.footwear, 'Waterproof Boots');
	assert.match(heavyRain.tops, /Hooded Waterproof Shell/);

	// High-wind rain (>= 35 km/h): skip umbrella even when rain is moderate
	const windyRain = getPointRecommendation(
		{ utci: 11, precipProb: 85, windSpeed: 42, weatherCode: 63, precipMm: 2.0 },
		basePrefs
	);
	assert.equal(windyRain.isUmbrellaUnsafeWind, true);
	assert.equal(windyRain.accessories.includes('Compact Umbrella'), false);
	assert.match(windyRain.tops, /Hooded Waterproof Shell/);
});

test('custom out-of-house schedule windows slice day hours and produce deterministic date notification IDs', () => {
	assert.deepEqual(clampScheduleHours(22, 10), { startHour: 22, endHour: 23 });
	const workday = resolveScheduleWindow({
		schedulePreset: 'workday',
		customWindowStart: 9,
		customWindowEnd: 17
	});
	assert.ok(workday !== null);
	assert.equal(workday!.startHour, 8);
	assert.equal(workday!.endHour, 18);
	assert.equal(workday!.label, 'Workday');

	const custom = resolveScheduleWindow({
		schedulePreset: 'custom',
		customWindowStart: 10,
		customWindowEnd: 20
	});
	assert.ok(custom !== null);
	assert.equal(custom!.startHour, 10);
	assert.equal(custom!.endHour, 20);
	assert.equal(custom!.shortRange, '10:00–20:00');

	const weather = buildFallbackWeather(52.52, new Date('2026-06-15T06:00:00'), 13.405);
	const eveningSlice = buildDayWeatherSlice(weather, weather.currentDate, 7, {
		startHour: 17,
		endHour: 23
	})!;
	assert.ok(eveningSlice.hourly.time.length >= 6);
	assert.ok(
		eveningSlice.hourly.time.every((t) => {
			const h = Number(t.slice(11, 13));
			return h >= 17 && h <= 23;
		})
	);

	assert.equal(notificationIdForDate('2026-12-28'), 20261228);
	assert.equal(notificationIdForDate('bad'), 7001);
});

test('trip packing list aggregates multi-day weather into categorized gear and text export', () => {
	const weather = buildFallbackWeather(52.52, new Date('2026-01-15T08:00:00'), 13.405);
	const startDate = weather.dailyDays[0].date;
	const endDate = weather.dailyDays[3].date;
	const snowDate = weather.dailyDays[1].date;
	// Inject snowy hours on day 2 so buildDayWeatherSlice sees snow codes
	for (let i = 0; i < weather.hourly.time.length; i++) {
		if (weather.hourly.time[i].startsWith(snowDate)) {
			weather.hourly.weatherCode[i] = 73;
			weather.hourly.precipProb[i] = 85;
			weather.hourly.utci[i] = -3;
		}
	}

	const plan = generatePackingList(weather, basePrefs, startDate, endDate)!;
	assert.ok(plan !== null);
	assert.equal(plan.dayCount, 4);
	assert.ok(plan.items.length >= 4);
	assert.ok(plan.items.some((item) => item.category === 'footwear'));
	assert.ok(plan.items.some((item) => /Snow|Traction|Insulated/i.test(item.label)));
	assert.ok(plan.snowyDays >= 1);

	const text = formatPackingListAsText(plan, 'Berlin');
	assert.match(text, /WearCast Packing List — Berlin/);
	assert.match(text, /\[ \]/);
});

test('calibration log classifies conditions, supports undo, and derives targeted advice', () => {
	assert.equal(classifyConditionBucket(5, 30), 'cold-windy');
	assert.equal(classifyConditionBucket(5, 8), 'cold-calm');
	assert.equal(classifyConditionBucket(16, 10), 'mild');
	assert.equal(classifyConditionBucket(26, 8), 'warm');

	let log = appendCalibrationEntry([], {
		id: 'cal-1',
		timestamp: '2026-12-27T08:00:00.000Z',
		verdict: 'cold',
		deltaC: 0.5,
		previousSensitivity: 0,
		newSensitivity: 0.5,
		conditionBucket: 'cold-windy',
		utciC: 6,
		windKmh: 30
	});
	log = appendCalibrationEntry(log, {
		id: 'cal-2',
		timestamp: '2026-12-27T09:00:00.000Z',
		verdict: 'cold',
		deltaC: 0.5,
		previousSensitivity: 0.5,
		newSensitivity: 1.0,
		conditionBucket: 'cold-windy',
		utciC: 4,
		windKmh: 32
	});
	const insight = deriveCalibrationInsight(log);
	assert.ok(insight !== null);
	assert.match(insight!, /windy weather/i);

	const undone = removeCalibrationEntry(log, 'cal-2');
	assert.equal(undone.length, 1);
	assert.equal(undone[0].id, 'cal-1');
});

test('app disables fullscreen edge-to-edge overlap so status bar and bottom navigation remain clear', () => {
	const rootDir = path.resolve(import.meta.dirname, '../../..');

	const appHtml = fs.readFileSync(path.join(rootDir, 'src/app.html'), 'utf8');
	assert.match(appHtml, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1"\s*\/>/);
	assert.equal(appHtml.includes('viewport-fit=cover'), false);

	const capConfig = fs.readFileSync(path.join(rootDir, 'capacitor.config.ts'), 'utf8');
	assert.match(capConfig, /SystemBars\s*:/);
	assert.match(capConfig, /insetsHandling\s*:\s*['"]native['"]/);
	assert.match(capConfig, /hidden\s*:\s*false/);
	assert.equal(capConfig.includes('initialViewportFitValueHint'), false);

	const lightStyles = fs.readFileSync(
		path.join(rootDir, 'android/app/src/main/res/values/styles.xml'),
		'utf8'
	);
	assert.match(lightStyles, /name="android:windowFullscreen">false</);
	assert.match(lightStyles, /name="android:windowBackground">#F7F8FA</);

	const darkStyles = fs.readFileSync(
		path.join(rootDir, 'android/app/src/main/res/values-night/styles.xml'),
		'utf8'
	);
	assert.match(darkStyles, /name="android:windowFullscreen">false</);
	assert.match(darkStyles, /name="android:windowBackground">#0D1117</);
});

