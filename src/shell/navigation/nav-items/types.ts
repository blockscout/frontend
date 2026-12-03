// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Route } from 'src/shared/router/routes';

export interface NavLocation {
  readonly pathname: Route['pathname'];
}
