// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AddressViewId, IdenticonType } from 'src/slices/address/types/config';
import { ADDRESS_VIEWS_IDS, IDENTICON_TYPES } from 'src/slices/address/types/config';

import { getEnvValue, parseEnvJson } from 'src/config/utils/envs';

const identiconType: IdenticonType = (() => {
  const value = getEnvValue('NEXT_PUBLIC_VIEWS_ADDRESS_IDENTICON_TYPE');

  return IDENTICON_TYPES.find((type) => value === type) || 'blockie';
})();

const hiddenViews = (() => {
  const parsedValue = parseEnvJson<Array<AddressViewId>>(getEnvValue('NEXT_PUBLIC_VIEWS_ADDRESS_HIDDEN_VIEWS')) || [];

  if (!Array.isArray(parsedValue) || parsedValue.length === 0) {
    return undefined;
  }

  const result = ADDRESS_VIEWS_IDS.reduce((result, item) => {
    result[item] = parsedValue.includes(item);
    return result;
  }, {} as Record<AddressViewId, boolean>);

  return result;
})();

const config = Object.freeze({
  identiconType,
  hiddenViews,
  nativeTokenAddress: getEnvValue('NEXT_PUBLIC_VIEWS_ADDRESS_NATIVE_TOKEN_ADDRESS'),
});

export default config;
