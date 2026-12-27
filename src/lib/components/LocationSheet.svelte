<script lang="ts">
	import { tick } from 'svelte';
	import {
		location,
		requestLocation,
		searchLocation,
		setLocationManual,
		pinSavedCity,
		removeSavedCity,
		clearSearchResults,
		isSameCity,
		QUICK_CITIES,
		type SavedCity
	} from '$lib/stores/location';
	import { cachedCityEntries, getCachedCityPreview } from '$lib/stores/weather';
	import { preferences } from '$lib/stores/preferences';
	import { displayTempFromCelsius } from '$lib/utils/utci';
	import Icons from './Icons.svelte';

	let {
		open = $bindable(false)
	}: {
		open: boolean;
	} = $props();

	let searchQuery = $state('');
	let dialogEl = $state<HTMLDivElement | null>(null);
	let searchInputEl = $state<HTMLInputElement | null>(null);
	let previousFocus: HTMLElement | null = null;
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	let suggestedCities = $derived(
		QUICK_CITIES.filter((qc) => !$location.savedCities.some((sc) => isSameCity(sc, qc)))
	);

	function closeSheet() {
		if (debounceTimer) clearTimeout(debounceTimer);
		open = false;
		searchQuery = '';
		clearSearchResults();
	}

	function getFocusableElements(): HTMLElement[] {
		if (!dialogEl) return [];
		const nodes = dialogEl.querySelectorAll<HTMLElement>(
			'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
		);
		return Array.from(nodes);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			closeSheet();
			return;
		}
		if (e.key === 'Tab') {
			const focusables = getFocusableElements();
			if (focusables.length === 0) return;
			const first = focusables[0];
			const last = focusables[focusables.length - 1];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		}
	}

	$effect(() => {
		if (open) {
			previousFocus = document.activeElement as HTMLElement | null;
			const prevOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			tick().then(() => {
				searchInputEl?.focus();
			});
			return () => {
				if (debounceTimer) clearTimeout(debounceTimer);
				document.body.style.overflow = prevOverflow;
				previousFocus?.focus?.();
			};
		}
	});

	function handleSearchInput(value: string) {
		searchQuery = value;
		if (debounceTimer) clearTimeout(debounceTimer);
		const trimmed = value.trim();
		if (trimmed.length === 0) {
			clearSearchResults();
			return;
		}
		if (trimmed.length < 2) return;
		debounceTimer = setTimeout(() => {
			searchLocation(trimmed, { silentEmpty: true });
		}, 300);
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (debounceTimer) clearTimeout(debounceTimer);
		await searchLocation(searchQuery);
	}

	async function handleUseGps() {
		const succeeded = await requestLocation();
		if (succeeded) {
			searchQuery = '';
			open = false;
		}
	}

	function chooseCity(name: string, lat: number, lon: number, country: string) {
		if (debounceTimer) clearTimeout(debounceTimer);
		setLocationManual(name, lat, lon, country);
		searchQuery = '';
		open = false;
	}

	function getPreview(city: SavedCity) {
		return getCachedCityPreview($cachedCityEntries, city.lat, city.lon);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="location-sheet-title"
	>
		<!-- Backdrop dismiss button -->
		<button
			type="button"
			aria-label="Close location picker"
			tabindex="-1"
			onclick={closeSheet}
			class="fixed inset-0 cursor-default bg-transparent"
		></button>

		<div
			bind:this={dialogEl}
			class="relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#151B23]"
		>
			<div class="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"></div>

			<div class="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
				<div>
					<h2 id="location-sheet-title" class="text-lg font-semibold text-slate-900 dark:text-slate-100">
						Choose Location
					</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400">
						Weather, packing plans, and daily alerts stay synced to your active city.
					</p>
				</div>
				<button
					type="button"
					onclick={closeSheet}
					aria-label="Close location dialog"
					class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
				>
					<Icons name="close" size={20} />
				</button>
			</div>

			<div class="mt-5 space-y-5">
				<form class="flex gap-2" onsubmit={handleSubmit}>
					<label for="city-search-input" class="sr-only">Search for a city</label>
					<div class="relative flex-1">
						<span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
							<Icons name="search" size={16} />
						</span>
						<input
							bind:this={searchInputEl}
							id="city-search-input"
							type="text"
							value={searchQuery}
							oninput={(e) => handleSearchInput(e.currentTarget.value)}
							placeholder="Type a city (e.g. Munich, Seattle, Tokyo)"
							autocomplete="off"
							class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-[#0F62FE] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#60A5FA]"
						/>
					</div>
					<button
						type="submit"
						disabled={$location.loading}
						class="min-h-[44px] shrink-0 rounded-xl bg-[#0F62FE] px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
					>
						Search
					</button>
				</form>

				<button
					type="button"
					disabled={$location.loading}
					onclick={handleUseGps}
					class="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
				>
					<Icons name="compass" size={17} />
					<span>{$location.loading ? 'Locating...' : 'Use Current GPS Location'}</span>
				</button>

				{#if $location.loading}
					<p class="text-sm text-slate-500 dark:text-slate-400" role="status">
						Searching location...
					</p>
				{:else if $location.error}
					<p class="text-sm text-red-600 dark:text-red-400" role="alert">{$location.error}</p>
				{/if}

				{#if $location.searchResults && $location.searchResults.length > 0}
					<div class="space-y-2">
						<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Matches</p>
						<ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
							{#each $location.searchResults as res (`${res.name}-${res.lat}-${res.lon}`)}
								<li>
									<button
										type="button"
										onclick={() => chooseCity(res.name, res.lat, res.lon, res.country)}
										class="flex min-h-[48px] w-full items-center justify-between gap-3 bg-white px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:bg-[#151B23] dark:hover:bg-slate-800/70"
									>
										<div class="min-w-0">
											<div class="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{res.name}</div>
											{#if res.country}
												<div class="truncate text-xs text-slate-500 dark:text-slate-400">{res.country}</div>
											{/if}
										</div>
										<span class="shrink-0 font-mono text-xs text-slate-400 tabular-nums">
											{res.lat.toFixed(1)}, {res.lon.toFixed(1)}
										</span>
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

				{#if $location.savedCities.length > 0}
					<div class="space-y-2">
						<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
							Saved Cities
						</p>
						<ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 dark:divide-slate-800 dark:border-slate-800">
							{#each $location.savedCities as city, idx (`${city.name}-${city.lat}-${city.lon}`)}
								{@const preview = getPreview(city)}
								{@const active = isSameCity($location, city)}
								<li class="flex items-center justify-between gap-2 bg-white px-3 py-2 dark:bg-[#0D1117]">
									<button
										type="button"
										onclick={() => chooseCity(city.name, city.lat, city.lon, city.country)}
										class="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-1.5 text-left transition-colors hover:text-[#0F62FE] dark:hover:text-[#60A5FA]"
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
												{city.country || 'Saved'}
											</div>
										</div>
										{#if preview}
											<div class="flex shrink-0 items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
												<Icons name={preview.icon} size={15} />
												<span>{displayTempFromCelsius(preview.tempC, $preferences.unitSystem)}°</span>
											</div>
										{/if}
									</button>

									<div class="flex shrink-0 items-center gap-1">
										{#if idx > 0}
											<button
												type="button"
												onclick={() => pinSavedCity(city)}
												aria-label="Pin {city.name} to top"
												title="Pin to top"
												class="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0F62FE] dark:hover:bg-slate-800 dark:hover:text-[#60A5FA]"
											>
												<Icons name="star" size={15} />
											</button>
										{/if}
										{#if !active || $location.savedCities.length > 1}
											<button
												type="button"
												onclick={() => removeSavedCity(city)}
												aria-label="Remove {city.name} from saved cities"
												title="Remove city"
												class="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
											>
												<Icons name="trash" size={15} />
											</button>
										{/if}
									</div>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

				{#if suggestedCities.length > 0}
					<div class="space-y-2">
						<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
							Popular Cities
						</p>
						<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
							{#each suggestedCities as city (`${city.name}-${city.lat}-${city.lon}`)}
								<button
									type="button"
									onclick={() => chooseCity(city.name, city.lat, city.lon, city.country)}
									class="flex min-h-[44px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
								>
									<span class="w-full truncate text-sm font-medium">{city.name}</span>
									<span class="w-full truncate text-xs text-slate-500 dark:text-slate-400">{city.country}</span>
								</button>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
