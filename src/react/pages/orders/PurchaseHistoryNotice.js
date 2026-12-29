import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {translatePurchaseLabel as t} from '../../utils/purchaseLabels';
import {buildLast12MonthsPeriod} from '../../utils/orderHistoryQuery';

/**
 * True once a request for the current params finished. The page owns this state: the notice itself remounts every
 * time DefaultTable swaps its loading row for the empty slot, so it cannot remember that it saw the load.
 */
export function usePurchaseNoticeSettled(isLoading, requestSignature) {
  const [settledSignature, setSettledSignature] = useState(null);
  const sawLoadingRef = useRef(false);
  useEffect(() => { sawLoadingRef.current = false; setSettledSignature(null); }, [requestSignature]);
  useEffect(() => {
    if (isLoading) { sawLoadingRef.current = true; return; }
    if (sawLoadingRef.current) setSettledSignature(requestSignature);
  }, [isLoading, requestSignature]);
  return !isLoading && settledSignature === requestSignature;
}

/**
 * Empty and error states of the purchase tab (ui-orders#98): one message and one way out per state
 * ("Ver últimos 12 meses" / "Tentar de novo"). It renders inside DefaultTable as its `emptyComponent`, so it replaces
 * "Nenhum registro encontrado" instead of showing a second empty message above the list.
 * It only appears after a request for the current params finished (`settled`), so it never flashes before the first load.
 */
export default function PurchaseHistoryNotice({
  error, settled, itemsCount, periodShortcut, onShowLast12Months, onRetry, themeColors = {},
}) {
  if (!settled) return null;
  const hasError = Boolean(error);
  if (!hasError && itemsCount > 0) return null;

  const accent = themeColors.primary;
  const showLast12Months = !hasError && periodShortcut === '90d';
  const message = hasError ? t('purchasesLoadError') : showLast12Months ? t('purchasesEmpty90d') : t('purchasesEmptyPeriod');
  const actionLabel = hasError ? t('tryAgain') : showLast12Months ? t('viewLast12Months') : '';
  const onAction = hasError ? onRetry : onShowLast12Months;

  return <View accessibilityRole={hasError ? 'alert' : 'summary'}
    style={[s.box, {borderColor: hasError ? themeColors.iconDanger || themeColors.error || accent : themeColors.cardBorder, backgroundColor: themeColors.cardBackground}]}>
    <Text style={[s.message, {color: themeColors.textPrimary}]}>{message}</Text>
    {actionLabel ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction}
      style={[s.action, {borderColor: accent}]}>
      <Text style={[s.actionText, {color: accent}]}>{actionLabel}</Text>
    </TouchableOpacity> : null}
  </View>;
}

// DefaultTable keeps `emptyComponent` in its store configs and re-syncs them only by signature, so it receives this
// stable component type; the notice props travel through the context the page provides around the table.
export const PurchaseHistoryNoticeContext = createContext(null);

export function PurchaseHistoryEmptySlot() {
  const props = useContext(PurchaseHistoryNoticeContext);
  return props ? <PurchaseHistoryNotice {...props} /> : null;
}

/** Notice wiring of OrderHistoryPage: context props plus the `emptyComponent` handed to DefaultTable. */
export function usePurchaseHistoryNotice({
  enabled, ordersGetters, orders, historyFilters, historyRequestParams, applyHistoryFilters, orderActions, themeColors,
}) {
  const requestSignature = useMemo(() => JSON.stringify(historyRequestParams || {}), [historyRequestParams]);
  const settled = usePurchaseNoticeSettled(Boolean(ordersGetters.isLoadingList), requestSignature);
  const onShowLast12Months = useCallback(() => {
    applyHistoryFilters({...historyFilters, alterDate: buildLast12MonthsPeriod()});
  }, [applyHistoryFilters, historyFilters]);
  const onRetry = useCallback(() => orderActions.setReload?.(true), [orderActions]);
  const error = ordersGetters.error;
  const itemsCount = orders.length;
  const periodShortcut = historyFilters?.alterDate?.shortcut;
  const props = useMemo(
    () => (enabled ? {error, settled, itemsCount, periodShortcut, onShowLast12Months, onRetry, themeColors} : null),
    [enabled, error, settled, itemsCount, periodShortcut, onShowLast12Months, onRetry, themeColors],
  );
  return {props, emptyComponent: enabled ? PurchaseHistoryEmptySlot : null};
}

const s = StyleSheet.create({
  box: {borderWidth: 1, borderRadius: 10, padding: 14, gap: 10, marginHorizontal: 12, marginTop: 12, alignItems: 'center'},
  message: {fontSize: 14, fontWeight: '600', textAlign: 'center'},
  action: {minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center'},
  actionText: {fontSize: 14, fontWeight: '600'},
});
