<script lang="ts">
	import {
		location,
		requestLocation,
		setLocationManual,
		isSameCity,
		mergeCityLists,
		QUICK_CITIES,
		type SavedCity
	} from '$lib/stores/location';
	import {
		weather,
		cachedCityEntries,
		getCachedCityPreview,
		updateWeather,
		loadSeasonalOfflineEstimate
	} from '$lib/stores/weather';
	import {
		preferences,
		calibrationLog,
		recordComfortFeedback,
		undoComfortFeedback,
		setActivityProfile,
		setSchedulePreset,
		setCustomScheduleWindow,
		resolveScheduleWindow,
		type SchedulePreset
	} from '$lib/stores/preferences';
	import {
		deriveCalibrationInsight,
		type CalibrationEntry,
		type CalibrationVerdict
	} from '$lib/utils/calibration';
	import { getDateKeyForUtcOffset, resolveLiveHourIndex } from '$lib/utils/weather';
	import { buildDayWeatherSlice, parseNotificationTime } from '$lib/utils/schedule';
	import {
		getPointRecommendation,
		getRecommendation,
		type ActivityProfile
	} from '$lib/utils/recommendation';
	import {
		calculateUtciBreakdown,
		displayTempFromCelsius,
		formatTempDeltaFromCelsius,
		formatTempFromCelsius,
		formatUtciBreakdown,
		formatWindFromKmh,
		getWeatherCodeInfo
	} from '$lib/utils/utci';
	import Icons, { type UiIconKind } from '$lib/components/Icons.svelte';
	import HourlyCurve from '$lib/components/HourlyCurve.svelte';

	let selectedHourOffset = $state<number | null>(null);
	let feedbackNote = $state<string | null>(null);
	let lastFeedbackEntry = $state<CalibrationEntry | null>(null);
	let nowMs = $state(Date.now());

	// Keep live hour index & stale cache age ticking while the tab stays open
	$effect(() => {
		const id = setInterval(() => {
			nowMs = Date.now();
		}, 60_000);
		return () => clearInterval(id);
	});

	// Always reset hour inspection whenever the active city changes
	let activeCoordsKey = $derived(
		$location.lat !== null && $location.lon !== null
			? `${$location.lat.toFixed(3)},${$location.lon.toFixed(3)}`
			: ''
	);
	let lastCoordsKey = '';
	$effect(() => {
		if (activeCoordsKey && activeCoordsKey !== lastCoordsKey) {
			if (lastCoordsKey !== '') {
				selectedHourOffset = null;
			}
			lastCoordsKey = activeCoordsKey;
		}
	});

	const activityOptions: Array<{ id: ActivityProfile; label: string }> = [
		{ id: 'casual', label: 'Casual' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'active', label: 'Active' }
	];

	const scheduleOptions: Array<{ id: SchedulePreset; label: string }> = [
		{ id: 'now', label: 'Now' },
		{ id: 'commute', label: 'Commute' },
		{ id: 'workday', label: 'Workday' },
		{ id: 'evening', label: 'Evening' },
		{ id: 'custom', label: 'Custom' }
	];

	const hourChoices = Array.from({ length: 24 }, (_, i) => i);

	let activeScheduleWindow = $derived(resolveScheduleWindow($preferences));

	let currentHourIdx = $derived.by(() => {
		if (!$weather.data) return 0;
		return resolveLiveHourIndex($weather.data, new Date(nowMs));
	});

	let useLiveHourlyNow = $derived.by(() => {
		if (!$weather.data) return false;
		const fetchedMs = Date.parse($weather.data.fetchedAt);
		return (
			Boolean($weather.data.isStaleCache) ||
			(!Number.isNaN(fetchedMs) && nowMs - fetchedMs >= 45 * 60 * 1000)
		);
	});

	let upcomingHours = $derived.by(() => {
		if (!$weather.data) return [];
		const h = $weather.data.hourly;
		const start = Math.max(0, currentHourIdx);
		const end = Math.min(h.time.length, start + 16);
		const items = [];
		for (let idx = start; idx < end; idx++) {
			const offset = idx - start;
			const timeStr = h.time[idx];
			const label = offset === 0 ? 'Now' : timeStr.slice(11, 16);
			const pointRec = getPointRecommendation(
				{
					utci: h.utci[idx],
					precipProb: h.precipProb[idx],
					windSpeed: h.windSpeed[idx],
					uvIndex: h.isDay[idx] ? h.uvIndex[idx] : 0,
					weatherCode: h.weatherCode[idx],
					precipMm: h.precipitation?.[idx] ?? 0
				},
				$preferences
			);
			const codeInfo = getWeatherCodeInfo(h.weatherCode[idx], h.isDay[idx]);
			items.push({
				offset,
				idx,
				label,
				timeStr,
				temp: h.temp[idx],
				utci: h.utci[idx],
				humidity: h.humidity[idx],
				precipProb: h.precipProb[idx],
				precipMm: h.precipitation?.[idx] ?? 0,
				solar: h.shortwaveRadiation?.[idx] ?? 0,
				windSpeed: h.windSpeed[idx],
				uvIndex: h.uvIndex[idx],
				isDay: h.isDay[idx],
				weatherCode: h.weatherCode[idx],
				icon: codeInfo.icon,
				conditionLabel: codeInfo.label,
				rec: pointRec
			});
		}
		return items;
	});

	let dayRecommendation = $derived.by(() => {
		if (!$weather.data) return null;
		const liveDate = getDateKeyForUtcOffset($weather.data.utcOffsetSeconds, new Date(nowMs));

		// When a specific out-of-house schedule window is chosen (Commute, Workday, Evening, Custom),
		// slice today's forecast to those exact hours and run representative daytime evaluation.
		if (activeScheduleWindow) {
			const targetDate =
				$weather.data.dailyDays.find((d) => d.date === liveDate)?.date ??
				$weather.data.currentDate;
			const targetHour = parseNotificationTime($preferences.notificationTime).hours;
			const slice = buildDayWeatherSlice($weather.data, targetDate, targetHour, activeScheduleWindow);
			if (slice) {
				return getRecommendation(slice, $preferences, undefined, 'day');
			}
		}

		const h = $weather.data.hourly;
		const start = Math.max(0, currentHourIdx);
		const end = Math.min(h.time.length, start + 16);
		const liveHour = upcomingHours[0];

		const windowWeather = {
			...$weather.data,
			currentDate: liveDate,
			current:
				useLiveHourlyNow && liveHour
					? {
							...$weather.data.current,
							time: liveHour.timeStr,
							temp: liveHour.temp,
							utci: liveHour.utci,
							humidity: liveHour.humidity,
							windSpeed: liveHour.windSpeed,
							uvIndex: liveHour.uvIndex,
							weatherCode: liveHour.weatherCode,
							isDay: liveHour.isDay,
							precipitation: liveHour.precipMm,
							shortwaveRadiation: liveHour.solar
						}
					: $weather.data.current,
			hourly: {
				time: h.time.slice(start, end),
				temp: h.temp.slice(start, end),
				utci: h.utci.slice(start, end),
				humidity: h.humidity.slice(start, end),
				windSpeed: h.windSpeed.slice(start, end),
				precipProb: h.precipProb.slice(start, end),
				precipitation: h.precipitation?.slice(start, end),
				shortwaveRadiation: h.shortwaveRadiation?.slice(start, end),
				uvIndex: h.uvIndex.slice(start, end),
				weatherCode: h.weatherCode.slice(start, end),
				isDay: h.isDay.slice(start, end)
			}
		};

		return getRecommendation(windowWeather, $preferences, undefined, 'current');
	});

	let inspectedHour = $derived.by(() => {
		if (selectedHourOffset === null) return null;
		return upcomingHours.find((item) => item.offset === selectedHourOffset) ?? null;
	});

	let activeOutfit = $derived.by(() => {
		if (inspectedHour) return inspectedHour.rec;
		return dayRecommendation;
	});

	let accessoriesIcon = $derived.by((): UiIconKind => {
		if (!activeOutfit) return 'umbrella';
		if (activeOutfit.isSnowing || activeOutfit.isFreezingPrecip) return 'snow';
		if (activeOutfit.isRaining && !activeOutfit.isUmbrellaUnsafeWind) return 'umbrella';
		if (activeOutfit.isHighUv) return 'sun-uv';
		return 'check';
	});

	let currentCondition = $derived.by(() => {
		if (!$weather.data) return null;
		if (useLiveHourlyNow && upcomingHours[0]) {
			return getWeatherCodeInfo(upcomingHours[0].weatherCode, upcomingHours[0].isDay);
		}
		return getWeatherCodeInfo($weather.data.current.weatherCode, $weather.data.current.isDay);
	});

	let displayedConditions = $derived.by(() => {
		if (!$weather.data) return null;
		if (inspectedHour) {
			return {
				label: `${inspectedHour.label} · ${inspectedHour.conditionLabel}`,
				shortLabel: inspectedHour.conditionLabel,
				icon: inspectedHour.icon,
				tempC: inspectedHour.temp,
				utciC: inspectedHour.utci,
				windKmh: inspectedHour.windSpeed,
				precipProb: inspectedHour.precipProb,
				humidity: inspectedHour.humidity,
				uvIndex: inspectedHour.uvIndex,
				solar: inspectedHour.solar
			};
		}
		const liveHour = useLiveHourlyNow ? upcomingHours[0] : null;
		return {
			label: `${currentCondition?.label || 'Current Conditions'} · ${$location.name}`,
			shortLabel: currentCondition?.label || 'Current',
			icon: currentCondition?.icon ?? ('partly-cloudy' as const),
			tempC: liveHour ? liveHour.temp : $weather.data.current.temp,
			utciC: liveHour ? liveHour.utci : $weather.data.current.utci,
			windKmh: liveHour ? liveHour.windSpeed : $weather.data.current.windSpeed,
			precipProb: upcomingHours[0]?.precipProb ?? $weather.data.daily.precipProbMax,
			humidity: liveHour ? liveHour.humidity : $weather.data.current.humidity,
			uvIndex: liveHour ? liveHour.uvIndex : $weather.data.current.uvIndex,
			solar: liveHour
				? liveHour.solar
				: ($weather.data.current.shortwaveRadiation ?? upcomingHours[0]?.solar ?? 0)
		};
	});

	let utciBreakdownText = $derived.by(() => {
		if (!displayedConditions) return '';
		const breakdown = calculateUtciBreakdown(
			displayedConditions.tempC,
			displayedConditions.humidity,
			displayedConditions.windKmh,
			displayedConditions.solar
		);
		return formatUtciBreakdown(breakdown, $preferences.unitSystem);
	});

	let sunriseList = $derived(
		($weather.data?.dailyDays ?? []).slice(0, 2).map((d) => d.sunrise).filter((s): s is string => Boolean(s))
	);
	let sunsetList = $derived(
		($weather.data?.dailyDays ?? []).slice(0, 2).map((d) => d.sunset).filter((s): s is string => Boolean(s))
	);

	let quickSwitchCities = $derived(mergeCityLists($location.savedCities, QUICK_CITIES, 5));

	let formattedSensitivity = $derived(
		formatTempDeltaFromCelsius($preferences.sensitivity, $preferences.unitSystem, {
			signed: true,
			allowHalf: true
		})
	);

	let calibrationInsight = $derived(deriveCalibrationInsight($calibrationLog));

	let cacheAgeLabel = $derived.by(() => {
		if (!$weather.data?.fetchedAt) return '';
		const diffMins = Math.max(1, Math.round((nowMs - Date.parse($weather.data.fetchedAt)) / 60000));
		if (diffMins < 60) return `${diffMins}m ago`;
		const hours = Math.round(diffMins / 60);
		return `${hours}h ago`;
	});

	function setActivity(profile: ActivityProfile) {
		setActivityProfile(profile);
	}

	function handleFeedback(verdict: CalibrationVerdict, deltaC: number, label: string) {
		const cond = displayedConditions;
		const res = recordComfortFeedback({
			verdict,
			deltaC,
			utciC: cond?.utciC ?? 15,
			windKmh: cond?.windKmh ?? 10
		});
		lastFeedbackEntry = res.entry;

		const updatedText = formatTempDeltaFromCelsius(
			$preferences.sensitivity,
			$preferences.unitSystem,
			{ signed: true, allowHalf: true }
		);
		if (deltaC === 0) {
			feedbackNote = `Saved — comfort calibration stays at ${updatedText}.`;
		} else if (!res.changed) {
			feedbackNote = `Already at maximum offset (${updatedText}) — adjust individual thresholds in Settings.`;
		} else {
			feedbackNote = `Noted (${label}) — sensitivity calibrated to ${updatedText}.`;
		}
	}

	function handleUndoFeedback() {
		if (!lastFeedbackEntry) return;
		undoComfortFeedback(lastFeedbackEntry);
		lastFeedbackEntry = null;
		const restoredText = formatTempDeltaFromCelsius(
			$preferences.sensitivity,
			$preferences.unitSystem,
			{ signed: true, allowHalf: true }
		);
		feedbackNote = `Undone — sensitivity restored to ${restoredText}.`;
	}

	function formatTemp(celsius: number): string {
		return formatTempFromCelsius(celsius, $preferences.unitSystem);
	}

	function displayNum(celsius: number): number {
		return displayTempFromCelsius(celsius, $preferences.unitSystem);
	}

	function isHourSelected(offset: number): boolean {
		return selectedHourOffset === offset || (selectedHourOffset === null && offset === 0);
	}

	function getCityPreview(city: SavedCity) {
		return getCachedCityPreview($cachedCityEntries, city.lat, city.lon, new Date(nowMs));
	}

	function padHour(h: number): string {
		return `${String(h).padStart(2, '0')}:00`;
	}
</script>

<svelte:head>
	<title>WearCast — Today's Outfit</title>
</svelte:head>

<div class="space-y-6">
	{#if $weather.data?.isStaleCache}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
		>
			<p>
				Offline — showing cached forecast from {cacheAgeLabel}{$weather.error ? ` (${$weather.error})` : ''}.
			</p>
			<button
				type="button"
				onclick={() => updateWeather({ force: true })}
				class="min-h-[40px] shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900"
			>
				Retry Live Weather
			</button>
		</div>
	{:else if $weather.data?.isOfflineFallback}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
		>
			<p>
				Showing seasonal offline estimate (not live weather). Outfit tiers still reflect your personal thresholds.
			</p>
			<button
				type="button"
				onclick={() => updateWeather({ force: true })}
				class="min-h-[40px] shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900"
			>
				Retry Live Weather
			</button>
		</div>
	{/if}

	{#if $weather.loading && !$weather.data}
		<div
			class="rounded-2xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]"
		>
			<p class="text-sm font-medium text-slate-600 dark:text-slate-300">
				Loading forecast and thermal model for {$location.name || 'your location'}...
			</p>
		</div>
	{:else if !$weather.data && $weather.error}
		<section
			aria-label="Offline Weather State"
			class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-[#151B23]"
		>
			<h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
				No Cached Forecast for {$location.name || 'This City'}
			</h1>
			<p class="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
				{$weather.error}
			</p>
			<div class="mt-5 flex flex-wrap items-center justify-center gap-3">
				<button
					type="button"
					onclick={() => updateWeather({ force: true })}
					class="min-h-[44px] rounded-xl bg-[#0F62FE] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0043CE]"
				>
					Retry Live Weather
				</button>
				<button
					type="button"
					onclick={loadSeasonalOfflineEstimate}
					class="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
				>
					Preview Seasonal Estimate
				</button>
			</div>
		</section>
	{:else if $weather.data && activeOutfit && dayRecommendation && displayedConditions}
		<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
			<!-- LEFT PRIMARY COLUMN: Outfit Verdict + Interactive 16-Hour Curve & Timeline -->
			<div class="space-y-6 lg:col-span-7">
				<!-- Primary Focal Anchor: Outfit Verdict Card -->
				<section
					aria-label="Outfit Recommendation"
					class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div class="space-y-1">
							<div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
								<span>
									{inspectedHour
										? `Inspecting ${inspectedHour.label}`
										: activeScheduleWindow
											? `${activeScheduleWindow.label} (${activeScheduleWindow.shortRange})`
											: "Today's Outfit"}
								</span>
								<span aria-hidden="true">·</span>
								<span>{$location.name || 'Selected Location'}</span>
								<span aria-hidden="true">·</span>
								<span class="font-semibold text-slate-700 dark:text-slate-200">
									{activeOutfit.thermalBand.label}
								</span>
							</div>
							<h1 class="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
								{activeOutfit.tops}
							</h1>
						</div>

						{#if inspectedHour}
							<button
								type="button"
								onclick={() => (selectedHourOffset = null)}
								class="min-h-[40px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
							>
								Back to Now
							</button>
						{/if}
					</div>

					<!-- Compact Mobile Weather Readout Strip -->
					<div class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 lg:hidden dark:bg-[#0D1117]">
						<div class="flex items-center gap-2.5">
							<span class="text-slate-700 dark:text-slate-200">
								<Icons name={displayedConditions.icon} size={18} />
							</span>
							<span class="font-display text-xl font-bold text-slate-950 tabular-nums dark:text-white">
								{displayNum(displayedConditions.tempC)}°
							</span>
							<span class="text-xs text-slate-500 dark:text-slate-400">
								{displayedConditions.shortLabel}
							</span>
						</div>
						<div class="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
							H {displayNum($weather.data.daily.tempMax)}° · L {displayNum($weather.data.daily.tempMin)}° · {displayedConditions.precipProb}%
						</div>
					</div>

					<!-- Activity Profile & Out-of-House Schedule Window Controls -->
					<div class="mt-5 space-y-3">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div
								role="group"
								aria-label="Activity profile"
								class="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#0D1117]"
							>
								{#each activityOptions as option (option.id)}
									<button
										type="button"
										aria-pressed={$preferences.activityProfile === option.id}
										onclick={() => setActivity(option.id)}
										class="min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm {$preferences.activityProfile ===
										option.id
											? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
											: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
									>
										{option.label}
									</button>
								{/each}
							</div>

							<p class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
								Felt UTCI {formatTemp(
									inspectedHour ? displayedConditions.utciC : dayRecommendation.representativeUtciC
								)} · {activeOutfit.thermalBand.shortLabel}{#if utciBreakdownText}<span class="lg:hidden"> · {utciBreakdownText}</span>{/if}
							</p>
						</div>

						<!-- Out-of-house schedule window selector -->
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex min-w-0 max-w-full items-center gap-1.5">
								<span class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
									<Icons name="clock" size={13} />
									<span class="hidden sm:inline">Window:</span>
								</span>
								<div
									role="group"
									aria-label="Out-of-house schedule window"
									class="no-scrollbar inline-flex max-w-full flex-nowrap overflow-x-auto rounded-xl bg-slate-100 p-0.5 dark:bg-[#0D1117]"
								>
									{#each scheduleOptions as opt (opt.id)}
										<button
											type="button"
											aria-pressed={$preferences.schedulePreset === opt.id}
											onclick={() => {
												selectedHourOffset = null;
												setSchedulePreset(opt.id);
											}}
											class="min-h-[34px] shrink-0 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors sm:px-2.5 {$preferences.schedulePreset ===
											opt.id
												? 'bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]'
												: 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}"
										>
											{opt.label}
										</button>
									{/each}
								</div>
							</div>

							{#if $preferences.schedulePreset === 'custom'}
								<div class="flex items-center gap-1.5 text-xs">
									<label for="window-start" class="sr-only">Start hour</label>
									<select
										id="window-start"
										value={$preferences.customWindowStart}
										onchange={(e) => {
											const start = Number(e.currentTarget.value);
											const end = Math.max(start + 1, $preferences.customWindowEnd);
											setCustomScheduleWindow(start, end);
										}}
										class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
									>
										{#each hourChoices.slice(0, 23) as h (h)}
											<option value={h}>{padHour(h)}</option>
										{/each}
									</select>
									<span class="text-slate-400">to</span>
									<label for="window-end" class="sr-only">End hour</label>
									<select
										id="window-end"
										value={$preferences.customWindowEnd}
										onchange={(e) => {
											const end = Number(e.currentTarget.value);
											const start = Math.min($preferences.customWindowStart, end - 1);
											setCustomScheduleWindow(start, end);
										}}
										class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"
									>
										{#each hourChoices.slice(1) as h (h)}
											<option value={h} disabled={h <= $preferences.customWindowStart}>
												{padHour(h)}
											</option>
										{/each}
									</select>
								</div>
							{/if}
						</div>
					</div>

					<!-- 4-Part Structured Outfit Breakdown -->
					<div
						class="mt-6 grid grid-cols-1 divide-y divide-slate-200/80 border-y border-slate-200/80 sm:grid-cols-2 sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800"
					>
						<div class="flex items-start gap-3.5 py-4 sm:border-r sm:border-b sm:border-slate-200/80 sm:pr-5 dark:sm:border-slate-800">
							<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F62FE]/10 text-[#0F62FE] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]">
								<Icons name={activeOutfit.topIcon} size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Base & Outer Layer</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.baseLayer}
								</p>
								<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
									Outer: {activeOutfit.outerLayer}
								</p>
							</div>
						</div>

						<div class="flex items-start gap-3.5 py-4 sm:border-b sm:border-slate-200/80 sm:pl-5 dark:sm:border-slate-800">
							<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
								<Icons name={activeOutfit.bottomIcon} size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Bottoms</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.bottoms}
								</p>
								<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
									Shorts threshold: {formatTemp($preferences.shortsTemp)}
								</p>
							</div>
						</div>

						<div class="flex items-start gap-3.5 py-4 sm:border-r sm:border-slate-200/80 sm:pr-5 dark:sm:border-slate-800">
							<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
								<Icons name="footwear" size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Footwear</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.footwear}
								</p>
							</div>
						</div>

						<div class="flex items-start gap-3.5 py-4 sm:pl-5">
							<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
								<Icons name={accessoriesIcon} size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Accessories</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.accessoriesText}
								</p>
							</div>
						</div>
					</div>

					<!-- Chronological Layering Phases (when viewing live or schedule window) -->
					{#if !inspectedHour && dayRecommendation.phases.length > 0}
						<div class="mt-5 space-y-3">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								{#each dayRecommendation.phases as phase (`${phase.dateStr}-${phase.label}`)}
									<div class="rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-[#0D1117]">
										<div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
											<span class="font-semibold text-slate-800 dark:text-slate-200">{phase.label}</span>
											<span class="font-mono tabular-nums">{formatTemp(phase.perceivedUtci)}</span>
										</div>
										<p class="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
											{phase.tops}
										</p>
									</div>
								{/each}
							</div>

							{#if dayRecommendation.layeringAdvice}
								<p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
									{dayRecommendation.layeringAdvice}
								</p>
							{/if}
						</div>
					{/if}

					<!-- Advisories -->
					{#if !inspectedHour && dayRecommendation.advisories.length > 0}
						<ul class="mt-4 space-y-1.5 border-t border-slate-200/80 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
							{#each dayRecommendation.advisories as advisory (advisory)}
								<li class="flex items-start gap-2">
									<span class="mt-0.5 text-[#0F62FE] dark:text-[#60A5FA]">
										<Icons name="check" size={14} />
									</span>
									<span>{advisory}</span>
								</li>
							{/each}
						</ul>
					{/if}

					<!-- Quick Thermal Calibration Bar with Undo & Condition Insight -->
					<div class="mt-5 space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div>
								<p class="text-xs font-medium text-slate-700 dark:text-slate-200">
									How does this outfit feel?
								</p>
								<p class="text-xs text-slate-500 dark:text-slate-400" role="status">
									{#if feedbackNote}
										{feedbackNote}
									{:else}
										Quick-tune your thermal sensitivity ({formattedSensitivity})
									{/if}
								</p>
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<button
									type="button"
									onclick={() => handleFeedback('cold', 0.5, 'Too Cold')}
									class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
								>
									Too Cold
								</button>
								<button
									type="button"
									onclick={() => handleFeedback('right', 0, 'Just Right')}
									class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
								>
									Just Right
								</button>
								<button
									type="button"
									onclick={() => handleFeedback('warm', -0.5, 'Too Warm')}
									class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
								>
									Too Warm
								</button>
								{#if lastFeedbackEntry}
									<button
										type="button"
										onclick={handleUndoFeedback}
										class="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
									>
										<Icons name="undo" size={13} />
										<span>Undo</span>
									</button>
								{/if}
							</div>
						</div>

						{#if calibrationInsight}
							<p class="text-xs text-[#0F62FE] dark:text-[#60A5FA]">
								{calibrationInsight}
							</p>
						{/if}
					</div>
				</section>

				<!-- Interactive 16-Hour Curve & Outfit Timeline -->
				<section
					aria-label="Hourly Outfit Timeline"
					class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="mb-3 flex items-center justify-between gap-3">
						<div>
							<h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
								Next 16 Hours
							</h2>
							<p class="text-xs text-slate-500 dark:text-slate-400">
								Select any hour on the curve or strip to inspect its outfit and weather.
							</p>
						</div>
						<span class="font-mono text-xs text-slate-400 tabular-nums">UTCI</span>
					</div>

					<HourlyCurve
						hours={upcomingHours}
						selectedOffset={selectedHourOffset}
						unitSystem={$preferences.unitSystem}
						{sunriseList}
						{sunsetList}
						onSelect={(offset) => (selectedHourOffset = offset === 0 ? null : offset)}
					/>

					<div class="no-scrollbar flex gap-2.5 overflow-x-auto pb-2">
						{#each upcomingHours as hour (hour.timeStr)}
							<button
								type="button"
								onclick={() => (selectedHourOffset = hour.offset === 0 ? null : hour.offset)}
								aria-label="Inspect outfit for {hour.label}, feels like {formatTemp(hour.utci)}"
								aria-pressed={isHourSelected(hour.offset)}
								class="flex min-w-[82px] shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-center transition-colors {isHourSelected(hour.offset)
									? 'border-[#0F62FE] bg-[#0F62FE]/8 text-slate-950 dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-white'
									: 'border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:border-slate-700'}"
							>
								<span class="font-mono text-xs font-medium tabular-nums">
									{hour.label}
								</span>
								<span class="text-slate-700 dark:text-slate-200">
									<Icons name={hour.icon} size={20} />
								</span>
								<span class="font-mono text-sm font-semibold tabular-nums">
									{displayNum(hour.utci)}°
								</span>
								<span class="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
									{hour.precipProb}% rain
								</span>
								<span class="mt-0.5 text-slate-500 dark:text-slate-400" title={hour.rec.tops}>
									<Icons name={hour.rec.topIcon} size={15} />
								</span>
							</button>
						{/each}
					</div>
				</section>
			</div>

			<!-- RIGHT SECONDARY COLUMN: Weather Conditions + UTCI Breakdown + Quick Cities -->
			<div class="space-y-6 lg:col-span-5">
				<!-- Atmospheric Conditions & UTCI Readout -->
				<section
					aria-label="Current Weather Conditions"
					class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="flex items-start justify-between gap-4">
						<div>
							<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
								{displayedConditions.label}
							</p>
							<div class="mt-2 flex items-baseline gap-3">
								<span class="font-display text-5xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
									{displayNum(displayedConditions.tempC)}°
								</span>
								<div class="text-sm text-slate-600 dark:text-slate-300">
									<div class="font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]">
										UTCI {formatTemp(displayedConditions.utciC)}
									</div>
									<div class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
										H {displayNum($weather.data.daily.tempMax)}° · L {displayNum($weather.data.daily.tempMin)}°
									</div>
								</div>
							</div>
							{#if utciBreakdownText}
								<p
									class="mt-2 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"
									data-testid="utci-breakdown"
								>
									{utciBreakdownText}
								</p>
							{/if}
						</div>

						<div class="flex items-center gap-2">
							<span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 dark:bg-[#0D1117] dark:text-slate-100">
								<Icons name={displayedConditions.icon} size={26} />
							</span>
							<button
								type="button"
								onclick={() => updateWeather({ force: true })}
								aria-label="Refresh weather data"
								class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
							>
								<Icons name="refresh" size={17} class={$weather.loading ? 'animate-spin' : ''} />
							</button>
						</div>
					</div>

					<!-- 4-Metric Meteorological Grid -->
					<dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-200/80 pt-5 dark:border-slate-800">
						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="wind" size={14} />
								<span>Wind</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{formatWindFromKmh(displayedConditions.windKmh, $preferences.unitSystem)}
								{#if !inspectedHour && dayRecommendation.effectiveWindKmh >= 24 && dayRecommendation.effectiveWindKmh > displayedConditions.windKmh + 5}
									<span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
										Window peak {formatWindFromKmh(dayRecommendation.effectiveWindKmh, $preferences.unitSystem)}
									</span>
								{/if}
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="droplet" size={14} />
								<span>Rain / Precip</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{displayedConditions.precipProb}%
								{#if !inspectedHour && dayRecommendation.effectivePrecipProb >= $preferences.umbrellaProb && dayRecommendation.effectivePrecipProb > displayedConditions.precipProb}
									<span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
										Window peak {dayRecommendation.effectivePrecipProb}%
									</span>
								{/if}
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="humidity" size={14} />
								<span>Humidity</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{displayedConditions.humidity}%
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="sun-uv" size={14} />
								<span>UV Index</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{displayedConditions.uvIndex.toFixed(1)}
							</dd>
						</div>
					</dl>

					<!-- UTCI Thermal Comfort Band Scale -->
					<div class="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
						<div class="flex items-center justify-between gap-2 text-xs">
							<span class="font-semibold text-slate-800 dark:text-slate-200">
								Felt Temp Comfort Band
							</span>
							<span class="font-medium text-[#0F62FE] dark:text-[#60A5FA]">
								{activeOutfit.thermalBand.label}
							</span>
						</div>

						<div class="mt-3 space-y-2">
							<div class="relative">
								<div
									class="grid h-2 w-full grid-cols-6 gap-0.5 overflow-hidden rounded-full"
									aria-hidden="true"
								>
									<span class="bg-sky-700/80 dark:bg-sky-500/80"></span>
									<span class="bg-sky-500/80 dark:bg-sky-400/75"></span>
									<span class="bg-teal-400/80 dark:bg-teal-400/70"></span>
									<span class="bg-emerald-400/80 dark:bg-emerald-400/75"></span>
									<span class="bg-amber-400/85 dark:bg-amber-400/80"></span>
									<span class="bg-orange-500/85 dark:bg-orange-400/85"></span>
								</div>
								<div
									class="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow-sm transition-all duration-300 dark:border-[#151B23] dark:bg-white"
									style="left: {activeOutfit.comfortPositionPct}%"
									aria-hidden="true"
								></div>
							</div>

							<div class="flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
								<span>Freezing</span>
								<span>Mild</span>
								<span>Hot</span>
							</div>

							<p class="pt-1 text-xs text-slate-600 dark:text-slate-300">
								{activeOutfit.thermalBand.description}
							</p>
							<p class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
								{activeOutfit.nextTierHint}
							</p>
						</div>
					</div>
				</section>

				<!-- Saved & Quick-Switch Locations with Cached Temp Previews -->
				<section
					aria-label="Quick City Switcher"
					class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="flex items-center justify-between gap-3">
						<h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
							Locations
						</h2>
						<button
							type="button"
							onclick={() => requestLocation()}
							class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
						>
							<Icons name="compass" size={14} />
							<span>Use GPS</span>
						</button>
					</div>

					{#if $location.error}
						<p class="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">{$location.error}</p>
					{/if}

					<div class="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
						{#each quickSwitchCities as city (`${city.name}-${city.lat}-${city.lon}`)}
							{@const preview = getCityPreview(city)}
							{@const active = isSameCity($location, city)}
							<button
								type="button"
								onclick={() => {
									selectedHourOffset = null;
									setLocationManual(city.name, city.lat, city.lon, city.country);
								}}
								class="flex min-h-[48px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-[#0F62FE] dark:hover:text-[#60A5FA]"
							>
								<div class="min-w-0">
									<div
										class="truncate text-sm font-medium {active
											? 'text-[#0F62FE] dark:text-[#60A5FA]'
											: 'text-slate-900 dark:text-slate-100'}"
									>
										{city.name}
									</div>
									<div class="truncate text-xs text-slate-500 dark:text-slate-400">
										{city.country}
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-2.5">
									{#if preview}
										<span class="inline-flex items-center gap-1 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
											<Icons name={preview.icon} size={14} />
											<span>{displayNum(preview.tempC)}°</span>
										</span>
									{/if}
									<span class="text-xs font-medium {active ? 'text-[#0F62FE] dark:text-[#60A5FA]' : 'text-slate-400'}">
										{active ? 'Active' : 'Switch'}
									</span>
								</div>
							</button>
						{/each}
					</div>
				</section>
			</div>
		</div>
	{/if}
</div>
