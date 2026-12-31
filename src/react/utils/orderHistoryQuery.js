const normalizeText = value => String(value || '').trim();

export const POS_SALE_ORDER_TYPES = Object.freeze([
  'sale',
  'cart',
  'online',
  'manual',
]);

export const resolveHistoryOrderTypeQuery = ({orderTypeFilter} = {}) => {
  const normalizedOrderType = normalizeText(orderTypeFilter).toLowerCase();

  if (normalizedOrderType === 'sale') {
    return POS_SALE_ORDER_TYPES;
  }

  return normalizedOrderType || 'sale';
};

const isPurchaseTab = orderTypeFilter => normalizeText(orderTypeFilter).toLowerCase() === 'purchase';

/**
 * Which side of the order the current company is on (ui-orders#98). On a purchase the company buys, so it is the
 * `client` and the supplier is the `provider` (PurchaseForm, auto management drafts and EstimatedPurchase all save
 * it that way). Every other history tab sells or moves stock as the `provider`.
 */
export const resolveHistoryCompanyPartyKey = ({orderTypeFilter} = {}) =>
  isPurchaseTab(orderTypeFilter) ? 'client' : 'provider';

export const MANUAL_PURCHASE_APP = 'StockAdjustment';
export const ESTIMATED_PURCHASE_APP = 'EstimatedPurchase';

/** Purchase channels: manual purchases/drafts (PurchaseForm, auto management) and system estimated purchases. */
export const PURCHASE_CHANNEL_OPTIONS = Object.freeze([
  Object.freeze({value: MANUAL_PURCHASE_APP, labelKey: 'manualPurchase'}),
  Object.freeze({value: ESTIMATED_PURCHASE_APP, labelKey: 'estimatedPurchase'}),
]);

const resolveAppName = app =>
  normalizeText(app && typeof app === 'object' ? app.name || app.value || app.label : app);

/** The purchase channel option of an order, or null when its app is not a known purchase channel. */
export const resolvePurchaseChannel = order =>
  PURCHASE_CHANNEL_OPTIONS.find(option => option.value === resolveAppName(order?.app)) || null;

export const isEstimatedPurchase = order =>
  normalizeText(order?.orderType).toLowerCase() === 'purchase' &&
  resolveAppName(order?.app) === ESTIMATED_PURCHASE_APP;

/** Default period per tab: purchases are rare, so "today" would hide them; the purchase tab opens on 90 days. */
export const resolveHistoryDefaultPeriod = ({orderTypeFilter} = {}) =>
  isPurchaseTab(orderTypeFilter) ? '90d' : 'today';

const pad2 = value => String(value).padStart(2, '0');
const formatYmd = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/** Custom period covering the last 12 months up to today (the period shortcuts have no 12 months option). */
export const buildLast12MonthsPeriod = (baseDate = new Date()) => {
  const from = new Date(baseDate);
  from.setFullYear(from.getFullYear() - 1);
  return {shortcut: 'custom', customRange: {from: formatYmd(from), to: formatYmd(new Date(baseDate))}};
};

// Name of the placeholder person the auto management uses for products without supplier (api-platform-products#48).
const SUPPLIER_PLACEHOLDER_NAME = 'fornecedor a definir';

const peopleLabel = entity =>
  entity && typeof entity === 'object'
    ? normalizeText(entity.alias || entity.name || entity.fantasy_name || entity.company || entity.document)
    : '';

const entityId = entity => {
  if (!entity) return null;
  const raw = typeof entity === 'object' ? entity.id || entity['@id'] : entity;
  const matches = String(raw || '').match(/\d+/g);
  return matches ? Number(matches[matches.length - 1]) : null;
};

/**
 * Supplier shown on a purchase row: the `provider`, never the `client` (the company itself). A purchase without a
 * provider, or with the auto management placeholder person, is pending ("Fornecedor a definir").
 */
export const resolvePurchaseSupplier = (order, suppliersById = {}) => {
  const provider = order?.provider;
  const id = entityId(provider);
  const label = peopleLabel(provider) || (id ? normalizeText(suppliersById?.[id]) : '');
  const pending = !label || label.toLowerCase() === SUPPLIER_PLACEHOLDER_NAME;
  return {id, label: pending ? '' : label, pending};
};

/**
 * Name of the other party of an order, as seen by the company: the `client` on sales and the supplier (`provider`)
 * on purchases, where the `client` is the company itself (ui-orders#98).
 */
export const resolveOrderPartyName = (order, pendingSupplierLabel = '') => {
  if (normalizeText(order?.orderType || order?.order_type).toLowerCase() !== 'purchase') {
    return normalizeText(order?.client?.name);
  }
  const supplier = resolvePurchaseSupplier(order);
  if (!supplier.pending) return supplier.label;
  // A supplier serialized without a name (IRI only) is unknown here, not undefined: show nothing.
  return supplier.id && !peopleLabel(order?.provider) ? '' : pendingSupplierLabel;
};
