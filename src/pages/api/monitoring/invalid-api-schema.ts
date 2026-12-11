// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextApiRequest, NextApiResponse } from 'next';

import { parseReport } from 'src/server/monitoring/invalidApiSchema';
import metrics from 'src/server/monitoring/metrics';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const resource = parseReport(req.body);

  if (!resource) {
    res.status(400).json({ error: 'Unsupported resource' });
    return;
  }

  metrics?.invalidApiSchema.inc({ resource });
  res.status(200).json({ status: 'ok' });
}
