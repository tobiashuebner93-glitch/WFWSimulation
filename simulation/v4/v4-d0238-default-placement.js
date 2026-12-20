// D-0238 uses the committed global issue sequence to break same-day ties.
export const V4_DEFAULT_PLACEMENT_RULE = 'D-0238-online-global-rank-v1';
export const V4_DEFAULT_QUOTAS_PER_1000 = Object.freeze({
  on_time: 2,
  occasionally_late: 6,
  frequently_late: 12,
});

export function decideV4OnlineDefault({ category, rank, placedCount, lastDefaultRank }) {
  const quota = Object.hasOwn(V4_DEFAULT_QUOTAS_PER_1000, category)
    ? V4_DEFAULT_QUOTAS_PER_1000[category] : undefined;
  if (!quota || !Number.isSafeInteger(rank) || rank < 1
    || !Number.isSafeInteger(placedCount) || placedCount < 0
    || (placedCount === 0 ? lastDefaultRank !== null
      : !Number.isSafeInteger(lastDefaultRank) || lastDefaultRank < placedCount || lastDefaultRank >= rank)) {
    throw new TypeError('Invalid D-0238 category placement evidence.');
  }

  // Decompose the rank to avoid multiplying a safe integer beyond its range.
  const wholeBlocks = Math.floor(rank / 1000);
  const numerator = (rank % 1000) * quota;
  const targetCount = wholeBlocks * quota + Math.floor(numerator / 1000);
  const minRankGap = Math.floor(1000 / quota);
  const debt = targetCount - placedCount;
  if (debt < 0) throw new TypeError('Placed defaults exceed the D-0238 target.');
  const shouldDefault = debt > 0 && (lastDefaultRank === null || rank - lastDefaultRank >= minRankGap);

  return {
    shouldDefault,
    targetCount,
    remainingDebt: debt - Number(shouldDefault),
    fractionalRemainderPer1000: numerator % 1000,
    minRankGap,
  };
}
