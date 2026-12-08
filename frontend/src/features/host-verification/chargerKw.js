/**
 * Client-side mirror of the server's charger power rule, so the host sees the
 * reason in their own language before the request is sent. The API enforces
 * the same range (hostVerification.service.js → chargerKwError).
 */
import { CHARGER_KW_RANGE, PROPERTY_TYPE } from '@/lib/constants';

export function chargerKwRange(propertyType) {
  return propertyType === PROPERTY_TYPE.MALL ? CHARGER_KW_RANGE.MALL : CHARGER_KW_RANGE.RESIDENTIAL;
}

/** Translated error for a kW value, or null when it is within range. */
export function chargerKwError(t, value, propertyType) {
  const { min, max } = chargerKwRange(propertyType);
  const kw = Number(value);
  if (value !== '' && value !== null && value !== undefined && Number.isFinite(kw) && kw >= min && kw <= max) {
    return null;
  }
  const key = propertyType === PROPERTY_TYPE.MALL ? 'spaceForm.kwRangeMall' : 'spaceForm.kwRangeResidential';
  return t(key, { min, max });
}
