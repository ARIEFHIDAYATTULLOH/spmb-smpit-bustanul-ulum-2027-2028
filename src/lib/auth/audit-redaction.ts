const SENSITIVE_KEY = /(password|passphrase|token|secret|authorization|cookie|nik|nisn|phone|telephone|email|address|bank|account(number|no)?|storagekey|documenturl|proof(url|key)?|resetcode|activationcode)/i;

/** Redacts direct identifiers and credentials before audit payloads are stored or displayed. */
export function sanitizeAuditPayload(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[TRUNCATED]';
  if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return value.length > 2000 ? `${value.slice(0, 2000)}…[TRUNCATED]` : value;
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitizeAuditPayload(item, depth + 1));
  if (typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>).slice(0, 100)) {
      output[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : sanitizeAuditPayload(child, depth + 1);
    }
    return output;
  }
  return String(value);
}
