// ui-orders#102: which orders may show the payment footer on order details.
// Dependency-free so `npm test` (node:test) can load it.
const FINISHED_REAL_STATUSES = ['closed', 'canceled', 'cancelled']

const normalize = value => String(value ?? '').trim().toLowerCase()

// `order` is the live store item and `fallbackOrder` the route snapshot.
// Sale rules are intentionally unchanged: only purchases and finished orders are excluded.
export const canOrderShowPaymentBar = (order, fallbackOrder) => {
  if (normalize(order?.orderType || fallbackOrder?.orderType) === 'purchase') {
    return false
  }

  return ![order, fallbackOrder].some(candidate =>
    FINISHED_REAL_STATUSES.includes(normalize(candidate?.status?.realStatus)),
  )
}
