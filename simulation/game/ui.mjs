import { FACILITIES } from '../operations/facility-catalog.js';
import { getV3SupplierScenarioQuotes } from '../operations/v3-product-lifecycle.js';
import { measureProfiles, weighMeasures } from './measure-selection.mjs';
import { EQUIPMENT_GROUPS } from '../operations/equipment.js';
import { toolBookValue, workplaceEquipment } from './workplace-tools.mjs';
import { LEGAL_FORM_CASES, LEGAL_FORM_QUALITY_CASES } from '../management/legal-forms.mjs';
import { compareMarketingCampaigns, compareMachineFinancing, compareMachineRent, comparePurchaseRepresentation, projectRun, exportRun, importRun,
  garageStart, ownerPrivateBalanceCents } from './run.mjs';
import { renderEconomicHistory } from '../app/economic-history.mjs';
import { estimatePurchase } from '../app/investment-plan.mjs';
import { renderOperatingGoals } from '../app/operating-goals.mjs';
import { campaignCostCents } from './environment.mjs';
import { catalog, catalogAreas } from '../learning/catalog.mjs';
import { stockValuationNotice } from './ledger.mjs';
import { extendedPaymentTermDays, paymentTermDays, taxCents, isoDay } from './profile.mjs';
import { compactMill, compactMillLease } from './machine-asset.mjs';
import { assessFormationCapital } from './formation-capital.mjs';
import { transferEvidence } from './m3-transfer.mjs';
import { formationPrivateOpeningCents } from './formation-record.mjs';
import { guidedCases, guidedRecommendation } from './guided-learning.mjs';
import { canPlanWorkInstruction, canReportPlateInspectionOutage, planningWorkdays, reusableWorkInstruction,
  previewStockQuotes, stockMaterialChoices } from './operations.mjs';

const swissFranc = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'CHF' });

const sections = { dashboard: 'Übersicht', mail: 'Postfach', purchasing: 'Beschaffung', orders: 'Aufträge', workshop: 'Werkstatt', inventory: 'Lager',
  personnel: 'Personal', management: 'Betriebsführung', products: 'Produkte', finance: 'Finanzen', market: 'Unternehmensumfeld',
  learning: 'Lernen', examination: 'Prüfungsübung', storage: 'Spielstand' };
const internalSections = { ...sections, location: 'Standorte', learning: 'Lernen und Prüfung' };
delete internalSections.examination;
delete internalSections.storage;
const nav = document.getElementById('workshopNav');
const body = document.getElementById('viewBody');
const status = document.getElementById('workshopStatus');
const heading = document.getElementById('viewTitle');
const dayLabel = document.getElementById('workday');
let history = [garageStart];
let state = projectRun(history);
let drafts = new Map();
let busy = false;
let internalSession;
let visibleMarkets = 'all';

export function connectWorkshop(session, events, projection) {
  internalSession = session;
  history = events;
  state = projection;
  drafts.clear();
  renderNavigation();
  status.textContent = '';
  render();
}

export function workshopIsBusy() {
  return busy;
}

export function workshopSaveEvents() {
  return [...history, ...examDraftEvents()];
}

function element(tag, label) {
  const result = document.createElement(tag);
  if (label !== undefined) result.textContent = internalSession?.displayText(label) ?? label;
  return result;
}
function link(label, route) {
  return Object.assign(element('a', label), { href: '#' + route });
}
function button(label, fn) {
  const b = element('button', label);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
function renderDirectApproachReviews() {
  for (const review of state.marketing.reviews ?? []) {
    const section = panel('Lernrückblick · Direktansprache');
    section.append(element('p', 'Wirkung vom ' + review.start + ' bis ' + review.end + ' · ' +
      review.minutes + ' Minuten · ' + amount(review.costCents)));
    if (!review.available) {
      section.append(element('p', 'Der Rückblick öffnet sich nach dem letzten Wirkungstag.'));
      continue;
    }
    section.append(element('p', 'Kaufanfragen im Wirkungszeitraum: ' + review.requestIds.length +
      ' · Davon zusätzlich: ' + review.additional + ' · Zuschläge bis zum Ende: ' + review.acceptedIds.length));
    if (review.additionalIds.length) {
      section.append(element('p', 'Zusätzliche Kaufanfragen: ' + review.additionalIds.join(', ')));
    }
    section.append(element('p', review.question));
    if (review.answer === undefined) {
      for (const [option, label] of review.options.entries()) {
        section.append(button(label, () => apply('marketing', {
          type: 'answer-direct-approach', campaignId: review.campaignId, option,
        })));
      }
    } else {
      section.append(element('p', 'Deine Antwort: ' + review.options[review.answer]),
        element('p', review.feedback), element('p', review.explanation));
      if (!review.acceptedIds.length) section.append(element('p', 'Bis zum Ende des Wirkungszeitraums steht den ' +
        amount(review.costCents) + ' Aufwand kein Deckungsbeitrag aus gewonnenen Aufträgen gegenüber.'));
    }
  }
}

function renderDirectApproach() {
  const { plan, previews } = state.directApproach;
  const section = panel('Regionale B2B-Direktansprache');
  const describe = row => amount(row.budgetCents) + ' · ' + row.minutes + ' Minuten · ' +
    'Kaufanfragen: +' + row.uplift + ' Punkte auf die Anfragechance vom ' +
    isoDay(row.startDay) + ' bis ' + isoDay(row.endDay);
  const name = row => state.operations.employees.find(person => person.id === row.assignment.employeeId).name;
  function showCapacity(row) {
    const { capacity, worked, booked, availableMinutes } = row.assignment;
    const remaining = availableMinutes - row.minutes;
    section.append(element('p', 'Heute: ' + capacity + ' Minuten Kapazität · andere Arbeit: ' + worked +
      ' Minuten erledigt, ' + booked + ' Minuten eingeplant · Marketing: ' + row.minutes + ' Minuten'));
    section.append(element('p', remaining < 0 ? 'Es fehlen ' + (-remaining) + ' Minuten. Verschiebe die Kampagne.' :
      'Nach der Kampagne bleiben ' + remaining + ' Minuten für weitere Aufgaben.'));
  }
  if (plan) {
    section.append(element('p', 'Geplant für heute · ' + name(plan) + ' · ' + describe(plan)),
      element('p', 'Die Planung allein verbraucht weder Arbeitszeit noch Geld.'));
    const current = state.directApproach.current;
    showCapacity(current);
    const budget = Object.assign(element('input'), { type: 'number', min: String(plan.minBudgetCents / 100),
      max: String(plan.maxBudgetCents / 100), step: '0.01', value: String(plan.budgetCents / 100) });
    const label = element('label', 'Budget in € (' + amount(plan.minBudgetCents) + ' bis ' + amount(plan.maxBudgetCents) + ') ');
    label.append(budget);
    const adjust = button('Budget übernehmen', () => apply('marketing', {
      type: 'adjust-direct-approach', budgetCents: budget.validity?.valid === false ? 0 : Math.round(Number(budget.value) * 100),
    }));
    const execute = button('Direktansprache ausführen und buchen', () =>
      apply('marketing', { type: 'execute-direct-approach' }));
    budget.addEventListener('input', () => {
      execute.disabled = Number(budget.value) * 100 !== plan.budgetCents;
    });
    section.append(label, adjust, button('Planung zurücknehmen', () =>
      apply('marketing', { type: 'cancel-direct-approach' })));
    if (current.blocked) section.append(element('p', current.blocked));
    else if (state.balances.bank < plan.budgetCents) section.append(element('p', 'Das Bankguthaben reicht nicht aus.'));
    else section.append(execute);
    return;
  }
  section.append(element('p', 'Wähle die zuständige Person. Die Planung gilt für den heutigen Arbeitstag.'));
  for (const row of previews) {
    const employeeId = row.assignment.employeeId;
    section.append(element('p', name(row) + ' · ' + row.assignment.availableMinutes + ' Minuten frei · ' + describe(row)));
    showCapacity(row);
    if (row.blocked) {
      section.append(element('p', row.blocked));
      continue;
    }
    const result = element('section');
    result.setAttribute('aria-live', 'polite');
    section.append(button('Kampagnen für ' + name(row) + ' vergleichen', () => {
      try {
        const { start, end, baseline, variants } = compareMarketingCampaigns(history, employeeId);
        const counts = value => value.purchase + ' Kaufanfragen · ' + value.work + ' Werkanfragen';
        result.replaceChildren(element('p', 'Vergleich ' + start + ' bis ' + end +
          ' · Nur Tageswechsel, ohne weitere Entscheidungen. Dein Spielstand bleibt unverändert.'),
          element('p', 'Ohne Kampagne · ' + counts(baseline)));
        for (const variant of variants) {
          result.append(element('h4', variant.title), element('p', amount(variant.costCents) + ' · ' +
            variant.minutes + ' Minuten · Wirkung bis ' + variant.end),
          element('p', counts(variant.inquiries) + ' · Zusätzlich insgesamt: ' + variant.additional +
            ' · Bank am Ende: ' + amount(variant.bankCents)));
        }
      } catch (error) {
        result.replaceChildren(element('p', error.message));
      }
    }), result);
    section.append(button('Direktansprache mit ' + name(row) + ' planen', () =>
      apply('marketing', { type: 'plan-direct-approach', employeeId, budgetCents: row.budgetCents })));
  }
}

function panel(title) {
  const p = element('article');
  p.className = 'card panel v7-card';
  p.append(element('h3', title));
  body.append(p);
  return p;
}
function group() {
  const g = element('div');
  g.className = 'v7-actions';
  return g;
}
function examDraftEvents() {
  return state.exam.tasks.filter(task => drafts.has(task.id) &&
    drafts.get(task.id).trim() !== String(task.value ?? '')).map(task => {
    const raw = drafts.get(task.id).trim();
    if (!raw) throw new Error('Ein bearbeitetes Antwortfeld ist leer. Trage einen Wert ein oder stelle die vorherige Antwort wieder her.');
    return { domain: 'exam', action: { type: 'answer', id: task.id, value: task.kind === 'numeric' ? Number(raw.replace(',', '.')) : raw } };
  });
}
function apply(domain, action) {
  if (busy) return false;
  try {
    const examClose = domain === 'exam' && (action.type === 'submit' || action.type === 'tick' && action.minutes === state.exam.remainingMinutes);
    const next = [...history, ...(examClose ? examDraftEvents() : []), { domain, action }];
    const candidate = projectRun(next);
    const complete = () => {
      history = next;
      state = candidate;
      if (examClose || domain === 'exam' && action.type === 'restart-attempt') drafts.clear();
      status.textContent = internalSession ? 'Vorgang gespeichert.' : 'Vorgang erfasst.';
      render();
    };
    if (!internalSession) {
      complete();
      return true;
    }
    busy = true;
    status.textContent = 'Spielstand wird gespeichert …';
    return internalSession.persist(next, candidate).then(() => {
      complete();
      return true;
    }).catch(error => {
      status.textContent = 'Vorgang nicht übernommen. ' + error.message;
      return false;
    }).finally(() => { busy = false; });
  } catch (error) {
    status.textContent = error.message;
    return false;
  }
}
function controls(p, domain, actions, resolve = action => action.event ?? action.id) {
  const g = group();
  for (const action of actions) g.append(button(action.label, () => apply(domain, resolve(action))));
  p.append(g);
}
function paymentTerms() {
  return select('Zahlungsziel', [['standard', paymentTermDays + ' Kalendertage'],
    ['extended', extendedPaymentTermDays + ' Kalendertage'], ['prepaid', 'Vorkasse']]);
}

function termSuffix(field) {
  return ['extended', 'prepaid'].includes(field?.value) ? '-' + field.value : '';
}

function appendSummary(p, lines) {
  for (const line of lines ?? []) p.append(element('p', line));
}
function appendEvidence(p, rows) {
  for (const row of rows ?? []) {
    const item = element('section');
    item.id = 'proof-' + row.id;
    item.append(element('h4', row.title ?? row.id), element('p', row.detail));
    if (row.kind === 'purchase-receipt' && row.documentId) item.append(link('Zum Wareneingang', 'inventory:' + row.documentId));
    if (row.kind === 'production-cost' && row.documentId) item.append(link('Zur Materialentnahme', 'inventory:' + row.documentId));
    p.append(item);
  }
}
function navigationForOrder(orderId) {
  const links = group();
  for (const route of ['orders', 'workshop', 'finance', 'learning']) links.append(link(sections[route], route + ':' + orderId));
  return links;
}

const orderStatus = {
  'not-transferred': 'Beim Einzelunternehmen verblieben · Bearbeitung gesperrt',
  'shipping-planned': 'Versand eingeplant', 'market-review': 'Kunde prüft das Angebot', rejected: 'Kunde hat das Angebot abgelehnt',
  request: 'Anfrage offen', offered: 'Angebot versandt', negotiating: 'Kundenantwort ausstehend', counteroffered: 'Gegenangebot erhalten',
  contract: 'Vertrag geschlossen', manufactured: 'Fertigung abgeschlossen', inspected: 'Qualität freigegeben',
  'licensed-stock': 'Maßgeprüfter Lizenzbestand',
  'finished-goods-received': 'Fertigware eingegangen · Prüfung offen',
  'replacement-delivered': 'Ersatzlieferung zugestellt',
  shipped: 'Versandt', delivered: 'Zugestellt', 'accepted-work': 'Durch Besteller abgenommen',
  invoice: 'Rechnung gestellt', paid: 'Vollständig bezahlt', expired: 'Angebot abgelaufen', defaulted: 'Forderung endgültig ausgefallen', cancelled: 'Vertrag storniert',
};
const journalTitles = {
  'license-grant-invoice': 'Lizenzverkauf in Rechnung gestellt',
  'license-grant-payment': 'Lizenzvergütung erhalten',
  opening: 'Eröffnungsbuchung', 'purchase-receipt': 'Wareneingang', 'supplier-invoice': 'Lieferantenrechnung',
  'supplier-payment': 'Lieferantenzahlung', 'production-cost': 'Herstellkosten', 'manufacturing-adjustment': 'Herstellkostenumbuchung', 'customer-invoice': 'Kundenrechnung',
  'owner-draw': 'Privatentnahme', 'license-invoice': 'Lizenzrechnung', 'customer-payment': 'Kundenzahlung', 'customer-prepayment': 'Kundenvorauszahlung', 'supplier-prepayment': 'Lieferantenvorauszahlung', 'tax-payment': 'SimTAX-Abführung', 'vat-payment': 'Umsatzsteuerabführung', 'vat-refund-approval': 'Zustimmung zur Erstattung', 'vat-refund': 'Vorsteuererstattung', 'operating-cost': 'Betriebskosten', 'operating-payment': 'Betriebskosten bezahlt', 'taxable-performance': 'Ausgeführte Leistung', 'customer-final-default': 'Forderungsausfall', 'customer-write-off': 'Belegter Forderungsausfall', 'customer-recovery': 'Zahlung auf abgeschriebene Forderung', 'customer-part-payment': 'Zahlung auf Restforderung',
  'export-invoice': 'CHF-Ausfuhrrechnung', 'export-payment': 'CHF-Zahlung und EUR-Bankgutschrift',
  'credit-draw': 'Manueller Dispoabruf', 'credit-repayment': 'Automatische Rückführung',
  'machine-purchase': 'Maschinenkauf', 'machine-installment': 'CNC-Rate', 'machine-early-payoff': 'CNC-Restschuld abgelöst', 'machine-depreciation': 'Maschinenabschreibung',
  'credit-interest-charge': 'Dispozins', 'credit-interest-credit': 'Dispozinsgutschrift', 'marketing-expense': 'Werbeaufwand',
};
function renderOperations(route, ref) {
  const ops = state.operations;
  if ((internalSession ? route === 'location' : route === 'workshop' && !ref) &&
      ops.premises && history[0]?.action === garageStart.action) {
    const sites = panel('Standorte in München und Umland');
    const filter = select('Angebotsart', [['all', 'Alle Standorte'], ['rent', 'Mieten'], ['purchase', 'Kaufen']]);
    filter.field.value = visibleMarkets;
    const chosen = select('Standort wählen', []);
    chosen.field.id = 'siteChoice';
    const sort = select('Sortieren nach', [['default', 'Kartenreihenfolge'],
      ['area-asc', 'Werkstattfläche · kleinste zuerst'], ['area-desc', 'Werkstattfläche · größte zuerst'],
      ['price-asc', 'Preis · günstigste zuerst'], ['price-desc', 'Preis · teuerste zuerst']]);
    sort.field.id = 'siteSort';
    function threshold(id, title) {
      const label = element('label', title);
      const field = Object.assign(element('input'), { id, type: 'number', min: '0', placeholder: 'Beliebig' });
      label.append(field);
      return { label, field };
    }
    const area = threshold('siteMinArea', 'Werkstattfläche ab (m²)');
    const price = threshold('siteMaxPrice', 'Preis bis (€)');
    const hits = element('p');
    hits.setAttribute('role', 'status');
    const isRental = site => site.tenureOptions.includes('rent');
    const sitePrice = site => isRental(site) ? site.rent : site.purchasePrice;
    const detail = element('section');
    function showSite() {
      const site = FACILITIES.find(item => item.id === chosen.field.value) ?? filteredSites()[0];
      const rental = site.tenureOptions.includes('rent');
      detail.replaceChildren(element('p', site.name + ' · Werkstatt ' + site.workshop + ' m² · Lager ' + site.warehouse + ' m²'),
        element('p', (rental ? 'Monatsmiete ' + amount(site.rent * 100) : 'Kaufpreis im Standortvergleich ' + amount(site.purchasePrice * 100)) +
          ' · Nachfragefaktor relativ zur Altstadt ' +
          Math.round(100 * site.demandMultiplier / FACILITIES[0].demandMultiplier) + ' %'));
      if (internalSession) detail.append(element('p', 'Lager und Logistik · ' + site.warehouse +
        ' m² Lagerfläche · ' + site.machineCapacity + ' Maschinenplätze.'));
      if (site.id === state.propertyPurchase?.terms.facilityId) detail.append(link('Werkstattkauf und Finanzierung',
        internalSession ? 'location:standortkauf' : 'finance:standortkauf'));
      else if (internalSession && !rental) detail.append(element('p', 'Kaufpreis im Vergleich verfügbar. Für diesen Standort gibt es noch keinen Kaufvertrag.'));
      if (rental && site.name !== ops.premises.name && !ops.premises.pendingMove) {
        if (state.propertyPurchase?.moveBlocked) {
          detail.append(element('p', 'Standortwechsel erst nach Eigentumsumschreibung und vollständiger Tilgung möglich.'));
        } else {
          detail.append(button('Mietwechsel zum nächsten Monatsbeginn vereinbaren',
            () => apply('operations', 'machine-rent-' + site.id)));
        }
      }
    }
    const map = element('details');
    map.append(element('summary', 'Schematische Standortkarte'));
    map.open = Boolean(internalSession);
    const mapView = element('div');
    mapView.setAttribute('aria-label', 'Schematische Lage in München und Umland');
    Object.assign(mapView.style ?? {}, { display: 'block', position: 'relative', height: '16rem', background: 'var(--surface, #edf2e8)' });
    function filteredSites() {
      if (!internalSession) return FACILITIES;
      const minArea = area.field.valueAsNumber;
      const maxPrice = price.field.valueAsNumber;
      const points = FACILITIES.filter(site =>
        (visibleMarkets === 'all' || site.tenureOptions.includes(visibleMarkets)) &&
        (!Number.isFinite(minArea) || site.workshop >= minArea) &&
        (!Number.isFinite(maxPrice) || sitePrice(site) <= maxPrice));
      const [criterion, direction] = sort.field.value.split('-');
      if (criterion === 'default') return points;
      const value = criterion === 'area' ? site => site.workshop : sitePrice;
      return points.sort((a, b) => {
        if (criterion === 'price' && isRental(a) !== isRental(b)) return isRental(a) ? -1 : 1;
        return (value(a) - value(b)) * (direction === 'desc' ? -1 : 1);
      });
    }
    function renderSites(preselected) {
      const points = filteredSites();
      chosen.field.replaceChildren(...points.map(site => {
        const info = internalSession ? ' · ' + site.workshop + ' m² · ' + amount(sitePrice(site) * 100) +
          (isRental(site) ? '/Monat' : ' Kaufpreis') : '';
        const option = Object.assign(element('option', site.name + ' · ' + site.area + info), { value: site.id });
        option.setAttribute('data-area', site.workshop);
        option.setAttribute('data-price', sitePrice(site));
        return option;
      }));
      mapView.replaceChildren();
      chosen.field.disabled = !points.length;
      hits.textContent = points.length ? points.length + ' Treffer' +
        (visibleMarkets === 'all' && sort.field.value.startsWith('price') ? ' · Monatsmieten und Kaufpreise getrennt sortiert' : '') :
        'Keine passenden Standorte. Passe die Filter an.';
      if (!points.length) {
        detail.replaceChildren();
        return;
      }
      chosen.field.value = points.find(site => site.id === preselected)?.id ?? points[0].id;
      for (const site of points) {
        const point = button(internalSession ? site.id.split('-')[1] : site.place,
          () => { chosen.field.value = site.id; showSite(); });
        point.setAttribute('aria-label', site.name);
        point.title = site.name;
        Object.assign(point.style ?? {}, { position: 'absolute', top: site.y + '%',
          left: Math.min(91, site.x) + '%', fontSize: '0.72rem', padding: '0.12rem' });
        mapView.append(point);
      }
      showSite();
    }
    map.append(mapView);
    chosen.field.addEventListener('change', showSite);
    filter.field.addEventListener('change', () => { visibleMarkets = filter.field.value; renderSites(); });
    if (internalSession) {
      sort.field.addEventListener('change', () => renderSites());
      for (const limit of [area.field, price.field]) limit.addEventListener('input', () => renderSites());
      const reset = button('Filter zurücksetzen', () => {
        visibleMarkets = filter.field.value = 'all';
        sort.field.value = 'default';
        area.field.value = price.field.value = '';
        renderSites();
      });
      sites.append(filter.tag, area.label, price.label, sort.tag, reset, hits);
    }
    sites.append(chosen.tag, map, detail);
    renderSites(ref === 'standortkauf' ? state.propertyPurchase?.terms.facilityId : undefined);
    if (internalSession && ref === 'standortkauf') renderPropertyPurchase();
  }
  if ((internalSession ? route === 'products' : route === 'workshop') && !ref && state.manufacturingLicense) {
    const licensing = panel('Fertigungslizenz');
    const ownRight = state.ownRightOffer;
    if (ownRight) {
      const { terms, status, contract, invoice, payment } = ownRight;
      const grant = panel(internalSession ? 'Eigenes Herstellungsrecht vergeben' : 'Eigenes Herstellungsrecht · V7-Fall');
      appendSummary(grant, [terms.item + ' · ' + terms.area + ' · ' + terms.licensee,
        'Einfaches Nutzungsrecht für höchstens ' + terms.maxUnits + ' Stück · ' + amount(terms.feeCents) + ' Modellvergütung netto',
        terms.quality, 'Inländischer Modellvertrag. Die Vergütung wird nach Ablauf der Nutzungszeit in Rechnung gestellt.']);
      if (status === 'available') grant.append(button('Modellangebot unterbreiten',
        () => apply('manufacturing-license-grant', 'offer')));
      if (status === 'offered') {
        grant.append(element('p', 'Angebot befristet bis einschließlich ' + isoDay(ownRight.validThroughDay)));
        grant.append(button('Annahme durch Wellenbau Süd erfassen',
          () => apply('manufacturing-license-grant', 'accept')));
      }
      if (status === 'expired') grant.append(element('p', 'Angebot abgelaufen'));
      if (contract) grant.append(element('p', contract.id + ' · Nutzung von ' + isoDay(contract.firstDay) +
        ' bis ' + isoDay(contract.lastDay)));
      if (invoice) {
        grant.append(link('Lizenzrechnung ' + invoice.documentId, 'finance:' + contract.id),
          element('p', amount(invoice.netCents) + ' netto, ' + amount(invoice.taxCents) + ' Umsatzsteuer, ' +
            amount(invoice.grossCents) + ' brutto · fällig ' + isoDay(invoice.dueDay)));
        if (payment) grant.append(element('p', 'Zahlungseingang ' + isoDay(payment.day)));
        else grant.append(button('Vollständigen Lizenzeingang erfassen',
          () => apply('manufacturing-license-grant', 'receive-payment')));
      }
    }
    const { contract, quote, payableId, remainingUnits, completedUnits, licenseExpenseCents } = state.manufacturingLicense;
    if (contract) {
      appendSummary(licensing, [contract.item + ' · ' + contract.area + ' · bis ' + isoDay(contract.lastDay),
        state.day > contract.lastDay ? 'Fertigungsrecht abgelaufen · ' + remainingUnits + ' Stück ungenutzt' :
          remainingUnits + ' von ' + contract.maxUnits + ' Stück verbleiben im Lizenzumfang']);
      licensing.append(link('Zur Lizenzrechnung', 'finance:' + payableId));
      if (completedUnits > 0) licensing.append(element('p', amount(licenseExpenseCents) +
        ' gebuchter Lizenzaufwand für ' + completedUnits + ' gefertigte Stück · rechnerisch ' +
        amount(Math.round(licenseExpenseCents / completedUnits)) + ' je Stück in der Auswertung.'));
      const quantities = state.actions.operations.filter(row => row.id.startsWith('manufacturer-license-lot:'));
      if (quantities.length) {
        const choice = select('Losgröße', quantities.map(row => [row.id, row.label]));
        licensing.append(choice.tag, button('Lizenzlos einplanen', () => apply('operations', choice.field.value)));
      }
    } else if (quote) {
      appendSummary(licensing, [quote.item + ' · ' + quote.area + ' · bis zu ' + quote.maxUnits + ' Stück',
        isoDay(quote.firstDay) + ' bis ' + isoDay(quote.lastDay) + ' · ' + amount(quote.feeCents) +
          ' netto · ' + amount(quote.feeCents + taxCents(quote.feeCents)) + ' brutto']);
      licensing.append(button('Fertigungslizenz annehmen', () => apply('manufacturing-license', 'accept')));
    } else {
      licensing.append(element('p', 'Dieses Angebot ist wieder verfügbar, sobald sieben Tage im selben Buchungsmonat möglich sind.'));
    }
  }
  if (route === 'orders' && !ref && state.swissExportAvailable) {
    panel('Auslandsvertrieb').append(button('Schweizer Kundenanfrage anfordern', () => apply('swiss-export', 'request')));
  }
  if (route === 'orders' || route === 'workshop') {
    for (const order of ops.orders.filter(row => ref ? row.id === ref : !['expired', 'rejected'].includes(row.status))) {
      const row = panel(order.id + ' · ' + (order.replacementOf ? 'Ersatzlieferung' : order.internalLicenseLot ? 'Lizenzlos' :
        order.kind === 'werk' ? 'Werkauftrag' : 'Kaufauftrag'));
      row.id = 'proof-' + order.id;
      const product = ops.products.find(item => item.id === order.productId) ??
        (order.productId === 'bracket' ? ops.bracketProject?.concept : undefined);
      appendSummary(row, [orderStatus[order.status] ?? order.status,
        ...(order.transferStatus === 'transferred' ? ['Vertragspartner seit ' + isoDay(state.businessTransfer.day) +
          ' · ' + state.formation.firm + ' · ursprünglich Einzelunternehmen'] : []),
        ...(product ? [product.name] : []),
        ...(order.requestDeadline ? [order.customer + ' · ' + order.size + ' · Anfragefrist bis ' + isoDay(order.requestDeadline)] : []),
        ...(order.customerRelation === undefined ? [] : ['Kundenbeziehung zum Zeitpunkt der Anfrage ' + order.customerRelation + '/100']),
        ...(order.offer && !order.replacementOf && !order.internalLicenseLot ? ['Angebot ' + order.offer.id + ' · ' + order.offer.units + ' Stück · ' + (order.offer.currency === 'CHF' ? swissFranc.format(order.offer.netCents / 100) : amount(order.offer.netCents)) +
          (order.offer.paymentMode === 'prepaid' ? ' · Vorkasse mit Abbruchfrist von ' + order.offer.cancellationAfterDays + ' Tagen' :
          ' · Zahlungsziel ' + (order.offer.paymentTermDays ?? paymentTermDays) + ' Kalendertage')] : []),
        ...(order.offer?.deliveryDueDay === undefined ? [] : [
          (order.contractId ? 'Verbindlicher Liefertermin ' : 'Angebotener Liefertermin ') + isoDay(order.offer.deliveryDueDay),
          ...(order.deliveredDay === undefined ? [] : ['Tatsächliche Zustellung ' + isoDay(order.deliveredDay) +
            (order.deliveryOnTime ? ' · fristgerecht' : ' · verspätet')]),
        ]),
        ...(order.offer?.serviceScope ? [order.offer.serviceScope] : []),
        ...(order.contractId ? ['Vertrag ' + order.contractId + ' · Produktfassung ' + order.spec.revision] : []),
        ...(order.customerPrepayment ? [order.customerPrepayment.id + (order.customerPrepayment.paidDay === undefined ?
          (order.customerPrepayment.cancelledDay === undefined ? ' · Vorkasse offen bis ' + isoDay(order.customerPrepayment.deadline) :
            ' · storniert am ' + isoDay(order.customerPrepayment.cancelledDay)) :
          ' · vorausbezahlt am ' + isoDay(order.customerPrepayment.paidDay))] : []),
        ...(order.currentBlocker ? ['Offen: ' + order.currentBlocker] : []),
        'Fertigungszeit ' + order.workMinutes + ' min · Material ' + amount(order.materialCents ?? 0),
        ...(order.procurement ? [
          'Beschaffung ' + (order.procurement.supplierLabel ?? 'Standardlieferant') + ' · ' + order.procurement.units +
            ' Stück · ' + amount(order.procurement.amount),
          'Wareneingang ' + (order.receiptDay === null ? 'geplant ' + isoDay(order.procurement.arrival) : isoDay(order.receiptDay)) +
            ' · verfügbar ' + order.availableUnits + ' Stück',
          ...(order.procurement.invoiceId ? ['Lieferantenrechnung ' + order.procurement.invoiceId + ' · fällig ' +
            isoDay(order.procurement.due) + (order.procurement.paidDay === null ? ' · offen' : ' · bezahlt ' + isoDay(order.procurement.paidDay))] : []),
        ] : []),
        ...(order.shippingPlan && order.status === 'shipping-planned' ? ['Versand geplant für ' +
          isoDay(order.shippingPlan.day) + ' · ' + order.shippingPlan.minutes + ' min'] : []),
        ...(order.invoice ? ['Rechnung ' + order.invoice.id + ' · vom ' + isoDay(order.invoice.day) +
          ' · ' + (order.exportSwiss ? swissFranc.format(order.invoice.chfCents / 100) +
            ' · Steuerfreie Ausfuhrlieferung · EUR-Forderungsbuchwert ' + amount(order.invoice.gross) : amount(order.invoice.gross)) + (order.invoice.advanceId ?
            ' · Vorkasse verrechnet · offen ' + amount(0) : ' · fällig ' + isoDay(order.invoice.due)),
          ...(order.paidDay != null ? ['Zahlung eingegangen am ' + isoDay(order.paidDay)] :
            order.status === 'invoice' && state.day > order.invoice.due ? ['Zahlung überfällig'] : [])] : []),
      ]);
      if (order.exportSwiss) appendSummary(row, [
        'Schweiz · Verkäufer organisiert den Versand · Käufer übernimmt die Einfuhr',
        ...(order.exportProof ? ['Simulierter Ausgangsvermerk ' + order.exportProof.id + ' · ' + isoDay(order.exportProof.day)] : []),
        ...(order.exportPayment ? ['Bankgutschrift ' + amount(order.exportPayment.eurCents) + ' · Kurs ' +
          (order.exportPayment.ratePct / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' EUR je CHF'] : []),
      ]);
      const defect = order.procurement?.defect;
      if (defect) appendSummary(row, [
        'Mängelanzeige ' + defect.id + ' · ' + isoDay(defect.reportedDay) + ' · Los ' + defect.lotId,
        ...(defect.confirmedDay === undefined ? ['Lieferantenzusage offen'] : [
          'Kostenfreier Austausch zugesagt am ' + isoDay(defect.confirmedDay) + ' · erwartet ab ' + isoDay(defect.expectedDay),
        ]),
        ...(defect.exchangeId ? ['Austausch ' + defect.exchangeId + ' am ' + isoDay(defect.receivedDay) +
          ' · ' + (order.availableUnits ? 'freigegeben' : order.status === 'contract' ? 'noch prüfgesperrt' : 'verarbeitet')] : []),
      ]);
      if (route === 'workshop' && ops.premises) {
        const outage = ops.inventory.plateInspectionOutage;
        if (canReportPlateInspectionOutage(order)) {
          if (outage) {
            row.append(element('p', 'Plattenprüfstation seit ' + isoDay(outage.day) + ' gesperrt. ' +
              'Die gleichwertige Handmessstrecke benötigt 30 freie Minuten einer werkbankqualifizierten Fachkraft.'));
          } else {
            row.append(button('Ausfall der Plattenprüfstation melden',
              () => apply('operations', 'order-' + order.id + '-report-inspection-outage')));
          }
        }
        if (outage?.orderId === order.id) {
          row.append(button('Plattenprüfstation nach Funktionskontrolle freigeben',
            () => apply('operations', 'order-' + order.id + '-restore-inspection-station')));
        }
        if (order.inspection?.route) {
          const { route: inspectionRoute, id, score, target } = order.inspection;
          const proof = element('p', id + ' · Handmessstrecke · ' + score + ' von mindestens ' + target +
            ' Prüfpunkten · Arbeitsnachweis ' + inspectionRoute.workId);
          proof.id = 'proof-' + id;
          row.append(proof);
        }
        if (order.toolRental) row.append(element('p', order.toolRental.name + ' · gemietet für ' +
          order.toolRental.workdays + ' Arbeitstag(e) von ' + isoDay(order.toolRental.firstDay) + ' bis ' + isoDay(order.toolRental.lastDay)));
        if (order.toolPlan) row.append(element('p', 'Arbeitsmittel für den Arbeitsgang ' +
          order.toolPlan.targetMinutes + ' statt ' + order.toolPlan.standardMinutes + ' min'));

        if (canPlanWorkInstruction(order)) row.append(button('Arbeitsanweisung vorbereiten',
          () => apply('operations', 'order-' + order.id + '-plan-instruction')));
        const template = reusableWorkInstruction(ops.orders, order);
        if (template) row.append(button('Freigegebene Vorlage ' + template.id + ' übernehmen',
          () => apply('operations', 'order-' + order.id + '-reuse-instruction')));
        const instruction = order.workInstruction;
        if (instruction) {
          const note = element('p', instruction.id + ' · ' + instruction.units + ' Stück · Soll ' +
            instruction.plannedMinutes + ' min · Ist ' + order.workMinutes + ' min · Prüfziel ' +
            instruction.qualityTarget + (instruction.releasedDay === undefined ? ' · Freigabe offen' :
              ' · freigegeben für ' + (ops.employees.find(person => person.id === instruction.employeeId)?.name ?? instruction.employeeId) +
              ' am ' + isoDay(instruction.releasedDay)));
          note.id = 'proof-' + instruction.id;
          if (instruction.sourceInstructionId) row.append(element('p', 'Vorlage ' + instruction.sourceInstructionId));
          row.append(note);
        }
        if (order.planReview) row.append(element('p', 'Soll/Ist-Entscheidung ' + order.planReview.id +
          ' · ' + order.planReview.actualMinutes + ' von ' + order.planReview.plannedMinutes + ' min am ' +
          isoDay(order.planReview.day) + ' · ' + order.planReview.blockedDays + ' erfasste Sperrtage · vorgezogen'));
      }
      if (order.returnAgreement) row.append(element('p', 'Prüfrücknahme vereinbart · ' + order.returnAgreement.id +
        ' · ' + order.returnAgreement.customer + ' · ' + order.returnAgreement.units + ' Stück'));
        const remedyDeadline = order.customerReturn?.remedyDeadline;
        if (remedyDeadline) row.append(element('p', remedyDeadline.id + ' · Modellnachfrist bis einschließlich ' +
          isoDay(remedyDeadline.throughDay) + ' · Im Modell ist das gesamte Los erheblich mangelhaft.'));
        const remedyExpiry = order.customerReturn?.remedyExpiry;
        if (remedyExpiry) row.append(element('p', remedyExpiry.id + ' · Frist erfolglos abgelaufen'));
        const withdrawal = order.customerReturn?.withdrawal;
        if (withdrawal) row.append(element('p', withdrawal.id + ' · Zugang am ' + isoDay(withdrawal.accessDay) +
          (withdrawal.restitution === 'settled' ? ' · Rückzahlung ausgeführt, Ware in Quarantäne' :
            ' · Rückgewähr offen · Freiwillige Vorab-Rückgabe im Modell')));
        if (order.customerDunning) row.append(element('p', order.customerDunning.id + ' · Modellmahnung zur Rechnung ' +
          order.customerDunning.invoiceId + ' zugegangen am ' + isoDay(order.customerDunning.accessDay)));
      if (order.customerReturn) row.append(link('Zur Rücknahme ' + order.customerReturn.id,
        'inventory:' + order.customerReturn.id));
      if (order.replacementOf) {
        row.append(element('p', order.offer.units + ' Stück · Fertigungsfassung ' + order.spec.revision +
          ' · unentgeltliche Ersatzlieferung zur ursprünglichen Rechnung'),
          link('Zum ursprünglichen Kaufauftrag ' + order.replacementOf, 'orders:' + order.replacementOf));
      }
      const replacement = order.customerReturn?.replacement;
      if (replacement) {
        row.append(element('p', replacement.id + ' · ' + replacement.finding +
          (replacement.deliveryId ? ' · Zustellbeleg ' + replacement.deliveryId : ' · Ersatz noch offen')),
          link('Zur Ersatzlieferung ' + replacement.orderId, 'orders:' + replacement.orderId));
      }
      if (order.customerReturn?.coverage) {
        const { rework, handoff } = order.customerReturn;
        const methods = { tandem: 'Tandem mit Wissensübergabe', solo: 'Alleinnacharbeit', substitute: 'Nacharbeit durch qualifizierte Vertretung' };
        row.append(element('p', (handoff ? 'Reklamation abgeschlossen' : 'Reklamation offen') +
          (rework ? ' · ' + methods[rework.mode] : ' · Nacharbeitsfreigabe prüfen')));
      }
      if (order.estimate && route === 'orders') {
        const { estimate } = order;
        const detail = element('details');
        detail.append(element('summary', 'Kalkulationsvorschau'));
        appendSummary(detail, ['Material ' + estimate.materialUnits + ' Einheiten × ' + amount(estimate.materialUnitCents)
          + ' = ' + amount(estimate.materialCents), 'Fertigung ' + estimate.minutes + ' min · kalkulatorische eigene Arbeitszeit '
          + amount(estimate.ownerTimeCents) + ' · Gemeinkosten separat',
          ...estimate.quotes.map(quote => quote.label + ' ' + (quote.currency === 'CHF' ? swissFranc.format(quote.netCents / 100) : amount(quote.netCents)) + ' netto · nach Material '
            + amount(quote.afterMaterialCents) + ' · nach eigener Zeit ' + amount(quote.afterOwnerTimeCents))]);
        row.append(detail);
      }
      if (route === 'orders' && history[0]?.action === garageStart.action && !order.exportSwiss && order.status === 'invoice' &&
          state.day < order.invoice.paymentDay && !state.receivableCases?.includes(order.id)) {
        const scenario = select('Ausfallfall erproben', [
          ['partial', 'Teilausfall'], ['full', 'Vollausfall'], ['late', 'Nachweis nach Monatsabschluss'],
        ]);
        row.append(scenario.tag, button('Ausfallfall für diese Rechnung starten', () =>
          apply('receivable-case', { orderId: order.id, variant: scenario.field.value || 'partial' })));
      }
      if (route === 'orders' && order.requestDeadline) {
        const followUp = state.customerFollowUps?.find(item => item.orderId === order.id);
        if (followUp) row.append(element('p', 'Kundenkontakt dokumentiert · Beziehung ' + followUp.previous + ' → ' + followUp.relation));
        else if (order.status === 'paid' || order.customerReturn?.status === 'handed-back') {
          row.append(button('Kundenkontakt nach Abschluss dokumentieren', () => apply('customer-follow-up', order.id)));
        }
      }
      if (order.resaleQuote && route === 'orders') {
        const { units, amount: cost, plannedDay } = order.resaleQuote;
        row.append(element('p', 'Fertigwarenbezug · ' + units + ' Stück für ' + amount(cost) +
          ' netto inklusive Versand · Ankunft am ' + isoDay(plannedDay) +
          ' · Marge vor weiteren Kosten ' + amount(order.offer.netCents - cost)));
      }
      if (order.procurement?.inventoryKind === 'resale-goods') {
        row.append(element('p', 'Fertigwarenbezug · ' + order.procurement.units + ' Stück · ' +
          (order.receiptDay === null ? 'bestellt' : 'Wareneingang am ' + isoDay(order.receiptDay)) +
          ' · ' + amount(order.procurement.amount) + ' netto'));
      }
      row.append(navigationForOrder(order.id));
      const options = state.actions.operations.filter(action => action.id.startsWith('order-' + order.id + '-'));
      if (route === 'orders' && !order.exportSwiss && order.status === 'request' && history[0]?.action === garageStart.action) {
        const terms = paymentTerms();
        row.append(terms.tag);
        controls(row, 'operations', options, action => action.id + termSuffix(terms.field));
      } else {
        controls(row, 'operations', options);
      }
    }
  }
  if (route === 'purchasing') {
    if (internalSession && history[0]?.action === garageStart.action) renderFreeStock('purchasing');
    for (const order of ops.orders.filter(order => order.supplierOptions || order.procurement)) {
      const row = panel(order.id + ' · Materialbeschaffung');
      row.append(link('Zum Auftrag ' + order.id, 'orders:' + order.id));
      for (const quote of order.supplierOptions ?? []) {
        const card = element('section');
        card.append(element('h4', quote.label));
        appendSummary(card, [quote.materialLabel + ' · ' + quote.units + ' Einheiten · Mindestmenge ' + quote.minimum,
          'Netto ' + amount(quote.amount) + ' · Versand darin ' + amount(quote.freight),
          'Geplant am ' + isoDay(quote.plannedDay) + ' · Arbeitszeit ' + quote.handling + ' min',
          ...(quote.reliability === null ? [] : ['Lieferpünktlichkeit ' + quote.reliability + ' % · Beziehung ' + quote.relation + '/100']),
          ...(quote.volumeDiscount || quote.relationshipDiscount ? ['Rabatt · Menge ' + quote.volumeDiscount
            + ' · Beziehung ' + quote.relationshipDiscount + ' Prozentpunkte auf den Preisindex'] : []),
          ...(quote.unavailable ? [quote.unavailable] : []),
        ]);
        if (!quote.unavailable) {
          const action = 'order-' + order.id + (quote.id === 'regular' ? '-buy' : '-buy-' + quote.id);
          const terms = history[0]?.action === garageStart.action ? paymentTerms() : null;
          const purchaseAction = () => action + termSuffix(terms?.field);
          if (terms) card.append(terms.tag);
          const comparison = element('details');
          comparison.append(element('summary', 'Vertretung bei dieser Bestellung vergleichen'),
            element('p', 'Die Vorschau verwendet diese Bestellung. Sie löst keine Zahlung oder Bestellung im Betrieb aus.'));
          const scenarios = LEGAL_FORM_QUALITY_CASES.filter(item => item.comparison === 'materialbestellung');
          const formLabels = { ag: 'AG', eg: 'eG', kgaa: 'KGaA', 'gmbh-co-kgaa': 'GmbH & Co. KGaA' };
          const form = select('Vergleichsfall', scenarios.map(item => [item.id, formLabels[item.formId]]));
          const result = element('section');
          result.setAttribute('aria-live', 'polite');
          comparison.append(form.tag, button('Vertretung prüfen', () => {
            try {
              const selected = scenarios.find(item => item.id === form.field.value);
              const review = comparePurchaseRepresentation(history, purchaseAction(), selected.id);
              result.replaceChildren(element('p', selected.scenario));
              for (const option of review.outcomes) {
                result.append(element('p', option.label + ' · ' +
                  (option.accepted ? 'Bestellung möglich · ' + amount(option.amountCents) + ' netto' : 'Bestellung gesperrt') +
                  ' · ' + option.reason));
              }
            } catch (error) {
              result.replaceChildren(element('p', error.message));
            }
          }), result);
          card.append(button('Bei ' + quote.label + ' bestellen', () => apply('operations', purchaseAction())), comparison);
        }
        row.append(card);
      }
      if (order.procurement) {
        const purchase = order.procurement;
        appendSummary(row, [purchase.supplierLabel + ' · ' + amount(purchase.amount),
          ...(purchase.prepayment ? ['Vorauszahlungsrechnung ' + purchase.prepayment.id + (purchase.prepayment.paidDay === undefined ?
            ' · Vorkasse offen bis ' + isoDay(purchase.prepayment.deadline) :
            ' · vorausbezahlt am ' + isoDay(purchase.prepayment.paidDay))] :
            ['Zahlungsziel ' + (purchase.paymentTermDays ?? paymentTermDays) + ' Kalendertage']),
          'Vereinbarter Termin ' + isoDay(purchase.plannedDay) + ' · aktuell erwartet ' + isoDay(purchase.arrival),
          ...(purchase.receiptBlockedBy ? ['Wartet auf ' + purchase.receiptBlockedBy] : []),
          ...(order.receiptDay === null ? [] : ['Wareneingang am ' + isoDay(order.receiptDay)])]);
        if (purchase.prepayment?.paidDay === undefined && purchase.prepayment) {
          const options = state.actions.operations.filter(action =>
            ['pay-supplier-advance', 'cancel-supplier-advance'].some(name => action.id === 'order-' + order.id + '-' + name));
          controls(row, 'operations', options);
        }
        if (purchase.invoiceId && purchase.paidDay === null && history[0]?.action === garageStart.action) {
          const gross = purchase.amount + taxCents(purchase.amount);
          const elapsed = state.day - purchase.due;
          const enabled = purchase.automaticPayment === true;
          appendSummary(row, [
            purchase.invoiceId + ' · offen ' + amount(gross) + ' · fällig am ' + isoDay(purchase.due),
            enabled ? 'Automatische Vollzahlung zum Arbeitstagsabschluss bei Fälligkeit und Deckung freigegeben.' : 'Manuelle Zahlung',
            ...(elapsed >= 0 && state.balances.bank < gross ? ['Bankguthaben reicht für die Vollzahlung derzeit nicht aus.'] : []),
            ...(elapsed >= 24 ? ['Mahnung seit ' + isoDay(purchase.due + 24)] :
              elapsed >= 10 ? ['Zahlungserinnerung seit ' + isoDay(purchase.due + 10)] : []),
          ]);
          row.append(button(enabled ? 'Automatische Zahlung widerrufen' : 'Automatische Zahlung freigeben',
            () => apply('supplier-payment-mode', { invoiceId: purchase.invoiceId, enabled: !enabled })));
        }
      }
    }
    const suppliers = panel('Lieferantenbeziehungen');
    appendSummary(suppliers, ops.suppliers.map(row => row.label + ' · Beziehung ' + row.relation
      + '/100 · Anteil am Einkaufswert ' + row.purchaseShare + ' % · bezahlte Bestellungen ' + row.paidPurchases));
  }
  if ((internalSession ? route === 'purchasing' && !ref : route === 'inventory') &&
      history[0]?.action === garageStart.action) {
      if (internalSession) renderStockPreview();
      const equipment = panel('Arbeitsplatzausstattung');
      if (internalSession) equipment.append(link('Anschaffung durchrechnen', 'finance:investition'));
      for (const { id, label: title, workplace } of EQUIPMENT_GROUPS) {
        const label = id === 'workbench' ? 'Werkbank und Spannmittel' : title;
        const choices = workplaceEquipment.filter(item => item.groupId === id);
        const details = element('details');
        details.append(element('summary', label + ' · ' + workplace));
        const picker = select(label, choices.map(item => [item.id, item.name + ' · ' + amount(item.price * 100) + ' netto']));
        details.append(picker.tag, button(label + ' kaufen', () => apply('operations',
          'buy-workshop-tool-' + (picker.field.value || choices[0].id))));
        equipment.append(details);
      }
      for (const tool of ops.inventory.workplaceTools ?? []) {
        const period = state.closes.at(-1)?.period;
        const book = period ? toolBookValue(tool, period) : tool.netCents <= 80000 ? 0 : tool.netCents;
        equipment.append(element('p', tool.name + ' · Zustand ' + tool.condition.toLocaleString('de-DE', {
          minimumFractionDigits: 2, maximumFractionDigits: 2,
        }) + ' % · Buchwert ' + amount(book) + (tool.replacedDay === undefined ? ' · im Einsatz' : ' · außer Einsatz')));
      }
  }
  if (route === 'inventory') {
    if (internalSession && history[0]?.action === garageStart.action) renderFreeStock('inventory');
    const p = panel('Material und Betriebsmittel');
    const companyAsset = state.formation?.purchase;
    if (companyAsset) {
      const companyStock = panel('Inventar · ' + state.formation.firm);
      const entry = element('p', companyAsset.label + ' · übernommen am ' + isoDay(companyAsset.handoverDay) +
        ' · Anschaffungskosten ' + amount(companyAsset.priceCents));
      entry.id = 'proof-' + companyAsset.assetId;
      companyStock.append(entry, link('Zum Kaufbeleg der Gesellschaft', 'finance:' + companyAsset.assetId));
    }
    if (ops.inventory.capacity !== null) appendSummary(p, ['Belegt ' + ops.inventory.occupied + ' von '
      + ops.inventory.capacity + ' Lagerplätzen']);
    if (ops.inventory.millPurchase) {
      const asset = ops.inventory.millPurchase;
      const item = element('p', asset.label + ' · Eigentum seit ' + isoDay(asset.day) +
        ' · Anlagenwert ' + amount(state.balances.machineAssets));
      item.id = 'proof-' + asset.id;
      p.append(item, link('Zum Kaufbeleg ' + asset.invoiceId, 'finance:' + asset.invoiceId));
    }
    for (const order of ops.orders.filter(order => order.customerReturn)) {
      const receipt = order.customerReturn;
      const item = element('p', receipt.id + ' · ' + receipt.units + ' Stück Kundenware · ' +
        (receipt.status === 'replaced-defective-held' ? 'nach Ersatzlieferung gesperrt verwahrt'
          : receipt.handoff ? 'nach Prüfung zurückgegeben am ' + isoDay(receipt.handoff.day)
          : receipt.reshipment ? 'erneut versandt am ' + isoDay(receipt.reshipment.day) +
            ' · Zustellung erwartet am ' + isoDay(receipt.reshipment.arrival)
          : receipt.release ? 'nach Nacharbeit versandbereit'
          : 'gesperrt zur Prüfung seit ' + isoDay(receipt.day)));
      item.id = 'proof-' + receipt.id;
      p.append(item, link('Zum Auftrag ' + order.id, 'orders:' + order.id));
      if (receipt.inspection) p.append(element('p', receipt.inspection.id + ' · Prüfung erfasst am ' + isoDay(receipt.inspection.day)));
      if (receipt.reworkAgreement) p.append(element('p', receipt.reworkAgreement.id + ' · Nacharbeit vereinbart'));
      if (receipt.rework) p.append(element('p', receipt.rework.id + ' · Nacharbeit am ' + isoDay(receipt.rework.day)));
      if (receipt.release) p.append(element('p', receipt.release.id + ' · geprüft und freigegeben am ' + isoDay(receipt.release.day)));
    }
    for (const lot of ops.inventory.finishedLots) {
      const source = lot.internalLicenseLot ? (lot.qualityReleaseId ? 'Lizenzbestand für den eigenen Betrieb' : 'Lizenzlos · Maßprüfung offen') :
        lot.inventoryKind === 'resale-goods' ? 'Zugekaufte Fertigware' : 'Fertigware';
      p.append(element('p', source + ' ' + lot.orderId + ' · ' + lot.units + ' Stück im Lager'));

    }
    for (const row of ops.inventory.moves) {
      const entry = element('p', row.id + ' · Auftrag ' + row.orderId + ' · ' + row.quantity + ' Stück · ' + amount(row.amount));
      entry.id = 'proof-' + row.id;
      p.append(entry);
    }
    appendEvidence(p, ops.inventory.lots.map(row => ({
      id: row.id, title: 'Los ' + row.id, detail: (row.materialLabel ? row.materialLabel + ' · ' : '') + 'Auftrag ' + (row.orderId ?? '–') + ' · Menge ' + (row.quantity ?? row.units ?? '–'),
    })));
  }
  if (route === 'personnel' && ops.returnCoverage) {
    const coverage = panel('Nacharbeits- und Vertretungsfälle');
    coverage.append(element('p', ops.returnCoverage.open + ' offene · ' +
      ops.returnCoverage.completed + ' nach Wiederversand abgeschlossene Reklamationen'));
  }
  if (route === 'personnel' && !ref && state.trainingCase) {
    const training = panel(state.trainingCase.title + ' · Übung');
    appendSummary(training, state.trainingCase.summary);
    appendEvidence(training, state.trainingCase.evidence);
    controls(training, 'training-case', state.trainingCase.actions);
    if (internalSession && ops.premises) {
      const eligibility = panel('Betriebliche Ausbildung');
      const review = ops.trainingSiteReview;
      const proof = ops.employees.some(person => person.aevoProof);
      if (ops.premises.area < 70) eligibility.append(element('p',
        'In dieser Werkstatt ist eine Ausbildung gesperrt. Der Betrieb benötigt einen geeigneten Standort mit freiem Ausbildungsplatz.'));
      else if (!proof) eligibility.append(element('p', 'Für die Ausbildung fehlt der AEVO-Prüfungsnachweis.'));
      else if (!review?.ready) eligibility.append(element('p', 'Der AEVO-Nachweis liegt vor. Standort und freie Kapazität müssen geprüft werden.'));
      else eligibility.append(element('p', 'Der Standort wurde im Modell geprüft. Die Betreuung hängt von der verfügbaren Ausbilderzeit ab.'));
    }
    const trainer = ops.employees.find(person => person.aevoCourse);
    if (trainer) {
      const eligibility = panel('Ausbildung im Betrieb vorbereiten');
      eligibility.append(element('p', trainer.name + ' · AEVO-Modelllehrgang bis ' + isoDay(trainer.aevoCourse.lastDay)));
      if (trainer.aevoProof) eligibility.append(element('p', 'Prüfungsnachweis ' + trainer.aevoProof.id));
      const review = ops.trainingSiteReview;
      if (review) eligibility.append(element('p', review.premises + ' · ' +
        (review.ready ? 'Ausbildungsplatz im Modell geprüft' : 'Ausbildungsplatz derzeit nicht verfügbar')));
      const contract = ops.apprenticeship;
      if (contract) appendSummary(eligibility, [
        contract.name + ' · ' + contract.occupation + ' · Vertrag ' + contract.id,
        'Beginn ' + isoDay(contract.startDay) + ' · ' + contract.termMonths + ' Monate · Probezeit ' + contract.probationMonths + ' Monate',
        'Modell-Bruttovergütung ' + amount(contract.firstYearGrossCents) + ' im ersten Jahr, ' +
          amount(contract.secondYearGrossCents) + ' im zweiten Jahr · Berufsschule mittwochs',
        contract.schoolDays + ' Schultage · ' + contract.practiceDays + ' betreute Praxistage · ' +
          contract.blockedDays + ' ausgefallene Praxistage',
        contract.examProof ? 'Abschlussnachweis ' + contract.examProof.id :
          contract.endedDay != null ? 'Vertrag beendet am ' + isoDay(contract.endedDay) + ' · Abschlussnachweis offen' :
            'Abschlussnachweis offen',
      ]);
    }
  }
  if (route === 'personnel') for (const person of ops.employees.filter(row => !row.agency ||
      (row.agency.returnedDay === undefined && state.day <= row.agency.lastDay))) {
    const card = panel(person.name);
    appendSummary(card, [
      person.available ? 'Heute noch ' + person.remainingMinutes + ' min verfügbar' : 'Heute nicht verfügbar',
      'Tageslimit ' + person.dailyMinutes + ' min · Motivation ' + person.motivation + ' · Befugnisse ' + person.skills.join(', '),
      ...(person.returnPlateRelease ? [person.returnPlateRelease.skill + ' · betriebliche Freigabe ' + person.returnPlateRelease.id] : []),
      ...(person.agency ? ['Agentureinsatz ' + person.agency.name + ' · Einsatzbeginn ' + isoDay(person.hiredDay)] : []),
      ...(person.monthlyCostCents === undefined ? [] : ['Eintritt ' + isoDay(person.hiredDay) + ' · monatliche Personalkosten ' + amount(person.monthlyCostCents),
        'Genommene freie Tage im Kalenderjahr ' + person.leaveTaken.filter(day => isoDay(day).slice(0, 4) === state.date.slice(0, 4)).length]),
      ...(person.sickness?.some(range => state.day >= range.first && state.day <= range.last) ? ['Krank gemeldet'] : []),
    ]);
  }
  if (route === 'personnel' && ops.jonasDevelopment) {
    const plan = ops.jonasDevelopment;
    const development = panel('Förderplan für Jonas Weber');
    development.append(link('Auftrag für die Arbeitsprobe ' + plan.orderId, 'orders:' + plan.orderId),
      link('Konkurrierender Auftrag ' + plan.competingOrderId, 'orders:' + plan.competingOrderId));
    if (plan.plannedDay !== undefined) development.append(element('p',
      'Gemeinsame Übergabe und Arbeitsprobe am ' + isoDay(plan.plannedDay)));
    if (plan.proof) development.append(element('p', 'Soll ' + plan.targetMinutes + ' min · Ist ' + plan.proof.actualMinutes +
      ' min · ' + plan.proof.workId + ' · Prüfung ' + plan.proof.inspectionId + ' · ' + plan.proof.qualityScore + ' Punkte'));
  }
  if (route === 'products') {
    for (const [project, title] of [
      [ops.plateProject, 'Entwicklung der Montageplatte'],
      [ops.bracketProject, 'Entwicklung des Stahl-Montagewinkels'],
    ]) {
      if (!project) continue;
      const plan = panel(title);
      plan.append(element('p', project.target));
      if (project.concept) appendSummary(plan, [
        project.concept.materialPerUnit + ' Materialeinheiten · ' + project.concept.minutesPerUnit +
          ' min je Stück · Prüfziel ' + project.concept.qualityTarget,
        ...(project.stage === 'concept' ? ['Wähle in einer Kundenanfrage das Angebot für das Pilotlos.'] : []),
      ]);
      if (project.concept?.basis && project.stage !== 'released') plan.append(element('p', project.concept.basis));
      if (project.orderId) plan.append(link('Zum Pilotauftrag ' + project.orderId, 'orders:' + project.orderId));
      if (project.proof) {
        plan.append(element('p', 'Pilotnachweis ' + project.proof.inspectionId + ' · ' +
          project.proof.workMinutes + ' min · Material ' + amount(project.proof.materialCents) +
          (project.proof.qualityScore === undefined ? '' : ' · ' + project.proof.qualityScore + ' Prüfpunkte')));
      }
    }
    for (const product of ops.products) {
      const row = panel(product.name);
      row.append(element('p', 'Fassung ' + product.revision + ' · ' + product.materialPerUnit +
        ' Material je Stück · ' + product.minutesPerUnit + ' min je Stück'));
      if (product.basis) row.append(element('p', product.basis));
    }
    if (ops.premises && history[0]?.action === garageStart.action && !ops.bracketProject &&
        !ops.products.some(product => product.id === 'bracket')) {
      panel('Produktkatalog erweitern').append(button('Entwicklungsziel für den Stahl-Montagewinkel festlegen',
        () => apply('operations', 'product-plan-bracket')));
    }
  }
  const actionSet = state.actions.operations.filter(action => {
    if (route === 'orders') return action.id.startsWith('order-request-');
    if (route === 'personnel') return action.id.startsWith('employee-');
    if (route === 'products') return action.id.startsWith('product-') &&
      (action.id !== 'product-revise-plate' || history[0]?.action !== garageStart.action);
    if (route === 'workshop') return action.id.startsWith('machine-') && state.millLease?.status !== 'option' &&
      (!internalSession || action.id !== 'machine-move-sendling' && !action.id.startsWith('machine-rent-site-'));
    if (route === 'location') return false;
    return /-buy(?:-local|-online)?$/.test(action.id);
  });
  if (route !== 'purchasing' && actionSet.length) {
    const actions = panel('Vorgänge');
    const buyMill = actionSet.find(action => action.id === 'machine-buy-mill');
    controls(actions, 'operations', actionSet.filter(action => action !== buyMill));
    if (buyMill) {
      const buy = button(buyMill.label, () => apply('operations', buyMill.id));
      buy.disabled = state.balances.bank < compactMill.grossCents;
      actions.append(buy);
      if (buy.disabled) actions.append(element('p', 'Für den Barkauf fehlen ' +
        amount(compactMill.grossCents - state.balances.bank) + ' auf dem Bankkonto.'));
      if (state.machineFinancing) {
        const offer = state.machineFinancing;
        appendSummary(actions, [
          'Ratenkauf · Anzahlung ' + amount(state.balances.bank) + ' · finanziert ' + amount(offer.principalCents),
          'Bis zu zwölf Monatsraten · 8 % nominal p.a. · regelmäßige Rate ' + amount(offer.monthlyCents),
          'Erste Fälligkeit ' + isoDay(offer.nextDueDay),
        ]);
        actions.append(button('CNC-Fräse auf Raten kaufen', () => apply('machine-financing', 'accept-installments')));
      } else if (buy.disabled) {
        actions.append(element('p', 'Freier Verschuldungsrahmen ' + amount(state.credit.availableCents) +
          ' · reicht für den Fehlbetrag nicht aus.'));
      }
    }
  }
  if (route === 'workshop' && history[0]?.action === garageStart.action &&
      (state.millLease || ops.premises?.area >= 70 && !ops.inventory.devices.mill)) renderCncLease();
  if (route === 'workshop' || route === 'personnel') {
    const orders = ops.orders.filter(order => order.status === 'contract' && order.procurement &&
      order.procurement.inventoryKind !== 'resale-goods' && (!ref || order.id === ref));
    const people = ops.employees.filter(person => !person.agency || person.agency.returnedDay === undefined);
    const weekdays = planningWorkdays(state.day);
    const worktime = 'Automatik höchstens 8 Stunden pro Person. Manuell bis 10 Stunden für Beschäftigte, bis 12 Stunden für die Inhaberin. Ab mehr als 10 Stunden sinkt ihre Motivation. Die CNC bleibt bei höchstens 8 Stunden.';
    if (!internalSession) panel('Arbeitszeit bei manueller Planung').append(element('p', worktime));
    if (orders.length && people.length && weekdays.length) {
      const timeline = panel('Arbeitsplanung · nächste sieben Kalendertage');
      const order = select('Auftrag', orders.map(row => [row.id, row.id + ' · ' + row.customer]));
      const employee = select('Mitarbeiter', people.map(person => [person.id, person.name]));
      const date = select('Arbeitstag', weekdays.map(day => [String(day), isoDay(day)]));
      const duration = select('Dauer des Arbeitsblocks', [['60', '60 Minuten'], ['120', '120 Minuten']]);
      if (internalSession) {
        const info = element('details');
        info.append(element('summary', 'Arbeitszeitgrenzen'), element('p', worktime));
        timeline.append(info);
      }
      timeline.append(order.tag, employee.tag, date.tag, duration.tag, button('Arbeitsblock zum Termin einplanen', () => {
        const action = 'order-' + (order.field.value || orders[0].id) + '-assign-' +
          (employee.field.value || people[0].id) + '-' + (duration.field.value || '60') +
          '-on-' + (date.field.value || weekdays[0]);
        apply('operations', action);
      }));
    }
    const plan = panel('Geplante Arbeitsblöcke');
    for (const block of (ops.assignments ?? []).filter(row => !ref || ref === row.orderId)) {
      const item = element('p', block.id + ' · ' + ops.employees.find(row => row.id === block.employeeId)?.name + ' · ' +
        block.orderId + ' · ' + isoDay(block.day) + ' · ' + block.minutes + ' min · ' +
        (block.status === 'planned' ? 'geplant' : block.status === 'completed' ? 'erledigt' : 'unterbrochen') +
        (block.reason ? ' · ' + block.reason : ''));
      item.id = 'proof-' + block.id;
      plan.append(item);
    }
  }
  if (route === 'workshop' || route === 'personnel') {
    const completed = ops.work.filter(block => block.kind === 'manufacturing' && (!ref || ref === block.orderId));
    if (completed.length) {
      const actual = panel('Letzte ausgeführte Fertigungsblöcke');
      const names = new Map(ops.employees.map(person => [person.id, person.name]));
      for (const block of completed.slice(-20).reverse()) {
        const item = element('p', (names.get(block.employeeId) ?? block.employeeId) + ' · ' +
          block.orderId + ' · ' + isoDay(block.day) + ' · ' + block.minutes + ' min');
        item.id = 'proof-' + block.id;
        actual.append(item);
      }
    }
  }
  if (route === 'workshop') appendEvidence(panel('Planungsbelege'), ops.notes
    .filter(row => !ref || !row.orderId || row.orderId === ref).map(row => ({ ...row, title: row.orderId ?? 'Werkstatt' })));
}
function bankLabel(p) {
  const value = element('p', 'Bank ' + amount(state.credit.shownBankCents));
  if (state.credit.shownBankCents < 0) value.className = 'bank-negative';
  p.append(value, element('small', 'Disporahmen ' + amount(state.credit.limitCents)));
}
function renderCncLease() {
  const panelLease = panel('CNC-Leasing mit Kaufoption');
  const terms = compactMillLease;
  const lease = state.millLease;
  panelLease.append(element('p', terms.months + ' Monate · ' + amount(terms.monthlyNetCents) +
    ' netto je Monat · Installation ' + amount(terms.installationNetCents) +
    ' netto · Kaufoption ' + amount(terms.optionAsset.netCents) + ' netto'));
  if (!lease) {
    const start = button('CNC-Leasingvertrag annehmen', () => apply('cnc-lease', 'start'));
    start.disabled = !state.date.endsWith('-01');
    panelLease.append(start, element('p', 'Vertragsbeginn am Monatsersten.'));
    return;
  }
  appendSummary(panelLease, ['Optionstag ' + isoDay(lease.optionDay) + ' · ' + lease.billed + ' von ' +
    terms.months + ' Monatsbelegen', {
      active: 'CNC überlassen', option: 'Kauf oder Rückgabe heute entscheiden',
      purchased: 'CNC gekauft', returned: 'CNC zurückgegeben',
    }[lease.status]]);
  if (lease.approvedPrincipalCents) panelLease.append(element('p', 'Investitionskredit zugesagt bis ' +
    amount(lease.approvedPrincipalCents) + ' · Auszahlung erst beim gedeckten Optionskauf.'));
  if (lease.status === 'active' && !lease.approvedPrincipalCents && lease.creditQuote) {
    panelLease.append(button('Investitionskredit für die Kaufoption anfragen', () => apply('cnc-lease', 'request-credit')));
    if (lease.billed === terms.months - 1) panelLease.append(element('p',
      'Die letzte Werkstattmiete und Leasingrate sind bei der Anfrage berücksichtigt.'));
    if (lease.offeredPrincipalCents) {
      panelLease.append(element('p', 'Bankangebot bis ' + amount(lease.offeredPrincipalCents) +
        ' · 12 Monatsraten · 8 % nominal p.a.'));
      panelLease.append(button('Kreditzusage zur Kaufoption annehmen', () => apply('cnc-lease', 'accept-credit')));
    }
  }
  if (lease.status === 'option') {
    panelLease.append(button('Kaufoption für ' + amount(terms.optionAsset.grossCents) + ' brutto ausüben',
      () => apply('cnc-lease', 'exercise')), button('CNC jetzt zurückgeben', () => apply('cnc-lease', 'return')));
  }
}

function renderStockPreview() {
  const preview = panel('Vorratsbedarf und Lieferantenpreise');
  preview.append(element('p', 'Werkstoff und Menge wählen, Angebote vergleichen und direkt bestellen.'));
  const material = select('Werkstoff', stockMaterialChoices.map(({ id, label }) => [id, label]));
  const quantity = element('label', 'Menge');
  const input = element('input');
  Object.assign(input, { type: 'number', min: '1', max: '10000', step: '1', value: '12' });
  quantity.append(input);
  const offers = element('div');
  function update() {
    offers.replaceChildren();
    try {
      for (const quote of previewStockQuotes(state, material.field.value, input.valueAsNumber)) {
        offers.append(element('h4', quote.supplierLabel));
        appendSummary(offers, ['Netto je Einheit ' + amount(quote.unitCents) + ' · Korridor ' +
          amount(quote.minUnitCents) + ' bis ' + amount(quote.maxUnitCents),
        'Mindestmenge ' + quote.minUnits + ' · Mengenrabatt ' + quote.volumeDiscount +
          ' Prozentpunkte · Beziehungsrabatt ' + quote.relationshipDiscount + ' Prozentpunkte',
        quote.unavailable || 'Netto gesamt ' + amount(quote.totalCents) + ' einschließlich ' +
          amount(quote.freightCents) + ' Versand · geplant am ' + isoDay(quote.arrivalDay),
        ...(quote.reliability === null ? [] : ['Lieferpünktlichkeit ' + quote.reliability + ' %'])]);
        if (!quote.unavailable) {
          offers.append(button(quote.units + ' ' + quote.unit + ' bei ' + quote.supplierLabel + ' bestellen',
            () => apply('stock', { kind: 'order-from-offer-v2', material: quote.material, units: quote.units,
              supplierId: quote.id, offer: { unitCents: quote.unitCents, freightCents: quote.freightCents,
                totalCents: quote.totalCents, arrivalDay: quote.arrivalDay } })));
        }
      }
    } catch (error) {
      offers.append(element('p', error.message));
    }
  }
  input.addEventListener('input', update);
  material.field.addEventListener('change', update);
  preview.append(material.tag, quantity, offers);
  update();
}

const modeledStockCases = [
  { id: 'VORRAT-1', supplierId: 'local', units: 9 },
  { id: 'VORRAT-2', supplierId: 'online', units: 4 },
];

function renderFreeStock(route) {
  const stock = state.stockPurchasing ?? { purchases: [], reservations: [] };
  const p = panel(route === 'purchasing' ? 'Material ohne Auftrag einkaufen' : 'Freier Materialbestand');
  p.append(element('p', 'Die Rechnungen dieses internen Spielfalls sind synthetische Modellbelege. Sie sind keine echten Steuerrechnungen.'));
  if (route === 'purchasing') {
    const choice = modeledStockCases[stock.purchases.length];
    if (choice) {
      p.append(element('h4', 'Nächster belegter Einkaufsfall: ' + choice.units + ' kg Stahl'));
      for (const quote of getV3SupplierScenarioQuotes('steel', choice.units)) {
        const row = element('section');
        row.append(element('h4', quote.supplierLabel));
        appendSummary(row, [
          'Preis je kg ' + amount(quote.unitPriceCents) + ' netto · Versand ' + amount(quote.freightCents) +
            ' · Gesamt ' + amount(quote.totalNetAmountCents) + ' netto',
          'Mindestmenge ' + quote.minimumQuantity + ' kg · Lieferzeit ' + quote.deliveryDays +
            ' Tage · Lieferung und Wareneingang frühestens am ' + isoDay(state.day + quote.deliveryDays),
        ]);
        if (quote.supplierId === choice.supplierId && state.day === 0) {
          row.append(button(choice.units + ' kg Stahl ' + (choice.supplierId === 'local' ? 'lokal' : 'online') +
            ' bestellen', () => apply('stock', { kind: 'order', material: 'steel', units: choice.units,
              supplierId: choice.supplierId })));
        } else row.append(element('p', 'Für diese Variante ist noch kein buchbarer Modellbeleg vorhanden.'));
        p.append(row);
      }
    } else p.append(element('p', 'Die beiden belegten Einkaufsfälle sind bestellt. Weitere Mengen folgen mit einem eigenen Rechnungsfall.'));
  }
  for (const purchase of stock.purchases) {
    const row = element('section');
    const modeled = modeledStockCases.find(item => item.id === purchase.id &&
      item.units === purchase.units && item.supplierId === purchase.supplierId && purchase.day === 0);
    row.append(element('h4', purchase.id + ' · ' + purchase.units + ' ' + (purchase.unit ?? 'kg') + ' ' +
      (stockMaterialChoices.find(item => item.id === purchase.material)?.label ?? purchase.material)),
      element('p', 'Bestellt am ' + isoDay(purchase.day) + ' · geplant am ' + isoDay(purchase.plannedDay ?? purchase.arrivalDay) +
        ' · Angebot ' + amount(purchase.quotedNetCents) + ' netto'));
    if (!purchase.receipt) {
      const plannedDay = purchase.plannedDay ?? purchase.arrivalDay;
      const deliveryStatus = state.day >= purchase.arrivalDay
        ? 'Lieferung ist angekommen.' + (purchase.arrivalDay > plannedDay ? ' Ankunft am ' + isoDay(purchase.arrivalDay) + '.' : '')
        : state.day >= plannedDay
          ? 'Lieferung verspätet · neuer Termin am ' + isoDay(purchase.arrivalDay)
          : 'Lieferung steht noch aus.';
      row.append(element('p', deliveryStatus));
      if (state.day >= purchase.arrivalDay) row.append(button('Wareneingang für ' + purchase.id + ' erfassen',
        () => apply('stock', { kind: 'receive', id: purchase.id })));
    } else {
      row.append(element('p', 'Wareneingang ' + purchase.receipt.id + ' am ' + isoDay(purchase.receipt.day) +
        ' · ' + purchase.receipt.remainingUnits + ' Einheiten frei'));
      if (purchase.valuationStatus === 'POSTED') {
        const invoice = purchase.invoiceEvidence;
        const paid = state.finance.evidence.some(item => item.kind === 'stock-payment' && item.documentId === invoice.id);
        row.append(element('p', 'Modellrechnung ' + invoice.id + ' · netto ' + amount(invoice.netCents) +
          ' · Vorsteuer ' + amount(invoice.taxCents) + ' · brutto ' + amount(invoice.grossCents) +
          ' · fällig am ' + isoDay(invoice.dueDay) + (paid ? ' · bezahlt' : ' · offen')));
        if (!paid) row.append(button('Modellrechnung ' + invoice.id + ' vollständig bezahlen',
          () => apply('stock', { kind: 'pay-invoice', invoiceId: invoice.id })));
      } else if (modeled || purchase.modeled) {
        row.append(button('Modellrechnung für ' + purchase.id + ' buchen',
          () => apply('stock', { kind: 'post-invoice', id: purchase.id })));
      } else row.append(element('p', 'Für diesen Eingang liegt kein buchbarer Modellbeleg vor.'));
    }
    p.append(row);
  }
  for (const allocation of stock.reservations ?? []) {
    p.append(element('p', allocation.units + ' Einheiten für Auftrag ' + allocation.orderId +
      ' reserviert · Materialwert ' + amount(allocation.netCents)));
  }
  if (route === 'purchasing' && stock.purchases.length) {
    for (const order of state.operations.orders) {
      const free = stock.purchases.filter(row => row.valuationStatus === 'POSTED' && row.receipt &&
        row.material === order.spec?.material).reduce((sum, row) => sum + row.receipt.remainingUnits, 0);
      const need = (order.offer?.units ?? 0) * (order.spec?.materialPerUnit ?? 0);
      if (order.status === 'contract' && !order.procurement && !order.stockAllocationId &&
          need > 0 && need <= free) {
        p.append(button(need + ' Einheiten für Auftrag ' + order.id + ' reservieren',
          () => apply('stock', { kind: 'reserve', orderId: order.id })));
      }
    }
  }
}

function renderPropertyPurchase() {
  if (state.propertyPurchase) {
    const { terms, status, fundingPlan, availableEquityCents, installmentDue, ownership, recordedCharges, canRecordTitle } = state.propertyPurchase;
    const property = panel('Werkstatt Garching kaufen');
    property.id = 'proof-standortkauf';
    appendSummary(property, ['Kaufpreis ' + amount(terms.purchasePriceCents),
      'Vorgesehenes Darlehen ' + amount(terms.loanPrincipalCents) + ' · ' +
      (terms.annualRateBps / 100).toLocaleString('de-DE') + ' % p. a. · ' + terms.termMonths + ' Monate',
      'Sicherheit: Grundschuld im Spielmodell',
      'Modellnebenkosten gesamt ' + amount(fundingPlan.grossFundingCents - terms.purchasePriceCents),
      'Erforderliches Eigenkapital einschließlich aller Modellnebenkosten ' + amount(fundingPlan.minimumEquityCents),
      'Derzeit verfügbares eigenes Bankguthaben ' + amount(availableEquityCents)]);
    if (status === 'available') property.append(button('Darlehen anfragen', () => apply('property-purchase', 'request-loan')));
    if (status === 'loan-requested') property.append(button('Bankangebot abrufen', () => apply('property-purchase', 'issue-loan-offer')));
    if (status === 'loan-offered') property.append(button('Darlehensangebot annehmen', () => apply('property-purchase', 'accept-loan-offer')));
    if (status === 'loan-accepted') {
      property.append(element('p', 'Übergabe am ersten Kalendertag eines Monats bei ausreichendem Eigenkapital.'));
      if (state.date.endsWith('-01') && availableEquityCents >= fundingPlan.minimumEquityCents) {
        property.append(button('Modellbelege bestätigen und Werkstatt übernehmen',
          () => apply('property-purchase', 'complete-purchase')));
      }
    }
    if (status === 'acquired') {
      property.append(element('p', ownership ? 'Eigentumsumschreibung am ' + isoDay(ownership.day)
        : 'Werkstatt übernommen. Eigentumsumschreibung ausstehend.'));
      for (const charge of fundingPlan.charges) {
        if (recordedCharges.includes(charge.id)) {
          property.append(link(charge.label + ' · Beleg gebucht', 'finance:' + charge.modelReference));
        } else if (charge.id !== 'purchase-registry' || ownership) {
          property.append(button(charge.label + (charge.id === 'transfer-tax' ? ' · Modellbescheid erfassen · ' :
            ' · Modellrechnung und Leistung bestätigen · ') + amount(charge.grossCents),
          () => apply('property-purchase', 'record-charge:' + charge.id)));
        }
      }
      if (canRecordTitle) property.append(button('Modellumschreibung erfassen',
        () => apply('property-purchase', 'record-title')));
      if (installmentDue) property.append(button('Fällige Werkstattrate zahlen · ' + amount(installmentDue.amount),
        () => apply('property-purchase', 'pay-installment')));
    }
  }
}

function renderFinance(ref) {
  if (internalSession && ref === 'investition') {
    renderInvestmentPlanner();
    return;
  }
  if (internalSession && ref === 'belege') {
    const records = panel('Belege und Buchungen');
    records.append(link('Zur Finanzübersicht', 'finance'));
    appendEvidence(records, state.finance.evidence.map(row => ({
      ...row, title: [journalTitles[row.kind] ?? row.title, row.orderId, row.documentId].filter(Boolean).join(' · '),
    })));
    return;
  }
  const p = panel(internalSession ? 'Bank und Disporahmen' : 'Konten und Belege');
  bankLabel(p);
  if (!internalSession) renderPropertyPurchase();
  if (internalSession && !ref) {
    p.append(link('Alle Belege und Buchungen öffnen', 'finance:belege'));
    appendSummary(panel('Forderungen und Verbindlichkeiten'), [
      'Offene Forderungen ' + amount(state.balances.receivable),
      'Offene Lieferantenverbindlichkeiten ' + amount(-state.balances.payable),
      'Offene Betriebskosten ' + amount(-state.balances.overheadPayable),
    ]);
    appendSummary(panel('Material und Erzeugnisse'), [state.finance.summary[1]]);
  }
  if (state.ownerWithdrawal) {
    const row = state.ownerWithdrawal;
    const draw = panel('Private Lebenshaltung · ' + row.period);
    draw.append(element('p', 'Monatsbedarf ' + amount(row.targetCents)));
    if (internalSession) {
      draw.append(element('p', 'Privates Guthaben vor Lebenshaltung ' + amount(ownerPrivateBalanceCents(state))),
        element('p', 'Der Monatsbedarf ist ein Richtwert für deine Entnahmeplanung.'));
    }
    if (row.id) {
      draw.append(element('p', amount(row.paidCents) + ' entnommen am ' + isoDay(row.day) +
        (row.paidCents < row.targetCents ? ' · ungedeckter Bedarf ' + amount(row.targetCents - row.paidCents) : '')));
      draw.append(link('Zum Entnahmebeleg', 'finance:' + row.id));
    } else if (row.availableCents) {
      if (internalSession) {
        const label = element('label', 'Entnahmebetrag');
        const range = element('input');
        Object.assign(range, { type: 'range', min: '0', max: String(row.availableCents), step: '1',
          value: String(row.availableCents) });
        const value = element('output');
        const submit = button('Privat entnehmen', () => apply('finance', {
          type: 'withdraw-owner-funds', amountCents: range.valueAsNumber,
        }));
        function showAmount() {
          value.textContent = amount(range.valueAsNumber);
          range.setAttribute('aria-valuetext', value.textContent);
          submit.disabled = range.valueAsNumber <= 0;
        }
        range.addEventListener('input', showAmount);
        showAmount();
        label.append(range);
        draw.append(label, value, submit);
      } else {
        draw.append(button(amount(row.availableCents) + ' privat entnehmen', () => apply('finance', 'withdraw-owner-funds')));
      }
    } else {
      draw.append(element('p', 'Für eine Entnahme stehen aktuell keine eigenen Bankmittel zur Verfügung.'));
    }
  }
  if (state.businessTransfer) {
    const seller = state.businessTransfer.seller;
    const former = panel('Einzelunternehmen · Stand bei Übergabe');
    appendSummary(former, ['Bank ' + amount(seller.balances.bank), 'Veräußerungserlös ' +
      amount(-seller.balances.businessSaleProceeds), 'Privatkonto ' + amount(state.privateAccount.balanceCents)]);
    appendEvidence(former, seller.finance.evidence);
    former.append(link('Zur Übertragungsakte', 'management:rechtsform'));
  } else if (state.formation && state.companyAccount) {
    const company = panel('Gründungskonto · ' + state.formation.firm);
    const { companyAccount, privateAccount } = state;
    appendSummary(company, ['Privatkonto ' + amount(privateAccount.balanceCents),
      'Bank der Gesellschaft ' + amount(companyAccount.bankCents),
      'Stammkapital ' + amount(companyAccount.nominalCapitalCents),
      'Offene Einlage ' + amount(companyAccount.outstandingCapitalCents),
      'Maschinen im Anlagevermögen ' + amount(companyAccount.machineAssetsCents)]);
    for (const entry of companyAccount.journal) {
      const purchase = entry.kind === 'company-private-machine-purchase';
      const row = element('p', (purchase ? entry.id : entry.documentId) + ' · ' + entry.date +
        (purchase ? ' · Maschinen Soll ' : ' · Bank Soll ') + amount(entry.lines[0].debitCents) +
        (purchase ? ' · Bank Haben ' : ' · Eröffnungskapital Haben ') + amount(entry.lines[1].creditCents));
      row.id = 'proof-' + entry.documentId;
      company.append(row);
      if (purchase) company.append(link('Zur Maschine im Gesellschaftsinventar', 'inventory:' + entry.documentId));
    }
    company.append(link('Zur Gründungsakte', internalSession ? 'management:rechtsform' : 'management'));
  }
  if (state.machineLoan) {
    const loan = state.machineLoan;
    const financing = panel(state.millLease?.status === 'purchased' ? 'CNC-Investitionskredit' : 'CNC-Ratenkauf');
    appendSummary(financing, ['Restschuld ' + amount(loan.principalCents),
      'Regelmäßige Rate ' + amount(loan.monthlyCents) + ' · nächster Termin ' + isoDay(loan.nextDueDay),
      ...(loan.overdueSince == null ? [] : ['Rate offen seit ' + isoDay(loan.overdueSince)])]);
    const payOff = button('Restschuld von ' + amount(loan.principalCents) + ' vorzeitig ablösen',
      () => apply('machine-financing', 'pay-off'));
    payOff.disabled = state.balances.bank < loan.principalCents;
    financing.append(payOff);
    if (payOff.disabled) financing.append(element('p', 'Für die Ablösung fehlt ausreichendes Bankguthaben.'));
  }
  if (!ref) {
    if (state.millLease) renderCncLease();
    const investment = panel('Kompaktmaschine finanzieren lernen');
    if (internalSession) investment.append(link('Ausstattung und Werkstatt durchrechnen', 'finance:investition'));
    investment.append(element('p', 'Rechenangebote für Barkauf, Darlehen und Leasing auf Nettobasis. Die Deckungsprüfung verwendet dein heutiges Bankguthaben. Beim Barkauf in der Werkstatt ist der Bruttobetrag fällig.'));
    const result = element('section');
    result.setAttribute('aria-live', 'polite');
    investment.append(button('Finanzierungsvarianten vergleichen', () => {
      try {
        const comparison = compareMachineFinancing(history);
        result.replaceChildren(element('p', comparison.date + ' · heutige Bank ' + amount(comparison.bankCents)));
        if (comparison.openCostsCents) result.append(element('p', 'Offene Lieferanten- und Betriebskosten ' +
          amount(comparison.openCostsCents) + ' · Bank nach deren Vollzahlung ' + amount(comparison.bankAfterOpenCostsCents)));
        for (const option of comparison.options) {
          result.append(element('h4', option.label));
          appendSummary(result, [
            'Zu Beginn ' + amount(option.initialCents) + ' · erste Monatszahlung ' + amount(option.firstMonthlyCents),
            option.initialGapCents ? 'Sofortige Deckungslücke ' + amount(option.initialGapCents) :
              'Bank nach Anfangszahlung ' + amount(option.cashAfterEntryCents),
            ...(comparison.openCostsCents ? ['Deckungslücke nach Zahlung der offenen Kosten ' + amount(option.gapAfterOpenCostsCents)] : []),
            'Zahlungen insgesamt ' + amount(option.totalCents) + ' · Barwert ' + amount(option.presentValueCents),
            ...(option.effectiveAnnualRateBp === null ? [] : ['Effektivzins im Rechenangebot ' +
              (option.effectiveAnnualRateBp / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %']),
            ...(option.id === 'lease' ? ['Leasingvariante gewährt die Nutzung der Maschine.'] : []),
          ]);
          if (option.monthlyPaymentsCents.some(value => value > 0)) {
            const schedule = element('details');
            schedule.append(element('summary', 'Zahlungsplan · ' + option.label));
            appendSummary(schedule, option.monthlyPaymentsCents.map((value, index) => 'Monat ' + (index + 1) + ' · ' + amount(value)));
            result.append(schedule);
          }
        }
      } catch (error) {
        result.replaceChildren(element('p', error.message));
      }
    }), result);
  }
  if (state.actions.operations.some(action => action.id === 'machine-rent-mill')) {
    const planning = panel('CNC-Miete bis Monatsende vergleichen');
    planning.append(element('p', 'Die Vorschau führt nur bereits ausgelöste und automatisch fällige Vorgänge fort. Sie schließt keinen Mietvertrag.'));
    const result = element('section');
    result.setAttribute('aria-live', 'polite');
    planning.append(button('Bank mit und ohne CNC-Miete berechnen', () => {
      try {
        const { period, startingBankCents, withoutRent, withRent } = compareMachineRent(history);
        result.replaceChildren(element('p', period + ' · heute ' + amount(startingBankCents)));
        appendSummary(result, [
          'Ohne Miete · Monatsende ' + amount(withoutRent.closingBankCents),
          'Mit Miete · Monatsende ' + amount(withRent.closingBankCents) +
            (withRent.availableMill ? ' · CNC verfügbar' : ''),
          'CNC-Mietbeleg ' + withRent.rent.id + ' · ' + amount(withRent.rent.amountCents) +
            (withRent.rent.paid ? ' · bezahlt' : ' · offen'),
        ]);
      } catch (error) {
        result.replaceChildren(element('p', error.message));
      }
    }), result);
  }
  if (!internalSession || ref) {
    appendSummary(p, ['Offene Forderungen ' + amount(state.balances.receivable) + ' · offene Verbindlichkeiten ' + amount(-state.balances.payable), ...state.finance.summary.slice(1).filter(line => !line.startsWith('Gezogener Dispo'))]);
  } else {
    appendSummary(panel('Ergebnis und Steuern'), state.finance.summary.slice(2).filter(line => !line.startsWith('Gezogener Dispo')));
  }
  controls(p, 'credit', state.credit.actions);
  if (!internalSession || ref) appendEvidence(p, state.finance.evidence.filter(row => !ref || ref === row.orderId || ref === row.id).map(row => ({
    ...row, title: [journalTitles[row.kind] ?? row.title, row.orderId, row.documentId].filter(Boolean).join(' · '),
  })));
  appendSummary(p, state.vat.map(row => row.period + ' · Umsatzsteuer ' + amount(row.outputCents)
    + ' · Vorsteuer ' + amount(row.inputCents) + ' · ' + (row.paidDate ? (row.payableCents < 0 ? 'erstattet am ' : 'abgeführt am ') + row.paidDate
      : row.payableCents > 0 ? 'Zahllast ' + amount(row.payableCents) + ' · fällig ' + row.dueDate
      : row.payableCents < 0 ? 'Vorsteuerüberschuss ' + amount(-row.payableCents) : 'kein Zahlbetrag')));
  const refunds = state.vat.filter(row => row.payableCents < 0 && !row.paidDate).map(row => ({
    id: (row.approvedDate ? 'receive' : 'approve') + '-vat-refund:' + row.period,
    label: row.period + (row.approvedDate ? ' · Eingang der Erstattung buchen' : ' · Simulierte Zustimmung zur Erstattung erfassen'),
  }));
  controls(p, 'finance', [...state.actions.finance, ...state.costActions, ...refunds]);
  if (state.operatingPayables.length) {
    const payables = panel('Betriebskostenbelege');
    for (const row of state.operatingPayables) {
      const card = element('section');
      card.id = 'proof-' + row.id;
      card.append(element('p', row.title + ' · ' + isoDay(row.day) + ' · ' + amount(row.amount)
        + (row.paidDay === null ? ' · offen' : ' · bezahlt am ' + isoDay(row.paidDay))));
      if (row.dueDate) card.append(element('p', 'Modellfälligkeit ' + row.dueDate));
      if (row.paidDay === null) {
        const pay = button('Vollständig bezahlen', () => apply('finance', 'pay-cost:' + row.id));
        pay.disabled = state.balances.bank < row.amount;
        card.append(pay);
        if (pay.disabled) card.append(element('p', 'Bankguthaben reicht noch nicht aus.'));
      }
      payables.append(card);
    }
  }
  if (state.defaultScenario.actions.length || state.defaultScenario.orders.length) {
    const scenario = panel('Forderungsausfall erproben');
    appendSummary(scenario, state.defaultScenario.orders.map(id => id + ' · Ausfalltest vorgemerkt'));
    controls(scenario, 'credit-default', state.defaultScenario.actions.filter(row => !ref || row.id === ref));
  }
  if (state.taxPreparation) {
    const requests = panel('Steuer- und Abrechnungsunterlagen');
    for (const plan of state.taxPreparation.actions) {
      const request = element('section');
      request.append(element('h4', plan.title), element('p', plan.detail), link('Zum Beleg ' + plan.sourceId, 'finance:' + plan.sourceId),
        element('p', plan.decision));
      for (const [choice, label] of plan.choices) {
        request.append(button(label, () => apply('tax-preparation', { caseId: plan.caseId, period: plan.period, choice })));
      }
      requests.append(request);
    }
    for (const record of state.taxPreparation.records) {
      requests.append(element('p', record.id + ' · Unterlagen angefordert · ' + record.message));
    }
  }
  if (history[0]?.action === garageStart.action) {
    const period = state.date.slice(0, 7);
    const plan = panel('Bankreserve und Rohergebnis');
    if (!state.managementPeriods?.some(row => row.period === period)) {
      const input = (title, value) => {
        const label = element('label', title);
        const field = element('input');
        field.type = 'number';
        field.step = '0.01';
        field.value = value;
        label.append(field);
        plan.append(label);
        return field;
      };
      const reserve = input('Zielreserve in Euro', '1500');
      const grossProfit = input('Ziel-Rohergebnis in Euro', '500');
      plan.append(button('Monatsplan festlegen', () => apply('monthly-operating-plan', {
        bankReserveCents: Math.round(Number(reserve.value) * 100), grossProfitCents: Math.round(Number(grossProfit.value) * 100),
      })));
    }
    for (const row of state.managementPeriods ?? []) {
      plan.append(element('p', row.period + ' · Zielreserve ' + amount(row.bankReserveCents) +
        ' · Ziel-Rohergebnis ' + amount(row.grossProfitCents)));
      if (row.actual) plan.append(element('p', 'Ist Bank ' + amount(row.actual.bankCents) +
        ' · Abweichung ' + amount(row.actual.bankVarianceCents) + ' · Ist Rohergebnis ' + amount(row.actual.grossProfitCents) +
        ' · Abweichung ' + amount(row.actual.grossProfitVarianceCents)));
    }
    plan.append(element('p', 'Rohergebnis = Erlöse minus gebuchte Umsatzkosten.'));
  }
  for (const close of state.closes) {
    const period = close.period ?? close.month;
    const month = panel('Monatsabschluss · ' + period);
    month.id = 'proof-MONATSABSCHLUSS-' + period;
    const notice = stockValuationNotice(close);
    month.append(element('p', close.reconciliation === 'PASS' ?
      (notice.length ? 'Kontenabgleich bestanden' : 'Abgestimmt') : 'Siehe Kontenabgleich'));
    appendSummary(month, notice);
    if (close.personnelExpenseCents !== undefined) appendSummary(month, [
      'Personalaufwand ' + amount(close.personnelExpenseCents),
      'Offene Betriebskosten ' + amount(close.overheadPayableCents),
    ]);
    if (close.ownerDrawingsCents) appendSummary(month, ['Privatentnahme ' + amount(close.ownerDrawingsCents)]);
    if (close.licenseExpenseCents) appendSummary(month, ['Lizenzaufwand ' + amount(close.licenseExpenseCents)]);
    if (close.warrantyExpenseCents) appendSummary(month, ['Ersatzlieferungen ' + amount(close.warrantyExpenseCents)]);
    if (close.costReport) {
      const report = close.costReport;
      const details = element('details');
      details.append(element('summary', 'Betriebsabrechnungsbogen'));
      appendSummary(details, [
        'Fixkosten ' + amount(report.fixedCents) + ' · direkt verbrauchtes Material ' + amount(report.materialCents),
        'Leerkosten ' + amount(report.idleCents) + ' · Weiterbildung separat ' + amount(report.trainingCents),
        ...report.spaceShares.map(row => ({ production: 'Werkstatt', storage: 'Lager', office: 'Büro', staff: 'Personalraum' })[row.id]
          + ' · ' + row.squareMeters + ' m² · ' + amount(row.cents) + ' · ' + row.layoutId),
        ...report.centers.map(center => center.label + ' · ' + amount(center.cents) + ' · ' +
          center.usedMinutes + ' von ' + center.capacityMinutes + ' Minuten · Fertigung ' + amount(center.manufacturingCents) +
          ' · übrige Auftragsarbeit ' + amount(center.nonManufacturingCents) + ' · nicht verteilt ' + amount(center.idleCents) +
          (center.overCapacityMinutes ? ' · Kapazität überschritten' : '') +
          (center.sources.length ? ' · Belege ' + center.sources.map(source => source.id).join(', ') : '')),
        ...report.jobs.map(job => job.id + ' · Fixkostenanteil ' + amount(job.cents)),
        ...report.manufacturingPreview.map(row => row.orderId + ' · Fertigungsanteil ' + amount(row.cents) + ' · ' +
          ({ 'work-in-progress': 'unfertig', finished: 'fertig', sold: 'verkauft', 'replacement-delivered': 'als Ersatz ausgeliefert' })[row.stage] +
          (row.reviewRequired ? ' · Belegprüfung erforderlich' : '') + ' · Vorschau'),
      ]);
      month.append(details);
    }
  }
  if (ref) p.append(navigationForOrder(ref));
}

function renderInvestmentPlanner() {
  const investment = panel('Ausstattung und Werkstatt finanzieren');
  investment.append(link('Zur Finanzübersicht', 'finance'), element('p', 'Unverbindliche Rechnung mit Monatsraten. Die Rechnung löst weder einen Kauf noch eine Finanzierung aus.'));
  const property = state.propertyPurchase;
  const equipment = workplaceEquipment.map(item => ({ label: item.name, cost: item.price * 100 + taxCents(item.price * 100) }));
  const cases = property ? [{
    label: 'Werkstatt Garching', cost: property.fundingPlan.grossFundingCents, equity: property.fundingPlan.minimumEquityCents,
    annualBps: property.terms.annualRateBps, months: property.terms.termMonths,
  }, ...equipment] : equipment;
  const asset = select('Anschaffung', cases.map((row, id) => [String(id), row.label]));
  const makeNumber = (label, step) => {
    const tag = element('label', label);
    const field = element('input');
    Object.assign(field, { type: 'number', min: '0', step });
    tag.append(field);
    return { tag, field };
  };
  const equity = makeNumber('Eigenmittel in Euro', '0.01');
  const interest = makeNumber('Nominalzins pro Jahr in Prozent', '0.01');
  const term = makeNumber('Laufzeit in Monaten', '1');
  const result = element('p');
  result.setAttribute('role', 'status');
  function showResult() {
    try {
      const { cost } = cases[Number(asset.field.value)];
      const own = Math.round(equity.field.valueAsNumber * 100);
      const scenario = estimatePurchase({ cost, equity: own,
        annualBps: Math.round(interest.field.valueAsNumber * 100), months: term.field.valueAsNumber });
      const freeBank = Math.max(0, state.balances.bank + state.balances.creditPrincipal);
      result.textContent = ['Anschaffung ' + amount(cost), 'Kredit ' + amount(scenario.principal),
        'Monatsrate ' + amount(scenario.monthly), 'Letzte Rate ' + amount(scenario.last),
        'Zinsen ' + amount(scenario.interest), 'Gesamtzahlungen ' + amount(scenario.total),
        'Fehlende Eigenmittel ' + amount(Math.max(0, own - freeBank))].join(' · ');
    } catch (error) {
      result.textContent = error.message;
    }
  }
  function chooseAsset() {
    const { cost, equity: initial = Math.min(cost, Math.max(0, state.balances.bank + state.balances.creditPrincipal)),
      annualBps = 650, months = 24 } = cases[Number(asset.field.value)];
    equity.field.value = String(initial / 100);
    interest.field.value = String(annualBps / 100);
    term.field.value = String(months);
    showResult();
  }
  asset.field.addEventListener('change', chooseAsset);
  for (const { field } of [equity, interest, term]) field.addEventListener('input', showResult);
  investment.append(asset.tag, equity.tag, interest.tag, term.tag, result);
  chooseAsset();
}
function amount(cents) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
function select(label, entries) {
  const tag = element('label', label + ' ');
  const field = element('select');
  for (const [value, text] of entries) field.append(Object.assign(element('option', text), { value }));
  if (entries.length) field.value = entries[0][0];
  tag.append(field);
  return { tag, field };
}
function orderedChoices(choices, key) {
  let seed = 2166136261;
  for (const character of key) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  const ordered = choices.map((text, option) => ({ text, option }));
  for (let index = ordered.length - 1; index > 0; index--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const target = (seed >>> 0) % (index + 1);
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  }
  return ordered;
}

function renderLearning(ref) {
  const caseRef = ref?.startsWith('lernfall-') ? ref.slice('lernfall-'.length) : null;
  const pending = state.learning.pending;
  if (pending) {
    const p = panel('Offenes Lernereignis · ' + pending.orderId);
    p.append(element('p', pending.context), element('p', pending.question));
    const choices = group();
    const questionKey = 'stop:' + pending.id + ':' + pending.orderId + ':' + pending.proofId;
    for (const { text, option } of orderedChoices(pending.options, questionKey)) {
      choices.append(button(text, () => apply('learning', { type: 'stop-answer', id: pending.id, option })));
    }
    p.append(choices, navigationForOrder(pending.orderId));
  }
  for (const row of state.learning.proofs.filter(item => !caseRef && (!ref || item.orderId === ref))) {
    const p = panel(row.title + ' · ' + row.orderId);
    p.id = 'proof-' + row.id;
    p.append(element('p', row.context), element('p', row.question));
    if (row.answered) {
      const completed = state.learning.answered.find(answer => answer.kind === 'proof' && answer.id === row.id);
      p.append(element('p', (completed.correct ? 'Richtig. ' : 'Prüfe den Beleg. ') + completed.explanation));
    } else {
      const choices = group();
      for (const { text, option } of orderedChoices(row.options, 'proof:' + row.id)) {
        choices.append(button(text, () => apply('learning', { type: 'proof-answer', id: row.id, option })));
      }
      p.append(choices);
    }
    if (row.orderId) p.append(navigationForOrder(row.orderId));
  }
  renderGuidedLearning(caseRef);
  renderCatalog();
  if (ref && !caseRef) panel(ref).append(navigationForOrder(ref));
}

function renderGuidedLearning(caseRef) {
  const { orders, work } = state.operations;
  const cases = guidedCases({ orders, work, effects: state.effects, closes: state.closes });
  const answers = state.guidedAnswers ?? [];
  const heading = panel('Lernfälle aus deinem Betrieb');
  if (!cases.length) {
    heading.append(element('p', 'Beauftrage zuerst einen Einkauf für einen angenommenen Auftrag, um den ersten Lernfall zu öffnen.'));
    return;
  }
  for (const item of cases) heading.append(link(item.title, 'learning:lernfall-' + item.id));
  const next = guidedRecommendation(cases, answers);
  if (!caseRef && next) heading.append(link('Nächste passende Aufgabe', 'learning:lernfall-' + next.caseId + ':' + next.id));
  const item = cases.find(row => row.id === caseRef);
  if (!item) return;
  const scenario = panel(item.title);
  scenario.id = 'proof-lernfall-' + item.id;
  appendSummary(scenario, [item.decision, item.outcome, 'Beleg ' + item.sourceId]);
  for (const question of item.tasks) {
    const field = panel(question.prompt);
    field.id = 'proof-lernfrage-' + question.id;
    const area = catalogAreas.find(row => row.id === question.area);
    field.append(element('p', area.label), link('Zum Betriebsbeleg', question.route + ':lernfall-' + item.id));
    const reply = answers.find(row => row.id === question.id);
    if (reply) {
      field.append(element('p', (reply.correct ? 'Richtig. ' : 'Prüfe den Beleg. ') + reply.feedback));
    } else {
      const options = group();
      for (const { text, option } of orderedChoices(question.options, 'guided:' + question.id)) {
        options.append(button(text, () => apply('guided-learning', { caseId: item.id, sourceId: item.sourceId, id: question.id, option })));
      }
      field.append(options);
    }
  }
  if (item.tasks.every(question => answers.some(row => row.id === question.id))) {
    scenario.append(element('p', 'Auswertung · ' + item.debrief));
  }
}

function renderCatalog() {
  const p = panel('Wirtschaftsfachwirt-Katalog');
  p.append(element('p', catalog.regular.length + ' Fragen · ' + catalog.events.length + ' Lernereignisse'),
    link('Zur WBQ-/HQ-Prüfungsübung', 'examination'));
  if (state.study.latest) {
    const result = state.study.latest;
    const task = catalog.regular.find(row => row.id === result.questionId);
    p.append(element('p', (result.correct ? 'Richtig. ' : 'Prüfe die Lösung. ') + task.explanation));
  }
  if (state.study.active) {
    const task = catalog.regular.find(row => row.id === state.study.active.questionId);
    p.append(element('h4', task.question), element('p', task.context));
    const choices = group();
    for (const { text, option } of orderedChoices(task.options, 'study:' + task.id)) {
      choices.append(button(text, () => apply('study', { type: 'answer', id: task.id, option })));
    }
    p.append(choices);
  } else {
    const field = select('Prüfungsfach', [['all', 'Alle Fächer'], ...catalogAreas.map(row => [row.id, row.label])]);
    const level = select('Lernstufe', [['all', 'Alle Stufen'], ['basic', 'Grundwissen'],
      ['applied', 'Aufbauwissen'], ['transfer', 'Transferwissen']]);
    const mode = select('Lernmodus', [['rotation', 'Gemischt'], ['weakness', 'Schwächen gezielt üben'],
      ['transfer', 'Transfer üben']]);
    mode.field.addEventListener('change', () => {
      level.field.disabled = mode.field.value === 'transfer';
      if (level.field.disabled) level.field.value = 'transfer';
    });
    p.append(field.tag, level.tag, mode.tag, button('Nächste Lernfrage', () => apply('study', {
      type: 'draw', subject: field.field.value, tier: level.field.value, mode: mode.field.value,
    })));
    const eventTable = select('Lernereignis nach Fach', catalogAreas.map(row => [row.id, row.label]));
    const examples = element('section');
    const browse = () => {
      examples.replaceChildren();
      for (const item of catalog.events.filter(row => row.areaId === eventTable.field.value)) {
        const d = element('details');
        d.append(element('summary', item.question), element('p', item.context));
        const options = group();
        const feedback = element('p');
        feedback.setAttribute('role', 'status');
        for (const { text, option } of orderedChoices(item.options, 'event:' + item.id)) {
          options.append(button(text, () => {
            feedback.textContent = (option === item.correct ? 'Richtig. ' : 'Prüfe die Lösung. ') + item.explanation;
          }));
        }
        d.append(options, feedback);
        examples.append(d);
      }
    };
    eventTable.field.addEventListener('change', browse);
    p.append(eventTable.tag, button('Ereignisse anzeigen', browse), examples);
  }
}

function renderExam() {
  const exam = state.exam;
  const p = panel(exam.title);
  appendSummary(p, exam.summary);
  if (exam.active) {
    p.append(element('p', 'Verbleibend: ' + exam.remainingMinutes + ' Übungsminuten'));
    const invoice = state.effects.findLast(row => row.kind === 'customer-invoice');
    if (invoice) p.append(link('Betriebsbeleg zur Rechnung ' + invoice.invoiceId,
      'finance:' + invoice.orderId + ':examination'));
    const delivery = state.effects.findLast(row => row.kind === 'purchase-receipt');
    if (delivery?.movementId) p.append(link('Betriebsbeleg zum Wareneingang',
      'inventory:' + delivery.movementId + ':examination'));
  }
  controls(p, 'exam', exam.actions);
  appendEvidence(p, exam.evidence);
  for (const task of exam.tasks) {
    const q = panel(task.prompt);
    const label = element('label', 'Antwort ');
    const field = element(task.kind === 'proof' ? 'select' : task.kind === 'text' ? 'textarea' : 'input');
    if (task.kind === 'proof') {
      field.append(Object.assign(element('option', 'Beleg auswählen'), { value: '' }));
      for (const { text } of orderedChoices(task.choices, 'exam:' + task.id)) {
        field.append(Object.assign(element('option', text), { value: text }));
      }
    }
    if (task.kind === 'numeric') field.inputMode = 'decimal';
    if (task.kind === 'text') field.maxLength = 4000;
    field.value = String(drafts.get(task.id) ?? task.value ?? '');
    field.addEventListener('input', () => drafts.set(task.id, field.value));
    label.append(field);
    q.append(label);
  }
  for (const entry of exam.pendingAssessment) {
    const assessment = panel(entry.title + ' · Rubrikbewertung');
    const label = element('label', 'Gesamtpunkte ' + entry.min + ' bis ' + entry.max + ' ');
    const input = Object.assign(element('input'), { type: 'number', min: entry.min, max: entry.max });
    label.append(input);
    assessment.append(label, button('Punkte übernehmen', () => {
      if (input.value && input.checkValidity()) apply('exam', {
        type: entry.eventType ?? 'written-assessment', id: entry.id, value: input.valueAsNumber,
      });
    }));
  }
  for (const row of exam.debrief) {
    const record = panel(row.title + ' · Auswertung');
    record.append(element('p', row.autoPoints + ' automatisch ermittelte Punkte von ' + row.maxPoints));
    for (const criterion of row.criteria) {
      record.append(element('h4', criterion.prompt), element('p', criterion.solution), element('p', criterion.rubric.join(' ')));
    }
    appendEvidence(record, row.evidence);
  }
}

function renderFormationCapital() {
  const view = panel('UG oder GmbH gründen');
  view.append(element('p', 'Kapitalbedarf einer Bargründung mit einem Geschäftsanteil prüfen. Die Gesellschaft wird neben deinem Einzelunternehmen geplant.'));
  const form = element('select');
  for (const [value, label] of [['ug', 'UG (haftungsbeschränkt)'], ['gmbh', 'GmbH']]) {
    form.append(Object.assign(element('option', label), { value }));
  }
  const capital = Object.assign(element('input'), { type: 'number', min: '1', step: '1', value: '1000' });
  const paid = Object.assign(element('input'), { type: 'number', min: '0', step: '0.01', value: '1000' });
  for (const [label, field] of [['Rechtsform', form], ['Stammkapital in €', capital], ['Geplante Einzahlung in €', paid]]) {
    const fieldLabel = element('label', label + ' ');
    fieldLabel.append(field);
    view.append(fieldLabel);
  }
  const result = element('p');
  result.setAttribute('role', 'status');
  view.append(button('Kapitalbedarf prüfen', () => {
    try {
      if (!/^\d+$/.test(capital.value) || !/^\d+(?:\.\d{1,2})?$/.test(paid.value)) {
        throw new RangeError('Bitte prüfe die Eingaben für Stammkapital und Einzahlung.');
      }
      const check = assessFormationCapital(form.value, Number(capital.value), Math.round(Number(paid.value) * 100));
      result.textContent = 'Für die Anmeldung erforderlich: ' + amount(check.minimumPaidCents) +
        ' · Noch einzuzahlen: ' + amount(check.missingCents) + ' · Ausstehende Stammeinlage: ' + amount(check.outstandingCents) +
        (check.missingCents ? '' : ' · Kapitalanforderung für die Anmeldung erfüllt.');
    } catch (error) {
      result.textContent = error.message;
    }
  }), result);
}

function renderTransferComparison(section, evidence, preview) {
  const { representation, customerConsent, landlordConsent, purchase } = evidence;
  const rows = [
    ['Haftung',
      'Du haftest persönlich, auch mit deinem Privatvermögen. Frühere Pflichten entfallen durch den Verkauf nicht automatisch.',
      'Für Schulden der UG haftet grundsätzlich ihr Vermögen. Eine gesetzliche Haftung für frühere Betriebssteuern kann hinzukommen.'],
    ['Vertretung',
      'Du handelst als Inhaber und Verkäufer.',
      'Du handelst als Geschäftsführer. Für den Kauf auf beiden Seiten braucht es die Befreiung von § 181 BGB.' +
        (preview ? ' Die Spielakte weist sie nach.' : '')],
    ['Kapital und Zahlung',
      'Kein gesetzliches Mindeststammkapital. Bank heute: ' + amount(state.balances.bank) + '.',
      amount(state.companyAccount.paidCapitalCents) + ' Stammkapital vollständig eingezahlt. Bank heute: ' +
        amount(state.companyAccount.bankCents) + '.' + (preview ? ' Kaufpreis: ' + amount(purchase.priceCents) + '.' : '')],
    ['Laufende Verträge',
      preview ? 'Du bist Vertragspartner für O001 und die Garagenmiete. O002 ist nur eine Anfrage und bleibt bei dir.' :
        'Die bestehenden Verträge bleiben bei dir. Offene Verpflichtungen müssen einzeln geklärt werden.',
      preview ? 'Mit Zustimmung von Kunde und Vermieter übernimmt die UG O001 und die Garagenmiete.' :
        'Die UG übernimmt erst nach Prüfung der Verträge und erforderlichen Zustimmungen.'],
  ];
  const comparison = element('table');
  comparison.className = 'transfer-comparison';
  const header = element('thead');
  const columns = element('tr');
  for (const title of ['Einzelunternehmen', 'UG (haftungsbeschränkt)']) {
    columns.append(Object.assign(element('th', title), { scope: 'col' }));
  }
  header.append(columns);
  comparison.append(header);
  for (const [topic, owner, company] of rows) {
    const group = element('tbody');
    const heading = element('tr');
    heading.append(Object.assign(element('th', topic), { colSpan: 2, scope: 'rowgroup' }));
    const cells = element('tr');
    cells.append(element('td', owner), element('td', company));
    group.append(heading, cells);
    comparison.append(group);
  }
  section.append(comparison);
  if (!preview) return;
  const details = element('details');
  details.append(element('summary', 'Belege für diesen Spielfall'));
  appendSummary(details, [
    'Vertretung · ' + representation.protocol + ' · Befreiung von § 181 BGB · Urkunde ' +
      representation.notaryReference + ' · Register ' + representation.registerNumber,
    'Kundenzustimmung · ' + customerConsent.customer + ' · ' + customerConsent.contractId + ' · ' +
      customerConsent.units + ' Montageplatten · ' + amount(customerConsent.netCents) + ' netto',
    'Vermieterzustimmung · ' + landlordConsent.premises + ' · ' + amount(landlordConsent.monthlyRentCents) + ' monatlich',
    'Kaufvertrag · ' + purchase.id + ' · ' + amount(purchase.priceCents) + ' sofort aus der UG-Bank',
    'Bewertung · Werkbank und Spannmittel 420 € · Handwerkzeug 90 € · Restbuchwerte 0 €',
    'Steuerbeleg · Geschäftsveräußerung im Ganzen ohne Umsatzsteuerausweis',
  ]);
  section.append(details);
}

function renderFormationRecord() {
  const view = panel('Gründungsakte');
  const formation = state.formation;
  view.append(element('p', 'Privatkonto für die Gründung ' + amount(state.privateAccount?.balanceCents ?? formationPrivateOpeningCents)));
  const input = (label, options = {}) => {
    const field = Object.assign(element('input'), options);
    const wrapper = element('label', label + ' ');
    wrapper.append(field);
    view.append(wrapper);
    return field;
  };
  const submit = (label, event) => view.append(button(label, () => apply('formation-record', event())));

  if (!formation) {
    const form = element('select');
    for (const [value, label] of [['ug', 'UG (haftungsbeschränkt)'], ['gmbh', 'GmbH']]) {
      form.append(Object.assign(element('option', label), { value }));
    }
    const formLabel = element('label', 'Rechtsform ');
    formLabel.append(form);
    view.append(formLabel);
    const name = input('Firmenname ohne Rechtsformzusatz', { value: 'Münchner Werkstatt' });
    const seat = input('Sitz', { value: 'München' });
    const purpose = input('Unternehmensgegenstand', { value: 'Metallverarbeitung' });
    const capital = input('Stammkapital in €', { type: 'number', min: '1', step: '1', value: '1000' });
    form.addEventListener('change', () => { capital.value = form.value === 'gmbh' ? '25000' : '1000'; });
    submit('Separate Gründungsakte anlegen', () => ({ type: 'prepare', form: form.value, name: name.value,
      seat: seat.value, businessPurpose: purpose.value, capitalEuros: Number(capital.value) }));
    return;
  }

  if (state.businessTransfer) {
    const transfer = state.businessTransfer;
    appendSummary(view, [formation.firm + ' · Betriebsübernahme am ' + isoDay(transfer.day),
      'Einzelunternehmen → UG · ' + amount(transfer.priceCents) + ' einmalig bezahlt',
      'O001 und Garagenmiete übernommen · Anfrage O002 bleibt beim Einzelunternehmen',
      'Werkbank und Spannmittel 420 € · Handwerkzeug 90 €']);
    const { seller, evidence, priceCents } = transfer;
    const { customerConsent: order, landlordConsent: rent } = evidence;
    view.append(element('h3', 'Stichtagsvergleich · ' + isoDay(transfer.day)));
    const sale = seller.journal.find(entry => entry.documentId === transfer.id);
    const received = sale.lines.find(line => line.account === 'bank').debitCents;
    const before = seller.balances.bank - received;
    const capital = formation.contribution.paidCents;
    appendSummary(view, [
      'Bank Einzelunternehmen · ' + amount(before) + ' → ' + amount(before + received),
      'Bank UG · ' + amount(capital) + ' → ' + amount(capital - priceCents),
      'Kaufpreis ' + amount(priceCents) + ' · Umsatzsteuer ' + amount(evidence.tax.vatCents),
      ...transfer.assets.map((asset, index) => (index === 0 ? 'Werkbank und Spannmittel' : 'Handwerkzeug') +
        ' · bisheriger Buchwert ' + amount(asset.bookValueCents) + ' · Erwerbsaufwand UG ' + amount(asset.netCents)),
      order.contractId + ' · ' + order.units + ' Stück · ' + amount(order.netCents) + ' netto · Einzelunternehmen → UG',
      rent.premises + ' · ' + amount(rent.monthlyRentCents) + ' monatlich · Einzelunternehmen → UG',
      'Zustimmungen von Kunde und Vermieter liegen vor. O002 bleibt beim Einzelunternehmen gesperrt.',
      'Die Beträge gelten am Übergabetag. Frühere Pflichten können fortbestehen.',
    ]);
    view.append(link('Auftrag O001 fortführen', 'orders:O001'), link('Buchungen ansehen', 'finance:belege'));
    return;
  }
  appendSummary(view, [formation.firm + ' · ' + formation.seat + ' · ' + formation.businessPurpose,
    formation.id + ' · Stammkapital ' + amount(formation.capitalEuros * 100),
    'Du übernimmst im Gründungsfall den Geschäftsanteil und die Geschäftsführung.',
    'Das Einzelunternehmen läuft weiter. Diese Akte sammelt Belege für die spätere Betriebsfreigabe.',
    'Bank der Gesellschaft ' + amount(state.companyAccount?.bankCents ?? 0)]);
  if (formation.transfer) view.append(link('Zur Buchung der Gründungseinlage', 'finance:' + formation.transfer.id));
  if (formation.notary) view.append(element('p', 'Notarielle Urkunde ' + formation.notary.reference));
  if (formation.contribution) view.append(element('p', 'Einzahlungsbeleg ' + formation.contribution.reference +
    ' · ' + amount(formation.contribution.paidCents) + ' · ausstehende Einlage ' + amount(formation.contribution.outstandingCents)));
  if (formation.submission) view.append(element('p', 'Anmeldung ' + formation.submission.reference));
  if (formation.registration) view.append(element('p', 'Registerbeleg im Spiel erfasst · ' + formation.registration.court +
    ' · ' + formation.registration.number + ' · ' + isoDay(formation.registration.day) + ' · ' +
    (formation.transfer ? 'Einkauf durch Geschäftsführung verfügbar' : 'Betriebsfreigabe ausstehend')));
  if (formation.stage === 'prepared') {
    const reference = input('Aktenzeichen des notariellen Gründungsbelegs');
    submit('Notarielle Urkunde erfassen', () => ({ type: 'notarize', reference: reference.value }));
  } else if (!formation.transfer && (formation.stage === 'notarized' || formation.contribution)) {
    const { minimumPaidCents } = assessFormationCapital(formation.form, formation.capitalEuros, 0);
    const payment = input('Einzahlung vom Privatkonto in €', { type: 'number', min: '0.01', step: '0.01',
      value: String((formation.contribution?.paidCents ?? minimumPaidCents) / 100) });
    submit('Gründungseinlage einzahlen', () => ({ type: 'fund-contribution',
      paidCents: /^\d+(?:\.\d{1,2})?$/.test(payment.value) ? Math.round(Number(payment.value) * 100) : null }));
  } else if (formation.stage === 'contribution-documented') {
    const reference = input('Aktenzeichen der Handelsregisteranmeldung');
    submit('Handelsregisteranmeldung erfassen', () => ({ type: 'submit-register', reference: reference.value }));
  } else if (formation.stage === 'submitted') {
    const court = input('Registergericht');
    const number = input('Registernummer');
    submit('Registerbeleg im Spiel erfassen', () => ({ type: 'record-register', court: court.value, number: number.value }));
  } else if (formation.registration && formation.transfer) {
    if (formation.form === 'ug' && formation.capitalEuros === 12500) {
      const transfer = panel('Betriebsübernahme · Fall 7. Januar 2027');
      const action = { type: 'transfer', evidence: transferEvidence(formation) };
      let preview;
      try {
        preview = projectRun([...history, { domain: 'formation-record', action }]);
      } catch (error) {
        transfer.append(element('p', 'Übernahme gesperrt · ' + error.message));
      }
      renderTransferComparison(transfer, action.evidence, preview);
      if (preview) {
        transfer.append(element('p', 'Bank danach · UG ' + amount(preview.balances.bank) +
          ' · Einzelunternehmen ' + amount(preview.businessTransfer.seller.balances.bank)));
        transfer.append(button('Betrieb für 510 € übernehmen', () => apply('formation-record', action)));
      }
    }
    if (!formation.purchaseOffer) {
      submit('Privatangebot für Ständerbohrmaschine ansehen', () => ({ type: 'request-private-offer', actorId: formation.managingDirectorId }));
    } else {
      const offer = formation.purchaseOffer;
      view.append(element('p', offer.label + ' · ' + offer.seller + ' · Festpreis ' + amount(offer.priceCents)));
      if (formation.purchase) {
        view.append(link('Zum Kaufbeleg der Gesellschaft', 'finance:' + formation.purchase.assetId),
          link('Zur Maschine im Gesellschaftsinventar', 'inventory:' + formation.purchase.assetId));
      } else {
        const covered = state.companyAccount.bankCents >= offer.priceCents;
        const accept = button('Als Geschäftsführung annehmen und bei Übergabe bezahlen', () =>
          apply('formation-record', { type: 'accept-private-offer', offerId: offer.id, actorId: formation.managingDirectorId }));
        accept.disabled = !covered;
        if (!covered) view.append(element('p', 'Gesellschaftsbank reicht für den Kauf nicht aus.'));
        view.append(accept);
      }
    }
  }
}

function renderSave() {
  const p = panel('Gesamten Betrieb sichern');
  p.append(button('Spielstand exportieren', async () => {
    if (busy) return;
    busy = true;
    try {
      const text = await exportRun([...history, ...examDraftEvents()]);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      Object.assign(element('a'), { href: url, download: 'werkstatt-v13.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Spielstand exportiert.';
    } catch (error) { status.textContent = error.message; }
    finally { busy = false; }
  }), button('Neuen Betrieb starten', () => {
    if (busy || !confirm('Den laufenden Betrieb durch einen neuen ersetzen?')) return;
    history = [garageStart];
    drafts.clear();
    state = projectRun(history);
    render();
  }));
  const label = element('label', 'Gesamten Spielstand laden ');
  const file = Object.assign(element('input'), { type: 'file', accept: '.json,application/json' });
  label.append(file);
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected || busy) return;
    busy = true;
    try {
      const result = await importRun(await selected.text());
      history = result.events;
      drafts.clear();
      state = result.projection;
      status.textContent = 'Betrieb und Lernstand wiederhergestellt.';
      render();
    } catch (error) { status.textContent = error.message; }
    finally { busy = false; }
  });
  p.append(label);
}

function renderMail(limit) {
  const box = panel(limit ? 'Neueste Nachrichten' : 'Postfach');
  const messages = limit ? state.mail.slice(0, limit) : state.mail;
  if (!messages.length) box.append(element('p', 'Keine Nachrichten.'));
  for (const message of messages) {
    const row = element('section');
    const order = message.orderId ? state.operations.orders.find(row => row.id === message.orderId) : null;
    const product = order && state.operations.products.find(row => row.id === order.productId);
    const title = element(message.read ? 'span' : 'strong', message.title + (product ? ' · ' + product.name : ''));
    row.append(title, element('p', isoDay(message.day) + (message.deadline ? ' · Antwort bis ' + message.deadline : '')));
    if (message.receivable) {
      appendSummary(row, [
        'Beleg ' + message.id + ' · wirksam am ' + isoDay(message.effectiveDay) + ' · Periode ' + message.period,
        'Simulierter Verfahrensbericht: ' + amount(message.amount) +
          ' sind laut dokumentierter Feststellung auf absehbare Zeit nicht durchsetzbar.',
        'Der offene Posten beträgt ' + amount(message.receivable.outstandingCents) + '.',
        ...(message.receivable.paidCents ? ['Auf den offenen Posten gezahlt ' + amount(message.receivable.paidCents)] : []),
        ...(message.receivable.recoveredCents ? ['Auf den abgeschriebenen Betrag nachträglich eingegangen ' +
          amount(message.receivable.recoveredCents)] : []),
      ]);
      if (message.correctionPending) row.append(element('p', 'Berichtigungsfall offen · Monatsabschluss bleibt gespeichert.'));
      else if (message.bookedDay !== undefined) row.append(element('p', 'Ausfall gebucht am ' + isoDay(message.bookedDay)));
      else row.append(button('Geprüften Ausfall buchen', () => apply('confirm-receivable-case', message.id)));
      row.append(link('Zur Rechnung ' + message.invoiceId, 'finance:' + message.orderId));
    } else if (message.supplierNotice) {
      row.append(link('Zum Lieferantenbeleg ' + message.invoiceId, 'finance:' + message.orderId));
    } else if (message.orderId) row.append(link('Zur Anfrage ' + message.orderId, 'orders:' + message.orderId));
    if (message.rows) appendSummary(row, message.rows.map(entry => entry.size + ' · '
      + (entry.averageCents === null ? 'zu wenige Vergleichsangebote' : amount(entry.averageCents) + ' Ø netto')));
    if (!message.read) row.append(button('Als gelesen markieren', () => apply('mail', message.id)));
    box.append(row);
  }
  if (limit) box.append(link('Zum Postfach', 'mail'));
}

function renderMarketing() {
  const campaign = panel('Marketing und Kundenansprache');
  if (internalSession && state.marketing.actions.length) {
    for (const action of state.marketing.actions) {
      const cost = campaignCostCents(action.id);
      const card = element('section');
      const budgetCap = element('label', 'Budgetobergrenze');
      const budget = element('input');
      Object.assign(budget, { type: 'range', min: '0', max: String(cost), step: '100', value: '0' });
      const release = button('Kampagne freigeben', () => apply('marketing', action.id));
      const selected = element('output');
      function showBudget() {
        selected.textContent = amount(budget.valueAsNumber);
        budget.setAttribute('aria-valuetext', selected.textContent);
        release.disabled = budget.valueAsNumber < cost;
      }
      budget.addEventListener('input', showBudget);
      showBudget();
      budgetCap.append(budget);
      card.append(element('h4', action.label), budgetCap, selected, release);
      campaign.append(card);
    }
    campaign.append(link('Lernen und Prüfung öffnen', 'learning'));
  } else {
    controls(campaign, 'marketing', state.marketing.actions);
  }
  appendSummary(campaign, state.marketing.history.map(row => row.title + ' · ' + amount(row.amount) + ' · ' +
    (row.appliedOrderId ? 'Anfrage ' + row.appliedOrderId : 'Passende Anfrage steht aus')));
}

function renderNavigation() {
  const labels = internalSession ? internalSections : sections;
  nav.replaceChildren(...Object.entries(labels).map(([route, label]) => link(label, route)));
}

function render() {
  const [route, target, returnTo] = location.hash.slice(1).split(':');
  const shortReturn = route !== 'learning' && target?.startsWith('lernfall-');
  const ref = shortReturn ? undefined : target;
  const learningReturn = shortReturn ? target : returnTo;
  const labels = internalSession ? internalSections : sections;
  const current = internalSession && route === 'finance' && ref === 'standortkauf' ? 'location' :
    internalSession && route === 'examination' ? 'learning' : Object.hasOwn(labels, route) ? route : 'dashboard';
  heading.textContent = labels[current];
  dayLabel.textContent = 'Betriebsdatum · ' + state.date;
  for (const tab of nav.querySelectorAll('a')) {
    if (tab.hash === '#' + current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  body.replaceChildren();
  const day = panel('Betrieb fortsetzen');
  if (learningReturn?.startsWith('lernfall-')) day.append(link('Zurück zum Lernfall', 'learning:' + learningReturn));
  if (returnTo === 'examination' && state.exam.active) day.append(link('Zurück zur Prüfungsübung', 'examination'));
  if (state.actions.clock) day.append(button('Nächsten Tag starten', () => apply('clock', 'next-day')));
  else day.append(link('Offenes Lernereignis beantworten', 'learning'));
  if (current === 'dashboard') {
    const overview = panel('Übersicht');
    bankLabel(overview);
    if (state.operations.premises) {
      const premises = state.operations.premises;
      appendSummary(overview, [premises.name + ' · ' + premises.area + ' m² · Monatsmiete ' + amount(premises.monthlyRentCents),
        ...(premises.pendingMove ? ['Standortwechsel zum nächsten Monatsbeginn vereinbart'] : [])]);
    }
    appendSummary(overview, ['Nachfrageindex ' + state.market.demandIndex + ' · Materialpreisindex ' + state.market.materialIndex +
      ' · Ruf ' + state.reputation]);
    renderMail(3);
    const daily = panel('Tagesfragen');
    daily.append(element('p', state.daily.answered + ' von ' + state.daily.limit + ' heute beantwortet'));
    if (state.daily.latest) {
      const { correct, delta, explanation } = state.daily.latest;
      const feedback = element('p', (correct ? 'Richtig. ' : 'Prüfe die Lösung. ') + explanation +
        ' · Ruf ' + (delta >= 0 ? '+' : '') + delta.toLocaleString('de-DE'));
      feedback.setAttribute('role', 'status');
      daily.append(feedback);
    }
    const question = state.daily.next;
    if (question) {
      daily.append(element('h4', question.question), element('p', question.context));
      const options = group();
      for (const { text, option } of orderedChoices(question.options, 'daily:' + question.id)) {
        options.append(button(text, () => apply('daily-learning', { id: question.id, option })));
      }
      daily.append(options);
    } else {
      daily.append(element('p', 'Die nächsten Tagesfragen stehen am nächsten Spieltag bereit.'));
    }
  } else if (current === 'mail') renderMail();
  else if (current === 'management' && internalSession && ref === 'rechtsform') {
    panel('Gesellschaftsform vorbereiten').append(link('Zurück zur Betriebsführung', 'management'),
      element('p', 'Hier planst du eine Gesellschaft neben dem Einzelunternehmen.'));
    renderFormationCapital();
    if (history[0]?.action === garageStart.action) renderFormationRecord();
  }
  else if (current === 'management') {
    if (internalSession) {
      renderOperatingGoals(panel('Unternehmensziele'), { goals: state.operatingGoals ?? {},
        projection: state, onDecision: action => apply('operating-goals', action) });
      if (state.directApproach) renderDirectApproach();
      renderDirectApproachReviews();
    }
    const p = panel('Einkaufsfreigaben und Betriebskennzahlen');
    const { metrics } = state.management;
    appendSummary(p, ['Aufträge ' + metrics.orders + ' · offen ' + metrics.open + ' · bezahlt ' + metrics.finished,
      'Fertigung ' + metrics.manufacturingMinutes + ' min · Unterweisung ' + metrics.trainingMinutes + ' min',
      'Erlöse abzüglich gebuchter Herstellkosten ' + amount(metrics.contributionCents),
      'Kundenware zur Prüfung · gesperrt ' + metrics.heldCustomerUnits + ' Stück · zurückgegeben ' + metrics.returnedCustomerUnits + ' Stück']);
    controls(p, 'management', state.management.actions);
    appendEvidence(p, state.management.evidence);
    if (state.projectCase) {
      const project = panel(state.projectCase.title);
      project.append(link('Verknüpfter Auftrag ' + state.projectCase.orderId, 'orders:' + state.projectCase.orderId));
      appendSummary(project, state.projectCase.summary);
      appendEvidence(project, state.projectCase.evidence);
      controls(project, 'project-case', state.projectCase.actions);
    } else if (state.projectCandidates?.length) {
      const project = panel('Projektmoderation');
      const choice = select('Fertigungsauftrag', state.projectCandidates.map(id => [id, id]));
      project.append(choice.tag, button('Projektmoderation starten', () => apply('project-case-start', choice.field.value)));
    }
    if (state.management.weeks?.length) {
      const weeks = panel('Letzte abgeschlossene Betriebswochen');
      appendSummary(weeks, state.management.weeks.map(week => isoDay(week.startDay) + ' bis ' + isoDay(week.endDay) +
        ' · ' + week.manufacturingMinutes + ' min Fertigung · ' + week.trainingMinutes + ' min Unterweisung · ' +
        week.finishedOrders + ' fertiggestellte Aufträge'));
    }
    for (const plan of state.measures?.pending ?? []) {
      const card = panel('Engpassentscheidung · ' + plan.orderId);
      card.append(element('p', 'Konkurrierender Auftrag ' + plan.competingOrderId));
      const profile = select('Zielgewichtung', measureProfiles.map(row => [row.id, row.label]));
      const periods = (state.managementPeriods ?? []).filter(({ actual }) => actual &&
        (actual.bankVarianceCents < 0 || actual.grossProfitVarianceCents < 0));
      const source = periods.length ? select('Monatsvergleich zuordnen',
        [['', 'Ohne Bezug'], ...periods.map(row => [row.period, row.period + ' · Ziel unterschritten'])]) : null;
      const alternatives = element('section');
      function showAlternatives() {
        const profileId = profile.field.value || measureProfiles[0].id;
        const comparison = weighMeasures(plan, profileId);
        alternatives.replaceChildren(element('p', comparison.criteria.map((criterion, index) =>
          criterion + ' ' + comparison.weights[index] + ' %').join(' · ')));
        for (const option of comparison.alternatives) {
          alternatives.append(element('p', option.label + ' · Nutzwert ' +
            option.score.toLocaleString('de-DE') + ' von 5. ' + option.detail),
          button(option.label + ' freigeben', () => apply('measure-selection',
            { orderId: plan.orderId, profileId, measureId: option.id,
              ...(source?.field.value ? { sourcePeriod: source.field.value } : {}) })));
        }
      }
      profile.field.addEventListener('change', showAlternatives);
      card.append(profile.tag, ...(source ? [source.tag] : []), alternatives);
      showAlternatives();
    }
    for (const decision of state.measures?.decisions ?? []) {
      const card = panel('Freigegebene Maßnahme · ' + decision.orderId);
      card.append(element('p', decision.operationLabel + ' · ' + decision.date + ' · ' + decision.id),
        link('Zum Auftrag ' + decision.orderId, 'orders:' + decision.orderId));
      if (decision.source) card.append(link('Zum Monatsvergleich ' + decision.source.period, 'finance:' + decision.source.id));
    }

    if (internalSession) {
      panel('Gesellschaftsform').append(button('Gesellschaftsformwechsel vorbereiten',
        () => { location.hash = 'management:rechtsform'; }));
    } else {
      renderFormationCapital();
      if (history[0]?.domain === garageStart.domain && history[0].action === garageStart.action) renderFormationRecord();
    }
    const legal = panel('Rechtsformen und Vertretung üben');
    legal.append(element('p', 'Die Übung wird im Spielstand gespeichert. Dein Betrieb behält seine Rechtsform.'));
    for (const scenario of [...LEGAL_FORM_CASES, ...LEGAL_FORM_QUALITY_CASES]) {
      const exercise = element('details');
      exercise.append(element('summary', scenario.title), element('p', scenario.scenario));
      const results = state.legalForms.entries.filter(row => row.caseId === scenario.id);
      for (const result of results) {
        exercise.append(element('p', (result.allowed ? 'Freigegeben. ' : 'Gesperrt. ') + result.feedback));
      }
      for (const option of scenario.options.filter(row => !results.some(result => result.optionId === row.id))) {
        exercise.append(button(option.label, () => apply('legal-form', { caseId: scenario.id, optionId: option.id })));
      }
      exercise.open = results.length > 0;
      legal.append(exercise);
    }
  } else if (current === 'finance') renderFinance(ref);
  else if (current === 'learning') {
    if (internalSession) {
      const modes = panel('Lernbereich');
      modes.append(link('Lernkarten und betriebliche Lernfälle', 'learning'),
        link('WBQ-/HQ-Prüfungsübung', 'examination'));
    }
    if (route === 'examination') renderExam();
    else renderLearning(ref);
  }
  else if (current === 'examination') renderExam();
  else if (current === 'storage') renderSave();
  else if (current === 'market') {
    const p = panel(state.market.title);
    appendSummary(p, ['Nachfrageindex ' + state.market.demandIndex, 'Materialpreisindex ' + state.market.materialIndex]);
    if (state.economy) {
      const { phase, period, spi } = state.economy;
      const creditRate = state.credit.annualRateBps === null ? 'Referenzsatz offen' :
        (state.credit.annualRateBps / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' % p.a.';
      const macro = panel('Konjunktur und Preise');
      appendSummary(macro, [phase + ' · ' + period, 'Gewichteter Spielpreisindex ' + spi.index.toFixed(2),
        'Auslandsnachfrage ' + state.economy.foreignDemand + ' · wirkt auf Anfragen exportorientierter Inlandskunden',
        'Importkostenindex ' + state.economy.importCost + ' · wirkt auf neue Materialangebote',
        'Modell-Leitzins ' + (state.economy.mroBps / 100).toFixed(2) + ' % · Dispozins ' + creditRate,
        'Lieferzeitaufschlag ' + state.market.supplyDays + ' Tag(e) bei betroffenen Lieferanten',
        'Inflation zum Vormonat ' + (spi.monthOverMonthInflation === null ? 'noch keine Vergleichsdaten' : spi.monthOverMonthInflation.toFixed(2) + ' %'),
        'Inflation zum Vorjahr ' + (spi.yearOverYearInflation === null ? 'noch keine Vergleichsdaten' : spi.yearOverYearInflation.toFixed(2) + ' %')]);
    }
    if (internalSession) {
      renderEconomicHistory(panel, element);
    } else {
      controls(p, 'market', state.actions.market);
      renderMarketing();
    }
    if (state.economy?.policies.length) {
      const policy = panel('Wirtschaftspolitik');
      appendSummary(policy, state.economy.policies.map(row => row.label + ' · ' +
        (row.active ? 'wirksam in diesem Monat' : 'angekündigt für den Folgemonat') + ' · ' + row.detail));
    }
  } else {
    renderOperations(current, ref);
    if (internalSession && current === 'products' && !ref) renderMarketing();
  }
  if (ref) {
    const focusRef = current === 'learning' && ref.startsWith('lernfall-') && returnTo ? 'lernfrage-' + returnTo : ref;
    const target = document.getElementById('proof-' + focusRef);
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    }
  }
}
renderNavigation();
window.addEventListener('hashchange', render);
render();
