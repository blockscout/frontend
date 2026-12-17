// SPDX-License-Identifier: LicenseRef-Blockscout

import type { FontFamily as ToolkitFontFamily } from 'src/toolkit/theme/envsConfig';
import toolkitEnvsConfig from 'src/toolkit/theme/envsConfig';

export interface FontFamily extends ToolkitFontFamily {
  readonly name: string;
  readonly url: string;
}

const misc = Object.freeze({
  fonts: {
    heading: toolkitEnvsConfig.fonts.heading as FontFamily | null,
    body: toolkitEnvsConfig.fonts.body as FontFamily | null,
  },
});

export default misc;
