<script lang="ts">
	import { tick } from 'svelte';
	import { pwaInstall, triggerPwaInstall } from '$lib/stores/pwa';

	let showIOSGuide = $state(false);
	let dialogEl = $state<HTMLDivElement | null>(null);
	let closeButtonEl = $state<HTMLButtonElement | null>(null);
	let previousFocus: HTMLElement | null = null;

	function closeGuide() {
		showIOSGuide = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!showIOSGuide) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			closeGuide();
			return;
		}
		if (e.key === 'Tab' && dialogEl) {
			const focusables = Array.from(
				dialogEl.querySelectorAll<HTMLElement>(
					'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
				)
			);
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
		if (showIOSGuide) {
			previousFocus = document.activeElement as HTMLElement | null;
			const prevOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			tick().then(() => {
				closeButtonEl?.focus();
			});
			return () => {
				document.body.style.overflow = prevOverflow;
				previousFocus?.focus?.();
			};
		}
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#if !$pwaInstall.isNative && !$pwaInstall.isInstalled}
	{#if $pwaInstall.deferredPrompt}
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
				onclick={triggerPwaInstall}
				class="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
			>
				Install App
			</button>
		</div>
	{:else if $pwaInstall.isIOS}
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
				<button
					type="button"
					aria-label="Close iOS installation guide"
					tabindex="-1"
					onclick={closeGuide}
					class="fixed inset-0 cursor-default bg-transparent"
				></button>

				<div
					bind:this={dialogEl}
					class="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#151B23]"
				>
					<h3 id="ios-install-title" class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
						Install on iPhone or iPad
					</h3>
					<ol class="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
						<li>Tap the <strong>Share</strong> button in Safari's toolbar.</li>
						<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
						<li>Tap <strong>Add</strong> to launch WearCast like a native app.</li>
					</ol>
					<button
						bind:this={closeButtonEl}
						type="button"
						onclick={closeGuide}
						class="mt-5 min-h-[44px] w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
					>
						Got it
					</button>
				</div>
			</div>
		{/if}
	{/if}
{/if}
