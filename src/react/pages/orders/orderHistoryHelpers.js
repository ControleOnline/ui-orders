import {resolveOrderHistoryStatusColor} from './orderHistoryStatusColor';
import {app_type} from '@appType';
import { getDateRange } from '@controleonline/ui-common/src/react/utils/dateRangeFilter';
import {
  PURCHASE_CHANNEL_OPTIONS,
  resolveHistoryCompanyPartyKey,
  resolveHistoryDefaultPeriod,
  resolveHistoryOrderTypeQuery,
  resolvePurchaseChannel,
  resolvePurchaseSupplier,
} from '@controleonline/ui-orders/src/react/utils/orderHistoryQuery';
import { translatePurchaseLabel } from '@controleonline/ui-orders/src/react/utils/purchaseLabels';

export const ORDER_TYPE_FILTER_KEYS = new Set(['sale', 'purchase', 'transfer', 'loss']);
export const SIMPLE_TAB_KEYS = new Set(['transfer', 'loss']);
export const TERMINAL_ORDER_STATUSES = new Set(['closed', 'canceled', 'cancelled']);
export const ORDER_HISTORY_TABLE_PREFERENCE_KEY = 'order-history-page';

export const normalizeText = value => String(value || '').trim();

export const buildDefaultHistoryFilters = (orderTypeFilter = 'sale') => ({
  alterDate: { shortcut: resolveHistoryDefaultPeriod({ orderTypeFilter }), customRange: { from: '', to: '' } },
});

const translateOrderLabel = key => normalizeText(translatePurchaseLabel(key));

/** Purchase channel label ("Compra manual", "Compra estimada"), or the raw app when it is not a purchase channel. */
export const getPurchaseChannelLabel = order => {
  const channel = resolvePurchaseChannel(order);
  if (channel) return translateOrderLabel(channel.labelKey);
  return normalizeText(typeof order?.app === 'object' ? order?.app?.name || order?.app?.label : order?.app);
};

/** Supplier label of a purchase row; pending suppliers show the translated "Fornecedor a definir". */
export const getPurchaseSupplierLabel = (order, suppliersById) => {
  const supplier = resolvePurchaseSupplier(order, suppliersById);
  return { ...supplier, text: supplier.pending ? translateOrderLabel('supplierPending') : supplier.label };
};

export const buildExternalColumnsSignature = columns =>
  (Array.isArray(columns) ? columns : [])
    .map(column => [
      column?.key || column?.name || '',
      column?.externalFilter === true ? '1' : '0',
      column?.inputType || column?.type || '',
      column?.label || '', column?.compactLabel || '', column?.compactFilter === true ? '1' : '0',
      column?.list ? '1' : '0',
      column?.emptyOptionLabel || '', column?.compactStatusColors ? '1' : '0',
      column?.historyTab || '',
    ].join(':'))
    .join('|');

export const resolveOrderTypeFilter = value => {
  const normalizedValue = normalizeText(value).toLowerCase();
  return ORDER_TYPE_FILTER_KEYS.has(normalizedValue) ? normalizedValue : 'sale';
};

export const resolveDateRangeFilter = value => {
  if (!value || typeof value !== 'object') return {};
  const shortcut = value.shortcut || value.value || 'all';
  const customRange = value.customRange || { from: '', to: '' };
  // Ends at the end of the day, not "now": the page stays open and must list the orders that arrive later.
  const dateRange = getDateRange(shortcut, customRange, { relativeMode: 'rolling' });
  return { after: dateRange?.after || '', before: dateRange?.before || '' };
};

const MARKETPLACE_LOGISTIC_LABELS = {
  fulfillment: 'Full', self_service: 'Flex', xd_drop_off: 'Agência', cross_docking: 'Coleta', drop_off: 'Correios',
};

const parseOtherInformations = value => {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

/**
 * Where the sale ships from, apart from the status (api-platform-integration#406): the warehouse recorded on the
 * Mercado Livre shipment, or the logistic modality (Full, Flex...) while no warehouse is linked. '' when unknown.
 */
export const getOrderWarehouseLabel = order => {
  const shipment = parseOtherInformations(order?.otherInformations)?.MercadoLivreShipment;
  if (!shipment || typeof shipment !== 'object') return '';
  const warehouse = normalizeText(shipment.warehouse?.name);
  if (warehouse) return warehouse;
  return MARKETPLACE_LOGISTIC_LABELS[String(shipment.logistic_type || '').toLowerCase()] || '';
};

export const getEntityId = entity => {
  if (!entity) return null;
  if (typeof entity === 'number' || typeof entity === 'string') {
    const matches = String(entity).match(/\d+/g);
    return matches ? Number(matches[matches.length - 1]) : null;
  }
  if (typeof entity === 'object') {
    if (entity.id) return Number(entity.id);
    if (entity['@id']) {
      const matches = String(entity['@id']).match(/\d+/g);
      return matches ? Number(matches[matches.length - 1]) : null;
    }
  }
  return null;
};

export const getPeopleLabel = entity =>
  normalizeText(entity?.alias || entity?.name || entity?.fantasy_name || entity?.company || entity?.document);

export const formatApiError = error =>
  normalizeText(error?.message || error?.error || error?.description || error?.['hydra:description']) ||
  'Nao foi possivel concluir a operacao.';

export const isCancelableOrder = order => {
  const realStatus = normalizeText(order?.status?.realStatus || order?.realStatus).toLowerCase();
  const status = normalizeText(order?.status?.status || order?.status).toLowerCase();
  return !TERMINAL_ORDER_STATUSES.has(realStatus) && !TERMINAL_ORDER_STATUSES.has(status);
};

export const isCanceledOrder = order => {
  const realStatus = normalizeText(order?.status?.realStatus || order?.realStatus).toLowerCase();
  const status = normalizeText(order?.status?.status || order?.status).toLowerCase();
  return ['canceled', 'cancelled'].includes(realStatus) ||
    ['canceled', 'cancelled', 'cancelado'].includes(status);
};


export const isPayableOrder = order => {
  if (!order) return false;
  if (isCanceledOrder(order)) return false;
  const realStatus = normalizeText(order?.status?.realStatus || order?.realStatus).toLowerCase();
  const status = normalizeText(order?.status?.status || order?.status).toLowerCase();
  // Already closed/paid financial states are not eligible
  if (TERMINAL_ORDER_STATUSES.has(realStatus) || TERMINAL_ORDER_STATUSES.has(status)) {
    return false;
  }
  const paidHints = ['paid', 'pago', 'settled', 'liquidado'];
  if (paidHints.includes(status) || paidHints.includes(realStatus)) return false;
  return true;
};

export const getCurrentUserLabel = user =>
  normalizeText(user?.people?.alias || user?.people?.name || user?.name || user?.email || user?.username);

export const buildOrderHistoryPalette = themeColors => ({
  cardBackground: themeColors.cardBackground,
  cardBorder: themeColors.cardBorder,
  cardShadow: themeColors.cardShadow,
  dividerBorder: themeColors.dividerBorder,
  pageBackground: themeColors.pageBackground,
  textPrimary: themeColors.textPrimary,
  textSecondary: themeColors.textSecondary,
});

export const buildHistoryRequestParams = ({
  appType = app_type, canViewCompanyOrders, currentCompanyId, currentDeviceId, filters, orderTypeFilter, showAdvancedFilters, singleItemMode = false,
}) => {
  if (!currentCompanyId) return null;
  const query = {
    [resolveHistoryCompanyPartyKey({ orderTypeFilter })]: `/people/${currentCompanyId}`,
    orderType: resolveHistoryOrderTypeQuery({ orderTypeFilter }),
  };
  if (singleItemMode && appType === 'POS' && orderTypeFilter === 'sale') {
    query.pendingPaymentOnly = '1';
    query['status.realStatus'] = 'open';
  }
  if (showAdvancedFilters && orderTypeFilter === 'sale') query.report = 1;
  if (!showAdvancedFilters && orderTypeFilter === 'sale') query['status.realStatus'] = 'open';
  if (showAdvancedFilters && filters?.app) query.app = filters.app;
  if (showAdvancedFilters && filters?.status) query.status = filters.status;
  if (appType === 'POS' && !canViewCompanyOrders && currentDeviceId) query['device.device'] = currentDeviceId;
  if (showAdvancedFilters) {
    const orderDateRange = resolveDateRangeFilter(filters?.orderDate);
    const dateRange = resolveDateRangeFilter(filters?.alterDate);
    if (orderDateRange?.after) query['orderDate[after]'] = orderDateRange.after;
    if (orderDateRange?.before) query['orderDate[before]'] = orderDateRange.before;
    if (dateRange?.after) query['alterDate[after]'] = dateRange.after;
    if (dateRange?.before) query['alterDate[before]'] = dateRange.before;
  }
  return query;
};

export const buildStatusOptions = statusItems => {
  const seenKeys = new Set();
  return (statusItems || [])
    .filter(item => normalizeText(item?.context).toLowerCase() === 'order')
    .reduce((accumulator, status) => {
      const key = normalizeText(status?.['@id'] || (status?.id ? `/statuses/${status.id}` : ''));
      if (!key || seenKeys.has(key)) return accumulator;
      seenKeys.add(key);
      const statusKey = normalizeText(status?.status).toLowerCase();
      accumulator.push({
        ...status, value: key, label: global.t?.t('orders', 'status', statusKey),
        ...(normalizeText(status?.color) ? { color: status.color } : {}),
        ...(normalizeText(status?.icon) ? { icon: status.icon } : {}),
      });
      return accumulator;
    }, []);
};

// Channel filter exists on sales and purchases (ui-orders#98); transfers and losses have no channel.
const hasChannelFilter = orderTypeFilter => orderTypeFilter === 'sale' || orderTypeFilter === 'purchase';

const buildPurchaseChannelList = () =>
  PURCHASE_CHANNEL_OPTIONS.map(option => ({ value: option.value, label: translateOrderLabel(option.labelKey) || option.value }));

export const configureOrderHistoryColumns = ({ columns, showAdvancedFilters, orderTypeFilter, allChannelLabel, purchaseSuppliersRef }) =>
  (columns || []).map(column => {
    const fieldName = column?.name || column?.key;
    const isPurchase = orderTypeFilter === 'purchase';
    // Configured columns go back to the store; always derive each tab from the original definition so purchase
    // overrides (channel list, supplier format, hidden type) never leak into the sale/transfer/loss tabs.
    const baseColumn = column?.historyBase || column;
    column = {...baseColumn, historyBase: baseColumn, historyTab: orderTypeFilter, compactFilter: showAdvancedFilters && ['app', 'status', 'orderDate', 'alterDate'].includes(fieldName) && !(fieldName === 'app' && !hasChannelFilter(orderTypeFilter)) && !(fieldName === 'status' && SIMPLE_TAB_KEYS.has(orderTypeFilter)), compactLabel: ({id: 'Pedido', app: 'Canal', orderType: 'Tipo', status: 'Status', client: isPurchase ? translateOrderLabel('supplier') : 'Cliente', orderDate: isPurchase ? translateOrderLabel('purchaseDate') : 'Compra', alterDate: 'Atualização', price: 'Valor'})[fieldName] || baseColumn.compactLabel};
    if (fieldName === 'app') {
      const appColumn = { ...column, externalFilter: showAdvancedFilters && hasChannelFilter(orderTypeFilter), emptyOptionLabel: allChannelLabel, label: 'channel' };
      return isPurchase
        ? { ...appColumn, list: buildPurchaseChannelList(), formatList: value => value, format: (_value, _column, row) => getPurchaseChannelLabel(row) }
        : appColumn;
    }
    // The purchase "client" is the company itself: the supplier column shows the provider instead. Labels resolved
    // later (usePurchaseSupplierLabels) are read through the ref, so the column objects stay stable.
    if (fieldName === 'client' && isPurchase) {
      return { ...column, externalFilter: false, sortField: 'provider.name', format: (_value, _column, row) => getPurchaseSupplierLabel(row, purchaseSuppliersRef?.current).text };
    }
    if (fieldName === 'orderType' && isPurchase) {
      return { ...column, externalFilter: false, show: false };
    }
    if (fieldName === 'status') {
      return { ...column, compactStatusColors: true, compactStatusColor: (row, themeColors) => resolveOrderHistoryStatusColor(row?.status, themeColors), externalFilter: showAdvancedFilters && !SIMPLE_TAB_KEYS.has(orderTypeFilter), emptyOptionLabel: allChannelLabel, list: 'status/getItems' };
    }
    if (fieldName === 'orderDate') {
      return { ...column, externalFilter: showAdvancedFilters, inputType: 'date-range', show: true };
    }
    if (fieldName === 'alterDate') {
      return { ...column, externalFilter: showAdvancedFilters, inputType: 'date-range', label: 'period' };
    }
    return { ...column, externalFilter: false };
  });

/** Stable compare for history filter objects to avoid setState/setFilters loops (React #185). */
export const areHistoryFiltersEqual = (a, b) => {
  try {
    return JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});
  } catch {
    return a === b;
  }
};

export const buildStatusOptionsSignature = options =>
  (Array.isArray(options) ? options : [])
    .map(option => `${option?.value || option?.key || ''}:${option?.label || ''}`)
    .join('|');
