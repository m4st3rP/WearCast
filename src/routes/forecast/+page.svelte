<script lang="ts">
	import { location } from '$lib/stores/location';
	import { weather, updateWeather, loadSeasonalOfflineEstimate } from '$lib/stores/weather';
	import { preferences, setActivityProfile } from '$lib/stores/preferences';
	import { getDateKeyForUtcOffset } from '$lib/utils/weather';
	import { buildDayWeatherSlice, diffCalendarDays, parseNotificationTime } from '$lib/utils/schedule';
	import { getRecommendation, type ActivityProfile } from '$lib/utils/recommendation';
	import {
		displayTempFromCelsius,
		formatTempFromCelsius,
		formatWindFromKmh,
		getWeatherCodeInfo
	} from '$lib/utils/utci';
	import Icons from '$lib/components/Icons.svelte';

	let expandedDate = $state<string | null>(null);

	const activityOptions: Array<{ id: ActivityProfile; label: string }> = [
		{ id: 'casual', label: 'Casual' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'active', label: 'Active' }
	];

	let unitSym = $derived($preferences.unitSystem === 'metric' ? '°C' : '°F');

	let forecastRows = $derived.by(() => {
		if (!$weather.data) return [];
		const targetHour = parseNotificationTime($preferences.notificationTime).hours;
		const cityToday = getDateKeyForUtcOffset($weather.data.utcOffsetSeconds);
		// Filter out days strictly before the city's live calendar date (e.g. from older cache)
		const upcomingDays = $weather.data.dailyDays
			.filter((d) => !cityToday || diffCalendarDays(cityToday, d.date) >= 0)
			.slice(0, 7);

		return upcomingDays.map((day) => {
			const slice = buildDayWeatherSlice($weather.data!, day.date, targetHour);
			const rec = slice ? getRecommendation(slice, $preferences, undefined, 'day') : null;
			const dateObj = new Date(`${day.date}T12:00:00`);
			const dayDiff = cityToday ? diffCalendarDays(cityToday, day.date) : 0;
			const dayLabel =
				dayDiff === 0
					? 'Today'
					: dayDiff === 1
						? 'Tomorrow'
						: dateObj.toLocaleDateString(undefined, { weekday: 'long' });
			const shortDate = dateObj.toLocaleDateString(undefined, {
				month: 'short',
				day: 'numeric'
			});
			const codeInfo = getWeatherCodeInfo(day.weatherCode, true);
			return {
				day,
				dayLabel,
				shortDate,
				codeInfo,
				rec
			};
		});
	});

	function toggleDay(date: string) {
		expandedDate = expandedDate === date ? null : date;
	}

	function setActivity(profile: ActivityProfile) {
		setActivityProfile(profile);
	}

	function displayNum(celsius: number): number {
		return displayTempFromCelsius(celsius, $preferences.unitSystem);
	}
</script>

<svelte:head>
	<title>7-Day Outfit Outlook — WearCast</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
				7-Day Outfit Outlook · {$location.name || 'Selected Location'}
			</p>
			<h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
				Week Ahead Wardrobe Plan
			</h1>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<div
				role="group"
				aria-label="Forecast activity profile"
				class="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#151B23]"
			>
				{#each activityOptions as opt (opt.id)}
					<button
						type="button"
						aria-pressed={$preferences.activityProfile === opt.id}
						onclick={() => setActivity(opt.id)}
						class="min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm {$preferences.activityProfile ===
						opt.id
							? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
							: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
					>
						{opt.label}
					</button>
				{/each}
			</div>

			<button
				type="button"
				onclick={() => updateWeather({ force: true })}
				aria-label="Refresh 7-day forecast"
				class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#151B23] dark:text-slate-300 dark:hover:bg-slate-800"
			>
				<Icons name="refresh" size={17} class={$weather.loading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	{#if $weather.loading && forecastRows.length === 0}
		<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]">
			<p class="text-sm text-slate-500 dark:text-slate-400">Loading 7-day outfit forecast...</p>
		</div>
	{:else if forecastRows.length === 0 && $weather.error}
		<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]">
			<p class="text-sm font-medium text-slate-700 dark:text-slate-200">
				No cached 7-day forecast for {$location.name || 'this city'}.
			</p>
			<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{$weather.error}</p>
			<div class="mt-4 flex justify-center gap-3">
				<button
					type="button"
					onclick={() => updateWeather({ force: true })}
					class="min-h-[40px] rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0043CE]"
				>
					Retry Live Weather
				</button>
				<button
					type="button"
					onclick={loadSeasonalOfflineEstimate}
					class="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
				>
					Preview Seasonal Estimate
				</button>
			</div>
		</div>
	{:else if forecastRows.length > 0}
		<div class="divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#151B23]">
			{#each forecastRows as row (row.day.date)}
				<div>
					<button
						type="button"
						onclick={() => toggleDay(row.day.date)}
						aria-expanded={expandedDate === row.day.date}
						class="grid w-full grid-cols-1 gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/80 sm:grid-cols-12 sm:items-center sm:px-6 dark:hover:bg-slate-800/40"
					>
						<!-- Day & Condition -->
						<div class="flex items-center gap-3.5 sm:col-span-3">
							<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-[#0D1117] dark:text-slate-100">
								<Icons name={row.codeInfo.icon} size={20} />
							</span>
							<div class="min-w-0">
								<div class="text-sm font-semibold text-slate-900 dark:text-slate-100">
									{row.dayLabel}
								</div>
								<div class="text-xs text-slate-500 dark:text-slate-400">
									{row.shortDate} · {row.codeInfo.label}
								</div>
							</div>
						</div>

						<!-- Outfit Recommendation (daytime representative UTCI) -->
						<div class="sm:col-span-5">
							{#if row.rec}
								<div class="text-sm font-semibold text-slate-900 dark:text-slate-100">
									{row.rec.tops}
								</div>
								<div class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
									{row.rec.bottoms}
									{#if row.rec.accessories.length > 0}
										<span aria-hidden="true"> · </span>
										<span>{row.rec.accessories.join(', ')}</span>
									{/if}
								</div>
							{/if}
						</div>

						<!-- Temps & Rain -->
						<div class="flex items-center justify-between gap-4 sm:col-span-4 sm:justify-end">
							<div class="text-left sm:text-right">
								<div class="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
									{displayNum(row.day.tempMin)}° / {displayNum(row.day.tempMax)}{unitSym}
								</div>
								<div class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
									UTCI {displayNum(row.day.utciMin)}–{displayNum(row.day.utciMax)}° · {row.day.precipProbMax}% rain
								</div>
							</div>
							<span
								class="flex h-8 w-8 shrink-0 items-center justify-center text-slate-400 transition-transform duration-200 {expandedDate === row.day.date ? 'rotate-180' : ''}"
							>
								<Icons name="chevron-down" size={18} />
							</span>
						</div>
					</button>

					{#if expandedDate === row.day.date && row.rec}
						<div class="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6 dark:border-slate-800/80 dark:bg-[#0D1117]/70">
							<div class="grid grid-cols-1 gap-4 md:grid-cols-3">
								{#each row.rec.phases as phase (`${phase.dateStr}-${phase.label}`)}
									<div class="rounded-xl border border-slate-200/70 bg-white p-3.5 dark:border-slate-800 dark:bg-[#151B23]">
										<div class="flex items-center justify-between text-xs">
											<span class="font-semibold text-slate-800 dark:text-slate-200">{phase.label}</span>
											<span class="font-mono text-slate-500 tabular-nums dark:text-slate-400">
												{phase.timeRange}
											</span>
										</div>
										<p class="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
											{phase.tops}
										</p>
										<p class="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
											Feels {formatTempFromCelsius(phase.perceivedUtci, $preferences.unitSystem)} · {phase.bottoms} · {phase.precipProb}% rain
										</p>
									</div>
								{/each}
							</div>
							<div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
								<span>Footwear: <strong>{row.rec.footwear}</strong></span>
								<span class="font-mono tabular-nums">
									Max Wind {formatWindFromKmh(row.day.windMax, $preferences.unitSystem)} · Peak UV {row.day.uvMax.toFixed(1)}
								</span>
							</div>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
