// SPDX-License-Identifier: LicenseRef-Blockscout

import { Splitter } from '@chakra-ui/react';
import React from 'react';

import type { ResizableSplit } from './utils/useResizableSplit';

interface Props {
  readonly split: ResizableSplit;
  readonly start: React.ReactNode;
  readonly end: React.ReactNode;
  readonly resizeTriggerProps: Omit<Splitter.ResizeTriggerProps, 'id'>;
  readonly endPanelProps?: Omit<Splitter.PanelProps, 'id'>;
}

const CodeEditorResizableSplit = ({ split, start, end, resizeTriggerProps, endPanelProps }: Props) => {
  const { rootRef, panelIds: [ startId, endId ], ...splitterProps } = split;

  return (
    <Splitter.Root ref={ rootRef } { ...splitterProps }>
      <Splitter.Panel id={ startId }>
        { start }
      </Splitter.Panel>
      <Splitter.ResizeTrigger id={ `${ startId }:${ endId }` } { ...resizeTriggerProps }>
        { /* The separator line and the thumb Chakra renders by default are left out */ }
        { null }
      </Splitter.ResizeTrigger>
      <Splitter.Panel id={ endId } { ...endPanelProps }>
        { end }
      </Splitter.Panel>
    </Splitter.Root>
  );
};

export default CodeEditorResizableSplit;
