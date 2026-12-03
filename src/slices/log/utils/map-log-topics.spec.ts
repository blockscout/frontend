// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiEvent } from 'viem';
import { toEventSelector } from 'viem';

import type { schemas } from '@blockscout/api-types';

import * as logMocks from 'src/slices/log/mocks/log';

import { describe, expect, it } from 'vitest';

import { mapLogTopics } from './map-log-topics';
import { resolveLogEvent } from './resolve-log-event';

const ADDRESS_TOPIC = '0x00000000000000000000000032ce26d377421954918d8e22389e313663017514';
const TOPIC_OF_TWO = '0x0000000000000000000000000000000000000000000000000000000000000002';

const APPROVAL_ABI = {
  anonymous: false,
  inputs: [
    { indexed: false, name: 'amount', type: 'uint256' },
    { indexed: true, name: 'owner', type: 'address' },
    { indexed: true, name: 'tokenId', type: 'uint256' },
  ],
  name: 'Approval',
  type: 'event',
} satisfies AbiEvent;

const buildLog = (abi: AbiEvent, topics: schemas['Log']['topics']): Pick<schemas['Log'], 'decoded' | 'topics' | 'data'> => ({
  // The generated response type declares `abi` as an empty object, so an event ABI can only be assigned through a cast.
  decoded: { method_call: null, method_id: null, parameters: [], abi: abi as unknown as schemas['DecodedLogInput']['abi'] },
  topics,
  data: TOPIC_OF_TWO,
});

const mapTopicsOf = (log: Pick<schemas['Log'], 'decoded' | 'topics' | 'data'>): Array<[ number, string, string | undefined, string | undefined ]> =>
  mapLogTopics(log.topics, resolveLogEvent(log)).map(({ index, hex, parameter }) => [ index, hex, parameter?.name, parameter?.type ]);

describe('mapLogTopics', () => {
  it('maps the indexed inputs of a regular event to the topics after the selector, in the declared order', () => {
    const selector = toEventSelector(APPROVAL_ABI);

    expect(mapTopicsOf(buildLog(APPROVAL_ABI, [ selector, ADDRESS_TOPIC, TOPIC_OF_TWO, null ]))).toEqual([
      [ 0, selector, undefined, undefined ],
      [ 1, ADDRESS_TOPIC, 'owner', 'address' ],
      [ 2, TOPIC_OF_TWO, 'tokenId', 'uint256' ],
    ]);
  });

  it('maps the indexed inputs of an anonymous event to the topics from the first one', () => {
    const log = buildLog({ ...APPROVAL_ABI, anonymous: true }, [ ADDRESS_TOPIC, TOPIC_OF_TWO, null, null ]);

    expect(mapTopicsOf(log)).toEqual([
      [ 0, ADDRESS_TOPIC, 'owner', 'address' ],
      [ 1, TOPIC_OF_TWO, 'tokenId', 'uint256' ],
    ]);
  });

  it('leaves every topic without a parameter when the log has no known event', () => {
    const log = { ...logMocks.withTupleArrayAbi, decoded: null };

    expect(mapTopicsOf(log)).toEqual([
      [ 0, logMocks.withTupleArrayAbi.topics[0], undefined, undefined ],
      [ 1, logMocks.withTupleArrayAbi.topics[1], undefined, undefined ],
      [ 2, logMocks.withTupleArrayAbi.topics[2], undefined, undefined ],
    ]);
  });

  it('leaves every topic without a parameter when the event does not match the log', () => {
    const log = buildLog(APPROVAL_ABI, [ toEventSelector(APPROVAL_ABI), ADDRESS_TOPIC, null, null ]);

    expect(mapTopicsOf(log)).toEqual([
      [ 0, toEventSelector(APPROVAL_ABI), undefined, undefined ],
      [ 1, ADDRESS_TOPIC, undefined, undefined ],
    ]);
  });
});
