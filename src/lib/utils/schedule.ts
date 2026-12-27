import { getDateKeyForUtcOffset, type WeatherData } from './weather';
import { getRecommendation, type RecommendationPreferences } from './recommendation';
import { displayTempFromCelsius } from './utci';
import { isSameCity } from './city-match';
import type { Preferences } from './preferences-model';

export interface ScheduledOutfitNotification {
	id: number;
	dateStr: string; // YYYY-MM-DD in city forecast calendar
	scheduledAt: Date;
	title: string;
	body: string;
	isRefreshReminder?: boolean;
}

export const FORECAST_NOTIFICATION_HORIZON_DAYS = 14;
export const REFRESH_REMINDER_ID = 9001;

export function parseNotificationTime(notificationTime: string): { hours: number; minutes: number } {
	const [rawHours, rawMinutes] = (notificationTime || '07:00').split(':').map(Number);
	const hours = Number.isFinite(rawHours) ? Math.min(23, Math.max(0, Math.floor(rawHours))) : 7;
	const minutes = Number.isFinite(rawMinutes)
		? Math.min(59, Math.max(0, Math.floor(rawMinutes)))
		: 0;
	return { hours, minutes };
}

function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number } | null {
	const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return null;
	return {
		year: Number(match[1]),
		month: Number(match[2]),
		day: Number(match[3])
	};
}

function formatDateKey(year: number, month: number, day: number): string {
	const dt = new Date(year, month - 1, day);
	const yyyy = dt.getFullYear();
	const mm = String(dt.getMonth() + 1).padStart(2, '0');
	const dd = String(dt.getDate()).padStart(2, '0');
	return `${yyyy}-${mm}-${dd}`;
}

export function formatLocalDateKey(date: Date): string {
	return formatDateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/**
 * Computes day difference (dateB - dateA) in whole calendar days using UTC midnight
 * so DST transitions never cause off-by-one errors.
 */
export function diffCalendarDays(dateStrA: string, dateStrB: string): number {
	const a = parseIsoDateParts(dateStrA);
	const b = parseIsoDateParts(dateStrB);
	if (!a || !b) return 0;
	const msA = Date.UTC(a.year, a.month - 1, a.day);
	const msB = Date.UTC(b.year, b.month - 1, b.day);
	return Math.round((msB - msA) / 86_400_000);
}

/**
 * Slices a specific YYYY-MM-DD calendar day out of a multi-day WeatherData payload
 * so each day's recommendation reflects that calendar date's waking-hour forecast.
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
	const startHour = Math.min(20, Math.max(6, targetHour));
	const wakeIndices = indices.filter((idx) => {
		const m = weather.hourly.time[idx].match(/T(\d{2})/);
		const hour = m ? Number(m[1]) : 12;
		return hour >= startHour && hour <= 22;
	});
	const activeIndices = wakeIndices.length > 0 ? wakeIndices : indices;
	const morningIdx = activeIndices[0];

	const matchingDaily = weather.dailyDays.find((d) => d.date === dateStr);
	const precipMax =
		matchingDaily?.precipProbMax ??
		Math.max(...activeIndices.map((i) => weather.hourly.precipProb[i] ?? 0));

	return {
		...weather,
		currentDate: dateStr,
		current: {
			...weather.current,
			time: weather.hourly.time[morningIdx],
			temp: weather.hourly.temp[morningIdx],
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
					uvMax: matchingDaily.uvMax
				}
			: {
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
			uvIndex: activeIndices.map((i) => weather.hourly.uvIndex[i]),
			weatherCode: activeIndices.map((i) => weather.hourly.weatherCode[i]),
			isDay: activeIndices.map((i) => weather.hourly.isDay[i])
		}
	};
}

/**
 * Returns the last device-local calendar date (YYYY-MM-DD) covered by Capacitor local
 * notifications (including the Day-15 refresh reminder) so Android WorkManager compares
 * dates in the exact same device timezone and takes over cleanly on Day 16+.
 */
export function getCoveredUntilDate(scheduleItems: ScheduledOutfitNotification[]): string {
	if (scheduleItems.length === 0) return '';
	return formatLocalDateKey(scheduleItems[scheduleItems.length - 1].scheduledAt);
}

/**
 * Builds up to 14 days of forecast-aligned daily outfit notifications plus a Day-15
 * renewal reminder, aligning against the city's LIVE calendar date (via `utcOffsetSeconds`)
 * so cached forecasts never shift yesterday's weather onto today.
 */
export function buildDailyNotificationSchedule(
	weather: WeatherData,
	prefs: RecommendationPreferences,
	notificationTime: string,
	locationName: string | null,
	now: Date = new Date()
): ScheduledOutfitNotification[] {
	const { hours, minutes } = parseNotificationTime(notificationTime);

	const results: ScheduledOutfitNotification[] = [];
	const unitSym = prefs.unitSystem === 'metric' ? '°C' : '°F';
	const locSuffix = locationName ? ` · ${locationName}` : '';

	const liveCityToday = getDateKeyForUtcOffset(weather.utcOffsetSeconds, now);
	const forecastDays = weather.dailyDays
		.filter((day) => diffCalendarDays(liveCityToday, day.date) >= 0)
		.slice(0, FORECAST_NOTIFICATION_HORIZON_DAYS);

	for (let i = 0; i < forecastDays.length; i++) {
		const day = forecastDays[i];
		const parts = parseIsoDateParts(day.date);
		if (!parts) continue;

		// Schedule at the user's chosen local clock time on the corresponding upcoming day
		const relativeOffset = diffCalendarDays(liveCityToday, day.date);
		if (relativeOffset < 0) continue;

		const scheduledAt = new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate() + relativeOffset,
			hours,
			minutes,
			0,
			0
		);

		// Skip if today's notification time has already passed
		if (scheduledAt.getTime() <= now.getTime()) continue;

		const daySlice = buildDayWeatherSlice(weather, day.date, hours);
		if (!daySlice) continue;

		const rec = getRecommendation(daySlice, prefs, undefined, 'day');
		const dayLabel =
			relativeOffset === 0
				? "Today's Outfit"
				: relativeOffset === 1
					? "Tomorrow's Outfit"
					: `${scheduledAt.toLocaleDateString(undefined, { weekday: 'short' })} Outfit`;

		const minDisp = displayTempFromCelsius(daySlice.daily.tempMin, prefs.unitSystem);
		const maxDisp = displayTempFromCelsius(daySlice.daily.tempMax, prefs.unitSystem);
		const tempRange = `${minDisp}–${maxDisp}${unitSym}`;

		results.push({
			id: 100 + i,
			dateStr: day.date,
			scheduledAt,
			title: `${dayLabel} (${tempRange})${locSuffix}`,
			body: rec.summary
		});
	}

	// Failsafe renewal nudge on Day 15 right after the forecast window
	if (results.length > 0) {
		const lastItem = results[results.length - 1];
		const lastDate = lastItem.scheduledAt;
		const reminderDate = new Date(
			lastDate.getFullYear(),
			lastDate.getMonth(),
			lastDate.getDate() + 1,
			hours,
			minutes,
			0,
			0
		);
		const lastParts = parseIsoDateParts(lastItem.dateStr);
		const reminderDateStr = lastParts
			? formatDateKey(lastParts.year, lastParts.month, lastParts.day + 1)
			: formatLocalDateKey(reminderDate);

		results.push({
			id: REFRESH_REMINDER_ID,
			dateStr: reminderDateStr,
			scheduledAt: reminderDate,
			title: `Refresh WearCast Forecast${locSuffix}`,
			body: 'Open WearCast to fetch fresh 14-day weather and keep daily outfit alerts accurate.',
			isRefreshReminder: true
		});
	}

	return results;
}

/**
 * Pure guard verifying whether a weather payload is eligible to drive scheduled alarms
 * for the target city (must match coordinates and never be a fabricated seasonal estimate).
 */
export function isSchedulableForecastForLocation(
	forecast: WeatherData | null,
	loc: { lat: number | null; lon: number | null }
): forecast is WeatherData {
	if (!forecast || forecast.isOfflineFallback) return false;
	return isSameCity(forecast, loc);
}

export function buildScheduleSignature(
	prefs: Preferences,
	lat: number | null,
	lon: number | null,
	name: string | null,
	fetchedAt: string | null,
	exactAlarmState: 'granted' | 'denied' | 'unknown' = 'unknown'
): string {
	return JSON.stringify([
		prefs.notificationsEnabled,
		prefs.notificationTime,
		prefs.unitSystem,
		prefs.sensitivity,
		prefs.activityProfile,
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
