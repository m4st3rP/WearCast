import "../chunks/BynlILVK.js";
import { $ as set, A as comment, D as if_block, F as delegated, G as $document, H as template_effect, I as event, J as first_child, K as $window, L as get, O as set_text, P as delegate, U as user_effect, V as effect, X as only_child, Z as sibling, _ as select_option, a as setup_stores, at as reset, b as head, d as remove_input_defaults, et as state, f as set_attribute, g as init_select, it as next, j as from_html, k as append, m as set_value, nt as pop, o as store_get, q as child, rt as push, s as store_set, tt as user_derived, u as bind_this, w as each, y as set_class, z as tick } from "../chunks/-MMVJuln.js";
import { C as setUnitSystem, D as formatConditionBucket, E as deriveCalibrationInsight, H as displayTempFromCelsius, O as THRESHOLD_BOUNDS_C, S as setUmbrellaProb, T as updateThreshold, U as formatTempDeltaFromCelsius, V as celsiusFromDisplayTemp, _ as setCustomScheduleWindow, b as setSchedulePreset, d as calibrationLog, f as clearCalibrationLog, g as setActivityProfile, h as resetPreferences, p as preferences, t as Icons, v as setNotificationTime, x as setSensitivity, y as setNotificationsEnabled } from "../chunks/jaI-BnUz.js";
import { a as openAndroidExactAlarmSettings, c as sendTestNotification, d as triggerPwaInstall, i as openAndroidBatterySettings, o as requestNotificationPermission, r as notificationStatus, s as scheduleDailyNotification, t as theme, u as pwaInstall } from "../chunks/DIvSmR1S.js";
// src/lib/components/PWAInstallButton.svelte
var root$1 = from_html(`<div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800"><div><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Install WearCast App</span> <span class="text-xs text-slate-500 dark:text-slate-400">Add to your home screen for fast offline access.</span></div> <button type="button" class="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0043CE] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]">Install App</button></div>`);
var root_1$1 = from_html(`<div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="ios-install-title"><button type="button" aria-label="Close iOS installation guide" tabindex="-1" class="fixed inset-0 cursor-default bg-transparent"></button> <div class="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#151B23]"><h3 id="ios-install-title" class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Install on iPhone or iPad</h3> <ol class="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300"><li>Tap the <strong>Share</strong> button in Safari's toolbar.</li> <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li> <li>Tap <strong>Add</strong> to launch WearCast like a native app.</li></ol> <button type="button" class="mt-5 min-h-[44px] w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white">Got it</button></div></div>`);
var root_2$1 = from_html(`<div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800"><div><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Install on iOS</span> <span class="text-xs text-slate-500 dark:text-slate-400">Save WearCast to your iPhone or iPad home screen.</span></div> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800">How to Install</button></div> <!>`, 1);
function PWAInstallButton($$anchor, $$props) {
	push($$props, true);
	const $pwaInstall = () => store_get(pwaInstall, "$pwaInstall", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let showIOSGuide = state(false);
	let dialogEl = state(null);
	let closeButtonEl = state(null);
	let previousFocus = null;
	function closeGuide() {
		set(showIOSGuide, false);
	}
	function handleKeydown(e) {
		if (!get(showIOSGuide)) return;
		if (e.key === "Escape") {
			e.preventDefault();
			closeGuide();
			return;
		}
		if (e.key === "Tab" && get(dialogEl)) {
			const focusables = Array.from(get(dialogEl).querySelectorAll("button:not([disabled]), a[href], [tabindex]:not([tabindex=\"-1\"])"));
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
		if (get(showIOSGuide)) {
			previousFocus = document.activeElement;
			const prevOverflow = document.body.style.overflow;
			document.body.style.overflow = "hidden";
			tick().then(() => {
				get(closeButtonEl)?.focus();
			});
			return () => {
				document.body.style.overflow = prevOverflow;
				previousFocus?.focus?.();
			};
		}
	});
	var fragment = comment();
	event("keydown", $window, handleKeydown);
	var node = first_child(fragment);
	var consequent_3 = ($$anchor) => {
		var fragment_1 = comment();
		var node_1 = first_child(fragment_1);
		var consequent = ($$anchor) => {
			var div = root$1();
			var button = sibling(child(div), 2);
			reset(div);
			delegated("click", button, function(...$$args) {
				triggerPwaInstall?.apply(this, $$args);
			});
			append($$anchor, div);
		};
		var consequent_2 = ($$anchor) => {
			var fragment_2 = root_2$1();
			var div_1 = first_child(fragment_2);
			var button_1 = sibling(child(div_1), 2);
			reset(div_1);
			var node_2 = sibling(div_1, 2);
			var consequent_1 = ($$anchor) => {
				var div_2 = root_1$1();
				var button_2 = child(div_2);
				var div_3 = sibling(button_2, 2);
				var button_3 = sibling(child(div_3), 4);
				bind_this(button_3, ($$value) => set(closeButtonEl, $$value), () => get(closeButtonEl));
				reset(div_3);
				bind_this(div_3, ($$value) => set(dialogEl, $$value), () => get(dialogEl));
				reset(div_2);
				delegated("click", button_2, closeGuide);
				delegated("click", button_3, closeGuide);
				append($$anchor, div_2);
			};
			if_block(node_2, ($$render) => {
				if (get(showIOSGuide)) $$render(consequent_1);
			});
			delegated("click", button_1, () => set(showIOSGuide, true));
			append($$anchor, fragment_2);
		};
		if_block(node_1, ($$render) => {
			if ($pwaInstall().deferredPrompt) $$render(consequent);
			else if ($pwaInstall().isIOS) $$render(consequent_2, 1);
		});
		append($$anchor, fragment_1);
	};
	if_block(node, ($$render) => {
		if (!$pwaInstall().isNative && !$pwaInstall().isInstalled) $$render(consequent_3);
	});
	append($$anchor, fragment);
	pop();
	$$cleanup();
}
delegate(["click"]);
// src/routes/settings/+page.svelte
var root = from_html(`<button type="button"> </button>`);
var root_1 = from_html(`<option> </option>`);
var root_2 = from_html(`<div class="flex items-center gap-2 pt-1 text-xs"><label for="settings-win-start" class="text-slate-500 dark:text-slate-400">From</label> <select id="settings-win-start" class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select> <label for="settings-win-end" class="text-slate-500 dark:text-slate-400">to</label> <select id="settings-win-end" class="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100"></select></div>`);
var root_3 = from_html(`<button type="button" class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F62FE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0043CE]"><!> <span>Enable Alerts</span></button>`);
var root_4 = from_html(`<p class="text-xs font-medium text-[#0F62FE] dark:text-[#60A5FA]" role="status"> </p>`);
var root_5 = from_html(`<li class="px-3.5 py-2.5"><div class="flex items-center justify-between gap-2 text-xs"><span class="font-semibold text-slate-900 dark:text-slate-100"> </span> <span class="shrink-0 font-mono text-slate-400 tabular-nums"> </span></div> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400"> </p></li>`);
var root_6 = from_html(`<div class="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800"><div class="flex items-center justify-between text-xs"><span class="font-semibold text-slate-800 dark:text-slate-200">Upcoming Alerts</span> <span class="font-mono text-slate-400 tabular-nums"> </span></div> <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800"></ul></div>`);
var root_7 = from_html(`<button type="button" class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"><span>Allow Exact Alarms</span></button>`);
var root_8 = from_html(`<div class="flex flex-wrap gap-2 pt-1"><!> <button type="button" class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"><span>Battery Settings</span></button></div>`);
var root_9 = from_html(`<div class="mt-5 space-y-5"><div class="flex items-center justify-between gap-3"><label for="notif-time" class="text-sm font-medium text-slate-800 dark:text-slate-200">Morning Delivery Time</label> <input id="notif-time" type="time" class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-[#0F62FE] focus:outline-none dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-100 dark:focus:border-[#60A5FA]"/></div> <div class="flex flex-wrap gap-2"><!> <button type="button" class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"><!> <span>Send Test Alert</span></button> <button type="button" class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-200 dark:hover:bg-slate-800"><!> <span>Sync Schedule</span></button></div> <!> <!> <details class="group border-t border-slate-100 pt-4 dark:border-slate-800"><summary class="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-700 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"><span>Delivery Diagnostics & Permissions</span> <span class="text-slate-400 transition-transform duration-200 group-open:rotate-180"><!></span></summary> <div class="mt-3 space-y-3 text-xs"><ul class="space-y-1.5 text-slate-600 dark:text-slate-400"><li class="flex justify-between gap-2"><span>Notification Permission</span> <span class="font-medium text-slate-900 dark:text-slate-200"> </span></li> <li class="flex justify-between gap-2"><span>Offline Backup Queue</span> <span class="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-200"> </span></li> <li class="flex justify-between gap-2"><span>Daily Fresh Refresh Worker</span> <span class="font-medium text-slate-900 dark:text-slate-200"> </span></li> <li class="flex justify-between gap-2"><span>Exact Alarm Access</span> <span class="font-medium text-slate-900 dark:text-slate-200"> </span></li> <li class="flex justify-between gap-2"><span>Battery Optimization</span> <span class="font-medium text-slate-900 dark:text-slate-200"> </span></li></ul> <!></div></details></div>`);
var root_10 = from_html(`<p class="mt-1 text-[#0F62FE] dark:text-[#60A5FA]"> </p>`);
var root_11 = from_html(`<li class="flex items-center justify-between gap-2"><span> </span> <span class="font-mono tabular-nums"> </span></li>`);
var root_12 = from_html(`<div class="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs dark:bg-[#0D1117]"><div class="flex items-center justify-between gap-2"><span class="font-semibold text-slate-700 dark:text-slate-200"> </span> <button type="button" class="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400">Clear Log</button></div> <!> <ul class="mt-2 space-y-1 text-slate-500 dark:text-slate-400"></ul></div>`);
var root_13 = from_html(`<div class="flex items-center gap-2"><button type="button" class="min-h-[40px] rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700">Confirm Reset</button> <button type="button" class="min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button></div>`);
var root_14 = from_html(`<button type="button" class="min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-800 dark:hover:text-red-400">Reset Defaults</button>`);
var root_15 = from_html(`<div class="mx-auto max-w-5xl space-y-6"><div><p class="text-xs font-medium text-slate-500 dark:text-slate-400">Personal Calibration & Delivery</p> <h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">Settings</h1></div> <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"><div class="space-y-6 lg:col-span-6"><section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">General</h2> <div class="mt-5 space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Units</span> <span class="text-xs text-slate-500 dark:text-slate-400">Temperature and wind speed scale</span></div> <div class="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#0D1117]"><button type="button">Metric (°C)</button> <button type="button">Imperial (°F)</button></div></div> <div class="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800"><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Appearance</span> <div class="grid grid-cols-3 gap-2"></div></div> <div class="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800"><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Default Activity Profile</span> <div class="grid grid-cols-3 gap-2"></div></div> <div class="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800"><div><span class="block text-sm font-medium text-slate-800 dark:text-slate-200">Out-of-House Window</span> <span class="text-xs text-slate-500 dark:text-slate-400">Choose which hours WearCast dresses you for across Today, Outlook, and morning alerts.</span></div> <div class="flex flex-wrap gap-1.5"></div> <!></div> <!></div></section> <section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><div class="flex items-start justify-between gap-4"><div><h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Daily Notifications</h2> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Fresh morning outfit alerts with offline backup coverage.</p></div> <button type="button" role="switch" aria-label="Enable daily outfit recommendation notifications"><span></span></button></div> <!></section></div> <div class="space-y-6 lg:col-span-6"><section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#151B23]"><div class="flex items-start justify-between gap-3"><div><h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Thermal Sensitivity</h2> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Positive offsets recommend warmer outfits; negative offsets recommend lighter layers.</p></div> <span class="shrink-0 font-mono text-sm font-semibold text-[#0F62FE] tabular-nums dark:text-[#60A5FA]"> </span></div> <div class="mt-4 space-y-2"><label for="sensitivity" class="flex justify-between text-xs text-slate-500 dark:text-slate-400"><span> </span> <span class="font-medium text-slate-700 dark:text-slate-200"> </span> <span> </span></label> <input id="sensitivity" type="range" class="w-full cursor-pointer"/></div> <!> <hr class="my-6 border-slate-100 dark:border-slate-800"/> <div><h2 class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Clothing Thresholds (UTCI)</h2> <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Felt temperatures where WearCast switches each clothing tier.</p></div> <div class="mt-5 space-y-5"><div class="space-y-1.5"><label for="shorts" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Shorts Threshold</span> <span class="font-mono tabular-nums"> </span></label> <input id="shorts" type="range" step="1" class="w-full cursor-pointer"/></div> <div class="space-y-1.5"><label for="sweater" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Sweater / Hoodie Threshold</span> <span class="font-mono tabular-nums"> </span></label> <input id="sweater" type="range" step="1" class="w-full cursor-pointer"/></div> <div class="space-y-1.5"><label for="jacket" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Light Jacket Threshold</span> <span class="font-mono tabular-nums"> </span></label> <input id="jacket" type="range" step="1" class="w-full cursor-pointer"/></div> <div class="space-y-1.5"><label for="heavyJacket" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Heavy Coat Threshold</span> <span class="font-mono tabular-nums"> </span></label> <input id="heavyJacket" type="range" step="1" class="w-full cursor-pointer"/></div> <div class="space-y-1.5"><label for="accessories" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Gloves & Beanie Threshold</span> <span class="font-mono tabular-nums"> </span></label> <input id="accessories" type="range" step="1" class="w-full cursor-pointer"/></div> <div class="space-y-1.5"><label for="umbrella" class="flex justify-between text-sm font-medium text-slate-800 dark:text-slate-200"><span>Rain / Umbrella Probability</span> <span class="font-mono tabular-nums"> </span></label> <input id="umbrella" type="range" min="10" max="100" step="5" class="w-full cursor-pointer"/></div></div> <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800"><p class="text-xs text-slate-500 dark:text-slate-400">Changes save locally on your device automatically.</p> <!></div></section></div></div></div>`);
function _page($$anchor, $$props) {
	push($$props, true);
	const $preferences = () => store_get(preferences, "$preferences", $$stores);
	const $calibrationLog = () => store_get(calibrationLog, "$calibrationLog", $$stores);
	const $notificationStatus = () => store_get(notificationStatus, "$notificationStatus", $$stores);
	const $theme = () => store_get(theme, "$theme", $$stores);
	const [$$stores, $$cleanup] = setup_stores();
	let testFeedback = state(null);
	let confirmReset = state(false);
	const themeOptions = [
		"light",
		"dark",
		"system"
	];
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
	let unitSym = user_derived(() => $preferences().unitSystem === "metric" ? "°C" : "°F");
	let sensitivityLabel = user_derived(() => {
		const s = $preferences().sensitivity;
		if (s <= -2) return "Runs very warm";
		if (s < 0) return "Runs slightly warm";
		if (s === 0) return "Neutral baseline";
		if (s < 2) return "Feels slightly colder";
		return "Feels cold easily";
	});
	let formattedSensitivity = user_derived(() => formatTempDeltaFromCelsius($preferences().sensitivity, $preferences().unitSystem, {
		signed: true,
		allowHalf: $preferences().unitSystem === "metric"
	}));
	let sensitivitySliderValue = user_derived(() => $preferences().unitSystem === "imperial" ? Math.round($preferences().sensitivity * 1.8) : $preferences().sensitivity);
	let minSensitivityLabel = user_derived(() => formatTempDeltaFromCelsius(-5, $preferences().unitSystem, { signed: true }));
	let maxSensitivityLabel = user_derived(() => formatTempDeltaFromCelsius(5, $preferences().unitSystem, { signed: true }));
	let calibrationInsight = user_derived(() => deriveCalibrationInsight($calibrationLog()));
	let previewQueue = user_derived(() => $notificationStatus().upcoming.slice(0, 5));
	let permissionLabel = user_derived(() => {
		switch ($notificationStatus().permissionState) {
			case "granted": return "Granted";
			case "denied": return "Blocked in Settings";
			case "unsupported": return "Not Supported";
			default: return "Not Yet Requested";
		}
	});
	let exactAlarmLabel = user_derived(() => {
		if ($notificationStatus().platform !== "android") return "Android APK Only";
		if ($notificationStatus().exactAlarmState === "granted") return "Granted";
		if ($notificationStatus().exactAlarmState === "denied") return "Needs Permission";
		return "Checking...";
	});
	let batteryOptLabel = user_derived(() => {
		if ($notificationStatus().platform !== "android") return "Android APK Only";
		if ($notificationStatus().ignoringBatteryOptimizations === true) return "Unrestricted";
		if ($notificationStatus().ignoringBatteryOptimizations === false) return "Optimized (May Delay)";
		return "Unknown";
	});
	let needsAndroidAttention = user_derived(() => $notificationStatus().platform === "android" && ($notificationStatus().exactAlarmState === "denied" || $notificationStatus().ignoringBatteryOptimizations === false));
	function updateUnit(target) {
		setUnitSystem(target);
	}
	function displayBound(key, bound) {
		return displayTempFromCelsius(THRESHOLD_BOUNDS_C[key][bound], $preferences().unitSystem);
	}
	function displayThreshold(key) {
		return displayTempFromCelsius($preferences()[key], $preferences().unitSystem);
	}
	function handleThresholdInput(key, rawDisplayValue) {
		const celsius = celsiusFromDisplayTemp(rawDisplayValue, $preferences().unitSystem);
		updateThreshold(key, celsius);
	}
	function handleSensitivityInput(rawDisplayValue) {
		const celsius = $preferences().unitSystem === "imperial" ? rawDisplayValue / 1.8 : rawDisplayValue;
		setSensitivity(celsius);
	}
	async function handleToggleNotifications() {
		const nextEnabled = !$preferences().notificationsEnabled;
		setNotificationsEnabled(nextEnabled);
		if (nextEnabled) {
			if (await requestNotificationPermission() === "denied") set(testFeedback, "Notifications are blocked by your browser or OS settings. Queue preview remains available below.");
		}
	}
	async function handleGrantPermission() {
		if (await requestNotificationPermission() === "granted") {
			await scheduleDailyNotification({ force: true });
			set(testFeedback, "Notification permission granted and schedule synced.");
		} else set(testFeedback, "Notification permission was not granted.");
	}
	async function handleTestNotification() {
		set(testFeedback, "Sending test alert...");
		const res = await sendTestNotification();
		set(testFeedback, res.message, true);
	}
	async function handleReschedule() {
		set(testFeedback, "Refreshing daily schedule...");
		await scheduleDailyNotification({ force: true });
		set(testFeedback, `Schedule synced (${$notificationStatus().scheduledCount} offline backup alerts queued).`);
	}
	function handleResetConfirm() {
		resetPreferences();
		set(confirmReset, false);
		set(testFeedback, "All clothing thresholds and sensitivity restored to defaults (units and notifications kept).");
	}
	function formatQueueDate(date) {
		return date.toLocaleDateString(void 0, {
			weekday: "short",
			month: "short",
			day: "numeric"
		});
	}
	function padHour(h) {
		return `${String(h).padStart(2, "0")}:00`;
	}
	var div = root_15();
	head("1i19ct2", ($$anchor) => {
		effect(() => {
			$document.title = "Settings — WearCast";
		});
	});
	var div_1 = sibling(child(div), 2);
	var div_2 = child(div_1);
	var section = child(div_2);
	var div_3 = sibling(child(section), 2);
	var div_4 = child(div_3);
	var div_5 = sibling(child(div_4), 2);
	var button = child(div_5);
	var button_1 = sibling(button, 2);
	reset(div_5);
	reset(div_4);
	var div_6 = sibling(div_4, 2);
	var div_7 = sibling(child(div_6), 2);
	each(div_7, 20, () => themeOptions, (t) => t, ($$anchor, t) => {
		var button_2 = root();
		var text = only_child(button_2, true);
		template_effect(() => {
			set_attribute(button_2, "aria-pressed", $theme() === t);
			set_class(button_2, 1, `min-h-[44px] rounded-xl border text-sm font-medium capitalize transition-colors ${$theme() === t ? "border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800"}`);
			set_text(text, t);
		});
		delegated("click", button_2, () => store_set(theme, t));
		append($$anchor, button_2);
	});
	reset(div_7);
	reset(div_6);
	var div_8 = sibling(div_6, 2);
	var div_9 = sibling(child(div_8), 2);
	each(div_9, 21, () => activityOptions, (act) => act.id, ($$anchor, act) => {
		var button_3 = root();
		var text_1 = only_child(button_3, true);
		template_effect(() => {
			set_attribute(button_3, "aria-pressed", $preferences().activityProfile === get(act).id);
			set_class(button_3, 1, `min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${$preferences().activityProfile === get(act).id ? "border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800"}`);
			set_text(text_1, get(act).label);
		});
		delegated("click", button_3, () => setActivityProfile(get(act).id));
		append($$anchor, button_3);
	});
	reset(div_9);
	reset(div_8);
	var div_10 = sibling(div_8, 2);
	var div_11 = sibling(child(div_10), 2);
	each(div_11, 21, () => scheduleOptions, (opt) => opt.id, ($$anchor, opt) => {
		var button_4 = root();
		var text_2 = only_child(button_4, true);
		template_effect(() => {
			set_attribute(button_4, "aria-pressed", $preferences().schedulePreset === get(opt).id);
			set_class(button_4, 1, `min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${$preferences().schedulePreset === get(opt).id ? "border-[#0F62FE] bg-[#0F62FE]/8 text-[#0F62FE] dark:border-[#60A5FA] dark:bg-[#60A5FA]/12 dark:text-[#60A5FA]" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1117] dark:text-slate-300 dark:hover:bg-slate-800"}`);
			set_text(text_2, get(opt).label);
		});
		delegated("click", button_4, () => setSchedulePreset(get(opt).id));
		append($$anchor, button_4);
	});
	reset(div_11);
	var node = sibling(div_11, 2);
	var consequent = ($$anchor) => {
		var div_12 = root_2();
		var select = sibling(child(div_12), 2);
		each(select, 20, () => hourChoices.slice(0, 23), (h) => h, ($$anchor, h) => {
			var option = root_1();
			var text_3 = only_child(option, true);
			var option_value = {};
			template_effect(($0) => {
				set_text(text_3, $0);
				if (option_value !== (option_value = h)) option.value = (option.__value = option_value) ?? "";
			}, [() => padHour(h)]);
			append($$anchor, option);
		});
		reset(select);
		var select_value;
		init_select(select);
		var select_1 = sibling(select, 4);
		each(select_1, 20, () => hourChoices.slice(1), (h) => h, ($$anchor, h) => {
			var option_1 = root_1();
			var text_4 = only_child(option_1, true);
			var option_1_value = {};
			template_effect(($0) => {
				option_1.disabled = h <= $preferences().customWindowStart;
				set_text(text_4, $0);
				if (option_1_value !== (option_1_value = h)) option_1.value = (option_1.__value = option_1_value) ?? "";
			}, [() => padHour(h)]);
			append($$anchor, option_1);
		});
		reset(select_1);
		var select_1_value;
		init_select(select_1);
		reset(div_12);
		template_effect(() => {
			if (select_value !== (select_value = $preferences().customWindowStart)) select.value = (select.__value = select_value) ?? "", select_option(select, select_value);
			if (select_1_value !== (select_1_value = $preferences().customWindowEnd)) select_1.value = (select_1.__value = select_1_value) ?? "", select_option(select_1, select_1_value);
		});
		delegated("change", select, (e) => {
			const start = Number(e.currentTarget.value);
			setCustomScheduleWindow(start, Math.max(start + 1, $preferences().customWindowEnd));
		});
		delegated("change", select_1, (e) => {
			const end = Number(e.currentTarget.value);
			setCustomScheduleWindow(Math.min($preferences().customWindowStart, end - 1), end);
		});
		append($$anchor, div_12);
	};
	if_block(node, ($$render) => {
		if ($preferences().schedulePreset === "custom") $$render(consequent);
	});
	reset(div_10);
	PWAInstallButton(sibling(div_10, 2), {});
	reset(div_3);
	reset(section);
	var section_1 = sibling(section, 2);
	var div_13 = child(section_1);
	var button_5 = sibling(child(div_13), 2);
	var span = only_child(button_5);
	reset(div_13);
	var node_2 = sibling(div_13, 2);
	var consequent_6 = ($$anchor) => {
		var div_14 = root_9();
		var div_15 = child(div_14);
		var input = sibling(child(div_15), 2);
		remove_input_defaults(input);
		reset(div_15);
		var div_16 = sibling(div_15, 2);
		var node_3 = child(div_16);
		var consequent_1 = ($$anchor) => {
			var button_6 = root_3();
			var node_4 = child(button_6);
			Icons(node_4, {
				name: "bell",
				size: 15
			});
			next(2);
			reset(button_6);
			delegated("click", button_6, handleGrantPermission);
			append($$anchor, button_6);
		};
		if_block(node_3, ($$render) => {
			if ($notificationStatus().permissionState === "prompt") $$render(consequent_1);
		});
		var button_7 = sibling(node_3, 2);
		var node_5 = child(button_7);
		Icons(node_5, {
			name: "bell",
			size: 15
		});
		next(2);
		reset(button_7);
		var button_8 = sibling(button_7, 2);
		var node_6 = child(button_8);
		Icons(node_6, {
			name: "refresh",
			size: 15
		});
		next(2);
		reset(button_8);
		reset(div_16);
		var node_7 = sibling(div_16, 2);
		var consequent_2 = ($$anchor) => {
			var p = root_4();
			var text_5 = only_child(p, true);
			template_effect(() => set_text(text_5, get(testFeedback)));
			append($$anchor, p);
		};
		if_block(node_7, ($$render) => {
			if (get(testFeedback)) $$render(consequent_2);
		});
		var node_8 = sibling(node_7, 2);
		var consequent_3 = ($$anchor) => {
			var div_17 = root_6();
			var div_18 = child(div_17);
			var span_1 = sibling(child(div_18), 2);
			var text_6 = only_child(span_1);
			reset(div_18);
			var ul = sibling(div_18, 2);
			each(ul, 21, () => get(previewQueue), (item) => item.id, ($$anchor, item) => {
				var li = root_5();
				var div_19 = child(li);
				var span_2 = child(div_19);
				var text_7 = only_child(span_2, true);
				var span_3 = sibling(span_2, 2);
				var text_8 = only_child(span_3, true);
				reset(div_19);
				var p_1 = sibling(div_19, 2);
				var text_9 = only_child(p_1, true);
				reset(li);
				template_effect(($0) => {
					set_text(text_7, get(item).title);
					set_text(text_8, $0);
					set_text(text_9, get(item).body);
				}, [() => formatQueueDate(get(item).scheduledAt)]);
				append($$anchor, li);
			});
			reset(ul);
			reset(div_17);
			template_effect(() => set_text(text_6, `${$preferences().notificationTime ?? ""} daily`));
			append($$anchor, div_17);
		};
		if_block(node_8, ($$render) => {
			if (get(previewQueue).length > 0) $$render(consequent_3);
		});
		var details = sibling(node_8, 2);
		var summary = child(details);
		var span_4 = sibling(child(summary), 2);
		var node_9 = child(span_4);
		Icons(node_9, {
			name: "chevron-down",
			size: 16
		});
		reset(span_4);
		reset(summary);
		var div_20 = sibling(summary, 2);
		var ul_1 = child(div_20);
		var li_1 = child(ul_1);
		var span_5 = sibling(child(li_1), 2);
		var text_10 = only_child(span_5, true);
		reset(li_1);
		var li_2 = sibling(li_1, 2);
		var span_6 = sibling(child(li_2), 2);
		var text_11 = only_child(span_6);
		reset(li_2);
		var li_3 = sibling(li_2, 2);
		var span_7 = sibling(child(li_3), 2);
		var text_12 = only_child(span_7, true);
		reset(li_3);
		var li_4 = sibling(li_3, 2);
		var span_8 = sibling(child(li_4), 2);
		var text_13 = only_child(span_8, true);
		reset(li_4);
		var li_5 = sibling(li_4, 2);
		var span_9 = sibling(child(li_5), 2);
		var text_14 = only_child(span_9, true);
		reset(li_5);
		reset(ul_1);
		var node_10 = sibling(ul_1, 2);
		var consequent_5 = ($$anchor) => {
			var div_21 = root_8();
			var node_11 = child(div_21);
			var consequent_4 = ($$anchor) => {
				var button_9 = root_7();
				delegated("click", button_9, function(...$$args) {
					openAndroidExactAlarmSettings?.apply(this, $$args);
				});
				append($$anchor, button_9);
			};
			if_block(node_11, ($$render) => {
				if ($notificationStatus().exactAlarmState !== "granted") $$render(consequent_4);
			});
			var button_10 = sibling(node_11, 2);
			reset(div_21);
			delegated("click", button_10, function(...$$args) {
				openAndroidBatterySettings?.apply(this, $$args);
			});
			append($$anchor, div_21);
		};
		if_block(node_10, ($$render) => {
			if ($notificationStatus().platform === "android") $$render(consequent_5);
		});
		reset(div_20);
		reset(details);
		reset(div_14);
		template_effect(() => {
			set_value(input, $preferences().notificationTime);
			details.open = get(needsAndroidAttention);
			set_text(text_10, get(permissionLabel));
			set_text(text_11, `${$notificationStatus().scheduledCount ?? ""} alerts queued`);
			set_text(text_12, $notificationStatus().platform === "android" ? $notificationStatus().backgroundWorkerActive ? "WorkManager Active (Daily)" : "Not Scheduled" : "Android APK Only");
			set_text(text_13, get(exactAlarmLabel));
			set_text(text_14, get(batteryOptLabel));
		});
		delegated("input", input, (e) => setNotificationTime(e.currentTarget.value));
		delegated("change", input, (e) => setNotificationTime(e.currentTarget.value));
		delegated("click", button_7, handleTestNotification);
		delegated("click", button_8, handleReschedule);
		append($$anchor, div_14);
	};
	if_block(node_2, ($$render) => {
		if ($preferences().notificationsEnabled) $$render(consequent_6);
	});
	reset(section_1);
	reset(div_2);
	var div_22 = sibling(div_2, 2);
	var section_2 = child(div_22);
	var div_23 = child(section_2);
	var span_10 = sibling(child(div_23), 2);
	var text_15 = only_child(span_10, true);
	reset(div_23);
	var div_24 = sibling(div_23, 2);
	var label = child(div_24);
	var span_11 = child(label);
	var text_16 = only_child(span_11);
	var span_12 = sibling(span_11, 2);
	var text_17 = only_child(span_12, true);
	var span_13 = sibling(span_12, 2);
	var text_18 = only_child(span_13);
	reset(label);
	var input_1 = sibling(label, 2);
	remove_input_defaults(input_1);
	reset(div_24);
	var node_12 = sibling(div_24, 2);
	var consequent_8 = ($$anchor) => {
		var div_25 = root_12();
		var div_26 = child(div_25);
		var span_14 = child(div_26);
		var text_19 = only_child(span_14);
		var button_11 = sibling(span_14, 2);
		reset(div_26);
		var node_13 = sibling(div_26, 2);
		var consequent_7 = ($$anchor) => {
			var p_2 = root_10();
			var text_20 = only_child(p_2, true);
			template_effect(() => set_text(text_20, get(calibrationInsight)));
			append($$anchor, p_2);
		};
		if_block(node_13, ($$render) => {
			if (get(calibrationInsight)) $$render(consequent_7);
		});
		var ul_2 = sibling(node_13, 2);
		each(ul_2, 5, () => $calibrationLog().slice(0, 3), (entry) => entry.id, ($$anchor, entry) => {
			var li_6 = root_11();
			var span_15 = child(li_6);
			var text_21 = only_child(span_15);
			var span_16 = sibling(span_15, 2);
			var text_22 = only_child(span_16, true);
			reset(li_6);
			template_effect(($0, $1) => {
				set_text(text_21, `${get(entry).verdict === "cold" ? "Too Cold" : get(entry).verdict === "warm" ? "Too Warm" : "Just Right"}
										· ${$0 ?? ""}`);
				set_text(text_22, $1);
			}, [() => formatConditionBucket(get(entry).conditionBucket), () => formatTempDeltaFromCelsius(get(entry).newSensitivity, $preferences().unitSystem, {
				signed: true,
				allowHalf: true
			})]);
			append($$anchor, li_6);
		});
		reset(ul_2);
		reset(div_25);
		template_effect(() => set_text(text_19, `Comfort Log (${$calibrationLog().length ?? ""})`));
		delegated("click", button_11, function(...$$args) {
			clearCalibrationLog?.apply(this, $$args);
		});
		append($$anchor, div_25);
	};
	if_block(node_12, ($$render) => {
		if ($calibrationLog().length > 0) $$render(consequent_8);
	});
	var div_27 = sibling(node_12, 6);
	var div_28 = child(div_27);
	var label_1 = child(div_28);
	var span_17 = sibling(child(label_1), 2);
	var text_23 = only_child(span_17);
	reset(label_1);
	var input_2 = sibling(label_1, 2);
	remove_input_defaults(input_2);
	reset(div_28);
	var div_29 = sibling(div_28, 2);
	var label_2 = child(div_29);
	var span_18 = sibling(child(label_2), 2);
	var text_24 = only_child(span_18);
	reset(label_2);
	var input_3 = sibling(label_2, 2);
	remove_input_defaults(input_3);
	reset(div_29);
	var div_30 = sibling(div_29, 2);
	var label_3 = child(div_30);
	var span_19 = sibling(child(label_3), 2);
	var text_25 = only_child(span_19);
	reset(label_3);
	var input_4 = sibling(label_3, 2);
	remove_input_defaults(input_4);
	reset(div_30);
	var div_31 = sibling(div_30, 2);
	var label_4 = child(div_31);
	var span_20 = sibling(child(label_4), 2);
	var text_26 = only_child(span_20);
	reset(label_4);
	var input_5 = sibling(label_4, 2);
	remove_input_defaults(input_5);
	reset(div_31);
	var div_32 = sibling(div_31, 2);
	var label_5 = child(div_32);
	var span_21 = sibling(child(label_5), 2);
	var text_27 = only_child(span_21);
	reset(label_5);
	var input_6 = sibling(label_5, 2);
	remove_input_defaults(input_6);
	reset(div_32);
	var div_33 = sibling(div_32, 2);
	var label_6 = child(div_33);
	var span_22 = sibling(child(label_6), 2);
	var text_28 = only_child(span_22);
	reset(label_6);
	var input_7 = sibling(label_6, 2);
	remove_input_defaults(input_7);
	reset(div_33);
	reset(div_27);
	var div_34 = sibling(div_27, 2);
	var node_14 = sibling(child(div_34), 2);
	var consequent_9 = ($$anchor) => {
		var div_35 = root_13();
		var button_12 = child(div_35);
		var button_13 = sibling(button_12, 2);
		reset(div_35);
		delegated("click", button_12, handleResetConfirm);
		delegated("click", button_13, () => set(confirmReset, false));
		append($$anchor, div_35);
	};
	var alternate = ($$anchor) => {
		var button_14 = root_14();
		delegated("click", button_14, () => set(confirmReset, true));
		append($$anchor, button_14);
	};
	if_block(node_14, ($$render) => {
		if (get(confirmReset)) $$render(consequent_9);
		else $$render(alternate, -1);
	});
	reset(div_34);
	reset(section_2);
	reset(div_22);
	reset(div_1);
	reset(div);
	template_effect(($0, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) => {
		set_attribute(button, "aria-pressed", $preferences().unitSystem === "metric");
		set_class(button, 1, `min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${$preferences().unitSystem === "metric" ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
		set_attribute(button_1, "aria-pressed", $preferences().unitSystem === "imperial");
		set_class(button_1, 1, `min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${$preferences().unitSystem === "imperial" ? "bg-white text-[#0F62FE] shadow-xs dark:bg-[#1E2632] dark:text-[#60A5FA]" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`);
		set_attribute(button_5, "aria-checked", $preferences().notificationsEnabled);
		set_class(button_5, 1, `relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${$preferences().notificationsEnabled ? "bg-[#0F62FE] dark:bg-[#3B82F6]" : "bg-slate-200 dark:bg-slate-700"}`);
		set_class(span, 1, `inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${$preferences().notificationsEnabled ? "translate-x-6" : "translate-x-1"}`);
		set_text(text_15, get(formattedSensitivity));
		set_text(text_16, `Runs Warm (${get(minSensitivityLabel) ?? ""})`);
		set_text(text_17, get(sensitivityLabel));
		set_text(text_18, `Feels Cold (${get(maxSensitivityLabel) ?? ""})`);
		set_attribute(input_1, "min", $preferences().unitSystem === "imperial" ? -9 : -5);
		set_attribute(input_1, "max", $preferences().unitSystem === "imperial" ? 9 : 5);
		set_attribute(input_1, "step", $preferences().unitSystem === "imperial" ? 1 : .5);
		set_value(input_1, get(sensitivitySliderValue));
		set_text(text_23, `${$0 ?? ""}${get(unitSym) ?? ""}`);
		set_attribute(input_2, "min", $1);
		set_attribute(input_2, "max", $2);
		set_value(input_2, $3);
		set_text(text_24, `${$4 ?? ""}${get(unitSym) ?? ""}`);
		set_attribute(input_3, "min", $5);
		set_attribute(input_3, "max", $6);
		set_value(input_3, $7);
		set_text(text_25, `${$8 ?? ""}${get(unitSym) ?? ""}`);
		set_attribute(input_4, "min", $9);
		set_attribute(input_4, "max", $10);
		set_value(input_4, $11);
		set_text(text_26, `${$12 ?? ""}${get(unitSym) ?? ""}`);
		set_attribute(input_5, "min", $13);
		set_attribute(input_5, "max", $14);
		set_value(input_5, $15);
		set_text(text_27, `${$16 ?? ""}${get(unitSym) ?? ""}`);
		set_attribute(input_6, "min", $17);
		set_attribute(input_6, "max", $18);
		set_value(input_6, $19);
		set_text(text_28, `${$preferences().umbrellaProb ?? ""}%`);
		set_value(input_7, $preferences().umbrellaProb);
	}, [
		() => displayThreshold("shortsTemp"),
		() => displayBound("shortsTemp", "min"),
		() => displayBound("shortsTemp", "max"),
		() => displayThreshold("shortsTemp"),
		() => displayThreshold("sweaterTemp"),
		() => displayBound("sweaterTemp", "min"),
		() => displayBound("sweaterTemp", "max"),
		() => displayThreshold("sweaterTemp"),
		() => displayThreshold("jacketTemp"),
		() => displayBound("jacketTemp", "min"),
		() => displayBound("jacketTemp", "max"),
		() => displayThreshold("jacketTemp"),
		() => displayThreshold("heavyJacketTemp"),
		() => displayBound("heavyJacketTemp", "min"),
		() => displayBound("heavyJacketTemp", "max"),
		() => displayThreshold("heavyJacketTemp"),
		() => displayThreshold("accessoriesTemp"),
		() => displayBound("accessoriesTemp", "min"),
		() => displayBound("accessoriesTemp", "max"),
		() => displayThreshold("accessoriesTemp")
	]);
	delegated("click", button, () => updateUnit("metric"));
	delegated("click", button_1, () => updateUnit("imperial"));
	delegated("click", button_5, handleToggleNotifications);
	delegated("input", input_1, (e) => handleSensitivityInput(Number(e.currentTarget.value)));
	delegated("input", input_2, (e) => handleThresholdInput("shortsTemp", Number(e.currentTarget.value)));
	delegated("input", input_3, (e) => handleThresholdInput("sweaterTemp", Number(e.currentTarget.value)));
	delegated("input", input_4, (e) => handleThresholdInput("jacketTemp", Number(e.currentTarget.value)));
	delegated("input", input_5, (e) => handleThresholdInput("heavyJacketTemp", Number(e.currentTarget.value)));
	delegated("input", input_6, (e) => handleThresholdInput("accessoriesTemp", Number(e.currentTarget.value)));
	delegated("input", input_7, (e) => setUmbrellaProb(Number(e.currentTarget.value)));
	append($$anchor, div);
	pop();
	$$cleanup();
}
delegate([
	"click",
	"change",
	"input"
]);
export { _page as component };
