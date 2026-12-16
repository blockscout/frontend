// SPDX-License-Identifier: LicenseRef-Blockscout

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
