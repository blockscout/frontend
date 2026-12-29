// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection } from '@chakra-ui/react';
import React from 'react';

import ContractMethodResultItem from 'src/slices/contract/pages/details/methods/form/resultPublicClient/Item';

import RawDataSnippet from 'src/shared/data/RawDataSnippet';

import type { OnValueChangeHandler, SelectOption } from 'src/toolkit/chakra/select';
import { Select } from 'src/toolkit/chakra/select';

import type { DecodedLogInput } from '../utils/resolve-log-event';

const collection = createListCollection<SelectOption>({
  items: [
    { label: 'ABI', value: 'ABI' },
    { label: 'Hex', value: 'Hex' },
  ],
});

interface Props {
  hex: string;
  abiInputs: ReadonlyArray<DecodedLogInput> | undefined;
  isLoading: boolean | undefined;
}

const LogItemData = ({ hex, abiInputs, isLoading }: Props) => {
  const [ displayType, setDisplayType ] = React.useState('ABI');

  const handleValueChange: OnValueChangeHandler = React.useCallback(({ value }) => {
    setDisplayType(value[0]);
  }, []);

  const content = React.useMemo(() => {
    if (displayType === 'ABI' && abiInputs) {
      return abiInputs.map(({ abiParameter, value }, index) => (
        <ContractMethodResultItem key={ index } abiParameter={ abiParameter } data={ value } mode="result"/>
      ));
    }

    return hex;
  }, [ displayType, abiInputs, hex ]);

  const displayTypeSelect = abiInputs ? (
    <Select
      collection={ collection }
      placeholder="Select type"
      value={ [ displayType ] }
      onValueChange={ handleValueChange }
      w="100px"
      mr="auto"
      loading={ isLoading }
    />
  ) : undefined;

  return (
    <RawDataSnippet
      data={ content }
      rightSlot={ displayTypeSelect }
      showCopy={ Boolean(displayTypeSelect) }
      isLoading={ isLoading }
      textareaMaxHeight="220px"
      textareaMinHeight="53px"
      w="100%"
    />
  );
};

export default React.memo(LogItemData);
