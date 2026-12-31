import {Platform} from 'react-native'
import {env} from '@env'
import {File, Paths} from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import {api, requestApiBase, requestAppDomain} from '@controleonline/ui-common/src/api'

const MIME_TYPES = {pdf: 'application/pdf', xml: 'application/xml'}

/** Authenticated download of the DANFE (pdf) or XML of an invoice_tax. */
export default async function downloadInvoiceTax(invoiceTaxId, format, fileLabel) {
  const base = String(requestApiBase(env.API_ENTRYPOINT) || '').replace(/\/$/, '')
  const headers = {Accept: MIME_TYPES[format], 'App-Domain': requestAppDomain(env.DOMAIN)}
  const token = await api.getToken()
  if (token) {
    headers['API-TOKEN'] = token
  }

  const response = await fetch(`${base}/invoice_taxes/${invoiceTaxId}/download-nf?format=${format}`, {headers})
  if (!response.ok) {
    throw new Error('Não foi possível baixar a nota fiscal.')
  }

  const fileName = `nfe-${fileLabel || invoiceTaxId}.${format}`
  const blob = await response.blob()

  if (Platform.OS === 'web') {
    const objectUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    return
  }

  const file = new File(Paths.cache, fileName)
  file.create({intermediates: true, overwrite: true})
  file.write(new Uint8Array(await blob.arrayBuffer()))
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {mimeType: MIME_TYPES[format], dialogTitle: fileName})
  }
}
