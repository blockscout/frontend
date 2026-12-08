// SPDX-License-Identifier: LicenseRef-Blockscout

import { hiddenProtocolTagWithMeta, nameTag, protocolTag, protocolTagWithMeta, serviceTagWithMeta } from 'src/features/address-metadata/mocks/tags';

import { describe, expect, it } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

import { getAppActionData } from './get-app-action-data';

const appIdOnlyTag = { ...protocolTagWithMeta, meta: { ...protocolTagWithMeta.meta, appMarketplaceURL: undefined } };
const styledProtocolTag = { ...protocolTag, meta: { textColor: '#FFFFFF' } };

describe('getAppActionData', () => {
  it('takes the first protocol tag that carries an app action, skipping protocol tags without one', () => {
    expect(getAppActionData([ nameTag, protocolTag, styledProtocolTag, hiddenProtocolTagWithMeta ])).toBe(hiddenProtocolTagWithMeta.meta);
  });

  it('takes an app action from a service tag', () => {
    expect(getAppActionData([ nameTag, serviceTagWithMeta ])).toBe(serviceTagWithMeta.meta);
  });

  it('prefers a service tag over a protocol tag, whatever their order', () => {
    expect(getAppActionData([ hiddenProtocolTagWithMeta, serviceTagWithMeta ])).toBe(serviceTagWithMeta.meta);
    expect(getAppActionData([ serviceTagWithMeta, hiddenProtocolTagWithMeta ])).toBe(serviceTagWithMeta.meta);
  });

  it('falls back to a protocol tag when the service tag carries no app action', () => {
    const serviceTagWithoutAction = { ...serviceTagWithMeta, meta: null };
    expect(getAppActionData([ serviceTagWithoutAction, hiddenProtocolTagWithMeta ])).toBe(hiddenProtocolTagWithMeta.meta);
  });

  it('falls back to a protocol tag when the service tag has a link but neither button text nor logo', () => {
    const serviceTagWithoutContent = {
      ...serviceTagWithMeta,
      meta: { ...serviceTagWithMeta.meta, appActionButtonText: undefined, appLogoURL: undefined },
    };
    expect(getAppActionData([ serviceTagWithoutContent, hiddenProtocolTagWithMeta ])).toBe(hiddenProtocolTagWithMeta.meta);
  });

  it('takes a service tag that has a link and either button text or a logo', () => {
    const textOnlyServiceTag = { ...serviceTagWithMeta, meta: { ...serviceTagWithMeta.meta, appLogoURL: undefined } };
    const logoOnlyServiceTag = { ...serviceTagWithMeta, meta: { ...serviceTagWithMeta.meta, appActionButtonText: undefined } };
    expect(getAppActionData([ textOnlyServiceTag, hiddenProtocolTagWithMeta ])).toBe(textOnlyServiceTag.meta);
    expect(getAppActionData([ logoOnlyServiceTag, hiddenProtocolTagWithMeta ])).toBe(logoOnlyServiceTag.meta);
  });

  it('ignores an app action on a tag that is neither service nor protocol', () => {
    expect(getAppActionData([ { ...hiddenProtocolTagWithMeta, tagType: 'generic' } ])).toBeNull();
  });

  it('is null when no tag carries an app action', () => {
    expect(getAppActionData([ nameTag, protocolTag, styledProtocolTag ])).toBeNull();
    expect(getAppActionData(undefined)).toBeNull();
  });

  it('treats an app id as an app action only when the marketplace is enabled', async() => {
    await withEnvs([ [ 'NEXT_PUBLIC_MARKETPLACE_ENABLED', 'true' ] ], async() => {
      const { getAppActionData } = await import('./get-app-action-data');
      expect(getAppActionData([ appIdOnlyTag ])).toBe(appIdOnlyTag.meta);
    });

    await withEnvs([ [ 'NEXT_PUBLIC_MARKETPLACE_ENABLED', 'false' ] ], async() => {
      const { getAppActionData } = await import('./get-app-action-data');
      expect(getAppActionData([ appIdOnlyTag ])).toBeNull();
    });
  });

  it('takes an app id as the app action of a service tag when the marketplace is enabled', async() => {
    const appIdOnlyServiceTag = { ...appIdOnlyTag, tagType: 'service' as const };
    await withEnvs([ [ 'NEXT_PUBLIC_MARKETPLACE_ENABLED', 'true' ] ], async() => {
      const { getAppActionData } = await import('./get-app-action-data');
      expect(getAppActionData([ appIdOnlyServiceTag, hiddenProtocolTagWithMeta ])).toBe(appIdOnlyServiceTag.meta);
    });
  });
});
