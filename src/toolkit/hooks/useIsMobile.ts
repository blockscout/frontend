// SPDX-License-Identifier: LicenseRef-Blockscout

import { useBreakpointValue } from '@chakra-ui/react';

// The default behavior of useBreakpointValue was changed in the commit - https://github.com/chakra-ui/chakra-ui/commit/7f30a7b7eebae236b55fe639a202bbf354677143
// So, with ssr = true during the initial render it will return base value, which breaks sizes calculated on mount
// Pass ssr = true when the component renders its breakpoint-dependent parts on the server
export function useIsMobile(ssr = false): boolean | undefined {
  return useBreakpointValue({ base: true, lg: false }, { ssr });
}
