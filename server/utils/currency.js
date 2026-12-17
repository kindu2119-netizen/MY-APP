import crypto from 'crypto';

/**
 * Converts a major currency value (e.g. 125.50 ETB) into integer minor units (12550 santim).
 * Rejects non-finite numbers, <= 0, and > 2 decimal places.
 */
export function toMinorUnits(amountInput) {
  const num = typeof amountInput === 'string' ? Number(amountInput.trim()) : Number(amountInput);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Amount must be a positive number.');
  }
  const scaled = Math.round(num * 100);
  if (Math.abs(num * 100 - scaled) > 1e-6) {
    throw new Error('Amount cannot have more than 2 decimal places.');
  }
  if (!Number.isSafeInteger(scaled) || scaled <= 0) {
    throw new Error('Invalid transaction amount.');
  }
  return scaled;
}

export function formatMinorToETB(minorUnits) {
  const value = (Number(minorUnits || 0) / 100).toFixed(2);
  return `${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
}

export function maskAccountNumber(accountNumber) {
  if (!accountNumber || accountNumber.length < 4) return '****';
  const last4 = accountNumber.slice(-4);
  return `**** **** *${last4}`;
}

export function generateAccountNumber() {
  const randomDigits = crypto.randomInt(100000000, 999999999);
  return `1000${randomDigits}`;
}

export function generateReference(prefix = 'TXN') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${randomHex}`;
}
