// SPDX-License-Identifier: LicenseRef-Blockscout

import { chakra } from '@chakra-ui/react';
import React from 'react';

import type { Props } from './types';

import AppErrorBoundary from 'src/shell/errors/AppErrorBoundary';
import { useColorTheme } from 'src/shell/top-bar/settings/fields/color-theme/useColorTheme';

import * as Layout from './components';

const LayoutBare = ({ children }: Props) => {
  // without the top bar there is no settings control to paint the color theme
  useColorTheme();

  return (
    <Layout.Root content={ children }>
      <AppErrorBoundary mx="auto" px={ 4 }>
        <chakra.main>
          { children }
        </chakra.main>
      </AppErrorBoundary>
    </Layout.Root>
  );
};

export default LayoutBare;
