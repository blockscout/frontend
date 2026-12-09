// SPDX-License-Identifier: LicenseRef-Blockscout

import { isPlainObject } from 'es-toolkit';
import type { Dictionary, Payload } from 'rollbar';

// Rollbar finds a source map by the URL of the frame's file, and one image is served from many hosts.
// So the maps are uploaded under a placeholder host, and the app host of a frame is rewritten to it.
// The origin has to equal the `--url-prefix` origin of the upload in .github/workflows/release.yml.
// The "Using Source Maps On Many Domains" doc - https://docs.rollbar.com/docs/source-maps
export const SOURCE_MAPS_HOST = 'dynamichost';
const SOURCE_MAPS_ORIGIN = `http://${ SOURCE_MAPS_HOST }`;

function toSourceMapsUrl(fileName: string, appHost: string): string | undefined {
  try {
    const url = new URL(fileName);
    return url.hostname === appHost ? SOURCE_MAPS_ORIGIN + url.pathname + url.search : undefined;
  } catch {
    return undefined;
  }
}

function getFrames(trace: unknown): Array<Dictionary> {
  return isPlainObject(trace) && Array.isArray(trace.frames) ? trace.frames.filter(isPlainObject) : [];
}

function getTraces(payload: Dictionary): Array<unknown> {
  if (!isPlainObject(payload.body)) {
    return [];
  }
  const { trace, trace_chain: traceChain } = payload.body;
  return Array.isArray(traceChain) ? [ ...traceChain, trace ] : [ trace ];
}

// It must not throw: after a throw the SDK removes the transform for the rest of the session, and then
// the client's safe list, which names the placeholder host, drops every report that has a trace.
export function rewriteAppHostInFrames(payload: Dictionary, appHost: string | undefined): void {
  if (!appHost) {
    return;
  }
  for (const frame of getTraces(payload).flatMap(getFrames)) {
    // Stryker disable next-line ConditionalExpression: narrows the file name to a string for the URL parser, which fails on anything else anyway
    if (typeof frame.filename === 'string') {
      frame.filename = toSourceMapsUrl(frame.filename, appHost) ?? frame.filename;
    }
  }
}

export function buildClientPayload(codeVersion: string | undefined): NonNullable<Payload['client']> {
  return {
    javascript: {
      source_map_enabled: true,
      code_version: codeVersion,
    },
  };
}
