/**
 * 仅允许站内相对路径回调，防止开放重定向。
 */
export function safeAppCallbackUrl(raw: string | null | undefined, fallback: string): string {
  if (raw == null || typeof raw !== 'string') return fallback
  const t = raw.trim()
  if (!t.startsWith('/') || t.startsWith('//')) return fallback
  return t
}
