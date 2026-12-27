<script lang="ts">
	import { browser } from '$app/environment';
	import { location } from '$lib/stores/location';
	import { weather, updateWeather, loadSeasonalOfflineEstimate } from '$lib/stores/weather';
	import {
		preferences,
		resolveScheduleWindow,
		setActivityProfile
	} from '$lib/stores/preferences';
	import { getDateKeyForUtcOffset } from '$lib/utils/weather';
	import { buildDayWeatherSlice, diffCalendarDays, parseNotificationTime } from '$lib/utils/schedule';
	import { getRecommendation, type ActivityProfile } from '$lib/utils/recommendation';
	import {
		formatPackingListAsText,
		generatePackingList,
		PACKING_CATEGORY_LABELS,
		type PackingCategory
	} from '$lib/utils/packing';
	import {
		displayTempFromCelsius,
		formatTempFromCelsius,
		formatWindFromKmh,
		getWeatherCodeInfo
	} from '$lib/utils/utci';
	import Icons from '$lib/components/Icons.svelte';

	type OutlookTab = '7day' | '14day' | 'packing';

	let activeTab = $state<OutlookTab>('7day');
	let expandedDate = $state<string | null>(null);
	let tripStartDate = $state('');
	let tripEndDate = $state('');
	let checkedMap = $state<Record<string, boolean>>({});
	let copyNotice = $state<string | null>(null);

	const activityOptions: Array<{ id: ActivityProfile; label: string }> = [
		{ id: 'casual', label: 'Casual' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'active', label: 'Active' }
	];

	const tabOptions: Array<{ id: OutlookTab; label: string }> = [
		{ id: '7day', label: '7-Day' },
		{ id: '14day', label: '14-Day' },
		{ id: 'packing', label: 'Trip Packing' }
	];

	const packingCategories: PackingCategory[] = [
		'tops',
		'outerwear',
		'bottoms',
		'footwear',
		'accessories'
	];

	let unitSym = $derived($preferences.unitSystem === 'metric' ? '°C' : '°F');
	let activeScheduleWindow = $derived(resolveScheduleWindow($preferences));

	let upcomingDays = $derived.by(() => {
		if (!$weather.data) return [];
		const cityToday = getDateKeyForUtcOffset($weather.data.utcOffsetSeconds);
		return $weather.data.dailyDays
			.filter((d) => !cityToday || diffCalendarDays(cityToday, d.date) >= 0)
			.slice(0, 14);
	});

	// Initialize or clamp trip start/end dates whenever available forecast days change
	$effect(() => {
		if (upcomingDays.length === 0) return;
		const firstDate = upcomingDays[0].date;
		const lastDate = upcomingDays[upcomingDays.length - 1].date;
		if (!tripStartDate || diffCalendarDays(firstDate, tripStartDate) < 0 || diffCalendarDays(tripStartDate, lastDate) < 0) {
			tripStartDate = firstDate;
		}
		if (!tripEndDate || diffCalendarDays(tripStartDate, tripEndDate) < 0 || diffCalendarDays(tripEndDate, lastDate) < 0) {
			const defaultEndIdx = Math.min(upcomingDays.length - 1, 4);
			tripEndDate = upcomingDays[defaultEndIdx].date;
		}
	});

	let packingStorageKey = $derived(
		`wearcast-packing-${$location.lat?.toFixed(2) ?? '0'}-${$location.lon?.toFixed(2) ?? '0'}-${tripStartDate}-${tripEndDate}`
	);

	$effect(() => {
		if (!browser || !tripStartDate || !tripEndDate) return;
		try {
			const raw = window.localStorage.getItem(packingStorageKey);
			checkedMap = raw ? JSON.parse(raw) : {};
		} catch {
			checkedMap = {};
		}
	});

	function togglePackedItem(itemId: string) {
		const next = { ...checkedMap, [itemId]: !checkedMap[itemId] };
		checkedMap = next;
		if (browser) {
			try {
				window.localStorage.setItem(packingStorageKey, JSON.stringify(next));
			} catch {
				// Ignore storage errors
			}
		}
	}

	function applyTripLengthPreset(days: number) {
		if (upcomingDays.length === 0) return;
		const startIdx = Math.max(
			0,
			upcomingDays.findIndex((d) => d.date === tripStartDate)
		);
		const endIdx = Math.min(upcomingDays.length - 1, startIdx + days - 1);
		tripEndDate = upcomingDays[endIdx].date;
	}

	let visibleDays = $derived(activeTab === '14day' ? upcomingDays : upcomingDays.slice(0, 7));

	let forecastRows = $derived.by(() => {
		if (!$weather.data) return [];
		const targetHour = parseNotificationTime($preferences.notificationTime).hours;
		const cityToday = getDateKeyForUtcOffset($weather.data.utcOffsetSeconds);

		return visibleDays.map((day) => {
			const slice = buildDayWeatherSlice($weather.data!, day.date, targetHour, activeScheduleWindow);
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

	let packingPlan = $derived.by(() => {
		if (!$weather.data || !tripStartDate || !tripEndDate) return null;
		return generatePackingList(
			$weather.data,
			$preferences,
			tripStartDate,
			tripEndDate,
			activeScheduleWindow
		);
	});

	let packedCount = $derived.by(() => {
		if (!packingPlan) return 0;
		return packingPlan.items.filter((item) => checkedMap[item.id]).length;
	});

	async function handleCopyPackingList() {
		if (!packingPlan) return;
		const text = formatPackingListAsText(packingPlan, $location.name || 'Trip');
		try {
			await navigator.clipboard.writeText(text);
			copyNotice = 'Checklist copied to clipboard.';
		} catch {
			copyNotice = 'Clipboard unavailable — checklist ready above.';
		}
		setTimeout(() => {
			copyNotice = null;
		}, 3000);
	}

	function toggleDay(date: string) {
		expandedDate = expandedDate === date ? null : date;
	}

	function setActivity(profile: ActivityProfile) {
		setActivityProfile(profile);
	}

	function displayNum(celsius: number): number {
		return displayTempFromCelsius(celsius, $preferences.unitSystem);
	}

	function formatShortDate(dateStr: string): string {
		const dt = new Date(`${dateStr}T12:00:00`);
		return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
	}
</script>

<svelte:head>
	<title>Outlook & Packing — WearCast</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
				Forecast & Packing · {$location.name || 'Selected Location'}
				{#if activeScheduleWindow}
					<span aria-hidden="true"> · </span>
					<span>{activeScheduleWindow.label} ({activeScheduleWindow.shortRange})</span>
				{/if}
			</p>
			<h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
				{#if activeTab === 'packing'}
					Trip Packing List
				{:else if activeTab === '14day'}
					14-Day Extended Outlook
				{:else}
					Week Ahead Wardrobe Plan
				{/if}
			</h1>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<!-- View Switcher: 7-Day | 14-Day | Trip Packing -->
			<div
				role="tablist"
				aria-label="Outlook view mode"
				class="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#151B23]"
			>
				{#each tabOptions as tab (tab.id)}
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === tab.id}
						onclick={() => (activeTab = tab.id)}
						class="min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm {activeTab ===
						tab.id
							? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
							: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
					>
						{tab.label}
					</button>
				{/each}
			</div>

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
						class="min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm {$preferences.activityProfile ===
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
				aria-label="Refresh forecast"
				class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#151B23] dark:text-slate-300 dark:hover:bg-slate-800"
			>
				<Icons name="refresh" size={17} class={$weather.loading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	{#if $weather.loading && upcomingDays.length === 0}
		<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]">
			<p class="text-sm text-slate-500 dark:text-slate-400">Loading 14-day outfit forecast...</p>
		</div>
	{:else if upcomingDays.length === 0 && $weather.error}
		<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]">
			<p class="text-sm font-medium text-slate-700 dark:text-slate-200">
				No cached forecast for {$location.name || 'this city'}.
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
	{:else if activeTab === 'packing'}
		<!-- 14-Day Trip Packing List Mode -->
		<div class="space-y-6">
			<section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
				<div class="flex flex-wrap items-end justify-between gap-4">
					<div class="flex flex-wrap items-end gap-3">
						<div>
							<label for="trip-start" class="block text-xs font-medium text-slate-500 dark:text-slate-400">
								Arrival / Start
							</label>
							<select
								id="trip-start"
								bind:value={tripStartDate}
								onchange={() => {
									if (diffCalendarDays(tripStartDate, tripEndDate) < 0) {
										tripEndDate = tripStartDate;
									}
								}}
								class="mt-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
							>
								{#each upcomingDays as d (d.date)}
									<option value={d.date}>{formatShortDate(d.date)}</option>
								{/each}
							</select>
						</div>

						<div>
							<label for="trip-end" class="block text-xs font-medium text-slate-500 dark:text-slate-400">
								Return / End
							</label>
							<select
								id="trip-end"
								bind:value={tripEndDate}
								class="mt-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
							>
								{#each upcomingDays as d (d.date)}
									<option value={d.date} disabled={diffCalendarDays(tripStartDate, d.date) < 0}>
										{formatShortDate(d.date)}
									</option>
								{/each}
							</select>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<button
							type="button"
							onclick={() => applyTripLengthPreset(3)}
							class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
						>
							3 Days
						</button>
						<button
							type="button"
							onclick={() => applyTripLengthPreset(5)}
							class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
						>
							5 Days
						</button>
						<button
							type="button"
							onclick={() => applyTripLengthPreset(14)}
							class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
						>
							Full 14 Days
						</button>
						<button
							type="button"
							onclick={handleCopyPackingList}
							class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
						>
							<Icons name="copy" size={14} />
							<span>Copy List</span>
						</button>
					</div>
				</div>

				{#if copyNotice}
					<p class="mt-3 text-xs font-medium text-[#0F62FE] dark:text-[#60A5FA]" role="status">
						{copyNotice}
					</p>
				{/if}

				{#if packingPlan}
					<div class="mt-5 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-4 dark:border-slate-800">
						<div>
							<p class="text-xs text-slate-500 dark:text-slate-400">Trip Span</p>
							<p class="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{packingPlan.dayCount} {packingPlan.dayCount === 1 ? 'day' : 'days'}
							</p>
						</div>
						<div>
							<p class="text-xs text-slate-500 dark:text-slate-400">Temp Range</p>
							<p class="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{displayNum(packingPlan.tempMinC)}° – {displayNum(packingPlan.tempMaxC)}{unitSym}
							</p>
						</div>
						<div>
							<p class="text-xs text-slate-500 dark:text-slate-400">Weather Conditions</p>
							<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
								{#if packingPlan.snowyDays > 0}
									{packingPlan.snowyDays}d snow
									{#if packingPlan.rainyDays > 0} · {packingPlan.rainyDays}d rain{/if}
								{:else if packingPlan.rainyDays > 0}
									{packingPlan.rainyDays} rainy {packingPlan.rainyDays === 1 ? 'day' : 'days'}
								{:else}
									Mostly dry
								{/if}
							</p>
						</div>
						<div>
							<p class="text-xs text-slate-500 dark:text-slate-400">Packed Progress</p>
							<p class="mt-0.5 font-mono text-base font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]">
								{packedCount} / {packingPlan.items.length}
							</p>
						</div>
					</div>
				{/if}
			</section>

			{#if packingPlan}
				<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
					{#each packingCategories as cat (cat)}
						{@const items = packingPlan.items.filter((i) => i.category === cat)}
						{#if items.length > 0}
							<section class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#151B23]">
								<h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
									{PACKING_CATEGORY_LABELS[cat]}
								</h2>
								<ul class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
									{#each items as item (item.id)}
										{@const checked = Boolean(checkedMap[item.id])}
										<li>
											<label class="flex min-h-[48px] cursor-pointer items-start gap-3 py-2.5">
												<input
													type="checkbox"
													checked={checked}
													onchange={() => togglePackedItem(item.id)}
													class="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F62FE] accent-[#0F62FE] dark:border-slate-600 dark:accent-[#60A5FA]"
												/>
												<div class="min-w-0 flex-1">
													<div class="flex items-baseline justify-between gap-2">
														<span
															class="text-sm font-medium transition-colors {checked
																? 'text-slate-400 line-through dark:text-slate-500'
																: 'text-slate-900 dark:text-slate-100'}"
														>
															{item.label}
														</span>
														<span class="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
															×{item.quantity}
														</span>
													</div>
													<p class="text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>
												</div>
											</label>
										</li>
									{/each}
								</ul>
							</section>
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	{:else if forecastRows.length > 0}
		<!-- 7-Day or 14-Day Daily Outfit List -->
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

						<!-- Outfit Recommendation -->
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
									UTCI {displayNum(row.day.utciMin)}° / {displayNum(row.day.utciMax)}° · {row.day.precipProbMax}% precip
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
											Feels {formatTempFromCelsius(phase.perceivedUtci, $preferences.unitSystem)} · {phase.bottoms} · {phase.precipProb}%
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
