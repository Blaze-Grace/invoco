/**
 * Neutralizes CSV formula injection (Excel / Google Sheets) by prefixing cells
 * beginning with =, +, -, @, tab, or CR with a leading single quote.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  return 'data:text/csv;charset=utf-8,' + encodeURIComponent(lines.join('\n'));
}

