// SPDX-License-Identifier: LicenseRef-Blockscout

import { delay } from 'es-toolkit';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import type { ClusterChainConfig, UnavailableClusterChain } from 'src/shared/external-chains/types';

import type appConfig from 'src/config';

const currentFilePath = fileURLToPath(import.meta.url);
const currentDir = dirname(currentFilePath);

function getSlug(chainName: string) {
  return chainName.toLowerCase().replace(/ /g, '-').replace(/[^a-z0-9-]/g, '');
}

async function getChainscoutInfo(chainIds: Array<string>) {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort(`Request to Chainscout API timed out`);
  }, 30_000);

  try {
    const response = await fetch(`https://chains.blockscout.com/api/chains?chain_ids=${ chainIds.join(',') }`, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch chains info from Chainscout API`);
    }
    const chainsInfo = await response.json() as Record<string, { explorers: [ { url: string } ]; logo: string }>;

    return chainIds.map((chainId) => ({
      id: chainId,
      logoUrl: chainsInfo[chainId]?.logo,
    }));
  } finally {
    clearTimeout(timeout);
  }
}

async function computeChainConfig(url: string): Promise<unknown> {
  const workerPath = resolvePath(currentDir, 'worker.js');

  const worker = new Worker(workerPath, {
    workerData: { url },
    env: {}, // Start with empty environment
  });
  const controller = new AbortController();

  const configPromise = new Promise((resolve, reject) => {
    worker.on('message', (config) => {
      resolve(config);
    });

    worker.on('error', (error) => {
      console.error('Worker error:', error);
      reject(error);
    });

    worker.on('exit', (code) => {
      controller.abort();
      reject(new Error(`Worker stopped with exit code ${ code }`));
    });

  });

  return Promise.race([
    configPromise,
    delay(30_000, { signal: controller.signal }),
  ]).finally(() => {
    worker.terminate();
  });
}

interface ResolvedChain {
  readonly url: string;
  readonly config: typeof appConfig;
}

const CHAIN_CONFIG_ATTEMPTS = 2;

async function computeChainConfigWithRetry(url: string): Promise<typeof appConfig | undefined> {
  for (let attempt = 1; attempt <= CHAIN_CONFIG_ATTEMPTS; attempt++) {
    const chainConfig = await computeChainConfig(url).catch(() => undefined) as typeof appConfig | undefined;
    if (chainConfig) {
      return chainConfig;
    }
    console.warn(`   ⚠️  Attempt ${ attempt } of ${ CHAIN_CONFIG_ATTEMPTS } failed for: ${ url }`);
  }

  return undefined;
}

interface ClusterChain {
  readonly id: string;
  readonly name: string;
  readonly explorer_url: string;
  readonly icon_url?: string;
}

async function getClusterChains(): Promise<Array<ClusterChain>> {
  try {
    const basePath = `/api/v1/clusters/${ process.env.NEXT_PUBLIC_MULTICHAIN_CLUSTER }/chains`;
    const url = new URL(basePath, process.env.NEXT_PUBLIC_MULTICHAIN_AGGREGATOR_API_HOST);

    const response = await fetch(url.toString());
    const data = await response.json() as { items: Array<ClusterChain> };

    console.log(`💡 Found ${ data.items.length } chains in cluster.`);

    return data.items;
  } catch (error) {
    return [];
  }
}

async function run() {
  try {
    if (!process.env.NEXT_PUBLIC_MULTICHAIN_AGGREGATOR_API_HOST) {
      console.log('ℹ️  NEXT_PUBLIC_MULTICHAIN_AGGREGATOR_API_HOST is not set, skipping multichain config generation\n');
      return;
    }

    console.log('🌀 Generating multichain config...');

    const clusterChains = await getClusterChains();

    if (!clusterChains.length) {
      throw new Error('No chains found in the cluster.');
    }

    const resolvedChains: Array<ResolvedChain> = [];
    const unavailableChains: Array<ClusterChain> = [];
    for (const clusterChain of clusterChains) {
      const chainConfig = await computeChainConfigWithRetry(clusterChain.explorer_url);
      if (chainConfig) {
        resolvedChains.push({ url: clusterChain.explorer_url, config: chainConfig });
      } else {
        unavailableChains.push(clusterChain);
      }
    }

    if (!resolvedChains.length) {
      throw new Error('Failed to fetch config for every chain in the cluster.');
    }

    if (unavailableChains.length) {
      const urls = unavailableChains.map((chain) => chain.explorer_url).join(', ');
      console.warn(`⚠️  ${ unavailableChains.length } of ${ clusterChains.length } chains are marked unavailable, config fetch failed: ${ urls }`);
    }

    const chainscoutInfo = await getChainscoutInfo(
      resolvedChains
        .map(({ config }) => config.chain.id)
        .filter((chainId) => chainId !== undefined),
    );

    const config = {
      chains: resolvedChains.map(({ url, config }) => {
        const chainId = config.chain.id;
        const chainName = (config as { chain: { name: string } })?.chain?.name ?? `Chain ${ chainId }`;
        return {
          id: chainId || '',
          name: chainName,
          logo: chainscoutInfo.find((chain) => chain.id === chainId)?.logoUrl,
          explorer_url: url,
          slug: getSlug(chainName),
          app_config: config,
        } satisfies ClusterChainConfig;
      }),
      unavailable_chains: unavailableChains.map((chain) => ({
        id: chain.id,
        name: chain.name,
        logo: chain.icon_url,
      } satisfies UnavailableClusterChain)),
    };

    const outputDir = resolvePath(currentDir, '../../../../public/assets/multichain');
    mkdirSync(outputDir, { recursive: true });

    const outputPathJson = resolvePath(outputDir, 'config.json');
    writeFileSync(outputPathJson, JSON.stringify(config, null, 2));

    const outputPathJs = resolvePath(outputDir, 'config.js');
    writeFileSync(outputPathJs, `window.__multichainConfig = ${ JSON.stringify(config) };`);

    console.log('👍 Done!\n');
  } catch (error) {
    console.error('🚨 Error generating multichain config:', error);
    console.log('\n');
    process.exit(1);
  }
}

run();
