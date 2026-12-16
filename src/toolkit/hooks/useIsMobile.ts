// SPDX-License-Identifier: LicenseRef-Blockscout

import { useBreakpointValue } from '@chakra-ui/react';

// The default behavior of useBreakpointValue was changed in the commit - https://github.com/chakra-ui/chakra-ui/commit/7f30a7b7eebae236b55fe639a202bbf354677143
// So, with ssr = true during the initial render it will return base value, which breaks sizes calculated on mount
// The explorer does not render the breakpoint-dependent parts on the server, so the default is false
export function useIsMobile(ssr = false): boolean | undefined {
  return useBreakpointValue({ base: true, lg: false }, { ssr });
}
