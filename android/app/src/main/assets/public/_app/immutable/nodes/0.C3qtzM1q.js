const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["../chunks/CNGW53SX.js","../chunks/BIRCEYpR.js"])))=>i.map(i=>d[i]);
import "../chunks/BynlILVK.js";
import { $ as set, A as comment, C as html, D as if_block, F as delegated, G as $document, H as template_effect, I as event, J as first_child, K as $window, L as get, O as set_text, P as delegate, S as snippet, U as user_effect, V as effect, X as only_child, Z as sibling, a as setup_stores, at as reset, b as head, d as remove_input_defaults, et as state, f as set_attribute, i as prop, it as next, j as from_html, k as append, m as set_value, n as onMount, nt as pop, o as store_get, ot as __exportAll, q as child, rt as push, tt as user_derived, u as bind_this, w as each, y as set_class, z as tick } from "../chunks/-MMVJuln.js";
import { t as page } from "../chunks/D8XILCnx.js";
import { i as base } from "../chunks/D0-KD-Q4.js";
import { f as Capacitor, l as initPwaInstallLifecycle, n as initNotificationLifecycle } from "../chunks/DIvSmR1S.js";
import { $ as removeSavedCity, A as cachedCityEntries, H as displayTempFromCelsius, M as initWeatherLifecycle, Q as pinSavedCity, X as clearSearchResults, Y as QUICK_CITIES, Z as location, et as requestLocation, j as getCachedCityPreview, nt as setLocationManual, p as preferences, rt as isSameCity, t as Icons, tt as searchLocation } from "../chunks/jaI-BnUz.js";
import { t as __vitePreload } from "../chunks/BIRCEYpR.js";
// src/routes/+layout.ts
var _layout_exports = /* @__PURE__ */ __exportAll({
	prerender: () => true,
	ssr: () => false
});
// src/lib/assets/favicon.svg
var favicon_default = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20512%20512'%20fill='none'%3e%3cdefs%3e%3clinearGradient%20id='wc-fav-bg'%20x1='48'%20y1='32'%20x2='464'%20y2='480'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0%25'%20stop-color='%231E6FFF'%20/%3e%3cstop%20offset='55%25'%20stop-color='%230F52D6'%20/%3e%3cstop%20offset='100%25'%20stop-color='%23082A78'%20/%3e%3c/linearGradient%3e%3cradialGradient%20id='wc-fav-glow'%20cx='0'%20cy='0'%20r='1'%20gradientUnits='userSpaceOnUse'%20gradientTransform='translate(256%20268)%20rotate(90)%20scale(210%20230)'%3e%3cstop%20offset='0%25'%20stop-color='%2360A5FA'%20stop-opacity='0.34'%20/%3e%3cstop%20offset='100%25'%20stop-color='%2360A5FA'%20stop-opacity='0'%20/%3e%3c/radialGradient%3e%3cradialGradient%20id='wc-fav-dawn'%20cx='0'%20cy='0'%20r='1'%20gradientUnits='userSpaceOnUse'%20gradientTransform='translate(256%20296)%20rotate(90)%20scale(112%20140)'%3e%3cstop%20offset='0%25'%20stop-color='%23FDE047'%20stop-opacity='0.28'%20/%3e%3cstop%20offset='100%25'%20stop-color='%23F59E0B'%20stop-opacity='0'%20/%3e%3c/radialGradient%3e%3clinearGradient%20id='wc-fav-sun'%20x1='256'%20y1='224'%20x2='256'%20y2='322'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0%25'%20stop-color='%23FEF08A'%20/%3e%3cstop%20offset='55%25'%20stop-color='%23FBBF24'%20/%3e%3cstop%20offset='100%25'%20stop-color='%23F97316'%20/%3e%3c/linearGradient%3e%3clinearGradient%20id='wc-fav-hanger'%20x1='136'%20y1='124'%20x2='376'%20y2='332'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0%25'%20stop-color='%23FFFFFF'%20/%3e%3cstop%20offset='100%25'%20stop-color='%23E6F0FF'%20/%3e%3c/linearGradient%3e%3clinearGradient%20id='wc-fav-horizon'%20x1='164'%20y1='351'%20x2='348'%20y2='351'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0%25'%20stop-color='%23BAE6FD'%20/%3e%3cstop%20offset='50%25'%20stop-color='%237DD3FC'%20/%3e%3cstop%20offset='100%25'%20stop-color='%235EEAD4'%20/%3e%3c/linearGradient%3e%3cclipPath%20id='wc-fav-sun-clip'%3e%3crect%20x='184'%20y='216'%20width='144'%20height='92'%20/%3e%3c/clipPath%3e%3c/defs%3e%3crect%20width='512'%20height='512'%20rx='112'%20fill='url(%23wc-fav-bg)'%20/%3e%3crect%20width='512'%20height='512'%20rx='112'%20fill='url(%23wc-fav-glow)'%20/%3e%3crect%20width='512'%20height='512'%20rx='112'%20fill='url(%23wc-fav-dawn)'%20/%3e%3cg%20clip-path='url(%23wc-fav-sun-clip)'%3e%3ccircle%20cx='256'%20cy='298'%20r='56'%20fill='url(%23wc-fav-sun)'%20/%3e%3c/g%3e%3cpath%20d='M230%20156C230%20138.3%20241.6%20126%20256%20126C270.4%20126%20282%20137.6%20282%20152C282%20163.4%20275%20172.1%20263%20177.2C258.4%20179.2%20256%20182.6%20256%20187.5V200'%20stroke='url(%23wc-fav-hanger)'%20stroke-width='22'%20stroke-linecap='round'%20stroke-linejoin='round'%20/%3e%3cpath%20d='M256%20200L142%20287C132.5%20294.2%20137.6%20309%20149.6%20309H362.4C374.4%20309%20379.5%20294.2%20370%20287L256%20200Z'%20stroke='url(%23wc-fav-hanger)'%20stroke-width='22'%20stroke-linecap='round'%20stroke-linejoin='round'%20/%3e%3crect%20x='164'%20y='342'%20width='184'%20height='18'%20rx='9'%20fill='url(%23wc-fav-horizon)'%20/%3e%3c/svg%3e";
// \0virtual:pwa-info
var pwaInfo = {
	"pwaInDevEnvironment": false,
	"webManifest": {
		"href": "./manifest.webmanifest",
		"useCredentials": false,
		"linkTag": "<link rel=\"manifest\" href=\"./manifest.webmanifest\">"
	}
};
// src/lib/components/LocationSheet.svelte
var root$1 = from_html(`<p class="text-sm text-slate-500 dark:text-slate-400" role="status">Searching location...</p>`);
var root_1$1 = from_html(`<p class="text-sm text-red-600 dark:text-red-400" role="alert"> </p>`);
var root_2$1 = from_html(`<div class="truncate text-xs text-slate-500 dark:text-slate-400"> </div>`);
var root_3 = from_html(`<li><button type="button" class="flex min-h-[48px] w-full items-center justify-between gap-3 bg-white px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:bg-[#151B23] dark:hover:bg-slate-800/70"><div class="min-w-0"><div class="truncate text-sm font-medium text-slate-900 dark:text-slate-100"> </div> <!></div> <span class="shrink-0 font-mono text-xs text-slate-400 tabular-nums"> </span></button></li>`);
var root_4 = from_html(`<div class="space-y-2"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Matches</p> <ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800"></ul></div>`);
var root_5 = from_html(`<div class="flex shrink-0 items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300"><!> <span> </span></div>`);
var root_6 = from_html(`<button type="button" title="Pin to top" class="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0F62FE] dark:hover:bg-slate-800 dark:hover:text-[#60A5FA]"><!></button>`);
var root_7 = from_html(`<button type="button" title="Remove city" class="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"><!></button>`);
var root_8 = from_html(`<li class="flex items-center justify-between gap-2 bg-white px-3 py-2 dark:bg-[#0D1117]"><button type="button" class="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-1.5 text-left transition-colors hover:text-[#0F62FE] dark:hover:text-[#60A5FA]"><div class="min-w-0"><div> </div> <div class="truncate text-xs text-slate-500 dark:text-slate-400"> </div></div> <!></button> <div class="flex shrink-0 items-center gap-1"><!> <!></div></li>`);
var root_9 = from_html(`<div class="space-y-2"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Cities</p> <ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 dark:divide-slate-800 dark:border-slate-800"></ul></div>`);
var root_10 = from_html(`<button type="button" class="flex min-h-[44px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"><span class="w-full truncate text-sm font-medium"> </span> <span class="w-full truncate text-xs text-slate-500 dark:text-slate-400"> </span></button>`);
var root_11 = from_html(`<div class="space-y-2"><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Popular Cities</p> <div class="grid grid-cols-2 gap-2 sm:grid-cols-3"></div></div>`);
var root_12 = from_html(`<div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="location-sheet-title"><button type="button" aria-label="Close location picker" tabindex="-1" class="fixed inset-0 cursor-default bg-transparent"></button> <div class="relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#151B23]"><div class="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"></div> <div class="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800"><div><h2 id="location-sheet-title" class="text-lg font-semibold text-slate-900 dark:text-slate-100">Choose Location</h2> <p class="text-xs text-slate-500 dark:text-slate-400">Weather, packing plans, and daily alerts stay synced to your active city.</p></div> <button type="button" aria-label="Close location dialog" class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"><!></button></div> <div class="mt-5 space-y-5"><form class="flex gap-2"><label for="city-search-input" class="sr-only">Search for a city</label> <div class="relative flex-1"><span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"><!></span> <input id="city-search-input" type="text" placeholder="Type a city (e.g. Munich, Seattle, Tokyo)" autocomplete="off" class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-[#0F62FE] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#60A5FA]"/></div> <button type="submit" class="min-h-[44px] shrink-0 rounded-xl bg-[#0F62FE] px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]">Search</button></form> <button type="button" class="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"><!> <span> </span></button> <!> <!> <!> <!></div></div></div>`);
function LocationSheet($$anchor, $$props) {
	push($$props, true);
	const $location = () => store_get(location, "$location", $$stores);
	const $cachedCityEntries = () => store_get(cachedCityEntries, "$cachedCityEntries", $$stores);
	const $preferences = () => store_get(preferences, "$preferences", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let open = prop($$props, "open", 15, false);
	let searchQuery = state("");
	let dialogEl = state(null);
	let searchInputEl = state(null);
	let previousFocus = null;
	let debounceTimer = null;
	let suggestedCities = user_derived(() => QUICK_CITIES.filter((qc) => !$location().savedCities.some((sc) => isSameCity(sc, qc))));
	function closeSheet() {
		if (debounceTimer) clearTimeout(debounceTimer);
		open(false);
		set(searchQuery, "");
		clearSearchResults();
	}
	function getFocusableElements() {
		if (!get(dialogEl)) return [];
		const nodes = get(dialogEl).querySelectorAll("button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex=\"-1\"])");
		return Array.from(nodes);
	}
	function handleKeydown(e) {
		if (!open()) return;
		if (e.key === "Escape") {
			e.preventDefault();
			closeSheet();
			return;
		}
		if (e.key === "Tab") {
			const focusables = getFocusableElements();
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
	user_effect(() => {
		if (open()) {
			previousFocus = document.activeElement;
			const prevOverflow = document.body.style.overflow;
			document.body.style.overflow = "hidden";
			tick().then(() => {
				get(searchInputEl)?.focus();
			});
			return () => {
				if (debounceTimer) clearTimeout(debounceTimer);
				document.body.style.overflow = prevOverflow;
				previousFocus?.focus?.();
			};
		}
	});
	function handleSearchInput(value) {
		set(searchQuery, value, true);
		if (debounceTimer) clearTimeout(debounceTimer);
		const trimmed = value.trim();
		if (trimmed.length === 0) {
			clearSearchResults();
			return;
		}
		if (trimmed.length < 2) return;
		debounceTimer = setTimeout(() => {
			searchLocation(trimmed, { silentEmpty: true });
		}, 300);
	}
	async function handleSubmit(e) {
		e.preventDefault();
		if (debounceTimer) clearTimeout(debounceTimer);
		await searchLocation(get(searchQuery));
	}
	async function handleUseGps() {
		if (await requestLocation()) {
			set(searchQuery, "");
			open(false);
		}
	}
	function chooseCity(name, lat, lon, country) {
		if (debounceTimer) clearTimeout(debounceTimer);
		setLocationManual(name, lat, lon, country);
		set(searchQuery, "");
		open(false);
	}
	function getPreview(city) {
		return getCachedCityPreview($cachedCityEntries(), city.lat, city.lon);
	}
	var fragment = comment();
	event("keydown", $window, handleKeydown);
	var node = first_child(fragment);
	var consequent_9 = ($$anchor) => {
		var div = root_12();
		var button = child(div);
		var div_1 = sibling(button, 2);
		var div_2 = sibling(child(div_1), 2);
		var button_1 = sibling(child(div_2), 2);
		var node_1 = child(button_1);
		Icons(node_1, {
			name: "close",
			size: 20
		});
		reset(button_1);
		reset(div_2);
		var div_3 = sibling(div_2, 2);
		var form = child(div_3);
		var div_4 = sibling(child(form), 2);
		var span = child(div_4);
		var node_2 = child(span);
		Icons(node_2, {
			name: "search",
			size: 16
		});
		reset(span);
		var input = sibling(span, 2);
		remove_input_defaults(input);
		bind_this(input, ($$value) => set(searchInputEl, $$value), () => get(searchInputEl));
		reset(div_4);
		var button_2 = sibling(div_4, 2);
		reset(form);
		var button_3 = sibling(form, 2);
		var node_3 = child(button_3);
		Icons(node_3, {
			name: "compass",
			size: 17
		});
		var span_1 = sibling(node_3, 2);
		var text = only_child(span_1, true);
		reset(button_3);
		var node_4 = sibling(button_3, 2);
		var consequent = ($$anchor) => {
			var p = root$1();
			append($$anchor, p);
		};
		var consequent_1 = ($$anchor) => {
			var p_1 = root_1$1();
			var text_1 = only_child(p_1, true);
			template_effect(() => set_text(text_1, $location().error));
			append($$anchor, p_1);
		};
		if_block(node_4, ($$render) => {
			if ($location().loading) $$render(consequent);
			else if ($location().error) $$render(consequent_1, 1);
		});
		var node_5 = sibling(node_4, 2);
		var consequent_3 = ($$anchor) => {
			var div_5 = root_4();
			var ul = sibling(child(div_5), 2);
			each(ul, 5, () => $location().searchResults, (res) => `${res.name}-${res.lat}-${res.lon}`, ($$anchor, res) => {
				var li = root_3();
				var button_4 = child(li);
				var div_6 = child(button_4);
				var div_7 = child(div_6);
				var text_2 = only_child(div_7, true);
				var node_6 = sibling(div_7, 2);
				var consequent_2 = ($$anchor) => {
					var div_8 = root_2$1();
					var text_3 = only_child(div_8, true);
					template_effect(() => set_text(text_3, get(res).country));
					append($$anchor, div_8);
				};
				if_block(node_6, ($$render) => {
					if (get(res).country) $$render(consequent_2);
				});
				reset(div_6);
				var span_2 = sibling(div_6, 2);
				var text_4 = only_child(span_2);
				reset(button_4);
				reset(li);
				template_effect(($0, $1) => {
					set_text(text_2, get(res).name);
					set_text(text_4, `${$0 ?? ""}, ${$1 ?? ""}`);
				}, [() => get(res).lat.toFixed(1), () => get(res).lon.toFixed(1)]);
				delegated("click", button_4, () => chooseCity(get(res).name, get(res).lat, get(res).lon, get(res).country));
				append($$anchor, li);
			});
			reset(ul);
			reset(div_5);
			append($$anchor, div_5);
		};
		if_block(node_5, ($$render) => {
			if ($location().searchResults && $location().searchResults.length > 0) $$render(consequent_3);
		});
		var node_7 = sibling(node_5, 2);
		var consequent_7 = ($$anchor) => {
			var div_9 = root_9();
			var ul_1 = sibling(child(div_9), 2);
			each(ul_1, 7, () => $location().savedCities, (city) => `${city.name}-${city.lat}-${city.lon}`, ($$anchor, city, idx) => {
				const preview = user_derived(() => getPreview(get(city)));
				const active = user_derived(() => isSameCity($location(), get(city)));
				var li_1 = root_8();
				var button_5 = child(li_1);
				var div_10 = child(button_5);
				var div_11 = child(div_10);
				var text_5 = only_child(div_11, true);
				var div_12 = sibling(div_11, 2);
				var text_6 = only_child(div_12, true);
				reset(div_10);
				var node_8 = sibling(div_10, 2);
				var consequent_4 = ($$anchor) => {
					var div_13 = root_5();
					var node_9 = child(div_13);
					Icons(node_9, {
						get name() {
							return get(preview).icon;
						},
						size: 15
					});
					var span_3 = sibling(node_9, 2);
					var text_7 = only_child(span_3);
					reset(div_13);
					template_effect(($0) => set_text(text_7, `${$0 ?? ""}°`), [() => displayTempFromCelsius(get(preview).tempC, $preferences().unitSystem)]);
					append($$anchor, div_13);
				};
				if_block(node_8, ($$render) => {
					if (get(preview)) $$render(consequent_4);
				});
				reset(button_5);
				var div_14 = sibling(button_5, 2);
				var node_10 = child(div_14);
				var consequent_5 = ($$anchor) => {
					var button_6 = root_6();
					var node_11 = child(button_6);
					Icons(node_11, {
						name: "star",
						size: 15
					});
					reset(button_6);
					template_effect(() => set_attribute(button_6, "aria-label", `Pin ${get(city).name ?? ""} to top`));
					delegated("click", button_6, () => pinSavedCity(get(city)));
					append($$anchor, button_6);
				};
				if_block(node_10, ($$render) => {
					if (get(idx) > 0) $$render(consequent_5);
				});
				var node_12 = sibling(node_10, 2);
				var consequent_6 = ($$anchor) => {
					var button_7 = root_7();
					var node_13 = child(button_7);
					Icons(node_13, {
						name: "trash",
						size: 15
					});
					reset(button_7);
					template_effect(() => set_attribute(button_7, "aria-label", `Remove ${get(city).name ?? ""} from saved cities`));
					delegated("click", button_7, () => removeSavedCity(get(city)));
					append($$anchor, button_7);
				};
				if_block(node_12, ($$render) => {
					if (!get(active) || $location().savedCities.length > 1) $$render(consequent_6);
				});
				reset(div_14);
				reset(li_1);
				template_effect(() => {
					set_class(div_11, 1, `truncate text-sm font-medium ${get(active) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-900 dark:text-slate-100"}`);
					set_text(text_5, get(city).name);
					set_text(text_6, get(city).country || "Saved");
				});
				delegated("click", button_5, () => chooseCity(get(city).name, get(city).lat, get(city).lon, get(city).country));
				append($$anchor, li_1);
			});
			reset(ul_1);
			reset(div_9);
			append($$anchor, div_9);
		};
		if_block(node_7, ($$render) => {
			if ($location().savedCities.length > 0) $$render(consequent_7);
		});
		var node_14 = sibling(node_7, 2);
		var consequent_8 = ($$anchor) => {
			var div_15 = root_11();
			var div_16 = sibling(child(div_15), 2);
			each(div_16, 21, () => get(suggestedCities), (city) => `${city.name}-${city.lat}-${city.lon}`, ($$anchor, city) => {
				var button_8 = root_10();
				var span_4 = child(button_8);
				var text_8 = only_child(span_4, true);
				var span_5 = sibling(span_4, 2);
				var text_9 = only_child(span_5, true);
				reset(button_8);
				template_effect(() => {
					set_text(text_8, get(city).name);
					set_text(text_9, get(city).country);
				});
				delegated("click", button_8, () => chooseCity(get(city).name, get(city).lat, get(city).lon, get(city).country));
				append($$anchor, button_8);
			});
			reset(div_16);
			reset(div_15);
			append($$anchor, div_15);
		};
		if_block(node_14, ($$render) => {
			if (get(suggestedCities).length > 0) $$render(consequent_8);
		});
		reset(div_3);
		reset(div_1);
		bind_this(div_1, ($$value) => set(dialogEl, $$value), () => get(dialogEl));
		reset(div);
		template_effect(() => {
			set_value(input, get(searchQuery));
			button_2.disabled = $location().loading;
			button_3.disabled = $location().loading;
			set_text(text, $location().loading ? "Locating..." : "Use Current GPS Location");
		});
		delegated("click", button, closeSheet);
		delegated("click", button_1, closeSheet);
		event("submit", form, handleSubmit);
		delegated("input", input, (e) => handleSearchInput(e.currentTarget.value));
		delegated("click", button_3, handleUseGps);
		append($$anchor, div);
	};
	if_block(node, ($$render) => {
		if (open()) $$render(consequent_9);
	});
	append($$anchor, fragment);
	pop();
	$$cleanup();
}
delegate(["click", "input"]);
// src/routes/+layout.svelte
var root = from_html(`<link rel="icon"/> <!>`, 1);
var root_1 = from_html(`<div role="status" class="border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200">You are offline — showing saved forecasts where available.</div>`);
var root_2 = from_html(`<div class="flex min-h-screen flex-col bg-[#F7F8FA] text-[#111827] transition-colors duration-200 dark:bg-[#0D1117] dark:text-[#F1F5F9]"><header class="sticky top-0 z-30 h-[52px] border-b border-slate-200/80 bg-white/90 backdrop-blur-md md:h-16 dark:border-slate-800/90 dark:bg-[#0D1117]/90"><div class="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6"><a class="font-display shrink-0 text-lg font-bold tracking-tight whitespace-nowrap text-slate-900 dark:text-slate-50">WearCast</a> <nav aria-label="Primary" class="hidden items-center gap-7 text-sm font-medium md:flex"><a>Today</a> <a>Outlook</a> <a>Settings</a></nav> <div class="flex shrink-0 items-center"><button type="button" aria-label="Change active city" class="inline-flex min-h-[40px] max-w-[190px] items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-slate-800 sm:text-sm dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"><!> <span class="truncate"> </span></button></div></div></header> <!> <main class="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pt-8 md:pb-12"><!></main> <nav aria-label="Mobile Navigation" class="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-[#0D1117]/95"><div class="grid h-14 grid-cols-3 items-center"><a><!> <span>Today</span></a> <a><!> <span>Outlook</span></a> <a><!> <span>Settings</span></a></div></nav> <!></div>`);
function _layout($$anchor, $$props) {
	push($$props, true);
	const $location = () => store_get(location, "$location", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let locationSheetOpen = state(false);
	let isOnline = state(true);
	let pathname = user_derived(() => page.url.pathname);
	let webManifestLink = user_derived(() => pwaInfo ? pwaInfo.webManifest.linkTag : "");
	function isHome(path) {
		return path === `${base}/` || path === base || path === "/";
	}
	function isForecast(path) {
		return path.startsWith(`${base}/forecast`);
	}
	function isSettings(path) {
		return path.startsWith(`${base}/settings`);
	}
	onMount(() => {
		set(isOnline, navigator.onLine, true);
		const onOnline = () => set(isOnline, true);
		const onOffline = () => set(isOnline, false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		initPwaInstallLifecycle();
		initWeatherLifecycle();
		initNotificationLifecycle();
		if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator) __vitePreload(async () => {
			const { registerSW } = await import("../chunks/CNGW53SX.js");
			return { registerSW };
		}, __vite__mapDeps([0,1]), import.meta.url).then(({ registerSW }) => {
			registerSW({ immediate: true });
		}).catch(() => {});
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	});
	var div = root_2();
	head("12qhfyh", ($$anchor) => {
		var fragment = root();
		var link = first_child(fragment);
		var node = sibling(link, 2);
		html(node, () => get(webManifestLink));
		template_effect(() => set_attribute(link, "href", favicon_default));
		effect(() => {
			$document.title = "WearCast — Weather-Adaptive Outfit Planner";
		});
		append($$anchor, fragment);
	});
	var header = child(div);
	var div_1 = child(header);
	var a = child(div_1);
	var nav = sibling(a, 2);
	var a_1 = child(nav);
	var a_2 = sibling(a_1, 2);
	var a_3 = sibling(a_2, 2);
	reset(nav);
	var div_2 = sibling(nav, 2);
	var button = child(div_2);
	var node_1 = child(button);
	Icons(node_1, {
		name: "pin",
		size: 15,
		class: "shrink-0"
	});
	var span = sibling(node_1, 2);
	var text = only_child(span, true);
	reset(button);
	reset(div_2);
	reset(div_1);
	reset(header);
	var node_2 = sibling(header, 2);
	var consequent = ($$anchor) => {
		var div_3 = root_1();
		append($$anchor, div_3);
	};
	if_block(node_2, ($$render) => {
		if (!get(isOnline)) $$render(consequent);
	});
	var main = sibling(node_2, 2);
	var node_3 = child(main);
	snippet(node_3, () => $$props.children);
	reset(main);
	var nav_1 = sibling(main, 2);
	var div_4 = child(nav_1);
	var a_4 = child(div_4);
	var node_4 = child(a_4);
	Icons(node_4, {
		name: "home",
		size: 20
	});
	next(2);
	reset(a_4);
	var a_5 = sibling(a_4, 2);
	var node_5 = child(a_5);
	Icons(node_5, {
		name: "calendar",
		size: 20
	});
	next(2);
	reset(a_5);
	var a_6 = sibling(a_5, 2);
	var node_6 = child(a_6);
	Icons(node_6, {
		name: "sliders",
		size: 20
	});
	next(2);
	reset(a_6);
	reset(div_4);
	reset(nav_1);
	LocationSheet(sibling(nav_1, 2), {
		get open() {
			return get(locationSheetOpen);
		},
		set open($$value) {
			set(locationSheetOpen, $$value, true);
		}
	});
	reset(div);
	template_effect(($0, $1, $2, $3, $4, $5) => {
		set_attribute(a, "href", `${base ?? ""}/`);
		set_attribute(a_1, "href", `${base ?? ""}/`);
		set_class(a_1, 1, `shrink-0 py-1 whitespace-nowrap transition-colors ${$0 ?? ""}`);
		set_attribute(a_2, "href", `${base ?? ""}/forecast`);
		set_class(a_2, 1, `shrink-0 py-1 whitespace-nowrap transition-colors ${$1 ?? ""}`);
		set_attribute(a_3, "href", `${base ?? ""}/settings`);
		set_class(a_3, 1, `shrink-0 py-1 whitespace-nowrap transition-colors ${$2 ?? ""}`);
		set_text(text, $location().name || "Set City");
		set_attribute(a_4, "href", `${base ?? ""}/`);
		set_class(a_4, 1, `flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${$3 ?? ""}`);
		set_attribute(a_5, "href", `${base ?? ""}/forecast`);
		set_class(a_5, 1, `flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${$4 ?? ""}`);
		set_attribute(a_6, "href", `${base ?? ""}/settings`);
		set_class(a_6, 1, `flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${$5 ?? ""}`);
	}, [
		() => isHome(get(pathname)) ? "border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white" : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100",
		() => isForecast(get(pathname)) ? "border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white" : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100",
		() => isSettings(get(pathname)) ? "border-b-2 border-[#0F62FE] text-slate-950 dark:border-[#60A5FA] dark:text-white" : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100",
		() => isHome(get(pathname)) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-500 dark:text-slate-400",
		() => isForecast(get(pathname)) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-500 dark:text-slate-400",
		() => isSettings(get(pathname)) ? "text-[#0F62FE] dark:text-[#60A5FA]" : "text-slate-500 dark:text-slate-400"
	]);
	delegated("click", button, () => set(locationSheetOpen, true));
	append($$anchor, div);
	pop();
	$$cleanup();
}
delegate(["click"]);
export { _layout as component, _layout_exports as universal };
