/**
 * Pure lexical transformer guarding SvelteKit's `window.fetch = ...` monkey-patch
 * in `@sveltejs/kit/src/runtime/client/fetcher.js` against getter-only / read-only
 * `window.fetch` properties injected by preview iframes or hardened browsers.
 *
 * Skips comments, quoted strings, template literals, and regex literals, and only wraps
 * assignments whose RHS is an explicit function/arrow expression containing a body block.
 */

export const SAFE_ASSIGN_HELPER = `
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

const REGEX_PREV_TOKENS = new Set(['(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '\n']);

function findPreviousNonSpaceChar(source: string, idx: number): string {
	let j = idx - 1;
	while (j >= 0 && (source[j] === ' ' || source[j] === '\t' || source[j] === '\r')) {
		j--;
	}
	return j >= 0 ? source[j] : '';
}

function skipRegexLiteral(source: string, startIdx: number): number {
	let i = startIdx + 1;
	let inCharClass = false;
	while (i < source.length) {
		const ch = source[i];
		if (ch === '\\') {
			i += 2;
			continue;
		}
		if (ch === '\n' || ch === '\r') {
			return -1;
		}
		if (ch === '[') {
			inCharClass = true;
		} else if (ch === ']') {
			inCharClass = false;
		} else if (ch === '/' && !inCharClass) {
			i++;
			while (i < source.length && /[a-z]/i.test(source[i])) {
				i++;
			}
			return i;
		}
		i++;
	}
	return -1;
}

export function findMatchingBlockEnd(source: string, openBraceIdx: number): number {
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
		// Skip regex literals when `/` follows an operator/delimiter
		if (ch === '/' && next !== '/' && next !== '*') {
			const prev = findPreviousNonSpaceChar(source, i);
			if (!prev || REGEX_PREV_TOKENS.has(prev)) {
				const afterRegex = skipRegexLiteral(source, i);
				if (afterRegex !== -1) {
					i = afterRegex;
					continue;
				}
			}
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

/**
 * Wraps `window.fetch = <fn-block>` assignments in `__safeAssignWindowFetch(...)`.
 * Returns `{ code, count }` so callers can verify at least one match was transformed.
 */
export function wrapWindowFetchAssignments(source: string): { code: string; count: number } {
	let result = source;
	let searchFrom = 0;
	let count = 0;
	const marker = 'window.fetch =';

	while (true) {
		const assignIdx = result.indexOf(marker, searchFrom);
		if (assignIdx === -1) break;

		const rhsStart = assignIdx + marker.length;
		const rest = result.slice(rhsStart);
		// Only wrap function / arrow-function expressions with a block body; never scan past simple identifiers
		const fnHeaderMatch = rest.match(
			/^\s*(?:async\s+)?(?:function\b[^{;]*|\([^)]*\)\s*=>\s*|[A-Za-z_$][\w$]*\s*=>\s*)\{/
		);
		if (!fnHeaderMatch) {
			searchFrom = rhsStart;
			continue;
		}

		const braceStart = rhsStart + fnHeaderMatch[0].length - 1;
		const endIdx = findMatchingBlockEnd(result, braceStart);
		if (endIdx === -1) break;

		const rhs = result.slice(rhsStart, endIdx + 1).trim();
		const hasSemicolon = result[endIdx + 1] === ';';
		const replaceEnd = hasSemicolon ? endIdx + 2 : endIdx + 1;
		const replacement = `__safeAssignWindowFetch(${rhs});`;

		result = result.slice(0, assignIdx) + replacement + result.slice(replaceEnd);
		searchFrom = assignIdx + replacement.length;
		count++;
	}

	return { code: result, count };
}
