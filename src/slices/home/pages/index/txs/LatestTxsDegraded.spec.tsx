// @vitest-environment jsdom

import React from 'react';
import type { Hex, RpcBlock } from 'viem';
import { toHex } from 'viem';

import { rpcBlockWithTxsInfo } from 'src/slices/block/mocks/rpc';
import { HomeRpcDataContextProvider } from 'src/slices/home/contexts/rpc-data-context';
import { HomeTxsRealTimeFeedContextProvider } from 'src/slices/home/contexts/txs-real-time-feed-context';
import { rpcTx, rpcTxReceipt } from 'src/slices/tx/mocks/rpc';

import * as cookies from 'src/shared/storage/cookies';

import { SECOND } from 'src/toolkit/utils/consts';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from 'vitest/lib';
import { getCssText } from 'vitest/utils/cssText';
import flushPromises from 'vitest/utils/flushPromises';
import { mockApiAndRpc, rpcRequests } from 'vitest/utils/mockJsonRpc';

import LatestBlocksDegraded from '../blocks/LatestBlocksDegraded';
import LatestTxsDegraded from './LatestTxsDegraded';
import LatestTxsRealTimeFeedSwitch from './LatestTxsRealTimeFeedSwitch';

const RPC_TX_HASH = '0xae5624c77f06d0164301380afa7780ebe49debe77eb3d5167004d69bd188a09f';

const RPC_NODE = {
  eth_getBlockByNumber: rpcBlockWithTxsInfo,
  eth_getTransactionReceipt: { ...rpcTxReceipt, transactionHash: RPC_TX_HASH },
};

const EMPTY_MESSAGE = 'No latest transactions found.';
const SCANNING_NOTICE = 'scanning new transactions...';
const BLOCK_POLLING_INTERVAL = 5 * SECOND;
const COUNTER_SETTLE_TIME = SECOND;

const makeTxHash = (block: number, index: number): Hex => toHex(block * 100 + index, { size: 32 });

const FIRST_BLOCK_HASHES = Array.from({ length: 7 }, (_, index) => makeTxHash(1, index));
const NEXT_BLOCK_HASHES = Array.from({ length: 2 }, (_, index) => makeTxHash(2, index));

function makeRpcBlock(number: Hex, txHashes: Array<Hex>): RpcBlock {
  return {
    ...rpcBlockWithTxsInfo,
    number,
    transactions: txHashes.map((hash, index) => ({ ...rpcTx, hash, blockNumber: number, transactionIndex: toHex(index) })),
  };
}

const FIRST_BLOCK_NODE = {
  ...RPC_NODE,
  eth_getBlockByNumber: makeRpcBlock('0x1869f', FIRST_BLOCK_HASHES),
};

const NEXT_BLOCK_NODE = {
  eth_getBlockByNumber: makeRpcBlock('0x186a0', NEXT_BLOCK_HASHES),
  eth_getTransactionReceipt: { ...rpcTxReceipt, transactionHash: NEXT_BLOCK_HASHES[1], status: '0x0' },
};

const api = (url: string): { body: string } | undefined => {
  if (new URL(url).pathname.endsWith('/config/backend')) {
    return { body: JSON.stringify({ transaction_broadcast_type: 'transaction' }) };
  }
};

beforeEach(() => {
  fetchMock.resetMocks();
  mockApiAndRpc({ api, rpc: RPC_NODE });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  cookies.remove(cookies.NAMES.HOMEPAGE_TXS_REAL_TIME_FEED);
});

const Providers = ({ children }: { children: React.ReactNode }) => (
  <HomeRpcDataContextProvider>
    <HomeTxsRealTimeFeedContextProvider>
      { children }
    </HomeTxsRealTimeFeedContextProvider>
  </HomeRpcDataContextProvider>
);

function getRows(): Array<HTMLElement> {
  return Array.from(document.querySelectorAll<HTMLElement>('tbody tr'));
}

function getRowHashes(): Array<string | undefined> {
  return getRows().map((row) => row.querySelector('a[href^="/tx/"]')?.getAttribute('href')?.replace('/tx/', ''));
}

function getSwitch(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('checkbox', { name: 'Real-time feed', hidden: true });
}

async function renderWithSwitchOn(): Promise<void> {
  cookies.set(cookies.NAMES.HOMEPAGE_TXS_REAL_TIME_FEED, 'true');
  const renderTree = (isWidgetMounted: boolean) => (
    <Providers>
      <LatestTxsRealTimeFeedSwitch/>
      { isWidgetMounted && <LatestTxsDegraded maxNum={ 5 }/> }
    </Providers>
  );

  // The degraded widget mounts after the list request fails, so the backend config is in before the first block.
  const { rerender } = render(renderTree(false));
  await waitFor(() => expect(getSwitch().closest('[data-loading]')).toBeNull());
  expect(getSwitch().checked).toBe(true);
  rerender(renderTree(true));
}

// The counter steps up one render at a time, so only real time, which the fake clock follows here, lets it finish.
function waitForCounterToSettle(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, COUNTER_SETTLE_TIME);
  });
}

async function pollNextBlock(): Promise<void> {
  mockApiAndRpc({ api, rpc: NEXT_BLOCK_NODE });
  await vi.advanceTimersByTimeAsync(BLOCK_POLLING_INTERVAL);
}

describe('LatestTxsDegraded', () => {
  it('shows transactions from the RPC node when it is the only widget in degraded mode', async() => {
    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
      </Providers>,
    );

    expect(await screen.findAllByText(RPC_TX_HASH)).not.toHaveLength(0);
    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  it('shows transactions from the RPC node when the widget remounts', async() => {
    render(
      <React.StrictMode>
        <Providers>
          <LatestTxsDegraded maxNum={ 5 }/>
        </Providers>
      </React.StrictMode>,
    );

    expect(await screen.findAllByText(RPC_TX_HASH)).not.toHaveLength(0);
    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  it('marks a reverted transaction as failed', async() => {
    mockApiAndRpc({
      api,
      rpc: { ...RPC_NODE, eth_getTransactionReceipt: { ...RPC_NODE.eth_getTransactionReceipt, status: '0x0' } },
    });

    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
      </Providers>,
    );

    expect(await screen.findAllByText('Failed')).not.toHaveLength(0);
  });

  it('shows no failed status for a successful transaction', async() => {
    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
      </Providers>,
    );

    await screen.findAllByText(RPC_TX_HASH);
    await waitFor(() => expect(rpcRequests()).toContain('eth_getTransactionReceipt'));
    await flushPromises();

    expect(screen.queryByText('Failed')).toBeNull();
  });

  it('never shows the empty message while waiting for the first block', async() => {
    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
        <LatestBlocksDegraded maxNum={ 5 }/>
      </Providers>,
    );

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
    await screen.findAllByText(RPC_TX_HASH);
    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  it('keeps the first five transactions and counts the rest while the switch is off', async() => {
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
      </Providers>,
    );

    await waitFor(() => expect(getRowHashes()).toEqual(FIRST_BLOCK_HASHES.slice(0, 5)));
    expect(await screen.findByText('2 more transactions')).toBeTruthy();
  });

  it('counts the transactions of each later block once while the switch is off', async() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    render(
      <Providers>
        <LatestTxsDegraded maxNum={ 5 }/>
      </Providers>,
    );

    await screen.findByText('2 more transactions');

    await pollNextBlock();

    expect(await screen.findByText('4 more transactions')).toBeTruthy();
    await waitForCounterToSettle();
    expect(screen.getByText(/more transaction/).textContent).toBe('4 more transactions');
    expect(getRowHashes()).toEqual(FIRST_BLOCK_HASHES.slice(0, 5));
  });

  it('puts each block on top, newest first, keeping five and no counter line, while the switch is on', async() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    await renderWithSwitchOn();

    await waitFor(() => expect(getRowHashes()).toEqual(FIRST_BLOCK_HASHES.toReversed().slice(0, 5)));
    expect(screen.queryByText(SCANNING_NOTICE)).toBeNull();
    expect(screen.queryByText(/more transaction/)).toBeNull();

    await pollNextBlock();

    await waitFor(() => expect(getRowHashes()).toEqual([
      ...NEXT_BLOCK_HASHES.toReversed(),
      ...FIRST_BLOCK_HASHES.toReversed().slice(0, 3),
    ]));
    expect(screen.queryByText(SCANNING_NOTICE)).toBeNull();
  });

  it('fades in the rows a later block brings in and not the rows it started with', async() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    await renderWithSwitchOn();
    // The rows are recorded as the initial ones a render after they first show, and carry the animation until then.
    await waitFor(() => {
      expect(getRowHashes()).toEqual(FIRST_BLOCK_HASHES.toReversed().slice(0, 5));
      getRows().forEach((row) => expect(getCssText(row)).not.toContain('fade-in'));
    });

    await pollNextBlock();

    await waitFor(() => expect(getRowHashes()[0]).toBe(NEXT_BLOCK_HASHES[1]));
    const [ newerRow, newRow, ...firstBlockRows ] = getRows();
    expect(getCssText(newerRow)).toContain('fade-in');
    expect(getCssText(newRow)).toContain('fade-in');
    firstBlockRows.forEach((row) => expect(getCssText(row)).not.toContain('fade-in'));
  });

  it('resolves the receipt status of a transaction the rotation brings in', async() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    await renderWithSwitchOn();
    await waitFor(() => expect(getRowHashes()).toHaveLength(5));
    expect(screen.queryByText('Failed')).toBeNull();

    await pollNextBlock();

    await waitFor(() => expect(getRowHashes()[0]).toBe(NEXT_BLOCK_HASHES[1]));
    const [ newestRow ] = getRows();
    expect(await within(newestRow).findByText('Failed')).toBeTruthy();
  });

  it('restarts the counter from zero and keeps the list when the switch goes off again', async() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApiAndRpc({ api, rpc: FIRST_BLOCK_NODE });

    await renderWithSwitchOn();
    const liveList = FIRST_BLOCK_HASHES.toReversed().slice(0, 5);
    await waitFor(() => expect(getRowHashes()).toEqual(liveList));

    fireEvent.click(getSwitch());

    expect(await screen.findByText(SCANNING_NOTICE)).toBeTruthy();

    await pollNextBlock();

    expect(await screen.findByText('2 more transactions')).toBeTruthy();
    expect(getRowHashes()).toEqual(liveList);
  });
});
