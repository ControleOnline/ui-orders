import React, {useState} from 'react';
import DefaultEntityCard from '@controleonline/ui-default/src/react/components/cards/DefaultEntityCard';
import {resolveOrderHistoryStatusColor} from './orderHistoryStatusColor';
import {Text, TouchableOpacity, View, StyleSheet} from 'react-native';
import useDefaultTableTheme from '@controleonline/ui-default/src/react/components/table/useDefaultTableTheme';
import OrderIdentityLabel from '../../components/OrderIdentityLabel';
import Formatter from '@controleonline/ui-common/src/utils/formatter';
import { getEntityId, getOrderWarehouseLabel, getPeopleLabel, getPurchaseChannelLabel, getPurchaseSupplierLabel } from './orderHistoryHelpers';
import { isEstimatedPurchase } from '../../utils/orderHistoryQuery';
import { translatePurchaseLabel } from '../../utils/purchaseLabels';
import { nonBreakingMoney } from '../../utils/orderDetailsPresentation';

export default function OrderHistoryCard({order, openRow, onOpenOrder, purchaseSuppliersById}) {
  const {themeColors: c} = useDefaultTableTheme(null, 'compact');
  const text = c.cardText || c.textPrimary;
  const muted = c.textSecondary || text;
  const status = order?.status || {};
  const rawStatus = typeof status === 'string' ? status : status.status || status.name || '';
  const statusLabel = global.t?.t('orders', 'status', rawStatus.toLowerCase()) || rawStatus || '—';
  const statusColor = resolveOrderHistoryStatusColor(status, c);
  const [showEstimatedHelp, setShowEstimatedHelp] = useState(false);
  const isPurchase = order?.orderType === 'purchase';
  // Purchases show the supplier (provider); the client is the company itself (ui-orders#98).
  const supplier = isPurchase ? getPurchaseSupplierLabel(order, purchaseSuppliersById) : null;
  const clientId = getEntityId(order?.client);
  const client = isPurchase ? supplier.text : getPeopleLabel(order?.client) || purchaseSuppliersById?.[clientId] || 'Sem cliente';
  // Theme tokens only (no hex literal): the warning color, or the primary when the theme has no warning.
  // Warning is a signal only (border, tint, dot); its text stays on the dark card text token, because the
  // theme warning yellow is ~1.7:1 on the white card, below WCAG AA (ui-orders#98 Design/UX review).
  const warning = c.warning || c.primary;
  const estimated = isEstimatedPurchase(order);
  const type = ({sale: 'Venda', purchase: 'Compra', transfer: 'Transferência', loss: 'Perda', cart: 'Carrinho', tab: 'Comanda', table: 'Mesa', stamp: 'Carimbo'})[order?.orderType] || global.t?.t('orders', 'orderType', order?.orderType) || order?.orderType || '';
  const warehouse = getOrderWarehouseLabel(order);
  const channel = isPurchase ? getPurchaseChannelLabel(order) : typeof order?.app === 'object' ? order.app.name || order.app.label : order?.app;
  const itemsCount = Array.isArray(order?.orderProducts) ? order.orderProducts.length : null;
  const itemsLabel = itemsCount ? `${itemsCount} ${translatePurchaseLabel(itemsCount === 1 ? 'purchaseItem' : 'purchaseItems')}` : '';
  const date = order?.orderDate || order?.alterDate;
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Abrir pedido ${order.id}`} activeOpacity={0.85}
    style={{width:'100%'}} onPress={openRow || (() => onOpenOrder?.(order))}>
    <DefaultEntityCard embedded palette={c} bodyStyle={{gap:5}}><View style={s.head}><OrderIdentityLabel order={order} containerStyle={[s.identity, {borderColor: c.border, backgroundColor: c.inputBackground}]} primaryTextStyle={[s.id, {color: text}]} secondaryTextStyle={[s.meta, {color: muted}]} />
      <View style={[s.status, {borderColor: statusColor, backgroundColor: /^#[0-9a-f]{6}$/i.test(statusColor) ? statusColor + '10' : c.cardBackground}]}><Text style={[s.statusText, {color: statusColor}]}>{statusLabel}</Text></View>
    </View>
    {supplier?.pending ? <View style={s.pendingRow}><View style={[s.dot, {backgroundColor: warning}]} />
      <Text style={[s.client, s.pending, {color: text}]} numberOfLines={1}>{client}</Text></View>
      : <Text style={[s.client, {color: text}]} numberOfLines={1}>{client}</Text>}
    {isPurchase ? <View style={s.detail}>
      {/* Purchase tab: channel · items · location, without repeating "Compra"; estimated shows once, as a tag. */}
      {estimated ? <View style={[s.tag, {borderColor: warning}]}>
        {/* Tint through opacity: web theme colors are CSS variables, so an alpha suffix on the hex cannot be used. */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.tagTint, {backgroundColor: warning}]} />
        <Text style={[s.tagText, {color: text}]} numberOfLines={1}>{channel}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={translatePurchaseLabel('estimatedPurchaseHelp')}
          hitSlop={{top: 14, bottom: 14, left: 14, right: 14}} onPress={() => setShowEstimatedHelp(value => !value)}>
          <Text style={[s.tagHelp, {color: text, borderColor: warning}]}>?</Text>
        </TouchableOpacity></View> : null}
      <Text style={[s.meta, {color: muted}]} numberOfLines={1}>{[estimated ? '' : channel, itemsLabel, warehouse].filter(Boolean).join(' · ')}</Text>
    </View> : <Text style={[s.meta, {color: muted}]} numberOfLines={1}>{[channel, type, warehouse].filter(Boolean).join(' · ')}</Text>}
    {estimated && showEstimatedHelp ? <Text style={[s.meta, {color: muted}]}>{translatePurchaseLabel('estimatedPurchaseHelp')}</Text> : null}
    <View style={s.bottom}><Text style={[s.meta, {color: muted}]}>{date ? Formatter.formatDateYmdTodmY(date, !/T00:00:00| 00:00:00/.test(date)).replace(/(\d{2}:\d{2}):\d{2}/, '$1') : '—'}</Text>
      <Text style={[s.price, {color: text}]} numberOfLines={1}>{nonBreakingMoney(Formatter.formatMoney(order?.price || 0))}</Text>
    </View>
    </DefaultEntityCard>
  </TouchableOpacity>;
}

const s = StyleSheet.create({
  card: {padding: 10, gap: 5},
  head: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  id: {fontSize: 14, fontWeight: '700'},
  identity: {borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, gap: 3},
  status: {borderWidth: 1, borderRadius: 18, paddingHorizontal: 9, paddingVertical: 4},
  statusText: {fontSize: 12, fontWeight: '600'},
  client: {fontSize: 13},
  pending: {fontWeight: '600', flexShrink: 1},
  pendingRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  dot: {width: 8, height: 8, borderRadius: 4},
  detail: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6},
  tag: {flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden'},
  tagTint: {opacity: 0.15, borderRadius: 12},
  tagText: {fontSize: 12, fontWeight: '600'},
  tagHelp: {fontSize: 11, fontWeight: '700', borderWidth: 1, borderRadius: 8, width: 16, height: 16, lineHeight: 14, textAlign: 'center'},
  meta: {fontSize: 12, flexShrink: 1},
  bottom: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 2},
  price: {fontSize: 16, fontWeight: '700', flexGrow: 1, textAlign: 'right'},
  open: {fontSize: 12, marginTop: 5},
});
