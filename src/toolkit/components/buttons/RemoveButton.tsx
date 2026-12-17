// SPDX-License-Identifier: LicenseRef-Blockscout

import { Icon } from '@chakra-ui/react';
import React from 'react';

import MinusIcon from 'src/sprite/icons/minus.svg';

import type { IconButtonProps } from '../../chakra/icon-button';
import { IconButton } from '../../chakra/icon-button';

interface Props extends IconButtonProps {}

const RemoveButton = (props: Props) => {
  return (
    <IconButton
      aria-label="Remove item"
      variant="icon_secondary"
      size="md"
      { ...props }
    >
      <Icon><MinusIcon/></Icon>
    </IconButton>
  );
};

export default React.memo(RemoveButton);
