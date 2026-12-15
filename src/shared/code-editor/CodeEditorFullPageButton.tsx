// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import CodeEditorActionButton from './CodeEditorActionButton';

interface Props {
  readonly isFullPage: boolean;
  readonly onClick: () => void;
}

const CodeEditorFullPageButton = ({ isFullPage, onClick }: Props) => {
  return (
    <CodeEditorActionButton
      iconName={ isFullPage ? 'screen-normal' : 'screen-full' }
      iconContent={ isFullPage ? '\\eb4d' : '\\eb4c' }
      label={ isFullPage ? 'Exit full page (Esc)' : 'Full page' }
      onClick={ onClick }
      isDisabled={ false }
    />
  );
};

export default React.memo(CodeEditorFullPageButton);
