// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

interface FullPageMode {
  readonly isFullPage: boolean;
  readonly toggleFullPage: () => void;
}

// The mode is off while `isAvailable` is false, and only a toggle made while it is true enters the mode.
// In the mode the document does not scroll, and an Escape that reaches the document leaves the mode.
export function useFullPageMode(isAvailable: boolean): FullPageMode {
  const [ isFullPage, setIsFullPage ] = React.useState(false);

  if (isFullPage && !isAvailable) {
    setIsFullPage(false);
  }

  const toggleFullPage = React.useCallback(() => {
    setIsFullPage((prev) => !prev);
  }, []);

  React.useEffect(() => {
    if (!isFullPage) {
      return;
    }

    const rootStyle = document.documentElement.style;
    const prevOverflow = rootStyle.overflow;
    rootStyle.overflow = 'hidden';

    return () => {
      rootStyle.overflow = prevOverflow;
    };
  }, [ isFullPage ]);

  React.useEffect(() => {
    // Stryker disable next-line ConditionalExpression: outside the mode an Escape sets the state it already has; the guard scopes the listener to the mode
    if (!isFullPage) {
      return;
    }

    // Monaco stops the propagation of a key it runs a command on, such as the Escape that closes its find widget,
    // so an Escape that reaches the document is free. `defaultPrevented` tells nothing: Monaco's text area
    // prevents the default of every Escape.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullPage(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ isFullPage ]);

  return React.useMemo(() => ({ isFullPage, toggleFullPage }), [ isFullPage, toggleFullPage ]);
}
