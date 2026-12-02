const profiles = {
  standard: { label: 'Erfahrenes Team', head: 'Nina', successor: 'Oskar', minutes: 480, errors: 3, readback: 20 },
  mixed: { label: 'Gemischtes Team mit neuer Besetzung', head: 'Aylin', successor: 'Noah', minutes: 440, errors: 5, readback: 38 },
};
const fields = ['Fachkompetenz', 'Methodenkompetenz', 'Sozialkompetenz', 'Individualkompetenz'];
const openingSkills = [55, 45, 54, 60];
const targets = [62, 55, 60, 65];
const programs = {
  mentoring: { label: 'Praxismentoring', price: 6000, minutes: 90, days: 2, gains: [7, 10, 4, 3] },
  course: { label: 'Kurs mit Praxisaufgabe', price: 14000, minutes: 150, days: 3, gains: [9, 12, 6, 5] },
};
const panels = ['cooperation', 'talk', 'conflict', 'development', 'project'];
const proof = (id, title, detail) => ({ id, title, detail });
const date = day => new Date(Date.UTC(2027, 0, 4 + day - 1 + 2 * Math.floor((day - 1) / 5))).toISOString().slice(0, 10);
const euro = n => (n / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

function initial() {
  return { day: 1, profile: null, handover: null, talk: { stage: 'idle' }, conflict: { stage: 'idle' },
    development: null, project: { stage: 'idle' }, skills: [...openingSkills], metrics: {
      shiftMinutes: 0, minutesCommitted: 0, errorCases: 0, checkedDocuments: null,
      scheduledOrders: 0, developmentCents: 0, approval: 'offen',
    }, records: Object.fromEntries(panels.map(id => [id, []])) };
}
function record(state, area, id, title, detail) {
  state.records[area].push(proof(id, title, date(state.day) + ' · ' + detail));
}
function actionsFor(state) {
  const available = Object.fromEntries(panels.map(name => [name, []]));
  const handlers = new Map();
  function add(view, id, label, apply) {
    available[view].push({ id, label });
    handlers.set(id, apply);
  }
  add('cooperation', 'advance', 'Nächster Arbeitstag', () => { state.day++; });
  if (!state.handover) {
    for (const [id, profile] of Object.entries(profiles)) if (id !== state.profile) {
      add('cooperation', 'team-' + id, profile.label + ' wählen', () => {
        state.profile = id;
        state.metrics.shiftMinutes = profile.minutes;
        state.metrics.errorCases = profile.errors;
      });
    }
  }
  if (state.profile && !state.handover) {
    const profile = profiles[state.profile];
    for (const mode of ['oral', 'structured']) {
      const structured = mode === 'structured';
      add('cooperation', 'handover-' + mode, structured ? 'Schriftliche Übergabe mit Rückbestätigung' : 'Mündliche Kurzübernahme', () => {
        const duration = structured ? 18 : 8;
        const rework = structured ? 0 : profile.readback;
        const issues = structured ? 1 : profile.errors;
        state.handover = { mode, duration, rework, issues, responsible: profile.head, receiver: profile.successor };
        state.metrics.shiftMinutes = profile.minutes - duration - rework;
        state.metrics.errorCases = issues;
        record(state, 'cooperation', 'V11-UEBERGABE', 'Erste Übergabe verantwortlich übernommen', profile.head +
          ' übergibt, ' + profile.successor + ' bestätigt die Verantwortung. ' + duration + ' min Übergabe, ' +
          rework + ' min Nacharbeit, ' + issues + ' ungeklärte Prüfpunkte, ' + state.metrics.shiftMinutes + ' min verfügbare Schichtzeit.');
      });
    }
  }
  if (state.handover) teamFollowups(state, add);
  return { available, handlers };
}

function teamFollowups(state, add) {
  const talk = state.talk;
  if (talk.stage === 'idle') add('talk', 'observe', 'Beobachtung von vier Aufträgen erfassen', () => {
    talk.stage = 'observed';
    record(state, 'talk', 'V11-BEOB', 'Beobachtungskriterien', 'Bei drei von vier Prüfblättern fehlt der geforderte Vermerk zum Messmittel. Vier Blätter sind die Beobachtungsbasis.');
  });
  if (talk.stage === 'observed') add('talk', 'prepare', 'Gespräch vorbereiten und Soll festlegen', () => {
    talk.stage = 'prepared';
    record(state, 'talk', 'V11-GESP-PLAN', 'Gespräch vorbereitet', 'Ungestörter Termin, belegte Beispiele und Mitarbeiterperspektive. Soll in zwei Arbeitstagen: vier von vier Prüfblättern vollständig.');
  });
  if (talk.stage === 'prepared') {
    for (const kind of ['feedback', 'instruction']) add('talk', 'talk-' + kind,
      kind === 'feedback' ? 'Feedbackgespräch und gemeinsame Checkfrage' : 'Kurze fachliche Anweisung', () => {
        talk.stage = 'agreed';
        talk.kind = kind;
        talk.due = state.day + 2;
        const minutes = kind === 'feedback' ? 22 : 10;
        state.metrics.minutesCommitted += minutes;
        record(state, 'talk', 'V11-GESP-WEG', 'Gesprächsweg vereinbart', (kind === 'feedback' ?
          'Beispiele gemeinsam geklärt, Checkfrage am Arbeitsplatz vereinbart.' :
          'Vermerkpflicht erläutert, der eigene Prüfweg des Mitarbeiters bleibt ungeklärt.') +
          ' · Aufwand ' + minutes + ' min · Follow-up ' + date(talk.due) + '.');
      });
  }
  if (talk.stage === 'agreed' && state.day >= talk.due) add('talk', 'follow-up', 'Soll/Ist der Prüfblätter nachhalten', () => {
    const checked = talk.kind === 'feedback' ? 4 : 3;
    talk.stage = 'reviewed';
    state.metrics.checkedDocuments = checked;
    state.metrics.errorCases = Math.max(0, state.metrics.errorCases - (checked - 1));
    record(state, 'talk', 'V11-GESP-IST', 'Follow-up zu vier neuen Prüfblättern',
      'Soll 4/4, Ist ' + checked + '/4 vollständig. ' + (checked === 4 ? 'Standard beibehalten.' :
        'Eine Lücke bleibt und geht als nächster Klärungspunkt an die Führungskraft.'));
  });

  const conflict = state.conflict;
  if (conflict.stage === 'idle') add('conflict', 'hear', 'Positionen beider Seiten anhören', () => {
    conflict.stage = 'heard';
    record(state, 'conflict', 'V11-INTERESSEN', 'Interessen getrennt erfasst',
      'Montage braucht pünktliche Freigabe zur Kundenzusage. Qualität braucht nachvollziehbare Messwerte vor der Freigabe.');
  });
  if (conflict.stage === 'heard') {
    add('conflict', 'mediate', 'Moderieren und verbindliche Prüfschleife vorschlagen', () => {
      conflict.stage = 'moderated';
      state.metrics.minutesCommitted += 30;
      record(state, 'conflict', 'V11-MODER', 'Vermittlung', 'Gemeinsamer Vorschlag: Reservierter Prüftermin und dokumentierte Freigabe vor Montage.');
    });
    add('conflict', 'direct', 'Weisung für sofortige Priorisierung geben', () => {
      conflict.stage = 'directed';
      state.metrics.minutesCommitted += 10;
      record(state, 'conflict', 'V11-WEISUNG', 'Weisung', 'Eilige Prüfungen zuerst. Gegenseitige Erwartungen und dauerhafte Kapazität bleiben ungeklärt.');
    });
  }
  if (conflict.stage === 'moderated') add('conflict', 'settle', 'Vereinbarung und Verantwortliche festhalten', () => {
    conflict.stage = 'settled';
    state.metrics.scheduledOrders += 2;
    state.metrics.errorCases = Math.max(0, state.metrics.errorCases - 1);
    record(state, 'conflict', 'V11-VEREINB', 'Vereinbarung', 'Qualität meldet Prüfung bis 11 Uhr. Montage übernimmt danach. Zwei Aufträge sind abgestimmt und ein offener Prüfpunkt wurde geschlossen.');
  });
  if (conflict.stage === 'directed') add('conflict', 'escalate', 'Offene Kapazitätsfrage an Werkstattleitung eskalieren', () => {
    conflict.stage = 'escalated';
    state.metrics.scheduledOrders += 1;
    record(state, 'conflict', 'V11-ESK', 'Eskalation', 'Ein eiliger Auftrag ist priorisiert. Der zweite bleibt bis zur Entscheidung der Werkstattleitung offen.');
  });

  if (!state.development) {
    for (const [id, program] of Object.entries(programs)) add('development', 'development-' + id, program.label +
      ' einplanen · ' + euro(program.price) + ' · ' + program.minutes + ' min', () => {
      state.development = { id, due: state.day + program.days, verified: false };
      state.metrics.minutesCommitted += program.minutes;
      state.metrics.developmentCents += program.price;
      record(state, 'development', 'V11-FOERDERPLAN', 'Förderplan freigegeben', program.label + ' · ' +
        euro(program.price) + ' · Kapazität ' + program.minutes + ' min · beobachtbare Praxisaufgabe am ' + date(state.development.due) + '.');
    });
  } else if (!state.development.verified && state.day >= state.development.due) {
    add('development', 'development-verify', 'Beobachtete Praxisaufgabe bewerten', () => {
      state.development.verified = true;
      state.skills = openingSkills.map((value, i) => value + programs[state.development.id].gains[i]);
      record(state, 'development', 'V11-KOMP', 'Kompetenztransfer nach Praxisaufgabe', fields.map((name, i) =>
        name + ' ' + openingSkills[i] + ' → ' + state.skills[i] + ' (Soll ' + targets[i] + ')').join(' · ') + '.');
    });
  }

  const project = state.project;
  if (project.stage === 'idle') add('project', 'agenda', 'Projektgespräch mit Agenda eröffnen', () => {
    project.stage = 'agenda';
    record(state, 'project', 'V11-AGENDA', 'Agenda', 'Ziel Bearbeitungsstabilität. Reihenfolge: Fehlerbild, zwei Alternativen, Kriterien, Verantwortung, Entscheidung.');
  });
  if (project.stage === 'agenda') add('project', 'compare', 'Arbeitsprobe und Vollumstellung vergleichen', () => {
    project.stage = 'compared';
    record(state, 'project', 'V11-ALT', 'Handlungsalternativen', 'Arbeitsprobe: 40 min Teamaufwand und begrenztes Risiko. Vollumstellung: 85 min, Umrüstung und größere Rückfallkosten.');
  });
  if (project.stage === 'compared') add('project', 'minutes', 'Entscheidung und Aufgaben protokollieren', () => {
    project.stage = 'recorded';
    record(state, 'project', 'V11-PROT', 'Protokoll', 'Arbeitsprobe empfohlen. Werkstattleitung verantwortet Freigabe. Qualität benennt Messwert. Team dokumentiert Rückfallmöglichkeit.');
  });
  if (project.stage === 'recorded') {
    add('project', 'present-board', 'Freigabevorlage mit Kosten, Risiko und Messplan vorstellen', () => {
      project.stage = 'approved';
      state.metrics.approval = 'Pilot freigegeben';
      record(state, 'project', 'V11-PRAES', 'Freigabe an Werkstattleitung', 'Adressatengerecht: Auswirkung, Kosten, Grenze und Rückfall. Pilot ist freigegeben.');
    });
    add('project', 'present-team', 'Arbeitsdemonstration der Einzelschritte vorstellen', () => {
      project.stage = 'revise';
      state.metrics.approval = 'Kostenklärung erforderlich';
      record(state, 'project', 'V11-PRAES', 'Rückfrage aus Freigaberunde', 'Die Teamdemonstration erklärt Arbeitsschritte. Freigabestelle braucht noch Kosten, Risiken und Entscheidung.');
    });
  }
  if (project.stage === 'approved' || project.stage === 'revise') {
    const approved = project.stage === 'approved';
    add('project', 'project-execute', approved ? 'Freigegebenen Pilot starten' : 'Freigabeunterlagen nacharbeiten', () => {
      project.stage = approved ? 'running' : 'resubmitted';
      state.metrics.minutesCommitted += approved ? 40 : 25;
      if (approved) {
        state.metrics.errorCases = Math.max(0, state.metrics.errorCases - 1);
        state.metrics.scheduledOrders++;
      }
      record(state, 'project', 'V11-PROJ-FOLGE', approved ? 'Pilot angelaufen' : 'Unterlagen nachgereicht',
        approved ? '40 min Pilot. Erster Auftrag eingeplant und ein Prüfpunkt geschlossen.' :
          '25 min Nacharbeit. Fertigungsfreigabe bleibt bis zur Entscheidung offen.');
    });
  }
}

function projection(state, trainingMinutes) {
  const { available } = actionsFor(state);
  const views = {
    cooperation: { title: 'Zusammenarbeit und Übergabe', summary: [
      'Erfahrenes Team: 480 min Schichtkapazität, drei offene Prüfpunkte. Gemischtes Team: 440 min und fünf offene Prüfpunkte.',
      state.profile ? 'Gewählt: ' + profiles[state.profile].label : 'Wähle die Besetzung für die erste Schicht.',
      'Verfügbare Schichtzeit seit Übergabe: ' + state.metrics.shiftMinutes + ' min · offene Prüfpunkte: ' + state.metrics.errorCases +
        ' · zusätzlicher Aufwand im Spielverlauf: ' + state.metrics.minutesCommitted + ' min. Ausbildung: ' + trainingMinutes + ' min.',
    ], evidence: [proof('V11-COOP', 'Übergaberegel', 'Die abgebende Person dokumentiert den Auftrag, die übernehmende Person bestätigt den Empfang. Schriftliche Rückbestätigung belegt mehr Übergabezeit und weniger Nacharbeit.')] },
    talk: { title: 'Gespräch und Follow-up', summary: [
      'Mitarbeitergespräch zum Messmittel-Vermerk. Ausgang 1/4 vollständige Prüfblätter. Lernziel 4/4.',
      state.talk.due ? 'Follow-up ab ' + date(state.talk.due) + '.' : 'Beobachtung und Soll vor der Gesprächswahl vorbereiten.',
      state.metrics.checkedDocuments === null ? 'Es gibt noch keinen erhobenen Ist-Wert.' :
        'Beobachtetes Ist: ' + state.metrics.checkedDocuments + '/4 vollständige Prüfblätter.',
    ], evidence: [proof('V11-TALK', 'Beobachtung und überprüfbares Ziel', 'Vier Prüfblätter, davon eines vollständig. Im Follow-up werden vier neue Prüfblätter nach denselben Kriterien geprüft.')] },
    conflict: { title: 'Konflikt Interessen und Vereinbarung', summary: [
      'Montage schützt den Kundentermin. Qualität schützt die Prüfung vor Freigabe.',
      'Eingeplante Aufträge ' + state.metrics.scheduledOrders + ' · offene Prüfpunkte ' + state.metrics.errorCases + '.',
    ], evidence: [proof('V11-CONFLICT', 'Interessen und Entscheidungsraum', 'Moderation klärt Prüftermin und Verantwortliche. Eine Weisung setzt kurzfristig Priorität und kann einen ungeklärten Engpass zur Eskalation weitergeben.')] },
    development: { title: 'Mitarbeitendenförderung', summary: [
      ...fields.map((field, index) => field + ' · Ausgang ' + openingSkills[index] + ' · Ziel ' + targets[index] + ' · Ist ' + state.skills[index]),
      'Entwicklungsbudget beansprucht: ' + euro(state.metrics.developmentCents) + '.',
      ...(state.development?.due ? ['Praxisnachweis ab ' + date(state.development.due) + '.'] : []),
    ], evidence: [proof('V11-DEV', 'Sollwerte und Transfer', 'Zeit und Kosten werden bei Einplanung belastet. Kompetenz steigt erst nach beobachteter Praxisaufgabe und dokumentiertem Nachweis.')] },
    project: { title: 'Projektmoderation und Präsentation', summary: [
      'Arbeitsprobe oder Vollumstellung vorbereiten. Festgehaltene Freigabe: ' + state.metrics.approval + '.',
    ], evidence: [proof('V11-PROJ', 'Vorlage nach Empfängerkreis auswählen', 'Das Team braucht eine Arbeitsdemonstration. Die freigebende Leitung braucht auch Nutzen, Kosten, Risiken und Rückfalloption.')] },
  };
  for (const name of panels) {
    views[name].actions = available[name];
    views[name].evidence.push(...state.records[name]);
  }
  return { day: date(state.day), dayNumber: state.day, views, metrics: { ...state.metrics, trainingMinutes, totalMinutesCommitted: state.metrics.minutesCommitted + trainingMinutes }, profile: state.profile,
    handover: state.handover, talk: state.talk, conflict: state.conflict, skills: state.skills,
    development: state.development, project: state.project };
}

export function projectTeam(events, { trainingMinutes = 0 } = {}) {
  if (!Array.isArray(events)) throw new TypeError('Teamentscheidungen müssen als Liste vorliegen.');
  if (!Number.isSafeInteger(trainingMinutes) || trainingMinutes < 0) throw new RangeError('Ungültiger Ausbildungsaufwand.');
  const state = initial();
  for (const event of events) {
    const apply = actionsFor(state).handlers.get(event);
    if (!apply) throw new RangeError('Diese Teamentscheidung ist im aktuellen Stand nicht verfügbar.');
    apply();
  }
  return projection(state, trainingMinutes);
}
