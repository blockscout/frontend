// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, chakra } from '@chakra-ui/react';
import React from 'react';

import { OUTLINE_ROW_HEIGHT } from './utils/outline-size';
import type { SoliditySymbol } from './utils/scan-solidity-symbols';
import { getSymbolIconClassName } from './utils/solidity-symbol-kinds';
import useThemeColors from './utils/useThemeColors';

interface Props {
  readonly symbol: SoliditySymbol;
  readonly level: number;
  readonly isHighlighted: boolean;
  readonly isCollapsed: boolean;
  readonly onSelect: (symbol: SoliditySymbol) => void;
  readonly onToggle: (symbol: SoliditySymbol) => void;
}

const CodeEditorOutlineItem = ({ symbol, level, isHighlighted, isCollapsed, onSelect, onToggle }: Props) => {
  const themeColors = useThemeColors();
  const isCollapsible = symbol.children.length > 0;
  const selectionBackground = themeColors['list.inactiveSelectionBackground'];

  const handleClick = React.useCallback(() => {
    onSelect(symbol);
  }, [ onSelect, symbol ]);

  const handleToggleClick = React.useCallback((event: React.MouseEvent) => {
    event.stopPropagation();
    onToggle(symbol);
  }, [ onToggle, symbol ]);

  return (
    <Flex
      pl={ `${ (isCollapsible ? 8 : 26) + level * 8 }px` }
      pr="8px"
      alignItems="center"
      overflow="hidden"
      whiteSpace="nowrap"
      cursor="pointer"
      lineHeight={ `${ OUTLINE_ROW_HEIGHT }px` }
      title={ symbol.name }
      aria-current={ isHighlighted || undefined }
      bgColor={ isHighlighted ? selectionBackground : 'none' }
      _hover={{
        bgColor: isHighlighted ? selectionBackground : themeColors['custom.list.hoverBackground'],
      }}
      onClick={ handleClick }
    >
      { isCollapsible && (
        <chakra.button
          className="codicon codicon-tree-item-expanded"
          transform={ isCollapsed ? 'rotate(-90deg)' : undefined }
          boxSize="16px"
          mr="2px"
          flexShrink={ 0 }
          cursor="pointer"
          aria-label={ `${ isCollapsed ? 'Expand' : 'Collapse' } ${ symbol.name }` }
          aria-expanded={ !isCollapsed }
          onClick={ handleToggleClick }
        />
      ) }
      <Box className={ getSymbolIconClassName(symbol.kind) } boxSize="16px" mr="4px" flexShrink={ 0 }/>
      <chakra.span overflow="hidden" textOverflow="ellipsis">{ symbol.name }</chakra.span>
    </Flex>
  );
};

export default React.memo(CodeEditorOutlineItem);
