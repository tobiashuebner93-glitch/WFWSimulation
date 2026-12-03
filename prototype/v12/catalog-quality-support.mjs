const keys = 'ABC';

export function createQualityBucket(areaId, difficulty, rows) {
  return rows.map(([competenceId, context, question, answer, wrongA, wrongB, explanation, companyEffect], index) => {
    const values = [answer, wrongA, wrongB];
    const options = Object.freeze(values.map((_, option) => values[(option + index) % values.length]));
    const correct = options.indexOf(answer);
    return Object.freeze({
      id: 'V12-Q-' + areaId + '-' + difficulty + '-' + String(index + 1).padStart(2, '0'),
      areaId, difficulty, competenceId, context, question, options, correct, correctOption: keys[correct],
      explanation,
      companyEffect: companyEffect ?? explanation,
      source: 'Eigenständige V12-Qualitätsfrage · Kompetenzlandkarte ' + competenceId,
      sourceRef: competenceId,
      contentReview: 'pending-v12-quality',
    });
  });
}
