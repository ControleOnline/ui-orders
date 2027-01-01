// Pure helpers of the live sales list (no React): which realtime notices matter and how to repeat the current page.
export const RELOAD_DELAY_MS = 300;
// Busy companies receive many notices in a row; the list is fetched at most once per interval.
export const RELOAD_MIN_INTERVAL_MS = 3000;

const entityId = value => {
  const raw = value && typeof value === 'object' ? value.id ?? value['@id'] : value;
  return String(raw ?? '').match(/(\d+)\/?$/)?.[1] || '';
};

export const freshCompanyMessages = (messages, seen, companyId) =>
  (Array.isArray(messages) ? messages : []).filter(message => {
    if (!message || typeof message !== 'object' || seen.has(message)) return false;
    seen.add(message);
    const target = entityId(message.company);
    return !target || target === entityId(companyId);
  });

export const resolveReloadDelay = (lastReloadAt, now) =>
  Math.max(RELOAD_DELAY_MS, Number(lastReloadAt || 0) + RELOAD_MIN_INTERVAL_MS - now);

/**
 * Params of the page on screen, read from the store's last completed request, so the same page is fetched again.
 * null when that request is not this list's (the orders store is shared) or cannot be repeated as it was.
 */
export const resolveCurrentPageQuery = (lastCompletedRequest, requestParams) => {
  let request;
  try {
    request = JSON.parse(lastCompletedRequest?.requestKey || '');
  } catch {
    return null;
  }
  const params = request?.params;
  if (!params || request.append || !requestParams) return null;
  if (Object.values(params).some(value => value === null)) return null;
  const sameList = ['provider', 'orderType'].every(
    key => JSON.stringify(params[key]) === JSON.stringify(requestParams[key]),
  );
  return sameList ? params : null;
};
