// Per-request chrome for the host-owned pages (`/`, `/docs/versions`).
//
// zudo-doc 15 builds the route context from the request's content view.
// `createChromeLoader` reuses that context for every view of the same revision.

import { createChromeLoader } from "@takazudo/zudo-doc/chrome";
import type { RouteContextPayload } from "@takazudo/zudo-doc/route-context";
import { routeContext } from "virtual:zudo-doc-route-context";
import { chromeBindings } from "virtual:zudo-doc-chrome-bindings";

const payload = routeContext as unknown as RouteContextPayload;

/** Route context + chrome for a request's content view. */
export const loadPage = createChromeLoader(payload, chromeBindings);
