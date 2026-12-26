import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type Theme = 'light' | 'dark' | 'system';

function parseTheme(raw: unknown): Theme {
	return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
}

function readStoredTheme(): Theme {
	if (!browser) return 'system';
	try {
		return parseTheme(window.localStorage.getItem('wearcast-theme'));
	} catch {
		return 'system';
	}
}

function applyThemeClass(value: Theme) {
	if (!browser) return;
	const prefersDark =
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-color-scheme: dark)').matches;
	const isDark = value === 'dark' || (value === 'system' && prefersDark);
	if (isDark) {
		document.documentElement.classList.add('dark');
	} else {
		document.documentElement.classList.remove('dark');
	}
}

export const theme = writable<Theme>(readStoredTheme());

if (browser) {
	theme.subscribe((value) => {
		const valid = parseTheme(value);
		try {
			window.localStorage.setItem('wearcast-theme', valid);
		} catch {
			// Ignore storage errors in restricted WebViews / private mode
		}
		applyThemeClass(valid);
	});

	if (typeof window.matchMedia === 'function') {
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		media.addEventListener('change', (e) => {
			const currentTheme = readStoredTheme();
			if (currentTheme === 'system') {
				if (e.matches) {
					document.documentElement.classList.add('dark');
				} else {
					document.documentElement.classList.remove('dark');
				}
			}
		});
	}
}