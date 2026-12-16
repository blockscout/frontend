// SPDX-License-Identifier: LicenseRef-Blockscout

import { getEnvValue, getRawEnvValue, parseEnvJson, replaceQuotes } from 'src/toolkit/utils/envs';
import * as regexp from 'src/toolkit/utils/regexp';

export { getEnvValue, getRawEnvValue, parseEnvJson, replaceQuotes };

// HTML is rendered as set: the quote rewrite of getEnvValue would turn an apostrophe or a single-quoted
// attribute value into a double quote.
export const getEnvHtmlValue = (envName: string): string | undefined => getRawEnvValue(envName);

// A JSON list of HTML items is parsed as set first, since the quote rewrite breaks an item with an apostrophe
// or a single-quoted attribute; the rewritten form keeps the `['a','b']` syntax working. Anything else is one item.
export const parseEnvHtmlList = (value: string | undefined): Array<string> => {
  if (!value) {
    return [];
  }

  const parsed = parseEnvJson<unknown>(value) ?? parseEnvJson<unknown>(replaceQuotes(value));

  return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [ value ];
};

export const getExternalAssetFilePath = (envName: string) => {
  const parsedValue = getEnvValue(envName);

  if (!parsedValue) {
    return;
  }

  return buildExternalAssetFilePath(envName, parsedValue);
};

export const buildExternalAssetFilePath = (name: string, value: string) => {
  const fileName = name.replace(/^NEXT_PUBLIC_/, '').replace(/_URL$/, '').toLowerCase();
  const url = parseUrl(value);

  if (!url) {
    return parseEnvJson(value) ? `/assets/configs/${ fileName }.json` : undefined;
  }

  // deploy/tools/assets-downloader saves the file under this same name; a URL whose path has no
  // file extension (e.g. Cloudflare Images "…/<id>/public") is saved under the bare file name.
  const fileExtension = url.pathname.match(regexp.FILE_EXTENSION)?.[1]?.toLowerCase();
  return fileExtension ? `/assets/configs/${ fileName }.${ fileExtension }` : `/assets/configs/${ fileName }`;
};

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch (error) {
    return;
  }
}
