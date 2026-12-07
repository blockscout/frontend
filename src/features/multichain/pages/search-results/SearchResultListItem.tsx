// SPDX-License-Identifier: LicenseRef-Blockscout

import type { HTMLChakraProps } from '@chakra-ui/react';
import { Flex } from '@chakra-ui/react';
import React from 'react';

import { Link } from 'src/toolkit/chakra/link';

const ITEM_PROPS = {
  display: 'flex',
  alignItems: { base: 'flex-start', lg: 'center' },
  flexDir: { base: 'column', lg: 'row' },
  rowGap: { base: 3, lg: 0 },
  columnGap: 3,
  pl: 1,
  pr: 4,
  py: 3,
  borderBottomWidth: '1px',
  borderBottomStyle: 'solid',
  borderBottomColor: 'border.divider',
  _last: {
    borderBottomWidth: '0',
  },
} as const satisfies HTMLChakraProps<'div'>;

interface Props {
  readonly href: string | undefined;
  readonly children: React.ReactNode;
}

const SearchResultListItem = ({ href, children }: Props) => {
  if (!href) {
    return <Flex { ...ITEM_PROPS }>{ children }</Flex>;
  }

  return (
    <Link
      className="group"
      variant="plain"
      href={ href }
      _hover={{
        color: 'hover',
      }}
      { ...ITEM_PROPS }
    >
      { children }
    </Link>
  );
};

export default React.memo(SearchResultListItem);
