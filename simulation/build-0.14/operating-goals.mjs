const levels = {
  strategic: 'Strategisches Ziel',
  tactical: 'Taktisches Ziel',
  operational: 'Operatives Ziel',
};

const metrics = {
  strategic: {
    'bank-reserve': { label: 'Bankreserve', unit: 'EUR', read: state => state.credit?.shownBankCents ?? state.balances.bank },
    reputation: { label: 'Unternehmensruf', unit: 'Punkte', maximum: 100, read: state => state.reputation },
  },
  tactical: {
    'gross-profit': { label: 'Rohergebnis im bisherigen Betrieb', unit: 'EUR',
      read: state => state.management.metrics.contributionCents },
    'paid-orders': { label: 'Vollständig bezahlte Aufträge insgesamt', unit: 'Aufträge',
      read: state => state.management.metrics.finished },
  },
  operational: {
    'manufacturing-minutes': { label: 'Geleistete Fertigungszeit insgesamt', unit: 'Minuten',
      read: state => state.management.metrics.manufacturingMinutes },
    'open-orders': { label: 'Höchstens so viele offene Aufträge', unit: 'Aufträge', ceiling: true,
      read: state => state.management.metrics.open },
  },
};

const integer = new Intl.NumberFormat('de-DE');
const euros = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const displayDate = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'UTC' });

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function metricFor(level, key) {
  if (!Object.hasOwn(levels, level) || !Object.hasOwn(metrics[level], key)) {
    throw new RangeError('Wähle eine Kennzahl für diese Zielebene.');
  }
  return metrics[level][key];
}

function validateGoal(level, goal) {
  if (goal === null || typeof goal !== 'object' || Array.isArray(goal) ||
      Object.keys(goal).sort().join(',') !== 'dueDate,metric,target') {
    throw new TypeError('Ungültiger Eintrag in den Unternehmenszielen.');
  }
  const { metric, target, dueDate } = goal;
  const specification = metricFor(level, metric);
  if (!Number.isSafeInteger(target) || target < (specification.ceiling ? 0 : 1) ||
      target > (specification.maximum ?? (specification.unit === 'EUR' ? 10000000000 : 10000000))) {
    throw new RangeError('Der Zielwert liegt außerhalb des zulässigen Bereichs.');
  }
  if (!isDate(dueDate)) throw new RangeError('Gib ein gültiges Zieldatum an.');
  return { metric, target, dueDate };
}

export function validateOperatingGoals(goals) {
  if (goals === null || typeof goals !== 'object' || Array.isArray(goals) ||
      ![null, Object.prototype].includes(Object.getPrototypeOf(goals))) {
    throw new TypeError('Die Unternehmensziele müssen nach Zielebenen gespeichert sein.');
  }
  return Object.fromEntries(Object.entries(goals).map(([level, goal]) => [level, validateGoal(level, goal)]));
}

export function applyOperatingGoal(goals, action, today) {
  const current = validateOperatingGoals(goals);
  if (!isDate(today)) throw new RangeError('Das Betriebsdatum ist ungültig.');
  if (!action || !Object.hasOwn(levels, action.level)) throw new RangeError('Wähle eine Zielebene.');
  const { type, level, metric, target, dueDate } = action;
  if (type === 'clear-goal' && Object.keys(action).length === 2) {
    delete current[level];
    return current;
  }
  if (type !== 'set-goal' || Object.keys(action).length !== 5) throw new RangeError('Ungültige Zielaktion.');
  current[level] = validateGoal(level, { metric, target, dueDate });
  if (dueDate < today) throw new RangeError('Das Zieldatum darf nicht vor dem Betriebsdatum liegen.');
  return current;
}

function valueLabel(value, measure) {
  return measure.unit === 'EUR' ? euros.format(value / 100) : integer.format(value) + ' ' + measure.unit;
}

export function operatingGoalProgress(level, goal, projection) {
  const { metric, target, dueDate } = validateGoal(level, goal);
  const specification = metricFor(level, metric);
  const actual = specification.read(projection);
  if (!Number.isFinite(actual)) throw new TypeError('Der Istwert der Kennzahl fehlt.');
  const reached = specification.ceiling ? actual <= target : actual >= target;
  return {
    actual,
    reached,
    deadlinePassed: projection.date > dueDate,
    actualLabel: valueLabel(actual, specification),
    targetLabel: (specification.ceiling ? 'max. ' : 'min. ') + valueLabel(target, specification),
  };
}

function element(tag, label) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  return node;
}

function labeled(text, field) {
  const label = element('label', text + ' ');
  label.append(field);
  return label;
}

function targetFromInput(value, specification) {
  const numeric = value.trim() ? Number(value.replace(',', '.')) : NaN;
  return specification.unit === 'EUR' ? Math.round(numeric * 100) : numeric;
}

export function renderOperatingGoals(container, { goals, projection, onDecision }) {
  const saved = validateOperatingGoals(goals);
  for (const [level, title] of Object.entries(levels)) {
    const form = element('form');
    const fieldset = element('fieldset');
    fieldset.append(element('legend', title));
    const previous = saved[level];
    if (previous) {
      const progress = operatingGoalProgress(level, previous, projection);
      fieldset.append(element('p', 'Ist ' + progress.actualLabel + ' · Ziel ' + progress.targetLabel + ' · Termin ' +
        displayDate.format(new Date(previous.dueDate + 'T00:00:00Z'))));
      fieldset.append(element('p', progress.deadlinePassed ? 'Termin verstrichen. Angezeigt wird der heutige Istwert.' :
        progress.reached ? 'Zielwert derzeit erreicht.' : 'Zielwert noch offen.'));
    }

    const metric = element('select');
    const available = Object.entries(metrics[level]);
    for (const [key, specification] of available) {
      metric.append(Object.assign(element('option', specification.label), { value: key }));
    }
    metric.value = previous?.metric ?? available[0][0];
    const target = Object.assign(element('input'), { type: 'number', required: true });
    const due = Object.assign(element('input'), {
      type: 'date', min: projection.date, required: true, value: previous?.dueDate >= projection.date ? previous.dueDate : '',
    });
    const unit = element('span', 'Zielwert');
    const label = element('label');
    label.append(unit, target);
    function syncMetric() {
      const specification = metricFor(level, metric.value);
      const money = specification.unit === 'EUR';
      unit.textContent = 'Zielwert in ' + specification.unit + ' ';
      target.min = specification.ceiling ? '0' : money ? '0.01' : '1';
      target.max = String(specification.maximum ?? (money ? 100000000 : 10000000));
      target.step = money ? '0.01' : '1';
      target.value = previous?.metric === metric.value ? String(money ? previous.target / 100 : previous.target) : '';
    }
    metric.addEventListener('change', syncMetric);
    syncMetric();

    const message = element('p');
    message.setAttribute('role', 'status');
    const submit = Object.assign(element('button', 'Ziel speichern'), { type: 'submit' });
    const remove = Object.assign(element('button', 'Ziel entfernen'), { type: 'button' });
    async function decide(action) {
      if (submit.disabled) return;
      try {
        applyOperatingGoal(saved, action, projection.date);
        submit.disabled = true;
        remove.disabled = true;
        const saved = await onDecision(action);
        message.textContent = saved === false ? 'Änderung konnte nicht gespeichert werden.' : 'Änderung gespeichert.';
      } catch (error) {
        message.textContent = error.message;
      } finally {
        submit.disabled = false;
        remove.disabled = false;
      }
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const specification = metricFor(level, metric.value);
      void decide({ type: 'set-goal', level, metric: metric.value,
        target: targetFromInput(target.value, specification), dueDate: due.value });
    });
    remove.addEventListener('click', () => void decide({ type: 'clear-goal', level }));
    fieldset.append(labeled('Kennzahl', metric), label, labeled('Zieldatum', due), submit,
      ...(previous ? [remove] : []), message);
    form.append(fieldset);
    container.append(form);
  }
}
