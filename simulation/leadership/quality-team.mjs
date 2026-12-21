const teams = {
  assembly: { label: 'Montage', lead: 'Aylin', receiver: 'Noah', minutes: 2400, errors: 4 },
  quality: { label: 'Qualitätssicherung', lead: 'Nina', receiver: 'Oskar', minutes: 2200, errors: 3 },
  service: { label: 'Arbeitsvorbereitung', lead: 'Samira', receiver: 'Jan', minutes: 1800, errors: 2 },
};
const talks = {
  inspection: { label: 'Prüfblätter', observation: 'Drei Prüfblätter ohne vollständigen Vermerk', base: 2, goal: 5, count: 5 },
  ownership: { label: 'Aufgabenübernahme', observation: 'In drei von sechs Fällen blieb die Verantwortung ungeklärt', base: 3, goal: 6, count: 6 },
  delivery: { label: 'Interne Liefermeldungen', observation: 'Zwei von vier Meldungen gingen rechtzeitig heraus', base: 2, goal: 4, count: 4 },
};
const conflicts = {
  deadline: { label: 'Eilauftrag und Prüfung', concern: 'Montage will termingerecht liefern. Qualität braucht nachvollziehbare Messwerte.',
    recurrence: 'Eine zweite Eilbestellung beansprucht die Prüfstation erneut.' },
  responsibility: { label: 'Verantwortung für Rückfragen', concern: 'Vertrieb braucht Antworten. Arbeitsvorbereitung will eine einzige verbindliche Anlaufstelle.',
    recurrence: 'Eine neue Anfrage erreicht die falsche Arbeitsgruppe.' },
  roster: { label: 'Struktureller Engpass im Wochenplan', concern: 'Schicht A braucht feste Prüftermine. Schicht B hat nur einen geteilten Arbeitsplatz.',
    recurrence: 'Bei Ausfall einer Schicht bleibt die Zuständigkeit für den geteilten Arbeitsplatz offen.' },
};
const development = {
  aylin: { label: 'Aylin', technical: [55, 62], social: [51, 57] },
  noah: { label: 'Noah', technical: [45, 54], social: [58, 64] },
  nina: { label: 'Nina', technical: [67, 74], social: [61, 68] },
  oskar: { label: 'Oskar', technical: [59, 67], social: [46, 54] },
};
const programTypes = {
  technical: { label: 'Technische Praxis am Prüfplatz', minutes: 110, costCents: 8500, delay: 2 },
  social: { label: 'Überfachliches Tandem-Feedback', minutes: 70, costCents: 4500, delay: 2 },
};
const projects = {
  a: { label: 'Materialfluss', stakeholder: 'Lager will kürzere Wege. Qualität fordert einen separaten Sperrplatz.',
    demo: 'Arbeitsdemo im Lager', brief: 'Freigabevorlage für die Werkstattleitung',
    pilot: 3, correct: 'brief', metric: 'durchlaufene Pilotaufträge' },
  b: { label: 'Einarbeitungsplatz', stakeholder: 'Fertigung braucht planbare Auslastung. Fachkräfte brauchen Zeit für begleitete Einweisung.',
    demo: 'Sicherheitsdemo am Arbeitsplatz für das Team', brief: 'Kennzahlenvorlage für die Leitung',
    pilot: 4, correct: 'demo', metric: 'geprüfte Einweisungsschritte' },
};
const domains = ['cooperation', 'talk', 'conflict', 'development', 'project'];
const proof = (id, title, detail) => ({ id, title, detail });
const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const euro = n => (n / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const monday = week => new Date(Date.UTC(2027, 0, 4 + 7 * (Math.min(week, 6) - 1))).toISOString().slice(0, 10);
const initial = () => ({
  week: 1, weeks: [], fallbacks: [], formats: { assembly: 'oral', quality: 'oral', service: 'oral' },
  talks: {}, conflicts: {}, development: {}, projects: {}, outlays: [], projectsDone: 0, defectsAvoided: 0,
  evidence: Object.fromEntries(domains.map(id => [id, []])),
});
function log(state, area, id, title, detail) {
  state.evidence[area].push(proof(id, title, 'Woche ' + state.week + ' · ' + detail));
}
function spend(state, area, id, minutes, cents = 0) {
  state.outlays.push({ area, id, week: state.week, minutes, cents });
}
function handovers(state) {
  return Object.entries(teams).map(([id, team]) => {
    const format = state.formats[id];
    const structured = format === 'structured';
    const disturbed = state.week === 3 && id === 'service';
    const fallback = disturbed && state.fallbacks.includes(state.week);
    const absence = disturbed ? 480 : 0;
    const substitute = fallback ? 320 : 0;
    const meeting = structured ? 40 : 20;
    const defects = Math.max(0, team.errors - (structured ? 2 : 0)) + (disturbed && !fallback ? 3 : 0);
    const rework = defects * 17;
    const fallbackCoordination = fallback ? 50 : 0;
    return { id, format, nominal: team.minutes, absence, substitute, meeting, defects, rework, fallbackCoordination,
      net: team.minutes - absence + substitute - meeting - rework - fallbackCoordination };
  });
}
function closeWeek(state) {
  const teams = handovers(state);
  const spendRows = state.outlays.filter(row => row.week === state.week);
  const nominalMinutes = sum(teams.map(team => team.nominal));
  const recoveredMinutes = sum(teams.map(team => team.substitute));
  const absenceMinutes = sum(teams.map(team => team.absence));
  const handoverMinutes = sum(teams.map(team => team.meeting + team.fallbackCoordination));
  const reworkMinutes = sum(teams.map(team => team.rework));
  const addedMinutes = sum(spendRows.map(row => row.minutes));
  const netMinutes = sum(teams.map(team => team.net)) - addedMinutes;
  const recordedCostsCents = sum(spendRows.map(row => row.cents));
  const defects = Math.max(0, sum(teams.map(team => team.defects)) - state.defectsAvoided);
  if (netMinutes !== nominalMinutes + recoveredMinutes - absenceMinutes - handoverMinutes - reworkMinutes - addedMinutes ||
      netMinutes < 0 || !Number.isSafeInteger(recordedCostsCents)) throw new Error('Wochenbilanz nicht ausgeglichen.');
  state.weeks.push({ week: state.week, from: monday(state.week), teams, nominalMinutes, recoveredMinutes,
    absenceMinutes, handoverMinutes, reworkMinutes, addedMinutes, netMinutes, defects, recordedCostsCents,
    developmentMinutes: sum(spendRows.filter(row => row.area === 'development').map(row => row.minutes)),
    verifiedPrograms: Object.values(state.development).filter(row => row.verified?.week === state.week).length,
    projectsDone: state.projectsDone });
  state.defectsAvoided = 0;
  state.week++;
}
function talkResult(base, kind, step) {
  return Math.min(base.goal, base.base + (kind === 'feedback' ? step + 1 : step));
}
function talkChoices(state, add) {
  for (const [id, model] of Object.entries(talks)) {
    const current = state.talks[id];
    if (!current && state.week <= 4) {
      for (const kind of ['feedback', 'instruction']) add('talk', 'talk-' + id + '-' + kind,
        model.label + (kind === 'feedback' ? ' · vereinbartes Feedback' : ' · dokumentierte Anweisung'), () => {
          state.talks[id] = { start: state.week, kind, reviews: [] };
          spend(state, 'talk', id, kind === 'feedback' ? 32 : 16);
          log(state, 'talk', 'V11Q-TALK-' + id, 'Ausgangsbeobachtung und Gesprächsweg',
            model.observation + '. Ausgang ' + model.base + '/' + model.count + ', Soll ' + model.goal + '/' + model.count +
            '. ' + (kind === 'feedback' ? 'Verhalten konkret spiegeln, Lösung gemeinsam vereinbaren.' :
              'Arbeitsstandard erläutern, Rückfrage offenlassen.') + ' Erster Wiedervorlagetermin Woche ' + (state.week + 1) + '.');
        });
    } else if (current && current.reviews.length < 2) {
      const step = current.reviews.length + 1;
      const earliest = Math.max(current.start + step, (current.reviews.at(-1)?.week ?? 0) + 1);
      if (state.week >= earliest) add('talk', 'review-' + id, model.label + ' · Nachweis ' + step + ' prüfen', () => {
        const observed = talkResult(model, current.kind, step);
        current.reviews.push({ week: state.week, expected: model.goal, observed, count: model.count });
        spend(state, 'talk', id + '-' + step, 14);
        if (observed === model.goal) state.defectsAvoided++;
        log(state, 'talk', 'V11Q-TALK-' + id + '-' + step, 'Soll/Ist der Arbeitsprobe',
          'Soll ' + model.goal + '/' + model.count + '. Ist ' + observed + '/' + model.count + '. ' +
          (step === 1 ? 'Konkreten Verbesserungspunkt für die zweite Runde benennen.' : 'Transferwirkung am zweiten Stichprobentermin prüfen.'));
      });
    }
  }
}
function conflictChoices(state, add) {
  for (const [id, model] of Object.entries(conflicts)) {
    const current = state.conflicts[id];
    if (!current && state.week <= 5) {
      for (const method of ['mediation', 'interest']) add('conflict', 'conflict-' + id + '-' + method,
        model.label + (method === 'mediation' ? ' · moderierte Alternativen' : ' · Interessenverhandlung'), () => {
          state.conflicts[id] = { method, activeWeek: state.week, closes: null, orders: 0 };
          spend(state, 'conflict', id, method === 'mediation' ? 45 : 35);
          log(state, 'conflict', 'V11Q-KONFL-' + id, 'Erstvereinbarung',
            model.concern + ' ' + (method === 'mediation' ? 'Getrennte Wortmeldungen, Kriterienliste und gemeinsamer Prüftermin.' :
              'Interessen statt Forderungen klären, Optionen sammeln und anhand eines fairen Zeitbudgets wählen.'));
        });
    } else if (current && current.closes === null && state.week > current.activeWeek) {
      add('conflict', 'resolve-' + id, model.label + ' · Wiederauftreten nachsteuern', () => {
        current.closes = state.week;
        current.orders = current.method === 'interest' && id === 'roster' ? 3 : current.method === 'mediation' ? 2 : 1;
        spend(state, 'conflict', id + '-follow', current.method === 'mediation' ? 32 : 24);
        state.defectsAvoided += current.orders === 3 ? 2 : 1;
        log(state, 'conflict', 'V11Q-KONFL-' + id + '-FOLGE', 'Wiederauftreten und Nachsteuerung',
          model.recurrence + ' ' + (id === 'roster' ? 'Vertretungs- und Prioritätsregel dauerhaft verbindlich machen.' :
            'Verantwortung und Eskalationsweg in die Schichtübergabe aufnehmen.') + ' ' + current.orders + ' Aufträge abgestimmt.');
      });
    }
  }
}
function developmentChoices(state, add) {
  for (const [person, model] of Object.entries(development)) {
    for (const [type, rules] of Object.entries(programTypes)) {
      const key = person + '-' + type;
      if (!state.development[key] && state.week <= 4) add('development', 'plan-' + key, model.label + ' · ' + rules.label, () => {
        state.development[key] = { person, type, planned: state.week, due: state.week + rules.delay, verified: null };
        spend(state, 'development', key, rules.minutes, rules.costCents);
        log(state, 'development', 'V11Q-DEV-' + key, 'Förderplan freigegeben',
          model.label + ' · ' + rules.label + ' · ' + model[type][0] + ' → Soll ' + model[type][1] + ' · ' +
          rules.minutes + ' min / ' + euro(rules.costCents) + ' · Transferbeobachtung Woche ' + (state.week + rules.delay) + '.');
      });
    }
    const ripe = Object.values(state.development).filter(row => row.person === person && row.due <= state.week && !row.verified);
    if (ripe.length) add('development', 'verify-' + person, model.label + ' · Praxis und Transfer beobachten', () => {
      for (const action of ripe) {
        const planned = model[action.type][1];
        const observed = planned - (action.type === 'social' ? 1 : 0);
        action.verified = { week: state.week, expected: planned, observed };
        spend(state, 'development', action.person + '-' + action.type + '-transfer', 20);
        log(state, 'development', 'V11Q-DEV-' + action.person + '-' + action.type + '-IST', 'Transferkontrolle',
          model.label + ' · ' + programTypes[action.type].label + ' · Soll ' + planned + ', beobachtetes Ist ' + observed +
          '. ' + (observed === planned ? 'Arbeitsprobe selbstständig und korrekt ausgeführt.' :
            'Situationswechsel noch unsicher. Tandem-Nachsteuerung vereinbaren.'));
      }
    });
  }
}
function projectChoices(state, add) {
  for (const [id, model] of Object.entries(projects)) {
    const current = state.projects[id];
    if (!current && state.week <= 5) add('project', 'agenda-' + id, model.label + ' · Projektgespräch eröffnen', () => {
      state.projects[id] = { stage: 'agenda' };
      spend(state, 'project', id + '-agenda', 26);
      log(state, 'project', 'V11Q-PROJ-' + id, 'Agenda mit Stakeholderkonflikt',
        model.stakeholder + ' Agenda: Bedarf, Alternative Kleinpilot oder Vollumstellung, Kosten und Rückfall. Protokoll: Pilot vorschlagen, Vollumstellung vertagen.');
    });
    if (current?.stage === 'agenda' && state.week <= 5) for (const format of ['brief', 'demo']) {
      add('project', 'project-' + id + '-' + format, model.label + ' · ' + model[format], () => {
        const adequate = format === model.correct;
        current.stage = adequate ? 'pilot' : 'needs-revision';
        current.format = format;
        current.due = state.week + 1;
        current.firstCount = adequate ? model.pilot : 0;
        spend(state, 'project', id + '-present', adequate ? 55 : 38);
        log(state, 'project', 'V11Q-PROJ-' + id + '-PRAES', 'Erstpräsentation und Freigabe',
          model[format] + ' · ' + (adequate ? 'Pilot freigegeben' : 'Rückfrage und keine Freigabe') + ' · ' +
          current.firstCount + ' ' + model.metric + ' · Wiedervorlage Woche ' + current.due + '.');
      });
    }
    if (current?.due <= state.week && current.stage !== 'closed') add('project', 'revise-' + id,
      model.label + ' · Umsetzung anhand der Rückmeldung nachsteuern', () => {
        const pending = current.stage === 'needs-revision';
        current.stage = 'closed';
        current.after = current.firstCount + (pending ? model.pilot : 1);
        state.projectsDone += current.after;
        state.defectsAvoided++;
        spend(state, 'project', id + '-revise', pending ? 44 : 25);
        log(state, 'project', 'V11Q-PROJ-' + id + '-FOLGE', 'Nachgesteuerte Umsetzung',
          (pending ? 'Adressatenformat nachgereicht und Freigabe dokumentiert.' : 'Rückmeldung des Pilots in die Checkliste übernommen.') +
          ' Vorher ' + current.firstCount + ', jetzt ' + current.after + ' ' + model.metric + '.');
      });
  }
}

function choices(state) {
  const available = Object.fromEntries(domains.map(id => [id, []]));
  const handlers = new Map();
  function add(view, id, label, apply) {
    available[view].push({ id, label });
    handlers.set(id, apply);
  }
  if (state.week > 6) return { available, handlers };
  add('cooperation', 'advance-week', 'Woche ' + state.week + ' abschließen', () => closeWeek(state));
  for (const [id, model] of Object.entries(teams)) for (const format of ['structured', 'oral']) {
    const key = 'V11Q-UEBER-' + state.week + '-' + id;
    if (state.formats[id] !== format && !state.evidence.cooperation.some(row => row.id === key)) {
      add('cooperation', 'handover-' + id + '-' + format, model.label + (format === 'structured' ?
        ' · strukturierte Rückbestätigung' : ' · mündliche Kurzübernahme'), () => {
        state.formats[id] = format;
        log(state, 'cooperation', key, 'Übergabeformat zugeordnet', model.lead + ' übergibt an ' + model.receiver +
          '. ' + (format === 'structured' ? 'Rückbestätigung zu Prüfpunkten.' : 'Mündlicher Kurzabgleich.'));
      });
    }
  }
  if (state.week === 3 && !state.fallbacks.length) add('cooperation', 'apply-fallback',
    'Vertretung der Arbeitsvorbereitung aktivieren', () => {
      state.fallbacks.push(state.week);
      log(state, 'cooperation', 'V11Q-VERTRETUNG', 'Rückfallstrategie aktiviert', 'Samira fällt 480 min aus. Eine qualifizierte Vertretung stellt 320 min bereit. Regelübergabe und 50 min Abstimmung sichern offene Aufträge.');
    });
  talkChoices(state, add);
  conflictChoices(state, add);
  developmentChoices(state, add);
  projectChoices(state, add);
  return { available, handlers };
}

function summarize(state, trainingMinutes) {
  const { available } = choices(state);
  const recent = state.weeks.at(-1);
  const preview = state.week <= 6 ? handovers(state) : recent.teams;
  const currentDefects = Math.max(0, sum(preview.map(team => team.defects)) - state.defectsAvoided);
  const phaseMinutes = sum(state.outlays.filter(row => row.week === state.week).map(row => row.minutes));
  const balanceRows = state.weeks.map(row => 'W' + row.week + ' ' + row.from + ' · Soll ' + row.nominalMinutes +
    ' min · Ausfall −' + row.absenceMinutes + ' · Vertretung +' + row.recoveredMinutes + ' · Übergabe −' +
    row.handoverMinutes + ' · Nacharbeit −' + row.reworkMinutes + ' · Maßnahmen −' + row.addedMinutes + ' · nutzbar ' +
    row.netMinutes + ' min · offene Fehler ' + row.defects + '.');
  const metrics = {
    totalNetMinutes: sum(state.weeks.map(row => row.netMinutes)),
    recordedCostsCents: sum(state.weeks.map(row => row.recordedCostsCents)),
    resolvedOrders: sum(Object.values(state.conflicts).map(row => row.orders)),
    verifiedPrograms: Object.values(state.development).filter(row => row.verified).length,
    projectWorkUnits: state.projectsDone,
    trainingMinutes,
    reportedMinutes: sum(state.outlays.map(row => row.minutes)) + trainingMinutes,
  };
  const views = {
    cooperation: {
      title: 'Drei Teams über sechs Wochen',
      summary: [
        'Abgeschlossen ' + state.weeks.length + '/6 Wochen. ' + (state.week === 3 && !state.fallbacks.length ?
          'Störung: 480 min Ausfall in der Arbeitsvorbereitung. Vertretung möglich.' : ''),
        ...preview.map(row => teams[row.id].label + ' · ' + (row.format === 'structured' ? 'Rückbestätigung' : 'mündlich') +
          ' · ' + row.net + ' min · ' + row.defects + ' Prüfpunkte · verantwortlich ' + teams[row.id].lead +
          ', übernimmt ' + teams[row.id].receiver),
        'Offene Prüfpunkte ' + (state.week > 6 ? recent.defects : currentDefects) + ' · Aktueller Maßnahmenaufwand ' +
          phaseMinutes + ' min · zusätzlicher Ausbildungsaufwand gesamt ' + trainingMinutes + ' min.',
        ...balanceRows,
      ],
      evidence: [proof('V11Q-COOP', 'Kapazitäts- und Qualitätsbilanz',
        'Je Woche werden Besetzung, Ausfall, Vertretung, Übergabe, Nacharbeit und Maßnahmenaufwand in Minuten abgestimmt. Bei Ausfall in Woche 3 ersetzt die Rückfallstrategie einen Teil der Minuten und reduziert offene Prüfpunkte.')],
    },
    talk: {
      title: 'Drei Gesprächsanlässe und Folgebeobachtung',
      summary: Object.entries(talks).flatMap(([id, model]) => {
        const actual = state.talks[id];
        return [
          model.label + ' · Ausgang ' + model.base + '/' + model.count + ' · Soll ' + model.goal + '/' + model.count + '.',
          'Vergleich aus gleicher Ausgangslage: Feedback erste/zweite Stichprobe ' + talkResult(model, 'feedback', 1) + '/' +
            talkResult(model, 'feedback', 2) + ', Anweisung ' + talkResult(model, 'instruction', 1) + '/' +
            talkResult(model, 'instruction', 2) + ' von jeweils ' + model.count + '.',
          ...(actual ? actual.reviews.map(row => 'Woche ' + row.week + ' · Ist ' + row.observed + '/' + row.count +
            ' · Soll ' + row.expected + '/' + row.count + '.') : []),
        ];
      }),
      evidence: [proof('V11Q-TALK', 'Mehrstufiges Feedback und Stichprobe',
        'Erste Runde benennt ein beobachtbares Verbesserungsverhalten. Die zweite prüft dessen Transfer. Beide Varianten verwenden dieselbe Stichprobengröße und dasselbe Ziel.')],
    },
    conflict: {
      title: 'Drei Konflikte mit Wiederauftreten',
      summary: Object.entries(conflicts).map(([id, model]) => {
        const chosen = state.conflicts[id];
        return model.label + ' · ' + model.concern + (chosen ? ' · ' + (chosen.closes ?
          'Folgeregel Woche ' + chosen.closes + ', ' + chosen.orders + ' Aufträge abgestimmt.' :
          chosen.activeWeek < state.week ? 'Erneuter Konflikt: ' + model.recurrence : 'Erstvereinbarung aktiv.') : '');
      }),
      evidence: [proof('V11Q-CONFLICT', 'Interessen und struktureller Konflikt',
        'Moderierte Alternativen ordnen Perspektiven und Kriterien. Die Interessenverhandlung trennt Position und Bedarf. Ein struktureller Engpass braucht eine Vertretungsregel.')],
    },
    development: {
      title: 'Vier Mitarbeitende, technische und überfachliche Perspektive',
      summary: [
        ...Object.entries(development).flatMap(([id, person]) => Object.keys(programTypes).map(type => {
          const row = state.development[id + '-' + type];
          return person.label + ' · ' + programTypes[type].label + ' · Ausgang ' + person[type][0] +
            ' · Ziel ' + person[type][1] + (row?.verified ? ' · Ist ' + row.verified.observed :
              row ? ' · Praxisbeleg ab W' + row.due : ' · noch nicht eingeplant') + '.';
        })),
        ...state.weeks.map(row => 'W' + row.week + ' · ohne Förderung ' + (row.netMinutes + row.developmentMinutes) +
          ' min · mit Förderung ' + row.netMinutes + ' min · Maßnahmenkosten ' + euro(row.recordedCostsCents) +
          ' · bestätigte Transfers ' + row.verifiedPrograms + '.'),
      ],
      evidence: [proof('V11Q-DEV', 'Förderplanung und Transfer',
        'Technische Arbeitsprobe und überfachlicher Situationswechsel sind getrennt. Zeit und Kosten werden zugeordnet. Kompetenz wird erst nach beobachteter Transferprobe ausgewiesen.')],
    },
    project: {
      title: 'Zwei Projektgruppen mit Nachsteuerung',
      summary: Object.entries(projects).map(([id, model]) => {
        const current = state.projects[id];
        return model.label + ' · ' + model.stakeholder + (current ? ' · ' +
          ({ agenda: 'Agenda dokumentiert', pilot: 'Pilot freigegeben', 'needs-revision': 'Rückfrage offen', closed: 'nachgesteuert' }[current.stage]) +
          (current.after !== undefined ? ' · ' + current.after + ' ' + model.metric : '') : '');
      }),
      evidence: [proof('V11Q-PROJ', 'Zielgruppe und Präsentation',
        'Die Werkstattleitung braucht Kosten, Risiken und Entscheidung. Das Einweisungsteam braucht eine praktische Sicherheitsdemonstration. Der folgende Termin prüft Freigabe und Folgearbeit.')],
    },
  };
  for (const id of domains) {
    views[id].actions = available[id];
    views[id].evidence.push(...state.evidence[id]);
  }
  return { day: monday(state.week), week: state.week, views, weeks: state.weeks, metrics, talks: state.talks,
    conflicts: state.conflicts, development: state.development, projects: state.projects };
}

export function projectQualityTeam(events, { trainingMinutes = 0 } = {}) {
  if (!Array.isArray(events)) throw new TypeError('Teamentscheidungen müssen als Liste vorliegen.');
  if (!Number.isSafeInteger(trainingMinutes) || trainingMinutes < 0) throw new RangeError('Ungültiger Ausbildungsaufwand.');
  const state = initial();
  for (const id of events) {
    const apply = choices(state).handlers.get(id);
    if (!apply) throw new RangeError('Diese Teamentscheidung ist im aktuellen Stand nicht verfügbar.');
    apply();
  }
  return summarize(state, trainingMinutes);
}
