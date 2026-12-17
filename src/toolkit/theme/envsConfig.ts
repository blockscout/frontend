// SPDX-License-Identifier: LicenseRef-Blockscout

import { getEnvValue, parseEnvJson } from '../utils/envs';

export type ColorThemeOverrides = Record<string, unknown>;

export interface FontFamily {
  readonly name?: string;
}

const envsConfig = Object.freeze({
  colorThemeOverrides: parseEnvJson<ColorThemeOverrides>(getEnvValue('NEXT_PUBLIC_COLOR_THEME_OVERRIDES')) || {},
  fonts: Object.freeze({
    heading: parseEnvJson<FontFamily>(getEnvValue('NEXT_PUBLIC_FONT_FAMILY_HEADING')),
    body: parseEnvJson<FontFamily>(getEnvValue('NEXT_PUBLIC_FONT_FAMILY_BODY')),
  }),
});

export default envsConfig;
