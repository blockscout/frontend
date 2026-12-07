// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiEvent, AbiParameter, Hex } from 'viem';
import { decodeAbiParameters, isHex, parseAbiItem, toEventSelector } from 'viem';

import type { schemas } from '@blockscout/api-types';

export interface DecodedLogInput {
  readonly abiParameter: AbiParameter;
  readonly value: unknown;
}

export interface DecodedLogTopic extends DecodedLogInput {
  readonly topicIndex: number;
}

export type LogEventFailure = 'no_event' | 'selector_mismatch' | 'topics_mismatch' | 'data_mismatch';

export type LogEventResult =
  {
    readonly ok: true;
    readonly event: AbiEvent;
    readonly indexedInputs: ReadonlyArray<DecodedLogTopic>;
    readonly nonIndexedInputs: ReadonlyArray<DecodedLogInput>;
  } |
  { readonly ok: false; readonly reason: LogEventFailure };

type LogEventSource = Pick<schemas['Log'], 'decoded' | 'topics' | 'data'>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isAbiParameter = (value: unknown): value is AbiParameter => {
  if (!isRecord(value) || typeof value.type !== 'string') {
    return false;
  }

  if (value.name !== undefined && typeof value.name !== 'string') {
    return false;
  }

  if (!value.type.startsWith('tuple')) {
    return true;
  }

  return Array.isArray(value.components) && value.components.every(isAbiParameter);
};

const isAbiEvent = (value: unknown): value is AbiEvent =>
  isRecord(value) &&
  value.type === 'event' &&
  typeof value.name === 'string' &&
  Array.isArray(value.inputs) &&
  value.inputs.every(isAbiParameter);

const parseCallSignature = (methodCall: string | null | undefined): AbiEvent | undefined => {
  // Stryker disable next-line ConditionalExpression: parseAbiItem throws on "event ", "event null" and "event undefined", and the catch returns undefined
  if (!methodCall) {
    return;
  }

  try {
    const signature: string = `event ${ methodCall }`;
    const abiItem = parseAbiItem(signature);
    // Stryker disable next-line ConditionalExpression: the "event " prefix makes parseAbiItem return an event or throw; the check narrows AbiItem to AbiEvent
    return abiItem.type === 'event' ? abiItem : undefined;
  } catch {
    return;
  }
};

const findEvent = (decoded: LogEventSource['decoded']): AbiEvent | undefined => {
  const abiEvent: unknown = decoded?.abi;
  return isAbiEvent(abiEvent) ? abiEvent : parseCallSignature(decoded?.method_call);
};

const hasSelector = (event: AbiEvent, topic: Hex | undefined): boolean => {
  try {
    return topic?.toLowerCase() === toEventSelector(event);
  } catch {
    return false;
  }
};

// An indexed value of a dynamic type is stored in its topic as a keccak256 hash, so the topic is all there is to show.
const isHashedInTopic = (type: string): boolean => type === 'string' || type === 'bytes' || type.endsWith(']') || type.startsWith('tuple');

const decodeTopics = (event: AbiEvent, topics: ReadonlyArray<Hex>): ReadonlyArray<DecodedLogTopic> | undefined => {
  const indexedInputs = event.inputs.filter((input) => input.indexed);
  const firstTopicIndex = event.anonymous ? 0 : 1;

  if (indexedInputs.length !== topics.length - firstTopicIndex) {
    return;
  }

  try {
    return indexedInputs.map((abiParameter, index) => {
      const topicIndex = firstTopicIndex + index;
      const topic = topics[topicIndex];
      const value = isHashedInTopic(abiParameter.type) ? topic : decodeAbiParameters([ abiParameter ], topic)[0];
      return { abiParameter, topicIndex, value };
    });
  } catch {
    return;
  }
};

const decodeData = (event: AbiEvent, rawData: string): ReadonlyArray<DecodedLogInput> | undefined => {
  const nonIndexedInputs = event.inputs.filter((input) => !input.indexed);
  const data = rawData === '' ? '0x' : rawData;

  // Stryker disable next-line ConditionalExpression: non-hex data fails the '0x' check or throws in decodeAbiParameters; the guard narrows it to Hex
  if (!isHex(data)) {
    return;
  }

  if (nonIndexedInputs.length === 0) {
    return data === '0x' ? [] : undefined;
  }

  try {
    const values = decodeAbiParameters(nonIndexedInputs, data);
    return nonIndexedInputs.map((abiParameter, index) => ({ abiParameter, value: values[index] }));
  } catch {
    return;
  }
};

export const resolveLogEvent = ({ decoded, topics, data }: LogEventSource): LogEventResult => {
  const event = findEvent(decoded);

  if (!event) {
    return { ok: false, reason: 'no_event' };
  }

  // Stryker disable next-line ConditionalExpression: the response type and JSON rule out an undefined topic; the operand is a defensive guard
  const logTopics = topics.filter((topic) => topic !== null && topic !== undefined);

  if (!logTopics.every((topic): topic is Hex => isHex(topic))) {
    return { ok: false, reason: 'topics_mismatch' };
  }

  if (!event.anonymous && !hasSelector(event, logTopics[0])) {
    return { ok: false, reason: 'selector_mismatch' };
  }

  const indexedInputs = decodeTopics(event, logTopics);

  if (!indexedInputs) {
    return { ok: false, reason: 'topics_mismatch' };
  }

  const nonIndexedInputs = decodeData(event, data);

  if (!nonIndexedInputs) {
    return { ok: false, reason: 'data_mismatch' };
  }

  return { ok: true, event, indexedInputs, nonIndexedInputs };
};
