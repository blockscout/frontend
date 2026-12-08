// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiEvent } from 'viem';

import { describe, expect, it } from 'vitest';

import type { EventSignatureSegment } from './event-signature-segments';
import { getEventSignatureSegments } from './event-signature-segments';

const SPENT_ITEM_COMPONENTS = [
  { name: 'itemType', type: 'uint8' },
  { name: 'token', type: 'address' },
];

const buildEvent = (inputs: AbiEvent['inputs']): AbiEvent => ({ type: 'event', name: 'OrderFulfilled', inputs });

const toText = (segments: ReadonlyArray<EventSignatureSegment>): string => segments.map(({ text }) => text).join('');

describe('getEventSignatureSegments', () => {
  it('tells the event name, the type and the parameter name apart', () => {
    const segments = getEventSignatureSegments(buildEvent([ { name: 'orderHash', type: 'bytes32', indexed: false } ]));

    expect(segments).toEqual([
      { kind: 'name', text: 'OrderFulfilled' },
      { kind: 'punctuation', text: ' (' },
      { kind: 'type', text: 'bytes32' },
      { kind: 'punctuation', text: ' ' },
      { kind: 'parameter', text: 'orderHash' },
      { kind: 'punctuation', text: ')' },
    ]);
  });

  it('puts the indexed keyword between the type and the name of an indexed parameter', () => {
    const segments = getEventSignatureSegments(buildEvent([ { name: 'offerer', type: 'address', indexed: true } ]));

    expect(segments.slice(2, -1)).toEqual([
      { kind: 'type', text: 'address' },
      { kind: 'punctuation', text: ' ' },
      { kind: 'keyword', text: 'indexed' },
      { kind: 'punctuation', text: ' ' },
      { kind: 'parameter', text: 'offerer' },
    ]);
  });

  it('writes a tuple as its component types in parentheses', () => {
    const segments = getEventSignatureSegments(buildEvent([ { name: 'item', type: 'tuple', components: SPENT_ITEM_COMPONENTS } ]));

    expect(segments).toContainEqual({ kind: 'type', text: '(uint8,address)' });
  });

  it('keeps the array suffix of an array of tuples', () => {
    const segments = getEventSignatureSegments(buildEvent([
      { name: 'offer', type: 'tuple[]', components: SPENT_ITEM_COMPONENTS },
      { name: 'pairs', type: 'tuple[2][]', components: SPENT_ITEM_COMPONENTS },
    ]));

    expect(toText(segments)).toBe('OrderFulfilled ((uint8,address)[] offer, (uint8,address)[2][] pairs)');
  });

  it('writes a tuple nested in a tuple the same way', () => {
    const segments = getEventSignatureSegments(buildEvent([ {
      name: 'order',
      type: 'tuple',
      components: [
        { name: 'id', type: 'uint256' },
        { name: 'items', type: 'tuple[]', components: SPENT_ITEM_COMPONENTS },
      ],
    } ]));

    expect(segments).toContainEqual({ kind: 'type', text: '(uint256,(uint8,address)[])' });
  });

  it('writes a tuple that has no components as its type', () => {
    const segments = getEventSignatureSegments(buildEvent([ { name: 'order', type: 'tuple' } ]));

    expect(segments).toContainEqual({ kind: 'type', text: 'tuple' });
  });

  it('writes an unnamed parameter as its type alone', () => {
    const segments = getEventSignatureSegments(buildEvent([
      { type: 'uint256', indexed: true },
      { name: '', type: 'address' },
    ]));

    expect(segments.filter(({ kind }) => kind === 'parameter')).toEqual([]);
    expect(toText(segments)).toBe('OrderFulfilled (uint256 indexed, address)');
  });

  it('separates the parameters with a comma', () => {
    const segments = getEventSignatureSegments(buildEvent([
      { name: 'from', type: 'address', indexed: true },
      { name: 'value', type: 'uint256' },
    ]));

    expect(toText(segments)).toBe('OrderFulfilled (address indexed from, uint256 value)');
  });

  it('writes an event with no parameters as empty parentheses', () => {
    expect(toText(getEventSignatureSegments(buildEvent([])))).toBe('OrderFulfilled ()');
  });
});
