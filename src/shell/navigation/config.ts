// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NavigationLayout, NavigationPromoBannerConfig, NavItemExternal } from './types';

import { parseEnvJson, getEnvValue } from 'src/config/utils/envs';

const highlightedRoutes = (() => {
  const parsedValue = parseEnvJson<Array<string>>(getEnvValue('NEXT_PUBLIC_NAVIGATION_HIGHLIGHTED_ROUTES'));
  return Array.isArray(parsedValue) ? parsedValue : [];
})();

// One-off xmas build for eth.blockscout.com: the promo banner is hard-coded, the env value is ignored.
const navigationPromoBanner = ((): NavigationPromoBannerConfig | undefined => ({
  img_url: {
    small: '/static/xmas/banner-nav.png',
    large: '/static/xmas/banner-main.png',
  },
  link_url: 'https://www.blockscout.com/?utm_source=blockscout&utm_medium=side-menu-banner',
}))();

const config = Object.freeze({
  highlightedRoutes,
  otherLinks: parseEnvJson<Array<NavItemExternal>>(getEnvValue('NEXT_PUBLIC_OTHER_LINKS')) || [],
  layout: (getEnvValue('NEXT_PUBLIC_NAVIGATION_LAYOUT') || 'vertical') as NavigationLayout,
  promoBanner: navigationPromoBanner,
});

export default config;
