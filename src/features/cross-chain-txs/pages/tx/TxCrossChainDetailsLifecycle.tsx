// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { InterchainMessage } from '@blockscout/interchain-indexer-types';

import TxEntityInterchain from 'src/slices/tx/components/entity/TxEntityInterchain';

import DetailedInfoTimestamp from 'src/shared/detailed-info/DetailedInfoTimestamp';
import ChainLabel from 'src/shared/external-chains/ChainLabel';
import { Root, Item, Trigger, ItemContent, ItemBody, ItemRow } from 'src/shared/lifecycle/accordion/LifecycleAccordion';

import type { LifecycleStep, LifecycleStepRow } from '../../utils/message-lifecycle';
import { buildMessageLifecycle } from '../../utils/message-lifecycle';

const EXPANDED_STEPS = [ 'initiated', 'completed' ];

interface Props {
  data: InterchainMessage;
  isLoading?: boolean;
}

const TxCrossChainDetailsLifecycle = ({ data, isLoading }: Props) => {
  const lifecycle = buildMessageLifecycle(data);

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
      return <Trigger status={ step.status } text={ text } isFirst={ isFirst } isLast={ step.isLast } isLoading={ isLoading } isDisabled/>;
    }
    case 'detailed': {
      return (
        <>
          <Trigger status={ step.status } text={ text } isFirst={ isFirst } isLast={ step.isLast } isLoading={ isLoading }/>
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

interface RowProps {
  row: LifecycleStepRow;
  isLoading: boolean | undefined;
}

const LifecycleStepRowView = ({ row, isLoading }: RowProps) => {
  switch (row.type) {
    case 'chain': {
      return (
        <ItemRow label="Chain">
          <ChainLabel data={ row.chain } isLoading={ isLoading } py="6px"/>
        </ItemRow>
      );
    }
    case 'transaction': {
      return (
        <ItemRow label="Transaction">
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
        <ItemRow label="Timestamp">
          <DetailedInfoTimestamp timestamp={ row.timestamp } isLoading={ isLoading } flexWrap={{ base: 'wrap', lg: 'nowrap' }} py="6px"/>
        </ItemRow>
      );
    }
  }
};

export default React.memo(TxCrossChainDetailsLifecycle);
