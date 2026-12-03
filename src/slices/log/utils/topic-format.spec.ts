// SPDX-License-Identifier: LicenseRef-Blockscout

import { describe, expect, it } from 'vitest';

import { formatTopicValue, getTopicFormats } from './topic-format';

const ADDRESS_TOPIC = '0x00000000000000000000000032ce26d377421954918d8e22389e313663017514';
const TOPIC_OF_ZERO = '0x0000000000000000000000000000000000000000000000000000000000000000';
const TOPIC_OF_ONE = '0x0000000000000000000000000000000000000000000000000000000000000001';
const TOPIC_OF_ALL_ONES = '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
const TEXT_TOPIC = '0x6475636b00000000000000000000000000000000000000000000000000000000';

describe('getTopicFormats', () => {
  it('offers the address reading first for an address', () => {
    expect(getTopicFormats('address')).toEqual([ 'address', 'hex' ]);
  });

  it.each([ 'uint256', 'uint8', 'uint', 'int256', 'int24', 'int' ])('offers the number reading first for %s', (type) => {
    expect(getTopicFormats(type)).toEqual([ 'number', 'hex' ]);
  });

  it('offers the bool reading first for a bool', () => {
    expect(getTopicFormats('bool')).toEqual([ 'bool', 'hex' ]);
  });

  it.each([
    [ 'bytes32', 'bytes32' ],
    [ 'an indexed string', 'string' ],
    [ 'indexed bytes', 'bytes' ],
    [ 'an indexed array', 'uint256[]' ],
    [ 'an indexed array of addresses', 'address[2]' ],
    [ 'an indexed tuple', 'tuple' ],
    [ 'a topic with no parameter', undefined ],
  ])('offers the generic readings with hex first for %s', (_, type) => {
    expect(getTopicFormats(type)).toEqual([ 'hex', 'address', 'text', 'number' ]);
  });
});

describe('formatTopicValue', () => {
  it('keeps the topic as it is in the hex reading', () => {
    expect(formatTopicValue(ADDRESS_TOPIC, 'hex', 'address')).toBe(ADDRESS_TOPIC);
  });

  it('reads the last 20 bytes as the address', () => {
    expect(formatTopicValue(ADDRESS_TOPIC, 'address', 'address')).toBe('0x32ce26d377421954918d8e22389e313663017514');
  });

  it('reads the bytes as UTF-8 text', () => {
    expect(formatTopicValue(TEXT_TOPIC, 'text', 'bytes32')).toContain('duck');
  });

  it.each([
    [ 'an unsigned integer', 'uint256', '115792089237316195423570985008687907853269984665640564039457584007913129639935' ],
    [ 'a signed integer', 'int256', '-1' ],
    [ 'a narrow signed integer', 'int24', '-1' ],
    [ 'a type with no reading of its own', 'bytes32', '115792089237316195423570985008687907853269984665640564039457584007913129639935' ],
    [ 'a topic with no parameter', undefined, '115792089237316195423570985008687907853269984665640564039457584007913129639935' ],
  ])('reads a topic of all ones as a number for %s', (_, type, expected) => {
    expect(formatTopicValue(TOPIC_OF_ALL_ONES, 'number', type)).toBe(expected);
  });

  it('reads a positive signed integer as it is', () => {
    expect(formatTopicValue(TOPIC_OF_ONE, 'number', 'int256')).toBe('1');
  });

  it.each([
    [ TOPIC_OF_ONE, 'true' ],
    [ TOPIC_OF_ZERO, 'false' ],
  ])('reads %s as the bool %s', (hex, expected) => {
    expect(formatTopicValue(hex, 'bool', 'bool')).toBe(expected);
  });
});
