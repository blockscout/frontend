import { describe, expect, it } from 'vitest';

import { getColorModeValue } from './color-mode-value';

describe('getColorModeValue', () => {
  it('uses the first value for the light mode and the second for the dark one', () => {
    expect(getColorModeValue([ 'red.500', 'blue.500' ], 'white')).toEqual({ _light: 'red.500', _dark: 'blue.500' });
  });

  it('uses a single value for both modes', () => {
    expect(getColorModeValue([ 'red.500' ], 'white')).toEqual({ _light: 'red.500', _dark: 'red.500' });
  });

  it('falls back for both modes when no value is set', () => {
    expect(getColorModeValue(undefined, 'white')).toEqual({ _light: 'white', _dark: 'white' });
  });

  it('falls back for the light mode when only the dark value is set', () => {
    expect(getColorModeValue([ undefined, 'blue.500' ], 'white')).toEqual({ _light: 'white', _dark: 'blue.500' });
  });
});
