import { competencyMatrix } from './exam.mjs';
import { regularQuestions, events } from './catalog.mjs';

const codes = {
  'vwl-bwl': ['vw-inflation', 'vw-value-chain', 'vw-company-form', null],
  rechnungswesen: ['rw-cash-vs-profit', 'rw-bookkeeping', 'rw-cost-types', 'rw-liquidity-ratio', 'rw-cash-budget'],
  'recht-steuern': ['rt-contract-offer', 'rt-vat-tax-point'],
  unternehmensfuehrung: ['uf-organizational-structure', 'uf-leadership-style', 'uf-personnel-development'],
  'betriebliches-management': ['wfprv5-1-planung-statistik', 'wfprv5-1-organisation-personalentwicklung',
    'wfprv5-1-information-wissensmanagement', 'wfprv5-1-entscheidung-zeitmethoden'],
  'investition-finanzierung-controlling': ['wfprv5-2-investitionsrechnung', 'wfprv5-2-finanzplanung',
    'wfprv5-2-finanzierungsarten', 'wfprv5-2-kostenrechnung', 'wfprv5-2-controlling'],
  logistik: ['wfprv5-3-einkauf-beschaffung', 'wfprv5-3-materialwirtschaft-lagerhaltung',
    'wfprv5-3-wertschoepfungskette', 'wfprv5-3-rationalisierung', 'wfprv5-3-recht'],
  'marketing-vertrieb': ['wfprv5-4-marketingplanung', 'wfprv5-4-marketinginstrumente',
    'wfprv5-4-vertriebsmanagement', 'wfprv5-4-international', 'wfprv5-4-recht'],
  'fuehrung-zusammenarbeit': ['wfprv5-5-kommunikation-kooperation', null, 'wfprv5-5-konfliktmanagement',
    'wfprv5-5-mitarbeiterfoerderung', 'wfprv5-5-ausbildung', 'wfprv5-5-projektgruppenmoderation', 'wfprv5-5-praesentation'],
};

const secondary = {
  'vwl-bwl-1': 'vw-interest-rate', 'vwl-bwl-2': 'vw-make-or-buy', 'vwl-bwl-3': 'vw-location',
  'rechnungswesen-1': 'rw-income-statement', 'rechnungswesen-2': 'rw-accruals',
  'rechnungswesen-3': 'rw-contribution-margin', 'rechnungswesen-4': 'rw-equity-ratio',
  'rechnungswesen-5': 'rw-flexible-budget', 'recht-steuern-1': 'rt-work-contract',
  'recht-steuern-2': 'rt-input-vat', 'unternehmensfuehrung-2': 'uf-delegation',
  'unternehmensfuehrung-3': 'uf-training-compliance',
};

const alternate = {
  'vwl-bwl-4': { id: 'V12-KOMP-KOOP', title: 'Gemeinschaftsunternehmen einordnen',
    detail: 'Ein Werkzeughersteller und ein Händler gründen für einen neuen Markt ein gemeinsames Unternehmen, behalten aber ihre bisherigen Betriebe. Erläutere den Unterschied zu einer vollständigen Übernahme.', difficulty: 'transfer' },
};
const examples = {
  'vwl-bwl-4': {
    id: 'V12-KOMP-ZUSAMMEN', title: 'Gemeinsamer Einkauf oder Zusammenschluss?',
    detail: 'Zwei Werkstätten wollen Beschaffungskosten senken. Ein gemeinsamer Bestellrahmen lässt beide Betriebe rechtlich selbstständig. Bei einer Verschmelzung geht ein Rechtsträger unter. Stelle im Expansionsfall dem Vorteilsziel die Folgen für Steuerbarkeit und wirtschaftliche Abhängigkeit gegenüber.',
  },
  'fuehrung-zusammenarbeit-2': {
    id: 'V12-KOMP-GESPRAECH', title: 'Belegtes Mitarbeitergespräch',
    detail: 'Im Werkstattfall fehlen Übergabeinformationen. Bereite das Gespräch mit einem konkreten Beobachtungsbeleg vor. Vereinbare eine Checkfrage sowie einen Folgetermin und prüfe dann die nächsten Übergaben gegen das Ziel.',
  },
};

export const competencyEvidence = competencyMatrix.flatMap(field => field.competencies.map((row, index) => {
  const skill = codes[field.id][index];
  const questions = skill ? regularQuestions.filter(item => item.areaId === field.id && (item.competenceId === skill || item.competenceId === secondary[row.id])) : [];
  const eventIds = row.id === 'fuehrung-zusammenarbeit-2' ? events.filter(item => item.competenceId === 'wfprv5-5-mitarbeitergespraeche').map(item => item.id) : [];
  const example = examples[row.id];
  if (!questions.length && !example) throw new RangeError('Kompetenz ohne Aufgabenbeleg: ' + row.id);
  const used = new Set();
  const applications = [...questions, ...events.filter(item => eventIds.includes(item.id))].filter(item => {
    if (used.has(item.context)) return false;
    used.add(item.context);
    return true;
  }).slice(0, 2).map(item => ({ id: item.id, context: item.context, difficulty: item.difficulty,
    taskType: eventIds.includes(item.id) ? 'Betriebliches Lernereignis' : 'Beleggestützte Auswahlaufgabe' }));
  for (const practice of [example, alternate[row.id]]) if (practice && applications.length < 2) {
    applications.push({ id: practice.id, context: practice.detail, difficulty: practice.difficulty ?? 'applied',
      taskType: 'Offene Transferaufgabe' });
  }
  return { ...row, subject: field.label, questionIds: questions.map(item => item.id), eventIds, example: example ?? null,
    applications };
}));

export function competencyGaps(rows = competencyEvidence) {
  return rows.flatMap(row => {
    const contexts = new Set(row.applications.filter(entry => entry.context && entry.difficulty && entry.taskType).map(entry => entry.context));
    const missing = Math.max(0, 2 - contexts.size);
    return missing || !row.sourceUrl ? [{ id: row.id, contextGap: missing, sourceMissing: !row.sourceUrl }] : [];
  });
}
