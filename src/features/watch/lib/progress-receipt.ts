const day = 86400000;
export const deliveryWindow = 30 * day;
export const receiptRetention = deliveryWindow + day;
// Older clients used bare UUIDs. Those IDs have no verifiable expiry.
export function receiptStatus(id: string, now: number) {
  const parts = id.split(':');
  if (parts.length === 1) return 200;
  if (parts.length !== 2 || !/^\d{13}$/.test(parts[0])) return 400;
  const timestamp = Number(parts[0]);
  if (timestamp > now + day) return 400;
  return timestamp <= now - deliveryWindow ? 410 : 200;
}
