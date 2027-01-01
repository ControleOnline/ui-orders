import { useEffect, useRef } from 'react';
import {
  freshCompanyMessages,
  resolveCurrentPageQuery,
  resolveReloadDelay,
} from '../../utils/orderHistoryRealtime';

/**
 * Keeps the sales list live: each realtime notice of the company repeats the current page in silence (same filters,
 * page and scroll). Messages are only read here, never consumed: the alert sound service reads the same list.
 */
export default function useOrderHistoryRealtime({
  enabled, isFocused, companyId, ordersGetters, orderActions, requestParams, onDayChange,
}) {
  const messages = ordersGetters?.messages;
  const seenRef = useRef(null);
  const timerRef = useRef(null);
  const pendingRef = useRef(false);
  const lastReloadAtRef = useRef(0);
  const dayRef = useRef(new Date().toDateString());
  const reloadRef = useRef(null);

  const schedule = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(
      () => reloadRef.current?.(),
      resolveReloadDelay(lastReloadAtRef.current, Date.now()),
    );
  };

  reloadRef.current = () => {
    if (!enabled || !isFocused) return;
    // A list still loading owns the store; wait for it instead of taking its place.
    if (ordersGetters?.activeRequestKey) {
      lastReloadAtRef.current = Date.now();
      schedule();
      return;
    }
    pendingRef.current = false;
    lastReloadAtRef.current = Date.now();
    // "Today" moved on while the screen was open: new dates make the table load by itself.
    const today = new Date().toDateString();
    if (dayRef.current !== today) {
      dayRef.current = today;
      onDayChange?.(today);
      return;
    }
    const query = resolveCurrentPageQuery(ordersGetters?.lastCompletedRequest, requestParams);
    if (!query) {
      orderActions?.setReload?.(true);
      return;
    }
    Promise.resolve(orderActions?.getItems?.({ ...query, __storeMeta: { preserveItems: true } })).catch(() => {});
  };

  useEffect(() => {
    // Notices that were already in the store belong to the load the screen has just made.
    if (!seenRef.current) {
      seenRef.current = new WeakSet();
      freshCompanyMessages(messages, seenRef.current, companyId);
      return;
    }
    if (freshCompanyMessages(messages, seenRef.current, companyId).length) pendingRef.current = true;
    if (enabled && isFocused && pendingRef.current) schedule();
  }, [companyId, enabled, isFocused, messages]);

  useEffect(() => () => clearTimeout(timerRef.current), []);
}
