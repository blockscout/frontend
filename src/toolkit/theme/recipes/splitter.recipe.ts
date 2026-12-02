// SPDX-License-Identifier: LicenseRef-Blockscout

import { defineSlotRecipe } from '@chakra-ui/react';

export const recipe = defineSlotRecipe({
  slots: [ 'resizeTrigger', 'resizeTriggerIndicator', 'resizeTriggerSeparator' ],
  className: 'splitter',
  base: {
    resizeTriggerIndicator: {
      boxShadow: 'none',
      '[data-part=\'resize-trigger\'][data-focus]:focus-visible &': {
        outline: '0',
      },
    },
  },
});
