/*
 * Regra de negocio (api-platform-integration#407): o financeiro de um pedido Mercado Livre vem pronto da API
 * (`/marketplace/integrations/mercadolivre/orders/{id}/finance`): invoices vinculadas, custo por produto e lucro.
 * Esta camada so formata; a formula de lucro vive no backend (MercadoLivreOrderProfit).
 */
export const MERCADO_LIVRE_APP = 'MercadoLivre'

export const FINANCE_CATEGORY_LABELS = {
  sale: 'Venda',
  credit: 'Bonificação',
  sale_fee: 'Tarifa de venda',
  mp_fee: 'Tarifa Mercado Pago',
  financing: 'Parcelamento',
  shipping: 'Frete Mercado Envios',
  tax: 'Impostos retidos',
  discount: 'Descontos e cupons',
  refund: 'Estorno/devolução',
  full: 'Full',
  ads: 'Publicidade',
  advance: 'Antecipação',
  other: 'Outras tarifas',
  own_delivery: 'Entrega própria (motoboy)',
  product_cost: 'Custo da mercadoria (CMV)',
  packaging: 'Embalagem',
}

const REVENUE = ['sale', 'credit']
const OWN_COSTS = ['own_delivery', 'product_cost', 'packaging']

export const isMercadoLivreOrder = order =>
  String(order?.app ?? '').trim() === MERCADO_LIVRE_APP

export const formatMoney = value => {
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  const sign = number < 0 ? '-' : ''
  const [integer, cents] = Math.abs(number).toFixed(2).split('.')
  return `${sign}R$ ${integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`
}

export const buildOrderFinanceUrl = (orderId, companyId) =>
  `/marketplace/integrations/mercadolivre/orders/${encodeURIComponent(orderId)}/finance?provider_id=${encodeURIComponent(companyId)}`

/** Converts the API payload into the rows the screen shows. */
export const buildOrderFinanceView = payload => {
  if (!payload || payload.success === false || !payload.order) return null
  const order = payload.order
  const invoices = (Array.isArray(payload.invoices) ? payload.invoices : []).map(invoice => ({
    id: invoice.id,
    label: FINANCE_CATEGORY_LABELS[invoice.category] || invoice.category || 'Outros',
    description: invoice.description || '',
    amount: Number(invoice.amount) || 0,
    signedAmount: (REVENUE.includes(invoice.category) ? 1 : -1) * (Number(invoice.amount) || 0),
    receivable: invoice.kind === 'account_receivable',
    cash: invoice.cash !== false,
    paid: Boolean(invoice.paid),
    counterparty: invoice.kind === 'account_receivable' ? invoice.payer : invoice.receiver,
    estimated: Boolean(invoice.meta?.cost_estimated),
    ownCost: OWN_COSTS.includes(invoice.category),
  }))
  const items = (Array.isArray(payload.items) ? payload.items : []).map(item => ({
    id: item.order_product_id,
    product: item.product,
    quantity: item.quantity,
    gross: item.gross,
    netMarketplace: item.net_marketplace,
    ownDelivery: item.own_delivery,
    productCost: item.product_cost,
    packaging: item.packaging,
    profit: item.profit,
    unitProfit: item.unit_profit,
  }))

  return {
    formula: payload.formula || '',
    profitKind: order.profit_kind === 'realized' ? 'Realizado' : 'Estimado',
    estimated: order.profit_kind !== 'realized',
    summary: [
      {key: 'sale', label: 'Venda + bonificação', value: (order.sale || 0) + (order.credit || 0)},
      {key: 'refund', label: 'Estornos', value: -(order.refund || 0)},
      {key: 'marketplace', label: 'Tarifas Mercado Livre/Pago', value: -(order.marketplace_costs || 0)},
      {key: 'net', label: 'Líquido Mercado Pago', value: order.net_marketplace, strong: true},
      {key: 'delivery', label: 'Entrega própria (motoboy)', value: -(order.own_delivery || 0)},
      {key: 'cost', label: 'Custo da mercadoria (CMV)', value: -(order.product_cost || 0)},
      {key: 'packaging', label: 'Embalagem', value: -(order.packaging || 0)},
      {key: 'profit', label: 'Lucro do pedido', value: order.profit, strong: true},
    ],
    receivedNet: order.received_net,
    invoices,
    manualInvoices: Array.isArray(payload.manual_invoices) ? payload.manual_invoices : [],
    items,
    itemsAddUp: payload.checks?.items_profit_equals_order_profit,
    netDifference: payload.checks?.net_difference,
    notAllocated: payload.not_allocated || '',
  }
}
