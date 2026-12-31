const assert = require('node:assert/strict');
const test = require('node:test');

const {
  formatPurchaseLine,
  isPurchaseOrderType,
  nonBreakingMoney,
  translateOrderStatusText,
  translateOrderText,
} = require('../../../react/utils/orderDetailsPresentation');
const {
  describeInvoiceTax,
  resolveInvoiceTaxId,
  withTimeout,
} = require('../../../react/utils/purchaseInvoiceTax');

// Mirrors ui-common Translate.t(): a missing key comes back formatted ("Order Items").
const formatted = key => key.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^\w/, c => c.toUpperCase());
const translator = (rows = {}) => ({t: (store, type, key) => rows[`${store}:${type}:${key}`] ?? formatted(key)});
const money = value => `R$ ${value.toFixed(2).replace('.', ',')}`;

test('only purchase orders use the purchase details', () => {
  assert.equal(isPurchaseOrderType({orderType: 'Purchase'}), true);
  assert.equal(isPurchaseOrderType({order_type: 'purchase'}), true);
  assert.equal(isPurchaseOrderType({orderType: 'sale'}), false);
  assert.equal(isPurchaseOrderType(null), false);
});

test('missing keys show pt-BR and tenant rows win', () => {
  assert.equal(translateOrderText('title', 'orderItems', 'Itens do pedido', translator()), 'Itens do pedido');
  assert.equal(translateOrderText('title', 'orderItems', 'Itens do pedido', translator({'orders:title:orderItems': 'Produtos'})), 'Produtos');
  assert.equal(translateOrderStatusText('draft', translator()), 'Rascunho');
  assert.equal(translateOrderStatusText('closed', translator()), 'Fechado');
});

test('money never breaks after the currency', () => {
  assert.equal(nonBreakingMoney('R$ 1.091,63'), 'R$\u00a01.091,63');
});

test('purchase line shows quantity x price = total', () => {
  assert.deepEqual(formatPurchaseLine({quantity: 15, unitPrice: 10, totalPrice: 150}, money),
    ['15 × R$\u00a010,00', '= R$\u00a0150,00']);
  assert.deepEqual(formatPurchaseLine({quantity: 2, unitPrice: 5}, money), ['2 × R$\u00a05,00', '= R$\u00a010,00']);
  assert.deepEqual(formatPurchaseLine({quantity: 4, unitPrice: 0, totalPrice: 8}, money), ['4 × R$\u00a02,00', '= R$\u00a08,00']);
});

test('supplier NF-e: relation id and description', () => {
  assert.equal(resolveInvoiceTaxId('/invoice_taxes/12'), '12');
  assert.equal(resolveInvoiceTaxId({'@id': '/invoice_taxes/13'}), '13');
  assert.equal(resolveInvoiceTaxId({id: 14}), '14');
  assert.equal(resolveInvoiceTaxId(null), '');
  assert.deepEqual(
    describeInvoiceTax({invoiceNumber: 7, fiscalDocument: {series: '1', issuedAt: '2026-12-30T10:00:00-03:00', total: '1091.63'}}),
    {number: '7', series: '1', key: '', issuedAt: '30/12/2026', total: 1091.63},
  );
});

test('a request that never answers stops the spinner', async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 5, 'demorou'), /demorou/);
  assert.equal(await withTimeout(Promise.resolve(1), 50, 'demorou'), 1);
});
