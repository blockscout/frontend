// SPDX-License-Identifier: LicenseRef-Blockscout

import { useMultichainContext } from 'src/features/multichain/context';

export function useChartFileNamePostfix(): string | undefined {
  const chainName = useMultichainContext()?.chain.name;

  return chainName ? ` on ${ chainName }` : undefined;
}
