import {resolveOrderPartyName} from '../../../../utils/orderHistoryQuery'
import {isPurchaseOrderType, translateOrderText} from '../../../../utils/orderDetailsPresentation'
import {translatePurchaseLabel} from '../../../../utils/purchaseLabels'

export const buildOrderSummaryData = ({
  orderIdentitySource,
  hasMarketplaceIntegration,
  orderAppLabel,
  translatedLocalStatusLabel,
  translatedLocalRealStatusLabel,
  localInvoiceCards,
  resolvedOrderDateValue,
  item,
  orderParam,
  localDisplayLabel,
  localDisplayAmount,
  shouldShowOrderPartyDetails,
  orderCustomerName,
  orderCustomerPhone,
  orderCustomerDocument,
  orderCustomerDocumentLabel,
  shouldShowOrderAddress,
  localOrderAddressParts,
  summaryInformationEntries,
  marketplaceSummary,
  formatOrderDateTime,
  Formatter,
}) => {
  const isPurchase = isPurchaseOrderType(orderIdentitySource || item || orderParam)
  // On a purchase the client is the company itself: show the supplier, without the client's data.
  const showClient = shouldShowOrderPartyDetails && !isPurchase
  const supplierName = isPurchase
    ? resolveOrderPartyName(
      {orderType: 'purchase', provider: item?.provider?.name ? item.provider : orderParam?.provider || item?.provider},
      translatePurchaseLabel('supplierPending'),
    )
    : ''

  return {
  title: translateOrderText('title', 'orderSummary', 'Resumo do pedido'),
  base: {
    order: orderIdentitySource,
    cards: hasMarketplaceIntegration
      ? []
      : [
          {
            key: 'application',
            label: translateOrderText('label', 'application', 'Aplicativo'),
            value: orderAppLabel || '-',
          },
          {
            key: 'local-status',
            label: translateOrderText('label', 'localStatus', 'Status'),
            value: translatedLocalStatusLabel || '-',
          },
          {
            key: 'local-real-status',
            label:
              translateOrderText('label', 'localRealStatus', 'Situação'),
            value: translatedLocalRealStatusLabel || '-',
          },
          {
            key: 'payments',
            label: translateOrderText('title', 'payments', 'Pagamentos'),
            value: localInvoiceCards.length,
          },
        ],
    lines: hasMarketplaceIntegration
      ? []
      : [
          {
            key: 'created-at',
            label: translateOrderText('label', 'createdAt', 'Criado em'),
            value: formatOrderDateTime(resolvedOrderDateValue),
          },
          {
            key: 'updated-at',
            label: translateOrderText('label', 'updatedAt', 'Atualizado em'),
            value: formatOrderDateTime(item?.alterDate || resolvedOrderDateValue),
          },
          {
            key: 'local-order-id',
            label:
              translateOrderText('label', 'localOrderNumber', 'Pedido interno'),
            value: item?.id || orderParam?.id || '-',
          },
          {
            key: 'local-total',
            label: localDisplayLabel,
            value: Formatter.formatMoney(localDisplayAmount || 0),
          },
          isPurchase && {
            key: 'supplier',
            label: translatePurchaseLabel('supplier'),
            value: supplierName || translatePurchaseLabel('supplierPending'),
          },
          showClient && !!orderCustomerName && {
            key: 'customer',
            label: translateOrderText('label', 'customer', 'Cliente'),
            value: orderCustomerName,
          },
          showClient && !!orderCustomerPhone && {
            key: 'customer-phone',
            label: translateOrderText('label', 'phone', 'Telefone'),
            value: orderCustomerPhone,
          },
          showClient && !!orderCustomerDocument && {
            key: 'customer-document',
            label: orderCustomerDocumentLabel,
            value: orderCustomerDocument,
          },
          shouldShowOrderAddress && !!localOrderAddressParts.primary && {
            key: 'address',
            label: translateOrderText('label', 'delivery', 'Entrega'),
            value: localOrderAddressParts.primary,
          },
          ...summaryInformationEntries,
        ].filter(Boolean),
  },
  tabs: [],
  primaryAction: null,
  marketplace: marketplaceSummary?.summary,
  }
}
