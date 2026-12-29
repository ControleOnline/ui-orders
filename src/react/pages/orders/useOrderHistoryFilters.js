import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  areHistoryFiltersEqual,
  buildDefaultHistoryFilters,
  buildStatusOptions,
  buildStatusOptionsSignature,
} from './orderHistoryHelpers';

/**
 * Owns historyFilters state + store setFilters with anti-loop guards (React #185).
 */
export default function useOrderHistoryFilters({ orderActions, statusItems, operationalSingleItem = false, orderTypeFilter = 'sale' }) {
  const setFiltersRef = useRef(orderActions?.setFilters);
  setFiltersRef.current = orderActions?.setFilters;

  const [historyFilters, setHistoryFilters] = useState(() => operationalSingleItem ? {} : buildDefaultHistoryFilters(orderTypeFilter));
  const historyFiltersRef = useRef(historyFilters);
  historyFiltersRef.current = historyFilters;

  const applyHistoryFilters = useCallback(nextFilters => {
    const resolvedFilters =
      nextFilters && typeof nextFilters === 'object' && !Array.isArray(nextFilters)
        ? nextFilters
        : {};

    if (areHistoryFiltersEqual(historyFiltersRef.current, resolvedFilters)) {
      return;
    }

    setHistoryFilters(resolvedFilters);
    historyFiltersRef.current = resolvedFilters;

    if (typeof setFiltersRef.current === 'function') {
      setFiltersRef.current(resolvedFilters);
    }
  }, []);

  const statusOptions = useMemo(() => buildStatusOptions(statusItems), [statusItems]);
  const statusOptionsSignature = useMemo(
    () => buildStatusOptionsSignature(statusOptions),
    [statusOptions],
  );

  useEffect(() => {
    // Each tab opens on its own default period (purchases: last 90 days, ui-orders#98).
    const next = operationalSingleItem ? {} : buildDefaultHistoryFilters(orderTypeFilter);
    setHistoryFilters(next);historyFiltersRef.current=next;setFiltersRef.current?.(next);
  }, [operationalSingleItem, orderTypeFilter]);

  useEffect(() => {
    setHistoryFilters(current => {
      const next = { ...current };
      let changed = false;

      if (
        next.status &&
        !statusOptions.some(option => option.value === next.status || option.key === next.status)
      ) {
        delete next.status;
        changed = true;
      }

      if (!changed) {
        return current;
      }

      historyFiltersRef.current = next;
      if (typeof setFiltersRef.current === 'function') {
        setFiltersRef.current(next);
      }
      return next;
    });
  }, [statusOptionsSignature, statusOptions]);

  return {
    historyFilters,
    applyHistoryFilters,
    statusOptions,
  };
}
