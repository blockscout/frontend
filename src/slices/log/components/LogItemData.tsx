// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection } from '@chakra-ui/react';
import React from 'react';

import ContractMethodResultItem from 'src/slices/contract/pages/details/methods/form/resultPublicClient/Item';

import RawDataSnippet from 'src/shared/data/RawDataSnippet';
import type { DataType } from 'src/shared/data/RawInputData';
import hexToUtf8 from 'src/shared/data/transformers/hex-to-utf8';

import type { OnValueChangeHandler, SelectOption } from 'src/toolkit/chakra/select';
import { Select } from 'src/toolkit/chakra/select';

import type { DecodedLogInput } from '../utils/resolve-log-event';

type DisplayType = 'ABI' | DataType;

interface Props {
  hex: string;
  abiInputs: ReadonlyArray<DecodedLogInput> | undefined;
  isLoading: boolean | undefined;
  defaultDataType: DataType | undefined;
}

const LogItemData = ({ hex, abiInputs, isLoading, defaultDataType }: Props) => {
  const [ pickedDisplayType, setPickedDisplayType ] = React.useState<DisplayType>();

  const hasAbiView = Boolean(abiInputs);
  const hasUtf8View = Boolean(defaultDataType);

  const displayTypes = React.useMemo(() => {
    const types: Array<DisplayType> = [ 'Hex' ];
    hasAbiView && types.unshift('ABI');
    hasUtf8View && types.push('UTF-8');
    return types;
  }, [ hasAbiView, hasUtf8View ]);

  const collection = React.useMemo(() => createListCollection<SelectOption>({
    items: displayTypes.map((type) => ({ label: type, value: type })),
  }), [ displayTypes ]);

  const handleValueChange: OnValueChangeHandler = React.useCallback(({ value }) => {
    setPickedDisplayType(displayTypes.find((type) => type === value[0]));
  }, [ displayTypes ]);

  const defaultDisplayType = hasAbiView ? 'ABI' : (defaultDataType ?? 'Hex');
  const displayType = pickedDisplayType && displayTypes.includes(pickedDisplayType) ? pickedDisplayType : defaultDisplayType;

  const content = React.useMemo(() => {
    if (displayType === 'ABI' && abiInputs) {
      return abiInputs.map(({ abiParameter, value }, index) => (
        <ContractMethodResultItem key={ index } abiParameter={ abiParameter } data={ value } mode="result"/>
      ));
    }

    return displayType === 'UTF-8' ? hexToUtf8(hex) : hex;
  }, [ displayType, abiInputs, hex ]);

  const displayTypeSelect = displayTypes.length > 1 ? (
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
