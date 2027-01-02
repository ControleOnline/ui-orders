const assert = require('node:assert/strict');
const test = require('node:test');

const {canOrderShowPaymentBar} = require('../../../react/utils/orderPaymentBarVisibility');

const order = (orderType, realStatus) => ({orderType, status: {realStatus}});

// ui-orders#102
test('an open sale or cart keeps the payment bar', () => {
  assert.equal(canOrderShowPaymentBar(order('sale', 'open')), true);
  assert.equal(canOrderShowPaymentBar(order('cart', 'pending')), true);
});

test('closed and canceled orders never show it', () => {
  for (const realStatus of ['closed', 'canceled', 'cancelled', ' Closed ']) {
    assert.equal(canOrderShowPaymentBar(order('sale', realStatus)), false, realStatus);
  }
});

test('purchase orders never show it, whatever the status', () => {
  assert.equal(canOrderShowPaymentBar(order('purchase', 'open')), false);
  assert.equal(canOrderShowPaymentBar({status: {realStatus: 'open'}}, {orderType: 'purchase'}), false);
});

test('the route snapshot also counts while the store item is incomplete', () => {
  assert.equal(canOrderShowPaymentBar(null, order('sale', 'canceled')), false);
  assert.equal(canOrderShowPaymentBar({orderType: 'sale'}, order('sale', 'closed')), false);
});
