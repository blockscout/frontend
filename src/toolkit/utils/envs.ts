// SPDX-License-Identifier: LicenseRef-Blockscout

import { isBrowser } from './isBrowser';

export const replaceQuotes = (value: string | undefined): string | undefined => value?.replaceAll('\'', '"');

type EnvRead = { readonly value: string | undefined; readonly isFromTestStorage: boolean };

const readEnv = (envName: string): EnvRead => {
  // eslint-disable-next-line no-restricted-properties -- the one place the raw runtime env map is read
  const envs = (isBrowser() ? window.__envs : process.env) ?? {};

  if (isBrowser() && envs.NEXT_PUBLIC_APP_INSTANCE === 'pw') {
    const storageValue = localStorage.getItem(envName);

    if (typeof storageValue === 'string') {
      return { value: storageValue, isFromTestStorage: true };
    }
  }

  return { value: envs[envName], isFromTestStorage: false };
};

export const getEnvValue = (envName: string): string | undefined => {
  const { value, isFromTestStorage } = readEnv(envName);
  return isFromTestStorage ? value : replaceQuotes(value);
};

export const getRawEnvValue = (envName: string): string | undefined => readEnv(envName).value;

export const parseEnvJson = <DataType>(env: string | undefined): DataType | null => {
  try {
    return JSON.parse(env || 'null') as DataType | null;
  } catch (error) {
    return null;
  }
};
