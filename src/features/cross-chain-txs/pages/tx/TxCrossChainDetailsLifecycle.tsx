// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import type { InterchainMessage } from '@blockscout/interchain-indexer-types';

import BlockEntityInterchain from 'src/slices/block/components/entity/BlockEntityInterchain';
import TxEntityInterchain from 'src/slices/tx/components/entity/TxEntityInterchain';

import TimeFormatToggle from 'src/shared/date-and-time/TimeFormatToggle';
import TimeWithTooltip from 'src/shared/date-and-time/TimeWithTooltip';
import DetailedInfoTimestamp from 'src/shared/detailed-info/DetailedInfoTimestamp';
import ChainLabel from 'src/shared/external-chains/ChainLabel';
import { Root, Item, Trigger, ItemContent, ItemBody, ItemRow } from 'src/shared/lifecycle/accordion/LifecycleAccordion';

import { Badge } from 'src/toolkit/chakra/badge';
import { Skeleton } from 'src/toolkit/chakra/skeleton';

import type { LifecycleStep, LifecycleStepRow, MessageLifecycle } from '../../utils/message-lifecycle';
import { buildMessageLifecycle } from '../../utils/message-lifecycle';
import { getOpInteropExtra } from '../../utils/op-interop';
import { buildOpInteropMessageLifecycle } from '../../utils/op-interop-lifecycle';

const EXPANDED_STEPS = [ 'initiated', 'completed' ];

interface Props {
  data: InterchainMessage;
  isLoading?: boolean;
}

function buildLifecycle(message: InterchainMessage): MessageLifecycle {
  const opInteropExtra = getOpInteropExtra(message);
  return opInteropExtra ? buildOpInteropMessageLifecycle(message, opInteropExtra) : buildMessageLifecycle(message);
}

const TxCrossChainDetailsLifecycle = ({ data, isLoading }: Props) => {
  const lifecycle = buildLifecycle(data);

  return (
    <Root defaultValue={ EXPANDED_STEPS }>
      <Item value="initiated">
        <LifecycleStepView step={ lifecycle.initiated } text="Initiated" isFirst isLoading={ isLoading }/>
      </Item>
      <Item value="completed">
        <LifecycleStepView step={ lifecycle.completed } text="Completed" isFirst={ false } isLoading={ isLoading }/>
      </Item>
    </Root>
  );
};

interface StepProps {
  step: LifecycleStep;
  text: string;
  isFirst: boolean;
  isLoading: boolean | undefined;
}

const LifecycleStepView = ({ step, text, isFirst, isLoading }: StepProps) => {
  switch (step.kind) {
    case 'hidden': {
      return null;
    }
    case 'empty': {
      return <LifecycleStepTrigger step={ step } text={ text } isFirst={ isFirst } isLoading={ isLoading } isDisabled/>;
    }
    case 'detailed': {
      return (
        <>
          <LifecycleStepTrigger step={ step } text={ text } isFirst={ isFirst } isLoading={ isLoading } isDisabled={ Boolean(isLoading) }/>
          <ItemContent isLast={ step.isLast }>
            <ItemBody>
              { step.rows.map((row) => <LifecycleStepRowView key={ row.type } row={ row } isLoading={ isLoading }/>) }
            </ItemBody>
          </ItemContent>
        </>
      );
    }
  }
};

interface StepTriggerProps {
  step: Exclude<LifecycleStep, { kind: 'hidden' }>;
  text: string;
  isFirst: boolean;
  isLoading: boolean | undefined;
  isDisabled: boolean;
}

const LifecycleStepTrigger = ({ step, text, isFirst, isLoading, isDisabled }: StepTriggerProps) => {
  const endElement = step.label || step.expiration ? (
    <>
      { step.label && (
        <Badge colorPalette={ step.status === 'error' ? 'red' : 'gray' } loading={ isLoading }>
          { step.label }
        </Badge>
      ) }
      { step.expiration && <LifecycleStepExpiration deadline={ step.expiration } isLoading={ isLoading }/> }
    </>
  ) : undefined;

  return (
    <Trigger
      status={ step.status }
      text={ text }
      isFirst={ isFirst }
      isLast={ step.isLast }
      isLoading={ isLoading }
      isDisabled={ isDisabled }
      endElement={ endElement }
    />
  );
};

interface ExpirationProps {
  deadline: string;
  isLoading: boolean | undefined;
}

const LifecycleStepExpiration = ({ deadline, isLoading }: ExpirationProps) => {
  return (
    <HStack gap={ 2 } textStyle="sm" color="text.primary" fontWeight="normal">
      <Skeleton loading={ isLoading }>Expires</Skeleton>
      <HStack gap={ 1 }>
        <TimeFormatToggle ml={ 0 } noLabel isLoading={ isLoading } buttonAs="div"/>
        <TimeWithTooltip timestamp={ deadline } isLoading={ isLoading }/>
      </HStack>
    </HStack>
  );
};

interface RowProps {
  row: LifecycleStepRow;
  isLoading: boolean | undefined;
}

const LifecycleStepRowView = ({ row, isLoading }: RowProps) => {
  switch (row.type) {
    case 'chain': {
      return (
        <ItemRow label="Chain" isLoading={ isLoading }>
          <ChainLabel data={ row.chain } isLoading={ isLoading } py="6px"/>
        </ItemRow>
      );
    }
    case 'transaction': {
      return (
        <ItemRow label="Transaction" isLoading={ isLoading }>
          <TxEntityInterchain
            chain={ row.chain }
            hash={ row.hash }
            isLoading={ isLoading }
            noIcon
            py="6px"
          />
        </ItemRow>
      );
    }
    case 'timestamp': {
      return (
        <ItemRow label="Timestamp" isLoading={ isLoading }>
          <DetailedInfoTimestamp timestamp={ row.timestamp } isLoading={ isLoading } flexWrap={{ base: 'wrap', lg: 'nowrap' }} py="6px"/>
        </ItemRow>
      );
    }
    case 'replaced-block': {
      return (
        <ItemRow label="Block" isLoading={ isLoading }>
          <HStack gap={ 1 } py="6px">
            <BlockEntityInterchain
              chain={ row.chain }
              number={ row.number }
              hash={ row.hash }
              isLoading={ isLoading }
              noIcon
            />
            <Skeleton loading={ isLoading } color="text.secondary">(replaced)</Skeleton>
          </HStack>
        </ItemRow>
      );
    }
  }
};

export default React.memo(TxCrossChainDetailsLifecycle);
