import { c as get, l as writable } from "./-MMVJuln.js";
import "./CsadJ53v.js";
import { n as __vitePreloadThunk } from "./BIRCEYpR.js";
import { H as displayTempFromCelsius, I as weather, L as fetchWeather, N as isWeatherFresh, W as formatTempFromCelsius, Z as location, c as parseNotificationTime, i as buildScheduleSignature, k as resolveScheduleWindow, n as buildDailyNotificationSchedule, o as getCoveredUntilDate, p as preferences, q as getWeatherCodeInfo, r as buildDayWeatherSlice, s as isSchedulableForecastForLocation, u as getRecommendation } from "./jaI-BnUz.js";
// node_modules/@capacitor/core/dist/index.js
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode) {
	/**
	* API is not implemented.
	*
	* This usually means the API can't be used because it is not implemented for
	* the current platform.
	*/
	ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
	/**
	* API is not available.
	*
	* This means the API can't be used right now because:
	*   - it is currently missing a prerequisite, such as network connectivity
	*   - it requires a particular platform or browser version
	*/
	ExceptionCode["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
	constructor(message, code, data) {
		super(message);
		this.message = message;
		this.code = code;
		this.data = data;
	}
};
var getPlatformId = (win) => {
	var _a, _b;
	if (win === null || win === void 0 ? void 0 : win.androidBridge) return "android";
	else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) return "ios";
	else return "web";
};
var createCapacitor = (win) => {
	const capCustomPlatform = win.CapacitorCustomPlatform || null;
	const cap = win.Capacitor || {};
	const Plugins = cap.Plugins = cap.Plugins || {};
	const getPlatform = () => {
		return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
	};
	const isNativePlatform = () => getPlatform() !== "web";
	const isPluginAvailable = (pluginName) => {
		const plugin = registeredPlugins.get(pluginName);
		if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) return true;
		if (getPluginHeader(pluginName)) return true;
		return false;
	};
	const getPluginHeader = (pluginName) => {
		var _a;
		return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
	};
	const handleError = (err) => win.console.error(err);
	const registeredPlugins = /* @__PURE__ */ new Map();
	const registerPlugin = (pluginName, jsImplementations = {}) => {
		const registeredPlugin = registeredPlugins.get(pluginName);
		if (registeredPlugin) {
			console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
			return registeredPlugin.proxy;
		}
		const platform = getPlatform();
		const pluginHeader = getPluginHeader(pluginName);
		let jsImplementation;
		const loadPluginImplementation = async () => {
			if (!jsImplementation && platform in jsImplementations) jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
			else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
			return jsImplementation;
		};
		const createPluginMethod = (impl, prop) => {
			var _a, _b;
			if (pluginHeader) {
				const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
				if (methodHeader) {
					if (methodHeader.rtype === "promise") return (options) => cap.nativePromise(pluginName, prop.toString(), options);
					else return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
				} else if (impl) return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
			} else if (impl) return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
			else throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
		};
		const createPluginMethodWrapper = (prop) => {
			let remove;
			const wrapper = (...args) => {
				const p = loadPluginImplementation().then((impl) => {
					const fn = createPluginMethod(impl, prop);
					if (fn) {
						const p = fn(...args);
						remove = p === null || p === void 0 ? void 0 : p.remove;
						return p;
					} else throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
				});
				if (prop === "addListener") p.remove = async () => remove();
				return p;
			};
			wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
			Object.defineProperty(wrapper, "name", {
				value: prop,
				writable: false,
				configurable: false
			});
			return wrapper;
		};
		const addListener = createPluginMethodWrapper("addListener");
		const removeListener = createPluginMethodWrapper("removeListener");
		const addListenerNative = (eventName, callback) => {
			const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
			const remove = async () => {
				const callbackId = await call;
				await removeListener({
					eventName,
					callbackId
				});
			};
			const p = new Promise((resolve) => call.then(() => resolve({ remove })));
			p.remove = async () => {
				console.warn(`Using addListener() without 'await' is deprecated.`);
				await remove();
			};
			return p;
		};
		const proxy = new Proxy({}, { get(_, prop) {
			switch (prop) {
				case "$$typeof": return;
				case "toJSON": return () => ({});
				case "addListener": return pluginHeader ? addListenerNative : addListener;
				case "removeListener": return removeListener;
				default: return createPluginMethodWrapper(prop);
			}
		} });
		Plugins[pluginName] = proxy;
		registeredPlugins.set(pluginName, {
			name: pluginName,
			proxy,
			platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
		});
		return proxy;
	};
	if (!cap.convertFileSrc) cap.convertFileSrc = (filePath) => filePath;
	cap.getPlatform = getPlatform;
	cap.handleError = handleError;
	cap.isNativePlatform = isNativePlatform;
	cap.isPluginAvailable = isPluginAvailable;
	cap.registerPlugin = registerPlugin;
	cap.Exception = CapacitorException;
	cap.DEBUG = !!cap.DEBUG;
	cap.isLoggingEnabled = !!cap.isLoggingEnabled;
	return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /*#__PURE__*/ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
/**
* Base class web plugins should extend.
*/
var WebPlugin = class {
	constructor() {
		this.listeners = {};
		this.retainedEventArguments = {};
		this.windowListeners = {};
	}
	addListener(eventName, listenerFunc) {
		let firstListener = false;
		if (!this.listeners[eventName]) {
			this.listeners[eventName] = [];
			firstListener = true;
		}
		this.listeners[eventName].push(listenerFunc);
		const windowListener = this.windowListeners[eventName];
		if (windowListener && !windowListener.registered) this.addWindowListener(windowListener);
		if (firstListener) this.sendRetainedArgumentsForEvent(eventName);
		const remove = async () => this.removeListener(eventName, listenerFunc);
		return Promise.resolve({ remove });
	}
	async removeAllListeners() {
		this.listeners = {};
		for (const listener in this.windowListeners) this.removeWindowListener(this.windowListeners[listener]);
		this.windowListeners = {};
	}
	notifyListeners(eventName, data, retainUntilConsumed) {
		const listeners = this.listeners[eventName];
		if (!listeners) {
			if (retainUntilConsumed) {
				let args = this.retainedEventArguments[eventName];
				if (!args) args = [];
				args.push(data);
				this.retainedEventArguments[eventName] = args;
			}
			return;
		}
		listeners.forEach((listener) => listener(data));
	}
	hasListeners(eventName) {
		var _a;
		return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
	}
	registerWindowListener(windowEventName, pluginEventName) {
		this.windowListeners[pluginEventName] = {
			registered: false,
			windowEventName,
			pluginEventName,
			handler: (event) => {
				this.notifyListeners(pluginEventName, event);
			}
		};
	}
	unimplemented(msg = "not implemented") {
		return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
	}
	unavailable(msg = "not available") {
		return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
	}
	async removeListener(eventName, listenerFunc) {
		const listeners = this.listeners[eventName];
		if (!listeners) return;
		const index = listeners.indexOf(listenerFunc);
		if (index !== -1) this.listeners[eventName].splice(index, 1);
		if (!this.listeners[eventName].length) this.removeWindowListener(this.windowListeners[eventName]);
	}
	addWindowListener(handle) {
		window.addEventListener(handle.windowEventName, handle.handler);
		handle.registered = true;
	}
	removeWindowListener(handle) {
		if (!handle) return;
		window.removeEventListener(handle.windowEventName, handle.handler);
		handle.registered = false;
	}
	sendRetainedArgumentsForEvent(eventName) {
		const args = this.retainedEventArguments[eventName];
		if (!args) return;
		delete this.retainedEventArguments[eventName];
		args.forEach((arg) => {
			this.notifyListeners(eventName, arg);
		});
	}
};
/******** END WEB VIEW PLUGIN ********/
/******** COOKIES PLUGIN ********/
/**
* Safely web encode a string value (inspired by js-cookie)
* @param str The string value to encode
*/
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
/**
* Safely web decode a string value (inspired by js-cookie)
* @param str The string value to decode
*/
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
	async getCookies() {
		const cookies = document.cookie;
		const cookieMap = {};
		cookies.split(";").forEach((cookie) => {
			if (cookie.length <= 0) return;
			let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
			key = decode(key).trim();
			value = decode(value).trim();
			cookieMap[key] = value;
		});
		return cookieMap;
	}
	async setCookie(options) {
		try {
			const encodedKey = encode(options.key);
			const encodedValue = encode(options.value);
			const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
			const path = (options.path || "/").replace("path=", "");
			const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
			document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async deleteCookie(options) {
		try {
			document.cookie = `${options.key}=; Max-Age=0`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearCookies() {
		try {
			const cookies = document.cookie.split(";") || [];
			for (const cookie of cookies) document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearAllCookies() {
		try {
			await this.clearCookies();
		} catch (error) {
			return Promise.reject(error);
		}
	}
};
registerPlugin("CapacitorCookies", { web: () => new CapacitorCookiesPluginWeb() });
/**
* Read in a Blob value and return it as a base64 string
* @param blob The blob value to convert to a base64 string
*/
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => {
		const base64String = reader.result;
		resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
	};
	reader.onerror = (error) => reject(error);
	reader.readAsDataURL(blob);
});
/**
* Normalize an HttpHeaders map by lowercasing all of the values
* @param headers The HttpHeaders object to normalize
*/
var normalizeHttpHeaders = (headers = {}) => {
	const originalKeys = Object.keys(headers);
	return Object.keys(headers).map((k) => k.toLocaleLowerCase()).reduce((acc, key, index) => {
		acc[key] = headers[originalKeys[index]];
		return acc;
	}, {});
};
/**
* Builds a string of url parameters that
* @param params A map of url parameters
* @param shouldEncode true if you should encodeURIComponent() the values (true by default)
*/
var buildUrlParams = (params, shouldEncode = true) => {
	if (!params) return null;
	return Object.entries(params).reduce((accumulator, entry) => {
		const [key, value] = entry;
		let encodedValue;
		let item;
		if (Array.isArray(value)) {
			item = "";
			value.forEach((str) => {
				encodedValue = shouldEncode ? encodeURIComponent(str) : str;
				item += `${key}=${encodedValue}&`;
			});
			item.slice(0, -1);
		} else {
			encodedValue = shouldEncode ? encodeURIComponent(value) : value;
			item = `${key}=${encodedValue}`;
		}
		return `${accumulator}&${item}`;
	}, "").substr(1);
};
/**
* Build the RequestInit object based on the options passed into the initial request
* @param options The Http plugin options
* @param extra Any extra RequestInit values
*/
var buildRequestInit = (options, extra = {}) => {
	const output = Object.assign({
		method: options.method || "GET",
		headers: options.headers
	}, extra);
	const type = normalizeHttpHeaders(options.headers)["content-type"] || "";
	if (typeof options.data === "string") output.body = options.data;
	else if (type.includes("application/x-www-form-urlencoded")) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(options.data || {})) params.set(key, value);
		output.body = params.toString();
	} else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
		const form = new FormData();
		if (options.data instanceof FormData) options.data.forEach((value, key) => {
			form.append(key, value);
		});
		else for (const key of Object.keys(options.data)) form.append(key, options.data[key]);
		output.body = form;
		const headers = new Headers(output.headers);
		headers.delete("content-type");
		output.headers = headers;
	} else if (type.includes("application/json") || typeof options.data === "object") output.body = JSON.stringify(options.data);
	return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
	/**
	* Perform an Http request given a set of options
	* @param options Options to build the HTTP request
	*/
	async request(options) {
		const requestInit = buildRequestInit(options, options.webFetchExtra);
		const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
		const url = urlParams ? `${options.url}?${urlParams}` : options.url;
		const response = await fetch(url, requestInit);
		const contentType = response.headers.get("content-type") || "";
		let { responseType = "text" } = response.ok ? options : {};
		if (contentType.includes("application/json")) responseType = "json";
		let data;
		let blob;
		switch (responseType) {
			case "arraybuffer":
			case "blob":
				blob = await response.blob();
				data = await readBlobAsBase64(blob);
				break;
			case "json":
				data = await response.json();
				break;
			default: data = await response.text();
		}
		const headers = {};
		response.headers.forEach((value, key) => {
			headers[key] = value;
		});
		return {
			data,
			headers,
			status: response.status,
			url: response.url
		};
	}
	/**
	* Perform an Http GET request given a set of options
	* @param options Options to build the HTTP request
	*/
	async get(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
	}
	/**
	* Perform an Http POST request given a set of options
	* @param options Options to build the HTTP request
	*/
	async post(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
	}
	/**
	* Perform an Http PUT request given a set of options
	* @param options Options to build the HTTP request
	*/
	async put(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
	}
	/**
	* Perform an Http PATCH request given a set of options
	* @param options Options to build the HTTP request
	*/
	async patch(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
	}
	/**
	* Perform an Http DELETE request given a set of options
	* @param options Options to build the HTTP request
	*/
	async delete(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
	}
};
registerPlugin("CapacitorHttp", { web: () => new CapacitorHttpPluginWeb() });
/******** END HTTP PLUGIN ********/
/******** SYSTEM BARS PLUGIN ********/
/**
* Available status bar styles.
*/
var SystemBarsStyle;
(function(SystemBarsStyle) {
	/**
	* Light system bar content on a dark background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Dark"] = "DARK";
	/**
	* For dark system bar content on a light background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Light"] = "LIGHT";
	/**
	* The style is based on the device appearance or the underlying content.
	* If the device is using Dark mode, the system bars content will be light.
	* If the device is using Light mode, the system bars content will be dark.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
/**
* Available system bar types.
*/
var SystemBarType;
(function(SystemBarType) {
	/**
	* The top status bar on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["StatusBar"] = "StatusBar";
	/**
	* The navigation bar (or gesture bar on iOS) on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
var SystemBarsPluginWeb = class extends WebPlugin {
	async setStyle() {
		this.unavailable("not available for web");
	}
	async setAnimation() {
		this.unavailable("not available for web");
	}
	async show() {
		this.unavailable("not available for web");
	}
	async hide() {
		this.unavailable("not available for web");
	}
};
registerPlugin("SystemBars", { web: () => new SystemBarsPluginWeb() });
// src/lib/stores/pwa.ts
var pwaInstall = writable({
	deferredPrompt: null,
	isInstalled: false,
	isIOS: false,
	isNative: false
});
var pwaLifecycleBound = false;
/**
* Registers global `beforeinstallprompt` and `appinstalled` listeners once at app boot
* so the browser's one-shot install prompt is captured regardless of which route is open.
*/
function initPwaInstallLifecycle() {
	if (pwaLifecycleBound) return;
	pwaLifecycleBound = true;
	if (Capacitor.isNativePlatform()) {
		pwaInstall.update((s) => ({
			...s,
			isNative: true
		}));
		return;
	}
	const isInstalled = typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
	const ua = window.navigator.userAgent.toLowerCase();
	const isIOS = /iphone|ipad|ipod/.test(ua);
	pwaInstall.update((s) => ({
		...s,
		isNative: false,
		isInstalled,
		isIOS
	}));
	window.addEventListener("beforeinstallprompt", (e) => {
		e.preventDefault();
		pwaInstall.update((s) => ({
			...s,
			deferredPrompt: e
		}));
	});
	window.addEventListener("appinstalled", () => {
		pwaInstall.update((s) => ({
			...s,
			isInstalled: true,
			deferredPrompt: null
		}));
	});
}
async function triggerPwaInstall() {
	const current = get(pwaInstall);
	if (!current.deferredPrompt) return false;
	await current.deferredPrompt.prompt();
	const { outcome } = await current.deferredPrompt.userChoice;
	if (outcome === "accepted") {
		pwaInstall.update((s) => ({
			...s,
			isInstalled: true,
			deferredPrompt: null
		}));
		return true;
	}
	return false;
}
// node_modules/@capacitor/local-notifications/dist/esm/definitions.js
/**
* Day of the week. Used for scheduling notifications on a particular weekday.
*/
var Weekday;
(function(Weekday) {
	Weekday[Weekday["Sunday"] = 1] = "Sunday";
	Weekday[Weekday["Monday"] = 2] = "Monday";
	Weekday[Weekday["Tuesday"] = 3] = "Tuesday";
	Weekday[Weekday["Wednesday"] = 4] = "Wednesday";
	Weekday[Weekday["Thursday"] = 5] = "Thursday";
	Weekday[Weekday["Friday"] = 6] = "Friday";
	Weekday[Weekday["Saturday"] = 7] = "Saturday";
})(Weekday || (Weekday = {}));
// node_modules/@capacitor/local-notifications/dist/esm/index.js
var LocalNotifications = registerPlugin("LocalNotifications", { web: () => __vitePreloadThunk(() => import("./C7sfIViq.js").then((m) => () => new m.LocalNotificationsWeb()), [], import.meta.url) });
// src/lib/utils/notifications.ts
var CHANNEL_ID = "wearcast-daily";
var WearCastNative = registerPlugin("WearCastNative");
var notificationStatus = writable({
	platform: Capacitor.isNativePlatform() ? Capacitor.getPlatform() : "web",
	permissionState: "prompt",
	exactAlarmState: "unknown",
	backgroundWorkerActive: false,
	ignoringBatteryOptimizations: null,
	scheduledCount: 0,
	lastSyncedAt: null,
	upcoming: []
});
async function ensureAndroidChannel() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
	try {
		await LocalNotifications.createChannel({
			id: CHANNEL_ID,
			name: "Daily Outfit Recommendations",
			description: "Morning outfit suggestions tailored to your local UTCI forecast.",
			importance: 4,
			visibility: 1,
			vibration: true,
			lights: true
		});
	} catch {}
}
async function requestNotificationPermission() {
	if (Capacitor.isNativePlatform()) {
		await ensureAndroidChannel();
		const status = await LocalNotifications.checkPermissions();
		if (status.display === "prompt" || status.display === "prompt-with-rationale") {
			const state = (await LocalNotifications.requestPermissions()).display === "granted" ? "granted" : "denied";
			notificationStatus.update((s) => ({
				...s,
				permissionState: state
			}));
			return state;
		}
		const state = status.display === "granted" ? "granted" : "denied";
		notificationStatus.update((s) => ({
			...s,
			permissionState: state
		}));
		return state;
	}
	if ("Notification" in window) {
		if (Notification.permission === "default") try {
			const perm = await Notification.requestPermission();
			const state = perm === "granted" ? "granted" : perm === "denied" ? "denied" : "prompt";
			notificationStatus.update((s) => ({
				...s,
				permissionState: state
			}));
			return state;
		} catch {
			return "prompt";
		}
		const state = Notification.permission === "granted" ? "granted" : "denied";
		notificationStatus.update((s) => ({
			...s,
			permissionState: state
		}));
		return state;
	}
	notificationStatus.update((s) => ({
		...s,
		permissionState: "unsupported"
	}));
	return "unsupported";
}
var diagnosticsPromise = null;
async function refreshAndroidDiagnostics() {
	if (!Capacitor.isNativePlatform()) {
		const perm = "Notification" in window ? Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "prompt" : "unsupported";
		notificationStatus.update((s) => ({
			...s,
			platform: "web",
			permissionState: perm
		}));
		return;
	}
	const task = (async () => {
		try {
			const perm = await LocalNotifications.checkPermissions();
			let exactAlarmState = "unknown";
			if (Capacitor.getPlatform() === "android" && typeof LocalNotifications.checkExactNotificationSetting === "function") try {
				exactAlarmState = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === "granted" ? "granted" : "denied";
			} catch {
				exactAlarmState = "unknown";
			}
			let workerScheduled = false;
			let ignoringBatteryOptimizations = null;
			if (Capacitor.getPlatform() === "android") try {
				const nativeStatus = await WearCastNative.getReliabilityStatus();
				workerScheduled = nativeStatus.workerScheduled;
				ignoringBatteryOptimizations = nativeStatus.ignoringBatteryOptimizations;
				exactAlarmState = nativeStatus.exactAlarmGranted ? "granted" : "denied";
			} catch {}
			notificationStatus.update((s) => ({
				...s,
				platform: Capacitor.getPlatform(),
				permissionState: perm.display === "granted" ? "granted" : perm.display === "denied" ? "denied" : "prompt",
				exactAlarmState,
				backgroundWorkerActive: workerScheduled,
				ignoringBatteryOptimizations
			}));
		} catch {}
	})();
	diagnosticsPromise = task;
	await task;
}
async function openAndroidBatterySettings() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return false;
	try {
		const res = await WearCastNative.openBatteryOptimizationSettings();
		return Boolean(res.opened);
	} catch {
		return false;
	}
}
async function openAndroidExactAlarmSettings() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return false;
	try {
		const res = await WearCastNative.openExactAlarmSettings();
		return Boolean(res.opened);
	} catch {
		return false;
	}
}
var lastScheduledSignature = "";
var scheduleGeneration = 0;
var activeScheduleRun = null;
var queuedForceOption = null;
async function runScheduleDailyNotification(options = {}) {
	const runGen = ++scheduleGeneration;
	if (Capacitor.isNativePlatform()) {
		if (!diagnosticsPromise && get(notificationStatus).exactAlarmState === "unknown") await refreshAndroidDiagnostics();
		else if (diagnosticsPromise) await diagnosticsPromise;
		if (runGen !== scheduleGeneration) return;
	}
	const prefs = get(preferences);
	const loc = get(location);
	const currentWeatherState = get(weather);
	const currentDiagnostics = get(notificationStatus);
	if (!prefs.notificationsEnabled || loc.lat === null || loc.lon === null) {
		lastScheduledSignature = "";
		if (Capacitor.isNativePlatform()) try {
			const pending = await LocalNotifications.getPending();
			if (pending.notifications.length > 0) await LocalNotifications.cancel(pending);
			if (Capacitor.getPlatform() === "android") await WearCastNative.syncBackgroundWorker({
				enabled: false,
				lat: loc.lat ?? 0,
				lon: loc.lon ?? 0,
				locationName: loc.name ?? "",
				notificationTime: prefs.notificationTime,
				unitSystem: prefs.unitSystem,
				sensitivity: prefs.sensitivity,
				activityProfile: prefs.activityProfile,
				schedulePreset: prefs.schedulePreset,
				customWindowStart: prefs.customWindowStart,
				customWindowEnd: prefs.customWindowEnd,
				shortsTemp: prefs.shortsTemp,
				sweaterTemp: prefs.sweaterTemp,
				jacketTemp: prefs.jacketTemp,
				heavyJacketTemp: prefs.heavyJacketTemp,
				accessoriesTemp: prefs.accessoriesTemp,
				umbrellaProb: prefs.umbrellaProb
			});
		} catch {}
		notificationStatus.update((s) => ({
			...s,
			backgroundWorkerActive: false,
			scheduledCount: 0,
			upcoming: []
		}));
		return;
	}
	const matchingCurrentData = isSchedulableForecastForLocation(currentWeatherState.data, loc) ? currentWeatherState.data : null;
	if (currentWeatherState.data?.isOfflineFallback && !options.force) return;
	const sig = buildScheduleSignature(prefs, loc.lat, loc.lon, loc.name, matchingCurrentData?.fetchedAt ?? null, currentDiagnostics.exactAlarmState);
	if (!options.force && matchingCurrentData && sig === lastScheduledSignature) return;
	try {
		let forecastData = matchingCurrentData;
		if (!forecastData || !isWeatherFresh(forecastData) && options.force) {
			if (currentWeatherState.loading && !options.force) return;
			forecastData = await fetchWeather(loc.lat, loc.lon);
			if (runGen !== scheduleGeneration) return;
		}
		if (!isSchedulableForecastForLocation(forecastData, loc)) return;
		const scheduleItems = buildDailyNotificationSchedule(forecastData, prefs, prefs.notificationTime, loc.name);
		if (Capacitor.isNativePlatform()) {
			await ensureAndroidChannel();
			if (runGen !== scheduleGeneration) return;
			const pending = await LocalNotifications.getPending();
			if (pending.notifications.length > 0) await LocalNotifications.cancel(pending);
			const latestDiagnostics = get(notificationStatus);
			const allowExact = Capacitor.getPlatform() !== "android" || latestDiagnostics.exactAlarmState === "granted";
			if (scheduleItems.length > 0) try {
				await LocalNotifications.schedule({ notifications: scheduleItems.map((item) => ({
					id: item.id,
					title: item.title,
					body: item.body,
					channelId: CHANNEL_ID,
					schedule: {
						at: item.scheduledAt,
						allowWhileIdle: allowExact
					}
				})) });
			} catch {
				await LocalNotifications.schedule({ notifications: scheduleItems.map((item) => ({
					id: item.id,
					title: item.title,
					body: item.body,
					channelId: CHANNEL_ID,
					schedule: {
						at: item.scheduledAt,
						allowWhileIdle: false
					}
				})) });
			}
			if (Capacitor.getPlatform() === "android") try {
				const coveredUntilDate = getCoveredUntilDate(scheduleItems);
				const workerResult = await WearCastNative.syncBackgroundWorker({
					enabled: true,
					lat: loc.lat,
					lon: loc.lon,
					locationName: loc.name ?? "Your Location",
					notificationTime: prefs.notificationTime,
					unitSystem: prefs.unitSystem,
					sensitivity: prefs.sensitivity,
					activityProfile: prefs.activityProfile,
					schedulePreset: prefs.schedulePreset,
					customWindowStart: prefs.customWindowStart,
					customWindowEnd: prefs.customWindowEnd,
					shortsTemp: prefs.shortsTemp,
					sweaterTemp: prefs.sweaterTemp,
					jacketTemp: prefs.jacketTemp,
					heavyJacketTemp: prefs.heavyJacketTemp,
					accessoriesTemp: prefs.accessoriesTemp,
					umbrellaProb: prefs.umbrellaProb,
					coveredUntilDate
				});
				notificationStatus.update((s) => ({
					...s,
					backgroundWorkerActive: Boolean(workerResult?.scheduled)
				}));
			} catch {}
		}
		lastScheduledSignature = buildScheduleSignature(prefs, loc.lat, loc.lon, loc.name, forecastData.fetchedAt, get(notificationStatus).exactAlarmState);
		notificationStatus.update((s) => ({
			...s,
			scheduledCount: scheduleItems.length,
			lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
			upcoming: scheduleItems
		}));
	} catch {
		const fallbackWeather = get(weather).data;
		if (isSchedulableForecastForLocation(fallbackWeather, loc)) {
			const scheduleItems = buildDailyNotificationSchedule(fallbackWeather, prefs, prefs.notificationTime, loc.name);
			notificationStatus.update((s) => ({
				...s,
				scheduledCount: scheduleItems.length,
				lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
				upcoming: scheduleItems
			}));
		}
	}
}
/**
* Single-flight serialized entry point so concurrent triggers (visibility, weather,
* preferences, manual sync) never interleave cancel() and schedule() operations.
*/
async function scheduleDailyNotification(options = {}) {
	if (activeScheduleRun) {
		queuedForceOption = Boolean(queuedForceOption || options.force);
		return activeScheduleRun;
	}
	activeScheduleRun = (async () => {
		let nextForce = Boolean(options.force);
		while (true) {
			queuedForceOption = null;
			await runScheduleDailyNotification({ force: nextForce });
			if (queuedForceOption === null) break;
			nextForce = queuedForceOption;
		}
	})().finally(() => {
		activeScheduleRun = null;
	});
	return activeScheduleRun;
}
async function sendTestNotification() {
	const nextItem = get(notificationStatus).upcoming[0];
	const title = nextItem?.title ?? "WearCast Test Alert";
	const body = nextItem?.body ?? "Sweater & Light Jacket with long pants. Your daily WearCast notifications are working.";
	if (Capacitor.isNativePlatform()) {
		if (await requestNotificationPermission() !== "granted") return {
			sent: false,
			message: "Notification permission is blocked in Android settings."
		};
		await ensureAndroidChannel();
		await LocalNotifications.schedule({ notifications: [{
			id: 9999,
			title,
			body,
			channelId: CHANNEL_ID,
			schedule: {
				at: new Date(Date.now() + 1500),
				allowWhileIdle: true
			}
		}] });
		return {
			sent: true,
			message: "Test notification scheduled to arrive in 2 seconds."
		};
	}
	if ("Notification" in window) {
		if (await requestNotificationPermission() === "granted") try {
			new Notification(title, { body });
			return {
				sent: true,
				message: "Browser test notification sent."
			};
		} catch {
			return {
				sent: true,
				message: `Preview ready: "${title}" — ${body}`
			};
		}
		return {
			sent: false,
			message: "Browser notification permission was denied. You can still inspect the full 14-day queue below."
		};
	}
	return {
		sent: false,
		message: "This browser does not support native Web Notifications."
	};
}
/**
* Pushes today's computed outfit snapshot to the Android Home Screen Widget.
* Safe no-op on web or non-Android runtimes.
*/
async function syncAndroidWidgetSnapshot() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
	const currentWeather = get(weather).data;
	const loc = get(location);
	const prefs = get(preferences);
	if (!currentWeather || !loc.name) return;
	try {
		const { hours } = parseNotificationTime(prefs.notificationTime);
		const customWin = prefs.schedulePreset !== "now" ? resolveScheduleWindow(prefs) : null;
		const slice = customWin ? buildDayWeatherSlice(currentWeather, currentWeather.currentDate, hours, customWin) : null;
		const rec = slice ? getRecommendation(slice, prefs, void 0, "day") : getRecommendation(currentWeather, prefs, void 0, "current");
		const unitSym = prefs.unitSystem === "metric" ? "°C" : "°F";
		const tempRangeText = `${displayTempFromCelsius(currentWeather.daily.tempMin, prefs.unitSystem)}–${displayTempFromCelsius(currentWeather.daily.tempMax, prefs.unitSystem)}${unitSym}`;
		const feltTempText = `Feels ${formatTempFromCelsius(rec.perceivedUtciC, prefs.unitSystem)}`;
		const conditionLabel = getWeatherCodeInfo(currentWeather.current.weatherCode, currentWeather.current.isDay).label;
		const alertText = rec.isFreezingPrecip ? "Freezing rain — traction boots advised" : rec.isSnowing ? `Snow ${rec.effectivePrecipProb}% · ${rec.footwear}` : rec.isRaining && rec.isUmbrellaUnsafeWind ? "Windy rain — hooded shell, skip umbrella" : rec.isRaining ? `Rain ${rec.effectivePrecipProb}% · ${rec.footwear}` : rec.accessories.length > 0 ? `Bring: ${rec.accessories.join(", ")}` : rec.footwear;
		const now = /* @__PURE__ */ new Date();
		const updatedAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		await WearCastNative.syncWidgetData({
			cityName: loc.name,
			conditionLabel,
			tops: rec.tops,
			bottoms: rec.bottoms,
			feltTempText,
			tempRangeText,
			alertText,
			updatedAt
		});
	} catch {}
}
var lifecycleBound = false;
/**
* Keeps the 14-day notification queue and Android Home Screen Widget synced cleanly
* when fresh weather arrives, location changes, or notification/threshold preferences settle.
* Never prompts for permission on cold launch.
*/
function initNotificationLifecycle() {
	if (lifecycleBound) return;
	lifecycleBound = true;
	let rescheduleTimer = null;
	const debouncedReschedule = (delayMs = 600) => {
		if (rescheduleTimer) clearTimeout(rescheduleTimer);
		rescheduleTimer = setTimeout(() => {
			scheduleDailyNotification();
			syncAndroidWidgetSnapshot();
		}, delayMs);
	};
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") refreshAndroidDiagnostics().then(() => debouncedReschedule(200));
	});
	weather.subscribe((w) => {
		if (w.data && !w.loading && !w.data.isOfflineFallback) debouncedReschedule(200);
	});
	location.subscribe(() => {
		debouncedReschedule(400);
	});
	preferences.subscribe(() => {
		debouncedReschedule(800);
	});
	refreshAndroidDiagnostics();
}
// src/lib/stores/theme.ts
function parseTheme(raw) {
	return raw === "light" || raw === "dark" || raw === "system" ? raw : "system";
}
function readStoredTheme() {
	try {
		return parseTheme(window.localStorage.getItem("wearcast-theme"));
	} catch {
		return "system";
	}
}
function applyThemeClass(value) {
	const prefersDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
	if (value === "dark" || value === "system" && prefersDark) document.documentElement.classList.add("dark");
	else document.documentElement.classList.remove("dark");
}
var theme = writable(readStoredTheme());
theme.subscribe((value) => {
	const valid = parseTheme(value);
	try {
		window.localStorage.setItem("wearcast-theme", valid);
	} catch {}
	applyThemeClass(valid);
});
if (typeof window.matchMedia === "function") window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
	if (get(theme) === "system") {
		if (e.matches) document.documentElement.classList.add("dark");
		else document.documentElement.classList.remove("dark");
	}
});
export { openAndroidExactAlarmSettings as a, sendTestNotification as c, triggerPwaInstall as d, Capacitor as f, openAndroidBatterySettings as i, initPwaInstallLifecycle as l, initNotificationLifecycle as n, requestNotificationPermission as o, WebPlugin as p, notificationStatus as r, scheduleDailyNotification as s, theme as t, pwaInstall as u };
