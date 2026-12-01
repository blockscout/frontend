// SPDX-License-Identifier: LicenseRef-Blockscout

import type { FlexProps, SystemStyleObject } from '@chakra-ui/react';
import { Box, Flex, Center } from '@chakra-ui/react';
import type { EditorProps } from '@monaco-editor/react';
import MonacoEditor, { loader as monacoLoader } from '@monaco-editor/react';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import React from 'react';

import type { File, Monaco } from './types';
import type { SmartContractExternalLibrary } from 'src/slices/contract/types/api';

import { useRollbar } from 'src/services/rollbar';
import ErrorBoundary from 'src/shared/errors/ErrorBoundary';
import useIsMobile from 'src/shared/hooks/useIsMobile';
import isMetaKey from 'src/shared/utils/is-meta-key';

import { useColorMode } from 'src/toolkit/chakra/color-mode';

import CodeEditorBreadcrumbs from './CodeEditorBreadcrumbs';
import CodeEditorLoading from './CodeEditorLoading';
import CodeEditorSideBar from './CodeEditorSideBar';
import CodeEditorSplitLayout from './CodeEditorSplitLayout';
import CodeEditorTabs from './CodeEditorTabs';
import addExternalLibraryWarningDecoration from './utils/addExternalLibraryWarningDecoration';
import addFileImportDecorations from './utils/addFileImportDecorations';
import addMainContractCodeDecoration from './utils/addMainContractCodeDecoration';
import { defGeas, configGeas } from './utils/defGeas';
import { defScilla, configScilla } from './utils/defScilla';
import { findImportedFileIndex } from './utils/find-imported-file-index';
import { getImportLinkPath } from './utils/get-import-link-path';
import { registerSoliditySymbolProvider } from './utils/register-solidity-symbol-provider';
import { splitFilesByModelKey } from './utils/split-files-by-model-key';
import * as themes from './utils/themes';
import { useFullPageMode } from './utils/useFullPageMode';
import useThemeColors from './utils/useThemeColors';

// Loader defaults to a jsdelivr monaco-editor version bundled in @monaco-editor/loader, not the app dependency.
monacoLoader.config({
  paths: {
    vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs',
  },
});

const EDITOR_OPTIONS: EditorProps['options'] = {
  readOnly: true,
  minimap: { enabled: false },
  scrollbar: {
    alwaysConsumeMouseWheel: true,
  },
  dragAndDrop: false,
};

const TABS_HEIGHT = 35;
const BREADCRUMBS_HEIGHT = 22;
const FILE_NAVIGATION_HEIGHT = TABS_HEIGHT + BREADCRUMBS_HEIGHT;
export const EDITOR_HEIGHT = 500;
export const EDITOR_WITH_FILE_NAVIGATION_HEIGHT = EDITOR_HEIGHT + FILE_NAVIGATION_HEIGHT;

const EDITOR_RADIUS = { borderRadius: 'md' } as const;
const EDITOR_RADIUS_WITH_FILE_NAVIGATION = { borderBottomLeftRadius: 'md' } as const;

const FULL_PAGE_LAYOUT: FlexProps = {
  position: 'fixed',
  inset: 0,
  zIndex: 'modal',
  bgColor: 'global.body.bg',
  borderRadius: 'none',
};

const EMPTY_FILES: Array<File> = [];

interface Props {
  data: Array<File>;
  hasFileNavigation: boolean;
  isTreePossible: boolean;
  remappings?: Array<string>;
  libraries?: Array<SmartContractExternalLibrary>;
  language?: string;
  mainFile?: string;
  contractName?: string;
}

const CodeEditor = ({ data, hasFileNavigation, isTreePossible, remappings, libraries, language, mainFile, contractName }: Props) => {
  const [ instance, setInstance ] = React.useState<Monaco | undefined>();
  const [ editor, setEditor ] = React.useState<monaco.editor.IStandaloneCodeEditor | undefined>();
  const [ index, setIndex ] = React.useState(0);
  const [ tabs, setTabs ] = React.useState([ data[index].key ]);
  const [ isMetaPressed, setIsMetaPressed ] = React.useState(false);
  const handleTabCloseRef = React.useRef<(key: string, isActive?: boolean) => void>(() => {});

  const { colorMode } = useColorMode();
  const isMobile = useIsMobile();
  const themeColors = useThemeColors();
  const rollbar = useRollbar();
  const { isFullPage, toggleFullPage } = useFullPageMode(hasFileNavigation && !isMobile);

  const editorRadius = hasFileNavigation ? EDITOR_RADIUS_WITH_FILE_NAVIGATION : EDITOR_RADIUS;

  const editorLanguage = (() => {
    switch (language) {
      case 'vyper':
        return 'elixir';
      case 'json':
        return 'json';
      case 'solidity':
        return 'sol';
      case 'scilla':
        return 'scilla';
      case 'stylus_rust':
        return 'rust';
      case 'geas':
        return 'geas';
      default:
        return 'javascript';
    }
  })();

  React.useEffect(() => {
    instance?.editor.setTheme(colorMode === 'light' ? 'blockscout-light' : 'blockscout-dark');
  }, [ colorMode, instance?.editor ]);

  React.useEffect(() => {
    return () => {
      const loadedModels = instance?.editor.getModels() ?? [];
      loadedModels.forEach((model) => {
        model.dispose();
      });
    };
  }, [ instance?.editor ]);

  const handleEditorDidMount = React.useCallback((editor: monaco.editor.IStandaloneCodeEditor, monaco: Monaco) => {
    setInstance(monaco);
    setEditor(editor);

    monaco.editor.defineTheme('blockscout-light', themes.light);
    monaco.editor.defineTheme('blockscout-dark', themes.dark);
    monaco.editor.setTheme(colorMode === 'light' ? 'blockscout-light' : 'blockscout-dark');

    if (editorLanguage === 'scilla') {
      monaco.languages.register({ id: editorLanguage });
      monaco.languages.setMonarchTokensProvider(editorLanguage, defScilla);
      monaco.languages.setLanguageConfiguration(editorLanguage, configScilla);
    }

    if (editorLanguage === 'geas') {
      monaco.languages.register({ id: editorLanguage });
      monaco.languages.setMonarchTokensProvider(editorLanguage, defGeas);
      monaco.languages.setLanguageConfiguration(editorLanguage, configGeas);
    }

    const loadedModels = monaco.editor.getModels();
    const { filesToCreate, repeatedKeys } = splitFilesByModelKey(data, loadedModels.map((model) => model.uri.path));
    const newModels = filesToCreate.map((file) => monaco.editor.createModel(file.source_code, editorLanguage, monaco.Uri.parse(file.key)));

    repeatedKeys.forEach((key) => {
      rollbar?.warn('Code editor skipped a file with a repeated model key', { key });
    });

    if (language === 'solidity') {
      registerSoliditySymbolProvider(monaco);

      const displayPathByKey = new Map(data.map((file) => [ file.key, file.display_path ]));

      loadedModels.concat(newModels)
        .forEach((model) => {
          const key = model.uri.path;
          contractName && mainFile === key && addMainContractCodeDecoration(model, contractName, editor);
          addFileImportDecorations(model);
          libraries?.length && addExternalLibraryWarningDecoration(model, displayPathByKey.get(key) ?? key, libraries);
        });
    }

    editor.addAction({
      id: 'close-tab',
      label: 'Close current tab',
      keybindings: [
        monaco.KeyMod.Alt | monaco.KeyCode.KeyW,
      ],
      contextMenuGroupId: 'navigation',
      contextMenuOrder: 1.7,
      run: function(editor) {
        const model = editor.getModel();
        const key = model?.uri.path;
        if (key) {
          handleTabCloseRef.current(key, true);
        }
      },
    });
  // componentDidMount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ ]);

  const handleSelectFile = React.useCallback((index: number, lineNumber?: number) => {
    setIndex(index);
    setTabs((prev) => prev.some((item) => item === data[index].key) ? prev : ([ ...prev, data[index].key ]));
    if (lineNumber !== undefined && !Object.is(lineNumber, NaN)) {
      window.setTimeout(() => {
        editor?.revealLineInCenter(lineNumber);
      }, 0);
    }
    editor?.focus();
  }, [ data, editor ]);

  const handleTabSelect = React.useCallback((key: string) => {
    const index = data.findIndex((item) => item.key === key);
    if (index > -1) {
      setIndex(index);
    }
  }, [ data ]);

  const handleTabClose = React.useCallback((key: string, _isActive?: boolean) => {
    if (tabs.length <= 1) {
      return;
    }

    const tabIndex = tabs.findIndex((item) => item === key);
    const isActive = _isActive !== undefined ? _isActive : data[index].key === key;

    if (isActive) {
      const nextActiveIndex = data.findIndex((item) => item.key === tabs[(tabIndex === 0 ? 1 : tabIndex - 1)]);
      setIndex(nextActiveIndex);
    }

    setTabs(tabs.filter((item) => item !== key));
  }, [ data, index, tabs ]);

  const openFiles = React.useMemo(() => {
    return tabs.flatMap((key) => data.find((file) => file.key === key) ?? EMPTY_FILES);
  }, [ data, tabs ]);

  React.useEffect(() => {
    handleTabCloseRef.current = handleTabClose;
  }, [ handleTabClose ]);

  const handleClick = React.useCallback((event: React.MouseEvent) => {
    if (!isMetaPressed && !isMobile) {
      return;
    }

    // Not `event.target`: Monaco captures the pointer on mousedown, so a click is dispatched to the lines container,
    // and the text cursor covers the token it stands on.
    const importLinkToken = document.elementsFromPoint(event.clientX, event.clientY)
      .find((element) => element.classList.contains('import-link'));

    if (importLinkToken) {
      const path = getImportLinkPath(importLinkToken);
      const fileIndex = findImportedFileIndex(data, data[index], path, remappings);
      if (fileIndex > -1) {
        event.stopPropagation();
        handleSelectFile(fileIndex);
      }
    }
  }, [ data, handleSelectFile, index, isMetaPressed, isMobile, remappings ]);

  const handleKeyDown = React.useCallback((event: React.KeyboardEvent) => {
    isMetaKey(event) && setIsMetaPressed(true);
  }, []);

  const handleKeyUp = React.useCallback(() => {
    setIsMetaPressed(false);
  }, []);

  const containerCss: SystemStyleObject = React.useMemo(() => ({
    '& .editor-container': {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
    },
    '& .monaco-editor, & .monaco-editor .overflow-guard': editorRadius,
    '& .monaco-editor .core-guide': {
      zIndex: 1,
    },
    // '.monaco-editor .currentFindMatch': // TODO: find a better way to style this
    '& .monaco-editor .findMatch': {
      backgroundColor: themeColors['custom.findMatchHighlightBackground'],
    },
    '& .highlight': {
      backgroundColor: themeColors['custom.findMatchHighlightBackground'],
    },
    '&&.meta-pressed .import-link:hover, &&.meta-pressed .import-link:hover + .import-link': {
      color: themeColors['custom.fileLink.hoverForeground'],
      textDecoration: 'underline',
      cursor: 'pointer',
    },
    '& .risk-warning-primary': {
      backgroundColor: themeColors['custom.riskWarning.primaryBackground'],
    },
    '& .risk-warning': {
      backgroundColor: themeColors['custom.riskWarning.background'],
    },
    '& .main-contract-header': {
      backgroundColor: themeColors['custom.mainContract.header'],
    },
    '& .main-contract-body': {
      backgroundColor: themeColors['custom.mainContract.body'],
    },
    '& .main-contract-glyph': {
      zIndex: 1,
      background: 'url(/static/contract_star.png) no-repeat center center',
      backgroundSize: '12px',
      cursor: 'pointer',
    },
  }), [ themeColors, editorRadius ]);

  const renderErrorScreen = React.useCallback(() => {
    return <Center bgColor={ themeColors['editor.background'] } w="100%" h="100%" borderRadius="md">Oops! Something went wrong!</Center>;
  }, [ themeColors ]);

  // Reported with the error as plain data, not the Error instance: passing the instance makes Rollbar
  // build a stack trace, and an editor render crash's frames run through the Monaco CDN bundle, so
  // `isMonacoCdnError` would drop the very report we want to keep.
  const handleEditorError = React.useCallback((error: Error) => {
    rollbar?.error('Code editor failed to render', { cause: error.cause, stack: error.stack });
  }, [ rollbar ]);

  const codePane = (
    <Box flexGrow={ 1 } h="100%">
      { hasFileNavigation && (
        <>
          <CodeEditorTabs
            tabs={ openFiles }
            activeTab={ data[index].key }
            mainFile={ mainFile }
            hasRawPaths={ !isTreePossible }
            onTabSelect={ handleTabSelect }
            onTabClose={ handleTabClose }
          />
          <CodeEditorBreadcrumbs path={ data[index].display_path } hasRawPaths={ !isTreePossible }/>
        </>
      ) }
      <MonacoEditor
        className="editor-container"
        height={ hasFileNavigation ? `calc(100% - ${ FILE_NAVIGATION_HEIGHT }px)` : '100%' }
        language={ editorLanguage }
        path={ data[index].key }
        defaultValue={ data[index].source_code }
        options={ EDITOR_OPTIONS }
        onMount={ handleEditorDidMount }
        loading={ <CodeEditorLoading { ...editorRadius }/> }
      />
    </Box>
  );

  return (
    // Holds the editor's place in full-page mode: without it the page gets shorter and the browser clamps its scroll position
    <Box height={ `${ hasFileNavigation ? EDITOR_WITH_FILE_NAVIGATION_HEIGHT : EDITOR_HEIGHT }px` }>
      <Flex
        className={ isMetaPressed ? 'meta-pressed' : undefined }
        width="100%"
        height="100%"
        position="relative"
        css={ containerCss }
        overflow={{ base: 'hidden', lg: 'visible' }}
        borderRadius="md"
        { ...(isFullPage ? FULL_PAGE_LAYOUT : undefined) }
        onClick={ handleClick }
        onKeyDown={ handleKeyDown }
        onKeyUp={ handleKeyUp }
      >
        <ErrorBoundary renderErrorScreen={ renderErrorScreen } onError={ handleEditorError }>
          { hasFileNavigation ? (
            <CodeEditorSplitLayout
              codePane={ codePane }
              sideBar={ (
                <CodeEditorSideBar
                  data={ data }
                  isTreePossible={ isTreePossible }
                  hasOutline={ language === 'solidity' }
                  onFileSelect={ handleSelectFile }
                  monaco={ instance }
                  editor={ editor }
                  selectedFile={ data[index].key }
                  mainFile={ mainFile }
                  isFullPage={ isFullPage }
                  onFullPageToggle={ isMobile ? undefined : toggleFullPage }
                />
              ) }
            />
          ) : codePane }
        </ErrorBoundary>
      </Flex>
    </Box>
  );
};

export default React.memo(CodeEditor);
