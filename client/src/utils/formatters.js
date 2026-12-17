export function formatETB(minorUnits) {
  const value = Number(minorUnits || 0) / 100;
  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskAccount(accountNumber) {
  if (!accountNumber || accountNumber.length < 4) return '****';
  return `**** **** *${accountNumber.slice(-4)}`;
}
