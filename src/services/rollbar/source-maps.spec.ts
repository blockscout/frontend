import { describe, expect, it } from 'vitest';

import { buildClientPayload, rewriteAppHostInFrames } from './source-maps';

const APP_HOST = 'eth.blockscout.com';

interface Frame {
  readonly filename: unknown;
  readonly lineno: number;
  readonly colno: number;
  readonly method: string;
}

function frame(filename: unknown): Frame {
  return { filename, lineno: 1, colno: 22318, method: 'O' };
}

describe('rewriteAppHostInFrames', () => {
  it('should point a frame on the app host to the placeholder host, keeping the path', () => {
    const payload = {
      body: { trace: { frames: [ frame('https://eth.blockscout.com/_next/static/chunks/28-5sl6k-7cuz.js') ] } },
    };

    rewriteAppHostInFrames(payload, APP_HOST);

    expect(payload.body.trace.frames).toEqual([ frame('http://dynamichost/_next/static/chunks/28-5sl6k-7cuz.js') ]);
  });

  it('should drop the port, the protocol and the query of the app, which the uploaded maps do not carry', () => {
    const payload = {
      body: { trace: { frames: [ frame('http://localhost:3000/_next/static/chunks/0a1b.js?dpl=42') ] } },
    };

    rewriteAppHostInFrames(payload, 'localhost');

    expect(payload.body.trace.frames).toEqual([ frame('http://dynamichost/_next/static/chunks/0a1b.js') ]);
  });

  it('should rewrite every trace of a chain of causes', () => {
    const payload = {
      body: {
        trace_chain: [
          { frames: [ frame('https://eth.blockscout.com/_next/static/chunks/first.js') ] },
          { frames: [ frame('https://eth.blockscout.com/_next/static/chunks/second.js') ] },
        ],
      },
    };

    rewriteAppHostInFrames(payload, APP_HOST);

    expect(payload.body.trace_chain).toEqual([
      { frames: [ frame('http://dynamichost/_next/static/chunks/first.js') ] },
      { frames: [ frame('http://dynamichost/_next/static/chunks/second.js') ] },
    ]);
  });

  it('should leave a frame of another host as it is', () => {
    const frames = [
      frame('https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor.js'),
      frame('https://base.blockscout.com/_next/static/chunks/28-5sl6k-7cuz.js'),
      frame('https://not-eth.blockscout.com/_next/static/chunks/28-5sl6k-7cuz.js'),
      frame('chrome-extension://abc/eth.blockscout.com/inpage.js'),
    ];
    const payload = { body: { trace: { frames: structuredClone(frames) } } };

    rewriteAppHostInFrames(payload, APP_HOST);

    expect(payload.body.trace.frames).toEqual(frames);
  });

  it('should leave a file name that is not a URL as it is', () => {
    const frames = [ frame('(unknown)'), frame('<anonymous>'), frame('/app/.next/server/chunks/ssr/0a1b.js'), frame(undefined) ];
    const payload = { body: { trace: { frames: structuredClone(frames) } } };

    rewriteAppHostInFrames(payload, APP_HOST);

    expect(payload.body.trace.frames).toEqual(frames);
  });

  it.each([ undefined, '' ])('should rewrite nothing when the app host is %o, not even a frame that has no host', (appHost) => {
    const frames = [
      frame('https://eth.blockscout.com/_next/static/chunks/28-5sl6k-7cuz.js'),
      frame('file:///app/.next/static/chunks/28-5sl6k-7cuz.js'),
    ];
    const payload = { body: { trace: { frames: structuredClone(frames) } } };

    rewriteAppHostInFrames(payload, appHost);

    expect(payload.body.trace.frames).toEqual(frames);
  });

  it.each([
    [ 'a message report', { body: { message: { body: 'Client fetch failed' } } } ],
    [ 'a payload with no body', {} ],
    [ 'a trace with no frames', { body: { trace: { exception: { 'class': 'TypeError' } } } } ],
    [ 'frames that are not a list', { body: { trace: { frames: 'at O (chunk.js:1:1)' } } } ],
    [ 'a frame that is not an object', { body: { trace: { frames: [ null, 'at O (chunk.js:1:1)' ] } } } ],
    [ 'a chain with a broken trace', { body: { trace_chain: [ null, { frames: null } ] } } ],
  ])('should not throw on %s and should leave it as it is', (_name, payload) => {
    const original = structuredClone(payload);

    expect(() => rewriteAppHostInFrames(payload, APP_HOST)).not.toThrow();
    expect(payload).toEqual(original);
  });
});

describe('buildClientPayload', () => {
  it('should turn source maps on for the code version of the build', () => {
    expect(buildClientPayload('v2.13.0')).toEqual({
      javascript: { source_map_enabled: true, code_version: 'v2.13.0' },
    });
  });
});
