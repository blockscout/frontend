import fs from 'fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Leaf, RoleColor } from '../extract/values';
import { buildThemeColorMap } from './colormap';
import type { Recognition } from './signals';
import {
  applyComposites, COMPOSITE_RULES, loadSpriteNames, matchIconName, matchTextShape, normalizeIconName, normalizeLookalikes, orderByBox,
  parseSpriteNames, recognize, renderRecognition, TEXT_SHAPE_RULES,
} from './signals';

const SPRITES: ReadonlyArray<string> = [ 'arrows/east', 'apps_list', 'clock-light', 'gas_xl', 'gas', 'status/success', 'contracts/verified' ];
const MAP = buildThemeColorMap();
const NO_COLORS: ReadonlyArray<RoleColor> = [];

function text(id: string, characters: string, x = 0, y = 0, colors = NO_COLORS): Leaf {
  return {
    id,
    bbox: { x, y, width: 60, height: 20 },
    values: { kind: 'text', text: characters, trailingGlyphs: undefined, font: undefined, colors },
  };
}

function icon(id: string, name: string, x = 0, y = 0): Leaf {
  return { id, bbox: { x, y, width: 20, height: 20 }, values: { kind: 'icon', icon: name, colors: [] } };
}

function box(id: string, colors: ReadonlyArray<RoleColor>, x = 0, y = 0): Leaf {
  return { id, bbox: { x, y, width: 40, height: 20 }, values: { kind: 'box', colors } };
}

function recognizeDark(leaves: ReadonlyArray<Leaf>): ReadonlyArray<Recognition> {
  return recognize(leaves, SPRITES, MAP, 'dark');
}

describe('normalizeLookalikes', () => {
  it('maps Cyrillic and Greek homoglyphs to ASCII and leaves ASCII alone', () => {
    expect(normalizeLookalikes('0х05а3…')).toBe('0x05a3…');
    expect(normalizeLookalikes('ЕТН')).toBe('ETH');
    expect(normalizeLookalikes('0x05a3')).toBe('0x05a3');
  });

  it('folds three dots into an ellipsis and drops zero-width and non-breaking spacing', () => {
    expect(normalizeLookalikes('0x05a3...f2d1')).toBe('0x05a3…f2d1');
    expect(normalizeLookalikes('10s ago​')).toBe('10s ago');
  });
});

describe('TEXT_SHAPE_RULES', () => {
  it('documents each rule with an example its own pattern matches and no earlier rule claims', () => {
    const claimed = TEXT_SHAPE_RULES.map((rule) => [ rule.signal, rule.pattern.test(rule.example), matchTextShape(rule.example)?.signal ]);
    expect(claimed).toEqual(TEXT_SHAPE_RULES.map((rule) => [ rule.signal, true, rule.signal ]));
  });
});

describe('matchTextShape', () => {
  it('tells an address, a transaction hash and a method id apart by length', () => {
    expect(matchTextShape('0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D')).toMatchObject({ signal: 'address', entities: [ 'address' ] });
    expect(matchTextShape(`0x${ 'ab'.repeat(32) }`)).toMatchObject({ signal: 'transaction-hash', entities: [ 'transaction' ] });
    expect(matchTextShape('0xa9059cbb')).toMatchObject({ signal: 'method-id', entities: [ 'method' ] });
  });

  it('reads a truncated hash as an address or a transaction, in either ellipsis form', () => {
    expect(matchTextShape('0x05a3…f2d1')).toMatchObject({ signal: 'truncated-hash', entities: [ 'address', 'transaction' ] });
    expect(matchTextShape('0x05a3f2d1…')?.signal).toBe('truncated-hash');
    expect(matchTextShape('0x05a3...f2d1')?.signal).toBe('truncated-hash');
  });

  it('matches through a lookalike character and records the normalized value', () => {
    expect(matchTextShape('0х05а3…f2d1')).toEqual({ signal: 'truncated-hash', entities: [ 'address', 'transaction' ], value: '0x05a3…f2d1' });
  });

  it('reads a bare or grouped integer as a block, batch or epoch number or a count, and a # id as an NFT id', () => {
    expect(matchTextShape('1248139')).toMatchObject({ signal: 'number', entities: [ 'block', 'batch', 'epoch', 'count' ] });
    expect(matchTextShape('1,248,139')?.signal).toBe('number');
    expect(matchTextShape('0.5612')).toMatchObject({ signal: 'amount', entities: [ 'amount' ] });
    expect(matchTextShape('1,234.56')?.signal).toBe('amount');
    expect(matchTextShape('#1234')).toMatchObject({ signal: 'nft-id', entities: [ 'nft' ] });
    expect(matchTextShape('#1234…890')?.signal).toBe('nft-id');
  });

  it('reads relative and absolute timestamps', () => {
    expect(matchTextShape('10s ago')).toMatchObject({ signal: 'relative-timestamp', entities: [ 'timestamp' ] });
    expect(matchTextShape('1d 4h ago')?.signal).toBe('relative-timestamp');
    expect(matchTextShape('2 hours ago')?.signal).toBe('relative-timestamp');
    expect(matchTextShape('Oct 6, 2026 12:34:56')).toMatchObject({ signal: 'absolute-timestamp' });
    expect(matchTextShape('2026-10-06 12:34')?.signal).toBe('absolute-timestamp');
    expect(matchTextShape('Jul 17 2023 16:50:24 PM')?.signal).toBe('absolute-timestamp');
  });

  it('reads a short upper-case word as a ticker', () => {
    expect(matchTextShape('USDT')).toMatchObject({ signal: 'ticker', entities: [ 'ticker' ] });
    expect(matchTextShape('Eth')).toBeUndefined();
  });

  it('reads a dollar amount as fiat, whole, grouped or with decimals, and nothing else with a dollar sign', () => {
    expect(matchTextShape('$0.56')).toMatchObject({ signal: 'fiat', entities: [ 'fiat' ] });
    expect(matchTextShape('$2')?.signal).toBe('fiat');
    expect(matchTextShape('$1,234.56')?.signal).toBe('fiat');
    expect(matchTextShape('$')).toBeUndefined();
    expect(matchTextShape('$0.56 USD')).toBeUndefined();
    expect(matchTextShape('0.01 ETH  $0.01')).toBeUndefined();
  });

  it('ignores the trailing glyphs and matches nothing for prose', () => {
    expect(matchTextShape('0xa9059cbb ↗')?.signal).toBe('method-id');
    expect(matchTextShape('Contract')).toBeUndefined();
    expect(matchTextShape('0x05a3')).toBeUndefined();
  });
});

describe('parseSpriteNames / loadSpriteNames', () => {
  it('reads the quoted members of the generated union', () => {
    expect(parseSpriteNames('export type IconName =\n\t| "ABI"\n\t| "arrows/east";\n')).toEqual([ 'ABI', 'arrows/east' ]);
  });

  it('loads the tracked sprite list of this repo, and no two of its names normalize alike', () => {
    const names = loadSpriteNames();
    expect(names).toContain('arrows/east');
    expect(names.length).toBeGreaterThan(100);
    expect(new Set(names.map(normalizeIconName)).size).toBe(names.length);
  });

  describe('without a sprite list above this module', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('fails naming the file it looked for instead of walking past the file system root', () => {
      vi.spyOn(fs, 'existsSync').mockReturnValue(false);
      expect(() => loadSpriteNames()).toThrow(/^Cannot find public\/icons\/name\.d\.ts above /);
    });
  });
});

describe('matchIconName', () => {
  it('hits an instance named exactly like a sprite', () => {
    expect(matchIconName('arrows/east', SPRITES)).toBe('arrows/east');
    expect(matchIconName('gas_xl', SPRITES)).toBe('gas_xl');
  });

  it('hits through case, separators, the Icons/ group and a trailing size or variant', () => {
    expect(matchIconName('Icons/Arrows East', SPRITES)).toBe('arrows/east');
    expect(matchIconName('Apps list', SPRITES)).toBe('apps_list');
    expect(matchIconName('clock_light', SPRITES)).toBe('clock-light');
    expect(matchIconName('arrows/east-20', SPRITES)).toBe('arrows/east');
    expect(matchIconName('status/success, Size=sm', SPRITES)).toBe('status/success');
    expect(matchIconName('gas xl', SPRITES)).toBe('gas_xl');
    expect(matchIconName('gas/xl', SPRITES)).toBe('gas_xl');
  });

  it('misses a name no sprite carries', () => {
    expect(matchIconName('Icons/Sparkle', SPRITES)).toBeUndefined();
    expect(matchIconName('arrows', SPRITES)).toBeUndefined();
  });
});

describe('recognize', () => {
  it('runs text shapes first and icon names second, recording the signal on each decision', () => {
    const leaves = [ text('t', '0xa9059cbb'), icon('i', 'Icons/contracts/verified', 100, 100), text('p', 'Protocol') ];
    expect(recognizeDark(leaves)).toEqual<Array<Recognition>>([
      { id: 't', status: 'recognized', decision: { signal: 'method-id', value: '0xa9059cbb', entities: [ 'method' ] }, tokens: [], composite: null },
      { id: 'i', status: 'recognized', decision: { signal: 'icon', icon: 'contracts/verified' }, tokens: [], composite: null },
      { id: 'p', status: 'unrecognized', decision: null, tokens: [], composite: null },
    ]);
  });

  it('leaves a bare number ambiguous unless a ticker beside it makes it an amount', () => {
    const alone = recognizeDark([ text('n', '1248139') ]);
    expect(alone[0]).toMatchObject({ status: 'ambiguous', decision: { signal: 'number', entities: [ 'block', 'batch', 'epoch', 'count' ] } });
    const withTicker = recognizeDark([ text('n', '1248139', 0, 0), text('c', 'USDT', 64, 0) ]);
    expect(withTicker.map((recognition) => recognition.status)).toEqual([ 'recognized', 'recognized' ]);
    const decimal = recognizeDark([ text('v', '0.5612') ]);
    expect(decimal[0].status).toBe('recognized');
  });

  it('marks a truncated hash ambiguous when no icon sits beside it, recognized when one does', () => {
    const alone = recognizeDark([ text('h', '0x05a3…f2d1') ]);
    expect(alone[0]).toMatchObject({ status: 'ambiguous', decision: { signal: 'truncated-hash' } });
    const beside = recognizeDark([ icon('i', 'contracts/verified', 0, 0), text('h', '0x05a3…f2d1', 28, 0) ]);
    expect(beside.map((recognition) => recognition.status)).toEqual([ 'recognized', 'recognized' ]);
    const farAway = recognizeDark([ icon('i', 'contracts/verified', 0, 0), text('h', '0x05a3…f2d1', 60, 0) ]);
    expect(farAway[1].status).toBe('ambiguous');
    const otherRow = recognizeDark([ icon('i', 'contracts/verified', 0, 0), text('h', '0x05a3…f2d1', 28, 40) ]);
    expect(otherRow[1].status).toBe('ambiguous');
  });

  it('counts an icon beside a hash up to the adjacency gap, overlapping it vertically by more than a shared edge', () => {
    const statusAt = (iconX: number, iconY: number, hashX: number, hashY: number): string =>
      recognizeDark([ icon('i', 'contracts/verified', iconX, iconY), text('h', '0x05a3…f2d1', hashX, hashY) ])[1].status;
    expect(statusAt(0, 0, 36, 0)).toBe('recognized');
    expect(statusAt(0, 0, 37, 0)).toBe('ambiguous');
    expect(statusAt(0, 0, 28, 19)).toBe('recognized');
    expect(statusAt(0, 0, 28, 20)).toBe('ambiguous');
    expect(statusAt(0, 19, 28, 0)).toBe('recognized');
    expect(statusAt(0, 20, 28, 0)).toBe('ambiguous');
  });

  it('counts an icon the sprite list does not know as an entity icon, and no box at all as not beside', () => {
    expect(recognizeDark([ icon('i', 'Icons/Sparkle', 0, 0), text('h', '0x05a3…f2d1', 28, 0) ])[1].status).toBe('recognized');
    const hashWithoutBox = { ...text('h', '0x05a3…f2d1', 28, 0), bbox: null };
    expect(recognizeDark([ icon('i', 'contracts/verified', 0, 0), hashWithoutBox ])[1].status).toBe('ambiguous');
    const iconWithoutBox = { ...icon('i', 'contracts/verified', 0, 0), bbox: null };
    expect(recognizeDark([ iconWithoutBox, text('h', '0x05a3…f2d1', 28, 0) ])[1].status).toBe('ambiguous');
  });

  it('leaves an icon no sprite matches unrecognized', () => {
    expect(recognizeDark([ icon('i', 'Icons/Sparkle') ])).toEqual([ { id: 'i', status: 'unrecognized', decision: null, tokens: [], composite: null } ]);
  });

  it('resolves every fill to the tokens of its role in the run mode, several when the hex serves several', () => {
    const primary = text('t', 'Hi', 0, 0, [ { role: 'text', hex: '#FFFFFF', alpha: 0.8 } ]);
    expect(recognize([ primary ], SPRITES, MAP, 'dark')[0].tokens).toEqual([
      {
        role: 'text',
        color: '#FFFFFF/80',
        tokens: [
          'badge.blue_alt.fg', 'badge.gray.fg', 'badge.purple_alt.fg', 'link.menu', 'link.navigation.fg',
          'tag.root.clickable.fg', 'tag.root.subtle.fg', 'text.primary',
        ],
      },
    ]);
    expect(recognize([ primary ], SPRITES, MAP, 'light')[0].tokens).toEqual([ { role: 'text', color: '#FFFFFF/80', tokens: [] } ]);
  });

  it('recognizes a painted box when every fill is a token and leaves it unrecognized with the unmapped hex otherwise', () => {
    const card = box('c', [ { role: 'background', hex: '#101112', alpha: 1 }, { role: 'border', hex: '#FFFFFF', alpha: 0.06 } ]);
    const [ recognized ] = recognizeDark([ card ]);
    expect(recognized).toMatchObject({ status: 'recognized', decision: { signal: 'color' } });
    expect(recognized.tokens[0]).toEqual({ role: 'background', color: '#101112', tokens: [ 'bg.primary' ] });
    expect(recognized.tokens[1]).toMatchObject({ role: 'border', color: '#FFFFFF/6', tokens: expect.arrayContaining([ 'border.divider' ]) });
    const stray = box('s', [ { role: 'background', hex: '#123456', alpha: 1 }, { role: 'border', hex: '#FFFFFF', alpha: 0.06 } ]);
    expect(recognizeDark([ stray ])[0]).toMatchObject({
      status: 'unrecognized',
      decision: null,
      tokens: [ { color: '#123456', tokens: [] }, { color: '#FFFFFF/6' } ],
    });
    expect(recognizeDark([ box('e', []) ])[0]).toEqual({ id: 'e', status: 'unrecognized', decision: null, tokens: [], composite: null });
  });
});

describe('COMPOSITE_RULES', () => {
  it('is a table of two rules in reading order: hash, arrow, hash and amount, ticker', () => {
    expect(COMPOSITE_RULES.map((rule) => [ rule.signal, rule.parts.map((part) => part.part) ])).toEqual([
      [ 'from-to', [ 'from', 'arrow', 'to' ] ],
      [ 'amount-ticker', [ 'amount', 'ticker' ] ],
    ]);
  });
});

describe('orderByBox', () => {
  it('orders rows of overlapping boxes top to bottom and each row left to right, dropping unboxed items', () => {
    const items = [ text('c', '', 100, 2), text('d', '', 0, 40), text('a', '', 0, 0), { id: 'n', bbox: null }, text('b', '', 50, 10) ];
    expect(orderByBox(items).map((item) => item.id)).toEqual([ 'a', 'b', 'c', 'd' ]);
  });

  it('grows a row to the lowest box in it, and starts a new row at a box that only touches the row\'s bottom edge', () => {
    const grown = [ text('a', '', 0, 0), text('b', '', 50, 10), text('e', '', 10, 25), text('d', '', 0, 50) ];
    expect(orderByBox(grown).map((item) => item.id)).toEqual([ 'a', 'e', 'b', 'd' ]);
    const touching = [ text('a', '', 100, 0), text('b', '', 0, 20) ];
    expect(orderByBox(touching).map((item) => item.id)).toEqual([ 'a', 'b' ]);
  });
});

describe('composites', () => {
  const fromTo = [
    icon('fi', 'contracts/verified', 0, 0), text('from', '0x05a3…f2d1', 28, 0), icon('arrow', 'arrows/east', 96, 0),
    icon('ti', 'contracts/verified', 124, 0), text('to', '0x9b1c…0a77', 152, 0),
  ];

  it('joins hash, arrow, hash into a from/to pair over the entity icons between them, in box order not layer order', () => {
    const recognitions = recognizeDark([ ...fromTo ].reverse());
    const members = { from: 'from', arrow: 'arrow', to: 'to' };
    expect(recognitions.find((entry) => entry.id === 'from')?.composite).toEqual({ signal: 'from-to', part: 'from', members });
    expect(recognitions.find((entry) => entry.id === 'arrow')?.composite).toEqual({ signal: 'from-to', part: 'arrow', members });
    expect(recognitions.find((entry) => entry.id === 'to')?.composite).toEqual({ signal: 'from-to', part: 'to', members });
    expect(recognitions.find((entry) => entry.id === 'fi')?.composite).toBeNull();
  });

  it('does not fire when a member is only ambiguous, missing, out of order or too far away', () => {
    const head = fromTo.slice(0, 3);
    const noIcon = recognizeDark([ ...head, text('to', '0x9b1c…0a77', 124, 0) ]);
    expect(noIcon.find((entry) => entry.id === 'to')?.status).toBe('ambiguous');
    expect(noIcon.every((entry) => entry.composite === null)).toBe(true);
    const noArrow = recognizeDark(fromTo.filter((leaf) => leaf.id !== 'arrow'));
    expect(noArrow.every((entry) => entry.composite === null)).toBe(true);
    const twoArrows = recognizeDark([
      ...head, icon('arrow2', 'arrows/east', 124, 0), icon('ti', 'contracts/verified', 152, 0), text('to', '0x9b1c…0a77', 180, 0),
    ]);
    expect(twoArrows.every((entry) => entry.composite === null)).toBe(true);
    const farApart = recognizeDark([ ...head, icon('ti', 'contracts/verified', 200, 0), text('to', '0x9b1c…0a77', 228, 0) ]);
    expect(farApart.every((entry) => entry.composite === null)).toBe(true);
  });

  it('joins an amount or a bare number with the ticker beside it, once per leaf', () => {
    const recognitions = recognizeDark([ text('v', '0.5612', 0, 0), text('c', 'ETH', 64, 0), text('n', '1248139', 0, 30), text('c2', 'USDT', 64, 30) ]);
    expect(recognitions.map((entry) => entry.composite)).toEqual([
      { signal: 'amount-ticker', part: 'amount', members: { amount: 'v', ticker: 'c' } },
      { signal: 'amount-ticker', part: 'ticker', members: { amount: 'v', ticker: 'c' } },
      { signal: 'amount-ticker', part: 'amount', members: { amount: 'n', ticker: 'c2' } },
      { signal: 'amount-ticker', part: 'ticker', members: { amount: 'n', ticker: 'c2' } },
    ]);
    const label = recognizeDark([ text('v', '0.5612', 0, 0), text('l', 'Value', 64, 0), text('c', 'ETH', 128, 0) ]);
    expect(label.map((entry) => entry.composite?.part ?? null)).toEqual([ 'amount', null, 'ticker' ]);
    const twoAmounts = recognizeDark([ text('v', '0.5612', 0, 0), text('n', '1248139', 64, 0) ]);
    expect(twoAmounts.every((entry) => entry.composite === null)).toBe(true);
  });

  it('refuses a recognition list that does not cover the leaves', () => {
    expect(() => applyComposites([ text('t', '1248139') ], [])).toThrow('Leaf t has no recognition.');
  });
});

describe('renderRecognition', () => {
  it('lists the recognized items with tokens and composites, then the ambiguous and unrecognized items with id, values and box', () => {
    const leaves = [
      text('t', '1248139', 10, 20, [ { role: 'text', hex: '#63B3ED', alpha: 1 } ]), text('h', '0x05a3…f2d1', 80, 20), icon('i', 'Icons/Sparkle', 180, 20),
      text('p', '$0.56', 220, 20), text('v', '0.5612', 10, 50), text('c', 'ETH', 80, 50),
      box('b', [ { role: 'background', hex: '#123456', alpha: 1 }, { role: 'border', hex: '#FFFFFF', alpha: 0.06 } ], 10, 80),
      box('k', [ { role: 'background', hex: '#101112', alpha: 1 } ], 60, 80),
      box('e', [], 110, 80),
      { ...text('q', 'Contract'), bbox: null },
    ];
    expect(renderRecognition(leaves, recognizeDark(leaves))).toBe([
      'Recognized: 4 of 10',
      '  - p text "$0.56" — no font; ; at 220,20 60×20 — fiat: fiat; tokens: no fill',
      '  - v text "0.5612" — no font; ; at 10,50 60×20 — amount: amount; tokens: no fill; amount of amount-ticker (amount v, ticker c)',
      '  - c text "ETH" — no font; ; at 80,50 60×20 — ticker: ticker; tokens: no fill; ticker of amount-ticker (amount v, ticker c)',
      '  - k box — background #101112; at 60,80 40×20 — every fill is a theme token; tokens: background #101112 → bg.primary',
      'Ambiguous: 2',
      '  - t text "1248139" — no font; text #63B3ED; at 10,20 60×20 — number: block or batch or epoch or count, no ticker beside it; ' +
        'tokens: text #63B3ED → link.primary',
      '  - h text "0x05a3…f2d1" — no font; ; at 80,20 60×20 — truncated-hash: address or transaction, no icon beside it; tokens: no fill',
      'Unrecognized: 4',
      '  - i icon "Icons/Sparkle" — ; at 180,20 20×20 — no sprite icon is named like "Icons/Sparkle"; tokens: no fill',
      '  - b box — background #123456, border #FFFFFF/6; at 10,80 40×20 — no token serves background #123456; ' +
        'tokens: background #123456 → no token; border #FFFFFF/6 → border.divider, tag.root.select.border',
      '  - e box — ; at 110,80 40×20 — a painted box has no text or icon to read; tokens: no fill',
      '  - q text "Contract" — no font; ; no box — no text-shape rule matches; tokens: no fill',
    ].join('\n'));
  });

  it('refuses a recognition whose leaf is missing', () => {
    expect(() => renderRecognition([], recognizeDark([ text('t', '1248139') ]))).toThrow('Recognition t has no leaf.');
  });
});
