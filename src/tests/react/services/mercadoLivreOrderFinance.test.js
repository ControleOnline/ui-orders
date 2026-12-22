const {describe, expect, it} = global

const {
  buildOrderFinanceUrl,
  buildOrderFinanceView,
  formatMoney,
  isMercadoLivreOrder,
} = require('../../../react/services/mercadoLivreOrderFinance')

const payload = {
  success: true,
  formula: 'lucro = ...',
  order: {sale: 100, credit: 0, refund: 0, marketplace_costs: 19, net_marketplace: 81, received_net: 81, own_delivery: 12, product_cost: 41, packaging: 2.5, profit: 25.5, profit_kind: 'estimated'},
  invoices: [
    {id: 1, category: 'sale', kind: 'account_receivable', amount: 100, paid: true, cash: true, payer: 'Comprador', meta: {}},
    {id: 2, category: 'own_delivery', kind: 'account_payable', amount: 12, paid: false, cash: true, receiver: 'Jagunços', meta: {cost_estimated: true}},
    {id: 3, category: 'product_cost', kind: 'account_payable', amount: 25, paid: true, cash: false, receiver: 'Fornecedor', meta: {cost_estimated: false}},
  ],
  items: [{order_product_id: 1, product: 'Camisa', quantity: 1, net_marketplace: 48.6, own_delivery: 7.2, product_cost: 25, packaging: 1.5, profit: 14.9, unit_profit: 14.9}],
  checks: {items_profit_equals_order_profit: true, net_difference: 0},
}

describe('mercadoLivreOrderFinance', () => {
  it('detects Mercado Livre orders and builds the conference url', () => {
    expect(isMercadoLivreOrder({app: 'MercadoLivre'})).toBe(true)
    expect(isMercadoLivreOrder({app: 'iFood'})).toBe(false)
    expect(buildOrderFinanceUrl(12, 3)).toBe('/marketplace/integrations/mercadolivre/orders/12/finance?provider_id=3')
  })

  it('formats money in BRL', () => {
    expect(formatMoney(1234.5)).toBe('R$ 1.234,50')
    expect(formatMoney(-12)).toBe('-R$ 12,00')
    expect(formatMoney(null)).toBe('R$ 0,00')
  })

  it('turns the API payload into summary, items and signed invoices', () => {
    const view = buildOrderFinanceView(payload)

    expect(view.profitKind).toBe('Estimado')
    expect(view.summary.find(line => line.key === 'profit').value).toBe(25.5)
    expect(view.summary.find(line => line.key === 'marketplace').value).toBe(-19)
    expect(view.items[0]).toEqual(expect.objectContaining({product: 'Camisa', profit: 14.9, productCost: 25}))
    expect(view.invoices.map(invoice => invoice.signedAmount)).toEqual([100, -12, -25])
    expect(view.invoices[1]).toEqual(expect.objectContaining({label: 'Entrega própria (motoboy)', estimated: true, paid: false, counterparty: 'Jagunços'}))
    expect(view.invoices[2].cash).toBe(false)
    expect(view.itemsAddUp).toBe(true)
  })

  it('returns null for an error payload', () => {
    expect(buildOrderFinanceView({success: false})).toBeNull()
    expect(buildOrderFinanceView(null)).toBeNull()
  })
})
