import React, {useEffect, useState} from 'react'
import {ActivityIndicator, Text, View} from 'react-native'
import {api} from '@controleonline/ui-common/src/api'

import useOrderDetailsVisuals from '../useOrderDetailsVisuals'
import {
  buildOrderFinanceUrl,
  buildOrderFinanceView,
  formatMoney,
} from '@controleonline/ui-orders/src/react/services/mercadoLivreOrderFinance'

/**
 * Financeiro completo do pedido Mercado Livre (api-platform-integration#407): pedido -> invoices vinculadas ->
 * custo por produto -> lucro, com a conferencia de que os itens fecham com o pedido.
 */
const OrderMercadoLivreFinance = ({orderId, companyId}) => {
  const {ppcColors} = useOrderDetailsVisuals()
  const [view, setView] = useState(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!orderId || !companyId) return undefined
    let active = true
    setLoading(true)
    setFailed(false)
    api
      .fetch(buildOrderFinanceUrl(orderId, companyId))
      .then(payload => {
        if (active) setView(buildOrderFinanceView(payload))
      })
      .catch(() => {
        if (active) {
          setView(null)
          setFailed(true)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [orderId, companyId])

  const text = {color: ppcColors.textPrimary || '#111', fontSize: 13}
  const muted = {color: ppcColors.textSecondary || '#666', fontSize: 12}
  const row = {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3}

  if (loading) return <ActivityIndicator style={{marginTop: 12}} />
  if (failed) return <Text style={[muted, {marginTop: 12}]}>Não foi possível carregar o financeiro do pedido.</Text>
  if (!view) return null

  return (
    <View style={{marginTop: 16}} testID="order-ml-finance">
      <Text style={[text, {fontWeight: '700', fontSize: 15}]}>Lucro do pedido ({view.profitKind})</Text>
      {view.summary.map(line => (
        <View key={line.key} style={row}>
          <Text style={[text, line.strong ? {fontWeight: '700'} : null]}>{line.label}</Text>
          <Text style={[text, line.strong ? {fontWeight: '700'} : null]}>{formatMoney(line.value)}</Text>
        </View>
      ))}
      {view.estimated ? (
        <Text style={muted}>Estimado: há custo configurado/estimado ou valores ainda não liberados pelo Mercado Pago.</Text>
      ) : null}

      <Text style={[text, {fontWeight: '700', marginTop: 14}]}>Lucro por produto</Text>
      {view.items.map(item => (
        <View key={item.id} style={{paddingVertical: 4}}>
          <View style={row}>
            <Text style={text}>{item.quantity}x {item.product}</Text>
            <Text style={[text, {fontWeight: '700'}]}>{formatMoney(item.profit)}</Text>
          </View>
          <Text style={muted}>
            Líquido {formatMoney(item.netMarketplace)} · motoboy {formatMoney(item.ownDelivery)} · CMV {formatMoney(item.productCost)} · embalagem {formatMoney(item.packaging)}
          </Text>
        </View>
      ))}
      {view.itemsAddUp === false ? <Text style={[muted, {color: '#B91C1C'}]}>Atenção: a soma dos itens não fecha com o pedido.</Text> : null}

      <Text style={[text, {fontWeight: '700', marginTop: 14}]}>Lançamentos vinculados ao pedido</Text>
      {view.invoices.map(invoice => (
        <View key={invoice.id} style={row}>
          <View style={{flex: 1, paddingRight: 8}}>
            <Text style={text}>{invoice.label}{invoice.cash ? '' : ' (sem caixa)'}</Text>
            <Text style={muted}>{invoice.counterparty || ''}{invoice.estimated ? ' · estimado' : ''}{invoice.paid ? '' : ' · pendente'}</Text>
          </View>
          <Text style={text}>{formatMoney(invoice.signedAmount)}</Text>
        </View>
      ))}
      {view.notAllocated ? <Text style={[muted, {marginTop: 8}]}>{view.notAllocated}</Text> : null}
    </View>
  )
}

export default OrderMercadoLivreFinance
