// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';
import * as v from 'valibot';

import useApiQuery from 'src/api/hooks/useApiQuery';

import config from 'src/config';
import reportInvalidApiSchema from 'src/shared/monitoring/report-invalid-api-schema';

interface Params {
  hash: string;
}

const RESOURCE_NAME = 'core:address_xstar_score';
const ERROR_NAME = 'Invalid response schema';

export default function useFetchXStarScore({ hash }: Params) {
  const query = useApiQuery(RESOURCE_NAME, {
    pathParams: { hash },
    queryOptions: {
      select: (response) => {
        const parsedResponse = v.safeParse(v.object({ data: v.object({ level: v.nullable(v.string()) }) }), response);

        if (!parsedResponse.success) {
          throw Error(ERROR_NAME);
        }

        return parsedResponse.output;
      },
      enabled: Boolean(hash) && config.features.xStarScore.isEnabled,
      placeholderData: {
        data: { level: 'Base' },
      },
      retry: 0,
    },
  });

  const errorMessage = query.error && 'message' in query.error ? query.error.message : undefined;

  React.useEffect(() => {
    if (errorMessage === ERROR_NAME) {
      reportInvalidApiSchema(RESOURCE_NAME);
    }
  }, [ errorMessage, hash ]);

  return query;
}
