import React from 'react'
import {Text, View} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'

/** Order total card, shared by the sale and purchase details. */
export default function OrderTotalCard({localStyles, ppcColors, label = '', value, accessibilityLabel}) {
  return (
    <View style={localStyles.mobileCompactSummaryCard}>
      <View style={localStyles.mobileCompactSummaryGrid}>
        <View
          accessible
          accessibilityLabel={accessibilityLabel}
          style={localStyles.mobileCompactSummaryItem}
        >
          <View
            style={[
              localStyles.mobileCompactSummaryTopRow,
              {justifyContent: label ? 'space-between' : 'flex-end'},
            ]}
          >
            {label ? <Text style={localStyles.mobileInfoLabel}>{label}</Text> : null}
            <View style={localStyles.mobileCompactSummaryMetric}>
              <Icon name="payments" size={15} color={ppcColors.accentInfo} />
              <Text
                style={[
                  localStyles.mobileCompactSummaryValue,
                  localStyles.mobileCompactSummaryValueStrong,
                ]}
                numberOfLines={1}
              >
                {value}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  )
}
