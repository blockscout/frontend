// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiEvent, AbiParameter } from 'viem';

export type EventSignatureSegmentKind = 'name' | 'type' | 'keyword' | 'parameter' | 'punctuation';

export interface EventSignatureSegment {
  readonly kind: EventSignatureSegmentKind;
  readonly text: string;
}

const TUPLE_TYPE = 'tuple';

const SPACE: EventSignatureSegment = { kind: 'punctuation', text: ' ' };
const INPUTS_SEPARATOR: EventSignatureSegment = { kind: 'punctuation', text: ', ' };

const formatType = (abiParameter: AbiParameter): string => {
  if (!abiParameter.type.startsWith(TUPLE_TYPE) || !('components' in abiParameter)) {
    return abiParameter.type;
  }

  const arraySuffix = abiParameter.type.slice(TUPLE_TYPE.length);
  return `(${ abiParameter.components.map(formatType).join(',') })${ arraySuffix }`;
};

const getInputSegments = (input: AbiEvent['inputs'][number]): Array<EventSignatureSegment> => {
  const segments: Array<EventSignatureSegment> = [ { kind: 'type', text: formatType(input) } ];

  if (input.indexed) {
    segments.push(SPACE, { kind: 'keyword', text: 'indexed' });
  }

  if (input.name) {
    segments.push(SPACE, { kind: 'parameter', text: input.name });
  }

  return segments;
};

export const getEventSignatureSegments = (event: AbiEvent): ReadonlyArray<EventSignatureSegment> => [
  { kind: 'name', text: event.name },
  { kind: 'punctuation', text: ' (' },
  ...event.inputs.flatMap((input, index) => index === 0 ? getInputSegments(input) : [ INPUTS_SEPARATOR, ...getInputSegments(input) ]),
  { kind: 'punctuation', text: ')' },
];
