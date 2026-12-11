// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const NODE_API_PREFIX = '/node-api';
const ANY_CASE_NODE_API_PREFIX = /^\/node-api(?:\/|$)/i;

function decodePathname(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

// Next.js matches the `/node-api/:slug*` rewrite case-insensitively, so /NODE-API/metrics reaches the
// same handler as /node-api/metrics. Infrastructure in front of the app (an ingress that allow-lists
// /node-api/metrics, for example) matches paths case-sensitively, and a case variant slips past it.
// Only the exact lowercase, unencoded prefix is served; any other spelling gets a 404 before the rewrite runs.
export default function nodeApiPathCase(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const decoded = decodePathname(pathname);

  if (ANY_CASE_NODE_API_PREFIX.test(decoded) && !pathname.startsWith(NODE_API_PREFIX)) {
    return new NextResponse(null, { status: 404 });
  }
}
