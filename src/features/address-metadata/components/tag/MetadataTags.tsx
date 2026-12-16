// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, chakra } from '@chakra-ui/react';
import React from 'react';

import type { MetadataTag as TMetadataTag } from './types';

import { isHiddenTag } from 'src/features/address-metadata/utils/is-hidden-tag';

import config from 'src/config';

import { Badge } from 'src/toolkit/chakra/badge';
import { PopoverBody, PopoverContent, PopoverRoot, PopoverTrigger } from 'src/toolkit/chakra/popover';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import MetadataTag from './MetadataTag';

interface Props {
  className?: string;
  tags: Array<TMetadataTag>;
  addressHash?: string;
  isLoading?: boolean;
  noColors?: boolean;
}

const MetadataTags = ({ tags: allTags, addressHash, className, isLoading, noColors }: Props) => {
  const isMobile = useIsMobile();
  const tags = React.useMemo(() => allTags.filter((tag) => !isHiddenTag(tag)), [ allTags ]);
  const visibleNum = isMobile ? 2 : 3;

  const metaSuitesPlaceholder = config.features.metasuites.isEnabled ?
    <Box display="none" id="meta-suites__address-tag" data-ready={ !isLoading }/> :
    null;

  if (tags.length === 0) {
    return metaSuitesPlaceholder;
  }

  const tagMaxW = (() => {
    if (tags.length === 1) {
      return { base: '100%', lg: '300px' };
    }

    if (tags.length === 2) {
      return { base: 'calc((100% - 8px) / 2)', lg: '300px' };
    }
    return { base: 'calc((100% - 40px) / 2)', lg: '300px' };
  })();

  const content = (() => {
    if (tags.length > visibleNum) {
      return (
        <>
          { tags.slice(0, visibleNum).map((tag) => (
            <MetadataTag
              key={ tag.slug }
              data={ tag }
              addressHash={ addressHash }
              isLoading={ isLoading }
              maxW={ tagMaxW }
              noColors={ noColors }
            />
          )) }
          { metaSuitesPlaceholder }
          <PopoverRoot>
            <PopoverTrigger>
              <Badge loading={ isLoading } cursor="pointer" as="button" _hover={{ color: 'hover' }}>
                +{ tags.length - visibleNum }
              </Badge>
            </PopoverTrigger>
            <PopoverContent maxW="300px" w="fit-content">
              <PopoverBody>
                <Flex columnGap={ 2 } rowGap={ 2 } flexWrap="wrap">
                  { tags.slice(visibleNum).map((tag) => <MetadataTag key={ tag.slug } data={ tag } addressHash={ addressHash } noColors={ noColors }/>) }
                </Flex>
              </PopoverBody>
            </PopoverContent>
          </PopoverRoot>
        </>
      );
    }

    return (
      <>
        { tags.map((tag) => (
          <MetadataTag
            key={ tag.slug }
            data={ tag }
            addressHash={ addressHash }
            isLoading={ isLoading }
            maxW={ tagMaxW }
            noColors={ noColors }
          />
        )) }
        { metaSuitesPlaceholder }
      </>
    );
  })();

  return (
    <Flex className={ className } columnGap={ 2 } rowGap={ 2 } flexWrap="nowrap" alignItems="center" flexGrow={ 1 } maxW="100%" overflow="hidden">
      { content }
    </Flex>
  );
};

export default React.memo(chakra(MetadataTags));
