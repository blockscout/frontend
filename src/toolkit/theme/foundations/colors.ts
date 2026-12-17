// SPDX-License-Identifier: LicenseRef-Blockscout

import { defaultsDeep } from 'es-toolkit/compat';

import envsConfig from '../envsConfig';
import { DEFAULT_THEME_COLORS, PALETTE_COLORS } from './colorsDefault';

const colors = {
  ...PALETTE_COLORS,
  theme: defaultsDeep({}, envsConfig.colorThemeOverrides, DEFAULT_THEME_COLORS),
};

export default colors;
