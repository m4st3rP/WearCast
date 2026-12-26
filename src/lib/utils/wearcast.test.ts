import test from 'node:test';
import assert from 'node:assert/strict';
import goldenVectors from './golden-vectors.json' with { type: 'json' };
import {
	calculateUtciCelsius,
	formatTempDeltaFromCelsius,
	formatTempFromCelsius,
	getThermalBand
} from './utci';
import { buildFallbackWeather, findCurrentHourIndex, type WeatherData } from './weather';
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
	diffCalendarDays,
	FORECAST_NOTIFICATION_HORIZON_DAYS,
	getCoveredUntilDate,
	REFRESH_REMINDER_ID
} from './schedule';
import {
	applyThresholdUpdate,
	defaultPreferences,
	resetThresholdsPreservingDelivery,
	sanitizePreferences
} from './preferences-model';
import { isSameCity, mergeCityLists } from './city-match';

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
				uvIndex: vec.uvIndex
			},
			{
				...basePrefs,
				sensitivity: vec.sensitivity,
				activityProfile: vec.activity as ActivityProfile
			}
		);
		assert.equal(rec.tops, vec.expectedTops, `${vec.name} tops mismatch`);
		assert.equal(rec.bottoms, vec.expectedBottoms, `${vec.name} bottoms mismatch`);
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
	const baseWeather = buildFallbackWeather(52.52, new Date('2026-06-15T20:00:00'));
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
			feelsLike: baseWeather.hourly.feelsLike.slice(startIdx, endIdx),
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

test('day mode uses representative waking UTCI instead of 07:00 AM freezing outlier', () => {
	const springWeather: WeatherData = {
		schemaVersion: 2,
		timezone: 'Europe/Berlin',
		utcOffsetSeconds: 7200,
		currentDate: '2026-04-10',
		fetchedAt: '2026-04-10T05:00:00.000Z',
		current: {
			time: '2026-04-10T07:00',
			temp: 4,
			feelsLike: 3,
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
			feelsLikeMax: 20,
			feelsLikeMin: 3,
			uvMax: 5
		},
		dailyDays: [
			{
				date: '2026-04-10',
				weatherCode: 1,
				tempMax: 21,
				tempMin: 4,
				feelsLikeMax: 20,
				feelsLikeMin: 3,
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
			feelsLike: [3, 8, 13, 18, 20, 18, 14, 10],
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
	const weather = buildFallbackWeather(52.52, new Date('2026-01-15T06:00:00'));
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
});

test('14-day notification schedule aligns with city dates and coveredUntilDate includes Day 15', () => {
	const fixedMorning = new Date(2026, 6, 10, 6, 0, 0, 0);
	const weather = buildFallbackWeather(52.52, fixedMorning);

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

	// coveredUntilDate must equal the Day-15 reminder date so WorkManager takes over on Day 16+ without duplicating Day 15
	assert.equal(getCoveredUntilDate(fullSchedule), fullSchedule[fullSchedule.length - 1].dateStr);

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

test('preferences migration converts v1 Imperial thresholds to canonical °C and enforces spacing', () => {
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

	// Strict >= 1°C spacing enforced when raising heavyJacketTemp above jacketTemp
	const pushed = applyThresholdUpdate(defaultPreferences, 'heavyJacketTemp', 15);
	assert.ok(pushed.jacketTemp >= 16);
	assert.ok(pushed.sweaterTemp >= 17);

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

test('city matching differentiates same-name cities in different hemispheres/continents', () => {
	const londonUk = { name: 'London', country: 'United Kingdom', lat: 51.5074, lon: -0.1278 };
	const londonOntario = { name: 'London', country: 'Ontario, Canada', lat: 42.9849, lon: -81.2453 };

	assert.equal(isSameCity(londonUk, londonOntario), false);
	const merged = mergeCityLists([londonOntario], [londonUk], 6);
	assert.equal(merged.length, 2);
});

test('seasonal offline estimate reflects hemisphere and season', () => {
	const berlinJan = buildFallbackWeather(52.52, new Date('2026-01-15T12:00:00'));
	const berlinJul = buildFallbackWeather(52.52, new Date('2026-07-15T12:00:00'));
	assert.ok(
		berlinJul.daily.tempMax > berlinJan.daily.tempMax + 10,
		`Expected July (${berlinJul.daily.tempMax}°C) >> January (${berlinJan.daily.tempMax}°C) in Berlin`
	);

	const sydneyJan = buildFallbackWeather(-33.8688, new Date('2026-01-15T12:00:00'));
	const sydneyJul = buildFallbackWeather(-33.8688, new Date('2026-07-15T12:00:00'));
	assert.ok(
		sydneyJan.daily.tempMax > sydneyJul.daily.tempMax + 8,
		`Expected January (${sydneyJan.daily.tempMax}°C) >> July (${sydneyJul.daily.tempMax}°C) in Sydney`
	);
});
