const assert = require('node:assert/strict');
const test = require('node:test');

const {
  ESTIMATED_PURCHASE_APP,
  MANUAL_PURCHASE_APP,
  POS_SALE_ORDER_TYPES,
  PURCHASE_CHANNEL_OPTIONS,
  buildLast12MonthsPeriod,
  isEstimatedPurchase,
  resolveHistoryCompanyPartyKey,
  resolveHistoryDefaultPeriod,
  resolveHistoryOrderTypeQuery,
  resolveOrderPartyName,
  resolvePurchaseChannel,
  resolvePurchaseSupplier,
} = require('../../../react/utils/orderHistoryQuery');

test('sale history keeps the pos sale order types', () => {
  assert.deepEqual(
    resolveHistoryOrderTypeQuery({orderTypeFilter: 'sale'}),
    POS_SALE_ORDER_TYPES,
  );
  assert.deepEqual(
    POS_SALE_ORDER_TYPES,
    ['sale', 'cart', 'online', 'manual'],
  );
});

test('non-sale histories keep the raw order type filter', () => {
  assert.equal(
    resolveHistoryOrderTypeQuery({orderTypeFilter: 'purchase'}),
    'purchase',
  );
});

// ui-orders#98: on a purchase the company is the client; filtering by provider emptied the tab.
test('purchase history filters the company as client, the other tabs as provider', () => {
  assert.equal(resolveHistoryCompanyPartyKey({orderTypeFilter: 'purchase'}), 'client');
  assert.equal(resolveHistoryCompanyPartyKey({orderTypeFilter: 'PURCHASE'}), 'client');
  ['sale', 'transfer', 'loss', '', undefined].forEach(orderTypeFilter => {
    assert.equal(resolveHistoryCompanyPartyKey({orderTypeFilter}), 'provider');
  });
});

test('purchase channels are manual and estimated purchases', () => {
  assert.deepEqual(PURCHASE_CHANNEL_OPTIONS.map(option => option.value), ['StockAdjustment', 'EstimatedPurchase']);
  assert.equal(resolvePurchaseChannel({app: ESTIMATED_PURCHASE_APP}).labelKey, 'estimatedPurchase');
  assert.equal(resolvePurchaseChannel({app: {name: MANUAL_PURCHASE_APP}}).labelKey, 'manualPurchase');
  assert.equal(resolvePurchaseChannel({app: 'POS'}), null);
  assert.equal(isEstimatedPurchase({orderType: 'purchase', app: 'EstimatedPurchase'}), true);
  assert.equal(isEstimatedPurchase({orderType: 'sale', app: 'EstimatedPurchase'}), false);
  assert.equal(isEstimatedPurchase({orderType: 'purchase', app: 'StockAdjustment'}), false);
});

test('purchase tab opens on the last 90 days, the other tabs on today', () => {
  assert.equal(resolveHistoryDefaultPeriod({orderTypeFilter: 'purchase'}), '90d');
  assert.equal(resolveHistoryDefaultPeriod({orderTypeFilter: 'sale'}), 'today');
  assert.equal(resolveHistoryDefaultPeriod({orderTypeFilter: 'transfer'}), 'today');
});

test('last 12 months period is a custom range ending today', () => {
  assert.deepEqual(buildLast12MonthsPeriod(new Date(2026, 11, 28, 15, 0, 0)), {
    shortcut: 'custom',
    customRange: {from: '2025-12-28', to: '2026-12-28'},
  });
});

test('purchase supplier comes from the provider, never from the client', () => {
  const company = {id: 3, name: 'Jagunços'};
  assert.deepEqual(
    resolvePurchaseSupplier({client: company, provider: {id: 9, alias: 'Ambev'}}),
    {id: 9, label: 'Ambev', pending: false},
  );
  assert.deepEqual(
    resolvePurchaseSupplier({client: company, provider: '/people/9'}, {9: 'Ambev'}),
    {id: 9, label: 'Ambev', pending: false},
  );
  assert.deepEqual(resolvePurchaseSupplier({client: company}), {id: null, label: '', pending: true});
  assert.deepEqual(
    resolvePurchaseSupplier({client: company, provider: {id: 77, name: 'Fornecedor a definir'}}),
    {id: 77, label: '', pending: true},
  );
});

// OrderHeader resolves its party name through this helper; CI runs only node:test files, so the
// supplier-vs-company header rule is covered here instead of the Jest OrderHeader test (ui-orders#98).
test('order party is the provider on purchases and the client on the other orders', () => {
  const order = {client: {id: 1, name: 'Company'}, provider: {id: 2, name: 'Supplier'}};
  assert.equal(resolveOrderPartyName({...order, orderType: 'purchase'}, 'Pending'), 'Supplier');
  assert.equal(resolveOrderPartyName({...order, order_type: 'purchase'}, 'Pending'), 'Supplier');
  assert.equal(resolveOrderPartyName({...order, orderType: 'sale'}, 'Pending'), 'Company');
});

test('purchase party never falls back to the company when the supplier is missing', () => {
  const order = {orderType: 'purchase', client: {id: 1, name: 'Company'}};
  assert.equal(resolveOrderPartyName(order, 'Pending'), 'Pending');
  assert.equal(resolveOrderPartyName({...order, provider: '/people/2'}, 'Pending'), '');
});
