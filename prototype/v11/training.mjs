const bbig = section => 'https://www.gesetze-im-internet.de/bbig_2005/__' + section + '.html';
const aevo = 'https://www.gesetze-im-internet.de/ausbeignv_2009/__3.html';
const aevoScope = 'https://www.gesetze-im-internet.de/ausbeignv_2009/__1.html';

const steps = [
  {
    prompt: 'Die Industriewerkstatt hat einen geeigneten Messplatz und ausreichend Fachkräfte für einen Ausbildungsplatz. Ein Teil des Ausbildungsplans braucht eine CNC-Station, die im Betrieb fehlt.',
    id: 'site-assess', label: 'Ausbildungsstätte prüfen und externe CNC-Station verbindlich einplanen',
    detail: 'Ein Ausbildungsplatz, Messmittel und Betreuung sind geprüft. Die fehlenden CNC-Inhalte übernimmt der Verbundpartner nach bestätigtem Plan. Die Betriebsprüfung steht getrennt von der Eignung des Ausbildungspersonals.',
    wrong: { id: 'site-skip', label: 'Ausbildungsplatz freigeben und die fehlenden CNC-Inhalte streichen',
      detail: 'Die Ausbildungsstätte wird so im Fall nicht freigegeben. Nicht im Betrieb vermittelbare Pflichtinhalte müssen über geeignete externe Ausbildungsmaßnahmen abgedeckt sein.' },
    sourceUrls: [bbig(27), aevo],
  },
  {
    prompt: 'Der Betrieb muss eine verantwortliche Ausbilderin oder einen verantwortlichen Ausbilder bestellen. Lea und Toni sind persönlich geeignet und haben die passende Abschlussprüfung und Berufspraxis. Nur Lea hat in diesem Fall den nachgewiesenen berufs- und arbeitspädagogischen Teil; für Toni liegt kein gleichwertiger Nachweis oder eine Ausnahme vor.',
    id: 'trainer-appoint', label: 'Lea als verantwortliche Ausbilderin bestellen',
    detail: 'Lea vermittelt Ausbildungsinhalte unmittelbar, verantwortlich und in wesentlichem Umfang. Der persönlich geeignete Ausbildende hat sie ausdrücklich bestellt. Toni kann passende Inhalte unter Leas Verantwortung unterstützen.',
    wrong: { id: 'trainer-unqualified', label: 'Toni ohne pädagogischen Nachweis allein als Ausbilder einsetzen',
      detail: 'Der Weg ist für dieses Profil gesperrt. Die persönliche Eignung und Berufspraxis ersetzen den fehlenden pädagogischen Teil nicht. Leas Bestellung bleibt möglich.' },
    sourceUrls: [bbig(28), bbig(29), bbig(30), aevoScope],
  },
  {
    prompt: 'Die Voraussetzungen sind für den Fall erfüllt. Für den bereits vereinbarten Ausbildungsplatz beginnt der erste Lernauftrag am Messplatz.',
    id: 'plan', label: 'Messaufgabe planen und 45 Minuten reservieren',
    detail: 'Lernziel: drei Übungsstücke sicher messen, die Messwerte notieren und die Abweichung vom Soll erläutern. Lea plant Demonstration, eigene Übungszeit und eine abschließende Kontrolle. Werkzeuge und Übungsstücke stellt sie bereit.',
    sourceUrls: [bbig(14), aevo],
  },
  {
    prompt: 'Werkzeuge, Übungsstücke und Messplan liegen bereit. Lea kann die lernende Person am Arbeitsplatz begleiten.',
    id: 'conduct', label: 'Unterweisung begleiten und Messungen beobachten',
    detail: 'Lea demonstriert das Messverfahren. Die lernende Person misst danach drei Übungsstücke, notiert die Werte und erklärt die Abweichung. Lea kontrolliert, stellt Rückfragen und korrigiert einen Handhabungsfehler.',
    sourceUrls: [bbig(14), aevo],
  },
  {
    prompt: 'Die drei Messungen und die Erklärung der Abweichung liegen vor. Der Lernerfolg muss nachvollziehbar sein.',
    id: 'document', label: 'Ausbildungsnachweis und nächste Übung festhalten',
    detail: 'Lea sichtet den Ausbildungsnachweis und gibt Rückmeldung. Nachweis: drei Messwerte korrekt erfasst und Sollabweichung erklärt. nächste Übung: das Messverfahren mit einem neuen Übungsstück vorbereiten und sicher wiederholen.',
    sourceUrls: [bbig(14), aevo],
  },
];

export function projectTraining(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Ausbildungsentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 0;
  for (const id of events) {
    const current = steps[step];
    if (!current || tried.has(id) || (current.id !== id && current.wrong?.id !== id)) {
      throw new Error('Diese Ausbildungsentscheidung ist noch nicht verfügbar.');
    }
    const accepted = current.id === id;
    const choice = accepted ? current : current.wrong;
    evidence.push({ id, title: choice.label, detail: choice.detail, sourceUrls: [...current.sourceUrls], accepted });
    tried.add(id);
    if (accepted) step++;
  }
  const current = steps[step];
  const outcome = {
    siteSuitable: step >= 1, trainerSuitable: step >= 2, planned: step >= 3, conducted: step >= 4,
    documented: step >= 5, complete: step === steps.length,
    trainerMinutes: step >= 4 ? 45 : 0, learnerMinutes: step >= 4 ? 45 : 0,
    reservedMinutes: step === 3 ? 45 : 0,
  };
  return {
    title: 'Ausbildung in der Industriewerkstatt',
    summary: [
      'Der Fall betrifft einen anerkannten Ausbildungsberuf in einem deutschen IHK-Industriebetrieb.',
      current?.prompt ?? 'Lernauftrag durchgeführt und Lernerfolg belegt.',
    ],
    actions: current ? [current, current.wrong].filter(choice => choice && !tried.has(choice.id))
      .map(({ id, label }) => ({ id, label })) : [],
    evidence, outcome, complete: outcome.complete,
  };
}
