// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AddressNameSource } from 'src/slices/address/utils/get-address-name';
import getAddressName from 'src/slices/address/utils/get-address-name';

import { shortenString } from 'src/toolkit/utils/texts';

// What `truncation="constant"` resolves to in `AddressEntity`.
const HASH_CHAR_NUMBER = 8;

// How an address reads on the page, minus the proxy-implementation tooltip and the Filecoin alt-hash.
export default function addressToPlainText(address: AddressNameSource) {
  return getAddressName(address) ?? shortenString(address.hash, HASH_CHAR_NUMBER);
}
