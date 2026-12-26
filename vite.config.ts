import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { SvelteKitPWA } from '@vite-pwa/sveltekit';

/**
 * Guards SvelteKit's `window.fetch = ...` monkey-patch in `runtime/client/fetcher.js`
 * against getter-only / read-only `window.fetch` properties injected by preview iframes
 * or hardened browser environments, using a lexical scanner that skips strings, template
 * literals, and comments so brace characters inside literals can never corrupt output.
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

	function findMatchingBlockEnd(source: string, openBraceIdx: number): number {
		let depth = 0;
		let i = openBraceIdx;
		while (i < source.length) {
			const ch = source[i];
			const next = source[i + 1];

			// Skip single-line comments
			if (ch === '/' && next === '/') {
				const nl = source.indexOf('\n', i + 2);
				i = nl === -1 ? source.length : nl + 1;
				continue;
			}
			// Skip block comments
			if (ch === '/' && next === '*') {
				const endComment = source.indexOf('*/', i + 2);
				if (endComment === -1) return -1;
				i = endComment + 2;
				continue;
			}
			// Skip single/double quoted strings
			if (ch === "'" || ch === '"') {
				const quote = ch;
				i++;
				while (i < source.length) {
					if (source[i] === '\\') {
						i += 2;
						continue;
					}
					if (source[i] === quote) {
						i++;
						break;
					}
					i++;
				}
				continue;
			}
			// Skip template literals (preserving nested ${...} scanning)
			if (ch === '`') {
				i++;
				while (i < source.length) {
					if (source[i] === '\\') {
						i += 2;
						continue;
					}
					if (source[i] === '`') {
						i++;
						break;
					}
					if (source[i] === '$' && source[i + 1] === '{') {
						const exprEnd = findMatchingBlockEnd(source, i + 1);
						if (exprEnd === -1) return -1;
						i = exprEnd + 1;
						continue;
					}
					i++;
				}
				continue;
			}

			if (ch === '{') {
				depth++;
			} else if (ch === '}') {
				depth--;
				if (depth === 0) return i;
			}
			i++;
		}
		return -1;
	}

	function wrapWindowFetchAssignments(source: string): string {
		let result = source;
		let searchFrom = 0;

		while (true) {
			const assignIdx = result.indexOf('window.fetch =', searchFrom);
			if (assignIdx === -1) break;

			const braceStart = result.indexOf('{', assignIdx);
			if (braceStart === -1) break;

			const endIdx = findMatchingBlockEnd(result, braceStart);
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
				registerType: 'autoUpdate',
				devOptions: {
					enabled: true,
					type: 'module'
				},
				manifest: {
					id: basePath,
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
							src: `${basePath}pwa-192x192.png`,
							sizes: '192x192',
							type: 'image/png',
							purpose: 'any'
						},
						{
							src: `${basePath}pwa-512x512.png`,
							sizes: '512x512',
							type: 'image/png',
							purpose: 'any'
						},
						{
							src: `${basePath}pwa-maskable-512x512.png`,
							sizes: '512x512',
							type: 'image/png',
							purpose: 'maskable'
						},
						{
							src: `${basePath}favicon.svg`,
							sizes: 'any',
							type: 'image/svg+xml',
							purpose: 'any'
						}
					]
				},
				workbox: {
					globPatterns: ['client/**/*.{js,css,ico,png,svg,webp,woff,woff2}', 'prerendered/**/*.html'],
					navigateFallback: `${basePath}index.html`,
					runtimeCaching: [
						{
							urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'google-fonts-stylesheets',
								expiration: {
									maxEntries: 10,
									maxAgeSeconds: 60 * 60 * 24 * 365
								},
								cacheableResponse: {
									statuses: [0, 200]
								}
							}
						},
						{
							urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'google-fonts-webfonts',
								expiration: {
									maxEntries: 20,
									maxAgeSeconds: 60 * 60 * 24 * 365
								},
								cacheableResponse: {
									statuses: [0, 200]
								}
							}
						},
						{
							urlPattern: /^https:\/\/api\.open-meteo\.com\/v1\/forecast.*/i,
							handler: 'NetworkFirst',
							options: {
								cacheName: 'open-meteo-forecast-cache',
								networkTimeoutSeconds: 8,
								expiration: {
									maxEntries: 12,
									maxAgeSeconds: 60 * 60 * 24
								},
								cacheableResponse: {
									statuses: [0, 200]
								}
							}
						}
					]
				}
			})
		]
	};
});