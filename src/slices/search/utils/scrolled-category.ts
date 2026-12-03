// SPDX-License-Identifier: LicenseRef-Blockscout

export interface CategoryPosition {
  readonly id: string | null;
  readonly top: number;
}

export function getScrolledCategoryId(positions: ReadonlyArray<CategoryPosition>, topLimit: number): string | undefined {
  const last = positions.at(-1);
  if (!last) {
    return undefined;
  }

  if (last.top <= topLimit) {
    return last.id ?? undefined;
  }

  const current = positions
    .slice(0, -1)
    .find((position, index) => position.top <= topLimit && positions[index + 1].top > topLimit);

  return current?.id ?? undefined;
}
