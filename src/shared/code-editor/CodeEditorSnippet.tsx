// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, chakra, Flex } from '@chakra-ui/react';
import React from 'react';

import CopyToClipboard from 'src/shared/texts/CopyToClipboard';

import { Skeleton } from 'src/toolkit/chakra/skeleton';

import CodeEditor, { EDITOR_HEIGHT } from './CodeEditor';

interface Props {
  data: string;
  copyData?: string;
  language: string;
  title?: string;
  className?: string;
  rightSlot?: React.ReactNode;
  isLoading?: boolean;
}

const CodeEditorSnippet = ({ data, copyData, language, title, className, rightSlot, isLoading }: Props) => {

  const editorData = React.useMemo(() => {
    return [ { key: 'index', display_path: 'index', source_code: data } ];
  }, [ data ]);

  return (
    <Box className={ className } as="section" title={ title }>
      { Boolean(title || rightSlot) && (
        <Flex justifyContent={ title ? 'space-between' : 'flex-end' } alignItems="center" mb={ 3 }>
          { title && <Skeleton loading={ isLoading } fontWeight={ 500 }>{ title }</Skeleton> }
          { rightSlot }
          <CopyToClipboard text={ copyData ?? data } isLoading={ isLoading }/>
        </Flex>
      ) }
      { isLoading ?
        <Skeleton loading height={ `${ EDITOR_HEIGHT }px` } w="100%"/> :
        <CodeEditor data={ editorData } hasFileNavigation={ false } isTreePossible language={ language }/> }
    </Box>
  );
};

export default React.memo(chakra(CodeEditorSnippet));
