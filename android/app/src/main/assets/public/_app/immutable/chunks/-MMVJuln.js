// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// node_modules/svelte/src/internal/shared/utils.js
var is_array = Array.isArray;
var index_of = Array.prototype.indexOf;
var includes = Array.prototype.includes;
var array_from = Array.from;
var define_property = Object.defineProperty;
var get_descriptor = Object.getOwnPropertyDescriptor;
var get_descriptors = Object.getOwnPropertyDescriptors;
var object_prototype = Object.prototype;
var array_prototype = Array.prototype;
var get_prototype_of = Object.getPrototypeOf;
var is_extensible = Object.isExtensible;
var has_own_property = Object.prototype.hasOwnProperty;
var noop = () => {};
/** @param {Array<() => void>} arr */
function run_all(arr) {
	for (var i = 0; i < arr.length; i++) arr[i]();
}
/**
* TODO replace with Promise.withResolvers once supported widely enough
* @template [T=void]
*/
function deferred() {
	/** @type {(value: T) => void} */
	var resolve;
	/** @type {(reason: any) => void} */
	var reject;
	return {
		promise: new Promise((res, rej) => {
			resolve = res;
			reject = rej;
		}),
		resolve,
		reject
	};
}
var DIRTY = 2048;
var MAYBE_DIRTY = 4096;
/** Prevents updates during an outro. Set on the paused root and its affected descendants. */
var INERT = 8192;
var DESTROYED = 16384;
/** Set once a reaction has run for the first time */
var REACTION_RAN = 32768;
/** Effect is in the process of getting destroyed. Can be observed in child teardown functions */
var DESTROYING = 1 << 25;
/**
* 'Transparent' effects do not create a transition boundary.
* This is on a block effect 99% of the time but may also be on a branch effect if its parent block effect was pruned
*/
var EFFECT_TRANSPARENT = 65536;
var EAGER_EFFECT = 1 << 17;
var EFFECT_PRESERVED = 1 << 19;
/**
* A branch created offscreen or kept there after an outro. Only batches that
* select it can update it. Unlike a newly created branch, a retained branch
* can also be `PAUSED` while it waits to play its intros.
*/
var EFFECT_OFFSCREEN = 1 << 28;
var REACTION_IS_UPDATING = 1 << 21;
var ASYNC = 1 << 22;
var ERROR_VALUE = 1 << 23;
/** A run of the reaction asked for an abort signal (see `getAbortSignal`) */
var HAS_ABORT_CONTROLLER = 1 << 27;
/** The global state of the derived is a value that was assigned to it, rather than a run of it */
var ASSIGNED = 1 << 26;
var STATE_SYMBOL = Symbol("$state");
/** Marks component export objects, so that `proxy(...)` leaves them untouched */
var COMPONENT_SYMBOL = Symbol("component");
var LEGACY_PROPS = Symbol("legacy props");
var ATTRIBUTES_CACHE = Symbol("attributes");
var CLASS_CACHE = Symbol("class");
var STYLE_CACHE = Symbol("style");
var TEXT_CACHE = Symbol("text");
var FORM_RESET_HANDLER = Symbol("form reset");
/** allow users to ignore aborted signal errors if `reason.name === 'StaleReactionError` */
var STALE_REACTION = new class StaleReactionError extends Error {
	name = "StaleReactionError";
	message = "The reaction that called `getAbortSignal()` was re-run or destroyed";
}();
var IS_XHTML = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml");
var CUSTOM_RENDERER_NODE_TYPE_MAP = /** @type {const} */ ({
	fragment: 11,
	element: 1,
	text: 3,
	comment: 8
});
// node_modules/svelte/src/constants.js
var HYDRATION_ERROR = {};
var UNINITIALIZED = Symbol("uninitialized");
var NAMESPACE_SVG = "http://www.w3.org/2000/svg";
var NAMESPACE_MATHML = "http://www.w3.org/1998/Math/MathML";
/**
* Reading a derived belonging to a now-destroyed effect may result in stale values
* @param {void} values
*/
function derived_inert(values) {
	console.warn(`https://svelte.dev/e/derived_inert`);
}
/**
* Expected to find a hydratable with key `%key%` during hydration, but did not
* @param {{ "key": string }} values
*/
function hydratable_missing_but_expected(values) {
	console.warn(`https://svelte.dev/e/hydratable_missing_but_expected`);
}
/**
* Hydration failed because the initial UI does not match what was rendered on the server
* @param {void | { "location": string }} values
*/
function hydration_mismatch(values) {
	console.warn(`https://svelte.dev/e/hydration_mismatch`);
}
/**
* The `value` property of a `<select multiple>` element should be an array, but it received a non-array value. The selection will be kept as is.
* @param {void} values
*/
function select_multiple_invalid_value(values) {
	console.warn(`https://svelte.dev/e/select_multiple_invalid_value`);
}
/**
* A `<svelte:boundary>` `reset` function only resets the boundary the first time it is called
* @param {void} values
*/
function svelte_boundary_reset_noop(values) {
	console.warn(`https://svelte.dev/e/svelte_boundary_reset_noop`);
}
// node_modules/svelte/src/internal/client/dom/hydration.js
/** @import { TemplateNode } from '#client' */
/**
* Use this variable to guard everything related to hydration code so it can be treeshaken out
* if the user doesn't use the `hydrate` method and these code paths are therefore not needed.
*/
var hydrating = false;
/** @param {boolean} value */
function set_hydrating(value) {
	hydrating = value;
}
var hydrating_data = false;
/** @param {boolean} value */
function set_hydrating_data(value) {
	hydrating_data = value;
}
/**
* The node that is currently being hydrated. This starts out as the first node inside the opening
* <!--[--> comment, and updates each time a component calls `$.child(...)` or `$.sibling(...)`.
* When entering a block (e.g. `{#if ...}`), `hydrate_node` is the block opening comment; by the
* time we leave the block it is the closing comment, which serves as the block's anchor.
* @type {TemplateNode}
*/
var hydrate_node;
/** @param {TemplateNode | null} node */
function set_hydrate_node(node) {
	if (node === null) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	return hydrate_node = node;
}
function hydrate_next() {
	return set_hydrate_node(/* @__PURE__ */ get_next_sibling(hydrate_node));
}
/** @param {TemplateNode} node */
function reset(node) {
	if (!hydrating) return;
	if (/* @__PURE__ */ get_next_sibling(hydrate_node) !== null) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	hydrate_node = node;
}
function next(count = 1) {
	if (hydrating) {
		var i = count;
		var node = hydrate_node;
		while (i--) node = /** @type {TemplateNode} */ (/* @__PURE__ */ get_next_sibling(node));
		hydrate_node = node;
	}
}
/**
* Skips or removes (depending on {@link remove}) all nodes starting at `hydrate_node` up until the next hydration end comment
* @param {boolean} remove
*/
function skip_nodes(remove = true) {
	var depth = 0;
	var node = hydrate_node;
	while (true) {
		if (node_type(node) === 8) {
			var data = get_node_value(node) ?? "";
			if (data === "]") {
				if (depth === 0) return node;
				depth -= 1;
			} else if (data === "[" || data === "[!" || data.startsWith("[?") || data[0] === "[" && !isNaN(Number(data.slice(1)))) depth += 1;
		}
		var next = /** @type {TemplateNode} */ (/* @__PURE__ */ get_next_sibling(node));
		if (remove) remove_node(node);
		node = next;
	}
}
/**
*
* @param {TemplateNode} node
*/
function read_hydration_instruction(node) {
	if (!node || node_type(node) !== 8) {
		hydration_mismatch();
		throw HYDRATION_ERROR;
	}
	return get_node_value(node) ?? "";
}
// node_modules/svelte/src/internal/client/reactivity/equality.js
/** @import { Equals } from '#client' */
/** @type {Equals} */
function equals(value) {
	return value === this.v;
}
/**
* @param {unknown} a
* @param {unknown} b
* @returns {boolean}
*/
function safe_not_equal(a, b) {
	return a != a ? b == b : a !== b || a !== null && typeof a === "object" || typeof a === "function";
}
/** @type {Equals} */
function safe_equals(value) {
	return !safe_not_equal(value, this.v);
}
// node_modules/svelte/src/internal/shared/errors.js
/**
* Cannot use `%name%(...)` unless the `experimental.async` compiler option is `true`
* @param {{ "name": string }} values
* @returns {never}
*/
function experimental_async_required(values) {
	throw new Error(`https://svelte.dev/e/experimental_async_required`);
}
/**
* `%name%(...)` can only be used during component initialisation
* @param {{ "name": string }} values
* @returns {never}
*/
function lifecycle_outside_component(values) {
	throw new Error(`https://svelte.dev/e/lifecycle_outside_component`);
}
/**
* Context was not set in the current component or any of its ancestors
* @param {void} values
* @returns {never}
*/
function missing_context(values) {
	throw new Error(`https://svelte.dev/e/missing_context`);
}
// node_modules/svelte/src/internal/client/errors.js
/**
* `%operation%` is not supported when rendering with a custom renderer
* @param {{ "operation": string }} values
* @returns {never}
*/
function custom_renderer_unsupported_operation(values) {
	throw new Error(`https://svelte.dev/e/custom_renderer_unsupported_operation`);
}
/**
* Keyed each block has duplicate key at indexes %a% and %b%
* @param {{ "a": string; "b": string; "value"?: string }} values
* @returns {never}
*/
function each_key_duplicate(values) {
	throw new Error(`https://svelte.dev/e/each_key_duplicate`);
}
/**
* `%rune%` cannot be used inside an effect cleanup function
* @param {{ "rune": string }} values
* @returns {never}
*/
function effect_in_teardown(values) {
	throw new Error(`https://svelte.dev/e/effect_in_teardown`);
}
/**
* Effect cannot be created inside a `$derived` value that was not itself created inside an effect
* @param {void} values
* @returns {never}
*/
function effect_in_unowned_derived(values) {
	throw new Error(`https://svelte.dev/e/effect_in_unowned_derived`);
}
/**
* `%rune%` can only be used inside an effect (e.g. during component initialisation)
* @param {{ "rune": string }} values
* @returns {never}
*/
function effect_orphan(values) {
	throw new Error(`https://svelte.dev/e/effect_orphan`);
}
/**
* Maximum update depth exceeded. This typically indicates that an effect reads and writes the same piece of state
* @param {void} values
* @returns {never}
*/
function effect_update_depth_exceeded(values) {
	throw new Error(`https://svelte.dev/e/effect_update_depth_exceeded`);
}
/**
* Cannot commit a fork that was already discarded
* @param {void} values
* @returns {never}
*/
function fork_discarded(values) {
	throw new Error(`https://svelte.dev/e/fork_discarded`);
}
/**
* Cannot create or commit a fork inside an effect or when state changes are pending
* @param {void} values
* @returns {never}
*/
function fork_timing(values) {
	throw new Error(`https://svelte.dev/e/fork_timing`);
}
/**
* `getAbortSignal()` cannot be called after an `await`
* @param {void} values
* @returns {never}
*/
function get_abort_signal_after_await(values) {
	throw new Error(`https://svelte.dev/e/get_abort_signal_after_await`);
}
/**
* `getAbortSignal()` can only be called inside an effect or derived
* @param {void} values
* @returns {never}
*/
function get_abort_signal_outside_reaction(values) {
	throw new Error(`https://svelte.dev/e/get_abort_signal_outside_reaction`);
}
/**
* Failed to hydrate the application
* @param {void} values
* @returns {never}
*/
function hydration_failed(values) {
	throw new Error(`https://svelte.dev/e/hydration_failed`);
}
/**
* Svelte's DOM operations have not been initialized. This can happen if a bundler incorrectly removes side-effect-only imports. Check the `sideEffects` setting in your package.json
* @param {void} values
* @returns {never}
*/
function invalid_bundler_config(values) {
	throw new Error(`https://svelte.dev/e/invalid_bundler_config`);
}
/**
* `createRawSnippet` cannot be used with a custom renderer
* @param {void} values
* @returns {never}
*/
function invalid_snippet_in_custom_renderer(values) {
	throw new Error(`https://svelte.dev/e/invalid_snippet_in_custom_renderer`);
}
/**
* `%name%(...)` cannot be used in runes mode
* @param {{ "name": string }} values
* @returns {never}
*/
function lifecycle_legacy_only(values) {
	throw new Error(`https://svelte.dev/e/lifecycle_legacy_only`);
}
/**
* Cannot do `bind:%key%={undefined}` when `%key%` has a fallback value
* @param {{ "key": string }} values
* @returns {never}
*/
function props_invalid_value(values) {
	throw new Error(`https://svelte.dev/e/props_invalid_value`);
}
/**
* Property descriptors defined on `$state` objects must contain `value` and always be `enumerable`, `configurable` and `writable`.
* @param {void} values
* @returns {never}
*/
function state_descriptors_fixed(values) {
	throw new Error(`https://svelte.dev/e/state_descriptors_fixed`);
}
/**
* Cannot set prototype of `$state` object
* @param {void} values
* @returns {never}
*/
function state_prototype_fixed(values) {
	throw new Error(`https://svelte.dev/e/state_prototype_fixed`);
}
/**
* Updating state inside `$derived(...)`, `$inspect(...)` or a template expression is forbidden. If the value should not be reactive, declare it without `$state`
* @param {void} values
* @returns {never}
*/
function state_unsafe_mutation(values) {
	throw new Error(`https://svelte.dev/e/state_unsafe_mutation`);
}
/**
* A `<svelte:boundary>` `reset` function cannot be called while an error is still being handled
* @param {void} values
* @returns {never}
*/
function svelte_boundary_reset_onerror(values) {
	throw new Error(`https://svelte.dev/e/svelte_boundary_reset_onerror`);
}
// node_modules/svelte/src/internal/client/dom/task.js
/** @type {Array<() => void>} */
var micro_tasks = [];
function run_micro_tasks() {
	var tasks = micro_tasks;
	micro_tasks = [];
	run_all(tasks);
}
/**
* @param {() => void} fn
*/
function queue_micro_task(fn) {
	if (micro_tasks.length === 0 && !is_flushing_sync) {
		var tasks = micro_tasks;
		queueMicrotask(() => {
			if (tasks === micro_tasks) run_micro_tasks();
		});
	}
	micro_tasks.push(fn);
}
/**
* Synchronously run any queued tasks.
*/
function flush_tasks() {
	while (micro_tasks.length > 0) run_micro_tasks();
}
// node_modules/svelte/src/internal/client/reactivity/status.js
/** @import { Derived, Signal } from '#client' */
var STATUS_MASK = ~(DIRTY | MAYBE_DIRTY);
/**
* @param {Signal} signal
* @param {number} status `DIRTY`, `MAYBE_DIRTY`, or `0` (clean)
*/
function set_signal_status(signal, status) {
	signal.f = signal.f & STATUS_MASK | status;
}
/**
* Set a derived's status to clean or MAYBE_DIRTY based on its connection state.
* @param {Derived} derived
*/
function update_derived_status(derived) {
	if ((derived.f & 512) !== 0 || derived.edges === null) set_signal_status(derived, 0);
	else set_signal_status(derived, MAYBE_DIRTY);
}
// node_modules/svelte/src/internal/shared/context.js
/**
* @template T
* @param {(key: object) => T} get_context
* @param {(key: object, context: T) => T} set_context
* @param {(key: object) => boolean} has_context
* @returns {[() => T, (context: T) => T, () => boolean]}
*/
function create_context(get_context, set_context, has_context) {
	const key = {};
	return [
		() => {
			if (!has_context(key)) missing_context();
			return get_context(key);
		},
		(context) => set_context(key, context),
		() => has_context(key)
	];
}
/**
* @typedef {{ p: Context | null, c: Map<unknown, unknown> | null }} Context
*/
/**
* @param {Context} context
* @returns {Map<unknown, unknown> | null}
*/
function get_parent_context(context) {
	let parent = context.p;
	while (parent !== null && parent.c === null) parent = parent.p;
	return parent?.c ?? null;
}
/**
* @param {Context | null} context
* @param {string} name
* @returns {Map<unknown, unknown>}
*/
function get_or_init_context_map(context, name) {
	if (context === null) lifecycle_outside_component({ name });
	return context.c ??= new Map(get_parent_context(context) || void 0);
}
// node_modules/svelte/src/internal/client/context.js
/** @import { ComponentContext, DevStackEntry, Effect } from '#client' */
/** @type {ComponentContext | null} */
var component_context = null;
/** @param {ComponentContext | null} context */
function set_component_context(context) {
	component_context = context;
}
/**
* Returns a `[get, set, has]` triplet of functions for working with context in a type-safe way.
*
* `get` will throw an error if `set` has not yet been called in the current component or any of
* its ancestors.
*
* @template T
* @returns {[() => T, (context: T) => T, () => boolean]}
* @since 5.40.0
*/
function createContext() {
	return create_context(getContext, setContext, hasContext) /** @type {[() => T, (context: T) => T, () => boolean]} */;
}
/**
* Retrieves the context set with the specified `key` in the current component or any of its
* ancestors. If multiple components set the same key, the value from the closest one is returned.
* A `setContext` call in the current component is only visible to `getContext` calls that run after it.
* Must be called during component initialisation.
*
* [`createContext`](https://svelte.dev/docs/svelte/svelte#createContext) is a type-safe alternative.
*
* @template T
* @param {any} key
* @returns {T}
*/
function getContext(key) {
	return get_or_init_context_map(component_context, "getContext").get(key);
}
/**
* Associates an arbitrary `context` object with the current component and the specified `key`
* and returns that object. The context is then available to the component itself and all of its
* descendants (including slotted content) with `getContext`.
*
* Like lifecycle functions, this must be called during component initialisation.
*
* [`createContext`](https://svelte.dev/docs/svelte/svelte#createContext) is a type-safe alternative.
*
* @template T
* @param {any} key
* @param {T} context
* @returns {T}
*/
function setContext(key, context) {
	get_or_init_context_map(component_context, "setContext").set(key, context);
	return context;
}
/**
* Checks whether a given `key` has been set in the context of the current component or any of
* its ancestors. Must be called during component initialisation.
*
* @param {any} key
* @returns {boolean}
*/
function hasContext(key) {
	return get_or_init_context_map(component_context, "hasContext").has(key);
}
/**
* Retrieves the whole context map that belongs to the current component, including entries
* inherited from its ancestors. Must be called during component initialisation. Useful, for
* example, if you programmatically create a component and want to pass the existing context to it.
*
* @template {Map<any, any>} [T=Map<any, any>]
* @returns {T}
*/
function getAllContexts() {
	return get_or_init_context_map(component_context, "getAllContexts") /** @type {T} */;
}
/**
* @param {Record<string, unknown>} props
* @param {any} runes
* @param {Function} [fn]
* @returns {void}
*/
function push(props, runes = false, fn) {
	component_context = {
		p: component_context,
		i: false,
		c: null,
		e: null,
		s: props,
		x: null,
		r /** @type {Effect} */: active_effect,
		l: null
	};
}
/**
* @template {Record<string, any>} T
* @param {T} [component]
* @returns {T}
*/
function pop(component) {
	var context = /** @type {ComponentContext} */ (component_context);
	var effects = context.e;
	if (effects !== null) {
		context.e = null;
		for (var fn of effects) create_user_effect(fn);
	}
	if (component !== void 0) context.x = component;
	context.i = true;
	component_context = context.p;
	return mark_as_component(component);
}
/**
* Add a symbol to the object (or create one if undefined) to mark it as a component so it isn't proxified.
* @param {any} component
*/
function mark_as_component(component = {}) {
	define_property(component, COMPONENT_SYMBOL, { value: true });
	return component;
}
/** @returns {boolean} */
function is_runes() {
	return true;
}
// node_modules/svelte/src/internal/client/custom-renderer/state.js
/**
* @type {Renderer<any> | null}
*/
var current_renderer = null;
// node_modules/svelte/src/internal/client/reactivity/async.js
/** @import { Effect, Source, Value } from '#client' */
/** @import { Batch } from './batch.js' */
/**
* @param {Blocker[]} blockers
* @param {Array<() => any>} sync
* @param {Array<() => Promise<any>>} async
* @param {(values: Value[]) => any} fn
*/
function flatten(blockers, sync, async, fn) {
	fn(sync.map(is_runes() ? derived : derived_safe_equal));
}
/**
* The script's state while a `run` step executes.
* Async expressions set `batch` when they deliver their first value. `continued` holds callbacks
* to run after the script resumes, and `signals` lists the expressions in creation order.
* @type {Runner | null}
*/
var current_runner = null;
/**
* The batch that `batch` was merged into, if any (transitively), else `batch` itself
* @param {Batch} batch
*/
function merge_target(batch) {
	while (batch.merged !== null) batch = batch.merged;
	return batch;
}
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function derived(fn) {
	var flags = 2 | DIRTY;
	if (active_effect !== null) active_effect.f |= EFFECT_PRESERVED;
	return {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals,
		f: flags,
		fn,
		reactions: null,
		mv: 0,
		rv: 0,
		v /** @type {V} */: UNINITIALIZED,
		wv: 0,
		parent: active_effect,
		ac: null
	};
}
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function user_derived(fn) {
	const d = /* @__PURE__ */ derived(fn);
	push_reaction_value(d);
	return d;
}
/**
* @template V
* @param {() => V} fn
* @returns {Derived<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function derived_safe_equal(fn) {
	const signal = /* @__PURE__ */ derived(fn);
	signal.equals = safe_equals;
	return signal;
}
/**
* @param {Derived} derived
* @returns {void}
*/
function destroy_derived_effects(derived) {
	var effects = derived.effects;
	if (effects !== null) {
		derived.effects = null;
		for (var i = 0; i < effects.length; i += 1) destroy_effect(
			effects[i]
			/** @type {Effect} */
		);
	}
}
/**
* @template T
* @param {Derived} derived
* @returns {T}
*/
function execute_derived(derived) {
	var prev_active_effect = active_effect;
	var parent = derived.parent;
	if (!is_destroying_effect && parent !== null && derived.v !== UNINITIALIZED && (parent.f & 24576) !== 0) {
		derived_inert();
		update_derived_status(derived);
		return derived.v;
	}
	set_active_effect(parent);
	try {
		destroy_derived_effects(derived);
		return update_reaction(derived);
	} finally {
		set_active_effect(prev_active_effect);
	}
}
/**
* Update the global state of a derived, adopting the active batch's run if its view has
* become the real world (e.g. because a fork was committed), or re-evaluating it otherwise.
* `signal` can be a source, too, which is cheaper than checking first (this is called for every dependency that
* is checked): only reactions ever get a dirty status, so `is_dirty` returns `false` for a source right away
* @param {Value} signal
* @returns {void}
*/
function update_derived(signal) {
	var derived = /** @type {Derived} */ (signal);
	if (!is_dirty(derived)) return;
	var records = view_batch?.records;
	var record = records?.get(derived);
	var owner = record === void 0 ? null : get_live_effect(derived);
	if (record !== void 0 && is_current(record.deps, record.dv, owner)) {
		if (is_destroyed(owner)) return;
		/** @type {Map<Reaction, BatchRecord>} */ records.delete(derived);
		promote_record(derived, record);
	} else execute_derived(derived);
}
/**
* The value of `derived` as the view of the world of the active batch sees it, with its version: an
* assigned value that holds, or a run of it whose versions are what the view holds — a record in the
* batch, or the derived itself (i.e. its global state) — or else a new run. Results are cached for the
* lifetime of the view (see `view_cache`), unless the derived is disconnected, in which case nothing
* would remove them from the cache when they become stale — they are only reused within one derived read,
* until the next explicit write (see `get_view_check`).
* @param {Derived} derived
* @returns {Derived | DerivedRecord | BatchValue}
*/
function get_view(derived) {
	return derived;
}
/**
* @param {Derived} derived
*/
function freeze_derived_effects(derived) {
	if (derived.effects === null) return;
	for (const e of derived.effects) if (e.teardown || (e.f & 0x8000000) !== 0) {
		e.teardown?.();
		abort_all(e);
		if (e.fn !== null) e.teardown = noop;
		remove_reactions(e);
		destroy_effect_children(e);
	}
}
/**
* @param {Derived} derived
*/
function unfreeze_derived_effects(derived) {
	if (derived.effects === null) return;
	for (const e of derived.effects) if (e.teardown && e.fn !== null) update_effect(e);
}
// node_modules/svelte/src/internal/client/reactivity/batch.js
/** @import { Fork } from 'svelte' */
/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
/** @import { Boundary } from '../dom/blocks/boundary.js' */
/** @type {Batch | null} */
var first_batch = null;
/** @type {Batch | null} */
var last_batch = null;
/** @type {Batch | null} */
var current_batch = null;
/**
* The batch currently being processed (see `#process`)
* @type {Batch | null}
*/
var processing_batch = null;
/**
* @typedef {Object} TeardownContext
* @property {Map<Value, BatchValue>} reverted_values What teardowns see instead of the values sources hold: the values
* from before the writes that caused the teardowns (the `previous` of the batch being processed, see `flush`). For
* block effects that re-run right away because of a user effect's writes, also the writes of the effects that ran
* before it in the same commit, which apply (see `flush_queued_effects`)
* @property {Map<Derived, BatchValue> | null} derived_cache The values of deriveds in this view (see `runtime.js#teardown_view`),
* until it changes
* @property {TeardownContext | null} parent The context to restore after a nested flush or eager block
*/
/**
* Effect teardowns revert the writes that caused them (see `runtime.js#teardown_view`).
* (A teardown outside of a flush reverts nothing, but gets a context to cache its deriveds in, for as long as it
* runs — see `execute_effect_teardown`)
* @type {TeardownContext | null}
*/
var teardown_context = null;
/** @param {TeardownContext | null} context */
function set_teardown_context(context) {
	teardown_context = context;
}
/** @param {Map<Value, BatchValue>} [values] */
function push_teardown_context(values) {
	var context = teardown_context = {
		reverted_values: new Map(teardown_context?.reverted_values),
		derived_cache: null,
		parent: teardown_context
	};
	for (const [source, value] of values ?? []) context.reverted_values.set(source, value);
	return context;
}
/**
* A write in a teardown remains visible after returning to an enclosing teardown view,
* and the deriveds that teardowns evaluated may depend on it
* @param {Value} source
* @param {Source} [invalidate] A dependent source to invalidate only in views changed by this write
*/
function teardown_write(source, invalidate) {
	for (var context = teardown_context; context !== null; context = context.parent) {
		var values = context.reverted_values;
		if (invalidate !== void 0) {
			var previous = values.get(source);
			if (previous === void 0 || previous.v === batch_value(source)) continue;
			values.set(invalidate, {
				v: invalidate.v,
				wv: increment_write_version(),
				e: false,
				assigned: false
			});
		}
		values.delete(source);
		context.derived_cache?.clear();
	}
}
/**
* When time travelling (i.e. working in one batch, while other batches
* still have ongoing work), we ignore the real values of affected
* signals in favour of their values within the batch — along with their
* versions: the batch's writes, and the values from before the writes of
* other batches, which its view of the world undoes (see `activate`).
* `null` means that the real world (i.e. the latest values) applies.
* Doesn't contain computed deriveds, these are in {@link view_cache}.
* @type {Map<Value, BatchValue> | null}
*/
var batch_values = null;
/**
* The value of a source in the active batch (which inside a fork differs from `source.v`)
* @template T
* @param {Value<T>} source
* @returns {T}
*/
function batch_value(source) {
	return (batch_values?.get(source) ?? source).v;
}
/**
* The values of deriveds in the active view of the world, for as long as it is active (see `get_view`):
* a record of a run (in which case `e` tells whether its value is an error), the derived itself if its
* global state applies, or the write to it that holds (an assignment). Exists whenever `batch_values` does
* @type {Map<Derived, Derived | DerivedRecord | BatchValue> | null}
*/
var view_cache = null;
/**
* The batch whose view of the world is active (see `activate`). Block and async
* effects that run while it is processed, and deriveds evaluated with values
* that are not the latest, are recorded in this batch
* @type {Batch | null}
*/
var view_batch = null;
/** @type {Effect | null} */
var last_scheduled_effect = null;
var is_flushing_sync = false;
/**
* During traversal, this is an array. Newly created effects are (if not immediately
* executed) pushed to this array, rather than going through the scheduling
* rigamarole that would cause another turn of the flush loop.
* @type {Effect[] | null}
*/
var collected_effects = null;
/**
* An array of effects that are marked during traversal as a result of a `set`
* (not `internal_set`) call. These will be added to the next batch and
* trigger another `batch.process()`
* @type {Effect[] | null}
* @deprecated when we get rid of legacy mode and stores, we can get rid of this
*/
var legacy_updates = null;
var flush_count = 0;
var mark_version = 0;
/** Issue a unique stamp for a reaction or dependency walk (see `Derived#mv`). */
function next_mark_version() {
	return ++mark_version;
}
var uid = 1;
/** @type {number | null} */
var last_processed = null;
/**
* Monotonically increasing stamp for each `#resolve`/`#traverse` pass. Stored in `effect.wv`
* on `BRANCH_EFFECT` and `ROOT_EFFECT` nodes instead of mutating status flags, so skipped, detached,
* inert, or erroring branches can never leak stale markers to subsequent passes.
*/
var traversal_version = 0;
/**
* Stacks of active `#traverse` passes (`active_version_stack` is strictly increasing),
* so a nested `ROOT_EFFECT` detached mid-traversal — including during a re-entrant
* `flushSync` — is enqueued onto every enclosing pass that still has pending work in it.
*
* TODO once non-async mode is removed and `flushSync` is a no-op during traversal,
* re-entrant `#traverse` can't happen: replace both stacks and the loop in
* `enqueue_detached_root` with a single `active_roots` variable and
* `if (active_roots !== null && effect.wv === traversal_version) active_roots.push(effect)`.
* @type {Effect[][]}
*/
var active_roots_stack = [];
/** @type {number[]} */
var active_version_stack = [];
/**
* If `effect` is a nested `ROOT_EFFECT` that was marked for one or more active traversal
* passes, append it to each matching pass's root list so it still gets traversed after
* being detached from its parent.
* @param {Effect} effect
*/
function enqueue_detached_root(effect) {
	for (let i = active_version_stack.length - 1; i >= 0; i--) if (effect.wv >= active_version_stack[i]) active_roots_stack[i].push(effect);
}
var Batch = class Batch {
	id = uid++;
	/** True as soon as `#process` was called */
	started = false;
	linked = true;
	/** @type {Batch | null} */
	prev = null;
	/** @type {Batch | null} */
	next = null;
	/** @type {Map<Effect, ReturnType<typeof deferred<any>>> | null} */
	async_deriveds = null;
	/**
	* The current values (and their versions) of any sources that are updated in this batch,
	* including deriveds that were overridden via assignment — until it commits them (see `#commit`).
	* Its keys are those of `this.previous`, plus the sources this batch gave their first value. `e` says whether
	* the value is an error
	* @type {Map<Value, BatchValue>}
	*/
	current = /* @__PURE__ */ new Map();
	/**
	* The values (and their versions) of any sources that are updated in this batch _before_ those updates took place.
	* For a derived, `assigned` says whether its value before was assigned, too (otherwise it was computed).
	* A source that this batch gave its first value (e.g. an async expression that resolved for the first time) has
	* no entry: there's no value from before it, so other views can't undo the write, and teardowns don't revert it.
	* @type {Map<Value, BatchValue>}
	*/
	previous = /* @__PURE__ */ new Map();
	/**
	* Results of reactions that belong to this batch rather than to the real world:
	* deriveds evaluated in this batch's view of the world with values that are not the
	* latest ones, and block/async effects that ran while this batch was processed.
	* Effect records become global state when the batch commits (see `promote_record`)
	* @type {Map<Reaction, BatchRecord> | null}
	*/
	records = null;
	/**
	* Earlier batches whose changes are part of this batch's view of the world, because
	* they intersect with it (this batch will be merged into them, see `#merge`)
	* @type {Batch[]}
	*/
	folded = [];
	/**
	* When the batch is committed (and the DOM is updated), we need to remove old branches
	* and append new ones by calling the functions added inside (if/each/key/etc) blocks.
	* Each callback maps to the writes that apply in the teardowns it causes, if it was added
	* while block effects re-ran eagerly (see `eager_block_writes`)
	* @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null}
	*/
	#commit_callbacks = null;
	/**
	* If a fork is discarded, we need to destroy any effects that are no longer needed
	* (see `#commit_callbacks`)
	* @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null}
	*/
	#discard_callbacks = null;
	/**
	* Async effects that are currently in flight
	* @type {Map<Effect, number> | null}
	*/
	#pending = null;
	/**
	* Effects whose async work settled, waiting to be removed from `#pending`
	* when this batch starts processing (so another batch flushing first doesn't
	* treat this batch's boundary work as rendered before it flushes)
	* @type {Effect[]}
	*/
	#decremented = [];
	/**
	* A deferred that resolves when the batch is committed, used with `settled()`
	* TODO replace with Promise.withResolvers once supported widely enough
	* @type {{ promise: Promise<void>, resolve: (value?: any) => void, reject: (reason: unknown) => void } | null}
	*/
	#deferred = null;
	/**
	* Effects to (re-)validate when this batch is processed next, and their status (DIRTY or MAYBE_DIRTY):
	* those that were scheduled while it wasn't being processed (see {@link schedule}), and those whose run
	* was deferred because it has pending work (see `#defer_effects`)
	* @type {Map<Effect, number> | null}
	*/
	#unprocessed = null;
	/**
	* Effects that were scheduled in this batch but not yet 'resolved' into the
	* root effects that need to be flushed. Resolving — the upwards traversal that
	* stamps ancestor branches/roots with the pass's `traversal_version` (see `#resolve`) —
	* is deferred until the batch is processed.
	* May contain duplicates — deduplication happens during resolving
	* @type {Effect[]}
	*/
	#scheduled = [];
	/**
	* Branches that still exist, but will be destroyed when this batch
	* is committed — we skip over these during `#process`
	* @type {Set<Effect> | null}
	*/
	#skipped_branches = null;
	/**
	* Branches that this batch selected (see `unskip_effect`). A branch that is offscreen until
	* it is committed (see `EFFECT_OFFSCREEN`) only exists in the views of the batches that selected it
	* @type {Set<Effect> | null}
	*/
	#unskipped_branches = null;
	is_fork = false;
	/**
	* The batch that this one was merged into, if any (see `#merge`). Its async work that is still in flight
	* continues as part of that one
	* @type {Batch | null}
	*/
	merged = null;
	/**
	* Batches whose runs this batch aborted. Merge into them before waiting for pending work.
	* Requests belong to this batch because a synchronous derived can abort outside traversal,
	* before an unrelated batch is processed (e.g. a fork being committed).
	* @type {Set<Batch> | null}
	*/
	merge_requests = null;
	#committed = false;
	#decrement_queued = false;
	constructor() {
		if (last_batch === null) first_batch = last_batch = this;
		else {
			last_batch.next = this;
			this.prev = last_batch;
		}
		last_batch = this;
	}
	#is_deferred() {
		return false;
	}
	/**
	* Whether `effect` is a branch that this batch skips, that only exists offscreen for other batches,
	* or that a batch whose writes are part of this batch's view skips (unless this batch selected it)
	* @param {Effect} effect
	*/
	#skips(effect) {
		if (this.#skipped_branches?.has(effect)) return true;
		if (this.#unskipped_branches?.has(effect)) return false;
		if ((effect.f & 268435456) !== 0) return true;
		for (var i = this.folded.length - 1; i >= 0; i--) {
			var batch = this.folded[i];
			if (batch.#skipped_branches?.has(effect)) return true;
			if (batch.#unskipped_branches?.has(effect)) return false;
		}
		return false;
	}
	/**
	* Whether `effect` is inside a branch that this batch skips, i.e. doesn't exist in its view of the world
	* @param {Effect} effect
	*/
	is_skipped(effect) {
		for (var e = /** @type {Effect | null} */ (effect); e !== null; e = e.parent) if (this.#skips(e)) return true;
		return false;
	}
	/**
	* Whether async work in `effect` holds up this batch — or, with `root`, the boundary whose content `root` is.
	* It doesn't if the effect is inside a branch that this batch skips (the branch is going to be destroyed),
	* or inside a boundary that is pending (which shows its pending snippet in the meantime).
	* Unlike a skipped branch, the content of a pending boundary does exist in the view of the batch: its
	* effects are still re-validated (see `#revalidate`), they just don't keep the batch from committing
	* @param {Effect} effect
	* @param {Effect | null} [root]
	*/
	is_blocked_by(effect, root = null) {
		return false;
	}
	/**
	* Whether `root` (a boundary's `#main_effect`) exists and has no blocking pending async work in this batch's view
	* @param {Effect} root
	*/
	is_boundary_ready(root) {
		return true;
	}
	/**
	* @param {Effect} effect
	*/
	skip_effect(effect) {
		(this.#skipped_branches ??= /* @__PURE__ */ new Set()).add(effect);
		this.#unskipped_branches?.delete(effect);
	}
	/**
	* @param {Effect} effect
	*/
	unskip_effect(effect) {
		if (this.#skipped_branches?.delete(effect) || !this.#unskipped_branches?.has(effect) && (effect.f & 268435456) !== 0) this.revalidate_branch(effect);
		(this.#unskipped_branches ??= /* @__PURE__ */ new Set()).add(effect);
	}
	/**
	* Sync mode only (remove once non-async mode is removed)
	*/
	get has_skipped_branches() {
		return this.#skipped_branches !== null && this.#skipped_branches.size > 0;
	}
	/**
	* Like `unskip_effect`, for a branch that was just created offscreen while this batch is processed.
	* Its effects ran in this batch's view of the world when they were created, so there's nothing to re-validate
	* TODO can we skip revalidation in `unskip_effect` in more cases, by detecting whether things changed
	* inside a branch while it was skipped?
	* @param {Effect} effect
	*/
	unskip_new_effect(effect) {
		(this.#unskipped_branches ??= /* @__PURE__ */ new Set()).add(effect);
	}
	/**
	* @param {Effect} effect
	*/
	revalidate_branch(effect) {
		for (var e = effect.first; e !== null; e = e.next) {
			var flags = e.f;
			if ((flags & 24576) === 0 && !this.#skips(e)) {
				if ((flags & 131168) === 0 && e.fn !== null) this.schedule(e, MAYBE_DIRTY);
				this.revalidate_branch(e);
			}
		}
	}
	/**
	* Convert the effects that were scheduled in this batch into the root effects
	* that need to be traversed, stamping the path to each effect with `version`
	* (in `wv` on ancestor branches/roots) so that the traversal can find them.
	* Because stamps are scoped to a single traversal pass, skipped, detached,
	* inert, or erroring branches can never leak markers to later passes.
	* @param {number} version
	* @returns {Effect[]}
	*/
	#resolve(version) {
		/** @type {Effect[]} */
		var roots = [];
		for (const effect of this.#scheduled) {
			if ((effect.f & 24576) !== 0 || (effect.f & 6144) === 0) continue;
			var e = effect;
			var covered = false;
			while (e.parent !== null) {
				e = e.parent;
				if ((e.f & 96) !== 0) {
					if (e.wv === version) {
						covered = true;
						break;
					}
					e.wv = version;
				}
			}
			if (!covered) roots.push(e);
		}
		this.#scheduled = [];
		return roots;
	}
	#process() {
		/** @type {Batch | null} */
		var batch = this;
		while (batch !== null) batch = batch.#process_step();
	}
	/**
	* Processes this batch and returns the batch that needs to be processed next, if any
	* @returns {Batch | null}
	*/
	#process_step() {
		current_batch = processing_batch = this;
		if (this.#pending !== null && this.#decremented.length > 0) {
			for (const effect of this.#decremented) {
				var count = this.#pending.get(effect) ?? 0;
				if (count <= 1) this.#pending.delete(effect);
				else this.#pending.set(effect, count - 1);
			}
			this.#decremented.length = 0;
		}
		teardown_context?.derived_cache?.clear();
		this.started = true;
		last_processed = this.id;
		if (this.#unprocessed !== null) {
			for (const [e, status] of this.#unprocessed) this.#add(e, status);
			this.#unprocessed.clear();
		}
		this.activate();
		/** @type {Effect[]} */
		var effects = collected_effects = [];
		/** @type {Effect[]} */
		var render_effects = [];
		/**
		* @type {Effect[]}
		* @deprecated when we get rid of legacy mode and stores, we can get rid of this
		*/
		var updates = legacy_updates = [];
		traversal_version + 1;
		while (this.#scheduled.length > 0) {
			if (flush_count++ > 1e3) {
				this.#unlink();
				infinite_loop_guard();
			}
			var version = ++traversal_version;
			var roots = this.#resolve(version);
			active_roots_stack.push(roots);
			active_version_stack.push(version);
			try {
				for (let i = 0; i < roots.length; i++) {
					var root = roots[i];
					if ((root.f & 16384) !== 0) continue;
					this.#traverse(root, effects, render_effects, version);
				}
			} catch (e) {
				const is_deferred = this.#is_deferred();
				if (is_deferred) {
					this.#defer_effects(render_effects);
					this.#defer_effects(effects);
					this.#defer_effects(this.#scheduled);
					this.#defer_effects(updates);
				} else {
					for (const effect of this.#scheduled) set_signal_status(effect, 0);
					for (const effect of updates) set_signal_status(effect, 0);
				}
				this.#scheduled = [];
				for (const root of roots) reset_branch(root, 0);
				if (!is_deferred) this.discard();
				throw e;
			} finally {
				active_roots_stack.pop();
				active_version_stack.pop();
			}
			if (this.#scheduled.length > 0) {
				for (const effect of render_effects) this.#scheduled.push(effect);
				for (const effect of effects) this.#scheduled.push(effect);
				render_effects.length = 0;
				effects.length = 0;
			}
		}
		current_batch = null;
		if (updates.length > 0) {
			var batch = Batch.ensure();
			for (const e of updates) if ((e.f & 6144) !== 0) batch.schedule(e, MAYBE_DIRTY);
		}
		collected_effects = null;
		legacy_updates = null;
		if (this.merge_requests !== null && this.merge_requests.size > 0) {
			const sorted = Array.from(this.merge_requests, merge_target).filter((batch) => batch !== this && batch.linked && !batch.is_fork).sort((a, b) => a.id - b.id);
			this.merge_requests.clear();
			if (sorted.length > 0) {
				this.#defer_effects(render_effects);
				this.#defer_effects(effects);
				/** @type {Batch} */
				var target = this;
				var i = sorted.length;
				while (i--) {
					var earlier = sorted[i];
					if (earlier === target) continue;
					earlier.#merge(target);
					target = earlier;
				}
				return target;
			}
		}
		const earlier_batch = this.#find_earlier_batch();
		if (earlier_batch) {
			this.#defer_effects(render_effects);
			this.#defer_effects(effects);
			earlier_batch.#merge(this);
			return earlier_batch;
		}
		this.#release_records(true);
		this.#run_callbacks(this.#commit_callbacks);
		var was_flushing_effects = is_flushing_effects;
		var previous_captured_writes = captured_writes;
		try {
			is_flushing_effects = true;
			flush_queued_effects(effects, flush_queued_effects(render_effects));
		} finally {
			is_flushing_effects = was_flushing_effects;
			captured_writes = previous_captured_writes;
		}
		this.#deferred?.resolve();
		var next_batch = /** @type {Batch | null} */ /** @type {unknown} */ (current_batch);
		if (!this.#pending?.size && (this.#scheduled.length === 0 || next_batch !== null)) this.#unlink();
		if (next_batch !== null) {
			if (teardown_context !== null) {
				for (const [source, snapshot] of teardown_context.reverted_values) if (next_batch.previous.get(source)?.wv !== snapshot.wv) teardown_context.reverted_values.delete(source);
			}
		}
		return next_batch;
	}
	/**
	* Schedule the reactions that (transitively) depend on `sources` for re-validation in this batch.
	* They are marked MAYBE_DIRTY, which means that they are only re-run if the exact versions
	* of their dependencies differ from the ones they last saw (in this batch's view of the world)
	* @param {Iterable<Source>} sources
	*/
	#revalidate(sources) {}
	/**
	* Traverse the effect tree, executing effects or stashing
	* them for later execution as appropriate
	* @param {Effect} root
	* @param {Effect[]} effects
	* @param {Effect[]} render_effects
	* @param {number} version
	*/
	#traverse(root, effects, render_effects, version) {
		root.wv = version - 1;
		var effect = root.first;
		while (effect !== null) {
			var flags = effect.f;
			var is_branch = (flags & 96) !== 0;
			if (!(is_branch && effect.wv < version || (flags & 139264) !== 0 || this.#skips(effect)) && effect.fn !== null) {
				if (is_branch) {
					if ((flags & 64) !== 0) effect.wv = version - 1;
				} else if ((flags & 4) !== 0) effects.push(effect);
				else if ((flags & 1048576) !== 0) render_effects.push(effect);
				else if (is_dirty(effect)) update_effect(effect);
				var child = effect.first;
				if (child !== null) {
					effect = child;
					continue;
				}
			}
			while (effect !== null) {
				var next = effect.next;
				if (next !== null) {
					effect = next;
					break;
				}
				effect = effect.parent;
			}
		}
	}
	#find_earlier_batch() {
		for (var batch = this.prev; batch !== null; batch = batch.prev) if (!batch.is_fork && this.#intersects(batch)) return batch;
		return null;
	}
	/** @param {Batch} batch */
	#intersects(batch) {
		for (const source of this.current.keys()) if (batch.current.has(source)) return true;
		return false;
	}
	/**
	* Take over the writes of a later batch that depends on this one, because it finished first
	* or aborted one of this batch's runs.
	* Values it produced (async results, deriveds) remain valid; block effects select their
	* branches again for this batch, if needed (their selections are keyed by batch)
	* @param {Batch} batch
	*/
	#merge(batch) {
		if (batch.merge_requests !== null) {
			for (const target of batch.merge_requests) (this.merge_requests ??= /* @__PURE__ */ new Set()).add(target);
			batch.merge_requests.clear();
		}
		for (const [source, entry] of batch.current) {
			if (!this.previous.has(source)) {
				const previous = batch.previous.get(source);
				if (previous) this.previous.set(source, previous);
			}
			this.current.set(source, entry);
		}
		for (const [reaction, record] of batch.records ?? []) if ((reaction.f & 16) === 0) {
			var replaced = this.records?.get(reaction);
			(this.records ??= /* @__PURE__ */ new Map()).set(reaction, record);
			batch.records?.delete(reaction);
			abort_record(reaction, replaced);
		}
		if (batch.#decremented.length > 0) {
			for (const effect of batch.#decremented) this.#decremented.push(effect);
			batch.#decremented.length = 0;
		}
		if (batch.#unprocessed !== null) {
			for (const [effect, status] of batch.#unprocessed) this.#add_dirty_effect(effect, status);
			batch.#unprocessed.clear();
		}
		const discard = () => batch.discard();
		this.oncommit(discard);
		this.ondiscard(discard);
		batch.merged = this;
		batch.#unlink();
	}
	/**
	* Note that `effect` needs to be (re-)validated, without downgrading a DIRTY effect to MAYBE_DIRTY
	* @param {Effect} effect
	* @param {number} status DIRTY or MAYBE_DIRTY
	*/
	#add_dirty_effect(effect, status) {
		if (status === 2048 || this.#unprocessed?.get(effect) !== 2048) (this.#unprocessed ??= /* @__PURE__ */ new Map()).set(effect, status);
	}
	/**
	* @param {Effect[]} effects
	*/
	#defer_effects(effects) {
		for (var i = 0; i < effects.length; i += 1) {
			var effect = effects[i];
			var status = effect.f & (DIRTY | MAYBE_DIRTY);
			if (status !== 0) {
				this.#add_dirty_effect(effect, effect.dv === null ? MAYBE_DIRTY : status);
				set_signal_status(effect, 0);
			}
		}
	}
	/**
	* Associate a change to a given source with the current
	* batch, noting its previous and current values (and versions).
	* The source itself is only updated if this is its latest value, i.e. unless this
	* is a fork (whose writes only exist in its own view of the world) or a later batch
	* already wrote to it (e.g. because an async expression resolved in an earlier batch).
	* @param {Value} source
	* @param {any} value
	* @param {boolean} same whether the value equals the real one (it can, if this batch sees another one, see
	* `internal_set`) — in which case the source isn't updated, and the value gets the same version
	* @param {boolean} [error] whether the value is an error (thrown when read, see `runtime.js#get`)
	* @param {Effect[] | null} [updated_during_traversal]
	*/
	capture(source, value, same, error = false, updated_during_traversal = null) {
		var previous = this.previous.get(source);
		var later = later_writer(this, source);
		if (previous === void 0) {
			previous = later?.previous.get(source);
			if (previous === void 0 && (source.v !== UNINITIALIZED || (source.f & 4194306) === 0)) previous = {
				v: source.v,
				wv: source.wv,
				e: (source.f & ERROR_VALUE) !== 0,
				assigned: (source.f & ASSIGNED) !== 0
			};
			if (previous !== void 0) this.previous.set(source, previous);
		}
		if (is_destroying_effect) teardown_write(source);
		else if (previous !== void 0) {
			teardown_context?.reverted_values.set(source, previous);
			teardown_context?.derived_cache?.clear();
		}
		/** @type {BatchValue} */
		var entry = {
			v: value,
			wv: same ? source.wv : increment_write_version(),
			e: error,
			assigned: (source.f & 2) !== 0,
			async: (source.f & ASYNC) !== 0
		};
		this.current.set(source, entry);
		if (is_flushing_effects) (captured_writes ??= /* @__PURE__ */ new Set()).add(source);
		batch_values?.set(source, entry);
		if (same) invalidate_derived_checks();
		view_cache?.delete(
			source
			/** @type {Derived} */
		);
		if (!this.is_fork && later !== null) later.previous.set(source, entry);
		if (!this.is_fork && !same && later === null) apply(source, entry);
		if (!same) {
			mark_version++;
			this.mark(source, DIRTY, updated_during_traversal);
		}
	}
	deactivate() {
		current_batch = processing_batch = view_batch = null;
	}
	flush() {
		var context = push_teardown_context(this.previous);
		try {
			this.#process();
		} finally {
			flush_count = 0;
			last_scheduled_effect = null;
			collected_effects = null;
			legacy_updates = null;
			teardown_context = context.parent;
			this.deactivate();
		}
	}
	discard() {
		this.#run_callbacks(this.#discard_callbacks);
		this.#unlink();
		this.#deferred?.resolve();
	}
	#commit() {}
	/**
	* Make this batch's writes the real world, part of every other batch's view (see `#commit`).
	* If it has pending work it stays linked, coming first from now on (see `#move_to_front`)
	*/
	commit_writes() {}
	/**
	* @param {Effect} effect
	*/
	increment(effect) {}
	/**
	* @param {Effect} effect
	*/
	decrement(effect) {}
	/** @param {(batch: Batch) => void} fn */
	oncommit(fn) {
		(this.#commit_callbacks ??= /* @__PURE__ */ new Map()).set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}
	/** @param {(batch: Batch) => void} fn */
	ondiscard(fn) {
		(this.#discard_callbacks ??= /* @__PURE__ */ new Map()).set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}
	/**
	* Runs the commit/discard callbacks.
	* A callback that was added while block effects re-ran eagerly detaches the branches that such a run
	* deselected (see `flush_queued_effects`). The teardowns it causes see the writes that applied in the
	* run's view, like they would have during the run: of the values that the current teardown context
	* reverts, the writes of the effects that ran before the one whose writes caused the run are restored.
	* Callbacks run untracked, because a batch can commit while an effect runs (e.g. one that calls `flushSync`)
	* @param {Map<(batch: Batch) => void, Map<Value, BatchValue> | null> | null} callbacks
	*/
	#run_callbacks(callbacks) {
		if (callbacks === null || callbacks.size === 0) return;
		untrack(() => {
			for (const [fn, writes] of callbacks) {
				if (writes === null) {
					fn(this);
					continue;
				}
				var context = push_teardown_context();
				for (const [source, write] of writes) if (context.reverted_values.has(source)) context.reverted_values.set(source, write);
				try {
					fn(this);
				} finally {
					teardown_context = context.parent;
				}
			}
		});
		callbacks.clear();
	}
	settled() {
		return (this.#deferred ??= deferred()).promise;
	}
	static ensure() {
		if (current_batch === null) {
			const batch = current_batch = new Batch();
			if (processing_batch === null && !is_flushing_sync) queue_micro_task(() => {
				if (!batch.started) batch.flush();
			});
		}
		return current_batch;
	}
	/**
	* Make this the current batch, and its view of the world the active one
	*/
	activate() {
		current_batch = this;
		view_batch = this;
		if (last_processed !== this.id) last_processed = null;
	}
	/**
	* Run in this batch's view without changing the caller's read context.
	* The current batch is left intact, just as with `ensure()` — writes and newly
	* created effects still need to be flushed after returning to the caller.
	* @template T
	* @param {() => T} fn
	* @returns {T}
	*/
	with_view(fn) {
		if (view_batch === this) return fn();
		return in_real_world(() => {
			this.activate();
			return fn();
		});
	}
	/**
	* The record of `reaction` in this batch's view of the world, i.e. that of this batch
	* or of the (earlier) batches whose changes it includes, if any
	* @param {Reaction} reaction
	* @returns {BatchRecord | undefined}
	*/
	get_record(reaction) {
		return this.records?.get(reaction);
	}
	/**
	* @param {Value} signal
	* @param {number} status should be DIRTY or MAYBE_DIRTY
	* @param {Effect[] | null} [updated_during_traversal]
	* @returns {void}
	*/
	mark(signal, status, updated_during_traversal = null) {
		var reactions = signal.reactions;
		if (reactions === null) return;
		var runes = is_runes();
		var length = reactions.length;
		for (var i = 0; i < length; i++) {
			var reaction = reactions[i];
			var flags = reaction.f;
			if (!runes && reaction === active_effect) continue;
			var not_dirty = (flags & DIRTY) === 0;
			if (eager_effects_used && (flags & 131072) !== 0) {
				if (!this.is_fork) {
					if (not_dirty) set_signal_status(reaction, status);
					var eager = /** @type {Effect} */ (reaction);
					if (eager_updates.size === 0) queue_micro_task(eager_flush);
					eager_updates.set(eager, this);
				}
			} else if ((flags & 2) !== 0) {
				if (not_dirty) set_signal_status(reaction, status);
				var derived = /** @type {Derived} */ (reaction);
				view_cache?.delete(derived);
				if (derived.mv !== mark_version) {
					derived.mv = mark_version;
					this.mark(derived, MAYBE_DIRTY, updated_during_traversal);
				}
			} else if (not_dirty) {
				var effect = /** @type {Effect} */ (reaction);
				if ((flags & 16) !== 0 && eager_block_effects !== null) {
					set_signal_status(effect, status);
					eager_block_effects.add(effect);
				}
				if (updated_during_traversal !== null) {
					set_signal_status(effect, status);
					updated_during_traversal.push(effect);
				} else this.schedule(effect, status);
			}
		}
	}
	/**
	* Schedule `effect` to be (re-)validated when this batch is processed.
	* @param {Effect} effect
	* @param {number} status DIRTY or MAYBE_DIRTY
	*/
	schedule(effect, status) {
		last_scheduled_effect = effect;
		if (processing_batch === this || !this.started && !this.is_fork && effect === active_reaction) {
			this.#add(effect, status);
			return;
		}
		if (!this.started && !this.is_fork && this.prev === null && this.next === null && view_batch === null) {
			this.#add(effect, status);
			return;
		}
		if ((effect.f & 2097152) === 0) status = MAYBE_DIRTY;
		this.#add_dirty_effect(effect, status);
	}
	/**
	* @param {Effect} effect
	* @param {number} status
	*/
	#add(effect, status) {
		if ((effect.f & 2048) === 0) set_signal_status(effect, status);
		this.#scheduled.push(effect);
	}
	/** @param {boolean} commit whether the effects' runs become global state */
	#release_records(commit = false) {
		var records = this.records;
		if (records === null) return;
		this.records = null;
		for (const [reaction, record] of records) {
			if ((reaction.f & 16386) === 0) {
				if (commit && true) promote_record(reaction, record);
				prune_edges(reaction);
			}
			abort_record(reaction, record);
		}
	}
	/**
	* A batch that committed while work inside a pending boundary was in flight stays linked, so that the results
	* arrive in it. Its writes are the real world now, part of every other batch's view, so it comes first from now
	* on: This ensures logic about who sees what values in intersects/merge/etc work correctly.
	*/
	#move_to_front() {}
	#unlink() {
		if (!this.linked) return;
		var prev = this.prev;
		var next = this.next;
		if (prev === null) first_batch = next;
		else prev.next = next;
		if (next === null) last_batch = prev;
		else next.prev = prev;
		this.linked = false;
		this.#release_records();
	}
};
/** Whether a synchronous drain would interrupt unfinished runtime work. */
function is_flush_blocked() {
	var reaction = active_reaction ?? active_effect;
	while (reaction !== null && (reaction.f & 64) !== 0) reaction = /** @type {Effect} */ reaction.parent;
	return reaction !== null || collected_effects !== null || current_runner !== null || current_batch?.is_fork || is_destroying_effect;
}
/**
* Synchronously flush any pending updates.
* Returns void if no callback is provided, otherwise returns the result of calling the callback.
* During guarded runtime phases, the callback runs without draining pending work.
* @template [T=void]
* @param {(() => T) | undefined} [fn]
* @returns {T}
*/
function flushSync(fn) {
	return flush_sync(fn);
}
/**
* @template [T=void]
* @param {(() => T) | undefined} [fn]
* @returns {T}
*/
function flush_sync(fn) {
	var was_flushing_sync = is_flushing_sync;
	var previous_view_batch = view_batch !== current_batch ? view_batch : null;
	is_flushing_sync = true;
	try {
		var result;
		if (fn) {
			flush_sync();
			result = fn();
		}
		while (true) {
			flush_tasks();
			if (current_batch === null) return result /** @type {T} */;
			current_batch.flush();
		}
	} finally {
		is_flushing_sync = was_flushing_sync;
		view_batch = previous_view_batch;
	}
}
function infinite_loop_guard() {
	try {
		effect_update_depth_exceeded();
	} catch (error) {
		invoke_error_boundary(error, last_scheduled_effect);
	}
}
var is_flushing_effects = false;
/**
* Sources captured since the last effect in `flush_queued_effects` finished, including
* writes by its eager block reruns. Nested flushes use their own collector.
* @type {Set<Value> | null}
*/
var captured_writes = null;
/** @type {Set<Effect> | null} */
var eager_block_effects = null;
/**
* While block effects re-run eagerly (see `flush_queued_effects`), the writes of the effects that ran before the one
* whose writes caused the re-runs, which apply in their view (possibly none). `null` otherwise. The branches that
* these runs select/unskip are only appended (and those they skip detached) when the batch with the writes commits
* (see `should_defer_append`), and the teardowns that this causes see these writes, too (see `#run_callbacks`)
* @type {Map<Value, BatchValue> | null}
*/
var eager_block_writes = null;
/**
* An effect (as opposed to a render effect, which keeps the offscreen content up to date) inside a boundary
* that is still pending doesn't run when the batch commits. The boundary keeps it until it is revealed,
* and hands it to the batch that reveals it (see `Boundary#reveal`)
* TODO I feel like there's probably a less roundabout way to achieve this
* @param {Effect} effect
* @returns {boolean} whether the effect was deferred
*/
function defer_if_pending(effect) {
	if ((effect.f & 32772) !== 4) return false;
	for (var boundary = effect.b; boundary !== null; boundary = boundary.parent) if (boundary.is_pending) {
		boundary.defer_effect(effect);
		return true;
	}
	return false;
}
/**
* `earlier_writes` includes writes from the pre-effect phase. Eager block teardowns
* revert the running effect's writes, but not these earlier writes.
* @param {Array<Effect>} effects
* @param {Map<Value, BatchValue> | null} [earlier_writes]
* @returns {Map<Value, BatchValue> | null}
*/
function flush_queued_effects(effects, earlier_writes = null) {
	var length = effects.length;
	if (length === 0) return earlier_writes;
	var i = 0;
	while (i < length) {
		var effect = effects[i++];
		if ((effect.f & 24576) === 0 && !current_batch?.is_skipped(effect) && !defer_if_pending(effect) && is_dirty(effect)) {
			eager_block_effects = /* @__PURE__ */ new Set();
			var version = write_version;
			update_effect(effect);
			if (effect.edges === null && effect.first === null && effect.nodes === null && effect.teardown === null && effect.ac === null) unlink_effect(effect);
			if (eager_block_effects?.size > 0) {
				var previous_teardown_context = teardown_context;
				if (earlier_writes !== null) push_teardown_context(earlier_writes);
				var previous_eager_block_writes = eager_block_writes;
				eager_block_writes = new Map(earlier_writes);
				try {
					for (const e of eager_block_effects) {
						if ((e.f & 24576) !== 0 || current_batch?.is_skipped(e)) continue;
						/** @type {Effect[]} */
						const ordered_effects = [e];
						let ancestor = e.parent;
						while (ancestor !== null) {
							if (eager_block_effects.has(ancestor)) {
								eager_block_effects.delete(ancestor);
								ordered_effects.push(ancestor);
							}
							ancestor = ancestor.parent;
						}
						for (let j = ordered_effects.length - 1; j >= 0; j--) {
							const e = ordered_effects[j];
							if ((e.f & 24576) !== 0 || current_batch?.is_skipped(e)) continue;
							update_effect(e);
						}
					}
				} finally {
					eager_block_writes = previous_eager_block_writes;
					eager_block_effects?.clear();
					teardown_context = previous_teardown_context;
				}
			}
			if (write_version !== version && current_batch !== null && captured_writes !== null) for (const value of captured_writes) {
				var write = current_batch.current.get(value);
				if (write !== void 0 && write.wv > version) (earlier_writes ??= /* @__PURE__ */ new Map()).set(value, write);
			}
		}
		captured_writes?.clear();
	}
	eager_block_effects = null;
	return earlier_writes;
}
/**
* The next batch after `batch` that wrote `source`, if any. Its write comes after one of `batch` in order, so
* that one isn't the real-world value. Forks are skipped: their writes only exist in their own view of the world
* @param {Batch} batch
* @param {Value} source
*/
function later_writer(batch, source) {
	var later = batch.next;
	while (later !== null && (later.is_fork || !later.current.has(source))) later = later.next;
	return later;
}
/**
* Make a write the real-world value of `source`. A write to a derived is an assignment, whose
* value holds until one of the derived's dependencies is written after it (see `changed_since`)
* @param {Value} source
* @param {BatchValue} entry
*/
function apply(source, entry) {
	invalidate_derived_checks();
	source.v = entry.v;
	source.wv = entry.wv;
	source.f = entry.e ? source.f | ERROR_VALUE : source.f & ~ERROR_VALUE;
	if ((source.f & 2) !== 0) {
		source.f |= ASSIGNED;
		update_derived_status(
			source
			/** @type {Derived} */
		);
	}
}
/** @type {Map<Effect, Batch>} */
var eager_updates = /* @__PURE__ */ new Map();
var speculating = false;
/** @type {Reaction | null} The reader retrying an eager expression in its own view. */
var eager_fallback = null;
function eager_flush() {
	flushSync(() => {
		const updates = eager_updates;
		eager_updates = /* @__PURE__ */ new Map();
		for (const [effect, origin] of updates) {
			const version = /** @type {Source<number>} */ (version_map.get(effect));
			if ((effect.f & 16384) !== 0) continue;
			if ((effect.f & 10240) === 0) {
				if ((effect.f & 4096) === 0) set_signal_status(effect, MAYBE_DIRTY);
				if (is_dirty(effect) === false) continue;
			}
			increment(version);
		}
	});
}
/** @type {WeakMap<Reaction, Source<number>>} */
var version_map = /* @__PURE__ */ new WeakMap();
/**
* Whether we are currently evaluating a `$state.eager(...)` expression
*/
var is_eager = false;
/**
* Run `fn` with the real world (i.e. the latest values) as the active view, regardless of which batch is active
* @template T
* @param {() => T} fn
*/
function in_real_world(fn) {
	var previous_view_batch = view_batch;
	view_batch = null;
	try {
		return fn();
	} finally {
		view_batch = previous_view_batch;
	}
}
/**
* Mark all the effects inside a skipped branch clean, so that they can be correctly
* rescheduled later (if the branch survives, its effects are re-validated, see `unskip_effect`)
* @param {Effect} effect
* @param {number} min_version skip branches whose traversal stamp is below this (`0` to reset unconditionally)
*/
function reset_branch(effect, min_version) {
	if (min_version !== 0 && (effect.f & 32) !== 0 && effect.wv < min_version) return;
	set_signal_status(effect, 0);
	var e = effect.first;
	while (e !== null) {
		reset_branch(e, min_version);
		e = e.next;
	}
}
/**
* Creates a 'fork', in which state changes are evaluated but not applied to the DOM.
* This is useful for speculatively loading data (for example) when you suspect that
* the user is about to take some action.
*
* Frameworks like SvelteKit can use this to preload data when the user touches or
* hovers over a link, making any subsequent navigation feel instantaneous.
*
* The `fn` parameter is a synchronous function that modifies some state. The
* state changes will be reverted after the fork is initialised, then reapplied
* if and when the fork is eventually committed.
*
* When it becomes clear that a fork will _not_ be committed (e.g. because the
* user navigated elsewhere), it must be discarded to avoid leaking memory.
*
* @param {() => void} fn
* @returns {Fork}
* @since 5.42
*/
function fork(fn) {
	experimental_async_required({ name: "fork" });
	if (active_effect !== null || is_flush_blocked()) fork_timing();
	var batch = flushSync(() => {
		var batch = Batch.ensure();
		batch.is_fork = true;
		try {
			in_real_world(() => {
				batch_values = /* @__PURE__ */ new Map();
				view_cache = /* @__PURE__ */ new Map();
				view_batch = batch;
				fn();
			});
		} catch (error) {
			batch.discard();
			batch.deactivate();
			throw error;
		}
		return batch;
	});
	var settled = batch.settled();
	var committed = false;
	var discarded = false;
	return {
		commit: async () => {
			if (active_effect !== null || is_flush_blocked()) fork_timing();
			if (committed) {
				await settled;
				return;
			}
			if (discarded) fork_discarded();
			if (!batch.linked) {
				committed = true;
				return;
			}
			committed = true;
			batch.is_fork = false;
			for (const [source, entry] of batch.current) {
				const later = later_writer(batch, source);
				if (later !== null) later.previous.set(source, entry);
				else {
					mark_version++;
					batch.mark(source, MAYBE_DIRTY);
					apply(source, entry);
				}
			}
			batch.flush();
			await settled;
		},
		discard: () => {
			if (!committed && batch.linked) batch.discard();
			discarded = true;
		}
	};
}
/**
* @template V
* @param {V} v
* @param {Error | null} [stack]
* @returns {Source<V>}
*/
function source(v, stack) {
	return {
		f: 0,
		v,
		reactions: null,
		equals,
		rv: 0,
		wv: 0
	};
}
/**
* @template V
* @param {V} v
* @param {Error | null} [stack]
*/
/*#__NO_SIDE_EFFECTS__*/
function state(v, stack) {
	const s = source(v, stack);
	push_reaction_value(s);
	return s;
}
/**
* @template V
* @param {V} initial_value
* @param {boolean} [immutable]
* @returns {Source<V>}
*/
/*#__NO_SIDE_EFFECTS__*/
function mutable_source(initial_value, immutable = false, trackable = true) {
	const s = source(initial_value);
	if (!immutable) s.equals = safe_equals;
	return s;
}
/**
* Throws if `source` cannot be written to in the current reaction. Called by `set`, and by
* objects like `SvelteMap` that must check before changing data of their own — those then
* write the rest of their sources with `unchecked_set`, so that they either change
* entirely or not at all
* @param {Value} source
*/
function check_mutation(source) {
	if (active_reaction === null) return;
	var flags = eager_fallback && active_reaction === eager_fallback ? EAGER_EFFECT : active_reaction.f;
	if (((flags & 131072) !== 0 || !untracking && (flags & 4194322) !== 0) && is_runes() && (current_sources === null || !current_sources.has(source))) state_unsafe_mutation();
}
/**
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {boolean} [should_proxy]
* @returns {V}
*/
function set(source, value, should_proxy = false) {
	check_mutation(source);
	return unchecked_set(source, value, should_proxy);
}
/**
* Like `set`, but without `check_mutation`. Only use this after checking a source that
* belongs to the same object (such as its version)
* TOOD 6.0 many calls to `unchecked_set` could be `internal_set`, once we
* get rid of `legacy_updates`
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {boolean} [should_proxy]
* @returns {V}
*/
function unchecked_set(source, value, should_proxy = false) {
	return internal_set(source, should_proxy ? proxy(value) : value, legacy_updates);
}
/**
* Equivalent to `set(source, value)` for a number/bigint (used by `update`, `update_pre` and `increment`).
* It exists so those functions don't reference `set` → `unchecked_set` → `proxy`, which would
* otherwise keep all of `proxy.js` in bundles that only increment/decrement state.
* Skipping `tag_proxy` is fine: it is a no-op for primitives
* @template {number | bigint} V
* @param {Value<V>} source
* @param {V} value
* @returns {V}
*/
function set_number(source, value) {
	check_mutation(source);
	return internal_set(source, value, legacy_updates);
}
/**
* @template V
* @param {Value<V>} source
* @param {V} value
* @param {Effect[] | null} [updated_during_traversal]
* @returns {V}
*/
function internal_set(source, value, updated_during_traversal = null) {
	var same = source.equals(value) && (source.f & 8388608) === 0;
	var entry = batch_values?.get(source);
	if (!same || entry !== void 0 && (entry.e || !source.equals.call(entry, value))) {
		var batch = Batch.ensure();
		if ((source.f & 67110914) === 2050) execute_derived(
			source
			/** @type {Derived} */
		);
		batch.capture(source, value, same, false, updated_during_traversal);
		if (is_runes() && active_effect !== null && (active_effect.f & 6240) === 0) record_write(source);
	} else if (is_destroying_effect) teardown_write(source);
	return value;
}
/**
* Silently (without using `get`) increment a source
* @param {Source<number>} source
*/
function increment(source) {
	set_number(source, source.v + 1);
}
/**
* Like `increment`, but without `check_mutation` — see `unchecked_set`
* @param {Source<number>} source
*/
function unchecked_increment(source) {
	unchecked_set(source, source.v + 1);
}
/**
* What `get(source)` returns, without tracking it: a teardown sees the value from before the flush
* @template T
* @param {Source<T>} source
* @returns {T}
*/
function observed_value(source) {
	return ((is_destroying_effect && !is_eager && source.wv <= teardown_version ? teardown_context?.reverted_values.get(source) : void 0) ?? batch_values?.get(source) ?? source).v;
}
/**
* @template T
* @param {T} value
* @returns {T}
*/
function proxy(value) {
	if (typeof value !== "object" || value === null || STATE_SYMBOL in value || COMPONENT_SYMBOL in value) return value;
	const prototype = get_prototype_of(value);
	if (prototype !== object_prototype && prototype !== array_prototype) return value;
	/** @type {Map<any, Source<any>>} */
	var sources = /* @__PURE__ */ new Map();
	var is_proxied_array = is_array(value);
	var version = /* @__PURE__ */ state(0);
	var stack = null;
	var parent_version = update_version;
	/**
	* Executes the proxy in the context of the reaction it was originally created in, if any
	* @template T
	* @param {() => T} fn
	*/
	var with_parent = (fn) => {
		if (update_version === parent_version) return fn();
		var reaction = active_reaction;
		var version = update_version;
		set_active_reaction(null);
		set_update_version(parent_version);
		var result = fn();
		set_active_reaction(reaction);
		set_update_version(version);
		return result;
	};
	var target = /** @type {any} */ (value);
	if (is_proxied_array) sources.set("length", /* @__PURE__ */ state(
		/** @type {any[]} */
		value.length,
		stack
	));
	/**
	* Preserve an untouched property's value before mutating it, even if it cannot be proxied.
	* @param {string | symbol} prop
	* @param {PropertyDescriptor | undefined} descriptor
	*/
	var initial_source = (prop, descriptor) => with_parent(() => {
		var value = descriptor?.writable ? descriptor.value : UNINITIALIZED;
		var s = /* @__PURE__ */ state(value, stack);
		try {
			s.v = proxy(value);
		} catch {}
		return s;
	});
	return new Proxy(target, {
		defineProperty(_, prop, descriptor) {
			if (!("value" in descriptor) || descriptor.configurable === false || descriptor.enumerable === false || descriptor.writable === false) state_descriptors_fixed();
			check_mutation(version);
			var s = sources.get(prop);
			if (s === void 0) with_parent(() => {
				var s = /* @__PURE__ */ state(descriptor.value, stack);
				sources.set(prop, s);
				return s;
			});
			else unchecked_set(s, descriptor.value, true);
			return true;
		},
		deleteProperty(target, prop) {
			check_mutation(version);
			var s = sources.get(prop);
			if (s === void 0) {
				var descriptor = get_descriptor(target, prop);
				if (descriptor === void 0) return true;
				s = initial_source(prop, descriptor);
				sources.set(prop, s);
			} else if (batch_value(s) === UNINITIALIZED) {
				if (is_destroying_effect) teardown_write(s, version);
				return true;
			}
			unchecked_set(s, UNINITIALIZED);
			unchecked_increment(version);
			return true;
		},
		get(target, prop, receiver) {
			if (prop === STATE_SYMBOL) return value;
			var s = sources.get(prop);
			if (s === void 0) {
				var exists = prop in target;
				var descriptor = exists ? get_descriptor(target, prop) : void 0;
				if (!exists || descriptor?.writable || !descriptor && active_reaction !== null) {
					s = with_parent(() => {
						return /* @__PURE__ */ state(descriptor ? proxy(target[prop]) : UNINITIALIZED, stack);
					});
					sources.set(prop, s);
				}
			}
			if (s !== void 0) {
				var v = get$1(s);
				if (v !== UNINITIALIZED) return v;
				return Reflect.get(prototype, prop, receiver);
			}
			return Reflect.get(target, prop, receiver);
		},
		getOwnPropertyDescriptor(target, prop) {
			this.has?.(target, prop);
			var descriptor = Reflect.getOwnPropertyDescriptor(target, prop);
			var s = sources.get(prop);
			if (s === void 0 && descriptor === void 0 && active_reaction !== null) {
				s = initial_source(prop, descriptor);
				sources.set(prop, s);
			}
			if (s !== void 0) {
				var value = get$1(s);
				if (value === UNINITIALIZED) return;
				if (descriptor && "value" in descriptor) descriptor.value = value;
				else return {
					enumerable: true,
					configurable: true,
					value,
					writable: true
				};
			}
			return descriptor;
		},
		has(target, prop) {
			if (prop === STATE_SYMBOL) return true;
			var s = sources.get(prop);
			var has = s === void 0 && Reflect.has(target, prop);
			if (s !== void 0 || (active_effect !== null || active_reaction !== null) && (!has || get_descriptor(target, prop)?.writable)) {
				if (s === void 0) {
					s = with_parent(() => {
						return /* @__PURE__ */ state(has ? proxy(target[prop]) : UNINITIALIZED, stack);
					});
					sources.set(prop, s);
				}
				return get$1(s) !== UNINITIALIZED || prop in prototype;
			}
			return has;
		},
		set(target, prop, value, receiver) {
			check_mutation(version);
			var s = sources.get(prop);
			var descriptor = get_descriptor(target, prop);
			var has = s === void 0 ? descriptor !== void 0 : batch_value(s) !== UNINITIALIZED;
			if (!has && descriptor === void 0 && prop in target) {
				if (!(get_descriptor(prototype, prop) ?? get_descriptor(object_prototype, prop))?.writable || !is_extensible(target)) return true;
			}
			if (is_proxied_array && prop === "length") for (var i = value; i < batch_value(
				s
				/** @type {Source<number>} */
			); i += 1) {
				var other_s = sources.get(i + "");
				if (other_s === void 0 && i in target) {
					other_s = initial_source(i + "", get_descriptor(target, i));
					sources.set(i + "", other_s);
				}
				if (other_s !== void 0) unchecked_set(other_s, UNINITIALIZED);
			}
			if (s === void 0) {
				if (!has || descriptor?.writable) {
					s = initial_source(prop, descriptor);
					unchecked_set(s, proxy(value));
					sources.set(prop, s);
				}
			} else {
				var p = with_parent(() => proxy(value));
				unchecked_set(s, p);
			}
			if (descriptor?.set) descriptor.set.call(receiver, value);
			if (!has) {
				if (is_proxied_array && typeof prop === "string") {
					var ls = /** @type {Source<number>} */ (sources.get("length"));
					var n = Number(prop);
					if (Number.isInteger(n) && n >= batch_value(ls)) unchecked_set(ls, n + 1);
				}
				unchecked_increment(version);
			}
			return true;
		},
		ownKeys(target) {
			get$1(version);
			var own_keys = Reflect.ownKeys(target).filter((key) => {
				var source = sources.get(key);
				return source === void 0 || observed_value(source) !== UNINITIALIZED;
			});
			for (var [key, source] of sources) if (observed_value(source) !== UNINITIALIZED && !has_own_property.call(target, key)) own_keys.push(key);
			return own_keys;
		},
		setPrototypeOf() {
			state_prototype_fixed();
		}
	});
}
/**
* @param {any} value
*/
function get_proxied_value(value) {
	try {
		if (value !== null && typeof value === "object" && STATE_SYMBOL in value) return value[STATE_SYMBOL];
	} catch {}
	return value;
}
/**
* @param {any} a
* @param {any} b
*/
function is(a, b) {
	return Object.is(get_proxied_value(a), get_proxied_value(b));
}
// node_modules/svelte/src/internal/client/dom/operations.js
/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../custom-renderer/types.js' */
/** @type {Window} */
var $window;
/** @type {Document} */
var $document;
/** @type {() => Node | null} */
var first_child_getter = invalid_bundler_config;
/** @type {() => Node | null} */
var next_sibling_getter = invalid_bundler_config;
/**
* Initialize these lazily to avoid issues when using the runtime in a server context
* where these globals are not available while avoiding a separate server entry point
*/
function init_operations() {
	if ($window !== void 0) return;
	$window = window;
	$document = document;
	var element_prototype = Element.prototype;
	var node_prototype = Node.prototype;
	var text_prototype = Text.prototype;
	first_child_getter = get_descriptor(node_prototype, "firstChild").get;
	next_sibling_getter = get_descriptor(node_prototype, "nextSibling").get;
	if (is_extensible(element_prototype)) {
		/** @type {any} */ element_prototype[CLASS_CACHE] = void 0;
		/** @type {any} */ element_prototype[ATTRIBUTES_CACHE] = null;
		/** @type {any} */ element_prototype[STYLE_CACHE] = void 0;
		element_prototype.__e = void 0;
	}
	if (is_extensible(text_prototype))
 /** @type {any} */ text_prototype[TEXT_CACHE] = void 0;
}
/**
* Creates a text node with the given content. To mark a position, use `create_anchor` instead,
* and to create an empty text node while hydrating, use `create_hydration_text`
* @param {string} value
* @returns {Text}
*/
function create_text(value) {
	if (current_renderer) return current_renderer.createText(value) /** @type {Text} */;
	return document.createTextNode(value);
}
/**
* Creates the text node of an `{expression}` that was empty during SSR, so there was no text
* node to hydrate. Only use this while hydrating: elsewhere, an empty text node is an anchor,
* which should be created with `create_anchor`
* @returns {Text}
*/
function create_hydration_text() {
	if (current_renderer) return current_renderer.createText("") /** @type {Text} */;
	return document.createTextNode("");
}
/**
* Creates a node that only marks a position. In the DOM this is an empty text node; with a
* custom renderer it's an empty comment, so that renderers can treat every comment as
* plumbing and every text node as content
* @returns {Text}
*/
function create_anchor() {
	if (current_renderer) return current_renderer.createComment("") /** @type {Text} */;
	return document.createTextNode("");
}
/**
* @template {Node} N
* @param {N} node
*/
/*@__NO_SIDE_EFFECTS__*/
function get_first_child(node) {
	if (current_renderer) return current_renderer.getFirstChild(node) /** @type {TemplateNode | null} */;
	return first_child_getter.call(node) /** @type {TemplateNode | null} */;
}
/**
* @template {Node} N
* @param {N} node
*/
/*@__NO_SIDE_EFFECTS__*/
function get_next_sibling(node) {
	if (current_renderer) return current_renderer.getNextSibling(node) /** @type {TemplateNode | null} */;
	return next_sibling_getter.call(node) /** @type {TemplateNode | null} */;
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @template {Node} N
* @param {N} node
* @param {boolean} is_text
* @returns {TemplateNode | null}
*/
function child(node, is_text) {
	if (!hydrating) return /* @__PURE__ */ get_first_child(node);
	var child = /* @__PURE__ */ get_first_child(hydrate_node);
	if (child === null) child = /** @type {TemplateNode} */ (append_child(hydrate_node, create_hydration_text()));
	else if (is_text && node_type(child) !== 3) {
		var text = create_hydration_text();
		insert_before(child, text);
		set_hydrate_node(text);
		return text;
	}
	if (is_text) merge_text_nodes(
		child
		/** @type {Text} */
	);
	set_hydrate_node(child);
	return child;
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {boolean} [is_text]
* @returns {TemplateNode | null}
*/
function first_child(node, is_text = false) {
	if (!hydrating) {
		var first = /* @__PURE__ */ get_first_child(node);
		if (is_comment(first) && get_node_value(first) === "") return /* @__PURE__ */ get_next_sibling(first);
		return first;
	}
	if (is_text) {
		if (node_type(hydrate_node) !== 3) {
			var text = create_hydration_text();
			if (hydrate_node) insert_before(hydrate_node, text);
			set_hydrate_node(text);
			return text;
		}
		merge_text_nodes(
			hydrate_node
			/** @type {Text} */
		);
	}
	return hydrate_node;
}
/**
* `child`, for the very common case of an element with exactly one child. Resetting the
* hydration cursor is part of the same step, so the compiler doesn't have to emit a
* separate `reset` call for every `<p>{text}</p>` in an app.
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {boolean} [is_text]
* @returns {TemplateNode | null}
*/
function only_child(node, is_text = false) {
	if (!hydrating) return /* @__PURE__ */ get_first_child(node);
	var first = child(node, is_text);
	reset(node);
	return first;
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {TemplateNode} node
* @param {number} count
* @param {boolean} is_text
* @returns {TemplateNode | null}
*/
function sibling(node, count = 1, is_text = false) {
	let next_sibling = hydrating ? hydrate_node : node;
	var last_sibling;
	while (count--) {
		last_sibling = next_sibling;
		next_sibling = /** @type {TemplateNode} */ (/* @__PURE__ */ get_next_sibling(next_sibling));
	}
	if (!hydrating) return next_sibling;
	if (is_text) {
		if (node_type(next_sibling) !== 3) {
			var text = create_hydration_text();
			if (next_sibling === null) {
				if (last_sibling) insert_after(last_sibling, text);
			} else insert_before(next_sibling, text);
			set_hydrate_node(text);
			return text;
		}
		merge_text_nodes(
			next_sibling
			/** @type {Text} */
		);
	}
	set_hydrate_node(next_sibling);
	return next_sibling;
}
/**
* @template {Node} N
* @param {N} node
* @returns {void}
*/
function clear_text_content(node) {
	if (current_renderer) {
		var child = current_renderer.getFirstChild(node);
		while (child !== null) {
			var next = current_renderer.getNextSibling(child);
			current_renderer.remove(child);
			child = next;
		}
		return;
	}
	node.textContent = "";
}
/**
* Returns `true` if we're updating the current block, for example `condition` in
* an `{#if condition}` block just changed. In this case, the branch should be
* appended (or removed) at the same time as other updates within the
* current `<svelte:boundary>`
*/
function should_defer_append() {
	if (eager_block_writes === null) return false;
	return ((/** @type {Effect} */ active_effect.f) & REACTION_RAN) !== 0;
}
/**
* Branching here is intentional and load-bearing for perf. `createElement(tag)`
* hits a fast path in Blink that `createElementNS(NAMESPACE_HTML, tag)` doesn't,
* and passing an explicit `undefined` as the trailing options arg measurably
* slows both APIs. Funnelling every case through a single `createElementNS(ns,
* tag, options)` call would be smaller but slower on the HTML path.
*
* @template {keyof HTMLElementTagNameMap | string} T
* @param {T} tag
* @param {string} [namespace]
* @param {string} [is]
* @returns {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element}
*/
function create_element(tag, namespace, is) {
	if (current_renderer) return current_renderer.createElement(tag);
	if (namespace == null || namespace === "http://www.w3.org/1999/xhtml") return is ? document.createElement(tag, { is }) : document.createElement(tag) /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */;
	return is ? document.createElementNS(namespace, tag, { is }) : document.createElementNS(namespace, tag) /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */;
}
function create_fragment() {
	if (current_renderer) return current_renderer.createFragment() /** @type {DocumentFragment} */;
	return document.createDocumentFragment();
}
/**
* @param {string} data
* @returns
*/
function create_comment(data = "") {
	if (current_renderer) return current_renderer.createComment(data) /** @type {Comment} */;
	return document.createComment(data);
}
/**
* @param {Element} element
* @param {string} key
* @param {string} value
* @returns
*/
function set_attribute$1(element, key, value = "") {
	if (current_renderer) {
		current_renderer.setAttribute(element, key, value);
		return;
	}
	if (key.startsWith("xlink:")) {
		element.setAttributeNS("http://www.w3.org/1999/xlink", key, value);
		return;
	}
	return element.setAttribute(key, value);
}
/**
* Browsers split text nodes larger than 65536 bytes when parsing.
* For hydration to succeed, we need to stitch them back together
* @param {Text} text
*/
function merge_text_nodes(text) {
	if (current_renderer) return;
	if (/** @type {string} */ text.nodeValue.length < 65536) return;
	let next = text.nextSibling;
	while (next !== null && node_type(next) === 3) {
		next.remove();
		/** @type {string} */ text.nodeValue += /** @type {string} */ (next.nodeValue);
		next = text.nextSibling;
	}
}
/**
* @param {TemplateNode | null} node
* @returns {node is Comment}
*/
function is_comment(node) {
	if (current_renderer) return !!node && node_type(node) === 8;
	return node instanceof Comment;
}
/**
* @param {Node | null | undefined} node
*/
function node_type(node) {
	if (node == null) return void 0;
	if (current_renderer) return CUSTOM_RENDERER_NODE_TYPE_MAP[current_renderer.getNodeType(node)];
	return node.nodeType;
}
/**
* @param {Node} node
* @returns {string}
*/
function node_name(node) {
	if (current_renderer) return "";
	return node.nodeName;
}
/**
* @param {Node} node
* @returns {TemplateNode | null}
*/
function get_last_child(node) {
	if (current_renderer) return current_renderer.getLastChild(node) /** @type {TemplateNode | null} */;
	return node.lastChild /** @type {TemplateNode | null} */;
}
/**
* @param {Node} node
* @returns {TemplateNode | null}
*/
function get_parent_node(node) {
	if (current_renderer) return current_renderer.getParent(node) /** @type {TemplateNode | null} */;
	return node.parentNode /** @type {TemplateNode | null} */;
}
/**
* @param {Node} parent
* @param {Node} child
* @returns {Node}
*/
function append_child(parent, child) {
	if (current_renderer) {
		current_renderer.insert(parent, child, null);
		return child;
	}
	return parent.appendChild(child);
}
/**
* Insert `new_node` before `ref_node` (equivalent to `ref_node.before(new_node)`)
* @param {ChildNode} ref_node
* @param {Node} new_node
*/
function insert_before(ref_node, new_node) {
	if (current_renderer) {
		var parent = current_renderer.getParent(ref_node);
		current_renderer.insert(parent, new_node, ref_node);
		return;
	}
	ref_node.before(new_node);
}
/**
* Insert `new_node` after `ref_node` (equivalent to `ref_node.after(new_node)`)
* @param {ChildNode} ref_node
* @param {Node} new_node
*/
function insert_after(ref_node, new_node) {
	if (current_renderer) {
		var parent = current_renderer.getParent(ref_node);
		var next = current_renderer.getNextSibling(ref_node);
		current_renderer.insert(parent, new_node, next);
		return;
	}
	ref_node.after(new_node);
}
/**
* @param {ChildNode} node
*/
function remove_node(node) {
	if (current_renderer) {
		current_renderer.remove(node);
		return;
	}
	node.remove();
}
/**
* @param {Node} parent
* @param {ChildNode} child
* @returns {ChildNode}
*/
function remove_child(parent, child) {
	if (current_renderer) {
		current_renderer.remove(child);
		return child;
	}
	return parent.removeChild(child) /** @type {ChildNode} */;
}
/**
* @param {Node} node
* @param {string} value
*/
function set_node_value(node, value) {
	if (current_renderer) {
		current_renderer.setText(node, value);
		return;
	}
	node.nodeValue = value;
}
/**
* @param {Node} node
* @returns {string | null}
*/
function get_node_value(node) {
	if (current_renderer) return current_renderer.getText(node);
	return node.nodeValue;
}
/**
* Passes a value the DOM keeps as a property (`value`, `checked`, etc.) to a custom renderer as-is,
* or removes the attribute when it is `null` or `undefined`, like any other attribute
* @param {Renderer<any>} renderer
* @param {Element} element
* @param {string} name
* @param {any} value
*/
function set_renderer_property(renderer, element, name, value) {
	if (value == null) renderer.removeAttribute(element, name);
	else renderer.setAttribute(element, name, value);
}
/**
* Sets the `value` property on an element. For custom renderers, uses `setAttribute`.
* @param {Element} element
* @param {any} value
*/
function set_element_value(element, value) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "value", value);
		return;
	}
	element.value = value ?? "";
}
/**
* Sets the `checked` property on an element. For custom renderers, uses `setAttribute`.
* @param {Element} element
* @param {boolean} checked
*/
function set_element_checked(element, checked) {
	if (current_renderer) {
		set_renderer_property(current_renderer, element, "checked", checked);
		return;
	}
	element.checked = checked;
}
/**
* @param {Element} element
* @param {string} name
* @returns {string | null}
*/
function get_attribute(element, name) {
	if (current_renderer) return current_renderer.getAttribute(element, name);
	return element.getAttribute(name);
}
/**
* @param {Element} element
* @param {string} name
*/
function remove_attribute(element, name) {
	if (current_renderer) {
		current_renderer.removeAttribute(element, name);
		return;
	}
	element.removeAttribute(name);
}
/**
* @param {Element} element
* @param {string} name
* @returns {boolean}
*/
function has_attribute(element, name) {
	if (current_renderer) return current_renderer.hasAttribute(element, name);
	return element.hasAttribute(name);
}
/**
* @param {Element} element
* @param {string} value
*/
function set_inner_html(element, value) {
	if (current_renderer) custom_renderer_unsupported_operation({ operation: "innerHTML" });
	element.innerHTML = value;
}
/**
* @param {Node} node
* @param {boolean} deep
* @returns {Node}
*/
function import_node(node, deep) {
	if (current_renderer) custom_renderer_unsupported_operation({ operation: "importNode" });
	return document.importNode(node, deep);
}
/**
* @param {EventTarget} target
* @param {string} type
* @param {EventListenerOrEventListenerObject} handler
* @param {boolean | AddEventListenerOptions} [options]
*/
function add_event_listener(target, type, handler, options) {
	if (current_renderer) {
		current_renderer.addEventListener(target, type, handler, options);
		return;
	}
	target.addEventListener(type, handler, options);
}
/**
* @param {EventTarget} target
* @param {string} type
* @param {EventListenerOrEventListenerObject} handler
* @param {boolean | EventListenerOptions} [options]
*/
function remove_event_listener(target, type, handler, options) {
	if (current_renderer) {
		current_renderer.removeEventListener(target, type, handler, options);
		return;
	}
	target.removeEventListener(type, handler, options);
}
/**
* @param {HTMLElement} element
* @param {string} property
* @param {string} value
* @param {string} [priority]
*/
function style_set_property(element, property, value, priority) {
	element.style.setProperty(property, value, priority);
}
/**
* @param {HTMLElement} element
* @param {string} property
*/
function style_remove_property(element, property) {
	element.style.removeProperty(property);
}
/**
* @param {HTMLElement} element
* @param {string} value
*/
function set_css_text(element, value) {
	if (current_renderer) {
		current_renderer.setAttribute(element, "style", value);
		return;
	}
	element.style.cssText = value;
}
/**
* @param {Element} element
* @param {string} name
* @param {boolean} force
*/
function class_list_toggle(element, name, force) {
	element.classList.toggle(name, force);
}
// node_modules/svelte/src/internal/client/error-handling.js
/** @import { Effect } from '#client' */
/** @import { Boundary } from './dom/blocks/boundary.js' */
/**
* @param {unknown} error
*/
function handle_error(error) {
	var effect = active_effect;
	if (effect === null) return error;
	if ((effect.f & 32768) === 0 && (effect.f & 4) === 0) throw error;
	invoke_error_boundary(error, effect);
}
/**
* @param {unknown} error
* @param {Effect | null} effect
*/
function invoke_error_boundary(error, effect) {
	if (error === HYDRATION_ERROR) throw error;
	if (effect !== null && (effect.f & 16384) !== 0) return;
	while (effect !== null) {
		if ((effect.f & 128) !== 0 && (effect.f & 33570816) === 0) {
			if ((effect.f & 32768) === 0) throw error;
			try {
				/** @type {Boundary} */ effect.b.error(error);
				return;
			} catch (e) {
				error = e;
			}
		}
		effect = effect.parent;
	}
	throw error;
}
// node_modules/svelte/src/internal/client/reactivity/effects.js
/** @import { ComponentContext, ComponentContextLegacy, Derived, Effect, TemplateNode, TransitionManager } from '#client' */
/** @import { Blocker } from './async.js' */
/**
* @param {'$effect' | '$effect.pre' | '$inspect'} rune
*/
function validate_effect(rune) {
	if (active_effect === null) {
		if (active_reaction === null) effect_orphan({ rune });
		effect_in_unowned_derived();
	}
	if (is_destroying_effect) effect_in_teardown({ rune });
}
/**
* @param {Effect} effect
* @param {Effect} parent_effect
*/
function push_effect(effect, parent_effect) {
	var parent_last = parent_effect.last;
	if (parent_last === null) parent_effect.last = parent_effect.first = effect;
	else {
		parent_last.next = effect;
		effect.prev = parent_last;
		parent_effect.last = effect;
	}
}
/**
* @param {number} type
* @param {null | (() => void | (() => void))} fn
* @returns {Effect}
*/
function create_effect(type, fn) {
	var parent = active_effect;
	if (parent !== null && (parent.f & 8192) !== 0) type |= INERT;
	/** @type {Effect} */
	var effect = {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: type | DIRTY | 512,
		first: null,
		fn,
		last: null,
		next: null,
		parent,
		b: parent && parent.b,
		prev: null,
		teardown: null,
		wv: 0,
		ac: null,
		r: current_renderer
	};
	/** @type {Effect | null} */
	var e = effect;
	if ((type & 4) !== 0) {
		if (collected_effects !== null) collected_effects.push(effect);
		else Batch.ensure().schedule(effect, DIRTY);
	} else if (fn !== null) {
		try {
			update_effect(effect);
		} catch (e) {
			destroy_effect(effect);
			throw e;
		}
		if (e.edges === null && e.teardown === null && e.nodes === null && e.first === e.last && (e.f & 524288) === 0) {
			e = e.first;
			if ((type & 16) !== 0 && (type & 65536) !== 0 && e !== null) e.f |= EFFECT_TRANSPARENT;
		}
	}
	if (e !== null) {
		e.parent = parent;
		if (parent !== null) push_effect(e, parent);
		if (active_reaction !== null && (active_reaction.f & 2) !== 0 && (type & 64) === 0) {
			var derived = /** @type {Derived} */ (active_reaction);
			(derived.effects ??= []).push(e);
		}
	}
	return effect;
}
/**
* Internal representation of `$effect.tracking()`
* @returns {boolean}
*/
function effect_tracking() {
	return active_reaction !== null && !untracking;
}
/**
* @param {() => void} fn
*/
function teardown(fn) {
	const effect = create_effect(0, null);
	set_signal_status(effect, 0);
	effect.teardown = fn;
	return effect;
}
/**
* Internal representation of `$effect(...)`
* @param {() => void | (() => void)} fn
*/
function user_effect(fn) {
	validate_effect("$effect");
	var flags = /** @type {Effect} */ active_effect.f;
	if (!active_reaction && (flags & 32) !== 0 && component_context !== null && !component_context.i) {
		var context = /** @type {ComponentContext} */ (component_context);
		(context.e ??= []).push(fn);
	} else return create_user_effect(fn);
}
/**
* @param {() => void | (() => void)} fn
*/
function create_user_effect(fn) {
	return create_effect(4, fn);
}
/**
* Internal representation of `$effect.pre(...)`
* @param {() => void | (() => void)} fn
* @returns {Effect}
*/
function user_pre_effect(fn) {
	validate_effect("$effect.pre");
	return create_effect(0, fn);
}
/**
* Whether an eager effect (`$inspect`, `$state.eager`) was ever created. Until then no reaction
* has the `EAGER_EFFECT` flag, so code that handles eager effects can be skipped. Since this is only
* assigned in `eager_effect`, bundlers treat it as `false` when that isn't bundled, and remove
* the eager-effect handling it guards from apps that use neither `$state.eager` nor `$inspect`.
* It must be the first operand of those guards so that they can be folded away
*/
var eager_effects_used = false;
/**
* An effect root whose children can transition out
* @param {() => void} fn
* @returns {(options?: { outro?: boolean }) => Promise<void>}
*/
function component_root(fn) {
	Batch.ensure();
	const effect = create_effect(64 | EFFECT_PRESERVED, fn);
	return (options = {}) => {
		return new Promise((fulfil) => {
			if (options.outro) pause_effect(effect, () => {
				destroy_effect(effect);
				fulfil(void 0);
			});
			else {
				destroy_effect(effect);
				fulfil(void 0);
			}
		});
	};
}
/**
* @param {() => void | (() => void)} fn
* @returns {Effect}
*/
function effect(fn) {
	return create_effect(4, fn);
}
/**
* @param {() => void | (() => void)} fn
* @returns {Effect}
*/
function render_effect(fn, flags = 0) {
	return create_effect(flags, fn);
}
/**
* @param {(...expressions: any) => void | (() => void)} fn
* @param {Array<() => any>} sync
* @param {Array<() => Promise<any>>} async
* @param {Blocker[]} blockers
*/
function template_effect(fn, sync = [], async = [], blockers = []) {
	flatten(blockers, sync, async, (values) => {
		create_effect(0, () => {
			fn(...values.map(get$1));
		});
	});
}
/**
* @param {() => void | (() => void)} fn
* @param {number} flags
*/
function block(fn, flags = 0) {
	return create_effect(16 | flags, fn);
}
/**
* @param {(() => void)} fn
*/
function branch(fn) {
	return create_effect(32 | EFFECT_PRESERVED, fn);
}
/**
* @param {Effect} effect
*/
function execute_effect_teardown(effect) {
	var teardown = effect.teardown;
	if (teardown !== null) {
		effect.teardown = null;
		const previously_destroying_effect = is_destroying_effect;
		const previous_teardown_version = teardown_version;
		const previous_teardown_context = teardown_context;
		const previous_reaction = active_reaction;
		set_is_destroying_effect(true);
		set_active_reaction(null);
		try {
			teardown.call(null);
		} catch (error) {
			invoke_error_boundary(error, effect.parent);
		} finally {
			set_is_destroying_effect(previously_destroying_effect, previous_teardown_version);
			set_teardown_context(previous_teardown_context);
			set_active_reaction(previous_reaction);
		}
	}
}
/**
* @param {Effect} signal
* @param {boolean} remove_dom
* @param {Effect | null} after Only destroy children added after this effect
* @returns {void}
*/
function destroy_effect_children(signal, remove_dom = false, after = null) {
	var effect = after === null ? signal.first : after.next;
	if (after === null) signal.first = signal.last = null;
	while (effect !== null) {
		abort_all(effect);
		var next = effect.next;
		if ((effect.f & 64) !== 0) {
			if (after !== null) unlink_effect(effect);
			detach_root_effect(effect);
		} else destroy_effect(effect, remove_dom);
		effect = next;
	}
}
/**
* @param {Effect} signal
* @returns {void}
*/
function destroy_block_effect_children(signal) {
	var effect = signal.first;
	while (effect !== null) {
		var next = effect.next;
		if ((effect.f & 64) !== 0) {
			unlink_effect(effect);
			detach_root_effect(effect);
		} else if ((effect.f & 32) === 0) destroy_effect(effect);
		effect = next;
	}
}
/**
* Turns a child root effect into an independent root when the effect it was
* created in is destroyed or re-run. If the root was already marked for the
* active traversal pass, enqueue it so this pass still traverses it.
* @param {Effect} effect
*/
function detach_root_effect(effect) {
	effect.parent = effect.prev = effect.next = null;
	enqueue_detached_root(effect);
}
/**
* @param {Effect} effect
* @param {boolean} [remove_dom]
* @returns {void}
*/
function destroy_effect(effect, remove_dom = true) {
	var removed = false;
	if (remove_dom && effect.nodes !== null && effect.nodes.end !== null) {
		remove_effect_dom(
			effect.nodes.start /** @type {TemplateNode} */,
			effect.nodes.end
		);
		removed = true;
	}
	effect.f |= DESTROYING;
	destroy_effect_children(effect, remove_dom && !removed);
	remove_reactions(effect);
	var transitions = effect.nodes && effect.nodes.t;
	if (transitions !== null) for (const transition of transitions) transition.stop();
	execute_effect_teardown(effect);
	effect.f ^= DESTROYING;
	effect.f |= DESTROYED;
	var parent = effect.parent;
	if (parent !== null && parent.first !== null) unlink_effect(effect);
	effect.next = effect.prev = effect.teardown = effect.ctx = effect.deps = effect.dv = effect.edges = effect.fn = effect.nodes = effect.ac = effect.b = effect.r = null;
}
/**
*
* @param {TemplateNode | null} node
* @param {TemplateNode} end
*/
function remove_effect_dom(node, end) {
	while (node !== null) {
		/** @type {TemplateNode | null} */
		var next = node === end ? null : /* @__PURE__ */ get_next_sibling(node);
		remove_node(
			node
			/** @type {ChildNode} */
		);
		node = next;
	}
}
/**
* Detach an effect from the effect tree, freeing up memory and
* reducing the amount of work that happens on subsequent traversals
* @param {Effect} effect
*/
function unlink_effect(effect) {
	var parent = effect.parent;
	var prev = effect.prev;
	var next = effect.next;
	if (prev !== null) prev.next = next;
	if (next !== null) next.prev = prev;
	if (parent !== null) {
		if (parent.first === effect) parent.first = next;
		if (parent.last === effect) parent.last = prev;
	}
}
/**
* When a block effect is removed, we don't immediately destroy it or yank it
* out of the DOM, because it might have transitions. Instead, we 'pause' it.
* It stays around (in memory, and in the DOM) until outro transitions have
* completed, and if the state change is reversed then we _resume_ it.
* The subtree is inert during the outro. If another batch needs it afterwards,
* it resumes updating offscreen without playing its intros.
* @param {Effect} effect
* @param {() => void} [callback]
* @param {boolean} [destroy]
*/
function pause_effect(effect, callback, destroy = true) {
	/** @type {TransitionManager[]} */
	var transitions = [];
	effect.f |= 256;
	pause_children(effect, transitions, true);
	var fn = () => {
		if (destroy) destroy_effect(effect);
		if (callback) callback();
	};
	var remaining = transitions.length;
	if (remaining > 0) {
		var context = teardown_context;
		var check = () => {
			if (!--remaining) {
				var previous_context = teardown_context;
				try {
					if (context) {
						context.derived_cache?.clear();
						set_teardown_context(context);
					}
					fn();
				} finally {
					if (context) set_teardown_context(previous_context);
				}
			}
		};
		for (var transition of transitions) transition.out(check);
	} else fn();
}
/**
* @param {Effect} effect
* @param {TransitionManager[]} transitions
* @param {boolean} local
*/
function pause_children(effect, transitions, local) {
	if ((effect.f & 8192) !== 0) return;
	effect.f ^= INERT;
	var t = effect.nodes && effect.nodes.t;
	if (t !== null) {
		for (const transition of t) if (transition.is_global || local) transitions.push(transition);
	}
	var child = effect.first;
	while (child !== null) {
		var sibling = child.next;
		if ((child.f & 268435520) === 0) {
			var transparent = (child.f & 65536) !== 0 || (child.f & 32) !== 0 && (effect.f & 16) !== 0;
			pause_children(child, transitions, transparent ? local : false);
		}
		child = sibling;
	}
}
/**
* The opposite of `pause_effect`. We call this if (for example)
* `x` becomes falsy then truthy: `{#if x}...{/if}`
* @param {Effect} effect
*/
function resume_effect(effect) {
	if ((effect.f & 8448) === 0) return;
	var intro = (effect.f & EFFECT_OFFSCREEN) === 0;
	if (intro) effect.f &= -257;
	resume_children(effect, true, intro);
}
/**
* @param {Effect} effect
* @param {boolean} local
* @param {boolean} intro
*/
function resume_children(effect, local, intro) {
	effect.f &= ~INERT;
	if ((effect.f & 6144) !== 0) Batch.ensure().schedule(effect, MAYBE_DIRTY);
	var child = effect.first;
	while (child !== null) {
		var sibling = child.next;
		var transparent = (child.f & 65536) !== 0 || (child.f & 32) !== 0;
		if ((child.f & 268435776) === 0) resume_children(child, transparent ? local : false, intro);
		child = sibling;
	}
	var t = effect.nodes && effect.nodes.t;
	if (intro && t !== null) {
		for (const transition of t) if (transition.is_global || local) transition.in();
	}
}
/**
* @param {Effect} effect
* @param {DocumentFragment} fragment
*/
function move_effect(effect, fragment) {
	if (!effect.nodes) return;
	/** @type {TemplateNode | null} */
	var node = effect.nodes.start;
	var end = effect.nodes.end;
	while (node !== null) {
		/** @type {TemplateNode | null} */
		var next = node === end ? null : /* @__PURE__ */ get_next_sibling(node);
		append_child(fragment, node);
		node = next;
	}
}
// node_modules/svelte/src/internal/client/legacy.js
/**
* @type {Set<Value> | null}
* @deprecated
*/
var captured_signals = null;
// node_modules/svelte/src/internal/client/dom/elements/misc.js
var listening_to_form_reset = false;
function add_form_reset_listener() {
	if (!listening_to_form_reset) {
		listening_to_form_reset = true;
		add_event_listener(document, "reset", (evt) => {
			if (!(evt.target instanceof HTMLFormElement)) return;
			const form = evt.target;
			Promise.resolve().then(function callback() {
				if (evt.eventPhase !== Event.NONE) {
					setTimeout(callback);
					return;
				}
				if (!evt.defaultPrevented) {
					var elements = /** @type {HTMLFormControlsCollection} */ (Reflect.get(HTMLFormElement.prototype, "elements", form));
					for (const e of elements)
 /** @type {any} */ e[FORM_RESET_HANDLER]?.();
				}
			});
		}, { capture: true });
	}
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
/**
* @template T
* @param {() => T} fn
*/
function without_reactive_context(fn) {
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		return fn();
	} finally {
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}
/**
* Listen to the given event, and then instantiate a global form reset listener if not already done,
* to notify all bindings when the form is reset
* @param {HTMLElement} element
* @param {string} event
* @param {(is_reset?: true) => void} handler
* @param {(is_reset?: true) => void} [on_reset]
*/
function listen_to_event_and_reset_event(element, event, handler, on_reset = handler) {
	element.addEventListener(event, () => without_reactive_context(handler));
	const prev = /** @type {any} */ element[FORM_RESET_HANDLER];
	if (prev)
 /** @type {any} */ element[FORM_RESET_HANDLER] = () => {
		prev();
		on_reset(true);
	};
	else
 /** @type {any} */ element[FORM_RESET_HANDLER] = () => on_reset(true);
	add_form_reset_listener();
}
/**
* A deeply reactive selection may contain proxies of the original option values.
* @param {any[]} values
* @param {any} value
*/
function is_selected(values, value) {
	return value !== null && typeof value === "object" ? values.some((item) => item === value || get_proxied_value(item) === value) : values.includes(value);
}
/**
* The DOM gives us the original option values on every change. Keep the proxies
* of options that are still selected, since they may contain edits.
* @param {unknown} previous
* @param {any[]} values
*/
function proxy_selection(previous, values) {
	if (is_array(previous) && values.some((value) => value !== null && typeof value === "object")) {
		var proxies = /* @__PURE__ */ new Map();
		for (var item of previous) {
			var original = get_proxied_value(item);
			if (original !== item) proxies.set(original, item);
		}
		for (var i = 0; i < values.length; i++) values[i] = proxies.get(values[i]) ?? values[i];
	}
	return proxy(values);
}
// node_modules/svelte/src/internal/client/runtime.js
/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
var is_destroying_effect = false;
/** The write version when the running teardown started — later writes happened in it, and aren't reverted */
var teardown_version = 0;
/**
* @param {boolean} value
* @param {number} [version]
*/
function set_is_destroying_effect(value, version = write_version) {
	is_destroying_effect = value;
	teardown_version = version;
}
/**
* The result of the latest run of a derived in a teardown, which only the teardown sees: `update_dependencies` sets
* it — that's where the run's dependencies, which determine its version, are known — instead of storing the run, and
* `teardown_view` takes it right after `execute_derived`
* @type {BatchValue}
*/
var teardown_run = {
	v: void 0,
	wv: 0,
	e: false,
	assigned: false
};
/** @type {null | Reaction} */
var active_reaction = null;
/**
* The reaction whose dependencies are being collected. Unlike `active_reaction`, this
* stays set when tracking is temporarily disabled (for example, during a teardown).
* @type {null | Reaction}
*/
var updating_reaction = null;
var untracking = false;
/** @param {null | Reaction} reaction */
function set_active_reaction(reaction) {
	active_reaction = reaction;
}
/** @type {null | Effect} */
var active_effect = null;
/** @param {null | Effect} effect */
function set_active_effect(effect) {
	active_effect = effect;
}
/**
* When sources are created within a reaction, reading and writing
* them within that reaction should not cause a re-run
* @type {null | Set<Value>}
*/
var current_sources = null;
/** @param {Value} value */
function push_reaction_value(value) {
	if (active_reaction !== null && ((active_reaction.f & 2097152) !== 0 || (active_reaction.f & 2) !== 0)) (current_sources ??= /* @__PURE__ */ new Set()).add(value);
}
/**
* The dependencies of the reaction that is currently being executed. In many cases,
* the dependencies are unchanged between runs, and so this will be `null` unless
* and until a new dependency is accessed (see `get_skipped_deps`)
* @type {null | Value[]}
*/
var new_deps = null;
/**
* In a batch view, record derived versions at read time — a write may evict or replace the
* cached value before the run ends. `update_record` fills in the sources and keeps this as `dv`.
* @type {number[] | null}
*/
var view_read_versions = null;
/**
* Tracks writes that the effect it's executed in doesn't listen to yet,
* so that the dependency can be added to the effect later on if it then reads it
* @type {null | Value[]}
*/
var untracked_writes = null;
/** @param {Value} source */
function record_write(source) {
	if (updating_reaction !== null) (untracked_writes ??= []).push(source);
}
/**
* @type {number} Used by sources and deriveds for handling updates: every new value — whether it is
* the real-world (i.e. latest) one, or only exists within a batch — gets a new version. Versions
* identify values, they are only ever compared for equality (except for `$inspect.trace`).
* Version starts from 1 so that unowned deriveds differentiate between a created effect and a run one for tracing
**/
var write_version = 1;
/**
* Each run owns the slots [read_start, read_end). A signal's `rv` is its slot, or 0 if unread.
* This tells us both whether we've read it in this run and its index in the dependencies.
* Only runs with outer reads need to save previous slots. Push those contiguously,
* regardless of how many dependencies the outermost run has read.
* @type {number[]}
*/
var read_stack = [];
var read_start = 1;
var read_end = 1;
/** The run's reads consist of a reused prefix of `reaction.deps` followed by `new_deps`. */
function get_skipped_deps() {
	return read_end - read_start - (new_deps === null ? 0 : new_deps.length);
}
var update_id = 0;
var update_version = 0;
/** @param {number} value */
function set_update_version(value) {
	update_version = value;
}
/**
* We reserve 0 for when no check is in progress, so the outermost read starts at 1
* before checking any dependencies. We only use the count to decide when to start memoizing.
*/
var checked_deps = 0;
/**
* Disconnected deriveds checked in a batch view during this read. Unlike the real world,
* where a stamp suffices, we need the entry `get_view` resolved and its version, since a
* real-world evaluation can replace the run of the derived itself.
* @type {Map<Derived, { entry: Derived | DerivedRecord | BatchValue, wv: number }> | null}
*/
var derived_checks = null;
/**
* `is_dirty` uses a fresh stamp for each outermost disconnected read. Such a read can
* start inside `get_view`, so it must not invalidate the enclosing batch view check.
*/
var read_stamp = 0;
/**
* `get_view` snapshots this to avoid caching a result after a write or abort.
*/
var derived_checks_version = 0;
function invalidate_derived_checks() {
	if (checked_deps !== 0 || batch_values !== null) {
		derived_checks?.clear();
		derived_checks_version++;
		read_stamp = next_mark_version();
	}
}
/** End an outermost derived read (see `get`) */
function end_derived_checks() {
	checked_deps = 0;
	derived_checks = null;
}
/** @param {boolean} [is_derived] A computed result, rather than an explicit write (including a derived assignment). */
function increment_write_version(is_derived = false) {
	if (!is_derived) invalidate_derived_checks();
	return ++write_version;
}
/**
* The version `signal` has in the active view of the world, bringing deriveds up to date
* @param {Value} signal
*/
function version_of(signal) {
	if (batch_values === null) {
		update_derived(signal);
		return signal.wv;
	}
	if ((signal.f & 2) !== 0) return get_view(
		signal
		/** @type {Derived} */
	).wv;
	return (batch_values.get(signal) ?? signal).wv;
}
/**
* Whether the values with the given versions are (still) what `deps` hold in the active view of the world.
* Dependencies are checked in order and deriveds are brought up to date along the way, so that we
* don't evaluate a derived that the reaction would no longer read (e.g. `a ? b : c` where `a` changed)
* @param {Value[] | null} deps
* @param {number[]} dv
* @param {Effect | null} [owner] the owner, if it was alive when the check began
*/
function is_current(deps, dv, owner = null) {
	if (deps !== null) {
		if (checked_deps !== 0 && batch_values !== null) {
			checked_deps += dv.length;
			if (checked_deps > 1e5) derived_checks ??= /* @__PURE__ */ new Map();
		}
		for (var i = 0; i < dv.length; i++) {
			var version = version_of(deps[i]);
			if (is_destroyed(owner)) return true;
			if (version !== dv[i]) return false;
		}
	}
	return true;
}
/**
* Whether none of `deps` has been written since the version `wv` in the active view of the world, which is
* how a value assigned to a derived (whose version is `wv`) holds: until one of the values read by the run
* that applies in the view (see `get_view`) is written after it. Comparing versions with those the
* dependencies had at the time of the assignment, like `is_current` does, wouldn't work: a view might undo
* a write the assignment saw, and a committed fork might apply one it didn't see — but both writes happened
* before the assignment, so they don't make it outdated.
*
* This (and its counterpart in `teardown_view`) is where versions are compared by order across views. That only works for versions of writes
* (including assignments), which are allocated when the write happens. A derived's version is allocated when it is
* evaluated, which can be after the assignment even if everything it read was written before it (e.g. because it is
* evaluated lazily, or again in another view). So a derived only counts as changed if, in addition, one of the
* values its run in the view read was written after the assignment
* @param {Value[] | null} deps
* @param {number} wv
* @param {Effect | null} [owner] the owner, if it was alive when the check began
* @param {Set<Derived | DerivedRecord | BatchValue> | null} [unchanged] runs that this walk found unchanged,
* to avoid walking a derived that is reachable by more than one path (e.g. a diamond) once per path. Only valid
* within one top-level call: `wv` and the view are fixed, and the walk itself doesn't write anything
*/
function changed_since(deps, wv, owner = null, unchanged = null) {
	if (deps !== null) for (var i = 0; i < deps.length; i++) {
		if (is_destroyed(owner)) return false;
		var dep = deps[i];
		if ((dep.f & 2) === 0) {
			if (version_of(dep) > wv) return true;
			continue;
		}
		/** @type {Derived | DerivedRecord | BatchValue} */
		var run = /** @type {Derived} */ (dep);
		if (batch_values === null) update_derived(
			dep
			/** @type {Derived} */
		);
		else run = get_view(
			dep
			/** @type {Derived} */
		);
		if (is_destroyed(owner)) return false;
		if (run.wv > wv) {
			if (run === dep ? (dep.f & 67108864) !== 0 : !("dv" in run)) return true;
			if (unchanged === null) unchanged = /* @__PURE__ */ new Set();
			else if (unchanged.has(run)) continue;
			if (changed_since(
				/** @type {DerivedRecord} */
				run.deps,
				wv,
				owner,
				unchanged
			)) return true;
			unchanged.add(run);
		}
	}
	return false;
}
/**
* For block/async effects returns the record of the {@link view_batch} (if any), else reaction itself.
* @param {Reaction} reaction
* @returns {Reaction | BatchRecord}
*/
function run_of(reaction) {
	return (reaction.f & 4194320) !== 0 && view_batch?.get_record(reaction) || reaction;
}
/**
* The effect owning a reaction, if it is still alive. Checks started after teardown must
* still reach `execute_derived`, which freezes the derived and warns about the stale read.
* @param {Reaction} reaction
* @returns {Effect | null}
*/
function get_live_effect(reaction) {
	var effect = (reaction.f & 2) !== 0 ? /** @type {Derived} */ reaction.parent /** @type {Effect} */ : reaction;
	return is_destroyed(effect) ? null : effect;
}
/** @param {Effect | null} effect */
function is_destroyed(effect) {
	return effect !== null && (effect.f & 16384) !== 0;
}
/**
* Determines whether a derived or effect is dirty.
* If it is MAYBE_DIRTY (or an assigned derived) and isn't, will set the status to 0.
* Deriveds are only checked like this in the real world — within the view of a batch,
* see {@link get_view}. Effects are checked against the run that applies (see `run_of`).
* @param {Reaction} reaction
* @returns {boolean}
*/
function is_dirty(reaction) {
	var flags = reaction.f;
	if ((flags & 6144) === 0) return false;
	if ((flags & 67110912) === 2048) return true;
	var owner = get_live_effect(reaction);
	if ((flags & 67108864) !== 0) {
		if (changed_since(reaction.deps, reaction.wv, owner)) return true;
	} else {
		var run = run_of(reaction);
		var deps = run.deps;
		var dv = run.dv;
		if (dv === null) return true;
		if (checked_deps !== 0 && (flags & 514) === 2 && batch_values === null) {
			var derived = /** @type {Derived} */ (reaction);
			var version = read_stamp;
			if (derived.mv === version) return false;
			if (!is_current(deps, dv, owner)) return true;
			if (version === read_stamp && !is_destroyed(owner)) derived.mv = version;
		} else if (!is_current(deps, dv, owner)) return true;
	}
	if (is_destroyed(owner)) return false;
	if ((flags & 512) !== 0) set_signal_status(reaction, 0);
	return false;
}
/**
* @param {Value} value
* @param {Effect} effect
* @param {number} version
* @param {number} [status]
*/
function schedule_possible_effect_self_invalidation(value, effect, version, status = DIRTY) {
	var reactions = value.reactions;
	if (reactions === null) return;
	if (current_sources !== null && current_sources.has(value)) return;
	for (var i = 0; i < reactions.length; i++) {
		var reaction = reactions[i];
		if ((reaction.f & 2) !== 0) {
			var derived = /** @type {Derived} */ (reaction);
			if (derived.mv === version) continue;
			derived.mv = version;
			schedule_possible_effect_self_invalidation(derived, effect, version, MAYBE_DIRTY);
		} else if (effect === reaction) Batch.ensure().schedule(effect, status);
	}
}
/**
* The controller of the signal of the run in progress, if it asked for one (see `get_abort_signal`). Once the run is
* done, it's stored with the run: on the reaction for its global run, or on the record a batch holds of it
* @type {AbortController | null}
*/
var abort_controller = null;
/**
* Whether `getAbortSignal()` was ever called. Until then `abort_controller` is `null`, no reaction has the
* `HAS_ABORT_CONTROLLER` flag, and every `ac` (of reactions and of batch records) is `null`/`undefined`, so
* code that handles abort signals can be skipped. Since this is only assigned in `get_abort_signal`, bundlers
* treat it as `false` when that isn't bundled, and remove the abort-signal handling it guards from apps that
* don't use `getAbortSignal()`. It must be the first operand of those guards so that they can be folded away
*/
var abort_signals_used = false;
/**
* The signal of the run of `reaction` that is in progress. Its controller is stored with the run once it's done
* (see `set_global_signal` and `update_record`) — `reaction.ac` is the previous global run's until then
* @param {Reaction} reaction
*/
function get_abort_signal(reaction) {
	if ((reaction.f & 2097152) === 0) get_abort_signal_after_await();
	abort_signals_used = true;
	reaction.f |= HAS_ABORT_CONTROLLER;
	return (abort_controller ??= new AbortController()).signal;
}
/** @param {AbortController | null | undefined} controller */
function abort_signal(controller) {
	if (abort_signals_used && controller) without_reactive_context(() => controller.abort(STALE_REACTION));
}
/**
* Abort the signal of a record of `reaction` that a batch replaces or drops — unless another batch holds the
* record, too (see `keep_global_run`), in which case it aborts once the last one lets go of it
* @param {Reaction} reaction
* @param {BatchRecord | undefined} record
* @param {boolean} [rerun] whether `reaction` is about to run again (see `abort_replaced`). The active batch
* and the batches that the new run supersedes still hold the record then, but don't count
*/
function abort_record(reaction, record, rerun = false) {
	if (!abort_signals_used || !record?.ac) return;
	for (var b = first_batch; b !== null; b = b.next) if (b.records?.get(reaction) === record && !(rerun && (b === view_batch || supersedes(current_batch, b)))) return;
	abort_signal(record.ac);
	record.ac = null;
}
/**
* Before `reaction` runs again, abort the signals of the runs it replaces: its run in the active batch (which the
* new run replaces either way, see `update_record`), its global run if the new run is going to replace that one,
* and the runs of earlier batches that a run in a real batch supersedes (see `supersedes`). (Forks stay
* independent until they're committed or discarded.) Whether a derived's run in a view replaces the global run
* is only known once it's done (see `set_global_signal`) — unless the global run is outdated in the real world
* anyway
* @param {Reaction} reaction
* @param {number} flags
*/
function abort_replaced(reaction, flags) {
	var batch = current_batch;
	var is_derived = (flags & 2) !== 0;
	if (is_derived && is_destroying_effect && !is_eager) return;
	var real = batch === null || !batch.is_fork;
	abort_record(reaction, view_batch?.records?.get(reaction), true);
	if (is_derived ? batch_values === null || real && is_outdated(reaction) : real) abort_signal(reaction.ac);
	for (var b = first_batch; b !== null; b = b.next) if (supersedes(batch, b)) abort_record(reaction, b.records?.get(reaction), true);
}
/**
* The run that just ended is the global state of `reaction`: its signal replaces the global run's, which aborts —
* unless other batches took that run over, along with its signal (see `keep_global_run`)
* @param {Reaction} reaction
*/
function set_global_signal(reaction) {
	abort_signal(reaction.ac);
	reaction.ac = abort_controller;
}
/**
* Whether a run is invalid or a dependency's real-world version has changed.
* This does not evaluate derived dependencies, which may themselves be outdated.
* @param {Reaction | BatchRecord} run
*/
function is_outdated({ deps, dv }) {
	return dv === null || dv.some((version, i) => /** @type {Value[]} */ deps[i].wv !== version);
}
/**
* Whether a run in `batch` supersedes the runs of batch `other`, so that their signals abort (see `abort_replaced`):
* a run in a real batch supersedes those of earlier batches whose writes it saw — because it ran in the real world,
* or in a view that folds them, or undoes none of their writes (e.g. because they committed, see `Batch#activate`).
* The runs of other earlier batches read their writes, which this run didn't see, so they still apply in their
* views. Forks stay independent until they're committed or discarded
* @param {Batch | null} batch
* @param {Batch} other
*/
function supersedes(batch, other) {
	return batch !== null && !batch.is_fork && !other.is_fork && other.id < batch.id && (batch_values === null || other.previous.size === 0 || batch.folded.includes(other));
}
/**
* Abort all signals of `reaction` (see `getAbortSignal`), e.g. because it's destroyed.
* Returns whether a run had requested a signal, even if it was already aborted
* @param {Reaction} reaction
*/
function abort_all(reaction) {
	if (!abort_signals_used || (reaction.f & 0x8000000) === 0) return false;
	reaction.f ^= HAS_ABORT_CONTROLLER;
	abort_signal(reaction.ac);
	reaction.ac = null;
	for (var b = first_batch; b !== null; b = b.next) {
		var record = b.records?.get(reaction);
		if (record?.ac) {
			abort_signal(record.ac);
			record.ac = null;
		}
	}
	return true;
}
/**
* Whether or not we should unconditionally record a reaction run within a batch, as opposed
* to updating the signal directly. True for async effects, and previously-initialized
* block effects (as long as they run during traversal, rather than on commit)
* @param {number} flags
*/
function is_recorded_effect(flags) {
	if ((flags & 4194304) === 0 && (flags & 32784) !== 32784) return false;
	return view_batch !== null && view_batch === current_batch;
}
/** @param {Reaction} reaction */
function update_reaction(reaction) {
	const batch = current_batch;
	var previous_deps = new_deps;
	var previous_read_start = read_start;
	var previous_view_read_versions = view_read_versions;
	var previous_untracked_writes = untracked_writes;
	var previous_reaction = active_reaction;
	var previous_updating_reaction = updating_reaction;
	var previous_sources = current_sources;
	var previous_component_context = component_context;
	var previous_untracking = untracking;
	var previous_update_version = update_version;
	var flags = reaction.f;
	var deps = reaction.deps;
	read_start = read_end;
	new_deps = /** @type {null | Value[]} */ (null);
	view_read_versions = null;
	untracked_writes = null;
	active_reaction = (flags & 96) === 0 ? reaction : null;
	current_sources = null;
	updating_reaction = reaction;
	set_component_context(reaction.ctx);
	untracking = false;
	update_version = ++update_id;
	var previous_abort_controller = abort_controller;
	abort_controller = null;
	if (abort_signals_used && (flags & 0x8000000) !== 0) abort_replaced(reaction, flags);
	try {
		reaction.f |= REACTION_IS_UPDATING;
		var result = (0, reaction.fn)();
		reaction.f |= REACTION_RAN;
		update_dependencies(reaction, flags, result, false);
		if (untracked_writes !== null && is_runes() && !untracking && read_end > read_start && (reaction.f & 6146) === 0) {
			var version = next_mark_version();
			for (var i = 0; i < /** @type {Source[]} */ untracked_writes.length; i++) schedule_possible_effect_self_invalidation(
				untracked_writes[i],
				reaction,
				version
				/** @type {Effect} */
			);
		}
		if (untracked_writes !== null && previous_reaction !== null && previous_reaction === previous_updating_reaction && previous_reaction !== reaction) {
			if (previous_untracked_writes === null) previous_untracked_writes = untracked_writes;
			else previous_untracked_writes.push(.../** @type {Source[]} */ (untracked_writes));
		}
		return result;
	} catch (error) {
		var value = error;
		try {
			if (speculating && (flags & 2) !== 0) throw error;
			value = handle_error(error);
		} finally {
			update_dependencies(reaction, flags, value, value === error);
		}
		return value;
	} finally {
		var signal = /** @type {AbortController | null} */ abort_controller?.signal;
		if (abort_signals_used && batch !== null && signal !== void 0) signal.addEventListener("abort", () => {
			if (current_batch !== null) {
				const target = merge_target(batch);
				if (target !== current_batch && target.linked && !target.is_fork) (current_batch.merge_requests ??= /* @__PURE__ */ new Set()).add(target);
			}
		});
		if (new_deps !== null) restore_reads(new_deps, new_deps.length);
		if (deps !== null) restore_reads(deps, get_skipped_deps());
		reaction.f ^= REACTION_IS_UPDATING;
		read_end = read_start;
		read_start = previous_read_start;
		new_deps = previous_deps;
		view_read_versions = previous_view_read_versions;
		untracked_writes = previous_untracked_writes;
		active_reaction = previous_reaction;
		updating_reaction = previous_updating_reaction;
		current_sources = previous_sources;
		set_component_context(previous_component_context);
		untracking = previous_untracking;
		update_version = previous_update_version;
		abort_controller = previous_abort_controller;
	}
}
/**
* @param {Value[]} deps
* @param {number} length
*/
function restore_reads(deps, length) {
	if (read_start === 1) for (let i = 0; i < length; i++) deps[i].rv = 0;
	else for (let i = length - 1; i >= 0; i--) deps[i].rv = /** @type {number} */ (read_stack.pop());
}
/**
* Store the result of the current run of `reaction` where it belongs — the versions of the
* values it read and, for a derived, its value — and update the edges of the graph.
*
* A run belongs to the real world — and becomes the reaction's global state — unless
* - it is a derived that read values which aren't the latest ones (it is then stored in the batch
*   whose view of the world it ran in, see {@link get_view})
* - it is an effect run that belongs to a batch (see {@link update_record})
* - it is a derived evaluated in a teardown, in which case only the teardown sees it (see `teardown_view`)
*
* The edges of the graph (`reaction.edges` and the `reactions` of its dependencies) are a
* superset of the dependencies of every live record, so that changes to any of them reach
* the reaction. Global runs prune edges that neither the new run nor any batch record needs.
* @param {Reaction} reaction
* @param {number} flags the flags of the reaction before the run
* @param {any} value the value of the run (only relevant for deriveds)
* @param {boolean} error whether the value is an error
*/
function update_dependencies(reaction, flags, value, error) {
	var deps = reaction.deps;
	var length = read_end - read_start;
	var dv = reaction.dv;
	if ((reaction.f & 16384) !== 0) {
		abort_signal(abort_controller);
		return;
	}
	if (abort_signals_used && abort_controller !== null && (reaction.f & 0x8000000) === 0) {
		abort_signal(abort_controller);
		abort_controller = null;
	}
	if ((flags & 2) !== 0 && is_destroying_effect && !is_eager) {
		store_teardown_run(deps, length, flags, value, error);
		return;
	}
	if ((flags & 2) !== 0 && batch_values === null && first_batch !== null && first_batch.next !== null) keep_global_run(
		reaction,
		flags
		/** @type {Derived} */
	);
	if (new_deps === null && batch_values === null && dv !== null && length === deps?.length && reaction.edges === deps && (flags & 4194320) === 0) {
		for (var i = 0; i < length; i++) dv[i] = deps[i].wv;
		if (dv.length !== length) dv.length = length;
		if ((flags & 2) !== 0) set_derived_value(
			reaction,
			value,
			error
			/** @type {Derived} */
		);
		if (abort_signals_used && (reaction.ac || abort_controller)) set_global_signal(reaction);
		return;
	}
	update_record(reaction, flags, length, value, error);
}
/**
* Make `value` the (real-world) value of `derived` — it keeps its version if it is the same value
* @param {Derived} derived
* @param {any} value
* @param {boolean} error
*/
function set_derived_value(derived, value, error) {
	if (speculating && error) {
		derived.dv = null;
		set_signal_status(derived, DIRTY);
		return;
	}
	var flags = derived.f & ~ASSIGNED;
	if (error || (flags & 8388608) !== 0 || !derived.equals(value)) {
		derived.v = value;
		derived.wv = increment_write_version(true);
		flags = error ? flags | ERROR_VALUE : flags & ~ERROR_VALUE;
	}
	derived.f = flags;
	update_derived_status(derived);
}
/**
* The general case of `update_dependencies`, which
* 1. decides where the run belongs: to the batch whose view of the world is active (as a record, see
*    `Batch#records`), or to the real world (as the reaction's global state)
* 2. records the versions of the values the run read (`dv`)
* 3. updates the edges of the graph
* 4. stores the run where it belongs
* @param {Reaction} reaction
* @param {number} flags the flags of the reaction before the run
* @param {number} length the number of values the run read
* @param {any} value the value of the run (only relevant for deriveds)
* @param {boolean} error whether the value is an error
*/
function update_record(reaction, flags, length, value, error) {
	var should_record = is_recorded_effect(flags);
	var deps = reaction.deps;
	var read = deps;
	var skipped_deps = get_skipped_deps();
	if (new_deps !== null || skipped_deps !== deps?.length) read = skipped_deps === 0 ? new_deps : /** @type {Value[]} */ deps.slice(0, skipped_deps).concat(new_deps ?? []);
	var dv = (!should_record && batch_values === null ? reaction.dv : view_read_versions) ?? [];
	if (batch_values === null) for (var i = 0; i < length; i++) dv[i] = /** @type {Value[]} */ read[i].wv;
	else for (i = 0; i < length; i++) {
		var dep = /** @type {Value[]} */ read[i];
		if ((dep.f & 2) === 0) dv[i] = (batch_values.get(dep) ?? dep).wv;
		else dv[i] ??= -1;
	}
	if (batch_values !== null && (flags & 2) !== 0) {
		var derived = /** @type {Derived} */ (reaction);
		var written = batch_values.get(derived);
		should_record = written !== void 0 && written.wv !== derived.wv;
		for (i = 0; !should_record && i < length; i++) {
			dep = /** @type {Value[]} */ read[i];
			should_record = dv[i] !== dep.wv || (dep.f & 6144) !== 0;
		}
		if (!should_record) keep_global_run(derived, flags);
	}
	if (dv.length !== length) dv.length = length;
	var keep = should_record || has_batch_record(reaction);
	var tracking = effect_tracking() && (reaction.f & 512) !== 0;
	var edges = reaction.edges;
	if (should_record && edges !== null) {
		if (new_deps !== null) {
			reaction.edges = edges = edges.slice();
			for (dep of new_deps) if (!includes.call(edges, dep)) {
				edges.push(dep);
				if (tracking) (dep.reactions ??= []).push(reaction);
			}
		}
	} else if (!keep && edges === deps) {
		if (edges !== null) for (i = skipped_deps; i < edges.length; i++) remove_reaction(reaction, edges[i]);
		if (tracking && new_deps !== null) for (dep of new_deps) (dep.reactions ??= []).push(reaction);
		reaction.edges = read;
	} else {
		var added = new Set(read);
		if (keep) for (var b = first_batch; b !== null; b = b.next) for (dep of b.records?.get(reaction)?.deps ?? []) added.add(dep);
		var next = keep ? Array.from(added) : read;
		for (dep of edges ?? []) if (!added.delete(dep)) remove_reaction(reaction, dep);
		if (tracking) for (dep of added) (dep.reactions ??= []).push(reaction);
		reaction.edges = next;
	}
	if (should_record) {
		var batch = /** @type {Batch} */ (view_batch);
		(batch.records ??= /* @__PURE__ */ new Map()).set(reaction, (flags & 2) !== 0 ? {
			deps: read,
			dv,
			v: value,
			e: error,
			wv: derived_version(
				reaction,
				batch,
				value,
				error
				/** @type {Derived} */
			),
			ac: abort_controller
		} : {
			deps: read,
			dv,
			ac: abort_controller
		});
	} else {
		reaction.deps = read;
		reaction.dv = dv;
		if (abort_signals_used && (reaction.ac || abort_controller)) set_global_signal(reaction);
		if ((flags & 2) !== 0) {
			set_derived_value(
				reaction,
				value,
				error
				/** @type {Derived} */
			);
			view_batch?.records?.delete(reaction);
		}
	}
}
/**
* A run of `derived` that becomes its global state replaces the current one, which other batches may still see:
* their views differ from the real world, and can undo the writes that made it outdated. It is kept as a record in
* each of them that doesn't have one, so that they don't evaluate the derived again — which would give an equal value
* a new version, and re-run what saw the current one (restarting async work, for example). That's also the case if
* the new value is equal, and so keeps its version: the derived itself would still run again, with whatever side
* effects it has (like asking for a new abort signal). (Like any record, it is only used where it `is_current`)
*
* If the derived uses an abort signal, the kept run's may have been aborted when the derived ran again. Only the batches
* that the new run supersedes (see `supersedes`) keep it regardless — it stays aborted for them until something it read
* changes in their view. The others (forks, later batches) evaluate the derived again.
*
* A fork's run supersedes nothing, though, so the run it replaces isn't aborted: a batch may still be waiting for it.
* Every other batch keeps it then, and the record takes over its signal, which aborts once no batch holds the record
* anymore (see `abort_record`)
* @param {Derived} derived
* @param {number} flags the flags of the derived before the run
*/
function keep_global_run(derived, flags) {
	var dv = derived.dv;
	if (dv === null || dv.length === 0 || (flags & 67108864) !== 0) return;
	/** @type {DerivedRecord | undefined} */
	var record;
	var ac = abort_signals_used ? derived.ac : null;
	var live = ac !== null && current_batch !== null && current_batch.is_fork && !ac.signal.aborted;
	for (var batch = first_batch; batch !== null; batch = batch.next) if (batch !== view_batch && !batch.records?.has(derived)) {
		if (ac === null || live || supersedes(current_batch, batch)) {
			record ??= {
				deps: derived.deps,
				dv: dv.slice(),
				v: derived.v,
				wv: derived.wv,
				e: (flags & ERROR_VALUE) !== 0
			};
			(batch.records ??= /* @__PURE__ */ new Map()).set(derived, record);
		}
	}
	if (live && record !== void 0) {
		record.ac = ac;
		derived.ac = null;
	}
}
/**
* Reuse the version of an equal value in the batch's previous run, then the global value,
* or allocate a new one. Errors always get a new version
* @param {Derived} derived
* @param {Batch} batch
* @param {any} value
* @param {boolean} error
*/
function derived_version(derived, batch, value, error) {
	return derived.wv;
}
/**
* Make the record a batch holds of `reaction` its global state, e.g. because the batch
* committed, which makes its results the real-world ones (for a derived, that includes its value)
* @param {Reaction} reaction
* @param {BatchRecord} record
*/
function promote_record(reaction, record) {
	reaction.deps = record.deps;
	reaction.dv = (reaction.f & 2) !== 0 ? record.dv.slice() : record.dv;
	if ((reaction.f & 2) !== 0) {
		var derived = /** @type {Derived} */ (reaction);
		derived.v = record.v;
		derived.wv = /** @type {number} */ (record.wv);
		derived.f = (record.e ? derived.f | ERROR_VALUE : derived.f & ~ERROR_VALUE) & ~ASSIGNED;
		update_derived_status(derived);
	}
	if (abort_signals_used) abort_signal(reaction.ac);
	reaction.ac = record.ac ?? null;
	record.ac = null;
}
/** @param {Reaction} reaction */
function has_batch_record(reaction) {
	for (var batch = first_batch; batch !== null; batch = batch.next) if (batch.records?.has(reaction)) return true;
	return false;
}
/**
* Remove the edges of an effect that only runs no batch holds anymore needed (because the batch committed and
* its record was promoted, or because it was dropped), once no batch holds a record of it, so that its edges are
* what its global run read again. `update_record` only prunes edges in global runs,
* which block and async effects hardly ever have: they run in batches.
* (Not for deriveds: their edges also notify the reactions that read the value of a record that was dropped. They
* are pruned by their next global run)
* @param {Reaction} effect
*/
function prune_edges(effect) {
	var edges = effect.edges;
	var deps = effect.deps;
	if (edges === deps || has_batch_record(effect)) return;
	/** @type {Value[]} */ for (var dep of edges) if (deps === null || !includes.call(deps, dep)) remove_reaction(effect, dep);
	effect.edges = deps;
}
/**
* Connect a reaction outside its normal dependency update, without duplicating subscriptions
* @param {Value} signal
* @param {Reaction} reaction
*/
function add_reaction(signal, reaction) {
	var reactions = signal.reactions ??= [];
	if (!includes.call(reactions, reaction)) reactions.push(reaction);
}
/**
* @template V
* @param {Reaction} signal
* @param {Value<V>} dependency
* @returns {void}
*/
function remove_reaction(signal, dependency) {
	let reactions = dependency.reactions;
	if (reactions !== null) {
		var index = index_of.call(reactions, signal);
		if (index !== -1) {
			var new_length = reactions.length - 1;
			if (new_length === 0) reactions = dependency.reactions = null;
			else {
				reactions[index] = reactions[new_length];
				reactions.pop();
			}
		}
	}
	if (reactions === null && (dependency.f & 2) !== 0 && (new_deps === null || !includes.call(new_deps, dependency))) {
		var derived = /** @type {Derived} */ (dependency);
		if ((derived.f & 512) !== 0) {
			derived.f ^= 512;
			view_cache?.delete(derived);
		}
		if (derived.v !== UNINITIALIZED) update_derived_status(derived);
		if (abort_signals_used && abort_all(derived)) {
			invalidate_derived_checks();
			set_signal_status(derived, DIRTY);
			derived.dv = null;
			for (var b = first_batch; b !== null; b = b.next) b.records?.delete(derived);
			view_cache?.delete(derived);
		}
		freeze_derived_effects(derived);
		remove_reactions(derived);
	}
}
/**
* @param {Reaction} signal
* @returns {void}
*/
function remove_reactions(signal) {
	var dependencies = signal.edges;
	if (dependencies === null) return;
	for (var i = 0; i < dependencies.length; i++) remove_reaction(signal, dependencies[i]);
}
/**
* @param {Effect} effect
* @returns {void}
*/
function update_effect(effect) {
	var flags = effect.f;
	if ((flags & 16384) !== 0) return;
	set_signal_status(effect, 0);
	var previous_effect = active_effect;
	active_effect = effect;
	try {
		if ((flags & 16777232) !== 0) destroy_block_effect_children(effect);
		else destroy_effect_children(effect);
		execute_effect_teardown(effect);
		if ((effect.f & 16384) !== 0) return;
		var teardown = update_reaction(effect);
		effect.teardown = typeof teardown === "function" ? teardown : null;
		if ((flags & 96) === 0) effect.wv = write_version;
	} finally {
		active_effect = previous_effect;
	}
}
/**
* Returns a promise that resolves once any pending state changes have been applied.
* @returns {Promise<void>}
*/
async function tick() {
	await Promise.resolve();
	flushSync();
}
/**
* Returns a promise that resolves once any state changes, and asynchronous work resulting from them,
* have resolved and the DOM has been updated
* @returns {Promise<void>}
* @since 5.36
*/
function settled() {
	return Batch.ensure().settled();
}
/**
* @template V
* @param {Value<V>} signal
* @returns {V}
*/
function get$1(signal) {
	var flags = signal.f;
	var is_derived = (flags & 2) !== 0;
	var should_connect = false;
	captured_signals?.add(signal);
	/** The reaction that reads `signal` after an `await`, if any */
	var late_reader = null;
	var tracked = false;
	if (active_reaction !== null && !untracking) {
		if (!(active_effect !== null && (active_effect.f & 16384) !== 0) && (current_sources === null || !current_sources.has(signal))) {
			should_connect = is_derived && (signal.f & 512) === 0 && (active_reaction.f & 512) !== 0;
			var deps = active_reaction.deps;
			if ((active_reaction.f & 2097152) !== 0) {
				if (signal.rv < read_start) {
					if (read_start !== 1) read_stack.push(signal.rv);
					signal.rv = read_end++;
					if (new_deps !== null) new_deps.push(signal);
					else if (deps === null || deps[signal.rv - read_start] !== signal) new_deps = [signal];
				}
				tracked = true;
			} else {
				late_reader = active_reaction;
				var edges = active_reaction.edges;
				if (edges === null || !includes.call(edges, signal)) active_reaction.edges = edges === null ? [signal] : [...edges, signal];
				add_reaction(signal, active_reaction);
			}
		}
	}
	if (is_destroying_effect && !is_eager) {
		var held = teardown_view(signal);
		if (held !== void 0) {
			if (held.e) throw held.v;
			return held.v;
		}
	}
	/**
	* The value (and version) as the active view of the world sees it, if it differs from the real
	* world — for a derived, this is the derived itself if its global state applies (see `get_view`)
	* @type {{ v: any, wv: number, e?: boolean } | undefined}
	*/
	var view;
	if (is_derived) {
		var derived = /** @type {Derived} */ (signal);
		var is_new = (flags & 32768) === 0 && derived.edges === null;
		if (should_connect) derived.f |= 512;
		if ((flags & 512) === 0 && !is_new) {
			var outermost = checked_deps === 0;
			if (outermost) {
				checked_deps = 1;
				read_stamp = next_mark_version();
			}
			try {
				if (batch_values === null) update_derived(derived);
				else view = get_view(derived);
			} finally {
				if (outermost) end_derived_checks();
				if (should_connect) {
					unfreeze_derived_effects(derived);
					reconnect(derived);
				}
			}
		} else if (batch_values === null) update_derived(derived);
		else view = get_view(derived);
		if (view !== void 0 && tracked) {
			var index = signal.rv - read_start;
			var versions = view_read_versions ??= new Array(index + 1);
			var seen = versions[index];
			if (seen === void 0) versions[index] = view.wv;
			else if (seen !== view.wv) versions[index] = -1;
		}
	} else if (batch_values !== null) view = batch_values.get(signal);
	if (late_reader !== null) record_late_read(late_reader, signal, view === void 0 ? signal.wv : view.wv);
	if (view !== void 0 && view !== signal) {
		if (view.e) throw view.v;
		return view.v;
	}
	if ((signal.f & 8388608) !== 0) throw signal.v;
	return signal.v;
}
/**
* Record that `reaction` read `signal` (with the given version) after an `await`, i.e. after
* its run — as part of the record of that run
* @param {Reaction} reaction
* @param {Value} signal
* @param {number} version
*/
function record_late_read(reaction, signal, version) {
	var run = run_of(reaction);
	var deps = run.deps;
	if (run.dv !== null && (deps === null || !includes.call(deps, signal))) {
		run.deps = deps === null ? [signal] : [...deps, signal];
		run.dv.push(version);
	}
}
/**
* (Re)connect a disconnected derived, so that it is notified
* of changes in `mark_reactions`
* @param {Derived} derived
*/
function reconnect(derived) {
	derived.f |= 512;
	if (derived.edges === null) return;
	for (const dep of derived.edges) {
		add_reaction(dep, derived);
		if ((dep.f & 2) !== 0 && (dep.f & 512) === 0) {
			unfreeze_derived_effects(
				dep
				/** @type {Derived} */
			);
			reconnect(
				dep
				/** @type {Derived} */
			);
		}
	}
}
/**
* Only the teardown sees this run. Its value can't be more recent than what it read.
* @param {Value[] | null} deps
* @param {number} length
* @param {number} flags
* @param {any} value
* @param {boolean} error
*/
function store_teardown_run(deps, length, flags, value, error) {
	var wv = 0;
	var skipped_deps = get_skipped_deps();
	for (var i = 0; i < length; i++) {
		var dep = i < skipped_deps ? /** @type {Value[]} */ deps[i] : /** @type {Value[]} */ new_deps[i - skipped_deps];
		wv = Math.max(wv, teardown_version_of(dep));
	}
	teardown_run = {
		v: value,
		wv,
		e: error,
		assigned: (flags & ASSIGNED) !== 0
	};
}
/**
* The value of `signal` in the view of the world of the running teardown, if it differs from the active one:
* teardowns revert the writes that caused them, apart from their own (see `TeardownContext`). Deriveds always
* get one, since their runs in a teardown only belong to it, and it is cached until the view changes:
* - a value written to the derived, while none of its dependencies is written after it (like in `get_view`)
* - its global run, if its dependencies still have the versions that run read
* - otherwise a new run (see `update_dependencies`), which keeps the version of the value it replaces if equal
* @param {Value} signal
* @returns {BatchValue | undefined}
*/
function teardown_view(signal) {
	var written = signal.wv > teardown_version ? void 0 : teardown_context?.reverted_values.get(signal);
	if ((signal.f & 2) === 0) return written;
	var derived = /** @type {Derived} */ (signal);
	var cache = (teardown_context ?? push_teardown_context()).derived_cache ??= /* @__PURE__ */ new Map();
	var record = cache.get(derived);
	if (record !== void 0) return record;
	var held = written ?? batch_values?.get(derived);
	var assigned = held === void 0 ? (derived.f & ASSIGNED) !== 0 : held.assigned;
	var dv = held === void 0 && !assigned ? derived.dv : null;
	var deps = derived.deps ?? [];
	var holds = assigned || dv !== null;
	var length = dv?.length ?? deps.length;
	held ??= {
		v: derived.v,
		wv: derived.wv,
		e: (derived.f & ERROR_VALUE) !== 0,
		assigned: (derived.f & ASSIGNED) !== 0
	};
	for (var i = 0; holds && i < length; i++) {
		var version = teardown_version_of(deps[i]);
		holds = dv === null ? version <= held.wv : version === dv[i];
	}
	if (holds) record = held;
	else {
		execute_derived(derived);
		record = teardown_run;
		if (held.wv < record.wv && !held.e && !record.e && derived.equals.call(held, record.v)) record.wv = held.wv;
	}
	cache.set(derived, record);
	return record;
}
/**
* The version of `signal` in the view of the world of the running teardown
* @param {Value} signal
*/
function teardown_version_of(signal) {
	return (teardown_view(signal) ?? batch_values?.get(signal) ?? signal).wv;
}
/**
* When used inside a [`$derived`](https://svelte.dev/docs/svelte/$derived) or [`$effect`](https://svelte.dev/docs/svelte/$effect),
* any state read inside `fn` will not be treated as a dependency.
*
* ```ts
* $effect(() => {
*   // this will run when `data` changes, but not when `time` changes
*   save(data, {
*     timestamp: untrack(() => time)
*   });
* });
* ```
* @template T
* @param {() => T} fn
* @returns {T}
*/
function untrack(fn) {
	var previous_untracking = untracking;
	try {
		untracking = true;
		return fn();
	} finally {
		untracking = previous_untracking;
	}
}
/**
* Subset of delegated events which should be passive by default.
* These two are already passive via browser defaults on window, document and body.
* But since
* - we're delegating them
* - they happen often
* - they apply to mobile which is generally less performant
* we're marking them as passive by default for other elements, too.
*/
var PASSIVE_EVENTS = ["touchstart", "touchmove"];
/**
* Returns `true` if `name` is a passive event
* @param {string} name
*/
function is_passive_event(name) {
	return PASSIVE_EVENTS.includes(name);
}
// node_modules/svelte/src/internal/client/dom/elements/events.js
/**
* Used on elements, as a map of event type -> event handler,
* and on events themselves to track which element handled an event
*/
var event_symbol = Symbol("events");
var propagation_stopped_at = Symbol("propagation stopped at");
/** @type {Set<string>} */
var all_registered_events = /* @__PURE__ */ new Set();
/** @type {Set<(events: Array<string>) => void>} */
var root_event_handles = /* @__PURE__ */ new Set();
/**
* @param {string} event_name
* @param {EventTarget} dom
* @param {EventListener} [handler]
* @param {AddEventListenerOptions} [options]
*/
function create_event(event_name, dom, handler, options = {}) {
	var is_custom_renderer = current_renderer != null;
	/**
	* @this {EventTarget}
	* @param  {...any} args
	*/
	function target_handler(...args) {
		if (is_custom_renderer) return without_reactive_context(() => {
			return handler?.apply(
				this /** @type {any} */,
				args
			);
		});
		var event = /** @type {Event} */ (args[0]);
		if (!options.capture) handle_event_propagation.call(dom, event);
		if (options.capture || event[propagation_stopped_at] !== dom) return without_reactive_context(() => {
			return handler?.call(this, event);
		});
	}
	add_event_listener(dom, event_name, target_handler, options);
	return target_handler;
}
/**
* @param {string} event_name
* @param {Element} dom
* @param {EventListener} [handler]
* @param {boolean} [capture]
* @param {boolean} [passive]
* @returns {void}
*/
function event(event_name, dom, handler, capture, passive) {
	var options = {
		capture,
		passive
	};
	var target_handler = create_event(event_name, dom, handler, options);
	if (current_renderer == null && (dom === document.body || dom === window || dom === document || dom instanceof HTMLMediaElement)) teardown(() => {
		remove_event_listener(dom, event_name, target_handler, options);
	});
}
/**
* @param {string} event_name
* @param {Element} element
* @param {EventListener} [handler]
* @returns {void}
*/
function delegated(event_name, element, handler) {
	(element[event_symbol] ??= {})[event_name] = handler;
}
/**
* @param {Array<string>} events
* @returns {void}
*/
function delegate(events) {
	for (var i = 0; i < events.length; i++) all_registered_events.add(events[i]);
	for (var fn of root_event_handles) fn(events);
}
/**
* How many delegation roots are listening to each event type on each node
* @type {Map<EventTarget, Map<string, number>>}
*/
var delegated_listeners = /* @__PURE__ */ new Map();
/**
* Makes `target` a root for delegated events: listens on `target` and on `document`
* for every delegated event type, including types registered later, and dispatches
* them to the handlers set with `delegated(...)`. Used for `mount`/`hydrate` targets,
* and for DOM containers that DOM content is rendered into from a custom renderer.
*
* This always uses DOM methods directly (rather than renderer-aware operations),
* since it may be torn down while a custom renderer is active.
* @param {EventTarget} target
* @returns {() => void} stops listening
*/
function listen_to_delegated_events(target) {
	/** @type {Set<string>} */
	var registered_events = /* @__PURE__ */ new Set();
	/** @param {Array<string>} events */
	var event_handle = (events) => {
		for (var i = 0; i < events.length; i++) {
			var event_name = events[i];
			if (registered_events.has(event_name)) continue;
			registered_events.add(event_name);
			var passive = is_passive_event(event_name);
			for (const node of [target, document]) {
				var counts = delegated_listeners.get(node);
				if (counts === void 0) {
					counts = /* @__PURE__ */ new Map();
					delegated_listeners.set(node, counts);
				}
				var count = counts.get(event_name);
				if (count === void 0) {
					node.addEventListener(event_name, handle_event_propagation, { passive });
					counts.set(event_name, 1);
				} else counts.set(event_name, count + 1);
			}
		}
	};
	event_handle(array_from(all_registered_events));
	root_event_handles.add(event_handle);
	return () => {
		for (var event_name of registered_events) for (const node of [target, document]) {
			var counts = /** @type {Map<string, number>} */ (delegated_listeners.get(node));
			var count = /** @type {number} */ (counts.get(event_name));
			if (--count == 0) {
				node.removeEventListener(event_name, handle_event_propagation);
				counts.delete(event_name);
				if (counts.size === 0) delegated_listeners.delete(node);
			} else counts.set(event_name, count);
		}
		root_event_handles.delete(event_handle);
	};
}
var last_propagated_event = null;
var last_propagated_event_clear_scheduled = false;
/**
* @this {EventTarget}
* @param {Event} event
* @returns {void}
*/
function handle_event_propagation(event) {
	var handler_element = this;
	var was_stopped = event.cancelBubble;
	if (was_stopped && event[propagation_stopped_at] === handler_element) return;
	if (!was_stopped) delete event[propagation_stopped_at];
	var owner_document = /** @type {Node} */ handler_element.ownerDocument;
	var event_name = event.type;
	var path = event.composedPath?.() || [];
	var current_target = /** @type {null | Element} */ (path[0] || event.target);
	last_propagated_event = event;
	if (!last_propagated_event_clear_scheduled) {
		last_propagated_event_clear_scheduled = true;
		setTimeout(() => {
			last_propagated_event_clear_scheduled = false;
			last_propagated_event = null;
		});
	}
	var path_idx = 0;
	var handled_at = last_propagated_event === event && event[event_symbol];
	if (handled_at) {
		var at_idx = path.indexOf(handled_at);
		if (at_idx !== -1 && (handler_element === document || handler_element === /** @type {any} */ window)) {
			event[event_symbol] = handler_element;
			return;
		}
		var handler_idx = path.indexOf(handler_element);
		if (handler_idx === -1) return;
		if (at_idx <= handler_idx) path_idx = at_idx;
	}
	current_target = /** @type {Element} */ (path[path_idx] || event.target);
	if (current_target === handler_element) return;
	define_property(event, "currentTarget", {
		configurable: true,
		get() {
			return current_target || owner_document;
		}
	});
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		/**
		* @type {unknown}
		*/
		var throw_error;
		/**
		* @type {unknown[]}
		*/
		var other_errors = [];
		while (current_target !== null) {
			if (current_target === handler_element) break;
			try {
				var delegated = current_target[event_symbol]?.[event_name];
				if (delegated != null && (!/** @type {any} */ current_target.disabled || event.target === current_target)) delegated.call(current_target, event);
			} catch (error) {
				if (throw_error) other_errors.push(error);
				else throw_error = error;
			}
			if (event.cancelBubble) {
				if (!was_stopped) event[propagation_stopped_at] = handler_element;
				break;
			}
			path_idx++;
			current_target = path_idx < path.length ? path[path_idx] /** @type {Element} */ : null;
		}
		if (throw_error) {
			for (let error of other_errors) queueMicrotask(() => {
				throw error;
			});
			throw throw_error;
		}
	} finally {
		current_target = null;
		event[event_symbol] = handler_element;
		delete event.currentTarget;
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var policy = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { 
/** @param {string} html */
createHTML: (html) => {
	return html;
} });
/** @param {string} html */
function create_trusted_html(html) {
	return policy?.createHTML(html) ?? html /** @type {string} */;
}
/**
* @param {string} html
*/
function create_fragment_from_html(html) {
	var elem = create_element("template");
	set_inner_html(elem, create_trusted_html(html.replaceAll("<!>", "<!---->")));
	return elem.content;
}
// node_modules/svelte/src/internal/client/dom/template.js
/** @import { Effect, EffectNodes, TemplateNode } from '#client' */
/** @import { TemplateStructure } from './types' */
/**
* @param {TemplateNode} start
* @param {TemplateNode | null} end
*/
function assign_nodes(start, end) {
	var effect = /** @type {Effect} */ (active_effect);
	if (effect.nodes === null) effect.nodes = {
		start,
		end,
		a: null,
		t: null
	};
}
/**
* @param {string} content
* @param {number} flags
* @returns {() => Node | Node[]}
*/
/*#__NO_SIDE_EFFECTS__*/
function from_html(content, flags) {
	var is_fragment = (flags & 1) !== 0;
	/** @type {Node} */
	var node;
	/**
	* Whether or not the first item is a text/element node. If not, we need to
	* create an additional comment node to act as `effect.nodes.start`
	*/
	var has_start = !content.startsWith("<!>");
	return () => {
		if (hydrating) {
			assign_nodes(hydrate_node, null);
			return hydrate_node;
		}
		if (node === void 0) {
			node = create_fragment_from_html(has_start ? content : "<!>" + content);
			if (!is_fragment) node = /** @type {TemplateNode} */ (/* @__PURE__ */ get_first_child(node));
		}
		var clone = /** @type {TemplateNode} */ (import_node(node, true));
		if (is_fragment) assign_nodes(/* @__PURE__ */ get_first_child(clone), get_last_child(clone));
		else assign_nodes(clone, clone);
		return clone;
	};
}
/**
* @param {string} content
* @param {number} flags
* @param {'svg' | 'math'} ns
* @returns {() => Node | Node[]}
*/
/*#__NO_SIDE_EFFECTS__*/
function from_namespace(content, flags, ns = "svg") {
	/**
	* Whether or not the first item is a text/element node. If not, we need to
	* create an additional comment node to act as `effect.nodes.start`
	*/
	var has_start = !content.startsWith("<!>");
	var is_fragment = (flags & 1) !== 0;
	var wrapped = `<${ns}>${has_start ? content : "<!>" + content}</${ns}>`;
	/** @type {Element | DocumentFragment} */
	var node;
	return () => {
		if (hydrating) {
			assign_nodes(hydrate_node, null);
			return hydrate_node;
		}
		if (!node) {
			var root = /** @type {Element} */ (/* @__PURE__ */ get_first_child(create_fragment_from_html(wrapped)));
			if (is_fragment) {
				node = create_fragment();
				while (/* @__PURE__ */ get_first_child(root)) append_child(
					node /** @type {TemplateNode} */,
					/* @__PURE__ */ get_first_child(root)
				);
			} else node = /** @type {Element} */ (/* @__PURE__ */ get_first_child(root));
		}
		var clone = /** @type {TemplateNode} */ (import_node(node, true));
		if (is_fragment) assign_nodes(/* @__PURE__ */ get_first_child(clone), get_last_child(clone));
		else assign_nodes(clone, clone);
		return clone;
	};
}
/**
* @param {string} content
* @param {number} flags
*/
/*#__NO_SIDE_EFFECTS__*/
function from_svg(content, flags) {
	return /* @__PURE__ */ from_namespace(content, flags, "svg");
}
/**
* Don't mark this as side-effect-free, hydration needs to walk all nodes
* @param {any} value
*/
function text(value = "") {
	if (!hydrating) {
		var t = create_text(value + "");
		assign_nodes(t, t);
		return t;
	}
	var node = hydrate_node;
	if (node_type(node) !== 3) {
		insert_before(node, node = create_hydration_text());
		set_hydrate_node(node);
	} else merge_text_nodes(
		node
		/** @type {Text} */
	);
	assign_nodes(node, node);
	return node;
}
/**
* @returns {TemplateNode | DocumentFragment}
*/
function comment() {
	if (hydrating) {
		assign_nodes(hydrate_node, null);
		return hydrate_node;
	}
	var frag = create_fragment();
	var start = create_comment("");
	var anchor = create_anchor();
	append_child(frag, start);
	append_child(frag, anchor);
	assign_nodes(start, anchor);
	return frag;
}
/**
* Assign the created (or in hydration mode, traversed) dom elements to the current block
* and insert the elements into the dom (in client mode).
* @param {Text | Comment | Element} anchor
* @param {DocumentFragment | Element} dom
*/
function append(anchor, dom) {
	if (hydrating) {
		var effect = /** @type {Effect & { nodes: EffectNodes }} */ (active_effect);
		if ((effect.f & 32768) === 0 || effect.nodes.end === null) effect.nodes.end = hydrate_node;
		hydrate_next();
		return;
	}
	if (anchor === null) return;
	insert_before(
		anchor /** @type {Node} */,
		dom
	);
}
// node_modules/svelte/src/internal/client/dom/blocks/boundary.js
/** @import { Effect, Source, TemplateNode, } from '#client' */
/**
* @typedef {{
* 	 onerror?: ((error: unknown, reset: () => void) => void) | null;
*   failed?: ((anchor: Node, error: () => unknown, reset: () => () => void) => void) | null;
*   pending?: ((anchor: Node) => void) | null;
* }} BoundaryProps
*/
var flags = EFFECT_TRANSPARENT | EFFECT_PRESERVED;
/**
* Whether a `<svelte:boundary>` was ever created (i.e. `boundary` was called). Until then every boundary is a
* root boundary created by `mount`/`hydrate` (which construct `Boundary` directly), which has neither `failed` nor
* `onerror`, so `Boundary#error` always rethrows and the error handling of `<svelte:boundary>` can be skipped.
* Since this is only assigned in `boundary`, bundlers treat it as `false` when that isn't bundled, and remove
* the error handling it guards from apps without `<svelte:boundary>`. It must be the first operand of those
* guards so that they can be folded away
*/
var boundaries_used = false;
var Boundary = class {
	/** @type {Boundary | null} */
	parent;
	is_pending = false;
	/**
	* API-level transformError transform function. Transforms errors before they reach the `failed` snippet.
	* Inherited from parent boundary, or defaults to identity.
	* @type {(error: unknown) => unknown}
	*/
	transform_error;
	/** @type {TemplateNode} */
	#anchor;
	/** @type {TemplateNode | null} */
	#hydrate_open = hydrating ? hydrate_node : null;
	/** @type {BoundaryProps} */
	#props;
	/** @type {((anchor: Node) => void)} */
	#children;
	/** @type {Effect} */
	#effect;
	/** @type {Effect | null} */
	#main_effect = null;
	/** @type {Effect | null} */
	#pending_effect = null;
	/** @type {Effect | null} */
	#failed_effect = null;
	/** @type {DocumentFragment | null} */
	#offscreen_fragment = null;
	/**
	* The number of pending async deriveds/expressions. Public so that `pending()` can
	* create the `effect_pending` source with the current count
	*/
	local_pending_count = 0;
	#pending_count_update_queued = false;
	/**
	* User effects created inside this boundary. They will run when the boundary is revealed
	* @type {Effect[]}
	*/
	#effects = [];
	/**
	* A source containing the number of pending async deriveds/expressions.
	* Only created if `$effect.pending()` is used inside the boundary,
	* otherwise updating the source results in needless `Batch.ensure()`
	* calls followed by no-op flushes. Created and cleared by `pending()` (outside the class, so
	* that `createSubscriber` is tree-shaken when `$effect.pending()` is unused)
	* @type {Source<number> | null}
	*/
	effect_pending = null;
	/**
	* Subscribes the current reaction to `effect_pending`. Created by `pending()` on first use
	* @type {(() => void) | null}
	*/
	effect_pending_subscriber = null;
	/**
	* @param {TemplateNode} node
	* @param {BoundaryProps} props
	* @param {((anchor: Node) => void)} children
	* @param {((error: unknown) => unknown) | undefined} [transform_error]
	*/
	constructor(node, props, children, transform_error) {
		this.#anchor = node;
		this.#props = props;
		this.#children = (anchor) => {
			var effect = /** @type {Effect} */ (active_effect);
			effect.b = this;
			effect.f |= 128;
			children(anchor);
		};
		this.parent = /** @type {Effect} */ active_effect.b;
		this.transform_error = transform_error ?? this.parent?.transform_error ?? ((e) => e);
		this.#effect = block(() => {
			if (hydrating) {
				const comment_data = read_hydration_instruction(
					this.#hydrate_open
					/** @type {TemplateNode} */
				);
				hydrate_next();
				if (comment_data.startsWith("[?")) {
					const serialized_error = JSON.parse(comment_data.slice(2));
					this.#hydrate_failed_content(serialized_error);
				} else this.#hydrate_resolved_content();
			} else this.#render();
		}, flags);
		if (hydrating) this.#anchor = hydrate_node;
	}
	#hydrate_resolved_content() {
		var was_hydrating = hydrating;
		try {
			this.#main_effect = branch(() => this.#children(this.#anchor));
		} catch (error) {
			if (was_hydrating) set_hydrating(true);
			this.error(error);
		}
	}
	/**
	* @param {unknown} error The deserialized error from the server's hydration comment
	*/
	#hydrate_failed_content(error) {
		const failed = this.#props.failed;
		const { reset, invoke_onerror } = this.#create_reset(error);
		queue_micro_task(invoke_onerror);
		if (!failed) return;
		this.#failed_effect = branch(() => {
			failed(this.#anchor, () => error, () => reset);
		});
	}
	/**
	* Creates the `reset` function for a failed boundary, along with a function
	* that invokes `onerror` with it (if provided)
	* @param {unknown} error
	* @returns {{ reset: () => void, invoke_onerror: () => void }}
	*/
	#create_reset(error) {
		var did_reset = false;
		var calling_on_error = false;
		const reset = () => {
			if (this.#is_destroyed()) return;
			if (did_reset) {
				svelte_boundary_reset_noop();
				return;
			}
			did_reset = true;
			if (calling_on_error) svelte_boundary_reset_onerror();
			if (this.#failed_effect !== null) pause_effect(this.#failed_effect, () => {
				this.#failed_effect = null;
			});
			this.#run(() => {
				this.#render();
			});
		};
		const invoke_onerror = () => {
			if (this.#is_destroyed()) return;
			try {
				calling_on_error = true;
				this.#props.onerror?.(error, reset);
				calling_on_error = false;
			} catch (err) {
				invoke_error_boundary(err, this.#effect && this.#effect.parent);
			}
		};
		return {
			reset,
			invoke_onerror
		};
	}
	#is_destroyed() {
		return (this.#effect.f & (DESTROYED | DESTROYING)) !== 0;
	}
	#hydrate_pending_content() {
		this.#props.pending;
	}
	#render() {
		try {
			this.local_pending_count = 0;
			this.#main_effect = branch(() => {
				this.#children(this.#anchor);
			});
			Batch.ensure();
		} catch (error) {
			this.error(error);
		}
	}
	/**
	* Defer an effect inside a pending boundary until the boundary resolves
	* @param {Effect} effect
	*/
	defer_effect(effect) {
		this.#effects.push(effect);
	}
	/**
	* @template T
	* @param {() => T} fn
	*/
	#run(fn) {
		var previous_effect = active_effect;
		var previous_reaction = active_reaction;
		var previous_ctx = component_context;
		set_active_effect(this.#effect);
		set_active_reaction(this.#effect);
		set_component_context(this.#effect.ctx);
		try {
			return Batch.ensure().with_view(fn);
		} finally {
			set_active_effect(previous_effect);
			set_active_reaction(previous_reaction);
			set_component_context(previous_ctx);
		}
	}
	/**
	* @param {Batch} batch
	*/
	is_ready(batch) {
		return batch.is_boundary_ready(
			this.#main_effect
			/** @type {Effect} */
		);
	}
	reveal() {
		this.is_pending = false;
		if (this.#pending_effect) pause_effect(this.#pending_effect, () => {
			this.#pending_effect = null;
		});
		if (this.#offscreen_fragment) {
			insert_before(this.#anchor, this.#offscreen_fragment);
			this.#offscreen_fragment = null;
		}
	}
	/**
	* @param {Effect[]} queue
	*/
	queue_effects(queue) {
		for (const effect of this.#effects) {
			set_signal_status(effect, DIRTY);
			queue.push(effect);
		}
		this.#effects.length = 0;
	}
	/**
	* Update the source that powers `$effect.pending()` inside this boundary.
	* Do not call from inside the class
	* @param {1 | -1} d
	*/
	update_effect_pending(d) {}
	/** @param {unknown} error */
	error(error) {
		if (error === HYDRATION_ERROR) throw error;
		if (!boundaries_used || !this.#props.onerror && !this.#props.failed) throw error;
		this.#handle_error(error);
	}
	/**
	* @param {unknown} error
	*/
	#handle_error(error) {
		if (!boundaries_used) return;
		if (this.#main_effect) {
			destroy_effect(this.#main_effect);
			this.#main_effect = null;
		}
		if (this.#pending_effect) {
			destroy_effect(this.#pending_effect);
			this.#pending_effect = null;
		}
		if (this.#failed_effect) {
			destroy_effect(this.#failed_effect);
			this.#failed_effect = null;
		}
		if (hydrating) {
			set_hydrate_node(
				this.#hydrate_open
				/** @type {TemplateNode} */
			);
			next();
			set_hydrate_node(skip_nodes());
		}
		let failed = this.#props.failed;
		/** @param {unknown} transformed_error */
		const handle_error_result = (transformed_error) => {
			if (this.#is_destroyed()) return;
			const { reset, invoke_onerror } = this.#create_reset(transformed_error);
			invoke_onerror();
			if (failed && !this.#is_destroyed()) this.#failed_effect = this.#run(() => {
				try {
					return branch(() => {
						var effect = /** @type {Effect} */ (active_effect);
						effect.b = this;
						effect.f |= 128;
						failed(this.#anchor, () => transformed_error, () => reset);
					});
				} catch (error) {
					invoke_error_boundary(
						error /** @type {Effect} */,
						this.#effect.parent
					);
					return null;
				}
			});
		};
		queue_micro_task(() => {
			if (this.#is_destroyed()) return;
			/** @type {unknown} */
			var result;
			try {
				result = this.transform_error(error);
			} catch (e) {
				invoke_error_boundary(e, this.#effect && this.#effect.parent);
				return;
			}
			if (result !== null && typeof result === "object" && typeof /** @type {any} */ result.then === "function")
 /** @type {any} */ result.then(
				handle_error_result,
				/** @param {unknown} e */
				(e) => invoke_error_boundary(e, this.#effect && this.#effect.parent)
			);
			else handle_error_result(result);
		});
	}
};
/**
* @param {Element} text
* @param {string} value
* @returns {void}
*/
function set_text(text, value) {
	var str = value == null ? "" : typeof value === "object" ? `${value}` : value;
	if (str !== /** @type {any} */ (text[TEXT_CACHE] ??= get_node_value(text))) {
		/** @type {any} */ text[TEXT_CACHE] = str;
		set_node_value(text, `${str}`);
	}
}
/**
* Mounts a component to the given target and returns the exports and potentially the props (if compiled with `accessors: true`) of the component.
* Transitions will play during the initial render unless the `intro` option is set to `false`.
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template [Renderer=undefined]
* @param {ComponentType<SvelteComponent<Props>> | Component<Props, Exports, any>} component
* @param {MountOptions<Props, Renderer>} options
* @returns {Exports}
*/
function mount(component, options) {
	return _mount(component, options);
}
/**
* Hydrates a component on the given target and returns the exports and potentially the props (if compiled with `accessors: true`) of the component.
* Transitions will not play during hydration unless the `intro` option is set to `true`.
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template [Renderer=undefined]
* @param {ComponentType<SvelteComponent<Props>> | Component<Props, Exports, any>} component
* @param {Pick<MountOptions, 'target' | 'events' | 'context' | 'transformError'> &
*   { intro?: boolean; recover?: boolean } & ({} extends Props ? { props?: Props } : { props: Props })} options
* @returns {Exports}
*/
function hydrate(component, options) {
	options.intro = options.intro ?? false;
	const target = options.target;
	const was_hydrating = hydrating;
	const previous_hydrate_node = hydrate_node;
	try {
		var anchor = /* @__PURE__ */ get_first_child(target);
		while (anchor && (node_type(anchor) !== 8 || get_node_value(anchor) !== "[")) anchor = /* @__PURE__ */ get_next_sibling(anchor);
		if (!anchor) throw HYDRATION_ERROR;
		set_hydrating(true);
		set_hydrate_node(
			anchor
			/** @type {Comment} */
		);
		const instance = _mount(component, {
			...options,
			anchor
		});
		set_hydrating(false);
		return instance /**  @type {Exports} */;
	} catch (error) {
		if (error instanceof Error && error.message.split("\n").some((line) => line.startsWith("https://svelte.dev/e/"))) throw error;
		if (error !== HYDRATION_ERROR) console.warn("Failed to hydrate: ", error);
		if (options.recover === false) hydration_failed();
		clear_text_content(target);
		set_hydrating(false);
		return mount(component, options);
	} finally {
		set_hydrating(was_hydrating);
		set_hydrate_node(previous_hydrate_node);
	}
}
/**
* @template {Record<string, any>} Exports
* @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
* @param {MountOptions<any, any> & { renderer?: Renderer }} options
* @returns {Exports}
*/
function _mount(Component, options) {
	var was_hydrating_data = hydrating_data;
	set_hydrating_data(false);
	try {
		return _mount_inner(Component, options);
	} finally {
		set_hydrating_data(was_hydrating_data);
	}
}
/**
* @template {Record<string, any>} Exports
* @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
* @param {MountOptions<any, any> & { renderer?: Renderer }} options
* @returns {Exports}
*/
function _mount_inner(Component, { target, anchor, props = {}, events, context, intro = true, transformError, renderer }) {
	/** @type {Exports} */
	var component = void 0;
	var unmount = component_root(() => {
		var anchor_node = anchor ?? /** @type {Text} */ append_child(
			target,
			create_anchor()
			/** @type {Node} */
		);
		new Boundary(
			anchor_node,
			{ pending: () => {} },
			(anchor_node) => {
				push({});
				var ctx = /** @type {ComponentContext} */ (component_context);
				if (context) ctx.c = context;
				if (events)
 /** @type {any} */ props.$$events = events;
				if (hydrating) assign_nodes(
					anchor_node,
					null
					/** @type {TemplateNode} */
				);
				component = Component(anchor_node, props) || mark_as_component();
				if (hydrating) {
					/** @type {Effect & { nodes: EffectNodes }} */ active_effect.nodes.end = hydrate_node;
					if (hydrate_node === null || node_type(hydrate_node) !== 8 || get_node_value(hydrate_node) !== "]") {
						hydration_mismatch();
						throw HYDRATION_ERROR;
					}
				}
				pop();
			},
			transformError
			/** @type {TemplateNode} */
		);
		var stop_listening = renderer ? null : listen_to_delegated_events(
			target
			/** @type {EventTarget} */
		);
		return () => {
			stop_listening?.();
			if (anchor_node !== anchor) {
				var parent = get_parent_node(
					anchor_node
					/** @type {Node} */
				);
				if (parent) remove_child(
					parent /** @type {ChildNode} */,
					anchor_node
				);
			}
		};
	});
	mounted_components.set(component, unmount);
	return component;
}
/**
* References of the components that were mounted or hydrated.
* Uses a `WeakMap` to avoid memory leaks.
*/
var mounted_components = /* @__PURE__ */ new WeakMap();
/**
* Unmounts a component that was previously mounted using `mount` or `hydrate`.
*
* Since 5.13.0, if `options.outro` is `true`, [transitions](https://svelte.dev/docs/svelte/transition) will play before the component is removed from the DOM.
*
* Returns a `Promise` that resolves after transitions have completed if `options.outro` is true, or immediately otherwise (prior to 5.13.0, returns `void`).
*
* ```js
* import { mount, unmount } from 'svelte';
* import App from './App.svelte';
*
* const app = mount(App, { target: document.body });
*
* // later...
* unmount(app, { outro: true });
* ```
* @param {Record<string, any>} component
* @param {{ outro?: boolean }} [options]
* @returns {Promise<void>}
*/
function unmount(component, options) {
	const fn = mounted_components.get(component);
	if (fn) {
		mounted_components.delete(component);
		return fn(options);
	}
	return Promise.resolve();
}
// node_modules/svelte/src/internal/client/dom/blocks/branches.js
/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Batch } from '../../reactivity/batch.js' */
/**
* @typedef {{ effect: Effect, fragment: DocumentFragment }} Branch
*/
/**
* @template Key
*/
var BranchManager = class {
	/** @type {TemplateNode} */
	anchor;
	/** @type {Map<Batch, Key>} */
	#batches = /* @__PURE__ */ new Map();
	/**
	* Map of keys to effects that are currently rendered in the DOM.
	* These effects are visible and actively part of the document tree.
	* Example:
	* ```
	* {#if condition}
	* 	foo
	* {:else}
	* 	bar
	* {/if}
	* ```
	* Can result in the entries `true->Effect` and `false->Effect`
	* @type {Map<Key, Effect>}
	*/
	#onscreen = /* @__PURE__ */ new Map();
	/**
	* Similar to #onscreen with respect to the keys, but contains branches that are not yet
	* in the DOM, because their insertion is deferred.
	* @type {Map<Key, Branch>}
	*/
	#offscreen = /* @__PURE__ */ new Map();
	/**
	* Keys of effects that are currently outroing
	* @type {Set<Key>}
	*/
	#outroing = /* @__PURE__ */ new Set();
	/**
	* Whether to pause (i.e. outro) on change, or destroy immediately.
	* This is necessary for `<svelte:element>`
	*/
	#transition = true;
	/**
	* The renderer that was active when this BranchManager was created.
	* Needed so that #commit can push the correct renderer when doing DOM operations
	* outside of an effect context (e.g. as a batch commit callback).
	* @type {Renderer | null}
	*/
	#renderer = null;
	/** @type {((batch: Batch) => void) | null} */
	#oncommit = null;
	/**
	* @param {TemplateNode} anchor
	* @param {boolean} transition
	*/
	constructor(anchor, transition = true) {
		this.anchor = anchor;
		this.#transition = transition;
		this.#renderer = current_renderer;
	}
	/**
	* @param {Effect | null} block The controlling block for deferred commits
	* @param {Batch} batch
	*/
	#commit(block, batch) {
		if (!this.#batches.has(batch)) return;
		if (block && batch.is_skipped(block)) {
			set_signal_status(block, DIRTY);
			this.#discard(batch);
			return;
		}
		var key = /** @type {Key} */ (this.#batches.get(batch));
		var onscreen = this.#onscreen.get(key);
		if (onscreen) {
			resume_effect(onscreen);
			this.#outroing.delete(key);
		} else {
			var offscreen = this.#offscreen.get(key);
			if (offscreen) {
				this.#onscreen.set(key, offscreen.effect);
				this.#offscreen.delete(key);
				remove_node(
					get_last_child(offscreen.fragment)
					/** @type {ChildNode} */
				);
				insert_before(this.anchor, offscreen.fragment);
				onscreen = offscreen.effect;
				onscreen.f &= ~EFFECT_OFFSCREEN;
				resume_effect(onscreen);
			}
		}
		this.#discard(batch);
		for (const [k, effect] of this.#onscreen) {
			if (k === key || this.#outroing.has(k)) continue;
			const on_destroy = () => {
				if (Array.from(this.#batches.values()).includes(k)) {
					var fragment = create_fragment();
					move_effect(effect, fragment);
					effect.f |= EFFECT_OFFSCREEN;
					resume_effect(effect);
					append_child(fragment, create_anchor());
					this.#offscreen.set(k, {
						effect,
						fragment
					});
				} else destroy_effect(effect);
				this.#outroing.delete(k);
				this.#onscreen.delete(k);
			};
			if (this.#transition || !onscreen) {
				this.#outroing.add(k);
				pause_effect(effect, on_destroy, false);
			} else on_destroy();
		}
	}
	/**
	* @param {Batch} batch
	*/
	#discard = (batch) => {
		for (const b of this.#batches.keys()) if (b === batch || !b.linked) this.#batches.delete(b);
		const keys = Array.from(this.#batches.values());
		for (const [k, branch] of this.#offscreen) if (!keys.includes(k)) {
			destroy_effect(branch.effect);
			this.#offscreen.delete(k);
		}
	};
	/**
	*
	* @param {any} key
	* @param {null | ((target: TemplateNode) => void)} fn
	*/
	ensure(key, fn) {
		var batch = /** @type {Batch} */ (current_batch);
		var defer = should_defer_append();
		if (fn && !this.#onscreen.has(key) && !this.#offscreen.has(key)) {
			if (defer) {
				var fragment = create_fragment();
				var target = create_anchor();
				append_child(fragment, target);
				var effect = branch(() => fn(target));
				effect.f |= EFFECT_OFFSCREEN;
				batch.unskip_new_effect(effect);
				this.#offscreen.set(key, {
					effect,
					fragment
				});
			} else this.#onscreen.set(key, branch(() => fn(this.anchor)));
		}
		this.#batches.set(batch, key);
		if (hydrating) this.anchor = hydrate_node;
		if (defer || false) {
			for (const [k, effect] of this.#onscreen) if (k === key) batch.unskip_effect(effect);
			else batch.skip_effect(effect);
			for (const [k, branch] of this.#offscreen) if (k === key) batch.unskip_effect(branch.effect);
			else batch.skip_effect(branch.effect);
			this.#oncommit ??= this.#commit.bind(this, active_effect);
			batch.oncommit(this.#oncommit);
			batch.ondiscard(this.#discard);
		} else {
			this.#commit(null, batch);
			if (batch !== null && batch.has_skipped_branches) {
				var selected = this.#onscreen.get(key);
				if (selected !== void 0) batch.unskip_effect(selected);
			}
		}
	}
};
// node_modules/svelte/src/internal/client/dom/blocks/if.js
/** @import { TemplateNode } from '#client' */
/**
* @param {TemplateNode} node
* @param {(branch: (fn: (anchor: Node) => void, key?: number | false) => void) => void} fn
* @param {boolean} [elseif] True if this is an `{:else if ...}` block rather than an `{#if ...}`, as that affects which transitions are considered 'local'
* @returns {void}
*/
function if_block(node, fn, elseif = false) {
	/** @type {TemplateNode | undefined} */
	var marker;
	if (hydrating) {
		marker = hydrate_node;
		hydrate_next();
	}
	var branches = new BranchManager(node);
	/**
	* @param {number | false} key
	* @param {null | ((anchor: Node) => void)} fn
	*/
	function update_branch(key, fn) {
		if (hydrating) {
			var data = read_hydration_instruction(
				marker
				/** @type {TemplateNode} */
			);
			if (key !== parseInt(data.substring(1))) {
				var anchor = skip_nodes();
				set_hydrate_node(anchor);
				branches.anchor = anchor;
				set_hydrating(false);
				branches.ensure(key, fn);
				set_hydrating(true);
				return;
			}
		}
		branches.ensure(key, fn);
	}
	block(() => {
		var has_branch = false;
		fn((fn, key = 0) => {
			has_branch = true;
			update_branch(key, fn);
		});
		if (!has_branch) update_branch(-1, null);
	}, elseif ? EFFECT_TRANSPARENT : 0);
}
// node_modules/svelte/src/internal/shared/attributes.js
/**
* Preserve Svelte's historical handling of falsy values at the top level.
* TODO Svelte 6 revisit this, and likely turn all falsy values into the empty string
* @param {any} value
*/
function clsx(value) {
	return typeof value === "object" ? merge_classes(value) : value ?? "";
}
var whitespace = /[ \t\n\r\f\v\u00a0\ufeff]+/;
/**
* Like clsx, but `false` can remove classes added earlier, even across nested arrays.
* Index occurrences so each token is added and removed at most once, rather than
* scanning the accumulated string for every removal (including repeated misses).
* @param {any} value
* @returns {string}
*/
function merge_classes(value) {
	/** @type {string[]} */
	var parts = [];
	/** @type {Map<string, number[]>} */
	var classes = /* @__PURE__ */ new Map();
	/** @param {string} part */
	function append(part) {
		var index = parts.length;
		parts.push(part);
		if (!whitespace.test(part)) {
			var occurrences = classes.get(part);
			if (occurrences) occurrences.push(index);
			else classes.set(part, [index]);
		}
	}
	function pop() {
		parts.pop();
		while (parts[parts.length - 1] === "") parts.pop();
	}
	/** @param {any} value */
	function visit(value) {
		if (!value) return;
		if (typeof value === "string" || typeof value === "number") {
			if (parts.length) append(" ");
			for (var part of ("" + value).match(/[^ \t\n\r\f\v\u00a0\ufeff]+|[ \t\n\r\f\v\u00a0\ufeff]/g) || []) append(part);
		} else if (is_array(value)) for (var i = 0; i < value.length; i++) visit(value[i]);
		else if (typeof value === "object") for (var key in value) {
			var enabled = value[key];
			if (enabled && key) visit(key);
			else if (enabled === false) for (var name of key.split(whitespace)) {
				var occurrences = classes.get(name);
				if (!occurrences) continue;
				classes.delete(name);
				for (var index of occurrences) if (index < parts.length - 2) parts[index] = parts[index + 1] = "";
				else {
					pop();
					pop();
				}
			}
		}
	}
	visit(value);
	return parts.join("");
}
/**
* @param {string} classname
* @param {string} key
*/
function remove_class(classname, key) {
	var a = 0;
	while ((a = classname.indexOf(key, a)) >= 0) {
		var b = a + key.length;
		if ((a === 0 || whitespace.test(classname[a - 1])) && (b === classname.length || whitespace.test(classname[b]))) {
			if (b === classname.length) return classname.substring(0, a - 1);
			classname = classname.substring(0, a) + classname.substring(b + 1);
		} else a = b;
	}
	return classname;
}
/**
* @param {any} value
* @param {string | null} [hash]
* @param {Record<string, boolean>} [directives]
* @returns {string | null}
*/
function to_class(value, hash, directives) {
	var classname = value == null ? "" : "" + value;
	if (hash) classname = classname ? classname + " " + hash : hash;
	if (directives) {
		for (var key of Object.keys(directives)) if (directives[key]) classname = classname ? classname + " " + key : key;
		else if (classname.length) classname = remove_class(classname, key);
	}
	return classname === "" ? null : classname;
}
/**
*
* @param {Record<string,any>} styles
* @param {boolean} important
*/
function append_styles(styles, important = false) {
	var separator = important ? " !important;" : ";";
	var css = "";
	for (var key of Object.keys(styles)) {
		var value = styles[key];
		if (value != null && value !== "") css += " " + key + ": " + value + separator;
	}
	return css;
}
/**
* @param {string} name
* @returns {string}
*/
function to_css_name(name) {
	if (name[0] !== "-" || name[1] !== "-") return name.toLowerCase();
	return name;
}
/**
* @param {any} value
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [styles]
* @returns {string | null}
*/
function to_style(value, styles) {
	if (styles) {
		var new_style = "";
		/** @type {Record<string,any> | undefined} */
		var normal_styles;
		/** @type {Record<string,any> | undefined} */
		var important_styles;
		if (Array.isArray(styles)) {
			normal_styles = styles[0];
			important_styles = styles[1];
		} else normal_styles = styles;
		if (value) {
			value = String(value).trim();
			/** @type {boolean | '"' | "'"} */
			var in_str = false;
			var in_apo = 0;
			var reserved_names = [];
			if (normal_styles) reserved_names.push(...Object.keys(normal_styles).map(to_css_name));
			if (important_styles) reserved_names.push(...Object.keys(important_styles).map(to_css_name));
			var start_index = 0;
			var property = "";
			var name = null;
			const len = value.length;
			for (var i = 0; i <= len; i++) {
				var c = value[i];
				if (in_str) {
					if (in_str === c) in_str = false;
				} else if (c === "/" && value[i + 1] === "*") {
					var end = value.indexOf("*/", i + 2);
					if (end === -1) break;
					property += value.slice(start_index, i);
					i = end + 1;
					start_index = i + 1;
				} else if (c === "\"" || c === "'") in_str = c;
				else if (c === "(") in_apo++;
				else if (c === ")") in_apo--;
				else if (in_apo === 0) {
					if (c === ":" && name === null) name = to_css_name((property + value.slice(start_index, i)).trim());
					else if (c === ";" || i === len) {
						if (name !== null && !reserved_names.includes(name)) {
							property += value.slice(start_index, i);
							new_style += " " + property.trim() + ";";
						}
						start_index = i + 1;
						property = "";
						name = null;
					}
				}
			}
		}
		if (normal_styles) new_style += append_styles(normal_styles);
		if (important_styles) new_style += append_styles(important_styles, true);
		new_style = new_style.trim();
		return new_style === "" ? null : new_style;
	}
	return value == null ? null : String(value);
}
// node_modules/svelte/src/internal/client/dom/blocks/each.js
/** @import { EachItem, EachOutroGroup, EachState, Effect, EffectNodes, MaybeSource, TemplateNode } from '#client' */
/** @import { Batch } from '../../reactivity/batch.js'; */
/**
* @param {any} _
* @param {number} i
*/
function index(_, i) {
	return i;
}
/**
* Pause multiple effects simultaneously, and coordinate their
* subsequent destruction. Used in each blocks
* @param {EachState} state
* @param {Effect[]} to_destroy
* @param {null | Node} controlled_anchor
*/
function pause_effects(state, to_destroy, controlled_anchor) {
	/** @type {Effect[]} */
	var done = [];
	var length = to_destroy.length;
	/** @type {EachOutroGroup} */
	var group;
	for (var i = 0; i < length; i++) {
		let effect = to_destroy[i];
		pause_effect(effect, () => {
			if (group) {
				group.pending.delete(effect);
				group.done.add(effect);
				if (group.pending.size === 0) {
					var groups = /** @type {Set<EachOutroGroup>} */ (state.outrogroups);
					destroy_effects(state, array_from(group.done));
					groups.delete(group);
					if (groups.size === 0) state.outrogroups = null;
				}
			} else done.push(effect);
		}, false);
	}
	if (done.length === length) {
		var fast_path = controlled_anchor !== null && state.pending.size === 0;
		if (fast_path) {
			var anchor = /** @type {Element} */ (controlled_anchor);
			var parent_node = /** @type {Element} */ (get_parent_node(anchor));
			clear_text_content(parent_node);
			append_child(parent_node, anchor);
			state.items.clear();
		}
		destroy_effects(state, to_destroy, !fast_path);
	} else {
		group = {
			pending: new Set(to_destroy),
			done: new Set(done)
		};
		for (const effect of done) group.pending.delete(effect);
		(state.outrogroups ??= /* @__PURE__ */ new Set()).add(group);
	}
}
/**
* @param {EachState} state
* @returns {Set<Effect>}
*/
function selected_effects(state) {
	var selected = /* @__PURE__ */ new Set();
	for (const keys of state.pending.values()) for (const key of keys) selected.add(
		/** @type {EachItem} */
		state.items.get(key).e
	);
	return selected;
}
/**
* @param {EachState} state
* @param {Effect[]} to_destroy
* @param {boolean} remove_dom
*/
function destroy_effects(state, to_destroy, remove_dom = true) {
	var preserved_effects = state.pending.size > 0 ? selected_effects(state) : void 0;
	for (var i = 0; i < to_destroy.length; i++) {
		var e = to_destroy[i];
		if (preserved_effects?.has(e)) {
			e.f |= EFFECT_OFFSCREEN;
			move_effect(e, create_fragment());
			resume_effect(e);
			if (e !== state.effect.last) {
				link(state, e.prev, e.next);
				link(state, state.effect.last, e);
				link(state, e, null);
			}
		} else destroy_effect(to_destroy[i], remove_dom);
	}
}
/**
* Whether the item is outroing, i.e. `pause_effects` destroys it (or keeps it offscreen) once its outro is done
* @param {EachState} state
* @param {Effect} effect
*/
function is_outroing(state, effect) {
	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) if (group.pending.has(effect) || group.done.has(effect)) return true;
	}
	return false;
}
/** @type {WeakMap<WeakKey, TemplateNode>} */
var offscreen_anchors = /* @__PURE__ */ new WeakMap();
var dom_weak_key = {};
/**
* Returns an anchor node suitable for offscreen rendering.
* When a custom renderer is active, the anchor must have a parent
* (so that `getParent()` works), so we place the text node inside
* a fragment. The result is cached just like the non-renderer path.
* @returns {TemplateNode}
*/
function get_offscreen_anchor() {
	var cached = offscreen_anchors.get(current_renderer ?? dom_weak_key);
	if (cached) return cached;
	var offscreen_anchor = create_anchor();
	if (current_renderer) append_child(create_fragment(), offscreen_anchor);
	offscreen_anchors.set(current_renderer ?? dom_weak_key, offscreen_anchor);
	return offscreen_anchor;
}
/**
* @template V
* @param {Element | Comment} node The next sibling node, or the parent node if this is a 'controlled' block
* @param {number} flags
* @param {() => V[]} get_collection
* @param {(value: V, index: number) => any} get_key
* @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>) => void} render_fn
* @param {null | ((anchor: Node) => void)} fallback_fn
* @returns {void}
*/
function each(node, flags, get_collection, get_key, render_fn, fallback_fn = null) {
	var anchor = node;
	/** @type {Map<any, EachItem>} */
	var items = /* @__PURE__ */ new Map();
	if ((flags & 4) !== 0) {
		var parent_node = /** @type {Element} */ (node);
		anchor = hydrating ? set_hydrate_node(/* @__PURE__ */ get_first_child(parent_node)) /** @type {Text} */ : append_child(parent_node, create_anchor());
	}
	if (hydrating) hydrate_next();
	/** @type {Effect | null} */
	var fallback = null;
	var each_array = /* @__PURE__ */ derived_safe_equal(() => {
		var collection = get_collection();
		return is_array(collection) ? collection : collection == null ? [] : array_from(collection) /** @type {V[]} */;
	});
	/** @type {Map<Batch, Set<any>>} */
	var pending = /* @__PURE__ */ new Map();
	var runs = 0;
	/**
	* @param {Batch} batch
	*/
	function commit(batch) {
		if ((state.effect.f & 16384) !== 0) return;
		state.pending.delete(batch);
		if (runs === 1) return;
		var array = get$1(each_array);
		state.fallback = fallback;
		reconcile(state, array, anchor, flags, get_key);
		if (fallback !== null) {
			if (array.length === 0) {
				if ((fallback.f & 268435456) === 0) resume_effect(fallback);
				else {
					fallback.f ^= EFFECT_OFFSCREEN;
					move(fallback, null, anchor);
				}
			} else pause_effect(fallback, () => {
				fallback = null;
			});
		}
		destroy_unselected();
	}
	/**
	* @param {Batch} batch
	*/
	function discard(batch) {
		state.pending.delete(batch);
		if ((state.effect.f & 16384) === 0) destroy_unselected();
	}
	/**
	* Destroys the offscreen items that no pending batch selects anymore. Offscreen items only exist
	* for the batches that select them: they were created in their view, or kept for them when a
	* commit removed them (see `destroy_effects`). A batch stops selecting an item when it's discarded,
	* or when its block runs again without it. `reconcile` leaves offscreen items alone.
	*/
	function destroy_unselected() {
		/** @type {Set<Effect> | undefined} */
		var selected;
		var effect = state.effect.last;
		while (effect !== null) {
			var prev = effect.prev;
			if ((effect.f & 32) !== 0 && effect !== fallback) {
				if ((effect.f & 268435456) === 0) break;
				selected ??= selected_effects(state);
				if (!selected.has(effect) && !is_outroing(state, effect)) destroy_effect(effect);
			}
			effect = prev;
		}
	}
	/** @type {EachState} */
	var state = {
		effect: block(() => {
			var first_run = ++runs === 1;
			var array = /** @type {V[]} */ (get$1(each_array));
			var length = array.length;
			/** `true` if there was a hydration mismatch. Needs to be a `let` or else it isn't treeshaken out */
			let mismatch = false;
			if (hydrating) {
				if (read_hydration_instruction(anchor) === "[!" !== (length === 0)) {
					anchor = skip_nodes();
					set_hydrate_node(anchor);
					set_hydrating(false);
					mismatch = true;
				}
			}
			var keys = /* @__PURE__ */ new Set();
			var batch = /** @type {Batch} */ (current_batch);
			var defer = should_defer_append() || false;
			for (var index = 0; index < length; index += 1) {
				if (hydrating && node_type(hydrate_node) === 8 && get_node_value(hydrate_node) === "]") {
					anchor = /** @type {Comment} */ (hydrate_node);
					mismatch = true;
					set_hydrating(false);
				}
				var value = array[index];
				var key = get_key(value, index);
				var item = first_run ? null : items.get(key);
				if (item) {
					if (item.v) internal_set(item.v, value);
					if (item.i) internal_set(item.i, index);
					if (defer) batch.unskip_effect(item.e);
				} else {
					item = create_item(items, first_run ? anchor : get_offscreen_anchor(), value, key, index, render_fn, flags, get_collection);
					if (!first_run) item.e.f |= EFFECT_OFFSCREEN;
					if (defer) batch.unskip_new_effect(item.e);
					items.set(key, item);
				}
				keys.add(key);
			}
			if (length === 0 && fallback_fn && !fallback) {
				if (first_run) fallback = branch(() => fallback_fn(anchor));
				else {
					fallback = branch(() => fallback_fn(get_offscreen_anchor()));
					fallback.f |= EFFECT_OFFSCREEN;
					if (defer) batch.unskip_new_effect(fallback);
				}
			}
			if (defer && fallback !== null) {
				if (length === 0) batch.unskip_effect(fallback);
				else batch.skip_effect(fallback);
			}
			if (length > keys.size) each_key_duplicate({
				a: "",
				b: "",
				value: ""
			});
			if (hydrating && length > 0) set_hydrate_node(skip_nodes());
			if (!first_run || defer) {
				pending.set(batch, keys);
				if (defer) {
					if (items.size !== keys.size) {
						for (const [key, item] of items) if (!keys.has(key)) batch.skip_effect(item.e);
					}
					batch.oncommit(commit);
					batch.ondiscard(discard);
				} else {
					commit(batch);
					if (batch !== null && batch.has_skipped_branches) {
						for (const key of keys) {
							var selected = items.get(key);
							if (selected !== void 0) batch.unskip_effect(selected.e);
						}
						if (length === 0 && fallback !== null) batch.unskip_effect(fallback);
					}
				}
			}
			if (mismatch) set_hydrating(true);
			get$1(each_array);
		}),
		flags,
		items,
		pending,
		outrogroups: null,
		fallback
	};
	if (hydrating) anchor = hydrate_node;
}
/**
* Skip past any non-branch effects (which could be created with `createSubscriber`, for example) to find the next branch effect
* @param {Effect | null} effect
* @returns {Effect | null}
*/
function skip_to_branch(effect) {
	while (effect !== null && (effect.f & 32) === 0) effect = effect.next;
	return effect;
}
/**
* Add, remove, or reorder items output by an each block as its input changes
* @template V
* @param {EachState} state
* @param {Array<V>} array
* @param {Element | Comment | Text} anchor
* @param {number} flags
* @param {(value: V, index: number) => any} get_key
* @returns {void}
*/
function reconcile(state, array, anchor, flags, get_key) {
	var is_animated = (flags & 8) !== 0;
	var length = array.length;
	var items = state.items;
	var current = skip_to_branch(state.effect.first);
	/** @type {undefined | Set<Effect>} */
	var seen;
	/** @type {Effect | null} */
	var prev = null;
	/** @type {undefined | Set<Effect>} */
	var to_animate;
	/** @type {Effect[]} */
	var matched = [];
	/** @type {Effect[]} */
	var stashed = [];
	/** @type {V} */
	var value;
	/** @type {any} */
	var key;
	/** @type {Effect | undefined} */
	var effect;
	/** @type {number} */
	var i;
	if (is_animated) for (i = 0; i < length; i += 1) {
		value = array[i];
		key = get_key(value, i);
		effect = /** @type {EachItem} */ items.get(key).e;
		if ((effect.f & 268435456) === 0) {
			effect.nodes?.a?.measure();
			(to_animate ??= /* @__PURE__ */ new Set()).add(effect);
		}
	}
	for (i = 0; i < length; i += 1) {
		value = array[i];
		key = get_key(value, i);
		effect = /** @type {EachItem} */ items.get(key).e;
		if (state.outrogroups !== null) for (const group of state.outrogroups) {
			group.pending.delete(effect);
			group.done.delete(effect);
		}
		if ((effect.f & 8192) !== 0) {
			resume_effect(effect);
			if (is_animated) {
				effect.nodes?.a?.unfix();
				(to_animate ??= /* @__PURE__ */ new Set()).delete(effect);
			}
		}
		if ((effect.f & 268435456) !== 0) {
			effect.f ^= EFFECT_OFFSCREEN;
			if (is_animated) effect.nodes?.a?.unfix();
			if (effect === current) {
				move(effect, null, anchor);
				resume_effect(effect);
			} else {
				var next = prev ? prev.next : current;
				if (effect === state.effect.last) state.effect.last = effect.prev;
				if (effect.prev) effect.prev.next = effect.next;
				if (effect.next) effect.next.prev = effect.prev;
				link(state, prev, effect);
				link(state, effect, next);
				move(effect, next, anchor);
				resume_effect(effect);
				prev = effect;
				matched = [];
				stashed = [];
				current = skip_to_branch(prev.next);
				continue;
			}
		}
		if (effect !== current) {
			if (seen !== void 0 && seen.has(effect)) {
				if (matched.length < stashed.length) {
					var start = stashed[0];
					var j;
					prev = start.prev;
					var a = matched[0];
					var b = matched[matched.length - 1];
					for (j = 0; j < matched.length; j += 1) move(matched[j], start, anchor);
					for (j = 0; j < stashed.length; j += 1) seen.delete(stashed[j]);
					link(state, a.prev, b.next);
					link(state, prev, a);
					link(state, b, start);
					current = start;
					prev = b;
					i -= 1;
					matched = [];
					stashed = [];
				} else {
					seen.delete(effect);
					move(effect, current, anchor);
					link(state, effect.prev, effect.next);
					link(state, effect, prev === null ? state.effect.first : prev.next);
					link(state, prev, effect);
					prev = effect;
				}
				continue;
			}
			matched = [];
			stashed = [];
			while (current !== null && current !== effect) {
				(seen ??= /* @__PURE__ */ new Set()).add(current);
				stashed.push(current);
				current = skip_to_branch(current.next);
			}
			if (current === null) continue;
		}
		if ((effect.f & 268435456) === 0) matched.push(effect);
		prev = effect;
		current = skip_to_branch(effect.next);
	}
	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) if (group.pending.size === 0) {
			destroy_effects(state, array_from(group.done));
			state.outrogroups?.delete(group);
		}
		if (state.outrogroups.size === 0) state.outrogroups = null;
	}
	if (current !== null || seen !== void 0) {
		/** @type {Effect[]} */
		var to_destroy = [];
		if (seen !== void 0) {
			for (effect of seen) if ((effect.f & 8192) === 0) to_destroy.push(effect);
		}
		while (current !== null) {
			if ((current.f & 268443648) === 0 && current !== state.fallback) to_destroy.push(current);
			current = skip_to_branch(current.next);
		}
		var destroy_length = to_destroy.length;
		if (destroy_length > 0) {
			var controlled_anchor = (flags & 4) !== 0 && length === 0 ? anchor : null;
			if (is_animated) {
				for (i = 0; i < destroy_length; i += 1) {
					var am = to_destroy[i].nodes?.a;
					am?.measure();
					am?.capture_size();
				}
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_position();
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_transform();
			}
			pause_effects(state, to_destroy, controlled_anchor);
		}
	}
	if (is_animated) queue_micro_task(() => {
		if (to_animate === void 0) return;
		for (effect of to_animate) effect.nodes?.a?.apply();
	});
}
/**
* @template V
* @param {Map<any, EachItem>} items
* @param {Node} anchor
* @param {V} value
* @param {unknown} key
* @param {number} index
* @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>, collection: () => V[]) => void} render_fn
* @param {number} flags
* @param {() => V[]} get_collection
* @returns {EachItem}
*/
function create_item(items, anchor, value, key, index, render_fn, flags, get_collection) {
	var v = (flags & 1) !== 0 ? (flags & 16) === 0 ? /* @__PURE__ */ mutable_source(value, false, false) : source(value) : null;
	var i = (flags & 2) !== 0 ? source(index) : null;
	return {
		v,
		i,
		e: branch(() => {
			render_fn(anchor, v ?? value, i ?? index, get_collection);
			return () => {
				items.delete(key);
			};
		})
	};
}
/**
* @param {Effect} effect
* @param {Effect | null} next
* @param {Text | Element | Comment} anchor
*/
function move(effect, next, anchor) {
	if (!effect.nodes) return;
	var node = effect.nodes.start;
	var end = effect.nodes.end;
	var dest = next && (next.f & 268435456) === 0 ? /** @type {EffectNodes} */ next.nodes.start : anchor;
	while (node !== null) {
		var next_node = /** @type {TemplateNode} */ (/* @__PURE__ */ get_next_sibling(node));
		insert_before(dest, node);
		if (node === end) return;
		node = next_node;
	}
}
/**
* @param {EachState} state
* @param {Effect | null} prev
* @param {Effect | null} next
*/
function link(state, prev, next) {
	if (prev === null) state.effect.first = next;
	else prev.next = next;
	if (next === null) state.effect.last = prev;
	else next.prev = prev;
}
// node_modules/svelte/src/internal/client/dom/blocks/html.js
/** @import { DevStackEntry, Effect, TemplateNode } from '#client' */
/** @import {} from 'trusted-types' */
/**
* @param {Element | Text | Comment} node
* @param {() => string | TrustedHTML} get_value
* @param {boolean} [is_controlled]
* @param {boolean} [svg]
* @param {boolean} [mathml]
* @param {boolean} [skip_warning]
* @param {[string, number, number]} [location] the filename, line and column of the tag
* @returns {void}
*/
function html(node, get_value, is_controlled = false, svg = false, mathml = false, skip_warning = false, location) {
	var anchor = node;
	/** @type {string | TrustedHTML} */
	var value = "";
	if (is_controlled) {
		var parent_node = /** @type {Element} */ (node);
		if (hydrating) anchor = set_hydrate_node(/* @__PURE__ */ get_first_child(parent_node));
	}
	template_effect(() => {
		var effect = /** @type {Effect} */ (active_effect);
		if (value === (value = get_value() ?? "")) {
			if (hydrating) hydrate_next();
			return;
		}
		if (is_controlled && !hydrating) {
			effect.nodes = null;
			set_inner_html(
				parent_node /** @type {string} */,
				value
			);
			if (value !== "") assign_nodes(
				/* @__PURE__ */ get_first_child(parent_node),
				get_last_child(parent_node)
				/** @type {TemplateNode} */
				/** @type {TemplateNode} */
			);
			return;
		}
		if (effect.nodes !== null) {
			remove_effect_dom(
				effect.nodes.start /** @type {TemplateNode} */,
				effect.nodes.end
			);
			effect.nodes = null;
		}
		if (value === "") return;
		if (hydrating) {
			get_node_value(hydrate_node);
			/** @type {TemplateNode | null} */
			var next = hydrate_next();
			var last = next;
			while (next !== null && (node_type(next) !== 8 || get_node_value(next) !== "")) {
				last = next;
				next = /* @__PURE__ */ get_next_sibling(next);
			}
			if (next === null) {
				hydration_mismatch();
				throw HYDRATION_ERROR;
			}
			assign_nodes(hydrate_node, last);
			anchor = set_hydrate_node(next);
			return;
		}
		var wrapper = /** @type {HTMLTemplateElement | SVGElement | MathMLElement} */ (create_element(svg ? "svg" : mathml ? "math" : "template", svg ? NAMESPACE_SVG : mathml ? NAMESPACE_MATHML : void 0));
		set_inner_html(
			wrapper /** @type {any} */,
			value
		);
		/** @type {DocumentFragment | Element} */
		var node = svg || mathml ? wrapper : /** @type {HTMLTemplateElement} */ wrapper.content;
		assign_nodes(
			/* @__PURE__ */ get_first_child(node),
			get_last_child(node)
			/** @type {TemplateNode} */
			/** @type {TemplateNode} */
		);
		if (svg || mathml) while (/* @__PURE__ */ get_first_child(node)) insert_before(
			anchor /** @type {TemplateNode} */,
			/* @__PURE__ */ get_first_child(node)
		);
		else insert_before(anchor, node);
	});
}
// node_modules/svelte/src/internal/client/dom/blocks/snippet.js
/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Snippet } from 'svelte' */
/** @import { TemplateNode } from '#client' */
/** @import { Getters } from '#shared' */
/**
* @template {(node: TemplateNode, ...args: any[]) => void} SnippetFn
* @param {TemplateNode} node
* @param {() => SnippetFn | null | undefined} get_snippet
* @param {(() => any)[]} args
* @returns {void}
*/
function snippet(node, get_snippet, ...args) {
	var branches = new BranchManager(node);
	block(() => {
		const snippet = get_snippet() ?? null;
		branches.ensure(snippet, snippet && ((anchor) => snippet(anchor, ...args)));
	}, EFFECT_TRANSPARENT);
}
/**
* Create a snippet programmatically
* @template {unknown[]} Params
* @param {(...params: Getters<Params>) => {
*   render: () => string
*   setup?: (element: Element) => void | (() => void)
* }} fn
* @returns {Snippet<Params>}
*/
function createRawSnippet(fn) {
	return (/** @type {TemplateNode} */ anchor, /** @type {Getters<Params>} */ ...params) => {
		if (current_renderer != null) invalid_snippet_in_custom_renderer();
		var snippet = fn(...params);
		/** @type {Element} */
		var element;
		if (hydrating) {
			element = /** @type {Element} */ (hydrate_node);
			hydrate_next();
		} else {
			element = /** @type {Element} */ (/* @__PURE__ */ get_first_child(create_fragment_from_html(snippet.render().trim())));
			insert_before(anchor, element);
		}
		const result = snippet.setup?.(element);
		assign_nodes(element, element);
		if (typeof result === "function") teardown(result);
	};
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-component.js
/** @import { TemplateNode, Dom } from '#client' */
/**
* @template P
* @template {(props: P) => void} C
* @param {TemplateNode} node
* @param {() => C} get_component
* @param {(anchor: TemplateNode, component: C) => Dom | void} render_fn
* @returns {void}
*/
function component(node, get_component, render_fn) {
	/** @type {TemplateNode | undefined} */
	var hydration_start_node;
	if (hydrating) {
		hydration_start_node = hydrate_node;
		hydrate_next();
	}
	var branches = new BranchManager(node);
	block(() => {
		var component = get_component() ?? null;
		if (hydrating) {
			if (read_hydration_instruction(
				hydration_start_node
				/** @type {TemplateNode} */
			) === "[" !== (component !== null)) {
				var anchor = skip_nodes();
				set_hydrate_node(anchor);
				branches.anchor = anchor;
				set_hydrating(false);
				branches.ensure(component, component && ((target) => render_fn(target, component)));
				set_hydrating(true);
				return;
			}
		}
		branches.ensure(component, component && ((target) => render_fn(target, component)));
	}, EFFECT_TRANSPARENT);
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-head.js
/** @import { TemplateNode } from '#client' */
/**
* @param {string} hash
* @param {(anchor: Node) => void} render_fn
* @returns {void}
*/
function head(hash, render_fn) {
	let previous_hydrate_node = null;
	let was_hydrating = hydrating;
	/** @type {Comment | Text} */
	var anchor;
	if (hydrating) {
		previous_hydrate_node = hydrate_node;
		var head_anchor = /* @__PURE__ */ get_first_child(document.head);
		while (head_anchor !== null && (node_type(head_anchor) !== 8 || get_node_value(head_anchor) !== hash)) head_anchor = /* @__PURE__ */ get_next_sibling(head_anchor);
		if (head_anchor === null) set_hydrating(false);
		else {
			var start = /** @type {TemplateNode} */ (/* @__PURE__ */ get_next_sibling(head_anchor));
			remove_node(
				head_anchor
				/** @type {ChildNode} */
			);
			set_hydrate_node(start);
		}
	}
	if (!hydrating) anchor = /** @type {Comment | Text} */ (append_child(document.head, create_anchor()));
	try {
		block(() => {
			var e = branch(() => {
				teardown(() => {
					var nodes = e?.nodes;
					if (nodes?.end && get_parent_node(nodes.start)) remove_effect_dom(nodes.start, nodes.end);
				});
				render_fn(anchor);
			});
			if (!hydrating) {
				if (e.nodes === null) e.nodes = {
					start: anchor,
					end: anchor,
					a: null,
					t: null
				};
				else e.nodes.end = anchor;
			}
		});
	} finally {
		if (was_hydrating) {
			set_hydrating(true);
			set_hydrate_node(
				previous_hydrate_node
				/** @type {TemplateNode} */
			);
		}
	}
}
// node_modules/svelte/src/internal/client/dom/elements/class.js
/**
* @param {Element} dom
* @param {boolean | number} is_html
* @param {string | null} value
* @param {string} [hash]
* @param {Record<string, any>} [prev_classes]
* @param {Record<string, any>} [next_classes]
* @returns {Record<string, boolean> | undefined}
*/
function set_class(dom, is_html, value, hash, prev_classes, next_classes) {
	var prev = /** @type {any} */ dom[CLASS_CACHE];
	if (hydrating || prev !== value || prev === void 0 || false) {
		var next_class_name = to_class(value, hash, next_classes);
		if (!hydrating || next_class_name !== get_attribute(dom, "class")) {
			if (next_class_name == null) remove_attribute(dom, "class");
			else if (is_html) dom.className = next_class_name;
			else set_attribute$1(dom, "class", next_class_name);
		}
		/** @type {any} */ dom[CLASS_CACHE] = value;
	} else if (next_classes && prev_classes !== next_classes) for (var key in next_classes) {
		var is_present = !!next_classes[key];
		if (prev_classes == null || is_present !== !!prev_classes[key]) class_list_toggle(
			dom,
			key,
			is_present
			/** @type {HTMLElement} */
		);
	}
	return next_classes;
}
// node_modules/svelte/src/internal/client/dom/elements/style.js
/**
* @param {Element & ElementCSSInlineStyle} dom
* @param {Record<string, any>} prev
* @param {Record<string, any>} next
* @param {string} [priority]
*/
function update_styles(dom, prev = {}, next, priority) {
	for (var key in next) {
		var value = next[key];
		if (prev[key] !== value) {
			if (next[key] == null) style_remove_property(
				dom,
				key
				/** @type {HTMLElement} */
			);
			else style_set_property(
				dom,
				key,
				value,
				priority
				/** @type {HTMLElement} */
			);
		}
	}
}
/**
* @param {Element & ElementCSSInlineStyle} dom
* @param {string | null} value
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [prev_styles]
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [next_styles]
*/
function set_style(dom, value, prev_styles, next_styles) {
	var prev = /** @type {any} */ dom[STYLE_CACHE];
	if (hydrating || prev !== value || false) {
		var next_style_attr = to_style(value, next_styles);
		if (!hydrating || next_style_attr !== get_attribute(dom, "style")) {
			if (next_style_attr == null) remove_attribute(dom, "style");
			else set_css_text(
				dom,
				next_style_attr
				/** @type {HTMLElement} */
			);
		}
		/** @type {any} */ dom[STYLE_CACHE] = value;
	} else if (next_styles) {
		if (Array.isArray(next_styles)) {
			update_styles(dom, prev_styles?.[0], next_styles[0]);
			update_styles(dom, prev_styles?.[1], next_styles[1], "important");
		} else update_styles(dom, prev_styles, next_styles);
	}
	return next_styles;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/select.js
/** @import { Batch } from '../../../reactivity/batch.js' */
/**
* Sets the `selected` attribute on an option so form reset can restore it.
* @param {HTMLOptionElement} option
* @param {boolean} selected
*/
function set_selected(option, selected) {
	if (current_renderer) {
		set_renderer_property(current_renderer, option, "selected", selected);
		return;
	}
	if (selected) {
		if (!has_attribute(option, "selected")) set_attribute$1(option, "selected", "");
	} else remove_attribute(option, "selected");
}
/**
* Marks the options matching `__defaultValue` as selected. Without `preserve`
* a newly matching option gets selected, as an inserted `<option selected>` would.
* @param {HTMLSelectElement} select
* @param {boolean} preserve
*/
function apply_default_select_value(select, preserve) {
	var value = select.__defaultValue;
	var multiple = select.multiple;
	var values = multiple ? value ?? [] : null;
	if (multiple && !is_array(values)) return;
	var index = select.selectedIndex;
	var selected = preserve && multiple ? new Set(select.selectedOptions) : null;
	for (var option of select.options) {
		var option_value = get_option_value(option);
		set_selected(option, multiple ? is_selected(
			values,
			option_value
			/** @type {any[]} */
		) : is(option_value, value));
	}
	if (!preserve) return;
	if (selected !== null) for (option of select.options) {
		var was_selected = selected.has(option);
		if (option.selected !== was_selected) option.selected = was_selected;
	}
	else if (select.selectedIndex !== index) select.selectedIndex = index;
}
/**
* Selects the correct option(s) (depending on whether this is a multiple select)
* @template V
* @param {HTMLSelectElement} select
* @param {V} value
* @param {boolean} mounting
*/
function select_option(select, value, mounting = false) {
	if (select.multiple) {
		if (value == void 0) return;
		if (!is_array(value)) return select_multiple_invalid_value();
		for (var option of select.options) option.selected = is_selected(value, get_option_value(option));
		return;
	}
	for (option of select.options) if (is(get_option_value(option), value)) {
		if (select.size > 1 && !option.selected) select.selectedIndex = option.index;
		else option.selected = true;
		return;
	}
	if (!mounting || value !== void 0) select.selectedIndex = -1;
}
/**
* Sets up a mutation observer to sync the current selection
* and default to the dom when the options change, for example
* when they are inside an `#each` block. Called once per `<select>`,
* by the compiled output or by `attribute_effect` for spreads.
* @param {HTMLSelectElement} select
*/
function init_select(select) {
	var observer = new MutationObserver((entries) => {
		if (entries.every(is_selectedcontent_mutation)) return;
		if ("__defaultValue" in select) apply_default_select_value(select, false);
		if ("__value" in select) select_option(select, select.__value);
	});
	observer.observe(select, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["value"]
	});
	teardown(() => {
		observer.disconnect();
	});
}
/**
* @param {HTMLSelectElement} select
* @param {() => unknown} get
* @param {(value: unknown) => void} set
* @returns {void}
*/
function bind_select_value(select, get, set = get) {
	var batches = /* @__PURE__ */ new WeakSet();
	var mounting = true;
	listen_to_event_and_reset_event(select, "change", (is_reset) => {
		var query = is_reset ? "[selected]" : ":checked";
		/** @type {unknown} */
		var value;
		if (select.multiple) value = [].map.call(select.querySelectorAll(query), get_option_value);
		else {
			/** @type {HTMLOptionElement | null} */
			var selected_option = select.querySelector(query) ?? select.querySelector("option:not([disabled])");
			value = selected_option && get_option_value(selected_option);
		}
		set(value);
		select.__value = value;
		if (current_batch !== null) batches.add(current_batch);
	});
	effect(() => {
		var value = get();
		if (select === document.activeElement) {
			if (batches.has(
				view_batch
				/** @type {Batch} */
			)) {
				if (select.multiple && is_array(value)) for (let i = 0; i < value.length; i++) value[i];
				return;
			}
		}
		select_option(select, value, mounting);
		if (mounting && value === void 0) {
			/** @type {HTMLOptionElement | null} */
			var selected_option = select.querySelector(":checked");
			if (selected_option !== null) {
				value = get_option_value(selected_option);
				set(value);
			}
		}
		select.__value = value;
		mounting = false;
	});
}
/** @param {HTMLOptionElement} option */
function get_option_value(option) {
	if ("__value" in option) return option.__value;
	else return option.value;
}
/**
* Returns `true` if the mutation stems from the browser mirroring the selected
* option's content into `<selectedcontent>`, or from us replacing the
* `<selectedcontent>` element with a clone of itself
* @param {MutationRecord} entry
*/
function is_selectedcontent_mutation(entry) {
	if (/** @type {Element} */ entry.target.closest("selectedcontent") !== null) return true;
	if (entry.type === "childList") {
		var nodes = [...entry.addedNodes, ...entry.removedNodes];
		return nodes.length > 0 && nodes.every((node) => node.nodeName === "SELECTEDCONTENT");
	}
	return false;
}
// node_modules/svelte/src/internal/client/dom/elements/attributes.js
/** @import { Effect } from '#client' */
/** @import { Blocker } from '../../reactivity/async.js' */
var IS_CUSTOM_ELEMENT = Symbol("is custom element");
var IS_HTML = Symbol("is html");
var LINK_TAG = IS_XHTML ? "link" : "LINK";
/**
* The value/checked attribute in the template actually corresponds to the defaultValue property, so we need
* to remove it upon hydration to avoid a bug when someone resets the form value.
* @param {HTMLInputElement} input
* @returns {void}
*/
function remove_input_defaults(input) {
	if (!hydrating) return;
	var already_removed = false;
	var remove_defaults = () => {
		if (already_removed) return;
		already_removed = true;
		if (has_attribute(input, "value")) {
			var value = input.value;
			set_attribute(input, "value", null);
			input.value = value;
		}
		if (has_attribute(input, "checked")) {
			var checked = input.checked;
			set_attribute(input, "checked", null);
			input.checked = checked;
		}
	};
	/** @type {any} */ input[FORM_RESET_HANDLER] = remove_defaults;
	queue_micro_task(remove_defaults);
	add_form_reset_listener();
}
/**
* @param {Element} element
* @param {any} value
*/
function set_value(element, value) {
	var attributes = get_attributes(element);
	if (attributes.value === (attributes.value = value ?? void 0) || current_renderer == null && typeof value === "string" && 
	/** @type {any} */ element.value === value) return;
	set_element_value(element, value);
}
/**
* @param {Element} element
* @param {boolean} checked
*/
function set_checked(element, checked) {
	var attributes = get_attributes(element);
	if (attributes.checked === (attributes.checked = checked ?? void 0)) return;
	set_element_checked(element, checked);
}
/**
* @param {Element} element
* @param {string} attribute
* @param {string | null} value
* @param {boolean} [skip_warning]
*/
function set_attribute(element, attribute, value, skip_warning) {
	var attributes = get_attributes(element);
	if (hydrating) {
		attributes[attribute] = get_attribute(element, attribute);
		if (attribute === "src" || attribute === "srcset" || attribute === "href" && node_name(element) === LINK_TAG) return;
	}
	var previous = attributes[attribute];
	if (previous === (attributes[attribute] = value)) return;
	if (value == null) remove_attribute(element, attribute);
	else if (typeof value !== "string" && get_setters(element).has(attribute)) element[attribute] = value;
	else if (!(hydrating && (typeof value === "number" || typeof value === "boolean") && previous === String(value))) set_attribute$1(element, attribute, value);
}
/**
*
* @param {Element} element
*/
function get_attributes(element) {
	return (
	/** @type {any} */ element[ATTRIBUTES_CACHE] ??= {
		[IS_CUSTOM_ELEMENT]: node_name(element).includes("-"),
		[IS_HTML]: current_renderer == null && element.namespaceURI === "http://www.w3.org/1999/xhtml"
	}) /** @type {Record<string | symbol, unknown>} **/;
}
/** @type {Map<string, Set<string>>} */
var setters_cache = /* @__PURE__ */ new Map();
var empty_setters = /* @__PURE__ */ new Set();
/** @param {Element} element */
function get_setters(element) {
	if (current_renderer) return empty_setters;
	var is = get_attribute(element, "is");
	var cache_key = is || node_name(element);
	var setters = setters_cache.get(cache_key);
	if (setters) return setters;
	setters = /* @__PURE__ */ new Set();
	if (!customElements || !(is || cache_key.includes("-")) || customElements.get(is || cache_key.toLowerCase())) setters_cache.set(cache_key, setters);
	var descriptors;
	var proto = element;
	var element_proto = Element.prototype;
	while (element_proto !== proto) {
		descriptors = get_descriptors(proto);
		for (var key in descriptors) if (descriptors[key].set && key !== "innerHTML" && key !== "textContent" && key !== "innerText") setters.add(key);
		proto = get_prototype_of(proto);
	}
	return setters;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
/** @import { ComponentContext, Effect } from '#client' */
/**
* @param {any} bound_value
* @param {Element} element_or_component
* @returns {boolean}
*/
function is_bound_this(bound_value, element_or_component) {
	return bound_value === element_or_component || bound_value?.[STATE_SYMBOL] === element_or_component;
}
/**
* @param {any} element_or_component
* @param {(value: unknown, ...parts: unknown[]) => void} update
* @param {(...parts: unknown[]) => unknown} get_value
* @param {() => unknown[]} [get_parts] Set if the this binding is used inside an each block,
* 										returns all the parts of the each block context that are used in the expression
* @returns {void}
*/
function bind_this(element_or_component = mark_as_component(), update, get_value, get_parts) {
	var component_effect = /** @type {ComponentContext} */ component_context.r;
	var parent = /** @type {Effect} */ (active_effect);
	effect(() => {
		/** @type {unknown[]} */
		var old_parts;
		/** @type {unknown[]} */
		var parts;
		render_effect(() => {
			old_parts = parts;
			parts = get_parts?.() || [];
			untrack(() => {
				if (!is_bound_this(get_value(...parts), element_or_component)) {
					update(element_or_component, ...parts);
					if (old_parts && is_bound_this(get_value(...old_parts), element_or_component)) update(null, ...old_parts);
				}
			});
		});
		return () => {
			let p = parent;
			while (p !== component_effect && p.parent !== null && p.parent.f & 33554432) p = p.parent;
			const teardown = () => {
				if (parts && is_bound_this(get_value(...parts), element_or_component)) update(null, ...parts);
			};
			const original_teardown = p.teardown;
			p.teardown = () => {
				teardown();
				original_teardown?.();
			};
		};
	});
	return element_or_component;
}
// node_modules/svelte/src/store/utils.js
/** @import { Readable } from './public' */
/**
* @template T
* @param {Readable<T> | null | undefined} store
* @param {(value: T) => void} run
* @param {(value: T) => void} [invalidate]
* @returns {() => void}
*/
function subscribe_to_store(store, run, invalidate) {
	if (store == null) {
		run(void 0);
		if (invalidate) invalidate(void 0);
		return noop;
	}
	const unsub = untrack(() => store.subscribe(run, invalidate));
	return unsub.unsubscribe ? () => unsub.unsubscribe() : unsub;
}
// node_modules/svelte/src/store/shared/index.js
/** @import { Readable, StartStopNotifier, Subscriber, Unsubscriber, Updater, Writable } from '../public.js' */
/** @import { Stores, StoresValues, SubscribeInvalidateTuple } from '../private.js' */
/**
* @type {Array<SubscribeInvalidateTuple<any> | any>}
*/
var subscriber_queue = [];
/**
* Create a `Writable` store that allows both updating and reading by subscription.
*
* @template T
* @param {T} [value] initial value
* @param {StartStopNotifier<T>} [start]
* @returns {Writable<T>}
*/
function writable(value, start = noop) {
	/** @type {Unsubscriber | null} */
	let stop = null;
	/** @type {Set<SubscribeInvalidateTuple<T>>} */
	const subscribers = /* @__PURE__ */ new Set();
	/**
	* @param {T} new_value
	* @returns {void}
	*/
	function set(new_value) {
		if (safe_not_equal(value, new_value)) {
			value = new_value;
			if (stop) {
				const run_queue = !subscriber_queue.length;
				for (const subscriber of subscribers) {
					subscriber[1]();
					subscriber_queue.push(subscriber, value);
				}
				if (run_queue) {
					for (let i = 0; i < subscriber_queue.length; i += 2) subscriber_queue[i][0](subscriber_queue[i + 1]);
					subscriber_queue.length = 0;
				}
			}
		}
	}
	/**
	* @param {Updater<T>} fn
	* @returns {void}
	*/
	function update(fn) {
		set(fn(
			value
			/** @type {T} */
		));
	}
	/**
	* @param {Subscriber<T>} run
	* @param {() => void} [invalidate]
	* @returns {Unsubscriber}
	*/
	function subscribe(run, invalidate = noop) {
		/** @type {SubscribeInvalidateTuple<T>} */
		const subscriber = [run, invalidate];
		subscribers.add(subscriber);
		if (subscribers.size === 1) stop = start(set, update) || noop;
		run(
			value
			/** @type {T} */
		);
		return () => {
			subscribers.delete(subscriber);
			if (subscribers.size === 0 && stop) {
				const cleanup = stop;
				stop = null;
				cleanup();
			}
		};
	}
	return {
		set,
		update,
		subscribe
	};
}
/**
* Get the current value from a store by subscribing and immediately unsubscribing.
*
* @template T
* @param {Readable<T>} store
* @returns {T}
*/
function get(store) {
	let value;
	subscribe_to_store(store, (_) => value = _)();
	return value;
}
/**
* Whether or not the prop currently being read is a store binding, as in
* `<Child bind:x={$y} />`. If it is, we treat the prop as mutable even in
* runes mode, and skip `binding_property_non_reactive` validation
*/
var is_store_binding = false;
var IS_UNMOUNTED = Symbol("unmounted");
/**
* Gets the current value of a store. If the store isn't subscribed to yet, it will create a proxy
* signal that will be updated when the store is. The store references container is needed to
* track reassignments to stores and to track the correct component context.
* @template V
* @param {Store<V> | null | undefined} store
* @param {string} store_name
* @param {StoreReferencesContainer} stores
* @returns {V}
*/
function store_get(store, store_name, stores) {
	const entry = stores[store_name] ??= {
		store: null,
		source: /* @__PURE__ */ mutable_source(void 0),
		unsubscribe: noop
	};
	if (entry.store !== store && !(IS_UNMOUNTED in stores)) {
		entry.unsubscribe();
		entry.store = store ?? null;
		if (store == null) {
			entry.source.v = void 0;
			entry.unsubscribe = noop;
		} else {
			var is_synchronous_callback = true;
			entry.unsubscribe = subscribe_to_store(store, (v) => {
				if (is_synchronous_callback) entry.source.v = v;
				else set(entry.source, v);
			});
			is_synchronous_callback = false;
		}
	}
	if (store && IS_UNMOUNTED in stores) return get(store);
	return get$1(entry.source);
}
/**
* Sets the new value of a store and returns that value.
* @template V
* @param {Store<V>} store
* @param {V} value
* @returns {V}
*/
function store_set(store, value) {
	update_with_flag(store, value);
	return value;
}
/**
* Unsubscribes from all auto-subscribed stores on destroy
* @returns {[StoreReferencesContainer, ()=>void]}
*/
function setup_stores() {
	/** @type {StoreReferencesContainer} */
	const stores = {};
	function cleanup() {
		teardown(() => {
			for (var store_name in stores) stores[store_name].unsubscribe();
			define_property(stores, IS_UNMOUNTED, {
				enumerable: false,
				value: true
			});
		});
	}
	return [stores, cleanup];
}
/**
* @param {Store<V>} store
* @param {V} value
* @template V
*/
function update_with_flag(store, value) {
	store.set(value);
}
/**
* Returns a tuple that indicates whether `fn()` reads a prop that is a store binding.
* Used to prevent `binding_property_non_reactive` validation false positives and
* ensure that these props are treated as mutable even in runes mode
* @template T
* @param {() => T} fn
* @returns {[T, boolean]}
*/
function capture_store_binding(fn) {
	var previous_is_store_binding = is_store_binding;
	try {
		is_store_binding = false;
		return [fn(), is_store_binding];
	} finally {
		is_store_binding = previous_is_store_binding;
	}
}
// node_modules/svelte/src/internal/client/reactivity/props.js
/** @import { Derived, Effect, Source } from './types.js' */
/**
* This function is responsible for synchronizing a possibly bound prop with the inner component state.
* It is used whenever the compiler sees that the component writes to the prop, or when it has a default prop_value.
* @template V
* @param {Record<string, unknown>} props
* @param {string} key
* @param {number} flags
* @param {V | (() => V)} [fallback]
* @returns {(() => V | ((arg: V) => V) | ((arg: V, mutation: boolean) => V))}
*/
function prop(props, key, flags, fallback) {
	var runes = true;
	var bindable = (flags & 8) !== 0;
	var lazy = (flags & 16) !== 0;
	var fallback_value = /** @type {V} */ (fallback);
	var fallback_dirty = true;
	var fallback_signal = /** @type {Derived<V> | undefined} */ (void 0);
	var get_fallback = () => {
		if (lazy && runes) {
			fallback_signal ??= /* @__PURE__ */ derived(
				fallback
				/** @type {() => V} */
			);
			return get$1(fallback_signal);
		}
		if (fallback_dirty) {
			fallback_dirty = false;
			fallback_value = lazy ? untrack(
				fallback
				/** @type {() => V} */
			) /** @type {V} */ : fallback;
		}
		return fallback_value;
	};
	/** @type {((v: V) => void) | undefined} */
	let setter;
	if (bindable) {
		var is_entry_props = STATE_SYMBOL in props || LEGACY_PROPS in props;
		setter = get_descriptor(props, key)?.set ?? (is_entry_props && key in props ? (v) => props[key] = v : void 0);
	}
	/** @type {V} */
	var initial_value;
	var is_store_sub = false;
	if (bindable) [initial_value, is_store_sub] = capture_store_binding(() => /** @type {V} */ (props[key]));
	else initial_value = /** @type {V} */ (props[key]);
	if (initial_value === void 0 && fallback !== void 0) {
		initial_value = get_fallback();
		if (setter) {
			props_invalid_value({ key });
			setter(initial_value);
		}
	}
	/** @type {() => V} */
	var getter = () => {
		var value = /** @type {V} */ (props[key]);
		if (value === void 0) return get_fallback();
		fallback_dirty = true;
		return value;
	};
	if ((flags & 4) === 0) return getter;
	if (setter) {
		var legacy_parent = props.$$legacy;
		return (function(/** @type {V} */ value, /** @type {boolean} */ mutation) {
			if (arguments.length > 0) {
				if (!mutation || legacy_parent || is_store_sub)
 /** @type {Function} */ setter(mutation ? getter() : value);
				return value;
			}
			return getter();
		}) /** @type {() => V} */;
	}
	var d = ((flags & 1) !== 0 ? derived : derived_safe_equal)(getter);
	if (bindable) get$1(d);
	var parent_effect = /** @type {Effect} */ (active_effect);
	return (function(/** @type {any} */ value, /** @type {boolean} */ mutation) {
		if (arguments.length > 0) {
			const new_value = mutation ? get$1(d) : bindable ? proxy(value) : value;
			set(d, new_value);
			if (fallback_value !== void 0) fallback_value = new_value;
			return value;
		}
		if ((parent_effect.f & 16384) !== 0) return d.v;
		return get$1(d);
	}) /** @type {() => V} */;
}
/**
* Takes the component function and returns a Svelte 4 compatible component constructor.
*
* @deprecated Use this only as a temporary solution to migrate your imperative component code to Svelte 5.
*
* @template {Record<string, any>} Props
* @template {Record<string, any>} Exports
* @template {Record<string, any>} Events
* @template {Record<string, any>} Slots
*
* @param {SvelteComponent<Props, Events, Slots> | Component<Props>} component
* @returns {ComponentType<SvelteComponent<Props, Events, Slots> & Exports>}
*/
function asClassComponent(component) {
	return class extends Svelte4Component {
		/** @param {any} options */
		constructor(options) {
			super({
				component,
				...options
			});
		}
	};
}
/**
* Support using the component as both a class and function during the transition period
* @typedef  {{new (o: ComponentConstructorOptions): SvelteComponent;(...args: Parameters<Component<Record<string, any>>>): ReturnType<Component<Record<string, any>, Record<string, any>>>;}} LegacyComponentType
*/
var Svelte4Component = class {
	/** @type {any} */
	#events;
	/** @type {Record<string, any>} */
	#instance;
	/**
	* @param {ComponentConstructorOptions & {
	*  component: any;
	* }} options
	*/
	constructor(options) {
		var sources = /* @__PURE__ */ new Map();
		/**
		* @param {string | symbol} key
		* @param {unknown} value
		*/
		var add_source = (key, value) => {
			var s = /* @__PURE__ */ mutable_source(value, false, false);
			sources.set(key, s);
			return s;
		};
		const props = new Proxy({
			...options.props || {},
			$$events: {}
		}, {
			get(target, prop) {
				return get$1(sources.get(prop) ?? add_source(prop, Reflect.get(target, prop)));
			},
			has(target, prop) {
				if (prop === LEGACY_PROPS) return true;
				get$1(sources.get(prop) ?? add_source(prop, Reflect.get(target, prop)));
				return Reflect.has(target, prop);
			},
			set(target, prop, value) {
				set(sources.get(prop) ?? add_source(prop, value), value);
				return Reflect.set(target, prop, value);
			}
		});
		const render_options = {
			target: options.target,
			anchor: options.anchor,
			props,
			context: options.context,
			intro: options.intro ?? false,
			recover: options.recover,
			transformError: options.transformError
		};
		this.#instance = options.hydrate ? hydrate(options.component, render_options) : mount(options.component, render_options);
		if (!options?.props?.$$host || options.sync === false) flushSync();
		this.#events = props.$$events;
		for (const key of Object.keys(this.#instance)) {
			if (key === "$set" || key === "$destroy" || key === "$on") continue;
			define_property(this, key, {
				get() {
					return this.#instance[key];
				},
				/** @param {any} value */
				set(value) {
					this.#instance[key] = value;
				},
				enumerable: true
			});
		}
		this.#instance.$set = /** @param {Record<string, any>} next */ (next) => {
			Object.assign(props, next);
		};
		this.#instance.$destroy = () => {
			unmount(this.#instance);
		};
	}
	/** @param {Record<string, any>} props */
	$set(props) {
		this.#instance.$set(props);
	}
	/**
	* @param {string} event
	* @param {(...args: any[]) => any} callback
	* @returns {any}
	*/
	$on(event, callback) {
		this.#events[event] = this.#events[event] || [];
		/** @param {any[]} args */
		const cb = (...args) => callback.call(this, ...args);
		this.#events[event].push(cb);
		return () => {
			this.#events[event] = this.#events[event].filter(
				/** @param {any} fn */
				(fn) => fn !== cb
			);
		};
	}
	$destroy() {
		this.#instance.$destroy();
	}
};
// node_modules/svelte/src/internal/client/hydratable.js
/**
* @template T
* @param {string} key
* @param {() => T} fn
* @returns {T}
*/
function hydratable(key, fn) {
	experimental_async_required({ name: "hydratable" });
	if (hydrating || hydrating_data) {
		const store = window.__svelte?.h;
		if (store?.has(key)) return store.get(key) /** @type {T} */;
	}
	if (hydrating) hydratable_missing_but_expected({ key });
	return fn();
}
// node_modules/svelte/src/index-client.js
/** @import { ComponentContext, ComponentContextLegacy } from '#client' */
/** @import { EventDispatcher } from './index.js' */
/** @import { NotFunction } from './internal/types.js' */
var index_client_exports = /* @__PURE__ */ __exportAll({
	afterUpdate: () => afterUpdate,
	beforeUpdate: () => beforeUpdate,
	createContext: () => createContext,
	createEventDispatcher: () => createEventDispatcher,
	createRawSnippet: () => createRawSnippet,
	flushSync: () => flushSync,
	fork: () => fork,
	getAbortSignal: () => getAbortSignal,
	getAllContexts: () => getAllContexts,
	getContext: () => getContext,
	hasContext: () => hasContext,
	hydratable: () => hydratable,
	hydrate: () => hydrate,
	mount: () => mount,
	onAnimationFrame: () => onAnimationFrame,
	onDestroy: () => onDestroy,
	onMount: () => onMount,
	setContext: () => setContext,
	settled: () => settled,
	tick: () => tick,
	unmount: () => unmount,
	untrack: () => untrack
});
/**
* Returns an [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) that aborts when the current [derived](https://svelte.dev/docs/svelte/$derived) or [effect](https://svelte.dev/docs/svelte/$effect) re-runs or is destroyed.
*
* Must be called while a derived or effect is running, before anything is awaited.
*
* ```svelte
* <script>
* 	import { getAbortSignal } from 'svelte';
*
* 	let { id } = $props();
*
* 	async function getData(id) {
* 		const response = await fetch(`/items/${id}`, {
* 			signal: getAbortSignal()
* 		});
*
* 		return await response.json();
* 	}
*
* 	const data = $derived(await getData(id));
* <\/script>
* ```
*/
function getAbortSignal() {
	if (active_reaction === null) get_abort_signal_outside_reaction();
	return get_abort_signal(active_reaction);
}
/**
* `onMount`, like [`$effect`](https://svelte.dev/docs/svelte/$effect), schedules a function to run as soon as the component has been mounted to the DOM.
* Unlike `$effect`, the provided function only runs once.
*
* It must be called during the component's initialisation (but doesn't need to live _inside_ the component;
* it can be called from an external module). If a function is returned _synchronously_ from `onMount`,
* it will be called when the component is unmounted.
*
* `onMount` functions do not run during [server-side rendering](https://svelte.dev/docs/svelte/svelte-server#render).
*
* @template T
* @param {() => NotFunction<T> | Promise<NotFunction<T>> | (() => any)} fn
* @returns {void}
*/
function onMount(fn) {
	if (component_context === null) lifecycle_outside_component({ name: "onMount" });
	user_effect(() => {
		const cleanup = untrack(fn);
		if (typeof cleanup === "function") return cleanup /** @type {() => void} */;
	});
}
/**
* Schedules a callback to run immediately before the component is unmounted.
*
* Out of `onMount`, `beforeUpdate`, `afterUpdate` and `onDestroy`, this is the
* only one that runs inside a server-side component.
*
* @param {() => any} fn
* @returns {void}
*/
function onDestroy(fn) {
	if (component_context === null) lifecycle_outside_component({ name: "onDestroy" });
	onMount(() => () => untrack(fn));
}
/**
* @template [T=any]
* @param {string} type
* @param {T} [detail]
* @param {any}params_0
* @returns {CustomEvent<T>}
*/
function create_custom_event(type, detail, { bubbles = false, cancelable = false } = {}) {
	return new CustomEvent(type, {
		detail,
		bubbles,
		cancelable
	});
}
/**
* Creates an event dispatcher that can be used to dispatch [component events](https://svelte.dev/docs/svelte/legacy-on#Component-events).
* Event dispatchers are functions that can take two arguments: `name` and `detail`.
*
* Component events created with `createEventDispatcher` create a
* [CustomEvent](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent).
* These events do not [bubble](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events#Event_bubbling_and_capture).
* The `detail` argument corresponds to the [CustomEvent.detail](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent/detail)
* property and can contain any type of data.
*
* The event dispatcher can be typed to narrow the allowed event names and the type of the `detail` argument:
* ```ts
* const dispatch = createEventDispatcher<{
*  loaded: null; // does not take a detail argument
*  change: string; // takes a detail argument of type string, which is required
*  optional: number | null; // takes an optional detail argument of type number
* }>();
* ```
*
* @deprecated Use callback props and/or the `$host()` rune instead — see [migration guide](https://svelte.dev/docs/svelte/v5-migration-guide#Event-changes-Component-events)
* @template {Record<string, any>} [EventMap = any]
* @returns {EventDispatcher<EventMap>}
*/
function createEventDispatcher() {
	const active_component_context = component_context;
	if (active_component_context === null) lifecycle_outside_component({ name: "createEventDispatcher" });
	/**
	* @param [detail]
	* @param [options]
	*/
	return (type, detail, options) => {
		const events = /** @type {Record<string, Function | Function[]>} */ active_component_context.s.$$events?. /** @type {string} */[type];
		if (events) {
			const callbacks = is_array(events) ? events.slice() : [events];
			const event = create_custom_event(
				type,
				detail,
				options
				/** @type {string} */
			);
			for (const fn of callbacks) fn.call(active_component_context.x, event);
			return !event.defaultPrevented;
		}
		return true;
	};
}
/**
* Schedules a callback to run immediately before the component is updated after any state change.
*
* The first time the callback runs will be before the initial `onMount`.
*
* In runes mode use `$effect.pre` instead.
*
* @deprecated Use [`$effect.pre`](https://svelte.dev/docs/svelte/$effect#$effect.pre) instead
* @param {() => void} fn
* @returns {void}
*/
function beforeUpdate(fn) {
	if (component_context === null) lifecycle_outside_component({ name: "beforeUpdate" });
	if (component_context.l === null) lifecycle_legacy_only({ name: "beforeUpdate" });
	init_update_callbacks(component_context).b.push(fn);
}
/**
* Schedules a callback to run immediately after the component has been updated.
*
* The first time the callback runs will be after the initial `onMount`.
*
* In runes mode use `$effect` instead.
*
* @deprecated Use [`$effect`](https://svelte.dev/docs/svelte/$effect) instead
* @param {() => void} fn
* @returns {void}
*/
function afterUpdate(fn) {
	if (component_context === null) lifecycle_outside_component({ name: "afterUpdate" });
	if (component_context.l === null) lifecycle_legacy_only({ name: "afterUpdate" });
	init_update_callbacks(component_context).a.push(fn);
}
/**
* `onAnimationFrame` calls `fn` with the timestamp of each animation frame until the enclosing effect
* re-runs or is destroyed. It must be called inside an effect (e.g. during component initialisation).
*
* The callback does not run during [server-side rendering](https://svelte.dev/docs/svelte/svelte-server#render)
* or in environments without `requestAnimationFrame` and `cancelAnimationFrame`.
*
* @param {(t: number) => void} fn
* @returns {void}
*/
function onAnimationFrame(fn) {
	user_effect(() => {
		if (typeof requestAnimationFrame !== "function" || typeof cancelAnimationFrame !== "function") return;
		let frame = requestAnimationFrame(function next(t) {
			frame = requestAnimationFrame(next);
			fn(t);
		});
		return () => {
			cancelAnimationFrame(frame);
		};
	});
}
/**
* Legacy-mode: Init callbacks object for onMount/beforeUpdate/afterUpdate
* @param {ComponentContext} context
*/
function init_update_callbacks(context) {
	var l = /** @type {ComponentContextLegacy} */ context.l;
	return l.u ??= {
		a: [],
		b: [],
		m: []
	};
}
export { set as $, comment as A, proxy_selection as B, html as C, if_block as D, clsx as E, delegated as F, $document as G, template_effect as H, event as I, first_child as J, $window as K, get$1 as L, from_svg as M, text as N, set_text as O, delegate as P, proxy as Q, settled as R, snippet as S, index as T, user_effect as U, effect as V, user_pre_effect as W, only_child as X, init_operations as Y, sibling as Z, select_option as _, setup_stores as a, reset as at, head as b, get as c, remove_input_defaults as d, state as et, set_attribute as f, init_select as g, bind_select_value as h, prop as i, next as it, from_html as j, append as k, writable as l, set_value as m, onMount as n, pop as nt, store_get as o, __exportAll as ot, set_checked as p, child as q, asClassComponent as r, push as rt, store_set as s, index_client_exports as t, user_derived as tt, bind_this as u, set_style as v, each as w, component as x, set_class as y, tick as z };
