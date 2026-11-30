// SPDX-License-Identifier: LicenseRef-Blockscout

import { Flex } from '@chakra-ui/react';
import React from 'react';

import type { File } from './types';

import CodeEditorTab from './CodeEditorTab';
import { scrollIntoRowView } from './utils/scroll-into-row-view';
import useThemeColors from './utils/useThemeColors';

const HIDDEN_WEBKIT_SCROLLBAR = {
  '&::-webkit-scrollbar': {
    display: 'none',
  },
};

interface Props {
  tabs: Array<File>;
  activeTab: string;
  mainFile?: string;
  hasRawPaths: boolean;
  onTabSelect: (fileKey: string) => void;
  onTabClose: (fileKey: string) => void;
}

const CodeEditorTabs = ({ tabs, activeTab, mainFile, hasRawPaths, onTabSelect, onTabClose }: Props) => {
  const themeColors = useThemeColors();

  const rowRef = React.useRef<HTMLDivElement>(null);

  const tabsPathChunks = React.useMemo(() => {
    return tabs.map((tab) => tab.display_path.split('/'));
  }, [ tabs ]);

  React.useEffect(() => {
    const row = rowRef.current;
    const activeTabElement = Array.from(row?.querySelectorAll<HTMLElement>('[data-file-key]') ?? [])
      .find((element) => element.getAttribute('data-file-key') === activeTab);

    row && activeTabElement && scrollIntoRowView(activeTabElement, row);
  }, [ activeTab, tabs.length ]);

  return (
    <Flex
      ref={ rowRef }
      contain="inline-size"
      borderTopLeftRadius="md"
      overflowX="auto"
      overscrollBehaviorX="contain"
      scrollbarWidth="none"
      css={ HIDDEN_WEBKIT_SCROLLBAR }
      bgColor={ themeColors['sideBar.background'] }
    >
      { tabs.map((tab) => (
        <CodeEditorTab
          key={ tab.key }
          fileKey={ tab.key }
          path={ tab.display_path }
          hasRawPaths={ hasRawPaths }
          isActive={ activeTab === tab.key }
          isMainFile={ mainFile === tab.key }
          onClick={ onTabSelect }
          onClose={ onTabClose }
          isCloseDisabled={ tabs.length === 1 }
          tabsPathChunks={ tabsPathChunks }
        />
      )) }
    </Flex>
  );
};

export default React.memo(CodeEditorTabs);
