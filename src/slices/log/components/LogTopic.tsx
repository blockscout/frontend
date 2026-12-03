// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection, Flex } from '@chakra-ui/react';
import { capitalize } from 'es-toolkit';
import React from 'react';

import AddressEntity from 'src/slices/address/components/entity/AddressEntity';

import CopyToClipboard from 'src/shared/texts/CopyToClipboard';

import type { OnValueChangeHandler, SelectOption } from 'src/toolkit/chakra/select';
import { Select } from 'src/toolkit/chakra/select';
import { Skeleton } from 'src/toolkit/chakra/skeleton';
import { Truncate } from 'src/toolkit/components/truncation/Truncate';

import type { LogTopicItem } from '../utils/map-log-topics';
import type { TopicFormat } from '../utils/topic-format';
import { formatTopicValue, getTopicFormats } from '../utils/topic-format';
import LogIndex from './LogIndex';

interface Props extends Pick<LogTopicItem, 'hex' | 'index'> {
  parameter?: LogTopicItem['parameter'];
  isLoading?: boolean;
}

// The width a truncated address needs; with less room than this the value wraps to its own line on mobile.
const VALUE_MIN_WIDTH = '120px';

const LogTopic = ({ hex, index, parameter, isLoading }: Props) => {
  const [ pickedFormat, setPickedFormat ] = React.useState<TopicFormat>();

  const parameterType = parameter?.type;
  const formats = getTopicFormats(parameterType);
  const format = pickedFormat && formats.includes(pickedFormat) ? pickedFormat : formats[0];
  const hasFormatSelect = index !== 0 || Boolean(parameter);

  const collection = React.useMemo(() => createListCollection<SelectOption>({
    items: formats.map((item) => ({ label: capitalize(item), value: item })),
  }), [ formats ]);

  const handleValueChange: OnValueChangeHandler = React.useCallback(({ value }) => {
    setPickedFormat(formats.find((item) => item === value[0]));
  }, [ formats ]);

  const value = formatTopicValue(hex, format, parameterType);

  const content = format === 'address' ? (
    <AddressEntity
      address={{ hash: value, name: '' }}
      isLoading={ isLoading }
      minW={ 0 }
    />
  ) : (
    <>
      <Skeleton loading={ isLoading } overflow="hidden" whiteSpace="nowrap">
        <Truncate value={ value }/>
      </Skeleton>
      <CopyToClipboard text={ value } isLoading={ isLoading }/>
    </>
  );

  return (
    <Flex
      alignItems="center"
      flexWrap={{ base: 'wrap', lg: 'nowrap' }}
      columnGap={ 3 }
      rowGap={ 1 }
      minH={ 8 }
      overflow="hidden"
      maxW="100%"
    >
      <LogIndex
        isLoading={ isLoading }
        textStyle="sm"
        minW={ 8 }
        height={ 8 }
        flexShrink={ 0 }
        whiteSpace="nowrap"
        hint="Topic index"
      >
        { parameter?.name ? `${ index }: ${ parameter.name }` : index }
      </LogIndex>
      { hasFormatSelect && (
        <Select
          collection={ collection }
          placeholder="Data type"
          value={ [ format ] }
          onValueChange={ handleValueChange }
          loading={ isLoading }
          flexShrink={ 0 }
          width="fit-content"
        />
      ) }
      <Flex alignItems="center" minW={ 0 } minH={ 8 } flexGrow={ 1 } flexBasis={ VALUE_MIN_WIDTH }>
        { content }
      </Flex>
    </Flex>
  );
};

export default React.memo(LogTopic);
