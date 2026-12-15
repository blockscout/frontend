// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AbiParameter } from 'viem';

import type { schemas } from '@blockscout/api-types';

import type { LogEventResult } from './resolve-log-event';

export interface LogTopicItem {
  readonly index: number;
  readonly hex: string;
  readonly parameter: AbiParameter | undefined;
}

export const mapLogTopics = (topics: schemas['Log']['topics'], logEvent: LogEventResult): Array<LogTopicItem> => {
  const parameters = new Map(logEvent.ok ? logEvent.indexedInputs.map(({ topicIndex, abiParameter }) => [ topicIndex, abiParameter ]) : []);

  return topics
    .filter((topic): topic is string => typeof topic === 'string' && topic !== '')
    .map((hex, index) => ({ index, hex, parameter: parameters.get(index) }));
};
