import "../chunks/BynlILVK.js";
import { $ as set, A as comment, D as if_block, E as clsx, F as delegated, G as $document, H as template_effect, J as first_child, L as get, M as from_svg, N as text, O as set_text, P as delegate, Q as proxy, T as index, U as user_effect, V as effect, X as only_child, Z as sibling, _ as select_option, a as setup_stores, at as reset, b as head, et as state, f as set_attribute, g as init_select, i as prop, it as next, j as from_html, k as append, nt as pop, o as store_get, q as child, rt as push, tt as user_derived, v as set_style, w as each, y as set_class } from "../chunks/-MMVJuln.js";
import { A as cachedCityEntries, B as calculateUtciBreakdown, E as deriveCalibrationInsight, F as updateWeather, G as formatUtciBreakdown, H as displayTempFromCelsius, I as weather, K as formatWindFromKmh, P as loadSeasonalOfflineEstimate, R as getDateKeyForUtcOffset, U as formatTempDeltaFromCelsius, W as formatTempFromCelsius, Y as QUICK_CITIES, Z as location, _ as setCustomScheduleWindow, b as setSchedulePreset, c as parseNotificationTime, d as calibrationLog, et as requestLocation, g as setActivityProfile, it as mergeCityLists, j as getCachedCityPreview, k as resolveScheduleWindow, l as getPointRecommendation, m as recordComfortFeedback, nt as setLocationManual, p as preferences, q as getWeatherCodeInfo, r as buildDayWeatherSlice, rt as isSameCity, t as Icons, u as getRecommendation, w as undoComfortFeedback, z as resolveLiveHourIndex } from "../chunks/jaI-BnUz.js";
// src/lib/components/HourlyCurve.svelte
var root$1 = from_html(`<div class="font-mono tabular-nums"> </div>`);
var root_1$1 = from_svg(`<line stroke="currentColor" stroke-opacity="0.09" stroke-width="1"></line>`);
var root_2$1 = from_svg(`<rect width="10" rx="2" class="fill-sky-400/35 dark:fill-sky-400/28"></rect>`);
var root_3$1 = from_svg(`<line stroke="#F59E0B" stroke-opacity="0.55" stroke-dasharray="3 3" stroke-width="1.2"></line><text text-anchor="middle" class="fill-amber-600 font-mono text-[9px] font-medium dark:fill-amber-400"> </text>`, 1);
var root_4$1 = from_svg(`<line class="stroke-[#0F62FE]/30 dark:stroke-[#60A5FA]/35" stroke-width="1.2"></line>`);
var root_5$1 = from_svg(`<text text-anchor="middle"> </text>`);
var root_6$1 = from_svg(`<!><g role="button" tabindex="0" class="cursor-pointer focus:outline-none"><rect width="32" fill="transparent"></rect><circle></circle></g><!>`, 1);
var root_7$1 = from_html(`<div class="mb-4"><div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400"><div class="flex items-center gap-4"><span class="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200"><span class="h-0.5 w-3.5 rounded-full bg-[#0F62FE] dark:bg-[#60A5FA]" aria-hidden="true"></span> Felt UTCI</span> <span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-3.5 border-t border-dashed border-slate-400 dark:border-slate-500" aria-hidden="true"></span> Air Temp</span> <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2 rounded-xs bg-sky-400/35 dark:bg-sky-400/30" aria-hidden="true"></span> Rain %</span></div> <!></div> <svg class="h-[136px] w-full select-none sm:h-[148px]" role="img" aria-label="16-hour Air Temperature versus Felt UTCI and Rain Probability chart"><defs><linearGradient id="wearcast-utci-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0F62FE" stop-opacity="0.16"></stop><stop offset="100%" stop-color="#0F62FE" stop-opacity="0.01"></stop></linearGradient></defs><!><text text-anchor="end" class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"> </text><text text-anchor="end" class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"> </text><text text-anchor="end" class="fill-slate-400 font-mono text-[10px] dark:fill-slate-500"> </text><!><!><path fill="url(#wearcast-utci-fill)"></path><path fill="none" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.6" stroke-dasharray="4 3"></path><path fill="none" class="stroke-[#0F62FE] dark:stroke-[#60A5FA]" stroke-width="2.4" stroke-linecap="round"></path><!></svg></div>`);
function HourlyCurve($$anchor, $$props) {
	push($$props, true);
	let sunriseList = prop($$props, "sunriseList", 19, () => []), sunsetList = prop($$props, "sunsetList", 19, () => []);
	const padLeft = 36;
	const padTop = 22;
	const plotW = 586;
	const plotH = 100;
	let activeIndex = user_derived(() => $$props.selectedOffset ?? 0);
	let bounds = user_derived(() => {
		if ($$props.hours.length === 0) return {
			minC: 0,
			maxC: 20
		};
		let minC = 1e400;
		let maxC = -1e400;
		for (const h of $$props.hours) {
			minC = Math.min(minC, h.temp, h.utci);
			maxC = Math.max(maxC, h.temp, h.utci);
		}
		const span = Math.max(4, maxC - minC);
		return {
			minC: minC - span * .14,
			maxC: maxC + span * .14
		};
	});
	function xFor(idx) {
		if ($$props.hours.length <= 1) return 329;
		return padLeft + idx / ($$props.hours.length - 1) * plotW;
	}
	function yFor(tempC) {
		const ratio = (tempC - get(bounds).minC) / Math.max(.1, get(bounds).maxC - get(bounds).minC);
		return padTop + plotH * (1 - ratio);
	}
	function buildSmoothPath(values) {
		if (values.length === 0) return "";
		const pts = values.map((v, i) => ({
			x: xFor(i),
			y: yFor(v)
		}));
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
	let airPath = user_derived(() => buildSmoothPath($$props.hours.map((h) => h.temp)));
	let utciPath = user_derived(() => buildSmoothPath($$props.hours.map((h) => h.utci)));
	let utciAreaPath = user_derived(() => {
		if (!get(utciPath) || $$props.hours.length < 2) return "";
		const lastX = xFor($$props.hours.length - 1).toFixed(1);
		const firstX = xFor(0).toFixed(1);
		const baseY = 122 .toFixed(1);
		return `${get(utciPath)} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
	});
	let daylightMarkers = user_derived(() => {
		if ($$props.hours.length < 2) return [];
		const markers = [];
		const placeIso = (iso, kind) => {
			if (!iso || iso.length < 16) return;
			const datePart = iso.slice(0, 10);
			const hh = Number(iso.slice(11, 13));
			const mm = Number(iso.slice(14, 16));
			if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
			const targetPrefix = `${datePart}T${String(hh).padStart(2, "0")}:00`;
			const idx = $$props.hours.findIndex((h) => h.timeStr === targetPrefix);
			if (idx === -1) return;
			const frac = idx + mm / 60;
			if (frac < 0 || frac > $$props.hours.length - 1) return;
			const x = padLeft + frac / ($$props.hours.length - 1) * plotW;
			markers.push({
				kind,
				label: `${kind === "sunrise" ? "Rise" : "Set"} ${iso.slice(11, 16)}`,
				x
			});
		};
		for (const sr of sunriseList()) placeIso(sr, "sunrise");
		for (const ss of sunsetList()) placeIso(ss, "sunset");
		return markers;
	});
	let yTickTop = user_derived(() => displayTempFromCelsius(get(bounds).maxC, $$props.unitSystem));
	let yTickMid = user_derived(() => displayTempFromCelsius((get(bounds).maxC + get(bounds).minC) / 2, $$props.unitSystem));
	let yTickBot = user_derived(() => displayTempFromCelsius(get(bounds).minC, $$props.unitSystem));
	var fragment = comment();
	var node = first_child(fragment);
	var consequent_4 = ($$anchor) => {
		var div = root_7$1();
		var div_1 = child(div);
		var node_1 = sibling(child(div_1), 2);
		var consequent = ($$anchor) => {
			var div_2 = root$1();
			var text = only_child(div_2, true);
			template_effect(($0) => set_text(text, $0), [() => get(daylightMarkers).map((m) => m.label).join(" · ")]);
			append($$anchor, div_2);
		};
		if_block(node_1, ($$render) => {
			if (get(daylightMarkers).length > 0) $$render(consequent);
		});
		reset(div_1);
		var svg = sibling(div_1, 2);
		set_attribute(svg, "viewBox", "0 0 640 148");
		var node_2 = sibling(child(svg));
		each(node_2, 16, () => [
			0,
			.5,
			1
		], index, ($$anchor, ratio) => {
			const gy = user_derived(() => padTop + plotH * ratio);
			var line = root_1$1();
			set_attribute(line, "x1", padLeft);
			set_attribute(line, "x2", 622);
			template_effect(() => {
				set_attribute(line, "y1", get(gy));
				set_attribute(line, "y2", get(gy));
			});
			append($$anchor, line);
		});
		var text_1 = sibling(node_2);
		set_attribute(text_1, "x", 30);
		set_attribute(text_1, "y", 26);
		var text_2 = only_child(text_1);
		var text_3 = sibling(text_1);
		set_attribute(text_3, "x", 30);
		set_attribute(text_3, "y", 76);
		var text_4 = only_child(text_3);
		var text_5 = sibling(text_3);
		set_attribute(text_5, "x", 30);
		set_attribute(text_5, "y", 126);
		var text_6 = only_child(text_5);
		var node_3 = sibling(text_5);
		each(node_3, 19, () => $$props.hours, (hour) => hour.timeStr, ($$anchor, hour, idx) => {
			var fragment_1 = comment();
			var node_4 = first_child(fragment_1);
			var consequent_1 = ($$anchor) => {
				const barH = user_derived(() => Math.max(3, get(hour).precipProb / 100 * (plotH * .42)));
				const bx = user_derived(() => xFor(get(idx)) - 5);
				var rect = root_2$1();
				template_effect(() => {
					set_attribute(rect, "x", get(bx));
					set_attribute(rect, "y", 122 - get(barH));
					set_attribute(rect, "height", get(barH));
				});
				append($$anchor, rect);
			};
			if_block(node_4, ($$render) => {
				if (get(hour).precipProb >= 10) $$render(consequent_1);
			});
			append($$anchor, fragment_1);
		});
		var node_5 = sibling(node_3);
		each(node_5, 17, () => get(daylightMarkers), (marker) => `${marker.kind}-${marker.label}`, ($$anchor, marker) => {
			var fragment_2 = root_3$1();
			var line_1 = first_child(fragment_2);
			set_attribute(line_1, "y1", padTop);
			set_attribute(line_1, "y2", 122);
			var text_7 = sibling(line_1);
			set_attribute(text_7, "y", 16);
			var text_8 = only_child(text_7, true);
			template_effect(() => {
				set_attribute(line_1, "x1", get(marker).x);
				set_attribute(line_1, "x2", get(marker).x);
				set_attribute(text_7, "x", get(marker).x);
				set_text(text_8, get(marker).label);
			});
			append($$anchor, fragment_2);
		});
		var path = sibling(node_5);
		var path_1 = sibling(path);
		var path_2 = sibling(path_1);
		var node_6 = sibling(path_2);
		each(node_6, 19, () => $$props.hours, (hour) => hour.timeStr, ($$anchor, hour, idx) => {
			const cx = user_derived(() => xFor(get(idx)));
			const cy = user_derived(() => yFor(get(hour).utci));
			const isSelected = user_derived(() => get(activeIndex) === get(hour).offset);
			var fragment_3 = root_6$1();
			var node_7 = first_child(fragment_3);
			var consequent_2 = ($$anchor) => {
				var line_2 = root_4$1();
				set_attribute(line_2, "y1", padTop);
				set_attribute(line_2, "y2", 122);
				template_effect(() => {
					set_attribute(line_2, "x1", get(cx));
					set_attribute(line_2, "x2", get(cx));
				});
				append($$anchor, line_2);
			};
			if_block(node_7, ($$render) => {
				if (get(isSelected)) $$render(consequent_2);
			});
			var g = sibling(node_7);
			var rect_1 = child(g);
			set_attribute(rect_1, "y", padTop);
			set_attribute(rect_1, "height", plotH);
			var circle = sibling(rect_1);
			reset(g);
			var node_8 = sibling(g);
			var consequent_3 = ($$anchor) => {
				var text_9 = root_5$1();
				set_attribute(text_9, "y", 142);
				var text_10 = only_child(text_9, true);
				template_effect(() => {
					set_attribute(text_9, "x", get(cx));
					set_class(text_9, 0, `font-mono text-[10px] ${get(isSelected) ? "fill-[#0F62FE] font-semibold dark:fill-[#60A5FA]" : "fill-slate-400 dark:fill-slate-500"}`);
					set_text(text_10, get(hour).label);
				});
				append($$anchor, text_9);
			};
			if_block(node_8, ($$render) => {
				if (get(idx) === 0 || get(idx) === $$props.hours.length - 1 || get(idx) % 3 === 0) $$render(consequent_3);
			});
			template_effect(($0) => {
				set_attribute(g, "aria-label", `Select ${get(hour).label ?? ""}, felt UTCI ${$0 ?? ""} degrees`);
				set_attribute(rect_1, "x", get(cx) - 16);
				set_attribute(circle, "cx", get(cx));
				set_attribute(circle, "cy", get(cy));
				set_attribute(circle, "r", get(isSelected) ? 5 : 2.5);
				set_class(circle, 0, clsx(get(isSelected) ? "fill-[#0F62FE] stroke-white stroke-2 dark:fill-[#60A5FA] dark:stroke-[#151B23]" : "fill-[#0F62FE]/70 dark:fill-[#60A5FA]/70"));
			}, [() => displayTempFromCelsius(get(hour).utci, $$props.unitSystem)]);
			delegated("click", g, () => $$props.onSelect(get(hour).offset));
			delegated("keydown", g, (e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					$$props.onSelect(get(hour).offset);
				}
			});
			append($$anchor, fragment_3);
		});
		reset(svg);
		reset(div);
		template_effect(() => {
			set_text(text_2, `${get(yTickTop) ?? ""}°`);
			set_text(text_4, `${get(yTickMid) ?? ""}°`);
			set_text(text_6, `${get(yTickBot) ?? ""}°`);
			set_attribute(path, "d", get(utciAreaPath));
			set_attribute(path_1, "d", get(airPath));
			set_attribute(path_2, "d", get(utciPath));
		});
		append($$anchor, div);
	};
	if_block(node, ($$render) => {
		if ($$props.hours.length >= 2) $$render(consequent_4);
	});
	append($$anchor, fragment);
	pop();
}
delegate(["click", "keydown"]);
// src/routes/+page.svelte
var root = from_html(`<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"><p> </p> <button type="button" class="min-h-[40px] shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900">Retry Live Weather</button></div>`);
var root_1 = from_html(`<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"><p>Showing seasonal offline estimate (not live weather). Outfit tiers still reflect your personal thresholds.</p> <button type="button" class="min-h-[40px] shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900">Retry Live Weather</button></div>`);
var root_2 = from_html(`<div class="rounded-2xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]"><p class="text-sm font-medium text-slate-600 dark:text-slate-300"> </p></div>`);
var root_3 = from_html(`<section aria-label="Offline Weather State" class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-100"> </h1> <p class="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300"> </p> <div class="mt-5 flex flex-wrap items-center justify-center gap-3"><button type="button" class="min-h-[44px] rounded-xl bg-[#0F62FE] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0043CE]">Retry Live Weather</button> <button type="button" class="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800">Preview Seasonal Estimate</button></div></section>`);
var root_4 = from_html(`<button type="button" class="min-h-[40px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">Back to Now</button>`);
var root_5 = from_html(`<button type="button"> </button>`);
var root_6 = from_html(`<span class="lg:hidden"> </span>`);
var root_7 = from_html(`<option> </option>`);
var root_8 = from_html(`<div class="flex items-center gap-1.5 text-xs"><label for="window-start" class="sr-only">Start hour</label> <select id="window-start" class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select> <span class="text-slate-400">to</span> <label for="window-end" class="sr-only">End hour</label> <select id="window-end" class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select></div>`);
var root_9 = from_html(`<div class="rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-[#0D1117]"><div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span class="font-semibold text-slate-800 dark:text-slate-200"> </span> <span class="font-mono tabular-nums"> </span></div> <p class="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300"> </p></div>`);
var root_10 = from_html(`<p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300"> </p>`);
var root_11 = from_html(`<div class="mt-5 space-y-3"><div class="grid grid-cols-1 gap-3 sm:grid-cols-3"></div> <!></div>`);
var root_12 = from_html(`<li class="flex items-start gap-2"><span class="mt-0.5 text-[#0F62FE] dark:text-[#60A5FA]"><!></span> <span> </span></li>`);
var root_13 = from_html(`<ul class="mt-4 space-y-1.5 border-t border-slate-200/80 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300"></ul>`);
var root_14 = from_html(`<button type="button" class="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"><!> <span>Undo</span></button>`);
var root_15 = from_html(`<p class="text-xs text-[#0F62FE] dark:text-[#60A5FA]"> </p>`);
var root_16 = from_html(`<button type="button"><span class="font-mono text-xs font-medium tabular-nums"> </span> <span class="text-slate-700 dark:text-slate-200"><!></span> <span class="font-mono text-sm font-semibold tabular-nums"> </span> <span class="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400"> </span> <span class="mt-0.5 text-slate-500 dark:text-slate-400"><!></span></button>`);
var root_17 = from_html(`<p class="mt-2 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400" data-testid="utci-breakdown"> </p>`);
var root_18 = from_html(`<span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400"> </span>`);
var root_19 = from_html(`<p class="mt-2 text-xs text-red-600 dark:text-red-400" role="alert"> </p>`);
var root_20 = from_html(`<span class="inline-flex items-center gap-1 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300"><!> <span> </span></span>`);
var root_21 = from_html(`<button type="button" class="flex min-h-[48px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-[#0F62FE] dark:hover:text-[#60A5FA]"><div class="min-w-0"><div> </div> <div class="truncate text-xs text-slate-500 dark:text-slate-400"> </div></div> <div class="flex shrink-0 items-center gap-2.5"><!> <span> </span></div></button>`);
var root_22 = from_html(`<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"><div class="space-y-6 lg:col-span-7"><section aria-label="Outfit Recommendation" class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-[#151B23]"><div class="flex flex-wrap items-start justify-between gap-4"><div class="space-y-1"><div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400"><span> </span> <span aria-hidden="true">·</span> <span> </span> <span aria-hidden="true">·</span> <span class="font-semibold text-slate-700 dark:text-slate-200"> </span></div> <h1 class="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white"> </h1></div> <!></div> <div class="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 lg:hidden dark:bg-[#0D1117]"><div class="flex items-center gap-2.5"><span class="text-slate-700 dark:text-slate-200"><!></span> <span class="font-display text-xl font-bold text-slate-950 tabular-nums dark:text-white"> </span> <span class="text-xs text-slate-500 dark:text-slate-400"> </span></div> <div class="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300"> </div></div> <div class="mt-5 space-y-3"><div class="flex flex-wrap items-center justify-between gap-3"><div role="group" aria-label="Activity profile" class="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#0D1117]"></div> <p class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"> <!></p></div> <div class="flex flex-wrap items-center justify-between gap-2"><div class="flex min-w-0 max-w-full items-center gap-1.5"><span class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400"><!> <span class="hidden sm:inline">Window:</span></span> <div role="group" aria-label="Out-of-house schedule window" class="no-scrollbar inline-flex max-w-full flex-nowrap overflow-x-auto rounded-xl bg-slate-100 p-0.5 dark:bg-[#0D1117]"></div></div> <!></div></div> <div class="mt-6 grid grid-cols-1 divide-y divide-slate-200/80 border-y border-slate-200/80 sm:grid-cols-2 sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800"><div class="flex items-start gap-3.5 py-4 sm:border-r sm:border-b sm:border-slate-200/80 sm:pr-5 dark:sm:border-slate-800"><span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F62FE]/10 text-[#0F62FE] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]"><!></span> <div class="min-w-0"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Base & Outer Layer</p> <p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100"> </p> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400"> </p></div></div> <div class="flex items-start gap-3.5 py-4 sm:border-b sm:border-slate-200/80 sm:pl-5 dark:sm:border-slate-800"><span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><!></span> <div class="min-w-0"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Bottoms</p> <p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100"> </p> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400"> </p></div></div> <div class="flex items-start gap-3.5 py-4 sm:border-r sm:border-slate-200/80 sm:pr-5 dark:sm:border-slate-800"><span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><!></span> <div class="min-w-0"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Footwear</p> <p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100"> </p></div></div> <div class="flex items-start gap-3.5 py-4 sm:pl-5"><span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><!></span> <div class="min-w-0"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Accessories</p> <p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100"> </p></div></div></div> <!> <!> <div class="mt-5 space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800"><div class="flex flex-wrap items-center justify-between gap-3"><div><p class="text-xs font-medium text-slate-700 dark:text-slate-200">How does this outfit feel?</p> <p class="text-xs text-slate-500 dark:text-slate-400" role="status"><!></p></div> <div class="flex flex-wrap items-center gap-2"><button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]">Too Cold</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]">Just Right</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[#0F62FE] hover:text-[#0F62FE] dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]">Too Warm</button> <!></div></div> <!></div></section> <section aria-label="Hourly Outfit Timeline" class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-[#151B23]"><div class="mb-3 flex items-center justify-between gap-3"><div><h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Next 16 Hours</h2> <p class="text-xs text-slate-500 dark:text-slate-400">Select any hour on the curve or strip to inspect its outfit and weather.</p></div> <span class="font-mono text-xs text-slate-400 tabular-nums">UTCI</span></div> <!> <div class="no-scrollbar flex gap-2.5 overflow-x-auto pb-2"></div></section></div> <div class="space-y-6 lg:col-span-5"><section aria-label="Current Weather Conditions" class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><div class="flex items-start justify-between gap-4"><div><p class="text-xs font-medium text-slate-500 dark:text-slate-400"> </p> <div class="mt-2 flex items-baseline gap-3"><span class="font-display text-5xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white"> </span> <div class="text-sm text-slate-600 dark:text-slate-300"><div class="font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]"> </div> <div class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"> </div></div></div> <!></div> <div class="flex items-center gap-2"><span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 dark:bg-[#0D1117] dark:text-slate-100"><!></span> <button type="button" aria-label="Refresh weather data" class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"><!></button></div></div> <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-200/80 pt-5 dark:border-slate-800"><div><dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><!> <span>Wind</span></dt> <dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> <!></dd></div> <div><dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><!> <span>Rain / Precip</span></dt> <dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> <!></dd></div> <div><dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><!> <span>Humidity</span></dt> <dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> </dd></div> <div><dt class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><!> <span>UV Index</span></dt> <dd class="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> </dd></div></dl> <div class="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800"><div class="flex items-center justify-between gap-2 text-xs"><span class="font-semibold text-slate-800 dark:text-slate-200">Felt Temp Comfort Band</span> <span class="font-medium text-[#0F62FE] dark:text-[#60A5FA]"> </span></div> <div class="mt-3 space-y-2"><div class="relative"><div class="grid h-2 w-full grid-cols-6 gap-0.5 overflow-hidden rounded-full" aria-hidden="true"><span class="bg-sky-700/80 dark:bg-sky-500/80"></span> <span class="bg-sky-500/80 dark:bg-sky-400/75"></span> <span class="bg-teal-400/80 dark:bg-teal-400/70"></span> <span class="bg-emerald-400/80 dark:bg-emerald-400/75"></span> <span class="bg-amber-400/85 dark:bg-amber-400/80"></span> <span class="bg-orange-500/85 dark:bg-orange-400/85"></span></div> <div class="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow-sm transition-all duration-300 dark:border-[#151B23] dark:bg-white" aria-hidden="true"></div></div> <div class="flex justify-between text-[11px] text-slate-400 dark:text-slate-500"><span>Freezing</span> <span>Mild</span> <span>Hot</span></div> <p class="pt-1 text-xs text-slate-600 dark:text-slate-300"> </p> <p class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"> </p></div></div></section> <section aria-label="Quick City Switcher" class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><div class="flex items-center justify-between gap-3"><h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Locations</h2> <button type="button" class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"><!> <span>Use GPS</span></button></div> <!> <div class="mt-4 divide-y divide-slate-100 dark:divide-slate-800"></div></section></div></div>`);
var root_23 = from_html(`<div class="space-y-6"><!> <!></div>`);
function _page($$anchor, $$props) {
	push($$props, true);
	const $location = () => store_get(location, "$location", $$stores);
	const $preferences = () => store_get(preferences, "$preferences", $$stores);
	const $weather = () => store_get(weather, "$weather", $$stores);
	const $calibrationLog = () => store_get(calibrationLog, "$calibrationLog", $$stores);
	const $cachedCityEntries = () => store_get(cachedCityEntries, "$cachedCityEntries", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let selectedHourOffset = state(null);
	let feedbackNote = state(null);
	let lastFeedbackEntry = state(null);
	let nowMs = state(proxy(Date.now()));
	user_effect(() => {
		const id = setInterval(() => {
			set(nowMs, Date.now(), true);
		}, 6e4);
		return () => clearInterval(id);
	});
	let activeCoordsKey = user_derived(() => $location().lat !== null && $location().lon !== null ? `${$location().lat.toFixed(3)},${$location().lon.toFixed(3)}` : "");
	let lastCoordsKey = "";
	user_effect(() => {
		if (get(activeCoordsKey) && get(activeCoordsKey) !== lastCoordsKey) {
			if (lastCoordsKey !== "") set(selectedHourOffset, null);
			lastCoordsKey = get(activeCoordsKey);
		}
	});
	const activityOptions = [
		{
			id: "casual",
			label: "Casual"
		},
		{
			id: "commute",
			label: "Commute"
		},
		{
			id: "active",
			label: "Active"
		}
	];
	const scheduleOptions = [
		{
			id: "now",
			label: "Now"
		},
		{
			id: "commute",
			label: "Commute"
		},
		{
			id: "workday",
			label: "Workday"
		},
		{
			id: "evening",
			label: "Evening"
		},
		{
			id: "custom",
			label: "Custom"
		}
	];
	const hourChoices = Array.from({ length: 24 }, (_, i) => i);
	let activeScheduleWindow = user_derived(() => resolveScheduleWindow($preferences()));
	let currentHourIdx = user_derived(() => {
		if (!$weather().data) return 0;
		return resolveLiveHourIndex($weather().data, new Date(get(nowMs)));
	});
	let useLiveHourlyNow = user_derived(() => {
		if (!$weather().data) return false;
		const fetchedMs = Date.parse($weather().data.fetchedAt);
		return Boolean($weather().data.isStaleCache) || !Number.isNaN(fetchedMs) && get(nowMs) - fetchedMs >= 27e5;
	});
	let upcomingHours = user_derived(() => {
		if (!$weather().data) return [];
		const h = $weather().data.hourly;
		const start = Math.max(0, get(currentHourIdx));
		const end = Math.min(h.time.length, start + 16);
		const items = [];
		for (let idx = start; idx < end; idx++) {
			const offset = idx - start;
			const timeStr = h.time[idx];
			const label = offset === 0 ? "Now" : timeStr.slice(11, 16);
			const pointRec = getPointRecommendation({
				utci: h.utci[idx],
				precipProb: h.precipProb[idx],
				windSpeed: h.windSpeed[idx],
				uvIndex: h.isDay[idx] ? h.uvIndex[idx] : 0,
				weatherCode: h.weatherCode[idx],
				precipMm: h.precipitation?.[idx] ?? 0
			}, $preferences());
			const codeInfo = getWeatherCodeInfo(h.weatherCode[idx], h.isDay[idx]);
			items.push({
				offset,
				idx,
				label,
				timeStr,
				temp: h.temp[idx],
				utci: h.utci[idx],
				humidity: h.humidity[idx],
				precipProb: h.precipProb[idx],
				precipMm: h.precipitation?.[idx] ?? 0,
				solar: h.shortwaveRadiation?.[idx] ?? 0,
				windSpeed: h.windSpeed[idx],
				uvIndex: h.uvIndex[idx],
				isDay: h.isDay[idx],
				weatherCode: h.weatherCode[idx],
				icon: codeInfo.icon,
				conditionLabel: codeInfo.label,
				rec: pointRec
			});
		}
		return items;
	});
	let dayRecommendation = user_derived(() => {
		if (!$weather().data) return null;
		const liveDate = getDateKeyForUtcOffset($weather().data.utcOffsetSeconds, new Date(get(nowMs)));
		if (get(activeScheduleWindow)) {
			const targetDate = $weather().data.dailyDays.find((d) => d.date === liveDate)?.date ?? $weather().data.currentDate;
			const targetHour = parseNotificationTime($preferences().notificationTime).hours;
			const slice = buildDayWeatherSlice($weather().data, targetDate, targetHour, get(activeScheduleWindow));
			if (slice) return getRecommendation(slice, $preferences(), void 0, "day");
		}
		const h = $weather().data.hourly;
		const start = Math.max(0, get(currentHourIdx));
		const end = Math.min(h.time.length, start + 16);
		const liveHour = get(upcomingHours)[0];
		const windowWeather = {
			...$weather().data,
			currentDate: liveDate,
			current: get(useLiveHourlyNow) && liveHour ? {
				...$weather().data.current,
				time: liveHour.timeStr,
				temp: liveHour.temp,
				utci: liveHour.utci,
				humidity: liveHour.humidity,
				windSpeed: liveHour.windSpeed,
				uvIndex: liveHour.uvIndex,
				weatherCode: liveHour.weatherCode,
				isDay: liveHour.isDay,
				precipitation: liveHour.precipMm,
				shortwaveRadiation: liveHour.solar
			} : $weather().data.current,
			hourly: {
				time: h.time.slice(start, end),
				temp: h.temp.slice(start, end),
				utci: h.utci.slice(start, end),
				humidity: h.humidity.slice(start, end),
				windSpeed: h.windSpeed.slice(start, end),
				precipProb: h.precipProb.slice(start, end),
				precipitation: h.precipitation?.slice(start, end),
				shortwaveRadiation: h.shortwaveRadiation?.slice(start, end),
				uvIndex: h.uvIndex.slice(start, end),
				weatherCode: h.weatherCode.slice(start, end),
				isDay: h.isDay.slice(start, end)
			}
		};
		return getRecommendation(windowWeather, $preferences(), void 0, "current");
	});
	let inspectedHour = user_derived(() => {
		if (get(selectedHourOffset) === null) return null;
		return get(upcomingHours).find((item) => item.offset === get(selectedHourOffset)) ?? null;
	});
	let activeOutfit = user_derived(() => {
		if (get(inspectedHour)) return get(inspectedHour).rec;
		return get(dayRecommendation);
	});
	let accessoriesIcon = user_derived(() => {
		if (!get(activeOutfit)) return "umbrella";
		if (get(activeOutfit).isSnowing || get(activeOutfit).isFreezingPrecip) return "snow";
		if (get(activeOutfit).isRaining && !get(activeOutfit).isUmbrellaUnsafeWind) return "umbrella";
		if (get(activeOutfit).isHighUv) return "sun-uv";
		return "check";
	});
	let currentCondition = user_derived(() => {
		if (!$weather().data) return null;
		if (get(useLiveHourlyNow) && get(upcomingHours)[0]) return getWeatherCodeInfo(get(upcomingHours)[0].weatherCode, get(upcomingHours)[0].isDay);
		return getWeatherCodeInfo($weather().data.current.weatherCode, $weather().data.current.isDay);
	});
	let displayedConditions = user_derived(() => {
		if (!$weather().data) return null;
		if (get(inspectedHour)) return {
			label: `${get(inspectedHour).label} · ${get(inspectedHour).conditionLabel}`,
			shortLabel: get(inspectedHour).conditionLabel,
			icon: get(inspectedHour).icon,
			tempC: get(inspectedHour).temp,
			utciC: get(inspectedHour).utci,
			windKmh: get(inspectedHour).windSpeed,
			precipProb: get(inspectedHour).precipProb,
			humidity: get(inspectedHour).humidity,
			uvIndex: get(inspectedHour).uvIndex,
			solar: get(inspectedHour).solar
		};
		const liveHour = get(useLiveHourlyNow) ? get(upcomingHours)[0] : null;
		return {
			label: `${get(currentCondition)?.label || "Current Conditions"} · ${$location().name}`,
			shortLabel: get(currentCondition)?.label || "Current",
			icon: get(currentCondition)?.icon ?? "partly-cloudy",
			tempC: liveHour ? liveHour.temp : $weather().data.current.temp,
			utciC: liveHour ? liveHour.utci : $weather().data.current.utci,
			windKmh: liveHour ? liveHour.windSpeed : $weather().data.current.windSpeed,
			precipProb: get(upcomingHours)[0]?.precipProb ?? $weather().data.daily.precipProbMax,
			humidity: liveHour ? liveHour.humidity : $weather().data.current.humidity,
			uvIndex: liveHour ? liveHour.uvIndex : $weather().data.current.uvIndex,
			solar: liveHour ? liveHour.solar : $weather().data.current.shortwaveRadiation ?? get(upcomingHours)[0]?.solar ?? 0
		};
	});
	let utciBreakdownText = user_derived(() => {
		if (!get(displayedConditions)) return "";
		const breakdown = calculateUtciBreakdown(get(displayedConditions).tempC, get(displayedConditions).humidity, get(displayedConditions).windKmh, get(displayedConditions).solar);
		return formatUtciBreakdown(breakdown, $preferences().unitSystem);
	});
	let sunriseList = user_derived(() => ($weather().data?.dailyDays ?? []).slice(0, 2).map((d) => d.sunrise).filter((s) => Boolean(s)));
	let sunsetList = user_derived(() => ($weather().data?.dailyDays ?? []).slice(0, 2).map((d) => d.sunset).filter((s) => Boolean(s)));
	let quickSwitchCities = user_derived(() => mergeCityLists($location().savedCities, QUICK_CITIES, 5));
	let formattedSensitivity = user_derived(() => formatTempDeltaFromCelsius($preferences().sensitivity, $preferences().unitSystem, {
		signed: true,
		allowHalf: true
	}));
	let calibrationInsight = user_derived(() => deriveCalibrationInsight($calibrationLog()));
	let cacheAgeLabel = user_derived(() => {
		if (!$weather().data?.fetchedAt) return "";
		const diffMins = Math.max(1, Math.round((get(nowMs) - Date.parse($weather().data.fetchedAt)) / 6e4));
		if (diffMins < 60) return `${diffMins}m ago`;
		return `${Math.round(diffMins / 60)}h ago`;
	});
	function setActivity(profile) {
		setActivityProfile(profile);
	}
	function handleFeedback(verdict, deltaC, label) {
		const cond = get(displayedConditions);
		const res = recordComfortFeedback({
			verdict,
			deltaC,
			utciC: cond?.utciC ?? 15,
			windKmh: cond?.windKmh ?? 10
		});
		set(lastFeedbackEntry, res.entry, true);
		const updatedText = formatTempDeltaFromCelsius($preferences().sensitivity, $preferences().unitSystem, {
			signed: true,
			allowHalf: true
		});
		if (deltaC === 0) set(feedbackNote, `Saved — comfort calibration stays at ${updatedText}.`);
		else if (!res.changed) set(feedbackNote, `Already at maximum offset (${updatedText}) — adjust individual thresholds in Settings.`);
		else set(feedbackNote, `Noted (${label}) — sensitivity calibrated to ${updatedText}.`);
	}
	function handleUndoFeedback() {
		if (!get(lastFeedbackEntry)) return;
		undoComfortFeedback(get(lastFeedbackEntry));
		set(lastFeedbackEntry, null);
		const restoredText = formatTempDeltaFromCelsius($preferences().sensitivity, $preferences().unitSystem, {
			signed: true,
			allowHalf: true
		});
		set(feedbackNote, `Undone — sensitivity restored to ${restoredText}.`);
	}
	function formatTemp(celsius) {
		return formatTempFromCelsius(celsius, $preferences().unitSystem);
	}
	function displayNum(celsius) {
		return displayTempFromCelsius(celsius, $preferences().unitSystem);
	}
	function isHourSelected(offset) {
		return get(selectedHourOffset) === offset || get(selectedHourOffset) === null && offset === 0;
	}
	function getCityPreview(city) {
		return getCachedCityPreview($cachedCityEntries(), city.lat, city.lon, new Date(get(nowMs)));
	}
	function padHour(h) {
		return `${String(h).padStart(2, "0")}:00`;
	}
	var div = root_23();
	head("1uha8ag", ($$anchor) => {
		effect(() => {
			$document.title = "WearCast — Today's Outfit";
		});
	});
	var node = child(div);
	var consequent = ($$anchor) => {
		var div_1 = root();
		var p = child(div_1);
		var text = only_child(p);
		var button = sibling(p, 2);
		reset(div_1);
		template_effect(() => set_text(text, `Offline — showing cached forecast from ${get(cacheAgeLabel) ?? ""}${$weather().error ? ` (${$weather().error})` : ""}.`));
		delegated("click", button, () => updateWeather({ force: true }));
		append($$anchor, div_1);
	};
	var consequent_1 = ($$anchor) => {
		var div_2 = root_1();
		var button_1 = sibling(child(div_2), 2);
		reset(div_2);
		delegated("click", button_1, () => updateWeather({ force: true }));
		append($$anchor, div_2);
	};
	if_block(node, ($$render) => {
		if ($weather().data?.isStaleCache) $$render(consequent);
		else if ($weather().data?.isOfflineFallback) $$render(consequent_1, 1);
	});
	var node_1 = sibling(node, 2);
	var consequent_2 = ($$anchor) => {
		var div_3 = root_2();
		var p_1 = child(div_3);
		var text_1 = only_child(p_1);
		reset(div_3);
		template_effect(() => set_text(text_1, `Loading forecast and thermal model for ${($location().name || "your location") ?? ""}...`));
		append($$anchor, div_3);
	};
	var consequent_3 = ($$anchor) => {
		var section = root_3();
		var h1 = child(section);
		var text_2 = only_child(h1);
		var p_2 = sibling(h1, 2);
		var text_3 = only_child(p_2, true);
		var div_4 = sibling(p_2, 2);
		var button_2 = child(div_4);
		var button_3 = sibling(button_2, 2);
		reset(div_4);
		reset(section);
		template_effect(() => {
			set_text(text_2, `No Cached Forecast for ${($location().name || "This City") ?? ""}`);
			set_text(text_3, $weather().error);
		});
		delegated("click", button_2, () => updateWeather({ force: true }));
		delegated("click", button_3, function(...$$args) {
			loadSeasonalOfflineEstimate?.apply(this, $$args);
		});
		append($$anchor, section);
	};
	var consequent_18 = ($$anchor) => {
		var div_5 = root_22();
		var div_6 = child(div_5);
		var section_1 = child(div_6);
		var div_7 = child(section_1);
		var div_8 = child(div_7);
		var div_9 = child(div_8);
		var span = child(div_9);
		var text_4 = only_child(span, true);
		var span_1 = sibling(span, 4);
		var text_5 = only_child(span_1, true);
		var span_2 = sibling(span_1, 4);
		var text_6 = only_child(span_2, true);
		reset(div_9);
		var h1_1 = sibling(div_9, 2);
		var text_7 = only_child(h1_1, true);
		reset(div_8);
		var node_2 = sibling(div_8, 2);
		var consequent_4 = ($$anchor) => {
			var button_4 = root_4();
			delegated("click", button_4, () => set(selectedHourOffset, null));
			append($$anchor, button_4);
		};
		if_block(node_2, ($$render) => {
			if (get(inspectedHour)) $$render(consequent_4);
		});
		reset(div_7);
		var div_10 = sibling(div_7, 2);
		var div_11 = child(div_10);
		var span_3 = child(div_11);
		var node_3 = child(span_3);
		Icons(node_3, {
			get name() {
				return get(displayedConditions).icon;
			},
			size: 18
		});
		reset(span_3);
		var span_4 = sibling(span_3, 2);
		var text_8 = only_child(span_4);
		var span_5 = sibling(span_4, 2);
		var text_9 = only_child(span_5, true);
		reset(div_11);
		var div_12 = sibling(div_11, 2);
		var text_10 = only_child(div_12);
		reset(div_10);
		var div_13 = sibling(div_10, 2);
		var div_14 = child(div_13);
		var div_15 = child(div_14);
		each(div_15, 21, () => activityOptions, (option) => option.id, ($$anchor, option) => {
			var button_5 = root_5();
			var text_11 = only_child(button_5, true);
			template_effect(() => {
				set_attribute(button_5, "aria-pressed", $preferences().activityProfile === get(option).id);
				set_class(button_5, 1, `min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${$preferences().activityProfile === get(option).id ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
				set_text(text_11, get(option).label);
			});
			delegated("click", button_5, () => setActivity(get(option).id));
			append($$anchor, button_5);
		});
		reset(div_15);
		var p_3 = sibling(div_15, 2);
		var text_12 = child(p_3);
		var node_4 = sibling(text_12);
		var consequent_5 = ($$anchor) => {
			var span_6 = root_6();
			var text_13 = only_child(span_6);
			template_effect(() => set_text(text_13, `· ${get(utciBreakdownText) ?? ""}`));
			append($$anchor, span_6);
		};
		if_block(node_4, ($$render) => {
			if (get(utciBreakdownText)) $$render(consequent_5);
		});
		reset(p_3);
		reset(div_14);
		var div_16 = sibling(div_14, 2);
		var div_17 = child(div_16);
		var span_7 = child(div_17);
		var node_5 = child(span_7);
		Icons(node_5, {
			name: "clock",
			size: 13
		});
		next(2);
		reset(span_7);
		var div_18 = sibling(span_7, 2);
		each(div_18, 21, () => scheduleOptions, (opt) => opt.id, ($$anchor, opt) => {
			var button_6 = root_5();
			var text_14 = only_child(button_6, true);
			template_effect(() => {
				set_attribute(button_6, "aria-pressed", $preferences().schedulePreset === get(opt).id);
				set_class(button_6, 1, `min-h-[34px] shrink-0 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors sm:px-2.5 ${$preferences().schedulePreset === get(opt).id ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
				set_text(text_14, get(opt).label);
			});
			delegated("click", button_6, () => {
				set(selectedHourOffset, null);
				setSchedulePreset(get(opt).id);
			});
			append($$anchor, button_6);
		});
		reset(div_18);
		reset(div_17);
		var node_6 = sibling(div_17, 2);
		var consequent_6 = ($$anchor) => {
			var div_19 = root_8();
			var select = sibling(child(div_19), 2);
			each(select, 20, () => hourChoices.slice(0, 23), (h) => h, ($$anchor, h) => {
				var option_1 = root_7();
				var text_15 = only_child(option_1, true);
				var option_1_value = {};
				template_effect(($0) => {
					set_text(text_15, $0);
					if (option_1_value !== (option_1_value = h)) option_1.value = (option_1.__value = option_1_value) ?? "";
				}, [() => padHour(h)]);
				append($$anchor, option_1);
			});
			reset(select);
			var select_value;
			init_select(select);
			var select_1 = sibling(select, 6);
			each(select_1, 20, () => hourChoices.slice(1), (h) => h, ($$anchor, h) => {
				var option_2 = root_7();
				var text_16 = only_child(option_2, true);
				var option_2_value = {};
				template_effect(($0) => {
					option_2.disabled = h <= $preferences().customWindowStart;
					set_text(text_16, $0);
					if (option_2_value !== (option_2_value = h)) option_2.value = (option_2.__value = option_2_value) ?? "";
				}, [() => padHour(h)]);
				append($$anchor, option_2);
			});
			reset(select_1);
			var select_1_value;
			init_select(select_1);
			reset(div_19);
			template_effect(() => {
				if (select_value !== (select_value = $preferences().customWindowStart)) select.value = (select.__value = select_value) ?? "", select_option(select, select_value);
				if (select_1_value !== (select_1_value = $preferences().customWindowEnd)) select_1.value = (select_1.__value = select_1_value) ?? "", select_option(select_1, select_1_value);
			});
			delegated("change", select, (e) => {
				const start = Number(e.currentTarget.value);
				const end = Math.max(start + 1, $preferences().customWindowEnd);
				setCustomScheduleWindow(start, end);
			});
			delegated("change", select_1, (e) => {
				const end = Number(e.currentTarget.value);
				const start = Math.min($preferences().customWindowStart, end - 1);
				setCustomScheduleWindow(start, end);
			});
			append($$anchor, div_19);
		};
		if_block(node_6, ($$render) => {
			if ($preferences().schedulePreset === "custom") $$render(consequent_6);
		});
		reset(div_16);
		reset(div_13);
		var div_20 = sibling(div_13, 2);
		var div_21 = child(div_20);
		var span_8 = child(div_21);
		var node_7 = child(span_8);
		Icons(node_7, {
			get name() {
				return get(activeOutfit).topIcon;
			},
			size: 19
		});
		reset(span_8);
		var div_22 = sibling(span_8, 2);
		var p_4 = sibling(child(div_22), 2);
		var text_17 = only_child(p_4, true);
		var p_5 = sibling(p_4, 2);
		var text_18 = only_child(p_5);
		reset(div_22);
		reset(div_21);
		var div_23 = sibling(div_21, 2);
		var span_9 = child(div_23);
		var node_8 = child(span_9);
		Icons(node_8, {
			get name() {
				return get(activeOutfit).bottomIcon;
			},
			size: 19
		});
		reset(span_9);
		var div_24 = sibling(span_9, 2);
		var p_6 = sibling(child(div_24), 2);
		var text_19 = only_child(p_6, true);
		var p_7 = sibling(p_6, 2);
		var text_20 = only_child(p_7);
		reset(div_24);
		reset(div_23);
		var div_25 = sibling(div_23, 2);
		var span_10 = child(div_25);
		var node_9 = child(span_10);
		Icons(node_9, {
			name: "footwear",
			size: 19
		});
		reset(span_10);
		var div_26 = sibling(span_10, 2);
		var p_8 = sibling(child(div_26), 2);
		var text_21 = only_child(p_8, true);
		reset(div_26);
		reset(div_25);
		var div_27 = sibling(div_25, 2);
		var span_11 = child(div_27);
		var node_10 = child(span_11);
		Icons(node_10, {
			get name() {
				return get(accessoriesIcon);
			},
			size: 19
		});
		reset(span_11);
		var div_28 = sibling(span_11, 2);
		var p_9 = sibling(child(div_28), 2);
		var text_22 = only_child(p_9, true);
		reset(div_28);
		reset(div_27);
		reset(div_20);
		var node_11 = sibling(div_20, 2);
		var consequent_8 = ($$anchor) => {
			var div_29 = root_11();
			var div_30 = child(div_29);
			each(div_30, 21, () => get(dayRecommendation).phases, (phase) => `${phase.dateStr}-${phase.label}`, ($$anchor, phase) => {
				var div_31 = root_9();
				var div_32 = child(div_31);
				var span_12 = child(div_32);
				var text_23 = only_child(span_12, true);
				var span_13 = sibling(span_12, 2);
				var text_24 = only_child(span_13, true);
				reset(div_32);
				var p_10 = sibling(div_32, 2);
				var text_25 = only_child(p_10, true);
				reset(div_31);
				template_effect(($0) => {
					set_text(text_23, get(phase).label);
					set_text(text_24, $0);
					set_text(text_25, get(phase).tops);
				}, [() => formatTemp(get(phase).perceivedUtci)]);
				append($$anchor, div_31);
			});
			reset(div_30);
			var node_12 = sibling(div_30, 2);
			var consequent_7 = ($$anchor) => {
				var p_11 = root_10();
				var text_26 = only_child(p_11, true);
				template_effect(() => set_text(text_26, get(dayRecommendation).layeringAdvice));
				append($$anchor, p_11);
			};
			if_block(node_12, ($$render) => {
				if (get(dayRecommendation).layeringAdvice) $$render(consequent_7);
			});
			reset(div_29);
			append($$anchor, div_29);
		};
		if_block(node_11, ($$render) => {
			if (!get(inspectedHour) && get(dayRecommendation).phases.length > 0) $$render(consequent_8);
		});
		var node_13 = sibling(node_11, 2);
		var consequent_9 = ($$anchor) => {
			var ul = root_13();
			each(ul, 20, () => get(dayRecommendation).advisories, (advisory) => advisory, ($$anchor, advisory) => {
				var li = root_12();
				var span_14 = child(li);
				var node_14 = child(span_14);
				Icons(node_14, {
					name: "check",
					size: 14
				});
				reset(span_14);
				var span_15 = sibling(span_14, 2);
				var text_27 = only_child(span_15, true);
				reset(li);
				template_effect(() => set_text(text_27, advisory));
				append($$anchor, li);
			});
			reset(ul);
			append($$anchor, ul);
		};
		if_block(node_13, ($$render) => {
			if (!get(inspectedHour) && get(dayRecommendation).advisories.length > 0) $$render(consequent_9);
		});
		var div_33 = sibling(node_13, 2);
		var div_34 = child(div_33);
		var div_35 = child(div_34);
		var p_12 = sibling(child(div_35), 2);
		var node_15 = child(p_12);
		var consequent_10 = ($$anchor) => {
			var text_28 = text();
			template_effect(() => set_text(text_28, get(feedbackNote)));
			append($$anchor, text_28);
		};
		var alternate = ($$anchor) => {
			var text_29 = text();
			template_effect(() => set_text(text_29, `Quick-tune your thermal sensitivity (${get(formattedSensitivity) ?? ""})`));
			append($$anchor, text_29);
		};
		if_block(node_15, ($$render) => {
			if (get(feedbackNote)) $$render(consequent_10);
			else $$render(alternate, -1);
		});
		reset(p_12);
		reset(div_35);
		var div_36 = sibling(div_35, 2);
		var button_7 = child(div_36);
		var button_8 = sibling(button_7, 2);
		var button_9 = sibling(button_8, 2);
		var node_16 = sibling(button_9, 2);
		var consequent_11 = ($$anchor) => {
			var button_10 = root_14();
			var node_17 = child(button_10);
			Icons(node_17, {
				name: "undo",
				size: 13
			});
			next(2);
			reset(button_10);
			delegated("click", button_10, handleUndoFeedback);
			append($$anchor, button_10);
		};
		if_block(node_16, ($$render) => {
			if (get(lastFeedbackEntry)) $$render(consequent_11);
		});
		reset(div_36);
		reset(div_34);
		var node_18 = sibling(div_34, 2);
		var consequent_12 = ($$anchor) => {
			var p_13 = root_15();
			var text_30 = only_child(p_13, true);
			template_effect(() => set_text(text_30, get(calibrationInsight)));
			append($$anchor, p_13);
		};
		if_block(node_18, ($$render) => {
			if (get(calibrationInsight)) $$render(consequent_12);
		});
		reset(div_33);
		reset(section_1);
		var section_2 = sibling(section_1, 2);
		var node_19 = sibling(child(section_2), 2);
		HourlyCurve(node_19, {
			get hours() {
				return get(upcomingHours);
			},
			get selectedOffset() {
				return get(selectedHourOffset);
			},
			get unitSystem() {
				return $preferences().unitSystem;
			},
			get sunriseList() {
				return get(sunriseList);
			},
			get sunsetList() {
				return get(sunsetList);
			},
			onSelect: (offset) => set(selectedHourOffset, offset === 0 ? null : offset, true)
		});
		var div_37 = sibling(node_19, 2);
		each(div_37, 21, () => get(upcomingHours), (hour) => hour.timeStr, ($$anchor, hour) => {
			var button_11 = root_16();
			var span_16 = child(button_11);
			var text_31 = only_child(span_16, true);
			var span_17 = sibling(span_16, 2);
			var node_20 = child(span_17);
			Icons(node_20, {
				get name() {
					return get(hour).icon;
				},
				size: 20
			});
			reset(span_17);
			var span_18 = sibling(span_17, 2);
			var text_32 = only_child(span_18);
			var span_19 = sibling(span_18, 2);
			var text_33 = only_child(span_19);
			var span_20 = sibling(span_19, 2);
			var node_21 = child(span_20);
			Icons(node_21, {
				get name() {
					return get(hour).rec.topIcon;
				},
				size: 15
			});
			reset(span_20);
			reset(button_11);
			template_effect(($0, $1, $2, $3) => {
				set_attribute(button_11, "aria-label", `Inspect outfit for ${get(hour).label ?? ""}, feels like ${$0 ?? ""}`);
				set_attribute(button_11, "aria-pressed", $1);
				set_class(button_11, 1, `flex min-w-[82px] shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-center transition-colors ${$2 ?? ""}`);
				set_text(text_31, get(hour).label);
				set_text(text_32, `${$3 ?? ""}°`);
				set_text(text_33, `${get(hour).precipProb ?? ""}% rain`);
				set_attribute(span_20, "title", get(hour).rec.tops);
			}, [
				() => formatTemp(get(hour).utci),
				() => isHourSelected(get(hour).offset),
				() => isHourSelected(get(hour).offset) ? "border-[#0F62FE] bg-[#0F62FE]/8 text-slate-950 dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-white" : "border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:border-slate-700",
				() => displayNum(get(hour).utci)
			]);
			delegated("click", button_11, () => set(selectedHourOffset, get(hour).offset === 0 ? null : get(hour).offset, true));
			append($$anchor, button_11);
		});
		reset(div_37);
		reset(section_2);
		reset(div_6);
		var div_38 = sibling(div_6, 2);
		var section_3 = child(div_38);
		var div_39 = child(section_3);
		var div_40 = child(div_39);
		var p_14 = child(div_40);
		var text_34 = only_child(p_14, true);
		var div_41 = sibling(p_14, 2);
		var span_21 = child(div_41);
		var text_35 = only_child(span_21);
		var div_42 = sibling(span_21, 2);
		var div_43 = child(div_42);
		var text_36 = only_child(div_43);
		var div_44 = sibling(div_43, 2);
		var text_37 = only_child(div_44);
		reset(div_42);
		reset(div_41);
		var node_22 = sibling(div_41, 2);
		var consequent_13 = ($$anchor) => {
			var p_15 = root_17();
			var text_38 = only_child(p_15, true);
			template_effect(() => set_text(text_38, get(utciBreakdownText)));
			append($$anchor, p_15);
		};
		if_block(node_22, ($$render) => {
			if (get(utciBreakdownText)) $$render(consequent_13);
		});
		reset(div_40);
		var div_45 = sibling(div_40, 2);
		var span_22 = child(div_45);
		var node_23 = child(span_22);
		Icons(node_23, {
			get name() {
				return get(displayedConditions).icon;
			},
			size: 26
		});
		reset(span_22);
		var button_12 = sibling(span_22, 2);
		var node_24 = child(button_12);
		{
			let $0 = user_derived(() => $weather().loading ? "animate-spin" : "");
			Icons(node_24, {
				name: "refresh",
				size: 17,
				get class() {
					return get($0);
				}
			});
		}
		reset(button_12);
		reset(div_45);
		reset(div_39);
		var dl = sibling(div_39, 2);
		var div_46 = child(dl);
		var dt = child(div_46);
		var node_25 = child(dt);
		Icons(node_25, {
			name: "wind",
			size: 14
		});
		next(2);
		reset(dt);
		var dd = sibling(dt, 2);
		var text_39 = child(dd);
		var node_26 = sibling(text_39);
		var consequent_14 = ($$anchor) => {
			var span_23 = root_18();
			var text_40 = only_child(span_23);
			template_effect(($0) => set_text(text_40, `Window peak ${$0 ?? ""}`), [() => formatWindFromKmh(get(dayRecommendation).effectiveWindKmh, $preferences().unitSystem)]);
			append($$anchor, span_23);
		};
		if_block(node_26, ($$render) => {
			if (!get(inspectedHour) && get(dayRecommendation).effectiveWindKmh >= 24 && get(dayRecommendation).effectiveWindKmh > get(displayedConditions).windKmh + 5) $$render(consequent_14);
		});
		reset(dd);
		reset(div_46);
		var div_47 = sibling(div_46, 2);
		var dt_1 = child(div_47);
		var node_27 = child(dt_1);
		Icons(node_27, {
			name: "droplet",
			size: 14
		});
		next(2);
		reset(dt_1);
		var dd_1 = sibling(dt_1, 2);
		var text_41 = child(dd_1);
		var node_28 = sibling(text_41);
		var consequent_15 = ($$anchor) => {
			var span_24 = root_18();
			var text_42 = only_child(span_24);
			template_effect(() => set_text(text_42, `Window peak ${get(dayRecommendation).effectivePrecipProb ?? ""}%`));
			append($$anchor, span_24);
		};
		if_block(node_28, ($$render) => {
			if (!get(inspectedHour) && get(dayRecommendation).effectivePrecipProb >= $preferences().umbrellaProb && get(dayRecommendation).effectivePrecipProb > get(displayedConditions).precipProb) $$render(consequent_15);
		});
		reset(dd_1);
		reset(div_47);
		var div_48 = sibling(div_47, 2);
		var dt_2 = child(div_48);
		var node_29 = child(dt_2);
		Icons(node_29, {
			name: "humidity",
			size: 14
		});
		next(2);
		reset(dt_2);
		var dd_2 = sibling(dt_2, 2);
		var text_43 = only_child(dd_2);
		reset(div_48);
		var div_49 = sibling(div_48, 2);
		var dt_3 = child(div_49);
		var node_30 = child(dt_3);
		Icons(node_30, {
			name: "sun-uv",
			size: 14
		});
		next(2);
		reset(dt_3);
		var dd_3 = sibling(dt_3, 2);
		var text_44 = only_child(dd_3, true);
		reset(div_49);
		reset(dl);
		var div_50 = sibling(dl, 2);
		var div_51 = child(div_50);
		var span_25 = sibling(child(div_51), 2);
		var text_45 = only_child(span_25, true);
		reset(div_51);
		var div_52 = sibling(div_51, 2);
		var div_53 = child(div_52);
		var div_54 = sibling(child(div_53), 2);
		reset(div_53);
		var p_16 = sibling(div_53, 4);
		var text_46 = only_child(p_16, true);
		var p_17 = sibling(p_16, 2);
		var text_47 = only_child(p_17, true);
		reset(div_52);
		reset(div_50);
		reset(section_3);
		var section_4 = sibling(section_3, 2);
		var div_55 = child(section_4);
		var button_13 = sibling(child(div_55), 2);
		var node_31 = child(button_13);
		Icons(node_31, {
			name: "compass",
			size: 14
		});
		next(2);
		reset(button_13);
		reset(div_55);
		var node_32 = sibling(div_55, 2);
		var consequent_16 = ($$anchor) => {
			var p_18 = root_19();
			var text_48 = only_child(p_18, true);
			template_effect(() => set_text(text_48, $location().error));
			append($$anchor, p_18);
		};
		if_block(node_32, ($$render) => {
			if ($location().error) $$render(consequent_16);
		});
		var div_56 = sibling(node_32, 2);
		each(div_56, 21, () => get(quickSwitchCities), (city) => `${city.name}-${city.lat}-${city.lon}`, ($$anchor, city) => {
			const preview = user_derived(() => getCityPreview(get(city)));
			const active = user_derived(() => isSameCity($location(), get(city)));
			var button_14 = root_21();
			var div_57 = child(button_14);
			var div_58 = child(div_57);
			var text_49 = only_child(div_58, true);
			var div_59 = sibling(div_58, 2);
			var text_50 = only_child(div_59, true);
			reset(div_57);
			var div_60 = sibling(div_57, 2);
			var node_33 = child(div_60);
			var consequent_17 = ($$anchor) => {
				var span_26 = root_20();
				var node_34 = child(span_26);
				Icons(node_34, {
					get name() {
						return get(preview).icon;
					},
					size: 14
				});
				var span_27 = sibling(node_34, 2);
				var text_51 = only_child(span_27);
				reset(span_26);
				template_effect(($0) => set_text(text_51, `${$0 ?? ""}°`), [() => displayNum(get(preview).tempC)]);
				append($$anchor, span_26);
			};
			if_block(node_33, ($$render) => {
				if (get(preview)) $$render(consequent_17);
			});
			var span_28 = sibling(node_33, 2);
			var text_52 = only_child(span_28, true);
			reset(div_60);
			reset(button_14);
			template_effect(() => {
				set_class(div_58, 1, `truncate text-sm font-medium ${get(active) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-900 dark:text-slate-100"}`);
				set_text(text_49, get(city).name);
				set_text(text_50, get(city).country);
				set_class(span_28, 1, `text-xs font-medium ${get(active) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-400"}`);
				set_text(text_52, get(active) ? "Active" : "Switch");
			});
			delegated("click", button_14, () => {
				set(selectedHourOffset, null);
				setLocationManual(get(city).name, get(city).lat, get(city).lon, get(city).country);
			});
			append($$anchor, button_14);
		});
		reset(div_56);
		reset(section_4);
		reset(div_38);
		reset(div_5);
		template_effect(($0, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10) => {
			set_text(text_4, get(inspectedHour) ? `Inspecting ${get(inspectedHour).label}` : get(activeScheduleWindow) ? `${get(activeScheduleWindow).label} (${get(activeScheduleWindow).shortRange})` : "Today's Outfit");
			set_text(text_5, $location().name || "Selected Location");
			set_text(text_6, get(activeOutfit).thermalBand.label);
			set_text(text_7, get(activeOutfit).tops);
			set_text(text_8, `${$0 ?? ""}°`);
			set_text(text_9, get(displayedConditions).shortLabel);
			set_text(text_10, `H ${$1 ?? ""}° · L ${$2 ?? ""}° · ${get(displayedConditions).precipProb ?? ""}%`);
			set_text(text_12, `Felt UTCI ${$3 ?? ""} · ${get(activeOutfit).thermalBand.shortLabel ?? ""}`);
			set_text(text_17, get(activeOutfit).baseLayer);
			set_text(text_18, `Outer: ${get(activeOutfit).outerLayer ?? ""}`);
			set_text(text_19, get(activeOutfit).bottoms);
			set_text(text_20, `Shorts threshold: ${$4 ?? ""}`);
			set_text(text_21, get(activeOutfit).footwear);
			set_text(text_22, get(activeOutfit).accessoriesText);
			set_text(text_34, get(displayedConditions).label);
			set_text(text_35, `${$5 ?? ""}°`);
			set_text(text_36, `UTCI ${$6 ?? ""}`);
			set_text(text_37, `H ${$7 ?? ""}° · L ${$8 ?? ""}°`);
			set_text(text_39, `${$9 ?? ""} `);
			set_text(text_41, `${get(displayedConditions).precipProb ?? ""}% `);
			set_text(text_43, `${get(displayedConditions).humidity ?? ""}%`);
			set_text(text_44, $10);
			set_text(text_45, get(activeOutfit).thermalBand.label);
			set_style(div_54, `left: ${get(activeOutfit).comfortPositionPct ?? ""}%`);
			set_text(text_46, get(activeOutfit).thermalBand.description);
			set_text(text_47, get(activeOutfit).nextTierHint);
		}, [
			() => displayNum(get(displayedConditions).tempC),
			() => displayNum($weather().data.daily.tempMax),
			() => displayNum($weather().data.daily.tempMin),
			() => formatTemp(get(inspectedHour) ? get(displayedConditions).utciC : get(dayRecommendation).representativeUtciC),
			() => formatTemp($preferences().shortsTemp),
			() => displayNum(get(displayedConditions).tempC),
			() => formatTemp(get(displayedConditions).utciC),
			() => displayNum($weather().data.daily.tempMax),
			() => displayNum($weather().data.daily.tempMin),
			() => formatWindFromKmh(get(displayedConditions).windKmh, $preferences().unitSystem),
			() => get(displayedConditions).uvIndex.toFixed(1)
		]);
		delegated("click", button_7, () => handleFeedback("cold", .5, "Too Cold"));
		delegated("click", button_8, () => handleFeedback("right", 0, "Just Right"));
		delegated("click", button_9, () => handleFeedback("warm", -.5, "Too Warm"));
		delegated("click", button_12, () => updateWeather({ force: true }));
		delegated("click", button_13, () => requestLocation());
		append($$anchor, div_5);
	};
	if_block(node_1, ($$render) => {
		if ($weather().loading && !$weather().data) $$render(consequent_2);
		else if (!$weather().data && $weather().error) $$render(consequent_3, 1);
		else if ($weather().data && get(activeOutfit) && get(dayRecommendation) && get(displayedConditions)) $$render(consequent_18, 2);
	});
	reset(div);
	append($$anchor, div);
	pop();
	$$cleanup();
}
delegate(["click", "change"]);
export { _page as component };
