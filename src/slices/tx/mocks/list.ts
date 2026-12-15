import type { schemas } from '@blockscout/api-types';

import * as detailsMock from './details';

export const base: schemas['Transaction'] = {
  ...detailsMock.base,
};

export const pending: schemas['Transaction'] = {
  ...detailsMock.pending,
};

export const base2: schemas['Transaction'] = {
  ...detailsMock.base2,
};

export const base3: schemas['Transaction'] = {
  ...detailsMock.base3,
};

export const base4: schemas['Transaction'] = {
  ...detailsMock.base4,
};

export const withProtocolTag: schemas['Transaction'] = {
  ...detailsMock.withProtocolTag,
};

export const withContractCreation: schemas['Transaction'] = {
  ...detailsMock.withContractCreation,
};

export const withTokenTransfer: schemas['Transaction'] = {
  ...detailsMock.withTokenTransfer,
};

export const withWatchListNames: schemas['Transaction'] = {
  ...detailsMock.withWatchListNames,
};

export const withPendingUpdate: schemas['Transaction'] = {
  ...detailsMock.withPendingUpdate,
};
