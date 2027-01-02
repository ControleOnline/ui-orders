// ui-orders#102: pure presentation rules of the sale/purchase order details.
// Dependency-free so `npm test` (node:test) can load it.
const normalize = value => String(value ?? '').trim()
const compactKey = value => normalize(value).toLowerCase().replace(/[^a-z0-9]/g, '')

export const isPurchaseOrderType = order =>
  normalize(order?.orderType || order?.order_type).toLowerCase() === 'purchase'

/**
 * orders/<type>/<key> from the tenant catalog, or the pt-BR fallback. global.t.t() answers a missing key with the
 * formatted key ("Order Items"), so that value is treated as missing too.
 */
export const translateOrderText = (type, key, fallback, translator = global.t) => {
  const value = typeof translator?.t === 'function' ? normalize(translator.t('orders', type, key)) : ''
  return value && compactKey(value) !== compactKey(key) ? value : fallback
}

const STATUS_FALLBACKS = {
  draft: 'Rascunho',
  open: 'Aberto',
  pending: 'Pendente',
  preparing: 'Em preparo',
  working: 'Em preparo',
  ready: 'Pronto',
  paid: 'Pago',
  closed: 'Fechado',
  delivered: 'Entregue',
  canceled: 'Cancelado',
  cancelled: 'Cancelado',
}

export const translateOrderStatusText = (status, translator = global.t) => {
  const key = normalize(status).toLowerCase()
  return translateOrderText('status', key, STATUS_FALLBACKS[key] || normalize(status), translator)
}

// A regular space lets "R$ 1.091,63" break after "R$", and a one line box then shows only the currency.
export const nonBreakingMoney = value => normalize(value).replace(/ /g, '\u00a0')

const formatQuantity = value =>
  (Number(value) || 0).toLocaleString('pt-BR', {maximumFractionDigits: 3})

/** "quantity × price = total" of a purchase line; `totalPrice` is line.total, or quantity * price. */
export const formatPurchaseLine = ({quantity, unitPrice, totalPrice} = {}, formatMoney) => {
  const units = Number(quantity) || 0
  const unit = Number(unitPrice) || 0
  const total = Number(totalPrice) || unit * units
  const price = unit || (units ? total / units : 0)

  return [
    `${formatQuantity(units)} × ${nonBreakingMoney(formatMoney(price))}`,
    `= ${nonBreakingMoney(formatMoney(total))}`,
  ]
}
