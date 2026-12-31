// ui-orders#102: supplier NF-e of a purchase order. Dependency-free so `npm test` can load it.

/** Id of a relation that may come as an IRI, an object with @id/id, or a number. */
export const resolveInvoiceTaxId = reference => {
  const value = reference && typeof reference === 'object'
    ? reference.id || reference['@id']
    : reference
  return String(value ?? '').split('/').pop().replace(/\D+/g, '')
}

export const describeInvoiceTax = invoiceTax => {
  const fiscal = invoiceTax?.fiscalDocument || {}
  const issued = String(fiscal.issuedAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/)

  return {
    number: String(fiscal.number || invoiceTax?.invoiceNumber || ''),
    series: String(fiscal.series || ''),
    key: String(fiscal.key || invoiceTax?.invoiceKey || ''),
    issuedAt: issued ? `${issued[3]}/${issued[2]}/${issued[1]}` : '',
    total: Number(fiscal.total || invoiceTax?.invoiceTotal || 0),
  }
}

export const withTimeout = (promise, milliseconds, message) => {
  let timer = null
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), milliseconds)
    }),
  ]).finally(() => clearTimeout(timer))
}
