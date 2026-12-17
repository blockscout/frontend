# Blockscout UI Toolkit

A comprehensive collection of reusable Chakra UI components and theme system for Blockscout's projects. This toolkit provides a consistent design system and UI components to maintain visual consistency across Blockscout applications.

## Features

- 🎨 Pre-configured Chakra UI theme with Blockscout's design system
- 🧩 Reusable UI components built on Chakra UI
- 🌓 Built-in dark mode support
- 📱 Responsive and accessible components
- 🔍 TypeScript support with proper type definitions

## Installation

### Package Installation

Install the package using your preferred package manager:

```bash
# Using npm
npm install @blockscout/ui-toolkit

# Using pnpm
pnpm add @blockscout/ui-toolkit
```

### Required Dependencies

Ensure you have the following peer dependencies installed:

```json
{
  "dependencies": {
    "@blockscout/ui-toolkit": "latest",
    "@chakra-ui/react": ">=3.36.1",
    "@emotion/react": ">=11.14.0",
    "@uidotdev/usehooks": ">=2.4.1",
    "bignumber.js": ">=9.3.1",
    "d3": ">=7.6.1",
    "d3-sankey": ">=0.12.3",
    "dayjs": ">=1.11.5",
    "dom-to-image": ">=2.6.0",
    "es-toolkit": ">=1.39.10",
    "next-themes": ">=0.4.4",
    "react": ">=18.3.1",
    "react-dom": ">=18.3.1",
    "react-hook-form": ">=7.52.1"
  },
  "devDependencies": {
    "@chakra-ui/cli": ">=3.36.1",
    "@types/node": "^20",
    "@types/react": "18.3.12",
    "@types/react-dom": "18.3.1",
    "typescript": ">=6"
  }
}
```

TypeScript 6 or newer is required: the package's type declarations import `type-fest`, which needs it.

## Quick Start

### 1. Theme Setup

Create a `theme.ts` file in your project and configure the Blockscout theme:

```tsx
// Basic setup
import { theme } from '@blockscout/ui-toolkit';
export default theme;
```

Or extend the theme with custom overrides:

```tsx
import { createSystem } from '@chakra-ui/react';
import { themeConfig } from '@blockscout/ui-toolkit';

const customOverrides = {
  // Add your custom theme overrides here
  theme: {
    semanticTokens: {
      colors: {
        brand: {
          primary: { value: '#5353D3' }
        },
      },
    },
  },
};

export default createSystem(themeConfig, customOverrides);
```

### 2. Provider Setup

Wrap your application with the ChakraProvider:

```tsx
import { ChakraProvider } from '@chakra-ui/react';
import { Button } from '@blockscout/ui-toolkit';
import theme from './theme';

function App() {
  return (
    <ChakraProvider theme={theme}>
      <Button>Click me</Button>
    </ChakraProvider>
  );
}
```

### 3. TypeScript Support

Add the following script to your `package.json` to generate Chakra UI type definitions:

```json
{
  "scripts": {
    "chakra:typegen": "chakra typegen ./src/theme.ts"
  }
}
```

### 4. Routing

The toolkit has no router of its own. `Link`, `LinkOverlay`, `RoutedTabs` and `useActiveTabFromQuery` read
the navigation primitives from a `RouterProvider`; the adapter interface they rely on is
`RouterContextValue` in `src/toolkit/router/types.ts` (exported as types from the package):

- `Link` — a forward-ref component taking `href` (a string or `{ pathname, query, hash }`), the navigation
  hints `scroll` / `shallow` / `prefetch`, anchor attributes and `children`.
- `router` — `{ query, pathname, asPath, push(url, options?), replace(url, options?) }`, with options
  `{ shallow?, scroll? }`.
- `pathname` — the current path, or `null` when the host cannot tell.

Without a provider the toolkit falls back to a plain `<a href>` (an object `href` is stringified) and a
router whose `push` / `replace` resolve `false`; client-side navigation needs the provider.

A minimal Next.js (Pages Router) adapter:

```tsx
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/router';
import React from 'react';
import { RouterProvider } from '@blockscout/ui-toolkit';
import type { RouterContextValue, RouterLinkProps } from '@blockscout/ui-toolkit';

const Link = React.forwardRef<HTMLAnchorElement, RouterLinkProps>(function Link(props, ref) {
  return <NextLink ref={ref} {...props} href={props.href as never} />;
});

function AppRouterProvider({ children }: { children: React.ReactNode }) {
  const nextRouter = useRouter();
  const pathname = usePathname();

  const value = React.useMemo((): RouterContextValue => ({
    Link,
    router: {
      query: nextRouter.query,
      pathname: nextRouter.pathname,
      asPath: nextRouter.asPath,
      push: (url, options) => nextRouter.push(url as never, undefined, options),
      replace: (url, options) => nextRouter.replace(url as never, undefined, options),
    },
    pathname,
  }), [nextRouter, pathname]);

  return <RouterProvider value={value}>{children}</RouterProvider>;
}
```

### 5. Environment variables

The toolkit reads these variables from `window.__envs` in the browser and `process.env` on the server, when
the module loads. Set them before the toolkit is imported; all are optional.

| Variable | Read by |
| --- | --- |
| `NEXT_PUBLIC_COLOR_THEME_OVERRIDES` | the theme colors |
| `NEXT_PUBLIC_FONT_FAMILY_BODY` | the body typeface |
| `NEXT_PUBLIC_FONT_FAMILY_HEADING` | the heading typeface |
| `NEXT_PUBLIC_HOMEPAGE_HERO_BANNER_CONFIG` | the hero button colors (its `button` field) |
| `NEXT_PUBLIC_APP_INSTANCE` | `pw` marks a Playwright run: the tooltip stays open longer, and `localStorage` overrides the other variables |

## Development

### Local Development

1. Clone the repository and install dependencies:
```bash
pnpm
```

2. Start the development server:
```bash
pnpm dev
```

3. Build the package:
```bash
pnpm build
```

### Publishing

#### Manual Publishing

1. Update the package version:
```bash
npm version <version-tag>
```

2. Build the package:
```bash
npm run build
```

3. Publish to NPM:
```bash
npm publish --access public
```

#### Automated Publishing

Use the `toolkit-npm-publisher.yml` GitHub Actions workflow for automated publishing.

## Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support

For issues, feature requests, or questions, please open an issue in the repository.

## License

This project is licensed under the Blockscout Software Licence. See the [LICENSE](https://raw.githubusercontent.com/blockscout/frontend/refs/heads/main/LICENSE) file for full terms.