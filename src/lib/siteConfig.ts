// Single place for store-wide facts that appear in several texts.
// Delivery: total time from placing the order to it reaching the customer.
// The pincode estimate API (backend/src/delivery/delivery.service.ts) uses the same 5 and 9.
export const DELIVERY_MIN_DAYS = 5;
export const DELIVERY_MAX_DAYS = 9;
export const DELIVERY_RANGE_TEXT = `${DELIVERY_MIN_DAYS}–${DELIVERY_MAX_DAYS} working days`;
