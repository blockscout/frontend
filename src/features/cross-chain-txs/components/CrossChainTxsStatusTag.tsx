// SPDX-License-Identifier: LicenseRef-Blockscout

import { capitalize } from 'es-toolkit';
import React from 'react';

import { MessageStatus } from '@blockscout/interchain-indexer-types';

import StatusTag, { type Props as StatusTagProps, type StatusTagType } from 'src/shared/tags/status-tag/StatusTag';

import type { BadgeProps } from 'src/toolkit/chakra/badge';

interface Props extends BadgeProps {
  status: MessageStatus;
  mode?: StatusTagProps['mode'];
}

interface StatusTagView {
  readonly type: StatusTagType;
  readonly text: string;
}

const STATUS_TAG_VIEWS: Partial<Record<MessageStatus, StatusTagView>> = {
  [MessageStatus.MESSAGE_STATUS_COMPLETED]: { type: 'ok', text: 'Completed' },
  [MessageStatus.MESSAGE_STATUS_FAILED]: { type: 'error', text: 'Failed' },
  [MessageStatus.MESSAGE_STATUS_INITIATED]: { type: 'pending', text: 'Initiated' },
  [MessageStatus.MESSAGE_STATUS_READY_TO_CLAIM]: { type: 'pending', text: 'Ready to claim' },
  [MessageStatus.MESSAGE_STATUS_PENDING_FINALITY]: { type: 'pending', text: 'Pending finality' },
  [MessageStatus.MESSAGE_STATUS_EXPIRED]: { type: 'error', text: 'Expired' },
  [MessageStatus.MESSAGE_STATUS_INVALIDATED]: { type: 'error', text: 'Invalidated' },
};

const getUnknownStatusTagView = (status: string): StatusTagView => ({
  type: 'pending',
  text: capitalize(status.replace(/^MESSAGE_STATUS_/, '').replaceAll('_', ' ')),
});

const CrossChainTxsStatusTag = ({ status, mode = 'compact', ...rest }: Props) => {
  const { type, text } = STATUS_TAG_VIEWS[status] ?? getUnknownStatusTagView(status);

  return <StatusTag type={ type } text={ text } mode={ mode } { ...rest }/>;
};

export default React.memo(CrossChainTxsStatusTag);
