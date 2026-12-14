// SPDX-License-Identifier: LicenseRef-Blockscout

import type { GridItemProps } from '@chakra-ui/react';
import { Grid, GridItem } from '@chakra-ui/react';
import React from 'react';

import type { schemas } from '@blockscout/api-types';
import type { ClusterChainConfig } from 'src/shared/external-chains/types';

import AddressEntity from 'src/slices/address/components/entity/AddressEntity';
import TxEntity from 'src/slices/tx/components/entity/TxEntity';

import type { DataType } from 'src/shared/data/RawInputData';
import DetailedInfoTimestamp from 'src/shared/detailed-info/DetailedInfoTimestamp';
import { route } from 'src/shared/router/routes';

import { Alert } from 'src/toolkit/chakra/alert';
import { Link } from 'src/toolkit/chakra/link';
import { Skeleton } from 'src/toolkit/chakra/skeleton';
import { space } from 'src/toolkit/utils/htmlEntities';

import { mapLogTopics } from '../utils/map-log-topics';
import { resolveLogEvent } from '../utils/resolve-log-event';
import LogEventSignature from './LogEventSignature';
import LogIndex from './LogIndex';
import LogItemData from './LogItemData';
import LogTopic from './LogTopic';

const EMPTY_HEX = '0x';

interface Props {
  data: schemas['Log'];
  isLoading?: boolean;
  defaultDataType?: DataType;
  chainData?: ClusterChainConfig;
  type: 'address' | 'transaction';
}

interface RowHeaderProps extends GridItemProps {
  isLoading: boolean | undefined;
}

const RowHeader = ({ children, isLoading, ...rest }: RowHeaderProps) => (
  <GridItem pt={{ base: 0, lg: 1 }} { ...rest }>
    <Skeleton fontWeight={ 500 } loading={ isLoading } display="inline-block">{ children }</Skeleton>
  </GridItem>
);

const LogItem = ({
  data,
  type,
  isLoading,
  defaultDataType,
  chainData,
}: Props) => {

  const hasTxInfo = type === 'address' && data.transaction_hash;
  const hasData = data.data !== EMPTY_HEX && data.data !== '';

  const logEvent = React.useMemo(
    () => resolveLogEvent({ decoded: data.decoded, topics: data.topics, data: data.data }),
    [ data.decoded, data.topics, data.data ],
  );
  const abiInputs = logEvent.ok && logEvent.nonIndexedInputs.length > 0 ? logEvent.nonIndexedInputs : undefined;
  const callSignature = data.decoded?.method_call;
  const topics = React.useMemo(() => mapLogTopics(data.topics, logEvent), [ data.topics, logEvent ]);

  return (
    <Grid
      gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: '150px minmax(0, 1fr)' }}
      gap={{ base: 2, lg: 6 }}
      py={ 8 }
      _notFirst={{
        borderTopWidth: '1px',
        borderTopColor: { _light: 'blackAlpha.200', _dark: 'whiteAlpha.200' },
      }}
      _first={{
        pt: 0,
      }}
    >
      { !data.decoded && !data.address.is_verified && type === 'transaction' && (
        <GridItem colSpan={{ base: 1, lg: 2 }}>
          <Alert status="warning" display="inline-table" whiteSpace="normal">
            To see accurate decoded input data, the contract must be verified.{ space }
            <Link href={ route({ pathname: '/address/[hash]/contract-verification', query: { hash: data.address.hash } }) }>Verify the contract here</Link>
          </Alert>
        </GridItem>
      ) }
      { hasTxInfo ? <RowHeader isLoading={ isLoading }>Transaction</RowHeader> : <RowHeader isLoading={ isLoading }>Address</RowHeader> }
      <GridItem display="flex" alignItems="center">
        { type === 'address' && data.transaction_hash ? (
          <TxEntity
            hash={ data.transaction_hash }
            isLoading={ isLoading }
            mr={{ base: 9, lg: 4 }}
            w="100%"
            chain={ chainData }
            noCopy
          />
        ) : (
          <AddressEntity
            address={ data.address }
            isLoading={ isLoading }
            mr={{ base: 9, lg: 4 }}
          />
        ) }
        <LogIndex
          isLoading={ isLoading }
          textStyle="sm"
          ml="auto"
          minW={ 8 }
          height={ 8 }
          flexShrink={ 0 }
        >
          { data.index }
        </LogIndex>
      </GridItem>
      { hasTxInfo && data.block_timestamp ? (
        <>
          <RowHeader isLoading={ isLoading }>Timestamp</RowHeader>
          <GridItem>
            <DetailedInfoTimestamp timestamp={ data.block_timestamp } isLoading={ isLoading }/>
          </GridItem>
        </>
      ) : null }
      { (logEvent.ok || callSignature) && (
        <>
          <RowHeader isLoading={ isLoading } pt={ 0 }>Name</RowHeader>
          <GridItem>
            { logEvent.ok ?
              <LogEventSignature event={ logEvent.event } isLoading={ isLoading }/> :
              <Skeleton loading={ isLoading } overflowWrap="anywhere">{ callSignature }</Skeleton> }
          </GridItem>
        </>
      ) }
      <RowHeader isLoading={ isLoading }>Topics</RowHeader>
      <GridItem display="flex" flexDir="column" gap={ 2 }>
        { topics.map((topic) => (
          <LogTopic
            key={ topic.index }
            hex={ topic.hex }
            index={ topic.index }
            parameter={ topic.parameter }
            isLoading={ isLoading }
          />
        )) }
      </GridItem>
      { hasData && (
        <>
          <RowHeader isLoading={ isLoading }>Data</RowHeader>
          <LogItemData hex={ data.data } abiInputs={ abiInputs } isLoading={ isLoading } defaultDataType={ defaultDataType }/>
        </>
      ) }
    </Grid>
  );
};

export default React.memo(LogItem);
