// Node's TypeScript loader does not resolve the Next.js alias used by drafts.ts.
// node --import ./tests/configurator-node.mjs --test tests/compatibility.test.mjs tests/saved-configuration*.test.mjs tests/configuration-handoff.test.mjs
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/service-ticket-validation") {
      return nextResolve(new URL("../src/lib/service-ticket-validation.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});
