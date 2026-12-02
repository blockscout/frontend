// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, chakra } from '@chakra-ui/react';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import React from 'react';

import CodeEditorCollapseButton from './CodeEditorCollapseButton';
import CodeEditorOutlineTree from './CodeEditorOutlineTree';
import { OUTLINE_HEADER_HEIGHT, OUTLINE_ROW_HEIGHT } from './utils/outline-size';
import { findVisibleSymbolAtPosition } from './utils/outline-symbols';
import type { SoliditySymbol } from './utils/scan-solidity-symbols';
import { scanSoliditySymbols } from './utils/scan-solidity-symbols';
import { scrollIntoListView } from './utils/scroll-into-list-view';
import { SIDE_BAR_LABEL_STYLE } from './utils/side-bar-label-style';
import { useEditorCursorPosition } from './utils/useEditorCursorPosition';

interface Props {
  readonly fileKey: string;
  readonly source: string;
  readonly editor: monaco.editor.IStandaloneCodeEditor | undefined;
  readonly isExpanded: boolean;
  readonly onExpandedToggle: () => void;
  readonly onSymbolSelect: (symbol: SoliditySymbol) => void;
}

const NO_COLLAPSED_SYMBOLS: ReadonlySet<SoliditySymbol> = new Set();

const CodeEditorOutline = ({ fileKey, source, editor, isExpanded, onExpandedToggle, onSymbolSelect }: Props) => {
  const [ collapsedSymbols, setCollapsedSymbols ] = React.useState(NO_COLLAPSED_SYMBOLS);
  const listRef = React.useRef<HTMLDivElement>(null);

  const cursorPosition = useEditorCursorPosition(editor);

  const symbols = React.useMemo(() => scanSoliditySymbols(source), [ source ]);
  const collapsibleSymbols = React.useMemo(() => symbols.filter((symbol) => symbol.children.length > 0), [ symbols ]);

  const highlightedSymbol = React.useMemo(() => {
    if (cursorPosition?.modelKey !== fileKey) {
      return undefined;
    }

    return findVisibleSymbolAtPosition(symbols, cursorPosition.position, collapsedSymbols);
  }, [ collapsedSymbols, cursorPosition, fileKey, symbols ]);

  const hasExpandedSymbols = collapsibleSymbols.some((symbol) => !collapsedSymbols.has(symbol));

  const handleCollapseAllClick = React.useCallback(() => {
    setCollapsedSymbols(new Set(collapsibleSymbols));
  }, [ collapsibleSymbols ]);

  const handleSymbolToggle = React.useCallback((symbol: SoliditySymbol) => {
    setCollapsedSymbols((prev) => {
      const next = new Set(prev);
      if (!next.delete(symbol)) {
        next.add(symbol);
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    const list = listRef.current;
    const highlightedRow = list?.querySelector<HTMLElement>('[aria-current]');

    list && highlightedRow && scrollIntoListView(highlightedRow, list);
  }, [ highlightedSymbol, isExpanded ]);

  return (
    <chakra.section
      aria-label="Outline"
      // Monaco scopes its theme variables and the colors of the `codicon-symbol-*` icons to these classes.
      className="monaco-workbench monaco-component"
      display="flex"
      flexDirection="column"
      h="100%"
    >
      <Flex h={ `${ OUTLINE_HEADER_HEIGHT }px` } flexShrink={ 0 } alignItems="center" pr="8px" borderTopWidth="1px" borderColor="border.divider">
        <chakra.button
          display="flex"
          alignItems="center"
          flexGrow={ 1 }
          alignSelf="stretch"
          minW={ 0 }
          cursor="pointer"
          aria-expanded={ isExpanded }
          onClick={ onExpandedToggle }
        >
          <Box
            className="codicon codicon-tree-item-expanded"
            transform={ isExpanded ? undefined : 'rotate(-90deg)' }
            boxSize="16px"
            mx="2px"
            flexShrink={ 0 }
          />
          <chakra.span css={ SIDE_BAR_LABEL_STYLE }>Outline</chakra.span>
        </chakra.button>
        { isExpanded && (
          <CodeEditorCollapseButton onClick={ handleCollapseAllClick } label="Collapse all" isDisabled={ !hasExpandedSymbols }/>
        ) }
      </Flex>
      { isExpanded && (
        <Box ref={ listRef } flexGrow={ 1 } minH={ 0 } overflowY="scroll" pb="22px">
          { symbols.length > 0 ? (
            <CodeEditorOutlineTree
              symbols={ symbols }
              collapsedSymbols={ collapsedSymbols }
              highlightedSymbol={ highlightedSymbol }
              onSelect={ onSymbolSelect }
              onToggle={ handleSymbolToggle }
            />
          ) : (
            <Box px="8px" lineHeight={ `${ OUTLINE_ROW_HEIGHT }px` }>No symbols found</Box>
          ) }
        </Box>
      ) }
    </chakra.section>
  );
};

export default React.memo(CodeEditorOutline);
