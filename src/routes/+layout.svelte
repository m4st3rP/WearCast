<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { Capacitor } from '@capacitor/core';
	import { pwaInfo } from 'virtual:pwa-info';
	import { location } from '$lib/stores/location';
	import { initWeatherLifecycle } from '$lib/stores/weather';
	import { initPwaInstallLifecycle } from '$lib/stores/pwa';
	import { initNotificationLifecycle } from '$lib/utils/notifications';
	import Icons from '$lib/components/Icons.svelte';
	import LocationSheet from '$lib/components/LocationSheet.svelte';
	// Initialize theme subscription early
	import '$lib/stores/theme';

	let { children } = $props();
	let locationSheetOpen = $state(false);
	let isOnline = $state(true);

	let pathname = $derived(page.url.pathname);
	let webManifestLink = $derived(pwaInfo ? pwaInfo.webManifest.linkTag : '');

	function isHome(path: string): boolean {
		return path === `${base}/` || path === base || path === '/';
	}

	function isForecast(path: string): boolean {
		return path.startsWith(`${base}/forecast`);
	}

	function isSettings(path: string): boolean {
		return path.startsWith(`${base}/settings`);
	}

	onMount(() => {
		isOnline = navigator.onLine;
		const onOnline = () => (isOnline = true);
		const onOffline = () => (isOnline = false);
		window.addEventListener('online', onOnline);
		window.addEventListener('offline', onOffline);

		// Explicit boot coordination: PWA prompt capture + weather fetch + passive notification sync
		// (never prompts for notification permission on cold launch).
		initPwaInstallLifecycle();
		initWeatherLifecycle();
		initNotificationLifecycle();

		// Register PWA service worker in web contexts only (not inside native Capacitor APK)
		if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
			import('virtual:pwa-register')
				.then(({ registerSW }) => {
					registerSW({ immediate: true });
				})
				.catch(() => {
					// Ignore SW registration failure in restricted iframe previews
				});
		}

		return () => {
			window.removeEventListener('online', onOnline);
			window.removeEventListener('offline', onOffline);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{@html webManifestLink}
	<title>WearCast — Weather-Adaptive Outfit Planner</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-[#F7F8FA] text-[#111827] transition-colors duration-200 dark:bg-[#0D1117] dark:text-[#F1F5F9]">
	<!-- Top Navigation Bar: strict 3-zone contract on desktop, compact 52px bar on mobile -->
	<header
		class="sticky top-0 z-30 h-[52px] border-b border-slate-200/80 bg-white/90 backdrop-blur-md md:h-16 dark:border-slate-800/90 dark:bg-[#0D1117]/90"
	>
		<div class="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
			<!-- Zone 1: Single-line Brand Wordmark -->
			<a
				href="{base}/"
				class="font-display shrink-0 text-lg font-bold tracking-tight whitespace-nowrap text-slate-900 dark:text-slate-50"
			>
				WearCast
			</a>

			<!-- Zone 2: Clean Typography Nav Links (Desktop) -->
			<nav aria-label="Primary" class="hidden items-center gap-7 text-sm font-medium md:flex">
				<a
					href="{base}/"
					class="shrink-0 py-1 whitespace-nowrap transition-colors {isHome(pathname)
						? 'border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white'
						: 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'}"
				>
					Today
				</a>
				<a
					href="{base}/forecast"
					class="shrink-0 py-1 whitespace-nowrap transition-colors {isForecast(pathname)
						? 'border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white'
						: 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'}"
				>
					7-Day Outlook
				</a>
				<a
					href="{base}/settings"
					class="shrink-0 py-1 whitespace-nowrap transition-colors {isSettings(pathname)
						? 'border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white'
						: 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'}"
				>
					Settings
				</a>
			</nav>

			<!-- Zone 3: Single Primary Action (Location Picker) -->
			<div class="flex shrink-0 items-center">
				<button
					type="button"
					onclick={() => (locationSheetOpen = true)}
					aria-label="Change active city"
					class="inline-flex min-h-[40px] max-w-[190px] items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-slate-800 sm:text-sm dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
				>
					<Icons name="pin" size={15} class="shrink-0" />
					<span class="truncate">{$location.name || 'Set City'}</span>
				</button>
			</div>
		</div>
	</header>

	{#if !isOnline}
		<div
			role="status"
			class="border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200"
		>
			You are offline — showing saved forecasts where available.
		</div>
	{/if}

	<main class="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-12">
		{@render children()}
	</main>

	<!-- Mobile Thumb-Zone Bottom Tab Bar -->
	<nav
		aria-label="Mobile Navigation"
		class="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-[#0D1117]/95"
	>
		<div class="grid h-14 grid-cols-3 items-center">
			<a
				href="{base}/"
				class="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors {isHome(pathname)
					? 'text-[#0F62FE] dark:text-[#60A5FA]'
					: 'text-slate-500 dark:text-slate-400'}"
			>
				<Icons name="home" size={20} />
				<span>Today</span>
			</a>
			<a
				href="{base}/forecast"
				class="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors {isForecast(pathname)
					? 'text-[#0F62FE] dark:text-[#60A5FA]'
					: 'text-slate-500 dark:text-slate-400'}"
			>
				<Icons name="calendar" size={20} />
				<span>Outlook</span>
			</a>
			<a
				href="{base}/settings"
				class="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors {isSettings(pathname)
					? 'text-[#0F62FE] dark:text-[#60A5FA]'
					: 'text-slate-500 dark:text-slate-400'}"
			>
				<Icons name="sliders" size={20} />
				<span>Settings</span>
			</a>
		</div>
	</nav>

	<LocationSheet bind:open={locationSheetOpen} />
</div>
