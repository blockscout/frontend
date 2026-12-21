// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex } from '@chakra-ui/react';
import { throttle } from 'es-toolkit';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import React from 'react';

import type { File, Monaco } from './types';

import type { TabsTriggerProps } from 'src/toolkit/chakra/tabs';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'src/toolkit/chakra/tabs';
import { shift, cmd } from 'src/toolkit/utils/htmlEntities';

import CodeEditorFileExplorer from './CodeEditorFileExplorer';
import CodeEditorFullPageButton from './CodeEditorFullPageButton';
import CodeEditorSearch from './CodeEditorSearch';
import type { SoliditySymbol } from './utils/scan-solidity-symbols';
import { SIDE_BAR_LABEL_STYLE } from './utils/side-bar-label-style';
import useThemeColors from './utils/useThemeColors';

interface Props {
  monaco: Monaco | undefined;
  editor: monaco.editor.IStandaloneCodeEditor | undefined;
  data: Array<File>;
  isTreePossible: boolean;
  hasOutline: boolean;
  onFileSelect: (index: number, lineNumber?: number) => void;
  selectedFile: string;
  mainFile?: string;
  isFullPage: boolean;
  onFullPageToggle: (() => void) | undefined;
}

const DRAWER_WIDTH = 300;

const NOT_SCROLLED_TABS: Record<string, boolean> = {};

const CodeEditorSideBar = ({
  onFileSelect,
  data,
  isTreePossible,
  hasOutline,
  monaco,
  editor,
  selectedFile,
  mainFile,
  isFullPage,
  onFullPageToggle,
}: Props) => {

  const [ scrolledTabs, setScrolledTabs ] = React.useState(NOT_SCROLLED_TABS);
  const [ isDrawerOpen, setIsDrawerOpen ] = React.useState(false);
  const [ activeTab, setActiveTab ] = React.useState('explorer');
  const [ searchValue, setSearchValue ] = React.useState('');
  const [ actionBarRenderer, setActionBarRenderer ] = React.useState<() => React.JSX.Element>();

  const themeColors = useThemeColors();

  const isStuck = scrolledTabs[activeTab] ?? false;

  const tabProps: Partial<TabsTriggerProps> = {
    css: SIDE_BAR_LABEL_STYLE,
    lineHeight: '35px',
    color: themeColors['tab.inactiveForeground'],
    _selected: {
      color: themeColors['tab.activeForeground'],
    },
    px: 0,
  };

  const setTabScrolledThrottled = React.useRef(throttle((tab: string, isScrolled: boolean) => {
    setScrolledTabs((prev) => prev[tab] === isScrolled ? prev : { ...prev, [tab]: isScrolled });
  }, 100));

  const handleExplorerScroll = React.useCallback((event: React.UIEvent<HTMLElement>) => {
    setTabScrolledThrottled.current('explorer', event.currentTarget.scrollTop > 0);
  }, []);

  const handleSearchScroll = React.useCallback((event: React.UIEvent<HTMLElement>) => {
    setTabScrolledThrottled.current('search', event.currentTarget.scrollTop > 0);
  }, []);

  const handleFileSelect = React.useCallback((index: number, lineNumber?: number) => {
    isDrawerOpen && setIsDrawerOpen(false);
    onFileSelect(index, lineNumber);
  }, [ isDrawerOpen, onFileSelect, setIsDrawerOpen ]);

  const handleSymbolSelect = React.useCallback(({ nameRange }: SoliditySymbol) => {
    isDrawerOpen && setIsDrawerOpen(false);

    if (editor) {
      editor.setPosition({ lineNumber: nameRange.startLineNumber, column: nameRange.startColumn });
      editor.revealRangeNearTopIfOutsideViewport(nameRange);
      editor.focus();
    }
  }, [ editor, isDrawerOpen ]);

  const handleSideBarButtonClick = React.useCallback(() => {
    setIsDrawerOpen((prev) => !prev);
  }, []);

  const handleTabChange = React.useCallback(({ value }: { value: string }) => {
    setActiveTab(value);
  }, []);

  React.useEffect(() => {
    if (editor && monaco) {
      editor.addAction({
        id: 'file-explorer',
        label: 'Show File Explorer',
        keybindings: [
          monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyE,
        ],
        contextMenuGroupId: 'navigation',
        contextMenuOrder: 1.5,
        run: function() {
          setActiveTab('explorer');
        },
      });

      editor.addAction({
        id: 'search-in-files',
        label: 'Show Search in Files',
        keybindings: [
          monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF,
        ],
        contextMenuGroupId: 'navigation',
        contextMenuOrder: 1.6,
        run: function(editor) {
          setActiveTab('search');
          const selection = editor.getSelection();
          const selectedValue = selection ? editor.getModel()?.getValueInRange(selection) : '';
          setSearchValue(selectedValue || '');
        },
      });
    }
  }, [ editor, monaco ]);

  return (
    <>
      <Box
        role="complementary"
        aria-label="Side bar"
        w={{ base: `${ DRAWER_WIDTH }px`, lg: '100%' }}
        bgColor={ themeColors['sideBar.background'] }
        fontSize="13px"
        position={{ base: 'absolute', lg: 'relative' }}
        right={{ base: isDrawerOpen ? '0' : `-${ DRAWER_WIDTH }px`, lg: '0' }}
        top={{ base: 0, lg: undefined }}
        h="100%"
        boxShadow={{ base: isDrawerOpen ? 'md' : 'none', lg: 'none' }}
        zIndex={{ base: '2', lg: 'base' }}
        transitionProperty="right"
        transitionDuration="normal"
        transitionTimingFunction="ease-in-out"
        borderRadius={{ lg: 'base' }}
        overflow="hidden"
      >
        <TabsRoot
          unmountOnExit={ false }
          variant="unstyled"
          size="free"
          value={ activeTab }
          onValueChange={ handleTabChange }
          display="flex"
          flexDirection="column"
          h="100%"
        >
          <TabsList
            columnGap={ 3 }
            flexShrink={ 0 }
            bgColor={ themeColors['sideBar.background'] }
            zIndex="1"
            px={ 2 }
            h="35px"
            alignItems="center"
            boxShadow={ isStuck ? 'md' : 'none' }
          >
            <TabsTrigger value="explorer" { ...tabProps } title={ `File explorer (${ shift + cmd }E)` }>
              Explorer
            </TabsTrigger>
            <TabsTrigger value="search" { ...tabProps } title={ `Search in files (${ shift + cmd }F)` }>
              Search
            </TabsTrigger>
            <Flex ml="auto" alignSelf="center" columnGap="2px">
              { actionBarRenderer?.() }
              { onFullPageToggle && <CodeEditorFullPageButton isFullPage={ isFullPage } onClick={ onFullPageToggle }/> }
            </Flex>
          </TabsList>
          <TabsContent value="explorer" p={ 0 } flexGrow={ 1 } minH={ 0 }>
            <CodeEditorFileExplorer
              data={ data }
              isTreePossible={ isTreePossible }
              hasOutline={ hasOutline }
              editor={ editor }
              onFileSelect={ handleFileSelect }
              onSymbolSelect={ handleSymbolSelect }
              onFilesScroll={ handleExplorerScroll }
              selectedFile={ selectedFile }
              mainFile={ mainFile }
              isActive={ activeTab === 'explorer' }
              setActionBarRenderer={ setActionBarRenderer }
            />
          </TabsContent>
          <TabsContent value="search" p={ 0 } pb="22px" flexGrow={ 1 } minH={ 0 } overflowY="scroll" onScroll={ handleSearchScroll }>
            <CodeEditorSearch
              data={ data }
              hasRawPaths={ !isTreePossible }
              onFileSelect={ handleFileSelect }
              monaco={ monaco }
              isInputStuck={ isStuck }
              isActive={ activeTab === 'search' }
              setActionBarRenderer={ setActionBarRenderer }
              defaultValue={ searchValue }
            />
          </TabsContent>
        </TabsRoot>
      </Box>
      <Box
        boxSize="24px"
        p="4px"
        position="absolute"
        display={{ base: 'block', lg: 'none' }}
        right={ isDrawerOpen ? `${ DRAWER_WIDTH - 1 }px` : '0' }
        top="calc(50% - 12px)"
        backgroundColor={ themeColors['sideBar.background'] }
        borderTopLeftRadius="4px"
        borderBottomLeftRadius="4px"
        boxShadow="md"
        onClick={ handleSideBarButtonClick }
        zIndex="docked"
        transitionProperty="right"
        transitionDuration="normal"
        transitionTimingFunction="ease-in-out"
        title={ isDrawerOpen ? 'Close sidebar' : 'Open sidebar' }
        aria-label={ isDrawerOpen ? 'Close sidebar' : 'Open sidebar' }
      >
        <Box
          className="codicon codicon-tree-item-expanded"
          transform={ isDrawerOpen ? 'rotate(-90deg)' : 'rotate(+90deg)' }
          boxSize="16px"
        />
      </Box>
    </>
  );
};

export default React.memo(CodeEditorSideBar);
