import React, {useCallback, useEffect, useMemo, useState} from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import {useNavigation, useRoute} from '@react-navigation/native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import {api} from '@controleonline/ui-common/src/api'
import PurchaseInvoiceTaxList from '../purchase/PurchaseInvoiceTaxList'
import {isPurchaseOrderType, translateOrderText} from '../../../utils/orderDetailsPresentation'
import {withTimeout} from '../../../utils/purchaseInvoiceTax'

const REQUEST_TIMEOUT_MS = 30000
const TIMEOUT_MESSAGE = 'A consulta demorou demais. Tente novamente.'
const request = url => withTimeout(api.get(url.path, url.options), REQUEST_TIMEOUT_MS, TIMEOUT_MESSAGE)

const decodeJson = value => {
  if (value && typeof value === 'object') return value
  if (typeof value !== 'string' || !value.trim()) return {}
  try {
    const decoded = JSON.parse(value)
    return typeof decoded === 'string' ? decodeJson(decoded) : decoded || {}
  } catch {
    return {}
  }
}

// Estado da NF-e automática do Mercado Livre gravado pela API em other_informations.MercadoLivreInvoice
// (api-platform-integration#148).
export const AUTO_INVOICE_STATUS = {
  pending: {label: 'Transmitindo à SEFAZ', tone: 'info'},
  authorized: {label: 'Autorizada, aguardando envio ao Mercado Livre', tone: 'info'},
  uploaded: {label: 'Emitida e enviada ao Mercado Livre', tone: 'success'},
  rejected: {label: 'Rejeitada pela SEFAZ', tone: 'error'},
  error: {label: 'Não emitida', tone: 'error'},
  external: {label: 'Envio já tinha NF-e no Mercado Livre', tone: 'success'},
  faturador: {label: 'Emitida pelo Faturador do Mercado Livre', tone: 'success'},
  cancelled: {label: 'Cancelada (venda cancelada)', tone: 'warning'},
}

export const readAutoInvoice = order => {
  const info = decodeJson(order?.otherInformations ?? order?.other_informations)
  const state = decodeJson(info?.MercadoLivreInvoice)
  return state && state.status ? state : null
}

/**
 * Order NF screen. Sales: list the invoice taxes and emit NFC-e (model 65). Purchases: only the supplier NF-e.
 * Backend: POST /orders/{id}/nfe { model: "65" } → invoice_tax id; download via /invoice_taxes/{id}/download.
 */
const OrderNfPage = () => {
  const navigation = useNavigation()
  const route = useRoute()
  const orderId = String(route?.params?.id || '').replace(/\D+/g, '')

  const [loading, setLoading] = useState(true)
  const [emitting, setEmitting] = useState(false)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [lastEmit, setLastEmit] = useState(null)
  const [autoInvoice, setAutoInvoice] = useState(null)
  const [orderType, setOrderType] = useState(String(route?.params?.orderType || ''))
  const isPurchase = isPurchaseOrderType({orderType})
  // Unknown type shows no emission action: a purchase never issues NFC-e.
  const canEmit = Boolean(orderType) && !isPurchase

  const title = useMemo(
    () => isPurchase
      ? translateOrderText('title', 'purchaseInvoices', 'Notas fiscais')
      : translateOrderText('title', 'orderNf', 'Nota fiscal do pedido'),
    [isPurchase],
  )

  const load = useCallback(async () => {
    if (!orderId) {
      setError('Pedido inválido')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      // order_invoice_taxes filtered by order — API Platform collection
      const res = await request({
        path: '/order_invoice_taxes',
        options: {params: {order: orderId, itemsPerPage: 50}},
      })
      const list = Array.isArray(res?.['hydra:member'])
        ? res['hydra:member']
        : Array.isArray(res?.member)
          ? res.member
          : Array.isArray(res)
            ? res
            : []
      setItems(list)
      try {
        const order = await request({path: `/orders/${orderId}`})
        setOrderType(String(order?.orderType || ''))
        setAutoInvoice(readAutoInvoice(order))
      } catch (orderError) {
        setAutoInvoice(null)
        // Without the order type the screen cannot tell which actions apply: offer a retry.
        if (!route?.params?.orderType) setError(orderError?.message || TIMEOUT_MESSAGE)
      }
    } catch (e) {
      setError(e?.message || String(e))
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [orderId, route?.params?.orderType])

  useEffect(() => {
    load()
  }, [load])

  const handleEmitCupom = useCallback(async () => {
    if (!orderId || emitting) return
    setEmitting(true)
    setError('')
    setLastEmit(null)
    try {
      const res = await api.post(`/orders/${orderId}/nfe`, {model: '65'})
      const body = res?.response || res || {}
      if (body.success === false) {
        throw new Error(body.error || 'Falha ao emitir cupom fiscal')
      }
      setLastEmit(body)
      await load()
    } catch (e) {
      setError(e?.message || String(e))
    } finally {
      setEmitting(false)
    }
  }, [emitting, load, orderId])

  const handleDownload = useCallback(
    (invoiceTaxId, format = 'pdf') => {
      if (!invoiceTaxId) return
      // Open download endpoint (browser / webview handles content-disposition)
      const path = `invoice_taxes/${invoiceTaxId}/download-nf?format=${format}`
      if (typeof global?.openAuthenticatedUrl === 'function') {
        global.openAuthenticatedUrl(path)
        return
      }
      navigation.navigate('EntityLogPage', {id: invoiceTaxId, store: 'invoice_taxes'})
    },
    [navigation],
  )

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Icon name="arrow-back" size={22} color="#0F172A" />
        </Pressable>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>Pedido #{orderId || '—'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#0EA5E9" style={{marginTop: 24}} />
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {lastEmit?.invoice_tax ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              Cupom emitido · NF #{lastEmit.invoice_number || lastEmit.invoice_tax}
            </Text>
          </View>
        ) : null}

        {autoInvoice ? (
          <View
            style={[
              styles.card,
              AUTO_INVOICE_STATUS[autoInvoice.status]?.tone === 'error' && styles.cardError,
            ]}>
            <Text style={styles.cardTitle}>NF-e automática (Mercado Livre)</Text>
            <Text style={styles.autoStatus}>
              {AUTO_INVOICE_STATUS[autoInvoice.status]?.label || autoInvoice.status}
            </Text>
            {autoInvoice.number ? (
              <Text style={styles.rowMeta}>
                NF-e {autoInvoice.number} · série {autoInvoice.serie || '—'}
                {autoInvoice.environment === '2' ? ' · homologação' : ''}
              </Text>
            ) : null}
            {autoInvoice.key ? <Text style={styles.rowMeta}>Chave {autoInvoice.key}</Text> : null}
            {autoInvoice.message ? (
              <Text style={styles.autoMessage}>
                {autoInvoice.cStat ? `${autoInvoice.cStat} - ` : ''}
                {autoInvoice.message}
              </Text>
            ) : null}
            {autoInvoice.next_retry_at &&
            ['rejected', 'error', 'pending', 'authorized'].includes(autoInvoice.status) ? (
              <Text style={styles.rowMeta}>Nova tentativa a partir de {autoInvoice.next_retry_at}</Text>
            ) : null}
            {autoInvoice.cancel?.message ? (
              <Text style={styles.autoMessage}>{autoInvoice.cancel.message}</Text>
            ) : null}
            {autoInvoice.updated_at ? (
              <Text style={styles.rowMeta}>Atualizado em {autoInvoice.updated_at}</Text>
            ) : null}
          </View>
        ) : null}

        {canEmit ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Emitir cupom fiscal (NFC-e)</Text>
          <Text style={styles.cardHint}>
            Modelo 65. Requer certificado digital e configuração fiscal da empresa
            (série, ambiente, regime).
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Emitir cupom fiscal NFC-e"
            disabled={!orderId || emitting}
            onPress={handleEmitCupom}
            style={[styles.primaryBtn, (!orderId || emitting) && styles.btnDisabled]}
          >
            {emitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Emitir NFC-e</Text>
            )}
          </Pressable>
        </View>
        ) : null}

        <Text style={styles.sectionTitle}>Notas vinculadas</Text>
        {items.length === 0 && !loading && !error ? (
          <Text style={styles.empty}>
            {isPurchase
              ? 'Nenhuma nota fiscal do fornecedor vinculada a esta compra.'
              : 'Nenhuma NF vinculada a este pedido.'}
          </Text>
        ) : null}
        {error && !loading ? (
          <Pressable accessibilityRole="button" onPress={load} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Tentar de novo</Text>
          </Pressable>
        ) : null}
        {isPurchase ? <PurchaseInvoiceTaxList links={items} styles={styles} /> : null}
        {(isPurchase ? [] : items).map((row, idx) => {
          const tax = row?.invoiceTax || row?.invoice_tax || {}
          const taxId = tax?.id || tax
          const number = tax?.invoiceNumber || tax?.invoice_number || '—'
          const type = row?.invoiceType || row?.invoice_type || '—'
          return (
            <View key={String(row?.id || taxId || idx)} style={styles.row}>
              <View style={{flex: 1, minWidth: 0}}>
                <Text style={styles.rowTitle}>NF #{number}</Text>
                <Text style={styles.rowMeta}>Modelo {type} · id {String(taxId)}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => handleDownload(taxId, 'pdf')}
                style={styles.secondaryBtn}
              >
                <Icon name="picture-as-pdf" size={18} color="#0EA5E9" />
                <Text style={styles.secondaryBtnText}>PDF</Text>
              </Pressable>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F8FAFC'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#fff',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {flex: 1, minWidth: 0},
  title: {fontSize: 16, fontWeight: '800', color: '#0F172A'},
  subtitle: {fontSize: 12, color: '#64748B', marginTop: 2},
  content: {padding: 16, paddingBottom: 40},
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {color: '#B91C1C', fontSize: 13},
  successBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  successText: {color: '#047857', fontSize: 13, fontWeight: '600'},
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 18,
  },
  cardTitle: {fontSize: 15, fontWeight: '800', color: '#0F172A'},
  cardError: {borderColor: '#FECACA', backgroundColor: '#FFF7F7'},
  autoStatus: {fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 8},
  autoMessage: {fontSize: 13, color: '#B91C1C', marginTop: 6},
  cardHint: {fontSize: 12, color: '#64748B', marginTop: 6, marginBottom: 14},
  primaryBtn: {
    backgroundColor: '#0EA5E9',
    borderRadius: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {color: '#fff', fontWeight: '800', fontSize: 14},
  btnDisabled: {opacity: 0.55},
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  empty: {color: '#94A3B8', fontSize: 13},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 8,
  },
  rowTitle: {fontSize: 14, fontWeight: '700', color: '#0F172A'},
  rowMeta: {fontSize: 11, color: '#64748B', marginTop: 2},
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    backgroundColor: '#F0F9FF',
  },
  secondaryBtnText: {color: '#0284C7', fontWeight: '700', fontSize: 12},
})

export default OrderNfPage
