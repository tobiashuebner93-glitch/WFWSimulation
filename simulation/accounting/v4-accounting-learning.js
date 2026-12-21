import { advanceOrderRun, createOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';

const formatMoney = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const money = cents => formatMoney.format(cents / 100);

function standardProjection(scenario) {
  const run = operations.reduce((current, operation) =>
    advanceOrderRun(current, operation), createOrderRun(scenario));
  return projectOrderRun(run);
}

export function getAccountingLearningCase() {
  const paidProjection = standardProjection('payment');
  const paid = paidProjection.january;
  const unpaid = standardProjection('default').january;
  const difference = paid.bank - unpaid.bank;
  const upcomingPayments = unpaid.bank + 6000;
  return {
    paid, unpaid, upcomingPayments,
    journal: paidProjection.entries.filter(entry => ['AR-01', 'ZE-01'].includes(entry.id)),
    questions: [
      {
        id: 'invoice', level: 'Grundwissen',
        prompt: 'Wie ändern sich Forderung und Bank durch Rechnung und anschließende Kundenzahlung?',
        choices: [
          { id: 'invoice-bank', text: 'Die Rechnung erhöht die Bank. Die Zahlung vermindert die Forderung.',
            feedback: 'Die Rechnung begründet eine Forderung. Der Bankzugang setzt die Zahlung voraus.' },
          { id: 'cash-for-receivable', text: 'Die Rechnung erhöht die Forderung. Die Zahlung erhöht die Bank und vermindert die Forderung.',
            correct: true, feedback: 'Rechnung und Zahlung haben getrennte Buchungswirkungen. Die Zahlung gleicht die offene Forderung aus.' },
          { id: 'payment-revenue', text: 'Erst die Zahlung erhöht die Forderung und löst die Umsatzbuchung aus.',
            feedback: 'Der Umsatz gehört im Werkstattfall zur Rechnung. Die spätere Zahlung gleicht die Forderung aus.' },
        ],
        source: '#learningFixedJournal', sourceLabel: 'Rechnung AR-01 und Zahlung im Journal ansehen',
      },
      {
        id: 'comparison', level: 'Aufbauwissen',
        prompt: 'Vergleiche den Januarabschluss mit pünktlicher Zahlung und mit noch offener Forderung. Wie wirkt die Zahlung im Vergleich?',
        choices: [
          { id: 'result', text: `Bank und Ergebnis liegen um ${money(difference)} höher. Die Forderung bleibt gleich.`,
            feedback: 'Der Zahlungseingang erhöht die Bank und gleicht die Forderung aus. Der Umsatz wurde bereits erfasst.' },
          { id: 'tax', text: 'Die Bank steigt nur um den Nettoerlös. Der SimTAX-Anteil der Forderung bleibt offen.',
            feedback: 'Der Kunde zahlt im Werkstattfall den vollständigen Rechnungsbetrag einschließlich SimTAX.' },
          { id: 'cash', text: `Bank um ${money(difference)} höher, Forderung um ${money(difference)} niedriger, Ergebnis gleich.`,
            correct: true, feedback: 'Der Zahlungseingang verändert den Ausweis innerhalb der Aktiva. Das Januarergebnis bleibt gleich.' },
        ],
        source: '#learningFixedComparison', sourceLabel: 'Bank, Forderung und Ergebnis im Januarabschluss vergleichen',
      },
      {
        id: 'decision', level: 'Transferwissen',
        prompt: `Für die Entscheidung gelten fällige Auszahlungen von ${money(upcomingPayments)}. Die Bank zeigt ${money(unpaid.bank)}, die Kundenzahlung ist unbestätigt. Welche Maßnahme ist begründet?`,
        choices: [
          { id: 'reserve', text: 'Die Auszahlungen erst freigeben, sobald die Lücke von 60,00 € durch einen bestätigten Eingang oder eine vereinbarte Verschiebung gedeckt ist.',
            correct: true, feedback: 'Verfügbare Bankmittel abzüglich fälliger Auszahlungen ergeben −60,00 €. Prüfe den Zahlungseingang oder vereinbare einen späteren Zahlungstermin.' },
          { id: 'forecast', text: `Alle Auszahlungen sofort freigeben. Die offene Forderung von ${money(difference)} reicht für die Deckung.`,
            feedback: 'Eine offene Forderung ist erst nach Zahlung für Auszahlungen verfügbar. Auf dem Bankkonto fehlen noch 60,00 €.' },
          { id: 'discount', text: 'Einen Kundenskonto von 60,00 € buchen. Dadurch sind die Auszahlungen gedeckt.',
            feedback: 'Skonto senkt den erwarteten Zahlungseingang und schafft vor dem Zahlungseingang keine zusätzlichen Bankmittel.' },
        ],
        source: '#learningFixedLiquidity', sourceLabel: 'Verfügbare Bankmittel und Belege prüfen',
      },
    ],
  };
}

export function gradeAccountingLearning(questions, answers) {
  return questions.map(question => {
    const choice = question.choices.find(item => item.id === answers[question.id]);
    return {
      level: question.level, correct: choice?.correct === true,
      feedback: choice?.feedback ?? 'Wähle eine Antwort.', source: question.source, sourceLabel: question.sourceLabel,
    };
  });
}
