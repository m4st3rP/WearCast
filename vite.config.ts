import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { SvelteKitPWA } from '@vite-pwa/sveltekit';
import {
	SAFE_ASSIGN_HELPER,
	wrapWindowFetchAssignments
} from './src/lib/utils/safe-fetch-transform.ts';

/**
 * Guards SvelteKit's `window.fetch = ...` monkey-patch in `runtime/client/fetcher.js`
 * against getter-only / read-only `window.fetch` properties injected by preview iframes
 * or hardened browser environments.
 */
function safeSvelteKitFetchPlugin(): Plugin {
	return {
		name: 'safe-sveltekit-fetch',
		enforce: 'pre',
		transform(code, id) {
			const normalizedId = id.replace(/\\/g, '/');
			if (!normalizedId.includes('@sveltejs/kit/src/runtime/client/fetcher.js')) {
				return null;
			}
			const { code: transformed, count } = wrapWindowFetchAssignments(code);
			if (count === 0) {
				this.warn(
					'safe-sveltekit-fetch: matched fetcher.js but found no window.fetch function assignment to guard.'
				);
				return null;
			}
			return {
				code: `${SAFE_ASSIGN_HELPER}\n${transformed}`,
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
					// Open-Meteo forecast caching is intentionally owned exclusively by src/lib/stores/weather.ts
					// so stale offline responses are never disguised as freshly fetched live forecasts.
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
						}
					]
				}
			})
		]
	};
});