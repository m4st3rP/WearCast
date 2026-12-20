import type { WeatherData } from './weather';
import { getRecommendation, type RecommendationPreferences } from './recommendation';

export interface ScheduledOutfitNotification {
	id: number;
	dateStr: string; // YYYY-MM-DD
	scheduledAt: Date;
	title: string;
	body: string;
	isRefreshReminder?: boolean;
}

export const FORECAST_NOTIFICATION_HORIZON_DAYS = 14;
export const REFRESH_REMINDER_ID = 9001;

function formatLocalDateKey(date: Date): string {
	const yyyy = date.getFullYear();
	const mm = String(date.getMonth() + 1).padStart(2, '0');
	const dd = String(date.getDate()).padStart(2, '0');
	return `${yyyy}-${mm}-${dd}`;
}

/**
 * Slices a specific YYYY-MM-DD calendar day out of a multi-day WeatherData payload
 * so each day's morning notification accurately reflects that calendar date's forecast.
 */
export function buildDayWeatherSlice(
	weather: WeatherData,
	dateStr: string,
	targetHour: number
): WeatherData | null {
	const indices: number[] = [];
	for (let i = 0; i < weather.hourly.time.length; i++) {
		if (weather.hourly.time[i].startsWith(dateStr)) {
			indices.push(i);
		}
	}

	if (indices.length === 0) return null;

	// Focus the outfit recommendation on waking hours (targetHour..22:00) for that day
	const wakeIndices = indices.filter((idx) => {
		const m = weather.hourly.time[idx].match(/T(\d{2})/);
		const hour = m ? Number(m[1]) : 12;
		return hour >= Math.max(6, targetHour) && hour <= 22;
	});
	const activeIndices = wakeIndices.length > 0 ? wakeIndices : indices;
	const morningIdx = activeIndices[0];

	const matchingDaily = weather.dailyDays.find((d) => d.date === dateStr);
	const precipMax =
		matchingDaily?.precipProbMax ??
		Math.max(...activeIndices.map((i) => weather.hourly.precipProb[i] ?? 0));

	return {
		...weather,
		current: {
			...weather.current,
			time: weather.hourly.time[morningIdx],
			temp: weather.hourly.temp[morningIdx],
			feelsLike: weather.hourly.feelsLike[morningIdx],
			utci: weather.hourly.utci[morningIdx],
			humidity: weather.hourly.humidity[morningIdx] ?? weather.current.humidity,
			windSpeed: weather.hourly.windSpeed[morningIdx] ?? weather.current.windSpeed,
			uvIndex: weather.hourly.uvIndex[morningIdx] ?? weather.current.uvIndex,
			weatherCode: weather.hourly.weatherCode[morningIdx] ?? weather.current.weatherCode,
			isDay: weather.hourly.isDay[morningIdx] ?? true
		},
		daily: matchingDaily
			? {
					precipProbMax: matchingDaily.precipProbMax,
					tempMax: matchingDaily.tempMax,
					tempMin: matchingDaily.tempMin,
					feelsLikeMax: matchingDaily.feelsLikeMax,
					feelsLikeMin: matchingDaily.feelsLikeMin,
					uvMax: matchingDaily.uvMax
				}
			: {
					...weather.daily,
					precipProbMax: precipMax
				},
		hourly: {
			time: activeIndices.map((i) => weather.hourly.time[i]),
			temp: activeIndices.map((i) => weather.hourly.temp[i]),
			feelsLike: activeIndices.map((i) => weather.hourly.feelsLike[i]),
			utci: activeIndices.map((i) => weather.hourly.utci[i]),
			humidity: activeIndices.map((i) => weather.hourly.humidity[i]),
			windSpeed: activeIndices.map((i) => weather.hourly.windSpeed[i]),
			precipProb: activeIndices.map((i) => weather.hourly.precipProb[i]),
			uvIndex: activeIndices.map((i) => weather.hourly.uvIndex[i]),
			weatherCode: activeIndices.map((i) => weather.hourly.weatherCode[i]),
			isDay: activeIndices.map((i) => weather.hourly.isDay[i])
		}
	};
}

/**
 * Builds up to 14 days of calendar-aligned daily outfit notifications plus a Day-15
 * renewal reminder so Android users never silently lose notifications after a few days.
 */
export function buildDailyNotificationSchedule(
	weather: WeatherData,
	prefs: RecommendationPreferences,
	notificationTime: string,
	locationName: string | null,
	now: Date = new Date()
): ScheduledOutfitNotification[] {
	const [rawHours, rawMinutes] = notificationTime.split(':').map(Number);
	const hours = Number.isFinite(rawHours) ? Math.min(23, Math.max(0, rawHours)) : 7;
	const minutes = Number.isFinite(rawMinutes) ? Math.min(59, Math.max(0, rawMinutes)) : 0;

	const results: ScheduledOutfitNotification[] = [];
	const unitSym = prefs.unitSystem === 'metric' ? '°C' : '°F';
	const locSuffix = locationName ? ` · ${locationName}` : '';

	for (let offset = 0; offset < FORECAST_NOTIFICATION_HORIZON_DAYS; offset++) {
		const scheduledAt = new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate() + offset,
			hours,
			minutes,
			0,
			0
		);

		// Skip if today's notification time has already passed
		if (scheduledAt.getTime() <= now.getTime()) continue;

		const dateStr = formatLocalDateKey(scheduledAt);
		const daySlice = buildDayWeatherSlice(weather, dateStr, hours);
		if (!daySlice) continue;

		const rec = getRecommendation(daySlice, prefs);
		const dayLabel =
			offset === 0
				? "Today's Outfit"
				: offset === 1
					? "Tomorrow's Outfit"
					: `${scheduledAt.toLocaleDateString('en-US', { weekday: 'short' })} Outfit`;

		const tempRange = `${Math.round(daySlice.daily.tempMin)}–${Math.round(daySlice.daily.tempMax)}${unitSym}`;

		results.push({
			id: 100 + offset,
			dateStr,
			scheduledAt,
			title: `${dayLabel} (${tempRange})${locSuffix}`,
			body: rec.summary
		});
	}

	// Failsafe renewal nudge right after the forecast window in case an OEM killed background sync
	if (results.length > 0) {
		const lastDate = results[results.length - 1].scheduledAt;
		const reminderDate = new Date(
			lastDate.getFullYear(),
			lastDate.getMonth(),
			lastDate.getDate() + 1,
			hours,
			minutes,
			0,
			0
		);
		results.push({
			id: REFRESH_REMINDER_ID,
			dateStr: formatLocalDateKey(reminderDate),
			scheduledAt: reminderDate,
			title: `Refresh WearCast Forecast${locSuffix}`,
			body: 'Open WearCast to fetch fresh 14-day weather and keep daily outfit alerts accurate.',
			isRefreshReminder: true
		});
	}

	return results;
}
