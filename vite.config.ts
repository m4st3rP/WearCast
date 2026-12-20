import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { SvelteKitPWA } from '@vite-pwa/sveltekit';

/**
 * Guards SvelteKit's `window.fetch = ...` monkey-patch in `runtime/client/fetcher.js`
 * against getter-only / read-only `window.fetch` properties injected by preview iframes
 * or hardened browser environments.
 */
function safeSvelteKitFetchPlugin(): Plugin {
	const helper = `
function __safeAssignWindowFetch(fn) {
	try {
		const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
		if (!desc || desc.writable || typeof desc.set === 'function') {
			window.fetch = fn;
			return;
		}
		if (desc.configurable) {
			Object.defineProperty(window, 'fetch', {
				value: fn,
				writable: true,
				configurable: true
			});
		}
	} catch {
		// Keep host-managed read-only window.fetch intact
	}
}
`;

	function wrapWindowFetchAssignments(source: string): string {
		let result = source;
		let searchFrom = 0;

		while (true) {
			const assignIdx = result.indexOf('window.fetch =', searchFrom);
			if (assignIdx === -1) break;

			const braceStart = result.indexOf('{', assignIdx);
			if (braceStart === -1) break;

			let depth = 0;
			let endIdx = -1;
			for (let i = braceStart; i < result.length; i++) {
				const ch = result[i];
				if (ch === '{') depth++;
				else if (ch === '}') {
					depth--;
					if (depth === 0) {
						endIdx = i;
						break;
					}
				}
			}
			if (endIdx === -1) break;

			const rhs = result.slice(assignIdx + 'window.fetch ='.length, endIdx + 1).trim();
			const hasSemicolon = result[endIdx + 1] === ';';
			const replaceEnd = hasSemicolon ? endIdx + 2 : endIdx + 1;
			const replacement = `__safeAssignWindowFetch(${rhs});`;

			result = result.slice(0, assignIdx) + replacement + result.slice(replaceEnd);
			searchFrom = assignIdx + replacement.length;
		}

		return result;
	}

	return {
		name: 'safe-sveltekit-fetch',
		enforce: 'pre',
		transform(code, id) {
			const normalizedId = id.replace(/\\/g, '/');
			if (!normalizedId.includes('@sveltejs/kit/src/runtime/client/fetcher.js')) {
				return null;
			}
			const transformed = wrapWindowFetchAssignments(code);
			if (transformed === code) return null;
			return {
				code: `${helper}\n${transformed}`,
				map: null
			};
		}
	};
}

export default defineConfig(({ mode }) => {
	const isProduction = mode === 'production';
	const basePath = process.env.BASE_PATH ? `${process.env.BASE_PATH}/` : '/';

	return {
		server: {
			port: 3000,
			host: '0.0.0.0',
			hmr: process.env.DISABLE_HMR === 'true' ? false : undefined
		},
		plugins: [
			safeSvelteKitFetchPlugin(),
			tailwindcss(),
			sveltekit(),
			SvelteKitPWA({
				srcDir: './src',
				mode: isProduction ? 'production' : 'development',
				strategies: 'generateSW',
				manifest: {
					short_name: 'WearCast',
					name: 'WearCast — Weather-Adaptive Outfit Planner',
					description:
						'Personalized daily outfit recommendations calibrated to UTCI felt temperature and your comfort thresholds.',
					start_url: basePath,
					scope: basePath,
					display: 'standalone',
					theme_color: '#0D1117',
					background_color: '#F7F8FA',
					icons: [
						{
							src: 'favicon.svg',
							sizes: 'any',
							type: 'image/svg+xml',
							purpose: 'any maskable'
						}
					]
				},
				workbox: {
					globPatterns: ['client/**/*.{js,css,ico,png,svg,webp,woff,woff2}']
				}
			})
		]
	};
});