// SPDX-License-Identifier: LicenseRef-Blockscout

import { getEnvValue, parseEnvJson } from '../utils/envs';

export type ColorThemeOverrides = Record<string, unknown>;

// Operator-facing encoding: the first item is the light color mode value, the second the dark one.
// A single-item array applies to both modes.
export type ColorModeValue = ReadonlyArray<string | undefined>;

export interface FontFamily {
  readonly name?: string;
}

export interface HeroBannerButtonState {
  readonly background?: ColorModeValue;
  readonly text_color?: ColorModeValue;
}

export interface HeroBannerButton {
  readonly _default?: HeroBannerButtonState;
  readonly _hover?: HeroBannerButtonState;
  readonly _selected?: HeroBannerButtonState;
}

export interface HeroBannerThemeConfig {
  readonly button?: HeroBannerButton;
}

// The app config takes these values too, so a consumer must not mutate them.
const envsConfig = Object.freeze({
  colorThemeOverrides: parseEnvJson<ColorThemeOverrides>(getEnvValue('NEXT_PUBLIC_COLOR_THEME_OVERRIDES')) || {},
  fonts: Object.freeze({
    heading: parseEnvJson<FontFamily>(getEnvValue('NEXT_PUBLIC_FONT_FAMILY_HEADING')),
    body: parseEnvJson<FontFamily>(getEnvValue('NEXT_PUBLIC_FONT_FAMILY_BODY')),
  }),
  heroBanner: parseEnvJson<HeroBannerThemeConfig>(getEnvValue('NEXT_PUBLIC_HOMEPAGE_HERO_BANNER_CONFIG')),
});

export default envsConfig;
