// pt-BR texts of the purchase tab (ui-orders#98). The tenant rows (orders/label/*) win; these fallbacks cover a key
// that is not in the cached catalog yet. global.t.t() never returns empty for a missing key: it returns the key
// formatted ("Purchases Empty Period"), which QA saw on screen, so that formatted value is treated as missing.
export const PURCHASE_LABEL_FALLBACKS = Object.freeze({
  supplier: 'Fornecedor',
  supplierPending: 'Fornecedor a definir',
  purchaseDate: 'Data',
  manualPurchase: 'Compra manual',
  estimatedPurchase: 'Compra estimada',
  estimatedPurchaseHelp: 'Custo calculado pelo sistema, não é uma compra feita ao fornecedor.',
  purchaseItem: 'item',
  purchaseItems: 'itens',
  purchasesEmpty90d: 'Nenhuma compra nos últimos 90 dias',
  purchasesEmptyPeriod: 'Nenhuma compra no período selecionado',
  purchasesLoadError: 'Não foi possível carregar as compras',
  tryAgain: 'Tentar de novo',
  viewLast12Months: 'Ver últimos 12 meses',
  last12Months: 'Últimos 12 meses',
  newPurchase: 'Nova compra',
  newOrder: 'Novo pedido',
  searchPurchasesPlaceholder: 'ID ou fornecedor',
  searchOrdersPlaceholder: 'Buscar por ID ou cliente',
  searchShortPlaceholder: 'Buscar',
});

const compactKey = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const isFormattedKey = (value, key) => {
  const text = String(value ?? '').trim();
  return !text || compactKey(text) === compactKey(key);
};

/** orders/label/<key> from the tenant catalog, or its pt-BR fallback while the row is not cached. */
export const translatePurchaseLabel = (key, translator = global.t) => {
  const value = typeof translator?.t === 'function' ? translator.t('orders', 'label', key) : '';
  const fallback = PURCHASE_LABEL_FALLBACKS[key];
  if (!isFormattedKey(value, key)) return String(value).trim();
  return fallback ?? String(value ?? '').trim();
};

// Narrow screens cut the long search placeholder mid-letter ("ID ou fornecedc" at 390 px, ui-orders#98),
// so below this width the search field gets the short placeholder, like addShortLabel does for the add button.
export const SEARCH_SHORT_PLACEHOLDER_MAX_WIDTH = 768;

export const resolveSearchPlaceholderKey = (isPurchaseTab, screenWidth) => {
  if (Number(screenWidth) > 0 && Number(screenWidth) < SEARCH_SHORT_PLACEHOLDER_MAX_WIDTH) return 'searchShortPlaceholder';
  return isPurchaseTab ? 'searchPurchasesPlaceholder' : 'searchOrdersPlaceholder';
};
