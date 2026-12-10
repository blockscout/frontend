// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { SwitchProps } from 'src/toolkit/chakra/switch';
import { Switch } from 'src/toolkit/chakra/switch';

import { useSettingsContext } from '../context';

const SettingsXmasDecor = (props: SwitchProps) => {
  const settingsContext = useSettingsContext();

  if (!settingsContext) {
    return null;
  }

  const { isXmasDecorHidden, toggleIsXmasDecorHidden } = settingsContext;

  return (
    <Switch
      id="xmas-decor"
      checked={ isXmasDecorHidden }
      onCheckedChange={ toggleIsXmasDecorHidden }
      direction="rtl"
      justifyContent="space-between"
      w="100%"
      minH="32px"
      { ...props }
    >
      Hide xmas decoration
    </Switch>
  );
};

export default React.memo(SettingsXmasDecor);
