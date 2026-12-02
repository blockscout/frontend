// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import CodeEditorResizableSplit from './CodeEditorResizableSplit';
import { useResizableOutline } from './utils/useResizableOutline';

interface Props {
  readonly files: React.ReactNode;
  readonly outline: React.ReactNode;
  readonly isOutlineExpanded: boolean;
}

const CodeEditorExplorerSplitLayout = ({ files, outline, isOutlineExpanded }: Props) => {
  const split = useResizableOutline(isOutlineExpanded);

  return (
    <CodeEditorResizableSplit
      split={ split }
      start={ files }
      end={ outline }
      resizeTriggerProps={{ 'aria-label': 'Resize outline', disabled: !isOutlineExpanded, zIndex: 'docked' }}
    />
  );
};

export default CodeEditorExplorerSplitLayout;
