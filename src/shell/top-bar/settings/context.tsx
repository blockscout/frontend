// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { useAppContext } from 'src/shell/app/context';

import * as cookies from 'src/shared/storage/cookies';

import type { ColorThemeId } from './fields/color-theme/config';
import type { TimeFormat } from './fields/time-format/utils';

interface SettingsProviderProps {
  children: React.ReactNode;
}

interface TSettingsContext {
  timeFormat: TimeFormat;
  toggleTimeFormat: () => void;
  isLocalTime: boolean;
  toggleIsLocalTime: () => void;
  colorTheme: ColorThemeId | undefined;
  setColorTheme: (value: ColorThemeId) => void;
}

export const SettingsContext = React.createContext<TSettingsContext | null>(null);

export function SettingsContextProvider({ children }: SettingsProviderProps) {
  const { cookies: appCookies } = useAppContext();

  const [ timeFormat, setTimeFormat ] = React.useState<TimeFormat>(
    cookies.get(cookies.NAMES.TIME_FORMAT, appCookies) as TimeFormat || 'relative',
  );

  const [ isLocalTime, setIsLocalTime ] = React.useState<boolean>(
    (cookies.get(cookies.NAMES.LOCAL_TIME, appCookies) ?? 'true') === 'true',
  );

  const [ colorTheme, setColorTheme ] = React.useState<ColorThemeId>();

  const toggleTimeFormat = React.useCallback(() => {
    const nextValue = timeFormat === 'relative' ? 'absolute' : 'relative';
    cookies.set(cookies.NAMES.TIME_FORMAT, nextValue);
    setTimeFormat(nextValue);
  }, [ timeFormat ]);

  const toggleIsLocalTime = React.useCallback(() => {
    const nextValue = !isLocalTime;
    cookies.set(cookies.NAMES.LOCAL_TIME, nextValue ? 'true' : 'false');
    setIsLocalTime(nextValue);
  }, [ isLocalTime ]);

  const value = React.useMemo(() => {
    return {
      timeFormat,
      toggleTimeFormat,
      isLocalTime,
      toggleIsLocalTime,
      colorTheme,
      setColorTheme,
    };
  }, [ timeFormat, toggleTimeFormat, isLocalTime, toggleIsLocalTime, colorTheme ]);

  return (
    <SettingsContext.Provider value={ value }>
      { children }
    </SettingsContext.Provider>
  );
}

export function useSettingsContext(disabled?: boolean) {
  const context = React.useContext(SettingsContext);
  if (context === undefined || disabled) {
    return null;
  }
  return context;
}
