import "../chunks/BynlILVK.js";
import { $ as set, A as comment, B as proxy_selection, D as if_block, F as delegated, G as $document, H as template_effect, J as first_child, L as get, N as text, O as set_text, P as delegate, Q as proxy, U as user_effect, V as effect, X as only_child, Z as sibling, a as setup_stores, at as reset, b as head, d as remove_input_defaults, et as state, f as set_attribute, g as init_select, h as bind_select_value, it as next, j as from_html, k as append, nt as pop, o as store_get, p as set_checked, q as child, rt as push, tt as user_derived, w as each, y as set_class } from "../chunks/-MMVJuln.js";
import { F as updateWeather, H as displayTempFromCelsius, I as weather, J as round1, K as formatWindFromKmh, P as loadSeasonalOfflineEstimate, R as getDateKeyForUtcOffset, W as formatTempFromCelsius, Z as location, a as diffCalendarDays, c as parseNotificationTime, g as setActivityProfile, k as resolveScheduleWindow, p as preferences, q as getWeatherCodeInfo, r as buildDayWeatherSlice, t as Icons, u as getRecommendation } from "../chunks/jaI-BnUz.js";
// src/lib/utils/packing.ts
var PACKING_CATEGORY_LABELS = {
	tops: "Base & Mid-Layers",
	outerwear: "Outerwear",
	bottoms: "Bottoms",
	footwear: "Footwear",
	accessories: "Rain, Sun & Cold Gear"
};
/**
* Generates a consolidated, weather-driven packing list across any date range
* within the 14-day Open-Meteo forecast window.
*/
function generatePackingList(weather, prefs, startDate, endDate, windowRange) {
	const selectedDays = weather.dailyDays.filter((d) => diffCalendarDays(startDate, d.date) >= 0 && diffCalendarDays(d.date, endDate) >= 0);
	if (selectedDays.length === 0) return null;
	const dayCount = selectedDays.length;
	let tempMinC = 1e400;
	let tempMaxC = -1e400;
	let utciMinC = 1e400;
	let utciMaxC = -1e400;
	let rainyDays = 0;
	let snowyDays = 0;
	let windyDays = 0;
	let highUvDays = 0;
	const counts = {
		tshirts: 0,
		longSleeves: 0,
		sweaters: 0,
		lightJacket: 0,
		windShell: 0,
		rainShell: 0,
		hoodedWaterproof: 0,
		heavyCoat: 0,
		insulatedWaterproof: 0,
		shorts: 0,
		longPants: 0,
		insulatedPants: 0,
		waterResistantPants: 0,
		everydaySneakers: 0,
		breathableSandals: 0,
		waterproofShoes: 0,
		snowTractionBoots: 0,
		insulatedBoots: 0,
		umbrella: 0,
		sunglassesSpf: 0,
		glovesBeanie: 0,
		scarf: 0
	};
	for (const day of selectedDays) {
		tempMinC = Math.min(tempMinC, day.tempMin);
		tempMaxC = Math.max(tempMaxC, day.tempMax);
		utciMinC = Math.min(utciMinC, day.utciMin);
		utciMaxC = Math.max(utciMaxC, day.utciMax);
		const slice = buildDayWeatherSlice(weather, day.date, 8, windowRange);
		if (!slice) continue;
		const rec = getRecommendation(slice, prefs, void 0, "day");
		if (rec.isRaining) rainyDays++;
		if (rec.isSnowing || rec.isFreezingPrecip) snowyDays++;
		if (rec.isWindy) windyDays++;
		if (rec.isHighUv && !rec.isRaining && !rec.isSnowing && !rec.isFreezingPrecip) highUvDays++;
		if (/t-shirt|tee/i.test(rec.baseLayer)) counts.tshirts++;
		else if (/long.?sleeve/i.test(rec.baseLayer)) counts.longSleeves++;
		else counts.sweaters++;
		const hasWarmPhase = rec.phases.some((p) => /t-shirt|tee/i.test(p.tops));
		const hasSweaterPhase = rec.phases.some((p) => /sweater|hoodie/i.test(p.tops));
		if (hasWarmPhase && !/t-shirt|tee/i.test(rec.baseLayer)) counts.tshirts++;
		if (hasSweaterPhase && !/sweater/i.test(rec.baseLayer)) counts.sweaters++;
		if (/insulated waterproof/i.test(rec.outerLayer)) counts.insulatedWaterproof++;
		else if (/heavy winter coat/i.test(rec.outerLayer)) counts.heavyCoat++;
		else if (/hooded waterproof/i.test(rec.outerLayer)) counts.hoodedWaterproof++;
		else if (/rain shell/i.test(rec.outerLayer)) counts.rainShell++;
		else if (/wind/i.test(rec.outerLayer)) counts.windShell++;
		else if (/light jacket/i.test(rec.outerLayer)) counts.lightJacket++;
		if (rec.bottoms === "Shorts") counts.shorts++;
		else if (rec.bottoms === "Insulated / Lined Pants") counts.insulatedPants++;
		else if (rec.bottoms === "Water-Resistant Pants") counts.waterResistantPants++;
		else counts.longPants++;
		if (/traction|snow/i.test(rec.footwear)) counts.snowTractionBoots++;
		else if (/insulated boots/i.test(rec.footwear)) counts.insulatedBoots++;
		else if (/waterproof/i.test(rec.footwear)) counts.waterproofShoes++;
		else if (/sandals/i.test(rec.footwear)) counts.breathableSandals++;
		else counts.everydaySneakers++;
		if (rec.accessories.includes("Compact Umbrella")) counts.umbrella++;
		if (rec.accessories.includes("Sunglasses & SPF")) counts.sunglassesSpf++;
		if (rec.accessories.includes("Warm Gloves")) counts.glovesBeanie++;
		if (rec.accessories.includes("Scarf or Neck Gaiter")) counts.scarf++;
	}
	const items = [];
	const push = (id, category, label, quantity, reason) => {
		if (quantity > 0) items.push({
			id,
			category,
			label,
			quantity,
			reason
		});
	};
	const baseTees = Math.min(7, Math.max(counts.tshirts, Math.ceil(dayCount * .6)));
	push("base-tees", "tops", prefs.activityProfile === "active" ? "Moisture-Wicking Tees" : "Breathable T-Shirts", baseTees, `Daily base layer across ${dayCount} ${dayCount === 1 ? "day" : "days"}`);
	if (counts.longSleeves > 0) push("long-sleeves", "tops", "Long-Sleeve Tops", Math.min(4, Math.max(1, Math.ceil(counts.longSleeves * .7))), `Needed on ${counts.longSleeves} breezy or active ${counts.longSleeves === 1 ? "day" : "days"}`);
	if (counts.sweaters > 0) push("sweaters", "tops", "Sweaters / Warm Mid-Layers", Math.min(3, Math.max(1, Math.ceil(counts.sweaters / 2.5))), `Cool stretches across ${counts.sweaters} ${counts.sweaters === 1 ? "day" : "days"}`);
	if (counts.insulatedWaterproof > 0) push("insulated-waterproof-coat", "outerwear", "Insulated Waterproof Coat", 1, `Cold wet or snowy weather (${counts.insulatedWaterproof}d)`);
	else if (counts.heavyCoat > 0) push("heavy-coat", "outerwear", "Heavy Winter Coat", 1, `Freezing conditions (${counts.heavyCoat}d)`);
	if (counts.hoodedWaterproof > 0) push("hooded-shell", "outerwear", "Hooded Waterproof Shell", 1, `Heavy or gusty rain (${counts.hoodedWaterproof}d)`);
	else if (counts.rainShell > 0) push("rain-shell", "outerwear", "Packable Rain Jacket", 1, `Rain expected (${rainyDays}d)`);
	if (counts.windShell > 0 && counts.hoodedWaterproof === 0 && counts.rainShell === 0) push("wind-shell", "outerwear", "Windbreaker / Wind Shell", 1, `Windy days (${windyDays}d)`);
	else if (counts.lightJacket > 0 && counts.heavyCoat === 0 && counts.insulatedWaterproof === 0) push("light-jacket", "outerwear", "Light Jacket", 1, `Chilly mornings or evenings (${counts.lightJacket}d)`);
	if (counts.shorts > 0) push("shorts", "bottoms", "Shorts", Math.min(4, Math.max(1, Math.ceil(counts.shorts / 2))), `Warm enough on ${counts.shorts} ${counts.shorts === 1 ? "day" : "days"}`);
	if (counts.longPants > 0 || counts.shorts === 0 && counts.insulatedPants === 0 && counts.waterResistantPants === 0) push("long-pants", "bottoms", "Long Pants / Trousers", Math.min(4, Math.max(1, Math.ceil(Math.max(1, counts.longPants) / 2.5))), `Versatile everyday bottoms`);
	if (counts.waterResistantPants > 0) push("water-resistant-pants", "bottoms", "Water-Resistant Pants", 1, `Heavy rain forecast (${counts.waterResistantPants}d)`);
	if (counts.insulatedPants > 0) push("insulated-pants", "bottoms", "Insulated / Thermal Lined Pants", Math.min(2, Math.max(1, Math.ceil(counts.insulatedPants / 3))), `Sub-zero or snowy conditions (${counts.insulatedPants}d)`);
	if (counts.snowTractionBoots > 0) push("snow-boots", "footwear", "Waterproof Snow / Traction Boots", 1, `Snow or ice on ${snowyDays} ${snowyDays === 1 ? "day" : "days"}`);
	else if (counts.insulatedBoots > 0) push("insulated-boots", "footwear", "Insulated Boots & Warm Socks", 1, "Freezing temperatures");
	else if (counts.waterproofShoes > 0) push("waterproof-shoes", "footwear", "Waterproof Shoes or Boots", 1, `Rain expected (${rainyDays}d)`);
	if (counts.everydaySneakers > 0 || counts.snowTractionBoots === 0 && counts.insulatedBoots === 0 && counts.waterproofShoes === 0) push("sneakers", "footwear", prefs.activityProfile === "active" ? "Breathable Running Shoes" : "Everyday Sneakers", 1, "Dry walking & travel days");
	if (counts.breathableSandals > 0) push("sandals", "footwear", "Light Breathable Sneakers or Sandals", 1, "Hot days in forecast");
	if (counts.umbrella > 0) push("umbrella", "accessories", "Compact Umbrella", 1, `Rain showers (${counts.umbrella}d)`);
	if (counts.sunglassesSpf > 0) push("sunglasses-spf", "accessories", "Sunglasses & Sunscreen (SPF)", 1, `High UV on ${highUvDays}d`);
	if (counts.glovesBeanie > 0) push("gloves-beanie", "accessories", "Warm Gloves & Beanie", 1, `Below accessories threshold (${counts.glovesBeanie}d)`);
	if (counts.scarf > 0) push("scarf", "accessories", "Scarf or Neck Gaiter", 1, "Deep winter chill");
	return {
		startDate,
		endDate,
		dayCount,
		tempMinC: round1(tempMinC),
		tempMaxC: round1(tempMaxC),
		utciMinC: round1(utciMinC),
		utciMaxC: round1(utciMaxC),
		rainyDays,
		snowyDays,
		windyDays,
		highUvDays,
		items
	};
}
function formatPackingListAsText(plan, cityName) {
	const lines = [`WearCast Packing List — ${cityName} (${plan.startDate} to ${plan.endDate}, ${plan.dayCount} days)`];
	for (const cat of [
		"tops",
		"outerwear",
		"bottoms",
		"footwear",
		"accessories"
	]) {
		const catItems = plan.items.filter((i) => i.category === cat);
		if (catItems.length === 0) continue;
		lines.push("", `${PACKING_CATEGORY_LABELS[cat]}:`);
		for (const item of catItems) lines.push(`- [ ] ${item.quantity}x ${item.label} (${item.reason})`);
	}
	return lines.join("\n");
}
// src/routes/forecast/+page.svelte
var root = from_html(`<span aria-hidden="true">·</span> <span> </span>`, 1);
var root_1 = from_html(`<button type="button" role="tab"> </button>`);
var root_2 = from_html(`<button type="button"> </button>`);
var root_3 = from_html(`<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]"><p class="text-sm text-slate-500 dark:text-slate-400">Loading 14-day outfit forecast...</p></div>`);
var root_4 = from_html(`<div class="rounded-2xl border border-slate-200/90 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#151B23]"><p class="text-sm font-medium text-slate-700 dark:text-slate-200"> </p> <p class="mt-1 text-xs text-slate-500 dark:text-slate-400"> </p> <div class="mt-4 flex justify-center gap-3"><button type="button" class="min-h-[40px] rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0043CE]">Retry Live Weather</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Preview Seasonal Estimate</button></div></div>`);
var root_5 = from_html(`<option> </option>`);
var root_6 = from_html(`<p class="mt-3 text-xs font-medium text-[#0F62FE] dark:text-[#60A5FA]" role="status"> </p>`);
var root_7 = from_html(` <!>`, 1);
var root_8 = from_html(`<div class="mt-5 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-4 dark:border-slate-800"><div><p class="text-xs text-slate-500 dark:text-slate-400">Trip Span</p> <p class="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> </p></div> <div><p class="text-xs text-slate-500 dark:text-slate-400">Temp Range</p> <p class="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100"> </p></div> <div><p class="text-xs text-slate-500 dark:text-slate-400">Weather Conditions</p> <p class="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100"><!></p></div> <div><p class="text-xs text-slate-500 dark:text-slate-400">Packed Progress</p> <p class="mt-0.5 font-mono text-base font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]"> </p></div></div>`);
var root_9 = from_html(`<li><label class="flex min-h-[48px] cursor-pointer items-start gap-3 py-2.5"><input type="checkbox" class="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F62FE] accent-[#0F62FE] dark:border-slate-600 dark:accent-[#60A5FA]"/> <div class="min-w-0 flex-1"><div class="flex items-baseline justify-between gap-2"><span> </span> <span class="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400"> </span></div> <p class="text-xs text-slate-500 dark:text-slate-400"> </p></div></label></li>`);
var root_10 = from_html(`<section class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><h2 class="font-display text-base font-semibold text-slate-900 dark:text-slate-100"> </h2> <ul class="mt-3 divide-y divide-slate-100 dark:divide-slate-800"></ul></section>`);
var root_11 = from_html(`<div class="grid grid-cols-1 gap-6 md:grid-cols-2"></div>`);
var root_12 = from_html(`<div class="space-y-6"><section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><div class="flex flex-wrap items-end justify-between gap-4"><div class="flex flex-wrap items-end gap-3"><div><label for="trip-start" class="block text-xs font-medium text-slate-500 dark:text-slate-400">Arrival / Start</label> <select id="trip-start" class="mt-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select></div> <div><label for="trip-end" class="block text-xs font-medium text-slate-500 dark:text-slate-400">Return / End</label> <select id="trip-end" class="mt-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select></div></div> <div class="flex flex-wrap items-center gap-2"><button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800">3 Days</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800">5 Days</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800">Full 14 Days</button> <button type="button" class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"><!> <span>Copy List</span></button></div></div> <!> <!></section> <!></div>`);
var root_13 = from_html(`<div class="text-sm font-semibold text-slate-900 dark:text-slate-100"> </div> <div class="mt-0.5 text-xs text-slate-500 dark:text-slate-400"> <!></div>`, 1);
var root_14 = from_html(`<div class="rounded-xl border border-slate-200/70 bg-white p-3.5 dark:border-slate-800 dark:bg-[#151B23]"><div class="flex items-center justify-between text-xs"><span class="font-semibold text-slate-800 dark:text-slate-200"> </span> <span class="font-mono text-slate-500 tabular-nums dark:text-slate-400"> </span></div> <p class="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100"> </p> <p class="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"> </p></div>`);
var root_15 = from_html(`<div class="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6 dark:border-slate-800/80 dark:bg-[#0D1117]/70"><div class="grid grid-cols-1 gap-4 md:grid-cols-3"></div> <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300"><span>Footwear: <strong> </strong></span> <span class="font-mono tabular-nums"> </span></div></div>`);
var root_16 = from_html(`<div><button type="button" class="grid w-full grid-cols-1 gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/80 sm:grid-cols-12 sm:items-center sm:px-6 dark:hover:bg-slate-800/40"><div class="flex items-center gap-3.5 sm:col-span-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-[#0D1117] dark:text-slate-100"><!></span> <div class="min-w-0"><div class="text-sm font-semibold text-slate-900 dark:text-slate-100"> </div> <div class="text-xs text-slate-500 dark:text-slate-400"> </div></div></div> <div class="sm:col-span-5"><!></div> <div class="flex items-center justify-between gap-4 sm:col-span-4 sm:justify-end"><div class="text-left sm:text-right"><div class="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100"> </div> <div class="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"> </div></div> <span><!></span></div></button> <!></div>`);
var root_17 = from_html(`<div class="divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#151B23]"></div>`);
var root_18 = from_html(`<div class="space-y-6"><div class="flex flex-wrap items-end justify-between gap-4"><div><p class="text-xs font-medium text-slate-500 dark:text-slate-400"> <!></p> <h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white"><!></h1></div> <div class="flex flex-wrap items-center gap-3"><div role="tablist" aria-label="Outlook view mode" class="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#151B23]"></div> <div role="group" aria-label="Forecast activity profile" class="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#151B23]"></div> <button type="button" aria-label="Refresh forecast" class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#151B23] dark:text-slate-300 dark:hover:bg-slate-800"><!></button></div></div> <!></div>`);
function _page($$anchor, $$props) {
	push($$props, true);
	const $preferences = () => store_get(preferences, "$preferences", $$stores);
	const $weather = () => store_get(weather, "$weather", $$stores);
	const $location = () => store_get(location, "$location", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let activeTab = state("7day");
	let expandedDate = state(null);
	let tripStartDate = state("");
	let tripEndDate = state("");
	let checkedMap = state(proxy({}));
	let copyNotice = state(null);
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
	const tabOptions = [
		{
			id: "7day",
			label: "7-Day"
		},
		{
			id: "14day",
			label: "14-Day"
		},
		{
			id: "packing",
			label: "Trip Packing"
		}
	];
	const packingCategories = [
		"tops",
		"outerwear",
		"bottoms",
		"footwear",
		"accessories"
	];
	let unitSym = user_derived(() => $preferences().unitSystem === "metric" ? "°C" : "°F");
	let activeScheduleWindow = user_derived(() => resolveScheduleWindow($preferences()));
	let upcomingDays = user_derived(() => {
		if (!$weather().data) return [];
		const cityToday = getDateKeyForUtcOffset($weather().data.utcOffsetSeconds);
		return $weather().data.dailyDays.filter((d) => !cityToday || diffCalendarDays(cityToday, d.date) >= 0).slice(0, 14);
	});
	user_effect(() => {
		if (get(upcomingDays).length === 0) return;
		const firstDate = get(upcomingDays)[0].date;
		const lastDate = get(upcomingDays)[get(upcomingDays).length - 1].date;
		if (!get(tripStartDate) || diffCalendarDays(firstDate, get(tripStartDate)) < 0 || diffCalendarDays(get(tripStartDate), lastDate) < 0) set(tripStartDate, firstDate, true);
		if (!get(tripEndDate) || diffCalendarDays(get(tripStartDate), get(tripEndDate)) < 0 || diffCalendarDays(get(tripEndDate), lastDate) < 0) {
			const defaultEndIdx = Math.min(get(upcomingDays).length - 1, 4);
			set(tripEndDate, get(upcomingDays)[defaultEndIdx].date, true);
		}
	});
	let packingStorageKey = user_derived(() => `wearcast-packing-${$location().lat?.toFixed(2) ?? "0"}-${$location().lon?.toFixed(2) ?? "0"}-${get(tripStartDate)}-${get(tripEndDate)}`);
	user_effect(() => {
		if (!get(tripStartDate) || !get(tripEndDate)) return;
		try {
			const raw = window.localStorage.getItem(get(packingStorageKey));
			set(checkedMap, raw ? JSON.parse(raw) : {}, true);
		} catch {
			set(checkedMap, {}, true);
		}
	});
	function togglePackedItem(itemId) {
		const next = {
			...get(checkedMap),
			[itemId]: !get(checkedMap)[itemId]
		};
		set(checkedMap, next, true);
		try {
			window.localStorage.setItem(get(packingStorageKey), JSON.stringify(next));
		} catch {}
	}
	function applyTripLengthPreset(days) {
		if (get(upcomingDays).length === 0) return;
		const startIdx = Math.max(0, get(upcomingDays).findIndex((d) => d.date === get(tripStartDate)));
		const endIdx = Math.min(get(upcomingDays).length - 1, startIdx + days - 1);
		set(tripEndDate, get(upcomingDays)[endIdx].date, true);
	}
	let visibleDays = user_derived(() => get(activeTab) === "14day" ? get(upcomingDays) : get(upcomingDays).slice(0, 7));
	let forecastRows = user_derived(() => {
		if (!$weather().data) return [];
		const targetHour = parseNotificationTime($preferences().notificationTime).hours;
		const cityToday = getDateKeyForUtcOffset($weather().data.utcOffsetSeconds);
		return get(visibleDays).map((day) => {
			const slice = buildDayWeatherSlice($weather().data, day.date, targetHour, get(activeScheduleWindow));
			const rec = slice ? getRecommendation(slice, $preferences(), void 0, "day") : null;
			const dateObj = /* @__PURE__ */ new Date(`${day.date}T12:00:00`);
			const dayDiff = cityToday ? diffCalendarDays(cityToday, day.date) : 0;
			return {
				day,
				dayLabel: dayDiff === 0 ? "Today" : dayDiff === 1 ? "Tomorrow" : dateObj.toLocaleDateString(void 0, { weekday: "long" }),
				shortDate: dateObj.toLocaleDateString(void 0, {
					month: "short",
					day: "numeric"
				}),
				codeInfo: getWeatherCodeInfo(day.weatherCode, true),
				rec
			};
		});
	});
	let packingPlan = user_derived(() => {
		if (!$weather().data || !get(tripStartDate) || !get(tripEndDate)) return null;
		return generatePackingList($weather().data, $preferences(), get(tripStartDate), get(tripEndDate), get(activeScheduleWindow));
	});
	let packedCount = user_derived(() => {
		if (!get(packingPlan)) return 0;
		return get(packingPlan).items.filter((item) => get(checkedMap)[item.id]).length;
	});
	async function handleCopyPackingList() {
		if (!get(packingPlan)) return;
		const text = formatPackingListAsText(get(packingPlan), $location().name || "Trip");
		try {
			await navigator.clipboard.writeText(text);
			set(copyNotice, "Checklist copied to clipboard.");
		} catch {
			set(copyNotice, "Clipboard unavailable — checklist ready above.");
		}
		setTimeout(() => {
			set(copyNotice, null);
		}, 3e3);
	}
	function toggleDay(date) {
		set(expandedDate, get(expandedDate) === date ? null : date, true);
	}
	function setActivity(profile) {
		setActivityProfile(profile);
	}
	function displayNum(celsius) {
		return displayTempFromCelsius(celsius, $preferences().unitSystem);
	}
	function formatShortDate(dateStr) {
		return (/* @__PURE__ */ new Date(`${dateStr}T12:00:00`)).toLocaleDateString(void 0, {
			weekday: "short",
			month: "short",
			day: "numeric"
		});
	}
	var div = root_18();
	head("slbz1e", ($$anchor) => {
		effect(() => {
			$document.title = "Outlook & Packing — WearCast";
		});
	});
	var div_1 = child(div);
	var div_2 = child(div_1);
	var p = child(div_2);
	var text_1 = child(p);
	var node = sibling(text_1);
	var consequent = ($$anchor) => {
		var fragment = root();
		var span = sibling(first_child(fragment), 2);
		var text_2 = only_child(span);
		template_effect(() => set_text(text_2, `${get(activeScheduleWindow).label ?? ""} (${get(activeScheduleWindow).shortRange ?? ""})`));
		append($$anchor, fragment);
	};
	if_block(node, ($$render) => {
		if (get(activeScheduleWindow)) $$render(consequent);
	});
	reset(p);
	var h1 = sibling(p, 2);
	var node_1 = child(h1);
	var consequent_1 = ($$anchor) => {
		var text_3 = text("Trip Packing List");
		append($$anchor, text_3);
	};
	var consequent_2 = ($$anchor) => {
		var text_4 = text("14-Day Extended Outlook");
		append($$anchor, text_4);
	};
	var alternate = ($$anchor) => {
		var text_5 = text("Week Ahead Wardrobe Plan");
		append($$anchor, text_5);
	};
	if_block(node_1, ($$render) => {
		if (get(activeTab) === "packing") $$render(consequent_1);
		else if (get(activeTab) === "14day") $$render(consequent_2, 1);
		else $$render(alternate, -1);
	});
	reset(h1);
	reset(div_2);
	var div_3 = sibling(div_2, 2);
	var div_4 = child(div_3);
	each(div_4, 21, () => tabOptions, (tab) => tab.id, ($$anchor, tab) => {
		var button = root_1();
		var text_6 = only_child(button, true);
		template_effect(() => {
			set_attribute(button, "aria-selected", get(activeTab) === get(tab).id);
			set_class(button, 1, `min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${get(activeTab) === get(tab).id ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
			set_text(text_6, get(tab).label);
		});
		delegated("click", button, () => set(activeTab, get(tab).id, true));
		append($$anchor, button);
	});
	reset(div_4);
	var div_5 = sibling(div_4, 2);
	each(div_5, 21, () => activityOptions, (opt) => opt.id, ($$anchor, opt) => {
		var button_1 = root_2();
		var text_7 = only_child(button_1, true);
		template_effect(() => {
			set_attribute(button_1, "aria-pressed", $preferences().activityProfile === get(opt).id);
			set_class(button_1, 1, `min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${$preferences().activityProfile === get(opt).id ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
			set_text(text_7, get(opt).label);
		});
		delegated("click", button_1, () => setActivity(get(opt).id));
		append($$anchor, button_1);
	});
	reset(div_5);
	var button_2 = sibling(div_5, 2);
	var node_2 = child(button_2);
	{
		let $0 = user_derived(() => $weather().loading ? "animate-spin" : "");
		Icons(node_2, {
			name: "refresh",
			size: 17,
			get class() {
				return get($0);
			}
		});
	}
	reset(button_2);
	reset(div_3);
	reset(div_1);
	var node_3 = sibling(div_1, 2);
	var consequent_3 = ($$anchor) => {
		var div_6 = root_3();
		append($$anchor, div_6);
	};
	var consequent_4 = ($$anchor) => {
		var div_7 = root_4();
		var p_1 = child(div_7);
		var text_8 = only_child(p_1);
		var p_2 = sibling(p_1, 2);
		var text_9 = only_child(p_2, true);
		var div_8 = sibling(p_2, 2);
		var button_3 = child(div_8);
		var button_4 = sibling(button_3, 2);
		reset(div_8);
		reset(div_7);
		template_effect(() => {
			set_text(text_8, `No cached forecast for ${($location().name || "this city") ?? ""}.`);
			set_text(text_9, $weather().error);
		});
		delegated("click", button_3, () => updateWeather({ force: true }));
		delegated("click", button_4, function(...$$args) {
			loadSeasonalOfflineEstimate?.apply(this, $$args);
		});
		append($$anchor, div_7);
	};
	var consequent_12 = ($$anchor) => {
		var div_9 = root_12();
		var section = child(div_9);
		var div_10 = child(section);
		var div_11 = child(div_10);
		var div_12 = child(div_11);
		var select = sibling(child(div_12), 2);
		each(select, 21, () => get(upcomingDays), (d) => d.date, ($$anchor, d) => {
			var option = root_5();
			var text_10 = only_child(option, true);
			var option_value = {};
			template_effect(($0) => {
				set_text(text_10, $0);
				if (option_value !== (option_value = get(d).date)) option.value = (option.__value = option_value) ?? "";
			}, [() => formatShortDate(get(d).date)]);
			append($$anchor, option);
		});
		reset(select);
		init_select(select);
		reset(div_12);
		var div_13 = sibling(div_12, 2);
		var select_1 = sibling(child(div_13), 2);
		each(select_1, 21, () => get(upcomingDays), (d) => d.date, ($$anchor, d) => {
			var option_1 = root_5();
			var text_11 = only_child(option_1, true);
			var option_1_value = {};
			template_effect(($0, $1) => {
				option_1.disabled = $0;
				set_text(text_11, $1);
				if (option_1_value !== (option_1_value = get(d).date)) option_1.value = (option_1.__value = option_1_value) ?? "";
			}, [() => diffCalendarDays(get(tripStartDate), get(d).date) < 0, () => formatShortDate(get(d).date)]);
			append($$anchor, option_1);
		});
		reset(select_1);
		init_select(select_1);
		reset(div_13);
		reset(div_11);
		var div_14 = sibling(div_11, 2);
		var button_5 = child(div_14);
		var button_6 = sibling(button_5, 2);
		var button_7 = sibling(button_6, 2);
		var button_8 = sibling(button_7, 2);
		var node_4 = child(button_8);
		Icons(node_4, {
			name: "copy",
			size: 14
		});
		next(2);
		reset(button_8);
		reset(div_14);
		reset(div_10);
		var node_5 = sibling(div_10, 2);
		var consequent_5 = ($$anchor) => {
			var p_3 = root_6();
			var text_12 = only_child(p_3, true);
			template_effect(() => set_text(text_12, get(copyNotice)));
			append($$anchor, p_3);
		};
		if_block(node_5, ($$render) => {
			if (get(copyNotice)) $$render(consequent_5);
		});
		var node_6 = sibling(node_5, 2);
		var consequent_9 = ($$anchor) => {
			var div_15 = root_8();
			var div_16 = child(div_15);
			var p_4 = sibling(child(div_16), 2);
			var text_13 = only_child(p_4);
			reset(div_16);
			var div_17 = sibling(div_16, 2);
			var p_5 = sibling(child(div_17), 2);
			var text_14 = only_child(p_5);
			reset(div_17);
			var div_18 = sibling(div_17, 2);
			var p_6 = sibling(child(div_18), 2);
			var node_7 = child(p_6);
			var consequent_7 = ($$anchor) => {
				var fragment_1 = root_7();
				var text_15 = first_child(fragment_1);
				var node_8 = sibling(text_15);
				var consequent_6 = ($$anchor) => {
					var text_16 = text();
					template_effect(() => set_text(text_16, `· ${get(packingPlan).rainyDays ?? ""}d rain`));
					append($$anchor, text_16);
				};
				if_block(node_8, ($$render) => {
					if (get(packingPlan).rainyDays > 0) $$render(consequent_6);
				});
				template_effect(() => set_text(text_15, `${get(packingPlan).snowyDays ?? ""}d snow `));
				append($$anchor, fragment_1);
			};
			var consequent_8 = ($$anchor) => {
				var text_17 = text();
				template_effect(() => set_text(text_17, `${get(packingPlan).rainyDays ?? ""} rainy ${get(packingPlan).rainyDays === 1 ? "day" : "days"}`));
				append($$anchor, text_17);
			};
			var alternate_1 = ($$anchor) => {
				var text_18 = text("Mostly dry");
				append($$anchor, text_18);
			};
			if_block(node_7, ($$render) => {
				if (get(packingPlan).snowyDays > 0) $$render(consequent_7);
				else if (get(packingPlan).rainyDays > 0) $$render(consequent_8, 1);
				else $$render(alternate_1, -1);
			});
			reset(p_6);
			reset(div_18);
			var div_19 = sibling(div_18, 2);
			var p_7 = sibling(child(div_19), 2);
			var text_19 = only_child(p_7);
			reset(div_19);
			reset(div_15);
			template_effect(($0, $1) => {
				set_text(text_13, `${get(packingPlan).dayCount ?? ""} ${get(packingPlan).dayCount === 1 ? "day" : "days"}`);
				set_text(text_14, `${$0 ?? ""}° – ${$1 ?? ""}${get(unitSym) ?? ""}`);
				set_text(text_19, `${get(packedCount) ?? ""} / ${get(packingPlan).items.length ?? ""}`);
			}, [() => displayNum(get(packingPlan).tempMinC), () => displayNum(get(packingPlan).tempMaxC)]);
			append($$anchor, div_15);
		};
		if_block(node_6, ($$render) => {
			if (get(packingPlan)) $$render(consequent_9);
		});
		reset(section);
		var node_9 = sibling(section, 2);
		var consequent_11 = ($$anchor) => {
			var div_20 = root_11();
			each(div_20, 20, () => packingCategories, (cat) => cat, ($$anchor, cat) => {
				const items = user_derived(() => get(packingPlan).items.filter((i) => i.category === cat));
				var fragment_4 = comment();
				var node_10 = first_child(fragment_4);
				var consequent_10 = ($$anchor) => {
					var section_1 = root_10();
					var h2 = child(section_1);
					var text_20 = only_child(h2, true);
					var ul = sibling(h2, 2);
					each(ul, 21, () => get(items), (item) => item.id, ($$anchor, item) => {
						const checked = user_derived(() => Boolean(get(checkedMap)[get(item).id]));
						var li = root_9();
						var label = child(li);
						var input = child(label);
						remove_input_defaults(input);
						var div_21 = sibling(input, 2);
						var div_22 = child(div_21);
						var span_1 = child(div_22);
						var text_21 = only_child(span_1, true);
						var span_2 = sibling(span_1, 2);
						var text_22 = only_child(span_2);
						reset(div_22);
						var p_8 = sibling(div_22, 2);
						var text_23 = only_child(p_8, true);
						reset(div_21);
						reset(label);
						reset(li);
						template_effect(() => {
							set_checked(input, get(checked));
							set_class(span_1, 1, `text-sm font-medium transition-colors ${get(checked) ? "text-slate-400 line-through dark:text-slate-500" : "text-slate-900 dark:text-slate-100"}`);
							set_text(text_21, get(item).label);
							set_text(text_22, `×${get(item).quantity ?? ""}`);
							set_text(text_23, get(item).reason);
						});
						delegated("change", input, () => togglePackedItem(get(item).id));
						append($$anchor, li);
					});
					reset(ul);
					reset(section_1);
					template_effect(() => set_text(text_20, PACKING_CATEGORY_LABELS[cat]));
					append($$anchor, section_1);
				};
				if_block(node_10, ($$render) => {
					if (get(items).length > 0) $$render(consequent_10);
				});
				append($$anchor, fragment_4);
			});
			reset(div_20);
			append($$anchor, div_20);
		};
		if_block(node_9, ($$render) => {
			if (get(packingPlan)) $$render(consequent_11);
		});
		reset(div_9);
		delegated("change", select, () => {
			if (diffCalendarDays(get(tripStartDate), get(tripEndDate)) < 0) set(tripEndDate, get(tripStartDate), true);
		});
		bind_select_value(select, () => get(tripStartDate), ($$value) => set(tripStartDate, select.multiple ? proxy_selection(get(tripStartDate), $$value) : $$value));
		bind_select_value(select_1, () => get(tripEndDate), ($$value) => set(tripEndDate, select_1.multiple ? proxy_selection(get(tripEndDate), $$value) : $$value));
		delegated("click", button_5, () => applyTripLengthPreset(3));
		delegated("click", button_6, () => applyTripLengthPreset(5));
		delegated("click", button_7, () => applyTripLengthPreset(14));
		delegated("click", button_8, handleCopyPackingList);
		append($$anchor, div_9);
	};
	var consequent_16 = ($$anchor) => {
		var div_23 = root_17();
		each(div_23, 21, () => get(forecastRows), (row) => row.day.date, ($$anchor, row) => {
			var div_24 = root_16();
			var button_9 = child(div_24);
			var div_25 = child(button_9);
			var span_3 = child(div_25);
			var node_11 = child(span_3);
			Icons(node_11, {
				get name() {
					return get(row).codeInfo.icon;
				},
				size: 20
			});
			reset(span_3);
			var div_26 = sibling(span_3, 2);
			var div_27 = child(div_26);
			var text_24 = only_child(div_27, true);
			var div_28 = sibling(div_27, 2);
			var text_25 = only_child(div_28);
			reset(div_26);
			reset(div_25);
			var div_29 = sibling(div_25, 2);
			var node_12 = child(div_29);
			var consequent_14 = ($$anchor) => {
				var fragment_5 = root_13();
				var div_30 = first_child(fragment_5);
				var text_26 = only_child(div_30, true);
				var div_31 = sibling(div_30, 2);
				var text_27 = child(div_31);
				var node_13 = sibling(text_27);
				var consequent_13 = ($$anchor) => {
					var fragment_6 = root();
					var span_4 = sibling(first_child(fragment_6), 2);
					var text_28 = only_child(span_4, true);
					template_effect(($0) => set_text(text_28, $0), [() => get(row).rec.accessories.join(", ")]);
					append($$anchor, fragment_6);
				};
				if_block(node_13, ($$render) => {
					if (get(row).rec.accessories.length > 0) $$render(consequent_13);
				});
				reset(div_31);
				template_effect(() => {
					set_text(text_26, get(row).rec.tops);
					set_text(text_27, `${get(row).rec.bottoms ?? ""} `);
				});
				append($$anchor, fragment_5);
			};
			if_block(node_12, ($$render) => {
				if (get(row).rec) $$render(consequent_14);
			});
			reset(div_29);
			var div_32 = sibling(div_29, 2);
			var div_33 = child(div_32);
			var div_34 = child(div_33);
			var text_29 = only_child(div_34);
			var div_35 = sibling(div_34, 2);
			var text_30 = only_child(div_35);
			reset(div_33);
			var span_5 = sibling(div_33, 2);
			var node_14 = child(span_5);
			Icons(node_14, {
				name: "chevron-down",
				size: 18
			});
			reset(span_5);
			reset(div_32);
			reset(button_9);
			var node_15 = sibling(button_9, 2);
			var consequent_15 = ($$anchor) => {
				var div_36 = root_15();
				var div_37 = child(div_36);
				each(div_37, 21, () => get(row).rec.phases, (phase) => `${phase.dateStr}-${phase.label}`, ($$anchor, phase) => {
					var div_38 = root_14();
					var div_39 = child(div_38);
					var span_6 = child(div_39);
					var text_31 = only_child(span_6, true);
					var span_7 = sibling(span_6, 2);
					var text_32 = only_child(span_7, true);
					reset(div_39);
					var p_9 = sibling(div_39, 2);
					var text_33 = only_child(p_9, true);
					var p_10 = sibling(p_9, 2);
					var text_34 = only_child(p_10);
					reset(div_38);
					template_effect(($0) => {
						set_text(text_31, get(phase).label);
						set_text(text_32, get(phase).timeRange);
						set_text(text_33, get(phase).tops);
						set_text(text_34, `Feels ${$0 ?? ""} · ${get(phase).bottoms ?? ""} · ${get(phase).precipProb ?? ""}%`);
					}, [() => formatTempFromCelsius(get(phase).perceivedUtci, $preferences().unitSystem)]);
					append($$anchor, div_38);
				});
				reset(div_37);
				var div_40 = sibling(div_37, 2);
				var span_8 = child(div_40);
				var strong = sibling(child(span_8));
				var text_35 = only_child(strong, true);
				reset(span_8);
				var span_9 = sibling(span_8, 2);
				var text_36 = only_child(span_9);
				reset(div_40);
				reset(div_36);
				template_effect(($0, $1) => {
					set_text(text_35, get(row).rec.footwear);
					set_text(text_36, `Max Wind ${$0 ?? ""} · Peak UV ${$1 ?? ""}`);
				}, [() => formatWindFromKmh(get(row).day.windMax, $preferences().unitSystem), () => get(row).day.uvMax.toFixed(1)]);
				append($$anchor, div_36);
			};
			if_block(node_15, ($$render) => {
				if (get(expandedDate) === get(row).day.date && get(row).rec) $$render(consequent_15);
			});
			reset(div_24);
			template_effect(($0, $1, $2, $3) => {
				set_attribute(button_9, "aria-expanded", get(expandedDate) === get(row).day.date);
				set_text(text_24, get(row).dayLabel);
				set_text(text_25, `${get(row).shortDate ?? ""} · ${get(row).codeInfo.label ?? ""}`);
				set_text(text_29, `${$0 ?? ""}° / ${$1 ?? ""}${get(unitSym) ?? ""}`);
				set_text(text_30, `UTCI ${$2 ?? ""}° / ${$3 ?? ""}° · ${get(row).day.precipProbMax ?? ""}% precip`);
				set_class(span_5, 1, `flex h-8 w-8 shrink-0 items-center justify-center text-slate-400 transition-transform duration-200 ${get(expandedDate) === get(row).day.date ? "rotate-180" : ""}`);
			}, [
				() => displayNum(get(row).day.tempMin),
				() => displayNum(get(row).day.tempMax),
				() => displayNum(get(row).day.utciMin),
				() => displayNum(get(row).day.utciMax)
			]);
			delegated("click", button_9, () => toggleDay(get(row).day.date));
			append($$anchor, div_24);
		});
		reset(div_23);
		append($$anchor, div_23);
	};
	if_block(node_3, ($$render) => {
		if ($weather().loading && get(upcomingDays).length === 0) $$render(consequent_3);
		else if (get(upcomingDays).length === 0 && $weather().error) $$render(consequent_4, 1);
		else if (get(activeTab) === "packing") $$render(consequent_12, 2);
		else if (get(forecastRows).length > 0) $$render(consequent_16, 3);
	});
	reset(div);
	template_effect(() => set_text(text_1, `Forecast & Packing · ${($location().name || "Selected Location") ?? ""} `));
	delegated("click", button_2, () => updateWeather({ force: true }));
	append($$anchor, div);
	pop();
	$$cleanup();
}
delegate(["click", "change"]);
export { _page as component };
