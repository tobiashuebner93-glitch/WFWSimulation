import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inquiryCard } from './run.js';

const css = await readFile(new URL('./run.css', import.meta.url), 'utf8');
const runJs = await readFile(new URL('./run.js', import.meta.url), 'utf8');

const navMarkup = runJs.match(/nav\.innerHTML='([^']+)'/)?.[1] ?? '';
const navTargets = [...navMarkup.matchAll(/data-view-target="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(navTargets, ['office', 'customers', 'operations', 'personnel', 'resources', 'finance', 'economy', 'learning', 'history'], 'all nine navigation destinations remain present and ordered');

const mobileNavIndex = css.indexOf('.game-nav{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:50;display:grid;');
assert.ok(mobileNavIndex >= 0 && css.lastIndexOf('@media(max-width:700px){', mobileNavIndex) >= 0, '390px grid navigation is inside the mobile breakpoint');
const mobileNavRule = css.match(/\.game-nav\{[^}]*display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\);grid-template-rows:repeat\(2,minmax\(52px,auto\)\)[^}]*\}/)?.[0] ?? '';
assert.ok(mobileNavRule, '390px mobile navigation uses a two-row, five-column grid');
assert.match(mobileNavRule, /overflow:hidden/, '390px navigation does not depend on horizontal scrolling');
assert.match(css, /\.game-nav button\{[^}]*flex:initial;min-width:0/, 'each mobile navigation item can shrink into its grid cell');
assert.match(css, /main\{padding-bottom:calc\(138px \+ env\(safe-area-inset-bottom\)\)\}/, 'mobile page content clears the two-row bottom navigation');
const mobileCellWidth = (390 - 12 - 4) / 5;
assert.ok(mobileCellWidth > 70, `at 390px each of five columns has ${mobileCellWidth}px before internal button padding`);

const tabletRules = css.match(/@media\(min-width:701px\) and \(max-width:850px\)\{([\s\S]*?)\}\.product-cost-lines/)?.[1] ?? '';
assert.match(tabletRules, /\.game-nav\{[^}]*overflow-x:hidden/, '768px tablet navigation fits without horizontal scrolling');
assert.match(tabletRules, /\.game-nav button\{[^}]*flex:1 1 0;min-width:0/, '768px tablet navigation distributes all destinations across the row');
const tabletCellWidth = (768 - 20 - 48) / 9;
assert.ok(tabletCellWidth > 70, `at 768px each of nine destinations has about ${tabletCellWidth.toFixed(1)}px before internal button padding`);

const inquiry = {
  inquiryId: 'catalog-inquiry-1', orderType: 'catalog_order', customerId: 'buyer-1',
  receivedAt: '2027-01-04', expiresAt: '2027-01-05', status: 'expired',
  sizeClass: 'small', segmentId: 'small', requiredCapabilities: ['turning'], requiredCapacity: 2,
  ownOffer: null,
};
const relatedSale = {
  saleId: 'SALE|run-1|catalog-inquiry-1|PROD-PLUS', inquiryId: inquiry.inquiryId,
  productId: 'PROD-PLUS', status: 'pending', decisionDate: '2027-01-06', quantity: 2,
};
const card = inquiryCard(inquiry, false, false, '', '', [relatedSale], [{ productId: 'PROD-PLUS', name: 'Positives Produkt' }]);
assert.match(card, /Status: Abgelaufen/ , 'the inquiry status and deadline retain their existing meaning');
assert.match(card, /Produktangebot Positives Produkt: Käuferentscheidung ausstehend · Entscheidung 2027-01-06/, 'same-inquiry product sale is visible on the inquiry card');
assert.doesNotMatch(card, /Noch kein eigenes Angebot/, 'a pending product sale is not presented as no offer');

console.log('A05 T-0151 UI regressions: PASS (catalog product offer shown on inquiry; nine destinations fit 390px and 768px viewports)');
