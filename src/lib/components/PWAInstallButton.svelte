<script lang="ts">
	import { onMount } from 'svelte';
	import { Capacitor } from '@capacitor/core';

	interface BeforeInstallPromptEvent extends Event {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
	}

	let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
	let isInstalled = $state(false);
	let isIOS = $state(false);
	let showIOSGuide = $state(false);
	let isNative = $state(false);

	onMount(() => {
		isNative = Capacitor.isNativePlatform();
		if (isNative) return;

		const standalone =
			window.matchMedia('(display-mode: standalone)').matches ||
			(window.navigator as Navigator & { standalone?: boolean }).standalone === true;
		isInstalled = standalone;

		const ua = window.navigator.userAgent.toLowerCase();
		isIOS = /iphone|ipad|ipod/.test(ua);

		const handleBeforeInstall = (e: Event) => {
			e.preventDefault();
			deferredPrompt = e as BeforeInstallPromptEvent;
		};

		const handleAppInstalled = () => {
			isInstalled = true;
			deferredPrompt = null;
		};

		window.addEventListener('beforeinstallprompt', handleBeforeInstall);
		window.addEventListener('appinstalled', handleAppInstalled);

		return () => {
			window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
			window.removeEventListener('appinstalled', handleAppInstalled);
		};
	});

	async function handleInstall() {
		if (!deferredPrompt) return;
		await deferredPrompt.prompt();
		const { outcome } = await deferredPrompt.userChoice;
		if (outcome === 'accepted') {
			isInstalled = true;
			deferredPrompt = null;
		}
	}
</script>

{#if !isNative && !isInstalled}
	{#if deferredPrompt}
		<div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
			<div>
				<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
					Install WearCast App
				</span>
				<span class="text-xs text-slate-500 dark:text-slate-400">
					Add to your home screen for fast offline access.
				</span>
			</div>
			<button
				type="button"
				onclick={handleInstall}
				class="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
			>
				Install App
			</button>
		</div>
	{:else if isIOS}
		<div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
			<div>
				<span class="block text-sm font-medium text-slate-800 dark:text-slate-200">
					Install on iOS
				</span>
				<span class="text-xs text-slate-500 dark:text-slate-400">
					Save WearCast to your iPhone or iPad home screen.
				</span>
			</div>
			<button
				type="button"
				onclick={() => (showIOSGuide = true)}
				class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"
			>
				How to Install
			</button>
		</div>

		{#if showIOSGuide}
			<div
				class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
				role="dialog"
				aria-modal="true"
				aria-labelledby="ios-install-title"
			>
				<div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#151B23]">
					<h3 id="ios-install-title" class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
						Install on iPhone or iPad
					</h3>
					<ol class="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
						<li>Tap the <strong>Share</strong> button in Safari's toolbar.</li>
						<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
						<li>Tap <strong>Add</strong> to launch WearCast like a native app.</li>
					</ol>
					<button
						type="button"
						onclick={() => (showIOSGuide = false)}
						class="mt-5 min-h-[44px] w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
					>
						Got it
					</button>
				</div>
			</div>
		{/if}
	{/if}
{/if}
