// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box } from '@chakra-ui/react';
import React from 'react';

import CodeEditorOutlineItem from './CodeEditorOutlineItem';
import { OUTLINE_ROW_HEIGHT } from './utils/outline-size';
import { groupMembersByKind } from './utils/outline-symbols';
import type { SoliditySymbol } from './utils/scan-solidity-symbols';

interface Props {
  readonly symbols: ReadonlyArray<SoliditySymbol>;
  readonly collapsedSymbols: ReadonlySet<SoliditySymbol>;
  readonly highlightedSymbol: SoliditySymbol | undefined;
  readonly onSelect: (symbol: SoliditySymbol) => void;
  readonly onToggle: (symbol: SoliditySymbol) => void;
}

const CodeEditorOutlineTree = ({ symbols, collapsedSymbols, highlightedSymbol, onSelect, onToggle }: Props) => {
  const groupsBySymbol = React.useMemo(() => {
    return new Map(symbols.map((symbol) => [ symbol, groupMembersByKind(symbol.children) ]));
  }, [ symbols ]);

  return (
    <Box>
      { symbols.map((symbol, index) => {
        const isCollapsed = collapsedSymbols.has(symbol);

        return (
          <React.Fragment key={ index }>
            <CodeEditorOutlineItem
              symbol={ symbol }
              level={ 0 }
              isHighlighted={ symbol === highlightedSymbol }
              isCollapsed={ isCollapsed }
              onSelect={ onSelect }
              onToggle={ onToggle }
            />
            { !isCollapsed && groupsBySymbol.get(symbol)?.map((group) => (
              <React.Fragment key={ group.kind }>
                <Box pl="34px" pr="8px" lineHeight={ `${ OUTLINE_ROW_HEIGHT }px` } fontSize="11px" opacity={ 0.7 } whiteSpace="nowrap">
                  { group.label }
                </Box>
                { group.symbols.map((member, memberIndex) => (
                  <CodeEditorOutlineItem
                    key={ memberIndex }
                    symbol={ member }
                    level={ 1 }
                    isHighlighted={ member === highlightedSymbol }
                    isCollapsed={ false }
                    onSelect={ onSelect }
                    onToggle={ onToggle }
                  />
                )) }
              </React.Fragment>
            )) }
          </React.Fragment>
        );
      }) }
    </Box>
  );
};

export default React.memo(CodeEditorOutlineTree);
