const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  RELOAD_DELAY_MS,
  RELOAD_MIN_INTERVAL_MS,
  freshCompanyMessages,
  resolveCurrentPageQuery,
  resolveReloadDelay,
} = require('../../../react/utils/orderHistoryRealtime');

const list = {provider: '/people/2', orderType: 'sale'};
const completed = (params, append = false) => ({
  requestKey: JSON.stringify({append, endpoint: 'orders', params}),
});

test('each notice of the company counts once', () => {
  const seen = new WeakSet();
  const mine = {event: 'order.created', company: 2};
  const other = {event: 'order.created', company: 3};
  assert.deepEqual(freshCompanyMessages([mine, other], seen, 2), [mine]);
  assert.deepEqual(freshCompanyMessages([mine, other], seen, 2), []);
  const next = {event: 'order.updated', company: '/people/2'};
  assert.deepEqual(freshCompanyMessages([mine, other, next], seen, '2'), [next]);
  assert.deepEqual(freshCompanyMessages(undefined, seen, 2), []);
});

test('repeats the page on screen, with its filters', () => {
  const params = {...list, page: 3, app: 'iFood'};
  assert.deepEqual(resolveCurrentPageQuery(completed(params), list), params);
});

test('does not repeat a request of another list or one that cannot be repeated', () => {
  assert.equal(resolveCurrentPageQuery(completed({...list, provider: '/people/3'}), list), null);
  assert.equal(resolveCurrentPageQuery(completed({...list, orderType: 'purchase'}), list), null);
  assert.equal(resolveCurrentPageQuery(completed({...list, page: 2}, true), list), null);
  assert.equal(resolveCurrentPageQuery(completed({...list, app: null}), list), null);
  assert.equal(resolveCurrentPageQuery(null, list), null);
  assert.equal(resolveCurrentPageQuery(completed(list), null), null);
});

test('a burst of notices becomes one reload per interval', () => {
  assert.equal(resolveReloadDelay(0, 1000000), RELOAD_DELAY_MS);
  assert.equal(resolveReloadDelay(1000000, 1000500), RELOAD_MIN_INTERVAL_MS - 500);
});

test('the period of the list does not end at the moment the screen opened', () => {
  const source = fs.readFileSync(
    path.join(__dirname, '../../../react/pages/orders/orderHistoryHelpers.js'), 'utf8');
  assert.doesNotMatch(source, /useCurrentMoment: true/);
});
