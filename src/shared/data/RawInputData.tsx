// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection } from '@chakra-ui/react';
import React from 'react';

import RawDataSnippet from 'src/shared/data/RawDataSnippet';
import hexToUtf8 from 'src/shared/data/transformers/hex-to-utf8';

import type { SelectOption } from 'src/toolkit/chakra/select';
import { Select } from 'src/toolkit/chakra/select';

const OPTIONS = [
  { label: 'Hex', value: 'Hex' as const },
  { label: 'UTF-8', value: 'UTF-8' as const },
];

const collection = createListCollection<SelectOption>({
  items: OPTIONS,
});

type DataType = (typeof OPTIONS)[number]['value'];

const DEFAULT_DATA_TYPE: DataType = 'Hex';

interface Props {
  hex: string;
  rightSlot?: React.ReactNode;
  isLoading?: boolean;
  minHeight?: string;
}

const RawInputData = ({ hex, rightSlot: rightSlotProp, isLoading, minHeight }: Props) => {
  const [ selectedDataType, setSelectedDataType ] = React.useState<DataType>(DEFAULT_DATA_TYPE);

  const handleValueChange = React.useCallback(({ value }: { value: Array<string> }) => {
    setSelectedDataType(value[0] as DataType);
  }, []);

  const rightSlot = (
    <>
      <Select
        collection={ collection }
        placeholder="Select type"
        defaultValue={ [ DEFAULT_DATA_TYPE ] }
        onValueChange={ handleValueChange }
        w="100px"
        mr="auto"
        loading={ isLoading }
      />
      { rightSlotProp }
    </>
  );

  return (
    <RawDataSnippet
      data={ selectedDataType === 'Hex' ? hex : hexToUtf8(hex) }
      rightSlot={ rightSlot }
      isLoading={ isLoading }
      textareaMaxHeight="220px"
      textareaMinHeight={ minHeight || '160px' }
      w="100%"
    />
  );
};

export default React.memo(RawInputData);
