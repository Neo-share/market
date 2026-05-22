// Type-only re-export. Never import this from runtime code on the web — tree-shakers
// treat it as type-only thanks to `export type`.
export type { AppRouter } from '@app/api/trpc/root'
