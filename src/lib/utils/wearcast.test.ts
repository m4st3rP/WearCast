import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateUtciCelsius, getThermalBand, celsiusToFahrenheit } from './utci';
import { buildFallbackWeather, findCurrentHourIndex } from './weather';
import {
	calculateComfortPositionPct,
	getPointRecommendation,
	getRecommendation,
	type RecommendationPreferences
} from './recommendation';
import {
	buildDailyNotificationSchedule,
	FORECAST_NOTIFICATION_HORIZON_DAYS,
	REFRESH_REMINDER_ID
} from './schedule';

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

test('UTCI reflects wind chill, solar radiation, and humid heat accurately', () => {
	const calmCold = calculateUtciCelsius(2, 60, 2, 0);
	const windyCold = calculateUtciCelsius(2, 60, 35, 0);
	assert.ok(windyCold < calmCold - 3, `Expected windy cold (${windyCold}) < calm cold (${calmCold})`);

	const shadeCool = calculateUtciCelsius(14, 50, 8, 0);
	const sunnyCool = calculateUtciCelsius(14, 50, 8, 650);
	assert.ok(sunnyCool > shadeCool + 3, `Expected sunny cool (${sunnyCool}) > shade cool (${shadeCool})`);

	const dryHot = calculateUtciCelsius(30, 25, 6, 300);
	const humidHot = calculateUtciCelsius(30, 85, 6, 300);
	assert.ok(humidHot > dryHot + 1.5, `Expected humid hot (${humidHot}) > dry hot (${dryHot})`);

	assert.equal(getThermalBand(-8).tone, 'freezing');
	assert.equal(getThermalBand(16).tone, 'mild');
	assert.equal(getThermalBand(29).tone, 'hot');
});

test('findCurrentHourIndex matches Open-Meteo local current.time accurately', () => {
	const times = ['2026-12-20T06:00', '2026-12-20T07:00', '2026-12-20T08:00', '2026-12-20T09:00'];
	assert.equal(findCurrentHourIndex(times, '2026-12-20T08:45'), 2);
	assert.equal(findCurrentHourIndex(times, '2026-12-20T06:00'), 0);
});

test('pure UTCI thresholds determine clothing tiers predictably without CLO overrides', () => {
	// Directly at 15°C UTCI: above jacketTemp (14°C), below sweaterTemp (19°C) -> Sweater / Hoodie
	const at15Default = getPointRecommendation({ utci: 15, precipProb: 10 }, basePrefs);
	assert.equal(at15Default.tops, 'Sweater / Hoodie');

	// Raising jacketTemp to 16°C immediately flips 15°C to Sweater & Light Jacket
	const at15HigherJacket = getPointRecommendation(
		{ utci: 15, precipProb: 10 },
		{ ...basePrefs, jacketTemp: 16 }
	);
	assert.equal(at15HigherJacket.tops, 'Sweater & Light Jacket');

	// Freezing conditions trigger heavy winter coat & accessories
	const freezing = getPointRecommendation({ utci: -3, precipProb: 10, windSpeed: 15, uvIndex: 1 }, basePrefs);
	assert.match(freezing.tops, /Heavy Winter Coat/);
	assert.ok(freezing.accessories.includes('Warm Gloves'));
	assert.ok(freezing.accessories.includes('Beanie / Knit Hat'));

	// Warm dry sunny conditions trigger shorts, t-shirt, sunglasses
	const warmDry = getPointRecommendation({ utci: 25, precipProb: 5, windSpeed: 6, uvIndex: 7 }, basePrefs);
	assert.equal(warmDry.bottoms, 'Shorts');
	assert.equal(warmDry.tops, 'T-Shirt');
	assert.ok(warmDry.accessories.includes('Sunglasses & SPF'));

	// Cool rain triggers rain jacket, umbrella, waterproof footwear
	const coolRain = getPointRecommendation({ utci: 12, precipProb: 75, windSpeed: 14, uvIndex: 1 }, basePrefs);
	assert.match(coolRain.tops, /Rain Jacket/);
	assert.ok(coolRain.accessories.includes('Compact Umbrella'));
	assert.match(coolRain.footwear, /Waterproof/);

	// Activity profile increases effective UTCI and steps down from heavy coat to wind shell at 3°C
	const casualAt3 = getPointRecommendation({ utci: 3, precipProb: 10 }, basePrefs, 'casual');
	const activeAt3 = getPointRecommendation({ utci: 3, precipProb: 10 }, basePrefs, 'active');
	assert.equal(casualAt3.tops, 'Sweater & Heavy Winter Coat');
	assert.equal(activeAt3.tops, 'Long Sleeve & Wind Shell');
	assert.ok(activeAt3.perceivedUtciC > casualAt3.perceivedUtciC);

	// Positive sensitivity makes user feel colder -> 15°C feels like 12°C -> Light Jacket
	const coldSensitive = getPointRecommendation(
		{ utci: 15, precipProb: 10 },
		{ ...basePrefs, sensitivity: 3 }
	);
	assert.equal(coldSensitive.tops, 'Sweater & Light Jacket');
});

test('comfort scale position and nextTierHint behave monotonically across temperatures', () => {
	const coldPos = calculateComfortPositionPct(-5);
	const mildPos = calculateComfortPositionPct(15);
	const hotPos = calculateComfortPositionPct(30);
	assert.ok(coldPos < mildPos && mildPos < hotPos);

	const recAt3 = getPointRecommendation({ utci: 3, precipProb: 0 }, basePrefs);
	assert.match(recAt3.nextTierHint, /warmer switches to Light Jacket/);

	const recAt20 = getPointRecommendation({ utci: 20, precipProb: 0 }, basePrefs);
	assert.match(recAt20.nextTierHint, /warmer switches to Shorts/);
});

test('metric and imperial inputs yield equivalent outfit recommendations', () => {
	const metricRec = getPointRecommendation({ utci: 10, precipProb: 20, windSpeed: 10 }, basePrefs);
	const imperialPrefs: RecommendationPreferences = {
		...basePrefs,
		unitSystem: 'imperial',
		shortsTemp: Math.round(celsiusToFahrenheit(basePrefs.shortsTemp)),
		sweaterTemp: Math.round(celsiusToFahrenheit(basePrefs.sweaterTemp)),
		jacketTemp: Math.round(celsiusToFahrenheit(basePrefs.jacketTemp)),
		heavyJacketTemp: Math.round(celsiusToFahrenheit(basePrefs.heavyJacketTemp)),
		accessoriesTemp: Math.round(celsiusToFahrenheit(basePrefs.accessoriesTemp))
	};
	const imperialRec = getPointRecommendation(
		{ utci: celsiusToFahrenheit(10), precipProb: 20, windSpeed: 6.2 },
		imperialPrefs
	);
	assert.equal(imperialRec.tops, metricRec.tops);
	assert.equal(imperialRec.bottoms, metricRec.bottoms);
	assert.match(imperialRec.nextTierHint, /°F/);
});

test('14-day notification schedule skips past time today and adds renewal reminder', () => {
	const weather = buildFallbackWeather(52.52, 'metric');
	const morningBefore = new Date();
	morningBefore.setHours(6, 0, 0, 0);

	const fullSchedule = buildDailyNotificationSchedule(
		weather,
		basePrefs,
		'07:00',
		'Berlin',
		morningBefore
	);

	assert.equal(fullSchedule.length, FORECAST_NOTIFICATION_HORIZON_DAYS + 1);
	assert.equal(fullSchedule[fullSchedule.length - 1].id, REFRESH_REMINDER_ID);
	assert.equal(fullSchedule[fullSchedule.length - 1].isRefreshReminder, true);
	assert.match(fullSchedule[0].title, /Today's Outfit/);
	assert.match(fullSchedule[0].title, /Berlin/);

	const afterMorning = new Date();
	afterMorning.setHours(9, 0, 0, 0);
	const skippedToday = buildDailyNotificationSchedule(
		weather,
		basePrefs,
		'07:00',
		'Berlin',
		afterMorning
	);
	assert.equal(skippedToday.length, FORECAST_NOTIFICATION_HORIZON_DAYS);
	assert.match(skippedToday[0].title, /Tomorrow's Outfit/);

	const rec = getRecommendation(weather, basePrefs);
	assert.ok(rec.phases.length >= 2);
});
