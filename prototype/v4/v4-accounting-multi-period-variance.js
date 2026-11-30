import { getVarianceCase } from './v4-accounting-variance.js';

export function projectTwoMonthVariance() {
  const january = getVarianceCase('higher');
  const february = getVarianceCase('lower');
  const month = (period, fixture) => ({
    period,
    ...fixture,
    deltaCents: fixture.actualCents - fixture.planCents,
    cause: 'Werkstattkostenpool',
  });
  return {
    months: [month('2027-01', january), month('2027-02', february)],
    measure: {
      period: '2027-02',
      action: 'Werkstattkostenpool senken',
      referenceCents: january.actualCents,
      withMeasureCents: february.actualCents,
      effectCents: february.actualCents - january.actualCents,
      referencePoolCents: january.actualPoolCents,
      withMeasurePoolCents: february.actualPoolCents,
      sourceRefs: [...february.sourceRefs],
    },
  };
}
