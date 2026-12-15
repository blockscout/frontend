import type { paths } from '@blockscout/api-types';

import { withName, withoutName } from 'src/slices/address/mocks/address-param';

export const tokenHoldersERC20: paths['/api/v2/tokens/{address_hash_param}/holders']['get'] = {
  items: [
    {
      address: withName,
      value: '107014805905725000000',
      token_id: null,
      is_burn_address: false,
    },
    {
      address: withoutName,
      value: '207014805905725000000',
      token_id: null,
      is_burn_address: false,
    },
  ],
  next_page_params: {
    value: '50',
    items_count: 50,
  },
};

export const tokenHoldersERC1155: paths['/api/v2/tokens/{address_hash_param}/holders']['get'] = {
  items: [
    {
      address: withName,
      value: '107014805905725000000',
      token_id: '12345',
      is_burn_address: false,
    },
    {
      address: withoutName,
      value: '207014805905725000000',
      token_id: '12345',
      is_burn_address: false,
    },
  ],
  next_page_params: {
    value: '50',
    items_count: 50,
  },
};
