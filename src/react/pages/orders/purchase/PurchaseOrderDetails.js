import React from 'react'
import OrderDetails from '../sales/orderDetails'
import PurchaseOrderDetailsContent from './PurchaseOrderDetailsContent'

/** Purchase order details: same header, items and totals as the sale, with its own body (ui-orders#102). */
export default function PurchaseOrderDetails(props) {
  return <OrderDetails {...props} ContentComponent={PurchaseOrderDetailsContent} />
}
