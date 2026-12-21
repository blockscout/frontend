// SPDX-License-Identifier: LicenseRef-Blockscout

export enum MarketplaceCategory {
  ALL = 'All',
  FAVORITES = 'Favorites',
}

export type EssentialDappsConfig = {
  swap?: {
    chains: Array<string>;
    fee: string;
    integrator: string;
  };
  revoke?: {
    chains: Array<string>;
  };
  multisend?: {
    chains: Array<string>;
    posthogKey?: string;
    posthogHost?: string;
  };
};

export interface MarketplaceTitles {
  entity_name: string;
  menu_item: string;
  title: string;
  subtitle_essential_dapps: string;
  subtitle_list: string;
}
