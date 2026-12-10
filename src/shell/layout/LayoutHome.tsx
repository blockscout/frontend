// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box } from '@chakra-ui/react';
import React from 'react';
import XmasGarland from 'src/xmas/XmasGarland';

import type { Props } from './types';

import HeaderAlert from 'src/shell/header/HeaderAlert';
import HeaderMobile from 'src/shell/header/HeaderMobile';
import { useSettingsContext } from 'src/shell/top-bar/settings/context';

import AppErrorBoundary from 'src/shared/errors/AppErrorBoundary';

import * as Layout from './components';

const LayoutHome = ({ children }: Props) => {
  const isXmasDecorHidden = Boolean(useSettingsContext()?.isXmasDecorHidden);

  return (
    <Layout.Root content={ children }>
      <Layout.Container>
        <Box position="relative">
          <Layout.TopRow/>
          { !isXmasDecorHidden && <XmasGarland/> }
        </Box>
        { /* mobile: the sticky header would cover the hanging cubes, so push it below them */ }
        { !isXmasDecorHidden && <Box display={{ base: 'block', lg: 'none' }} h={ 6 }/> }
        <Layout.NavBar/>
        <HeaderMobile hideSearchButton/>
        <Layout.MainArea>
          <Layout.SideBar/>
          <Layout.MainColumn
            paddingTop={{ base: 3, lg: 6 }}
          >
            <HeaderAlert mb={ 3 }/>
            <AppErrorBoundary>
              { children }
            </AppErrorBoundary>
          </Layout.MainColumn>
        </Layout.MainArea>
        <Layout.Footer/>
      </Layout.Container>
    </Layout.Root>
  );
};

export default LayoutHome;
