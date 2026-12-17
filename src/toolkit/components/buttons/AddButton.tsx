// SPDX-License-Identifier: LicenseRef-Blockscout

import { Icon } from '@chakra-ui/react';
import React from 'react';

import PlusIcon from 'src/sprite/icons/plus.svg';

import type { IconButtonProps } from '../../chakra/icon-button';
import { IconButton } from '../../chakra/icon-button';

interface Props extends IconButtonProps {}

const AddButton = (props: Props) => {
  return (
    <IconButton
      aria-label="Add item"
      variant="icon_secondary"
      size="md"
      { ...props }
    >
      <Icon><PlusIcon/></Icon>
    </IconButton>
  );
};

export default React.memo(AddButton);
