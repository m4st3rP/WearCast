<script lang="ts">
	import {
		location,
		requestLocation,
		setLocationManual,
		isSameCity,
		mergeCityLists,
		QUICK_CITIES
	} from '$lib/stores/location';
	import { weather, updateWeather, loadSeasonalOfflineEstimate } from '$lib/stores/weather';
	import { preferences, nudgeSensitivity, setActivityProfile } from '$lib/stores/preferences';
	import { getDateKeyForUtcOffset, resolveLiveHourIndex } from '$lib/utils/weather';
	import {
		getPointRecommendation,
		getRecommendation,
		type ActivityProfile
	} from '$lib/utils/recommendation';
	import {
		displayTempFromCelsius,
		formatTempDeltaFromCelsius,
		formatTempFromCelsius,
		formatWindFromKmh,
		getWeatherCodeInfo
	} from '$lib/utils/utci';
	import Icons, { type UiIconKind } from '$lib/components/Icons.svelte';

	let selectedHourOffset = $state<number | null>(null);
	let feedbackNote = $state<string | null>(null);
	let nowMs = $state(Date.now());

	// Keep live hour index & stale cache age ticking while the tab stays open
	$effect(() => {
		const id = setInterval(() => {
			nowMs = Date.now();
		}, 60_000);
		return () => clearInterval(id);
	});

	// Always reset hour inspection whenever the active city changes (header sheet, GPS, or quick list)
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

	const activityOptions: Array<{ id: ActivityProfile; label: string; hint: string }> = [
		{ id: 'casual', label: 'Casual', hint: 'Standard pace' },
		{ id: 'commute', label: 'Commute', hint: 'Brisk walk or bike' },
		{ id: 'active', label: 'Active', hint: 'Run or workout' }
	];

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
					uvIndex: h.isDay[idx] ? h.uvIndex[idx] : 0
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
		const h = $weather.data.hourly;
		const start = Math.max(0, currentHourIdx);
		const end = Math.min(h.time.length, start + 16);
		const liveHour = upcomingHours[0];
		const liveDate = getDateKeyForUtcOffset($weather.data.utcOffsetSeconds, new Date(nowMs));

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
							isDay: liveHour.isDay
						}
					: $weather.data.current,
			hourly: {
				time: h.time.slice(start, end),
				temp: h.temp.slice(start, end),
				utci: h.utci.slice(start, end),
				humidity: h.humidity.slice(start, end),
				windSpeed: h.windSpeed.slice(start, end),
				precipProb: h.precipProb.slice(start, end),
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
		if (activeOutfit.isRaining) return 'umbrella';
		if (activeOutfit.isHighUv) return 'sun-uv';
		if (activeOutfit.accessories.length > 0) return 'check';
		return 'check';
	});

	let currentCondition = $derived.by(() => {
		if (!$weather.data) return null;
		if (useLiveHourlyNow && upcomingHours[0]) {
			return getWeatherCodeInfo(upcomingHours[0].weatherCode, upcomingHours[0].isDay);
		}
		return getWeatherCodeInfo($weather.data.current.weatherCode, $weather.data.current.isDay);
	});

	// Unified conditions readout: stays synchronized whether viewing Now, aged cache, or an inspected future hour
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
				uvIndex: inspectedHour.uvIndex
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
			uvIndex: liveHour ? liveHour.uvIndex : $weather.data.current.uvIndex
		};
	});

	let quickSwitchCities = $derived(mergeCityLists($location.savedCities, QUICK_CITIES, 5));

	let formattedSensitivity = $derived(
		formatTempDeltaFromCelsius($preferences.sensitivity, $preferences.unitSystem, {
			signed: true,
			allowHalf: true
		})
	);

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

	function handleFeedback(deltaC: number, label: string) {
		let changed = true;
		if (deltaC !== 0) {
			changed = nudgeSensitivity(deltaC).changed;
		}
		const updatedText = formatTempDeltaFromCelsius(
			$preferences.sensitivity,
			$preferences.unitSystem,
			{ signed: true, allowHalf: true }
		);
		if (deltaC === 0) {
			feedbackNote = `Saved — comfort calibration stays at ${updatedText}.`;
		} else if (!changed) {
			feedbackNote = `Already at maximum offset (${updatedText}) — adjust individual thresholds in Settings for further tuning.`;
		} else {
			feedbackNote = `Noted (${label}) — sensitivity calibrated to ${updatedText}.`;
		}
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
			<!-- LEFT PRIMARY COLUMN: Outfit Verdict + 16-Hour Timeline -->
			<div class="space-y-6 lg:col-span-7">
				<!-- Primary Focal Anchor: Outfit Verdict Card -->
				<section
					aria-label="Outfit Recommendation"
					class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div class="space-y-1">
							<div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
								<span>{inspectedHour ? `Inspecting ${inspectedHour.label}` : "Today's Outfit"}</span>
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

					<!-- Compact Mobile Weather Readout Strip (synchronized with inspected hour) -->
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
							H {displayNum($weather.data.daily.tempMax)}° · L {displayNum($weather.data.daily.tempMin)}° · {displayedConditions.precipProb}% rain
						</div>
					</div>

					<!-- Activity Profile Segmented Control -->
					<div class="mt-5 flex flex-wrap items-center justify-between gap-3">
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
							Felt UTCI {formatTemp(displayedConditions.utciC)} ·
							{activeOutfit.thermalBand.shortLabel}
						</p>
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

					<!-- Chronological Layering Phases (when viewing live window) -->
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

					<!-- Quick Thermal Calibration Bar -->
					<div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
						<div>
							<p class="text-xs font-medium text-slate-700 dark:text-slate-200">
								How does this outfit feel?
							</p>
							<p class="text-xs text-slate-500 dark:text-slate-400">
								{#if feedbackNote}
									{feedbackNote}
								{:else}
									Quick-tune your thermal sensitivity ({formattedSensitivity})
								{/if}
							</p>
						</div>
						<div class="flex items-center gap-2">
							<button
								type="button"
								onclick={() => handleFeedback(0.5, 'Too Cold')}
								class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
							>
								Too Cold
							</button>
							<button
								type="button"
								onclick={() => handleFeedback(0, 'Just Right')}
								class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
							>
								Just Right
							</button>
							<button
								type="button"
								onclick={() => handleFeedback(-0.5, 'Too Warm')}
								class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
							>
								Too Warm
							</button>
						</div>
					</div>
				</section>

				<!-- Interactive 16-Hour Outfit Timeline -->
				<section
					aria-label="Hourly Outfit Timeline"
					class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="mb-4 flex items-center justify-between gap-3">
						<div>
							<h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
								Next 16 Hours
							</h2>
							<p class="text-xs text-slate-500 dark:text-slate-400">
								Select any hour to inspect its exact outfit and weather conditions.
							</p>
						</div>
						<span class="font-mono text-xs text-slate-400 tabular-nums">UTCI</span>
					</div>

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

			<!-- RIGHT SECONDARY COLUMN: Weather Conditions + UTCI Comfort Band + Quick Cities -->
			<div class="space-y-6 lg:col-span-5">
				<!-- Atmospheric Conditions & UTCI Readout (synchronized with inspected hour) -->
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
										8h peak {formatWindFromKmh(dayRecommendation.effectiveWindKmh, $preferences.unitSystem)}
									</span>
								{/if}
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="droplet" size={14} />
								<span>Rain Chance</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{displayedConditions.precipProb}%
								{#if !inspectedHour && dayRecommendation.effectivePrecipProb >= $preferences.umbrellaProb && dayRecommendation.effectivePrecipProb > displayedConditions.precipProb}
									<span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
										8h peak {dayRecommendation.effectivePrecipProb}%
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

				<!-- Saved & Quick-Switch Locations -->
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
										class="truncate text-sm font-medium {isSameCity($location, city)
											? 'text-[#0F62FE] dark:text-[#60A5FA]'
											: 'text-slate-900 dark:text-slate-100'}"
									>
										{city.name}
									</div>
									<div class="truncate text-xs text-slate-500 dark:text-slate-400">
										{city.country}
									</div>
								</div>
								<span class="shrink-0 text-xs font-medium {isSameCity($location, city) ? 'text-[#0F62FE] dark:text-[#60A5FA]' : 'text-slate-400'}">
									{isSameCity($location, city) ? 'Active' : 'Switch'}
								</span>
							</button>
						{/each}
					</div>
				</section>
			</div>
		</div>
	{/if}
</div>
