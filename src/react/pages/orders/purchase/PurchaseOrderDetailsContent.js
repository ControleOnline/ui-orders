import React from 'react'
import {ScrollView, Text, View} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import Formatter from '@controleonline/ui-common/src/utils/formatter'
import OrderTotalCard from '../sales/orderDetails/OrderTotalCard'
import {resolveOrderPartyName} from '../../../utils/orderHistoryQuery'
import {translatePurchaseLabel} from '../../../utils/purchaseLabels'
import {nonBreakingMoney, translateOrderText} from '../../../utils/orderDetailsPresentation'

/** Body of the PURCHASE order details: supplier (provider), total and items. */
export default function PurchaseOrderDetailsContent({
  localStyles,
  ppcColors,
  mobileOrderBottomSpacing,
  purchaseSupplier,
  localOrderTotal,
  renderItemsTab,
}) {
  // The client of a purchase is the company itself: the other party is the provider.
  const supplierName = resolveOrderPartyName(
    {orderType: 'purchase', provider: purchaseSupplier},
    translatePurchaseLabel('supplierPending'),
  )
  const totalLabel = translateOrderText('label', 'purchaseTotal', 'Total da compra')
  const total = nonBreakingMoney(Formatter.formatMoney(localOrderTotal || 0))

  return (
    <ScrollView
      contentContainerStyle={[
        localStyles.mobileOrderScrollContent,
        {paddingBottom: mobileOrderBottomSpacing},
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={localStyles.mobileOrderLayout}>
        <View style={localStyles.mobileInfoCard}>
          <View style={localStyles.mobileInfoHeader}>
            <View style={localStyles.mobileInfoIconWrap}>
              <Icon name="local-shipping" size={16} color={ppcColors.accentInfo} />
            </View>
            <View style={localStyles.mobileInfoTextWrap}>
              <Text style={localStyles.mobileInfoLabel}>{translatePurchaseLabel('supplier')}</Text>
              <Text style={localStyles.mobileInfoTitle}>
                {supplierName || translatePurchaseLabel('supplierPending')}
              </Text>
            </View>
          </View>
        </View>

        <OrderTotalCard
          localStyles={localStyles}
          ppcColors={ppcColors}
          label={totalLabel}
          value={total}
          accessibilityLabel={`${totalLabel}: ${total}`}
        />

        <View style={localStyles.mobileInfoCard}>{renderItemsTab('main')}</View>
      </View>
    </ScrollView>
  )
}
