// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { CSP_NONCE_HEADER } from 'src/server/constants';
import * as csp from 'src/server/csp/index';
import * as middlewares from 'src/server/middlewares/index';

import appConfig from 'src/config';

const adsBannerFeature = appConfig.features.adsBanner;
const adsTextFeature = appConfig.features.adsText;
const shouldUseCspNonce =
  (adsBannerFeature.isEnabled && adsBannerFeature.provider === 'sevio') ||
  (adsTextFeature.isEnabled && adsTextFeature.provider === 'sevio');

export async function proxy(req: NextRequest) {
  const start = Date.now();

  const nodeApiPathCaseResponse = middlewares.nodeApiPathCase(req);
  if (nodeApiPathCaseResponse) {
    return nodeApiPathCaseResponse;
  }

  const isPageRequest = req.headers.get('accept')?.includes('text/html');

  if (!isPageRequest) {
    return;
  }

  const accountResponse = middlewares.account(req);
  if (accountResponse) {
    return accountResponse;
  }

  const res = NextResponse.next();

  middlewares.appProfile(req, res);
  middlewares.colorTheme(req, res);
  middlewares.addressFormat(req, res);
  middlewares.scamTokens(req, res);
  middlewares.poorReputationTokens(req, res);

  const end = Date.now();

  const nonce = shouldUseCspNonce ? crypto.randomUUID().replaceAll('-', '') : undefined;
  const cspHeader = await csp.get(req, nonce);

  res.headers.append('Content-Security-Policy', cspHeader);
  res.headers.append('Server-Timing', `middleware;dur=${ end - start }`);
  res.headers.append('Docker-ID', process.env.HOSTNAME || '');

  if (nonce) {
    res.headers.append(CSP_NONCE_HEADER, nonce);
  }

  return res;
}

export const config = {
  matcher: [ '/', '/:notunderscore((?!_next).+)' ],
};
