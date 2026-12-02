// SPDX-License-Identifier: LicenseRef-Blockscout

import { Flex, Box } from '@chakra-ui/react';
import React from 'react';

import { BREADCRUMBS_HEIGHT } from './utils/file-navigation-size';
import { getBreadcrumbChunks } from './utils/get-breadcrumb-chunks';
import useThemeColors from './utils/useThemeColors';

interface Props {
  path: string;
  hasRawPaths: boolean;
}

const CodeEditorBreadcrumbs = ({ path, hasRawPaths }: Props) => {
  const chunks = getBreadcrumbChunks(path, hasRawPaths);
  const themeColors = useThemeColors();

  const rowRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const row = rowRef.current;
    if (!row) {
      return;
    }

    const observer = new ResizeObserver(() => {
      row.scrollLeft = row.scrollWidth;
    });
    // The chunks too: their text widens when the web font loads, while the row keeps its size
    [ row, ...Array.from(row.children) ].forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [ path ]);

  return (
    <Flex
      ref={ rowRef }
      contain="inline-size"
      overflowX="auto"
      overscrollBehaviorX="contain"
      scrollbar="hidden"
      whiteSpace="nowrap"
      color={ themeColors['breadcrumbs.foreground'] }
      bgColor={ themeColors['editor.background'] }
      pl="16px"
      pr="8px"
      fontSize="11px"
      lineHeight={ `${ BREADCRUMBS_HEIGHT }px` }
      alignItems="center"
    >
      { chunks.map((chunk, index) => {
        return (
          <React.Fragment key={ index }>
            { index !== 0 && (
              <Box
                className="codicon codicon-breadcrumb-separator"
                boxSize="16px"
                _before={{
                  content: '"\\eab6"',
                }}/>
            ) }
            <Box>{ chunk }</Box>
          </React.Fragment>
        );
      }) }
    </Flex>
  );
};

export default React.memo(CodeEditorBreadcrumbs);
