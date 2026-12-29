import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';

const t = key => global.t?.t('orders', 'label', key);

/**
 * Empty and error states of the purchase tab (ui-orders#98). DefaultTable has no custom empty slot, so the purchase
 * tab shows this notice above the list: one way out per state ("Ver últimos 12 meses" / "Tentar de novo").
 * It only appears after a request for the current params finished, so it never flashes before the first load.
 */
export default function PurchaseHistoryNotice({
  error, isLoading, itemsCount, requestSignature, periodShortcut, onShowLast12Months, onRetry, themeColors = {},
}) {
  const [settledSignature, setSettledSignature] = useState(null);
  const sawLoadingRef = useRef(false);
  useEffect(() => { sawLoadingRef.current = false; setSettledSignature(null); }, [requestSignature]);
  useEffect(() => {
    if (isLoading) { sawLoadingRef.current = true; return; }
    if (sawLoadingRef.current) setSettledSignature(requestSignature);
  }, [isLoading, requestSignature]);

  if (isLoading || settledSignature !== requestSignature) return null;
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

const s = StyleSheet.create({
  box: {borderWidth: 1, borderRadius: 10, padding: 14, gap: 10, marginHorizontal: 12, marginTop: 12, alignItems: 'center'},
  message: {fontSize: 14, fontWeight: '600', textAlign: 'center'},
  action: {minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center'},
  actionText: {fontSize: 14, fontWeight: '600'},
});
