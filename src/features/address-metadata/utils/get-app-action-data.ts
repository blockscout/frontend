// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AddressMetadataTagType } from 'src/features/address-metadata/types/api';
import type { AddressMetadataTagFormatted } from 'src/features/address-metadata/types/client';

import { SERVICE_TAG_TYPE } from 'src/features/address-metadata/utils/is-hidden-tag';

import config from 'src/config';

export type AppActionData = NonNullable<AddressMetadataTagFormatted['meta']>;

const APP_ACTION_TAG_TYPES_BY_PRIORITY: ReadonlyArray<AddressMetadataTagType> = [ SERVICE_TAG_TYPE, 'protocol' ];

function hasAppAction(meta: AddressMetadataTagFormatted['meta']): boolean {
  const hasTarget = meta?.appMarketplaceURL || (config.features.marketplace.isEnabled && meta?.appID);
  const hasContent = meta?.appActionButtonText || meta?.appLogoURL;
  return Boolean(hasTarget && hasContent);
}

export function getAppActionData(tags: Array<AddressMetadataTagFormatted> | undefined): AppActionData | null {
  for (const appActionTagType of APP_ACTION_TAG_TYPES_BY_PRIORITY) {
    const tag = tags?.find(({ tagType, meta }) => tagType === appActionTagType && hasAppAction(meta));
    if (tag?.meta) {
      return tag.meta;
    }
  }
  return null;
}
