// SPDX-License-Identifier: LicenseRef-Blockscout

import app from 'src/config/app';
import { getEnvValue } from 'src/config/utils/envs';
import usercentrics from 'src/services/usercentrics/config';

const clientToken = getEnvValue('NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN');

const config = Object.freeze({
  clientToken: !app.isPrivateMode && !(usercentrics && !usercentrics.consent?.rollbar) ? clientToken : undefined,
});

export default config;
