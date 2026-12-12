// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

// The literal segments of the `/node-api/...` rewrite sources in src/server/rewrites.js.
const ANY_CASE_REWRITE_PREFIX = /^\/node-api(?:\/proxy)?(?:\/|$)/i;

function decodePathname(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

// Next.js matches the `/node-api/...` rewrites case-insensitively, so /NODE-API/metrics reaches the
// same handler as /node-api/metrics, and /node-api/PROXY/... the same as /node-api/proxy/....
// Infrastructure in front of the app (an ingress that allow-lists /node-api/metrics, for example)
// matches paths case-sensitively, and a case variant slips past it. Only the exact lowercase, unencoded
// spelling of the rewrite's literal segments is served; any other gets a 404 before the rewrite runs.
export default function nodeApiPathCase(req: NextRequest): NextResponse | undefined {
  const { pathname } = req.nextUrl;
  const prefix = decodePathname(pathname).match(ANY_CASE_REWRITE_PREFIX)?.[0];

  if (prefix && !pathname.startsWith(prefix.toLowerCase())) {
    return new NextResponse(null, { status: 404 });
  }
}
