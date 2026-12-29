import "../chunks/BynlILVK.js";
import { H as template_effect, J as first_child, O as set_text, X as only_child, Z as sibling, j as from_html, k as append, nt as pop, rt as push } from "../chunks/-MMVJuln.js";
import { t as page } from "../chunks/D8XILCnx.js";
// node_modules/@sveltejs/kit/src/runtime/components/svelte-5/error.svelte
var root = from_html(`<h1> </h1> <p> </p>`, 1);
function Error($$anchor, $$props) {
	push($$props, true);
	var fragment = root();
	var h1 = first_child(fragment);
	var text = only_child(h1, true);
	var p = sibling(h1, 2);
	var text_1 = only_child(p, true);
	template_effect(() => {
		set_text(text, page.status);
		set_text(text_1, page.error?.message);
	});
	append($$anchor, fragment);
	pop();
}
export { Error as component };
