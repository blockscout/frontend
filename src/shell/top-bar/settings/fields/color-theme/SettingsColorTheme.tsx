// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { SettingsControlVariant } from '../../types';

import config from 'src/config';

import SettingsSample from '../../parts/SettingsSample';
import SettingsSamplesRow from '../../parts/SettingsSamplesRow';
import type { ColorThemeId } from './config';
import { isConcreteColorTheme } from './config';
import { useColorTheme } from './useColorTheme';

const MIN_THEMES_FOR_SWITCHER = 2;

const availableThemes = config.shell.topBar.colorTheme.themes;
const concreteThemes = availableThemes.filter(isConcreteColorTheme);

interface Props {
  onSelect?: () => void;
  variant?: SettingsControlVariant;
}

const SettingsColorTheme = ({ onSelect, variant = 'popover' }: Props) => {
  const { activeThemeId, selectTheme } = useColorTheme();

  const handleSelect = React.useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();

    const themeId = event.currentTarget.getAttribute('data-value') as ColorThemeId | null;

    // Stryker disable next-line ConditionalExpression: every sample renders its data-value, so the guard only narrows the nullable attribute type
    if (!themeId) {
      return;
    }

    selectTheme(themeId);
    onSelect?.();
  }, [ selectTheme, onSelect ]);

  const activeTheme = availableThemes.find((theme) => theme.id === activeThemeId);

  if (concreteThemes.length < MIN_THEMES_FOR_SWITCHER) {
    return null;
  }

  return (
    <SettingsSamplesRow variant={ variant } title="Color theme" mobileTitle="Theme" value={ activeTheme?.label }>
      { availableThemes.map((theme) => {
        return (
          <SettingsSample
            key={ theme.label }
            label={ theme.label }
            value={ theme.id }
            bg={ theme.sampleBg }
            isActive={ theme.id === activeThemeId }
            onClick={ handleSelect }
          />
        );
      }) }
    </SettingsSamplesRow>
  );
};

export default React.memo(SettingsColorTheme);
