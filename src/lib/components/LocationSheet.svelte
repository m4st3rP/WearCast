<script lang="ts">
	import { tick } from 'svelte';
	import {
		location,
		requestLocation,
		searchLocation,
		setLocationManual,
		clearSearchResults,
		isSameCity,
		mergeCityLists,
		QUICK_CITIES
	} from '$lib/stores/location';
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

	let displayedCities = $derived(mergeCityLists($location.savedCities, QUICK_CITIES, 6));

	function closeSheet() {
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
				document.body.style.overflow = prevOverflow;
				previousFocus?.focus?.();
			};
		}
	});

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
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
		setLocationManual(name, lat, lon, country);
		searchQuery = '';
		open = false;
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
			class="relative z-10 w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#151B23]"
		>
			<div class="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"></div>

			<div class="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
				<div>
					<h2 id="location-sheet-title" class="text-lg font-semibold text-slate-900 dark:text-slate-100">
						Choose Location
					</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400">
						Weather and daily outfit notifications stay synced to your active city.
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
							bind:value={searchQuery}
							placeholder="Search city (e.g. Munich, Seattle, Tokyo)"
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
						<p class="text-xs font-medium text-slate-500 dark:text-slate-400">Search Results</p>
						<ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
							{#each $location.searchResults as res (`${res.name}-${res.lat}-${res.lon}`)}
								<li>
									<button
										type="button"
										onclick={() => chooseCity(res.name, res.lat, res.lon, res.country)}
										class="flex min-h-[48px] w-full items-center justify-between gap-3 bg-white px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:bg-[#151B23] dark:hover:bg-slate-800/70"
									>
										<div>
											<div class="text-sm font-medium text-slate-900 dark:text-slate-100">{res.name}</div>
											{#if res.country}
												<div class="text-xs text-slate-500 dark:text-slate-400">{res.country}</div>
											{/if}
										</div>
										<span class="font-mono text-xs text-slate-400 tabular-nums">
											{res.lat.toFixed(1)}, {res.lon.toFixed(1)}
										</span>
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

				<div class="space-y-2.5">
					<p class="text-xs font-medium text-slate-500 dark:text-slate-400">
						Saved & Popular Cities
					</p>
					<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
						{#each displayedCities as city (`${city.name}-${city.lat}-${city.lon}`)}
							<button
								type="button"
								onclick={() => chooseCity(city.name, city.lat, city.lon, city.country)}
								class="flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors {isSameCity($location, city)
									? 'border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/10 dark:text-[#60A5FA]'
									: 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800'}"
							>
								<span class="w-full truncate text-sm font-medium">{city.name}</span>
								<span class="w-full truncate text-xs text-slate-500 dark:text-slate-400">{city.country}</span>
							</button>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}
