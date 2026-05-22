import { z } from 'zod'

export const PaginationInputSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
})
export type PaginationInput = z.infer<typeof PaginationInputSchema>

export const makePaginationOutputSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  })
