// @vitest-environment jsdom

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { SocketProvider } from 'src/api/socket/context';

import { HomeTxsRealTimeFeedContextProvider } from 'src/slices/home/contexts/txs-real-time-feed-context';
import * as txMock from 'src/slices/tx/mocks/list';

import * as cookies from 'src/shared/storage/cookies';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { MockResponse } from 'vitest-fetch-mock';
import { act, render, screen, cleanup, fireEvent, waitFor } from 'vitest/lib';
import { getCssText } from 'vitest/utils/cssText';
import { MOCK_SOCKET_URL, closeSocket, sendSocketMessage } from 'vitest/utils/mockSocket';

vi.mock('phoenix', () => import('vitest/utils/mockSocket').then((m) => m.phoenixModule));

import LatestTxs from './LatestTxs';
import LatestTxsRealTimeFeedSwitch from './LatestTxsRealTimeFeedSwitch';

const COUNT_TOPIC = 'transactions:new_transaction';
const FEED_TOPIC = 'transactions:new_transaction_feed';
const SCANNING_NOTICE = 'scanning new transactions...';
const SOCKET_ALERT = 'Live updates temporarily delayed';

const CACHED_TXS = [ txMock.withContractCreation, txMock.withTokenTransfer ];
const CACHED_HASHES = CACHED_TXS.map(({ hash }) => hash);
const OLDER_FEED_TX = { ...txMock.base, hash: '0x1111111111111111111111111111111111111111111111111111111111111111' };
const NEWER_FEED_TX = { ...txMock.base, hash: '0x2222222222222222222222222222222222222222222222222222222222222222' };

const jsonResponse = (body: unknown): MockResponse => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

beforeEach(() => {
  fetchMock.resetMocks();
  fetchMock.mockResponse((request) => {
    const { pathname } = new URL(request.url);
    if (pathname.endsWith('/main-page/transactions')) {
      return jsonResponse(CACHED_TXS);
    }
    if (pathname.endsWith('/config/backend')) {
      return jsonResponse({ transaction_broadcast_type: 'transaction' });
    }
    return { status: 404, body: '{}' };
  });
});

afterEach(() => {
  cleanup();
  cookies.remove(cookies.NAMES.HOMEPAGE_TXS_REAL_TIME_FEED);
});

function getRows(): Array<HTMLElement> {
  return Array.from(document.querySelectorAll('tbody tr'));
}

function getRowHashes(): Array<string | undefined> {
  return getRows().map((row) => row.querySelector('a[href^="/tx/"]')?.getAttribute('href')?.replace('/tx/', ''));
}

async function renderWidget(): Promise<void> {
  render(
    <SocketProvider url={ MOCK_SOCKET_URL }>
      <HomeTxsRealTimeFeedContextProvider>
        <LatestTxsRealTimeFeedSwitch/>
        <LatestTxs/>
      </HomeTxsRealTimeFeedContextProvider>
    </SocketProvider>,
  );
  await waitFor(() => expect(getRowHashes()).toEqual(CACHED_HASHES));
  await screen.findByRole('checkbox', { name: 'Real-time feed', hidden: true });
}

function toggleSwitch(): void {
  fireEvent.click(screen.getByRole('checkbox', { name: 'Real-time feed', hidden: true }));
}

async function sendWhenSubscribed(topic: string, payload: { transaction: number } | { transactions: Array<schemas['Transaction']> }): Promise<void> {
  await waitFor(() => sendSocketMessage(topic, 'transaction', payload));
}

function sendFeedBatch(oldestFirstTxs: Array<schemas['Transaction']>): Promise<void> {
  return sendWhenSubscribed(FEED_TOPIC, { transactions: oldestFirstTxs });
}

describe('LatestTxs with the real-time feed switch', () => {
  it('counts new transactions from the count topic while the switch is off', async() => {
    await renderWidget();

    expect(screen.getByText(SCANNING_NOTICE)).toBeTruthy();
    expect(() => sendSocketMessage(FEED_TOPIC, 'transaction', { transactions: [ NEWER_FEED_TX ] })).toThrow();

    await sendWhenSubscribed(COUNT_TOPIC, { transaction: 1 });

    expect(await screen.findByText('1 more transaction')).toBeTruthy();
    expect(getRowHashes()).toEqual(CACHED_HASHES);
  });

  it('puts each feed batch on top, newest first, with no counter line, once the switch is on', async() => {
    await renderWidget();

    toggleSwitch();

    await waitFor(() => expect(screen.queryByText(SCANNING_NOTICE)).toBeNull());
    expect(() => sendSocketMessage(COUNT_TOPIC, 'transaction', { transaction: 1 })).toThrow();

    await sendFeedBatch([ OLDER_FEED_TX, NEWER_FEED_TX ]);

    await waitFor(() => expect(getRowHashes()).toEqual([ NEWER_FEED_TX.hash, OLDER_FEED_TX.hash, ...CACHED_HASHES ]));
  });

  it('fades in the rows the feed adds and not the rows it started with', async() => {
    await renderWidget();
    toggleSwitch();

    await sendFeedBatch([ NEWER_FEED_TX ]);
    await waitFor(() => expect(getRows()).toHaveLength(3));

    const [ feedRow, ...cachedRows ] = getRows();
    expect(getCssText(feedRow)).toContain('fade-in');
    cachedRows.forEach((row) => expect(getCssText(row)).not.toContain('fade-in'));
  });

  it('restarts the counter from zero and keeps the list when the switch goes off again', async() => {
    await renderWidget();
    await sendWhenSubscribed(COUNT_TOPIC, { transaction: 1 });
    await screen.findByText('1 more transaction');

    toggleSwitch();
    await sendFeedBatch([ NEWER_FEED_TX ]);
    await waitFor(() => expect(getRowHashes()).toEqual([ NEWER_FEED_TX.hash, ...CACHED_HASHES ]));

    toggleSwitch();

    expect(await screen.findByText(SCANNING_NOTICE)).toBeTruthy();
    expect(screen.queryByText('1 more transaction')).toBeNull();
    expect(getRowHashes()).toEqual([ NEWER_FEED_TX.hash, ...CACHED_HASHES ]);
  });

  it('drops the connection alert when the switch goes off and on again', async() => {
    await renderWidget();
    toggleSwitch();
    await sendFeedBatch([ NEWER_FEED_TX ]);

    act(() => closeSocket());
    expect(await screen.findByText(SOCKET_ALERT)).toBeTruthy();

    toggleSwitch();
    await screen.findByText(SCANNING_NOTICE);
    toggleSwitch();

    await waitFor(() => expect(screen.queryByText(SCANNING_NOTICE)).toBeNull());
    expect(screen.queryByText(SOCKET_ALERT)).toBeNull();
  });
});
