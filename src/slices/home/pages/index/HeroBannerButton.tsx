// SPDX-License-Identifier: LicenseRef-Blockscout

import type { SystemStyleObject } from '@chakra-ui/react';
import React from 'react';

import { getColorModeValue } from 'src/slices/home/utils/color-mode-value';

import config from 'src/config';

import type { ButtonProps } from 'src/toolkit/chakra/button';
import { Button } from 'src/toolkit/chakra/button';

const buttonConfig = config.slices.home.heroBanner?.button;

// Every value here carries both color modes: a mode condition adds to its selector's specificity,
// so a plain value in a nested state would lose to a mode-aware value in a shallower one.
const hoverColor = getColorModeValue(undefined, 'hover');
const defaultText = getColorModeValue(buttonConfig?._default?.text_color, 'white');
const selectedBg = getColorModeValue(buttonConfig?._selected?.background, 'blue.50');
const spinnerTrack = getColorModeValue(undefined, 'spinner.track');

const HERO_BANNER_BUTTON_STYLES: SystemStyleObject = {
  bg: getColorModeValue(buttonConfig?._default?.background, 'button.solid.bg'),
  color: defaultText,
  _hover: {
    bg: getColorModeValue(buttonConfig?._hover?.background, 'hover'),
    color: getColorModeValue(buttonConfig?._hover?.text_color, 'white'),
  },
  _loading: {
    '& .chakra-spinner': {
      borderColor: defaultText,
      borderBottomColor: spinnerTrack,
      borderInlineStartColor: spinnerTrack,
    },
  },
  _selected: {
    bg: selectedBg,
    color: getColorModeValue(buttonConfig?._selected?.text_color, 'blackAlpha.800'),
    _hover: {
      bg: selectedBg,
      color: hoverColor,
    },
    _expanded: {
      color: hoverColor,
    },
  },
};

const HeroBannerButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function HeroBannerButton(props, ref) {
    return (
      <Button
        ref={ ref }
        { ...props }
        variant="solid"
        // `css` merges with the caller's style props, where a `_hover` prop here would replace theirs
        css={ HERO_BANNER_BUTTON_STYLES }
      />
    );
  },
);

export default HeroBannerButton;
