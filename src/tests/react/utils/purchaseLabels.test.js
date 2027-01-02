const assert = require('node:assert/strict');
const test = require('node:test');

const {
  PURCHASE_LABEL_FALLBACKS,
  isFormattedKey,
  resolveSearchPlaceholderKey,
  translatePurchaseLabel,
} = require('../../../react/utils/purchaseLabels');

// Mirrors ui-common Translate.t(): a missing key comes back formatted ("Purchases Empty Period").
const formatMessage = key => key.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^\w/, c => c.toUpperCase());
const translator = (rows = {}) => ({t: (store, type, key) => rows[`${store}:${type}:${key}`] ?? formatMessage(key)});

// ui-orders#98 QA: "Ver últimos 12 meses" showed the raw "Purchases Empty Period".
test('a key missing from the cached catalog shows its pt-BR text, never the formatted key', () => {
  assert.equal(isFormattedKey('Purchases Empty Period', 'purchasesEmptyPeriod'), true);
  assert.equal(translatePurchaseLabel('purchasesEmptyPeriod', translator()), 'Nenhuma compra no período selecionado');
  assert.equal(translatePurchaseLabel('newPurchase', translator()), 'Nova compra');
  assert.equal(translatePurchaseLabel('purchaseDate', translator()), 'Data');
});

test('the tenant row wins over the fallback', () => {
  const rows = {'orders:label:newPurchase': 'Registrar compra'};
  assert.equal(translatePurchaseLabel('newPurchase', translator(rows)), 'Registrar compra');
});

test('every purchase tab text has a pt-BR fallback', () => {
  [
    'newPurchase', 'newOrder', 'searchPurchasesPlaceholder', 'searchOrdersPlaceholder', 'supplier', 'purchaseDate',
    'purchasesEmpty90d', 'purchasesEmptyPeriod', 'purchasesLoadError', 'tryAgain', 'viewLast12Months',
  ].forEach(key => assert.ok(PURCHASE_LABEL_FALLBACKS[key], key));
  // Fits the mobile search field (QA saw "Buscar por ID ou forne…").
  assert.ok(PURCHASE_LABEL_FALLBACKS.searchPurchasesPlaceholder.length <= 20);
});

test('without a translator the fallback is used', () => {
  assert.equal(translatePurchaseLabel('tryAgain', null), 'Tentar de novo');
});

test('narrow screens get the short search placeholder so it is never cut mid-letter', () => {
  assert.equal(resolveSearchPlaceholderKey(true, 360), 'searchShortPlaceholder');
  assert.equal(resolveSearchPlaceholderKey(false, 390), 'searchShortPlaceholder');
  assert.equal(translatePurchaseLabel(resolveSearchPlaceholderKey(true, 390), null), 'Buscar');
});

test('wide screens keep the descriptive search placeholder per tab', () => {
  assert.equal(resolveSearchPlaceholderKey(true, 1440), 'searchPurchasesPlaceholder');
  assert.equal(resolveSearchPlaceholderKey(false, 1440), 'searchOrdersPlaceholder');
  // Unknown width (first render on some platforms) falls back to the descriptive text.
  assert.equal(resolveSearchPlaceholderKey(true, 0), 'searchPurchasesPlaceholder');
});
