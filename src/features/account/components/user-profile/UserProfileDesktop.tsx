// SPDX-License-Identifier: LicenseRef-Blockscout

import { type ButtonProps } from '@chakra-ui/react';

import UserProfileAuth0 from 'src/features/account/components/user-profile/auth0/UserProfileDesktop';
import UserWalletDesktop from 'src/features/account/components/user-profile/wallet/UserWalletDesktop';

import config from 'src/config';

import type { Button } from 'src/toolkit/chakra/button';

interface Props {
  buttonSize?: ButtonProps['size'];
  ButtonComponent?: typeof Button;
}

const UserProfileDesktop = ({ buttonSize, ButtonComponent }: Props) => {
  if (config.features.account.isEnabled) {
    return <UserProfileAuth0 buttonSize={ buttonSize } ButtonComponent={ ButtonComponent }/>;
  }
  if (config.features.connectWallet.isEnabled) {
    return <UserWalletDesktop buttonSize={ buttonSize } ButtonComponent={ ButtonComponent }/>;
  }
  return null;
};

export default UserProfileDesktop;
