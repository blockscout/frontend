// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiEvent } from 'viem';
import { encodeAbiParameters, toEventSelector } from 'viem';

import type { schemas } from '@blockscout/api-types';

import * as logMocks from 'src/slices/log/mocks/log';

import { describe, expect, it } from 'vitest';

import { resolveLogEvent } from './resolve-log-event';

type LogEventSource = Parameters<typeof resolveLogEvent>[0];

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const RECIPIENT = '0x32ce26D377421954918D8E22389e313663017514';
const RECIPIENT_TOPIC = '0x00000000000000000000000032ce26d377421954918d8e22389e313663017514';
const ORDER_HASH = '0xf0ddc1a089d95fc5eb13d4d8e7a9b3315f67bfe5f0a4b4bc341074951ef9859c';
const TOPIC_OF_ONE = '0x0000000000000000000000000000000000000000000000000000000000000001';
const TOPIC_OF_TWO = '0x0000000000000000000000000000000000000000000000000000000000000002';

const NESTED_TUPLE_ABI = {
  anonymous: false,
  inputs: [
    { indexed: true, name: 'maker', type: 'address' },
    {
      indexed: false,
      name: 'order',
      type: 'tuple',
      components: [
        { name: 'salt', type: 'uint256' },
        {
          name: 'fee',
          type: 'tuple',
          components: [
            { name: 'recipient', type: 'address' },
            { name: 'bps', type: 'uint16' },
          ],
        },
      ],
    },
  ],
  name: 'OrderPlaced',
  type: 'event',
} satisfies AbiEvent;

const TRANSFER_ABI = {
  anonymous: false,
  inputs: [
    { indexed: true, name: 'from', type: 'address' },
    { indexed: true, name: 'to', type: 'address' },
    { indexed: true, name: 'tokenId', type: 'uint256' },
  ],
  name: 'Transfer',
  type: 'event',
} satisfies AbiEvent;

const FLAGGED_ABI = {
  anonymous: false,
  inputs: [
    { indexed: true, name: 'isActive', type: 'bool' },
    { indexed: true, name: 'label', type: 'string' },
    { indexed: true, name: 'ids', type: 'uint256[]' },
  ],
  name: 'Flagged',
  type: 'event',
} satisfies AbiEvent;

const SIGNED_ABI = {
  anonymous: false,
  inputs: [
    { indexed: true, name: 'signature', type: 'bytes' },
  ],
  name: 'Signed',
  type: 'event',
} satisfies AbiEvent;

const AMOUNT_ABI = {
  anonymous: false,
  inputs: [
    { indexed: false, name: 'amount', type: 'uint256' },
  ],
  name: 'Amount',
  type: 'event',
} satisfies AbiEvent;

const NESTED_TUPLE_VALUE = { salt: BigInt(7), fee: { recipient: RECIPIENT, bps: 250 } } as const;
const NESTED_TUPLE_DATA = encodeAbiParameters([ NESTED_TUPLE_ABI.inputs[1] ], [ NESTED_TUPLE_VALUE ]);

const buildLog = (abi: unknown, data: string, topics: schemas['Log']['topics'], methodCall: string | null = null): LogEventSource => ({
  // The generated response type declares `abi` as an empty object, so an event ABI can only be assigned through a cast.
  decoded: { method_call: methodCall, method_id: null, parameters: [], abi: abi as schemas['DecodedLogInput']['abi'] },
  topics,
  data,
});

const withoutAbi = (log: schemas['Log'], methodCall: string | null): LogEventSource =>
  buildLog(undefined, log.data, log.topics, methodCall);

describe('resolveLogEvent', () => {
  describe('with the event ABI of the response', () => {
    it('returns the event', () => {
      const result = resolveLogEvent(logMocks.withTupleArrayAbi);

      expect(result.ok && result.event).toMatchObject({ type: 'event', name: 'OrderFulfilled' });
    });

    it('decodes the non-indexed inputs of an event with tuple arrays, in the declared order', () => {
      const result = resolveLogEvent(logMocks.withTupleArrayAbi);

      expect(result.ok && result.nonIndexedInputs.map(({ abiParameter }) => abiParameter.name))
        .toEqual([ 'orderHash', 'recipient', 'offer', 'consideration' ]);
      expect(result.ok && result.nonIndexedInputs.map(({ value }) => value)).toEqual([
        ORDER_HASH,
        RECIPIENT,
        [
          { itemType: 0, token: ZERO_ADDRESS, identifier: BigInt(0), amount: BigInt('89100000000000000') },
          { itemType: 0, token: ZERO_ADDRESS, identifier: BigInt(0), amount: BigInt('900000000000000') },
        ],
        [],
      ]);
    });

    it('keeps the tuple components on the returned ABI parameter', () => {
      const result = resolveLogEvent(logMocks.withTupleArrayAbi);

      expect(result.ok && result.nonIndexedInputs[2].abiParameter).toMatchObject({
        type: 'tuple[]',
        components: [ { name: 'itemType' }, { name: 'token' }, { name: 'identifier' }, { name: 'amount' } ],
      });
    });

    it('decodes a nested tuple with its fields named', () => {
      const result = resolveLogEvent(buildLog(NESTED_TUPLE_ABI, NESTED_TUPLE_DATA, [ toEventSelector(NESTED_TUPLE_ABI), RECIPIENT_TOPIC, null, null ]));

      expect(result.ok && result.nonIndexedInputs).toEqual([
        { abiParameter: NESTED_TUPLE_ABI.inputs[1], value: NESTED_TUPLE_VALUE },
      ]);
    });

    it('maps the indexed inputs to the topics after the selector', () => {
      const result = resolveLogEvent(logMocks.withTupleArrayAbi);

      expect(result.ok && result.indexedInputs).toMatchObject([
        { abiParameter: { name: 'offerer', type: 'address' }, topicIndex: 1, value: RECIPIENT },
        { abiParameter: { name: 'zone', type: 'address' }, topicIndex: 2, value: ZERO_ADDRESS },
      ]);
    });

    it('decodes an indexed value of a static type and leaves a hashed one as its topic', () => {
      const topics = [ toEventSelector(FLAGGED_ABI), TOPIC_OF_ONE, ORDER_HASH, RECIPIENT_TOPIC ];
      const result = resolveLogEvent(buildLog(FLAGGED_ABI, '0x', topics));

      expect(result.ok && result.indexedInputs.map(({ value }) => value)).toEqual([ true, ORDER_HASH, RECIPIENT_TOPIC ]);
    });

    it('leaves an indexed bytes value as its topic', () => {
      const result = resolveLogEvent(buildLog(SIGNED_ABI, '0x', [ toEventSelector(SIGNED_ABI), ORDER_HASH ]));

      expect(result.ok && result.indexedInputs.map(({ value }) => value)).toEqual([ ORDER_HASH ]);
    });

    it.each([
      [ '0x', '0x' ],
      [ 'empty', '' ],
    ])('resolves an event that has no non-indexed inputs with an empty list of them when the data is %s', (_, data) => {
      const topics = [ toEventSelector(TRANSFER_ABI), RECIPIENT_TOPIC, RECIPIENT_TOPIC, TOPIC_OF_TWO ];
      const result = resolveLogEvent(buildLog(TRANSFER_ABI, data, topics));

      expect(result.ok && result.nonIndexedInputs).toEqual([]);
      expect(result.ok && result.indexedInputs.map(({ value }) => value)).toEqual([ RECIPIENT, RECIPIENT, BigInt(2) ]);
    });

    it('accepts an ABI input that has no name', () => {
      const abi = { ...TRANSFER_ABI, inputs: [ ...TRANSFER_ABI.inputs.slice(0, 2), { indexed: true, type: 'uint256' } ] };
      const topics = [ toEventSelector(TRANSFER_ABI), RECIPIENT_TOPIC, RECIPIENT_TOPIC, TOPIC_OF_TWO ];
      const result = resolveLogEvent(buildLog(abi, '0x', topics));

      expect(result.ok && result.indexedInputs.map(({ value }) => value)).toEqual([ RECIPIENT, RECIPIENT, BigInt(2) ]);
    });

    it('does not fall back to the call signature when the ABI does not match the log', () => {
      const log = buildLog(TRANSFER_ABI, logMocks.withTupleArrayAbi.data, logMocks.withTupleArrayAbi.topics, logMocks.withTupleArrayAbi.decoded?.method_call);

      expect(resolveLogEvent(log)).toEqual({ ok: false, reason: 'selector_mismatch' });
    });
  });

  describe('with the call signature', () => {
    const METHOD_CALL = logMocks.withTupleArrayAbi.decoded?.method_call ?? null;

    it.each([
      [ 'absent', undefined ],
      [ 'null', null ],
      [ 'an empty object', {} ],
      [ 'not an event', { ...TRANSFER_ABI, type: 'function' } ],
      [ 'an event with a tuple input that has no components', { ...TRANSFER_ABI, inputs: [ { name: 'order', type: 'tuple' } ] } ],
      [ 'an event with an input that has no type', { ...TRANSFER_ABI, inputs: [ { name: 'from', indexed: true } ] } ],
      [ 'an event with an input whose name is not a string', { ...TRANSFER_ABI, inputs: [ { name: 42, type: 'address', indexed: true } ] } ],
      [ 'an event without a name', { ...TRANSFER_ABI, name: undefined } ],
    ])('resolves the event from the call signature when the ABI is %s', (_, abi) => {
      const result = resolveLogEvent(buildLog(abi, logMocks.withTupleArrayAbi.data, logMocks.withTupleArrayAbi.topics, METHOD_CALL));

      expect(result.ok && result.event.name).toBe('OrderFulfilled');
    });

    it('decodes the inputs, with the unnamed tuple fields as positional values', () => {
      const result = resolveLogEvent(withoutAbi(logMocks.withTupleArrayAbi, METHOD_CALL));

      expect(result.ok && result.indexedInputs.map(({ abiParameter, value }) => [ abiParameter.name, value ]))
        .toEqual([ [ 'offerer', RECIPIENT ], [ 'zone', ZERO_ADDRESS ] ]);
      expect(result.ok && result.nonIndexedInputs.map(({ abiParameter, value }) => [ abiParameter.name, value ])).toEqual([
        [ 'orderHash', ORDER_HASH ],
        [ 'recipient', RECIPIENT ],
        [ 'offer', [ [ 0, ZERO_ADDRESS, BigInt(0), BigInt('89100000000000000') ], [ 0, ZERO_ADDRESS, BigInt(0), BigInt('900000000000000') ] ] ],
        [ 'consideration', [] ],
      ]);
    });

    it.each([
      [ 'the log has no decoded data', { decoded: null, topics: logMocks.withTupleArrayAbi.topics, data: logMocks.withTupleArrayAbi.data } ],
      [ 'the call signature is null', withoutAbi(logMocks.withTupleArrayAbi, null) ],
      [ 'the call signature is empty', withoutAbi(logMocks.withTupleArrayAbi, '') ],
      [ 'the call signature cannot be parsed', withoutAbi(logMocks.withTupleArrayAbi, 'OrderFulfilled(bytes32 orderHash, duck') ],
      [ 'the call signature has an unknown type', withoutAbi(logMocks.withTupleArrayAbi, 'OrderFulfilled(duck orderHash)') ],
    ])('reports no event when %s', (_, log) => {
      expect(resolveLogEvent(log)).toEqual({ ok: false, reason: 'no_event' });
    });
  });

  describe('match against the log', () => {
    it.each([
      [ 'the first topic is the selector of another event', { ...logMocks.withTupleArrayAbi, topics: [ toEventSelector(TRANSFER_ABI), null, null, null ] } ],
      [ 'the log has no topics', { ...logMocks.withTupleArrayAbi, topics: [] } ],
    ])('reports a selector mismatch when %s', (_, log) => {
      expect(resolveLogEvent(log)).toEqual({ ok: false, reason: 'selector_mismatch' });
    });

    it.each([
      [ 'the log has fewer topics than the event has indexed inputs', [ toEventSelector(FLAGGED_ABI), TOPIC_OF_TWO, null, null ] ],
      [ 'the log has more topics than the event has indexed inputs', [ toEventSelector(NESTED_TUPLE_ABI), RECIPIENT_TOPIC, RECIPIENT_TOPIC, null ] ],
      [ 'a topic does not hold a value of its type', [ toEventSelector(FLAGGED_ABI), TOPIC_OF_TWO, ORDER_HASH, RECIPIENT_TOPIC ] ],
      [ 'a topic is not hex', [ toEventSelector(FLAGGED_ABI), 'duck', ORDER_HASH, RECIPIENT_TOPIC ] ],
      [ 'a topic of a hashed value is not hex', [ toEventSelector(FLAGGED_ABI), TOPIC_OF_ONE, 'duck', RECIPIENT_TOPIC ] ],
    ])('reports a topics mismatch when %s', (_, topics) => {
      const abi = topics[0] === toEventSelector(FLAGGED_ABI) ? FLAGGED_ABI : NESTED_TUPLE_ABI;
      const data = abi === FLAGGED_ABI ? '0x' : NESTED_TUPLE_DATA;

      expect(resolveLogEvent(buildLog(abi, data, topics))).toEqual({ ok: false, reason: 'topics_mismatch' });
    });

    it.each([
      [ 'the data is shorter than the event requires', { ...logMocks.withTupleArrayAbi, data: logMocks.withTupleArrayAbi.data.slice(0, 130) } ],
      [ 'the data is empty and the event has non-indexed inputs', { ...logMocks.withTupleArrayAbi, data: '0x' } ],
      [ 'the data is not hex', { ...logMocks.withTupleArrayAbi, data: 'duck' } ],
      [ 'the data has hex digits but no 0x prefix', buildLog(AMOUNT_ABI, 'zz' + TOPIC_OF_TWO.slice(2), [ toEventSelector(AMOUNT_ABI) ]) ],
      [
        'the data is not empty and the event has no non-indexed inputs',
        buildLog(TRANSFER_ABI, ORDER_HASH, [ toEventSelector(TRANSFER_ABI), RECIPIENT_TOPIC, RECIPIENT_TOPIC, TOPIC_OF_TWO ]),
      ],
    ])('reports a data mismatch when %s', (_, log) => {
      expect(resolveLogEvent(log)).toEqual({ ok: false, reason: 'data_mismatch' });
    });
  });

  describe('anonymous event', () => {
    const ANONYMOUS_ABI = { ...NESTED_TUPLE_ABI, anonymous: true };

    it('maps the indexed inputs to the topics from the first one', () => {
      const result = resolveLogEvent(buildLog(ANONYMOUS_ABI, NESTED_TUPLE_DATA, [ RECIPIENT_TOPIC, null, null, null ]));

      expect(result.ok && result.indexedInputs).toEqual([
        { abiParameter: ANONYMOUS_ABI.inputs[0], topicIndex: 0, value: RECIPIENT },
      ]);
      expect(result.ok && result.nonIndexedInputs[0].value).toEqual(NESTED_TUPLE_VALUE);
    });

    it('reports a topics mismatch when a topic is missing', () => {
      expect(resolveLogEvent(buildLog(ANONYMOUS_ABI, NESTED_TUPLE_DATA, []))).toEqual({ ok: false, reason: 'topics_mismatch' });
    });
  });
});
