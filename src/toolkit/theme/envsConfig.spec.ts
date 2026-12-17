import { describe, expect, it } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

import type envsConfig from './envsConfig';

async function loadEnvsConfig(envs: Array<[ string, string ]>): Promise<typeof envsConfig> {
  return withEnvs(envs, async() => (await import('./envsConfig')).default);
}

describe('envsConfig', () => {
  it('has no overrides, fonts or hero banner when nothing is configured', async() => {
    const config = await loadEnvsConfig([]);

    expect(config).toEqual({ colorThemeOverrides: {}, fonts: { heading: null, body: null }, heroBanner: null });
  });

  it('parses each theme variable, single-quoted JSON included', async() => {
    const config = await loadEnvsConfig([
      [ 'NEXT_PUBLIC_COLOR_THEME_OVERRIDES', '{\'bg\':{\'primary\':{\'_light\':{\'value\':\'#f0f0f0\'}}}}' ],
      [ 'NEXT_PUBLIC_FONT_FAMILY_HEADING', '{\'name\':\'Heading\',\'url\':\'https://fonts.example.com/heading.css\'}' ],
      [ 'NEXT_PUBLIC_FONT_FAMILY_BODY', '{\'name\':\'Body\',\'url\':\'https://fonts.example.com/body.css\'}' ],
      [ 'NEXT_PUBLIC_HOMEPAGE_HERO_BANNER_CONFIG', '{\'text\':\'Hi\',\'button\':{\'_default\':{\'background\':[\'#111111\']}}}' ],
    ]);

    expect(config.colorThemeOverrides).toEqual({ bg: { primary: { _light: { value: '#f0f0f0' } } } });
    expect(config.fonts.heading).toEqual({ name: 'Heading', url: 'https://fonts.example.com/heading.css' });
    expect(config.fonts.body).toEqual({ name: 'Body', url: 'https://fonts.example.com/body.css' });
    expect(config.heroBanner).toEqual({ text: 'Hi', button: { _default: { background: [ '#111111' ] } } });
  });

  it('has no overrides when the overrides value is not valid JSON', async() => {
    const config = await loadEnvsConfig([ [ 'NEXT_PUBLIC_COLOR_THEME_OVERRIDES', '{bg' ] ]);

    expect(config.colorThemeOverrides).toEqual({});
  });

  it('keeps the overrides as configured after the theme colors merge them with the defaults', async() => {
    const { config, colors } = await withEnvs(
      [ [ 'NEXT_PUBLIC_COLOR_THEME_OVERRIDES', '{"bg":{"primary":{"_light":{"value":"#f0f0f0"}}}}' ] ],
      async() => ({
        config: (await import('./envsConfig')).default,
        colors: (await import('./foundations/colors')).default,
      }),
    );

    expect(colors.theme.bg.primary).toEqual({ _light: { value: '#f0f0f0' }, _dark: { value: '#101112' } });
    expect(config.colorThemeOverrides).toEqual({ bg: { primary: { _light: { value: '#f0f0f0' } } } });
  });
});
