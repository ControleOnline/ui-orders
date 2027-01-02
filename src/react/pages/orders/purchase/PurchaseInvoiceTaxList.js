import React, {useEffect, useState} from 'react'
import {ActivityIndicator, Pressable, Text, View} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import {api} from '@controleonline/ui-common/src/api'
import Formatter from '@controleonline/ui-common/src/utils/formatter'
import downloadInvoiceTax from '../../../utils/downloadInvoiceTax'
import {nonBreakingMoney} from '../../../utils/orderDetailsPresentation'
import {describeInvoiceTax, resolveInvoiceTaxId, withTimeout} from '../../../utils/purchaseInvoiceTax'

const FORMATS = [
  {format: 'pdf', label: 'DANFE (PDF)', icon: 'picture-as-pdf'},
  {format: 'xml', label: 'XML', icon: 'code'},
]

/** Supplier NF-e of a purchase: order_invoice_tax only carries the relation, each note is read by id. */
export default function PurchaseInvoiceTaxList({links, styles}) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const ids = [...new Set(
      links.map(link => resolveInvoiceTaxId(link?.invoiceTax || link?.invoice_tax)).filter(Boolean),
    )]
    let active = true
    setLoading(ids.length > 0)
    setError('')

    Promise.all(ids.map(id =>
      withTimeout(api.get(`/invoice_taxes/${id}`), 30000, 'timeout')
        .then(invoiceTax => ({id, ...describeInvoiceTax(invoiceTax)}))
        // The note stays listed (and downloadable) when its details cannot be read.
        .catch(() => ({id, ...describeInvoiceTax(null)})),
    )).then(result => {
      if (active) {
        setNotes(result)
        setLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [links])

  const download = async (note, format) => {
    setError('')
    try {
      await downloadInvoiceTax(note.id, format, note.number)
    } catch (downloadError) {
      setError(downloadError?.message || 'Não foi possível baixar a nota fiscal.')
    }
  }

  if (loading) {
    return <ActivityIndicator size="small" />
  }

  return (
    <View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {notes.map(note => (
        <View key={note.id} style={styles.card}>
          <Text style={styles.cardTitle}>
            NF-e {note.number || `#${note.id}`}{note.series ? ` · série ${note.series}` : ''}
          </Text>
          {note.issuedAt ? <Text style={styles.rowMeta}>Emitida em {note.issuedAt}</Text> : null}
          {note.total > 0 ? (
            <Text style={styles.rowMeta}>Valor {nonBreakingMoney(Formatter.formatMoney(note.total))}</Text>
          ) : null}
          {note.key ? <Text style={styles.rowMeta} selectable>Chave {note.key}</Text> : null}
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10}}>
            {FORMATS.map(({format, label, icon}) => (
              <Pressable
                key={format}
                accessibilityRole="button"
                onPress={() => download(note, format)}
                style={styles.secondaryBtn}
              >
                <Icon name={icon} size={18} color="#0EA5E9" />
                <Text style={styles.secondaryBtnText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  )
}
