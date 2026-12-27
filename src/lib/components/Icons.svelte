<script lang="ts">
	import type { WeatherIconKind } from '$lib/utils/utci';
	import type { GarmentIconKind } from '$lib/utils/recommendation';

	export type UiIconKind =
		| WeatherIconKind
		| GarmentIconKind
		| 'pin'
		| 'search'
		| 'refresh'
		| 'calendar'
		| 'sliders'
		| 'bell'
		| 'check'
		| 'wind'
		| 'droplet'
		| 'sun-uv'
		| 'humidity'
		| 'close'
		| 'compass'
		| 'home'
		| 'chevron-down'
		| 'trash'
		| 'star'
		| 'undo'
		| 'suitcase'
		| 'clock'
		| 'copy';

	let {
		name,
		size = 20,
		class: className = ''
	}: {
		name: UiIconKind;
		size?: number;
		class?: string;
	} = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={className}
>
	{#if name === 'clear-day' || name === 'sun-uv'}
		<circle cx="12" cy="12" r="4" />
		<path d="M12 2v2" />
		<path d="M12 20v2" />
		<path d="m4.93 4.93 1.41 1.41" />
		<path d="m17.66 17.66 1.41 1.41" />
		<path d="M2 12h2" />
		<path d="M20 12h2" />
		<path d="m6.34 17.66-1.41 1.41" />
		<path d="m19.07 4.93-1.41 1.41" />
	{:else if name === 'clear-night'}
		<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
	{:else if name === 'partly-cloudy'}
		<path d="M12 2v2" />
		<path d="m4.93 4.93 1.41 1.41" />
		<path d="M20 12h2" />
		<path d="m19.07 4.93-1.41 1.41" />
		<path d="M15.947 12.65a4 4 0 0 0-5.925-4.128" />
		<path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" />
	{:else if name === 'cloudy'}
		<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
	{:else if name === 'fog'}
		<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
		<path d="M4 18h16" />
		<path d="M6 21h12" />
	{:else if name === 'drizzle' || name === 'rain'}
		<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
		<path d="M8 19v2" />
		<path d="M12 17v4" />
		<path d="M16 19v2" />
	{:else if name === 'snow'}
		<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
		<path d="M8 19h.01" />
		<path d="M12 17h.01" />
		<path d="M12 21h.01" />
		<path d="M16 19h.01" />
	{:else if name === 'storm'}
		<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
		<path d="m13 12-3 5h4l-3 5" />
	{:else if name === 'tshirt'}
		<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
	{:else if name === 'sweater'}
		<path d="M16 3a4 4 0 0 1-8 0L4 5l-2 9 3 1 1-5v11h12V10l1 5 3-1-2-9-4-2Z" />
		<path d="M8 21h8" />
	{:else if name === 'light-jacket' || name === 'rain-jacket' || name === 'heavy-jacket'}
		<path d="M15 3a3 3 0 0 1-6 0L4.5 5 2 14l3 1 1.5-5V21h11V10l1.5 5 3-1L19.5 5 15 3Z" />
		<path d="M12 6v15" />
		{#if name === 'heavy-jacket'}
			<path d="M6.5 13h4" />
			<path d="M13.5 13h4" />
		{/if}
		{#if name === 'rain-jacket'}
			<path d="M9 3c0-1 .8-1.5 3-1.5S15 2 15 3" />
		{/if}
	{:else if name === 'shorts'}
		<path d="M5 4h14l1 12-6-1-2-5-2 5-6 1L5 4Z" />
		<path d="M5 8h14" />
	{:else if name === 'pants'}
		<path d="M6 3h12l1 18h-5l-2-10-2 10H5L6 3Z" />
		<path d="M6 7h12" />
	{:else if name === 'footwear'}
		<path d="M4 16v2a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-1a3 3 0 0 0-2.5-2.96L14 13l-2-4H7v4l-3 3Z" />
	{:else if name === 'umbrella' || name === 'accessories'}
		<path d="M22 12a10.06 10.06 0 0 0-20 0Z" />
		<path d="M12 12v8a2 2 0 0 0 4 0" />
		<path d="M12 2v1" />
	{:else if name === 'pin'}
		<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
		<circle cx="12" cy="10" r="3" />
	{:else if name === 'search'}
		<circle cx="11" cy="11" r="8" />
		<path d="m21 21-4.3-4.3" />
	{:else if name === 'refresh'}
		<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
		<path d="M21 3v5h-5" />
		<path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
		<path d="M8 16H3v5" />
	{:else if name === 'calendar'}
		<rect width="18" height="18" x="3" y="4" rx="2" />
		<path d="M16 2v4" />
		<path d="M8 2v4" />
		<path d="M3 10h18" />
	{:else if name === 'sliders'}
		<line x1="21" x2="14" y1="4" y2="4" />
		<line x1="10" x2="3" y1="4" y2="4" />
		<line x1="21" x2="12" y1="12" y2="12" />
		<line x1="8" x2="3" y1="12" y2="12" />
		<line x1="21" x2="16" y1="20" y2="20" />
		<line x1="12" x2="3" y1="20" y2="20" />
		<line x1="14" x2="14" y1="2" y2="6" />
		<line x1="8" x2="8" y1="10" y2="14" />
		<line x1="16" x2="16" y1="18" y2="22" />
	{:else if name === 'bell'}
		<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
		<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
	{:else if name === 'check'}
		<path d="M20 6 9 17l-5-5" />
	{:else if name === 'wind'}
		<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
		<path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
		<path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
	{:else if name === 'droplet' || name === 'humidity'}
		<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
	{:else if name === 'close'}
		<path d="M18 6 6 18" />
		<path d="m6 6 12 12" />
	{:else if name === 'compass'}
		<circle cx="12" cy="12" r="10" />
		<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
	{:else if name === 'home'}
		<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
		<polyline points="9 22 9 12 15 12 15 22" />
	{:else if name === 'chevron-down'}
		<path d="m6 9 6 6 6-6" />
	{:else if name === 'trash'}
		<path d="M3 6h18" />
		<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
		<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
	{:else if name === 'star'}
		<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
	{:else if name === 'undo'}
		<path d="M3 7v6h6" />
		<path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
	{:else if name === 'suitcase'}
		<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
		<rect width="16" height="13" x="4" y="7" rx="2" />
		<path d="M10 12h4" />
	{:else if name === 'clock'}
		<circle cx="12" cy="12" r="10" />
		<polyline points="12 6 12 12 16 14" />
	{:else if name === 'copy'}
		<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
		<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
	{/if}
</svg>
