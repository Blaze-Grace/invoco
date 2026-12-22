/**
 * Plaintext & markdown sanitization helpers to prevent XSS / HTML injection
 * when rendering client-supplied notes or contract markdown.
 */

export function sanitizeMarkdownToSafeLines(input: string | null | undefined): string[] {
  if (!input) return [];
  const stripped = input
    // Remove script/style blocks completely
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    // Strip any remaining HTML tags
    .replace(/<[^>]+>/g, '')
    // Neutralize javascript: or data: URIs
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:text\/html/gi, '');

  return stripped.split(/\r?\n/);
}

export function sanitizePlainText(input: string | null | undefined, maxLen = 2000): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/javascript\s*:/gi, '')
    .trim()
    .slice(0, maxLen);
}

