// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ColorModeValue } from 'src/config/types';

export function getColorModeValue(values: ColorModeValue | undefined, fallback: string): { _light: string; _dark: string } {
  return {
    _light: values?.[0] || fallback,
    _dark: values?.[1] || values?.[0] || fallback,
  };
}
