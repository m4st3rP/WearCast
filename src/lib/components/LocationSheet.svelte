<script lang="ts">
	import {
		location,
		requestLocation,
		searchLocation,
		setLocationManual,
		clearSearchResults,
		QUICK_CITIES
	} from '$lib/stores/location';
	import Icons from './Icons.svelte';

	let {
		open = $bindable(false)
	}: {
		open: boolean;
	} = $props();

	let searchQuery = $state('');

	function closeSheet() {
		open = false;
		clearSearchResults();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			closeSheet();
		}
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		await searchLocation(searchQuery);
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
		<!-- Backdrop dismiss button for keyboard/pointer accessibility -->
		<button
			type="button"
			aria-label="Close location picker"
			onclick={closeSheet}
			class="fixed inset-0 cursor-default bg-transparent"
		></button>

		<div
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
							id="city-search-input"
							type="text"
							bind:value={searchQuery}
							placeholder="Search city (e.g. Munich, Seattle, Tokyo)"
							class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-[#0F62FE] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#60A5FA]"
						/>
					</div>
					<button
						type="submit"
						class="min-h-[44px] shrink-0 rounded-xl bg-[#0F62FE] px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
					>
						Search
					</button>
				</form>

				<button
					type="button"
					onclick={() => {
						requestLocation();
						open = false;
					}}
					class="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
				>
					<Icons name="compass" size={17} />
					<span>Use Current GPS Location</span>
				</button>

				{#if $location.loading}
					<p class="text-sm text-slate-500 dark:text-slate-400">Searching cities...</p>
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
						{#each [...$location.savedCities, ...QUICK_CITIES.filter((q) => !$location.savedCities.some((s) => s.name === q.name))].slice(0, 6) as city (`${city.name}-${city.lat}`)}
							<button
								type="button"
								onclick={() => chooseCity(city.name, city.lat, city.lon, city.country)}
								class="flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors {$location.name ===
									city.name &&
								$location.lat !== null &&
								Math.abs($location.lat - city.lat) < 0.05
									? 'border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/10 dark:text-[#60A5FA]'
									: 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800'}"
							>
								<span class="truncate text-sm font-medium">{city.name}</span>
								<span class="truncate text-xs text-slate-500 dark:text-slate-400">{city.country}</span>
							</button>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}
