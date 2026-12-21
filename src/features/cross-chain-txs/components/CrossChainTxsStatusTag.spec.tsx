// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { MessageStatus } from '@blockscout/interchain-indexer-types';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import CrossChainTxsStatusTag from './CrossChainTxsStatusTag';

const getIconName = () => document.querySelector('use')?.getAttribute('href');

describe('CrossChainTxsStatusTag', () => {
  afterEach(cleanup);

  it.each([
    [ MessageStatus.MESSAGE_STATUS_COMPLETED, 'Completed', '#status/success' ],
    [ MessageStatus.MESSAGE_STATUS_FAILED, 'Failed', '#status/error' ],
    [ MessageStatus.MESSAGE_STATUS_INITIATED, 'Initiated', '#status/pending' ],
    [ MessageStatus.MESSAGE_STATUS_READY_TO_CLAIM, 'Ready to claim', '#status/pending' ],
    [ MessageStatus.MESSAGE_STATUS_PENDING_FINALITY, 'Pending finality', '#status/pending' ],
    [ MessageStatus.MESSAGE_STATUS_EXPIRED, 'Expired', '#status/error' ],
    [ MessageStatus.MESSAGE_STATUS_INVALIDATED, 'Invalidated', '#status/error' ],
  ])('shows %s as "%s" with the %s icon', (status, text, icon) => {
    render(<CrossChainTxsStatusTag status={ status } mode="full"/>);

    expect(screen.getByText(text)).toBeTruthy();
    expect(getIconName()).toBe(icon);
  });

  it('shows a status the app does not know as a neutral tag with its name as text', () => {
    render(<CrossChainTxsStatusTag status={ 'MESSAGE_STATUS_FOO_BAR' as MessageStatus } mode="full"/>);

    expect(screen.getByText('Foo bar')).toBeTruthy();
    expect(getIconName()).toBe('#status/pending');
  });

  it('shows the unrecognized status of the API as a neutral tag', () => {
    render(<CrossChainTxsStatusTag status={ MessageStatus.UNRECOGNIZED } mode="full"/>);

    expect(screen.getByText('Unrecognized')).toBeTruthy();
    expect(getIconName()).toBe('#status/pending');
  });
});
