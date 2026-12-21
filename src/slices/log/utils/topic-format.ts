// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NonEmptyTuple } from 'type-fest';
import { hexToBigInt, isHex } from 'viem';

import hexToAddress from 'src/shared/data/transformers/hex-to-address';
import hexToUtf8 from 'src/shared/data/transformers/hex-to-utf8';

export type TopicFormat = 'hex' | 'address' | 'text' | 'number' | 'bool';

const INTEGER_TYPE_REGEXP = /^u?int\d*$/;
const SIGNED_INTEGER_TYPE_REGEXP = /^int\d*$/;

const ADDRESS_FORMATS = [ 'address', 'hex' ] as const satisfies NonEmptyTuple<TopicFormat>;
const NUMBER_FORMATS = [ 'number', 'hex' ] as const satisfies NonEmptyTuple<TopicFormat>;
const BOOL_FORMATS = [ 'bool', 'hex' ] as const satisfies NonEmptyTuple<TopicFormat>;
const GENERIC_FORMATS = [ 'hex', 'address', 'text', 'number' ] as const satisfies NonEmptyTuple<TopicFormat>;

export const getTopicFormats = (parameterType: string | undefined): Readonly<NonEmptyTuple<TopicFormat>> => {
  if (parameterType === 'address') {
    return ADDRESS_FORMATS;
  }

  if (parameterType === 'bool') {
    return BOOL_FORMATS;
  }

  if (parameterType && INTEGER_TYPE_REGEXP.test(parameterType)) {
    return NUMBER_FORMATS;
  }

  return GENERIC_FORMATS;
};

const toBigInt = (hex: string, isSigned: boolean): bigint => isHex(hex) ? hexToBigInt(hex, { signed: isSigned }) : BigInt(hex);

export const formatTopicValue = (hex: string, format: TopicFormat, parameterType: string | undefined): string => {
  switch (format) {
    case 'hex':
      return hex;
    case 'address':
      return hexToAddress(hex);
    case 'text':
      return hexToUtf8(hex);
    case 'number':
      // Stryker disable next-line ConditionalExpression: the regexp rejects the string "undefined" anyway; the check narrows the type for test()
      return toBigInt(hex, parameterType !== undefined && SIGNED_INTEGER_TYPE_REGEXP.test(parameterType)).toString();
    case 'bool':
      // Stryker disable next-line BooleanLiteral: a value is zero whether it is read as signed or unsigned
      return String(toBigInt(hex, false) !== BigInt(0));
  }
};
