<script lang="ts">
	import { displayTempFromCelsius, type UnitSystem } from '$lib/utils/utci';

	export interface HourlyCurvePoint {
		offset: number;
		label: string;
		timeStr: string;
		temp: number; // °C
		utci: number; // °C
		precipProb: number; // %
		isDay: boolean;
	}

	let {
		hours,
		selectedOffset,
		unitSystem,
		sunriseList = [],
		sunsetList = [],
		onSelect
	}: {
		hours: HourlyCurvePoint[];
		selectedOffset: number | null;
		unitSystem: UnitSystem;
		sunriseList?: string[];
		sunsetList?: string[];
		onSelect: (offset: number) => void;
	} = $props();

	const width = 640;
	const height = 148;
	const padLeft = 36;
	const padRight = 18;
	const padTop = 22;
	const padBottom = 26;
	const plotW = width - padLeft - padRight;
	const plotH = height - padTop - padBottom;

	let activeIndex = $derived(selectedOffset ?? 0);

	let bounds = $derived.by(() => {
		if (hours.length === 0) return { minC: 0, maxC: 20 };
		let minC = Infinity;
		let maxC = -Infinity;
		for (const h of hours) {
			minC = Math.min(minC, h.temp, h.utci);
			maxC = Math.max(maxC, h.temp, h.utci);
		}
		const span = Math.max(4, maxC - minC);
		return {
			minC: minC - span * 0.14,
			maxC: maxC + span * 0.14
		};
	});

	function xFor(idx: number): number {
		if (hours.length <= 1) return padLeft + plotW / 2;
		return padLeft + (idx / (hours.length - 1)) * plotW;
	}

	function yFor(tempC: number): number {
		const ratio = (tempC - bounds.minC) / Math.max(0.1, bounds.maxC - bounds.minC);
		return padTop + plotH * (1 - ratio);
	}

	function buildSmoothPath(values: number[]): string {
		if (values.length === 0) return '';
		const pts = values.map((v, i) => ({ x: xFor(i), y: yFor(v) }));
		if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
		let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
		for (let i = 0; i < pts.length - 1; i++) {
			const p0 = pts[i];
			const p1 = pts[i + 1];
			const midX = ((p0.x + p1.x) / 2).toFixed(1);
			d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
		}
		return d;
	}

	let airPath = $derived(buildSmoothPath(hours.map((h) => h.temp)));
	let utciPath = $derived(buildSmoothPath(hours.map((h) => h.utci)));
	let utciAreaPath = $derived.by(() => {
		if (!utciPath || hours.length < 2) return '';
		const lastX = xFor(hours.length - 1).toFixed(1);
		const firstX = xFor(0).toFixed(1);
		const baseY = (padTop + plotH).toFixed(1);
		return `${utciPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
	});

	interface DaylightMarker {
		kind: 'sunrise' | 'sunset';
		label: string;
		x: number;
	}

	let daylightMarkers = $derived.by((): DaylightMarker[] => {
		if (hours.length < 2) return [];
		const markers: DaylightMarker[] = [];

		const placeIso = (iso: string, kind: 'sunrise' | 'sunset') => {
			if (!iso || iso.length < 16) return;
			const datePart = iso.slice(0, 10);
			const hh = Number(iso.slice(11, 13));
			const mm = Number(iso.slice(14, 16));
			if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
			const targetPrefix = `${datePart}T${String(hh).padStart(2, '0')}:00`;
			const idx = hours.findIndex((h) => h.timeStr === targetPrefix);
			if (idx === -1) return;
			const frac = idx + mm / 60;
			if (frac < 0 || frac > hours.length - 1) return;
			const x = padLeft + (frac / (hours.length - 1)) * plotW;
			markers.push({
				kind,
				label: `${kind === 'sunrise' ? 'Rise' : 'Set'} ${iso.slice(11, 16)}`,
				x
			});
		};

		for (const sr of sunriseList) placeIso(sr, 'sunrise');
		for (const ss of sunsetList) placeIso(ss, 'sunset');
		return markers;
	});

	let yTickTop = $derived(displayTempFromCelsius(bounds.maxC, unitSystem));
	let yTickMid = $derived(displayTempFromCelsius((bounds.maxC + bounds.minC) / 2, unitSystem));
	let yTickBot = $derived(displayTempFromCelsius(bounds.minC, unitSystem));
</script>

{#if hours.length >= 2}
	<div class="mb-4">
		<div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
			<div class="flex items-center gap-4">
				<span class="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
					<span class="h-0.5 w-3.5 rounded-full bg-[#0F62FE] dark:bg-[#60A5FA]" aria-hidden="true"></span>
					Felt UTCI
				</span>
				<span class="inline-flex items-center gap-1.5">
					<span class="h-0.5 w-3.5 border-t border-dashed border-slate-400 dark:border-slate-500" aria-hidden="true"></span>
					Air Temp
				</span>
				<span class="inline-flex items-center gap-1.5">
					<span class="h-2.5 w-2 rounded-xs bg-sky-400/35 dark:bg-sky-400/30" aria-hidden="true"></span>
					Rain %
				</span>
			</div>
			{#if daylightMarkers.length > 0}
				<div class="font-mono tabular-nums">
					{daylightMarkers.map((m) => m.label).join(' · ')}
				</div>
			{/if}
		</div>

		<svg
			viewBox="0 0 {width} {height}"
			class="h-[136px] w-full select-none sm:h-[148px]"
			role="img"
			aria-label="16-hour Air Temperature versus Felt UTCI and Rain Probability chart"
		>
			<defs>
				<linearGradient id="wearcast-utci-fill" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color="#0F62FE" stop-opacity="0.16" />
					<stop offset="100%" stop-color="#0F62FE" stop-opacity="0.01" />
				</linearGradient>
			</defs>

			<!-- Subtle horizontal gridlines -->
			{#each [0, 0.5, 1] as ratio, gIdx (gIdx)}
				{@const gy = padTop + plotH * ratio}
				<line
					x1={padLeft}
					y1={gy}
					x2={width - padRight}
					y2={gy}
					stroke="currentColor"
					stroke-opacity="0.09"
					stroke-width="1"
				/>
			{/each}

			<!-- Y-axis temperature ticks -->
			<text
				x={padLeft - 6}
				y={padTop + 4}
				text-anchor="end"
				class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"
			>
				{yTickTop}°
			</text>
			<text
				x={padLeft - 6}
				y={padTop + plotH / 2 + 4}
				text-anchor="end"
				class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"
			>
				{yTickMid}°
			</text>
			<text
				x={padLeft - 6}
				y={padTop + plotH + 4}
				text-anchor="end"
				class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"
			>
				{yTickBot}°
			</text>

			<!-- Rain probability vertical bars along the baseline -->
			{#each hours as hour, idx (hour.timeStr)}
				{#if hour.precipProb >= 10}
					{@const barH = Math.max(3, (hour.precipProb / 100) * (plotH * 0.42))}
					{@const bx = xFor(idx) - 5}
					<rect
						x={bx}
						y={padTop + plotH - barH}
						width="10"
						height={barH}
						rx="2"
						class="fill-sky-400/35 dark:fill-sky-400/28"
					/>
				{/if}
			{/each}

			<!-- Sunrise / Sunset vertical markers -->
			{#each daylightMarkers as marker (`${marker.kind}-${marker.label}`)}
				<line
					x1={marker.x}
					y1={padTop}
					x2={marker.x}
					y2={padTop + plotH}
					stroke="#F59E0B"
					stroke-opacity="0.55"
					stroke-dasharray="3 3"
					stroke-width="1.2"
				/>
				<text
					x={marker.x}
					y={padTop - 6}
					text-anchor="middle"
					class="fill-amber-600 font-mono text-[9px] font-medium dark:fill-amber-400"
				>
					{marker.label}
				</text>
			{/each}

			<!-- UTCI gradient area + curves -->
			<path d={utciAreaPath} fill="url(#wearcast-utci-fill)" />

			<path
				d={airPath}
				fill="none"
				stroke="currentColor"
				stroke-opacity="0.42"
				stroke-width="1.6"
				stroke-dasharray="4 3"
			/>

			<path
				d={utciPath}
				fill="none"
				class="stroke-[#0F62FE] dark:stroke-[#60A5FA]"
				stroke-width="2.4"
				stroke-linecap="round"
			/>

			<!-- Interactive hour selection nodes & X-axis time ticks -->
			{#each hours as hour, idx (hour.timeStr)}
				{@const cx = xFor(idx)}
				{@const cy = yFor(hour.utci)}
				{@const isSelected = activeIndex === hour.offset}

				{#if isSelected}
					<line
						x1={cx}
						y1={padTop}
						x2={cx}
						y2={padTop + plotH}
						class="stroke-[#0F62FE]/30 dark:stroke-[#60A5FA]/35"
						stroke-width="1.2"
					/>
				{/if}

				<g
					role="button"
					tabindex="0"
					aria-label="Select {hour.label}, felt UTCI {displayTempFromCelsius(hour.utci, unitSystem)} degrees"
					onclick={() => onSelect(hour.offset)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							onSelect(hour.offset);
						}
					}}
					class="cursor-pointer focus:outline-none"
				>
					<!-- Generous invisible hit column for easy clicking/tapping -->
					<rect
						x={cx - 16}
						y={padTop}
						width="32"
						height={plotH}
						fill="transparent"
					/>
					<circle
						cx={cx}
						cy={cy}
						r={isSelected ? 5 : 2.5}
						class={isSelected
							? 'fill-[#0F62FE] stroke-white stroke-2 dark:fill-[#60A5FA] dark:stroke-[#151B23]'
							: 'fill-[#0F62FE]/70 dark:fill-[#60A5FA]/70'}
					/>
				</g>

				{#if idx === 0 || idx === hours.length - 1 || idx % 3 === 0}
					<text
						x={cx}
						y={height - 6}
						text-anchor="middle"
						class="font-mono text-[10px] {isSelected
							? 'fill-[#0F62FE] font-semibold dark:fill-[#60A5FA]'
							: 'fill-slate-400 dark:fill-slate-500'}"
					>
						{hour.label}
					</text>
				{/if}
			{/each}
		</svg>
	</div>
{/if}
