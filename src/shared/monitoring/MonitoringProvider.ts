// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import * as queue from './queue';

interface Props {
  children: React.ReactNode;
}

export default function MonitoringProvider({ children }: Props) {
  React.useEffect(() => {
    const removeListener = queue.installEarlyListener();
    const cancelInit = queue.scheduleInit();
    return () => {
      cancelInit();
      removeListener();
    };
  }, []);

  return children;
}
