// SPDX-License-Identifier: LicenseRef-Blockscout

import { chakra } from '@chakra-ui/react';
import React from 'react';
import type { AbiEvent } from 'viem';

import { Skeleton } from 'src/toolkit/chakra/skeleton';

import type { EventSignatureSegmentKind } from '../utils/event-signature-segments';
import { getEventSignatureSegments } from '../utils/event-signature-segments';

interface Props {
  event: AbiEvent;
  isLoading: boolean | undefined;
}

const NAME_COLOR = { _light: 'yellow.600', _dark: 'yellow.200' };

const SEGMENT_COLORS: Record<EventSignatureSegmentKind, { _light: string; _dark: string }> = {
  name: NAME_COLOR,
  parameter: NAME_COLOR,
  punctuation: NAME_COLOR,
  type: { _light: 'teal.600', _dark: 'teal.300' },
  keyword: { _light: 'purple.600', _dark: 'purple.300' },
};

const LogEventSignature = ({ event, isLoading }: Props) => {
  const segments = React.useMemo(() => getEventSignatureSegments(event), [ event ]);

  return (
    <Skeleton loading={ isLoading } overflowWrap="anywhere">
      { segments.map(({ kind, text }, index) => (
        <chakra.span key={ index } color={ SEGMENT_COLORS[kind] }>{ text }</chakra.span>
      )) }
    </Skeleton>
  );
};

export default React.memo(LogEventSignature);
