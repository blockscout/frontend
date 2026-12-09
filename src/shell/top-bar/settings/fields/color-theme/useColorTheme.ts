// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import config from 'src/config';
import * as cookies from 'src/shared/storage/cookies';

import type { ColorMode } from 'src/toolkit/chakra/color-mode';
import { useColorMode } from 'src/toolkit/chakra/color-mode';

import { useSettingsContext } from '../../context';
import type { ColorThemeId } from './config';
import { SYSTEM_COLOR_THEME_ID, isConcreteColorTheme } from './config';
import { getInitialColorTheme, getThemeHexWithOverrides, isColorThemeAvailable, resolveColorTheme } from './utils';

const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

const concreteThemes = config.shell.topBar.colorTheme.themes.filter(isConcreteColorTheme);

function getPrefersDark(): boolean {
  return window.matchMedia(PREFERS_DARK_QUERY).matches;
}

interface ColorThemeState {
  readonly activeThemeId: ColorThemeId | undefined;
  readonly selectTheme: (themeId: ColorThemeId) => void;
}

// Paints the stored color theme on mount, and follows a theme picked in another tab through the `storage` event.
// The color mode cannot stand in for it: the dark variants share one mode and differ only in the root CSS vars set here.
export function useColorTheme(): ColorThemeState {
  const { setColorMode } = useColorMode();
  const settingsContext = useSettingsContext();

  const activeThemeId = settingsContext?.colorTheme;
  const setActiveThemeId = settingsContext?.setColorTheme;

  const applyTheme = React.useCallback((themeId: ColorThemeId, prefersDark: boolean) => {
    const concreteThemeId = resolveColorTheme(themeId, prefersDark);
    const concreteTheme = concreteThemes.find((theme) => theme.id === concreteThemeId);
    const varValue = getThemeHexWithOverrides(concreteThemeId);

    // Stryker disable next-line ConditionalExpression,LogicalOperator: the id is one of the offered themes, so neither lookup can miss; the guard narrows types
    if (!concreteTheme || !varValue) {
      return;
    }

    setColorMode(themeId === SYSTEM_COLOR_THEME_ID ? SYSTEM_COLOR_THEME_ID : concreteTheme.colorMode);

    const varName = concreteTheme.colorMode === 'light' ? '--chakra-colors-white' : '--chakra-colors-black';
    const varNameBg = concreteTheme.colorMode === 'light' ? '--chakra-colors-theme-bg-primary-_light' : '--chakra-colors-theme-bg-primary-_dark';
    window.document.documentElement.style.setProperty(varName, varValue);
    window.document.documentElement.style.setProperty(varNameBg, varValue);

    cookies.set(cookies.NAMES.COLOR_MODE, concreteTheme.colorMode);
    cookies.set(cookies.NAMES.COLOR_THEME, themeId);
    window.localStorage.setItem(cookies.NAMES.COLOR_MODE, concreteTheme.colorMode);
    window.localStorage.setItem(cookies.NAMES.COLOR_THEME, themeId);
  }, [ setColorMode ]);

  React.useEffect(() => {
    const prefersDark = getPrefersDark();
    const nextColorTheme = getInitialColorTheme({
      cookieColorMode: cookies.get(cookies.NAMES.COLOR_MODE) as ColorMode | undefined,
      cookieColorTheme: cookies.get(cookies.NAMES.COLOR_THEME),
      prefersDark,
    });

    applyTheme(nextColorTheme, prefersDark);
    setActiveThemeId?.(nextColorTheme);
  // should run only on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ ]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== cookies.NAMES.COLOR_THEME || !event.newValue || !isColorThemeAvailable(event.newValue)) {
        return;
      }

      applyTheme(event.newValue, getPrefersDark());
      setActiveThemeId?.(event.newValue);
    };
    window.addEventListener('storage', handleStorage);

    return () => window.removeEventListener('storage', handleStorage);
  }, [ applyTheme, setActiveThemeId ]);

  React.useEffect(() => {
    if (activeThemeId !== SYSTEM_COLOR_THEME_ID) {
      return;
    }

    const mediaQuery = window.matchMedia(PREFERS_DARK_QUERY);
    const handleChange = (event: MediaQueryListEvent) => applyTheme(SYSTEM_COLOR_THEME_ID, event.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [ activeThemeId, applyTheme ]);

  const selectTheme = React.useCallback((themeId: ColorThemeId) => {
    applyTheme(themeId, getPrefersDark());
    setActiveThemeId?.(themeId);
  }, [ applyTheme, setActiveThemeId ]);

  return { activeThemeId, selectTheme };
}
