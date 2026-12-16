// SPDX-License-Identifier: LicenseRef-Blockscout

import { defaultsDeep } from 'es-toolkit/compat';

import type { ColorThemeOverrides } from '../types';

import { getEnvValue, parseEnvJson } from '../../utils/envs';
import { DEFAULT_THEME_COLORS, PALETTE_COLORS } from './colorsDefault';

const themeOverrides = parseEnvJson<ColorThemeOverrides>(getEnvValue('NEXT_PUBLIC_COLOR_THEME_OVERRIDES')) || {};

const colors = {
  ...PALETTE_COLORS,
  theme: defaultsDeep(themeOverrides, DEFAULT_THEME_COLORS),
};

export default colors;
