// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ButtonProps } from '@chakra-ui/react';
import { Box, HStack } from '@chakra-ui/react';
import React from 'react';

import { Button } from 'src/toolkit/chakra/button';
import { Tooltip } from 'src/toolkit/chakra/tooltip';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';
import { shortenString } from 'src/toolkit/utils/texts';

import UserIdenticon from '../UserIdenticon';

interface Props {
  size?: ButtonProps['size'];
  ButtonComponent?: typeof Button;
  isPending?: boolean;
  isAutoConnectDisabled?: boolean;
  address?: string;
  domain?: string;
}

const UserWalletButton = (
  { size, ButtonComponent = Button, isPending, isAutoConnectDisabled, address, domain, ...rest }: Props,
  ref: React.ForwardedRef<HTMLButtonElement>,
) => {

  const isMobile = useIsMobile();

  const content = (() => {
    if (!address) {
      return 'Connect';
    }

    const text = domain || shortenString(address);

    return (
      <HStack gap={ 2 }>
        <UserIdenticon address={ address } isAutoConnectDisabled={ isAutoConnectDisabled }/>
        <Box display={{ base: 'none', md: 'block' }}>{ text }</Box>
      </HStack>
    );
  })();

  return (
    <Tooltip
      content="Connect your wallet to Blockscout for full-featured access"
      disabled={ isMobile || Boolean(address) }
      openDelay={ 500 }
      disableOnMobile
    >
      <span>
        <ButtonComponent
          ref={ ref }
          size={ size }
          variant="header"
          selected={ Boolean(address) }
          highlighted={ isAutoConnectDisabled }
          px={{ base: 2.5, lg: 3 }}
          fontWeight={ address ? 700 : 600 }
          loading={ isPending }
          { ...rest }
        >
          { content }
        </ButtonComponent>
      </span>
    </Tooltip>
  );
};

export default React.memo(React.forwardRef(UserWalletButton));
