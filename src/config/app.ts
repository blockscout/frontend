// SPDX-License-Identifier: LicenseRef-Blockscout

import { isPrivateMode } from 'src/shared/storage/cookies/read';

import { getEnvValue } from './utils/envs';

const appPort = getEnvValue('NEXT_PUBLIC_APP_PORT');
const appSchema = getEnvValue('NEXT_PUBLIC_APP_PROTOCOL');
const appHost = getEnvValue('NEXT_PUBLIC_APP_HOST');
const baseUrl = [
  appSchema || 'https',
  '://',
  appHost,
  appPort && ':' + appPort,
].filter(Boolean).join('');
const isDev = getEnvValue('NEXT_PUBLIC_APP_ENV') === 'development';
const isReview = getEnvValue('NEXT_PUBLIC_APP_ENV') === 'review';
const isPw = getEnvValue('NEXT_PUBLIC_APP_INSTANCE') === 'pw';
const spriteHash = getEnvValue('NEXT_PUBLIC_ICON_SPRITE_HASH');
const environment = getEnvValue('NEXT_PUBLIC_APP_ENV') || 'production';
const instance = getEnvValue('NEXT_PUBLIC_APP_INSTANCE') ||
  appHost?.replace('.blockscout.com', '').replace('.k8s-dev', '').replaceAll('-', '_');
const codeVersion = getEnvValue('NEXT_PUBLIC_GIT_TAG') || getEnvValue('NEXT_PUBLIC_GIT_COMMIT_SHA');

const app = Object.freeze({
  isDev,
  isReview,
  isPw,
  environment,
  instance,
  codeVersion,
  protocol: appSchema || 'https',
  host: appHost,
  port: appPort,
  baseUrl,
  useProxy: getEnvValue('NEXT_PUBLIC_USE_NEXT_JS_PROXY') === 'true',
  spriteHash,
  isPrivateMode: isPrivateMode(),
});

export default app;
