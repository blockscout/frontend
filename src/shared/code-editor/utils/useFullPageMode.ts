// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

interface FullPageMode {
  readonly isFullPage: boolean;
  readonly toggleFullPage: () => void;
}

// While `isAvailable` is false the mode is off, and a request to enter it waits until it turns true again.
// In the mode the document does not scroll, and an Escape that reaches the document leaves the mode.
export function useFullPageMode(isAvailable: boolean): FullPageMode {
  const [ isRequested, setIsRequested ] = React.useState(false);
  const isFullPage = isAvailable && isRequested;

  const toggleFullPage = React.useCallback(() => {
    setIsRequested((prev) => !prev);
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
    if (!isFullPage) {
      return;
    }

    // Monaco stops the propagation of a key it runs a command on, such as the Escape that closes its find widget,
    // so an Escape that reaches the document is free. `defaultPrevented` tells nothing: Monaco's text area
    // prevents the default of every Escape.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsRequested(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ isFullPage ]);

  return React.useMemo(() => ({ isFullPage, toggleFullPage }), [ isFullPage, toggleFullPage ]);
}
