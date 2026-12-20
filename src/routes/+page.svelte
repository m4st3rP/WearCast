<script lang="ts">
	import {
		location,
		requestLocation,
		setLocationManual,
		QUICK_CITIES
	} from '$lib/stores/location';
	import { weather, updateWeather } from '$lib/stores/weather';
	import { preferences, nudgeSensitivity } from '$lib/stores/preferences';
	import { findCurrentHourIndex } from '$lib/utils/weather';
	import {
		getPointRecommendation,
		getRecommendation,
		type ActivityProfile
	} from '$lib/utils/recommendation';
	import { getWeatherCodeInfo } from '$lib/utils/utci';
	import Icons from '$lib/components/Icons.svelte';

	let selectedHourOffset = $state<number | null>(null);
	let feedbackNote = $state<string | null>(null);

	const activityOptions: Array<{ id: ActivityProfile; label: string; hint: string }> = [
		{ id: 'casual', label: 'Casual', hint: 'Standard pace' },
		{ id: 'commute', label: 'Commute', hint: 'Brisk walk or bike' },
		{ id: 'active', label: 'Active', hint: 'Run or workout' }
	];

	let unitSym = $derived($preferences.unitSystem === 'metric' ? '°C' : '°F');
	let windUnit = $derived($preferences.unitSystem === 'metric' ? 'km/h' : 'mph');

	let currentHourIdx = $derived.by(() => {
		if (!$weather.data) return 0;
		return findCurrentHourIndex($weather.data.hourly.time, $weather.data.current.time);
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
					uvIndex: h.uvIndex[idx]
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
				precipProb: h.precipProb[idx],
				windSpeed: h.windSpeed[idx],
				uvIndex: h.uvIndex[idx],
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

		const windowWeather = {
			...$weather.data,
			hourly: {
				time: h.time.slice(start, end),
				temp: h.temp.slice(start, end),
				feelsLike: h.feelsLike.slice(start, end),
				utci: h.utci.slice(start, end),
				humidity: h.humidity.slice(start, end),
				windSpeed: h.windSpeed.slice(start, end),
				precipProb: h.precipProb.slice(start, end),
				uvIndex: h.uvIndex.slice(start, end),
				weatherCode: h.weatherCode.slice(start, end),
				isDay: h.isDay.slice(start, end)
			}
		};

		return getRecommendation(windowWeather, $preferences);
	});

	let inspectedHour = $derived.by(() => {
		if (selectedHourOffset === null) return null;
		return upcomingHours.find((item) => item.offset === selectedHourOffset) ?? null;
	});

	let activeOutfit = $derived.by(() => {
		if (inspectedHour) return inspectedHour.rec;
		return dayRecommendation;
	});

	let currentCondition = $derived.by(() => {
		if (!$weather.data) return null;
		return getWeatherCodeInfo($weather.data.current.weatherCode, $weather.data.current.isDay);
	});

	let quickSwitchCities = $derived.by(() => {
		const combined = [
			...$location.savedCities,
			...QUICK_CITIES.filter((q) => !$location.savedCities.some((s) => s.name === q.name))
		];
		return combined.slice(0, 5);
	});

	function setActivity(profile: ActivityProfile) {
		preferences.update((p) => ({ ...p, activityProfile: profile }));
	}

	function handleFeedback(delta: number, label: string) {
		if (delta !== 0) {
			nudgeSensitivity(delta);
		}
		const updated = $preferences.sensitivity;
		const sign = updated > 0 ? '+' : '';
		feedbackNote =
			delta === 0
				? `Saved — comfort calibration stays at ${sign}${updated}°C.`
				: `Noted (${label}) — sensitivity calibrated to ${sign}${updated}°C.`;
	}

	function formatTemp(val: number): string {
		return `${Math.round(val)}${unitSym}`;
	}

	function isHourSelected(offset: number): boolean {
		return selectedHourOffset === offset || (selectedHourOffset === null && offset === 0);
	}

	function isCityActive(name: string, lat: number): boolean {
		return $location.name === name && $location.lat !== null && Math.abs($location.lat - lat) < 0.05;
	}
</script>

<svelte:head>
	<title>WearCast — Today's Outfit</title>
</svelte:head>

<div class="space-y-6">
	{#if $weather.data?.isOfflineFallback}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
		>
			<p>
				Showing offline estimated weather{$weather.error ? ` (${$weather.error})` : ''}. Outfit recommendations still reflect your thresholds.
			</p>
			<button
				type="button"
				onclick={updateWeather}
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
	{:else if $weather.data && activeOutfit && dayRecommendation}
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

					<!-- Compact Mobile Weather Readout Strip (visible above the fold on < lg) -->
					<div class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 lg:hidden dark:bg-[#0D1117]">
						<div class="flex items-center gap-2.5">
							{#if currentCondition}
								<span class="text-slate-700 dark:text-slate-200">
									<Icons name={currentCondition.icon} size={18} />
								</span>
							{/if}
							<span class="font-display text-xl font-bold text-slate-950 tabular-nums dark:text-white">
								{Math.round($weather.data.current.temp)}°
							</span>
							<span class="text-xs text-slate-500 dark:text-slate-400">
								{currentCondition?.label}
							</span>
						</div>
						<div class="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
							H {Math.round($weather.data.daily.tempMax)}° · L {Math.round($weather.data.daily.tempMin)}° · {$weather.data.daily.precipProbMax}% rain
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
							Felt UTCI {formatTemp(inspectedHour ? inspectedHour.utci : $weather.data.current.utci)} ·
							{activeOutfit.thermalBand.shortLabel}
						</p>
					</div>

					<!-- 4-Part Structured Outfit Breakdown (hairline dividers, zero nested cards) -->
					<div
						class="mt-6 grid grid-cols-1 divide-y divide-slate-200/80 border-y border-slate-200/80 sm:grid-cols-2 sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800"
					>
						<div class="flex items-start gap-3.5 py-4 sm:border-r sm:border-b sm:border-slate-200/80 sm:pr-5 dark:sm:border-slate-800">
							<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F62FE]/10 text-[#0F62FE] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]">
								<Icons name={activeOutfit.topIcon} size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Tops & Outer Layer</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.tops}
								</p>
								<p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
									{activeOutfit.outerLayer}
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
									Shorts threshold: {$preferences.shortsTemp}{unitSym}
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
								<Icons name="umbrella" size={19} />
							</span>
							<div class="min-w-0">
								<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Accessories</p>
								<p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
									{activeOutfit.accessoriesText}
								</p>
							</div>
						</div>
					</div>

					<!-- Chronological Layering Phases (when viewing full day) -->
					{#if !inspectedHour && dayRecommendation.phases.length > 0}
						<div class="mt-5 space-y-3">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								{#each dayRecommendation.phases as phase (phase.label)}
									<div class="rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-[#0D1117]">
										<div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
											<span class="font-semibold text-slate-800 dark:text-slate-200">{phase.label}</span>
											<span class="font-mono tabular-nums">{formatTemp(phase.utci)}</span>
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

					<!-- Advisories (explicit text, never hue-only) -->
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
									Quick-tune your thermal sensitivity ({$preferences.sensitivity > 0 ? '+' : ''}{$preferences.sensitivity}°C)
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
								Select any hour to inspect its exact outfit and felt temperature.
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
									{Math.round(hour.utci)}°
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

			<!-- RIGHT SECONDARY COLUMN: Live Weather + CLO Insulation Meter + Quick Cities -->
			<div class="space-y-6 lg:col-span-5">
				<!-- Atmospheric Conditions & UTCI Readout -->
				<section
					aria-label="Current Weather Conditions"
					class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"
				>
					<div class="flex items-start justify-between gap-4">
						<div>
							<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
								{currentCondition?.label || 'Current Conditions'} · {$location.name}
							</p>
							<div class="mt-2 flex items-baseline gap-3">
								<span class="font-display text-5xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
									{Math.round($weather.data.current.temp)}°
								</span>
								<div class="text-sm text-slate-600 dark:text-slate-300">
									<div class="font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]">
										UTCI {formatTemp($weather.data.current.utci)}
									</div>
									<div class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
										H {Math.round($weather.data.daily.tempMax)}° · L {Math.round($weather.data.daily.tempMin)}°
									</div>
								</div>
							</div>
						</div>

						<div class="flex items-center gap-2">
							{#if currentCondition}
								<span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 dark:bg-[#0D1117] dark:text-slate-100">
									<Icons name={currentCondition.icon} size={26} />
								</span>
							{/if}
							<button
								type="button"
								onclick={updateWeather}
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
								{Math.round($weather.data.current.windSpeed)} {windUnit}
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="droplet" size={14} />
								<span>Rain Chance</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{$weather.data.daily.precipProbMax}%
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="humidity" size={14} />
								<span>Humidity</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{$weather.data.current.humidity}%
							</dd>
						</div>

						<div>
							<dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
								<Icons name="sun-uv" size={14} />
								<span>UV Index</span>
							</dt>
							<dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
								{$weather.data.current.uvIndex.toFixed(1)}
							</dd>
						</div>
					</dl>

					<!-- UTCI Thermal Comfort Band Scale -->
					<div class="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
						<div class="flex items-center justify-between gap-2 text-xs">
							<span class="font-semibold text-slate-800 dark:text-slate-200">
								UTCI Comfort Band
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
							onclick={requestLocation}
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
						{#each quickSwitchCities as city (`${city.name}-${city.lat}`)}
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
										class="truncate text-sm font-medium {isCityActive(city.name, city.lat)
											? 'text-[#0F62FE] dark:text-[#60A5FA]'
											: 'text-slate-900 dark:text-slate-100'}"
									>
										{city.name}
									</div>
									<div class="truncate text-xs text-slate-500 dark:text-slate-400">
										{city.country}
									</div>
								</div>
								<span class="shrink-0 text-xs font-medium {isCityActive(city.name, city.lat) ? 'text-[#0F62FE] dark:text-[#60A5FA]' : 'text-slate-400'}">
									{isCityActive(city.name, city.lat) ? 'Active' : 'Switch'}
								</span>
							</button>
						{/each}
					</div>
				</section>
			</div>
		</div>
	{/if}
</div>
