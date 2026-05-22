/**
 * tRPC / 普通 Error 统一转为可读文案，便于 toast 展示。
 * 不引入 @trpc/client 运行时依赖，调用方可自行处理 TRPCClientError 特有字段（如 err.data.code）。
 */
export function messageFromUnknown(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message || fallback
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message: unknown }).message
    if (typeof msg === 'string') return msg || fallback
  }
  return fallback
}
