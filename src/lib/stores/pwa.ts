import { get, writable } from 'svelte/store';
import { browser } from '$app/environment';
import { Capacitor } from '@capacitor/core';

export interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaInstallState {
	deferredPrompt: BeforeInstallPromptEvent | null;
	isInstalled: boolean;
	isIOS: boolean;
	isNative: boolean;
}

export const pwaInstall = writable<PwaInstallState>({
	deferredPrompt: null,
	isInstalled: false,
	isIOS: false,
	isNative: false
});

let pwaLifecycleBound = false;

/**
 * Registers global `beforeinstallprompt` and `appinstalled` listeners once at app boot
 * so the browser's one-shot install prompt is captured regardless of which route is open.
 */
export function initPwaInstallLifecycle() {
	if (!browser || pwaLifecycleBound) return;
	pwaLifecycleBound = true;

	const isNative = Capacitor.isNativePlatform();
	if (isNative) {
		pwaInstall.update((s) => ({ ...s, isNative: true }));
		return;
	}

	const isInstalled =
		(typeof window.matchMedia === 'function' &&
			window.matchMedia('(display-mode: standalone)').matches) ||
		(window.navigator as Navigator & { standalone?: boolean }).standalone === true;

	const ua = window.navigator.userAgent.toLowerCase();
	const isIOS = /iphone|ipad|ipod/.test(ua);

	pwaInstall.update((s) => ({
		...s,
		isNative: false,
		isInstalled,
		isIOS
	}));

	window.addEventListener('beforeinstallprompt', (e: Event) => {
		e.preventDefault();
		pwaInstall.update((s) => ({
			...s,
			deferredPrompt: e as BeforeInstallPromptEvent
		}));
	});

	window.addEventListener('appinstalled', () => {
		pwaInstall.update((s) => ({
			...s,
			isInstalled: true,
			deferredPrompt: null
		}));
	});
}

export async function triggerPwaInstall(): Promise<boolean> {
	const current = get(pwaInstall);
	if (!current.deferredPrompt) return false;
	await current.deferredPrompt.prompt();
	const { outcome } = await current.deferredPrompt.userChoice;
	if (outcome === 'accepted') {
		pwaInstall.update((s) => ({
			...s,
			isInstalled: true,
			deferredPrompt: null
		}));
		return true;
	}
	return false;
}
