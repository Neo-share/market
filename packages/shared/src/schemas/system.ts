import { z } from 'zod'

export const SystemStatusSchema = z.enum(['ACTIVE', 'DISABLED'])
export type SystemStatus = z.infer<typeof SystemStatusSchema>

const codeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9_]+$/, '仅允许小写字母、数字与下划线')

export const DeptRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  parentId: z.string().nullable(),
  sortOrder: z.number().int(),
  leader: z.string().nullable(),
  mobile: z.string().nullable(),
  email: z.string().nullable(),
  status: SystemStatusSchema,
})
export type DeptRow = z.infer<typeof DeptRowSchema>

export const DeptListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
  status: SystemStatusSchema.nullable().default(null),
})
export type DeptListInput = z.infer<typeof DeptListInputSchema>

export const DeptCreateInputSchema = z.object({
  code: codeSchema,
  name: z.string().min(1).max(128),
  parentId: z.string().min(1).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999_999).default(0),
  leader: z.string().max(64).nullable().optional(),
  mobile: z.string().max(32).nullable().optional(),
  email: z.string().email().max(128).nullable().optional(),
  status: SystemStatusSchema.default('ACTIVE'),
})
export type DeptCreateInput = z.infer<typeof DeptCreateInputSchema>

export const DeptUpdateInputSchema = z.object({
  id: z.string().min(1),
  code: codeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  parentId: z.string().min(1).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999_999).optional(),
  leader: z.string().max(64).nullable().optional(),
  mobile: z.string().max(32).nullable().optional(),
  email: z.string().email().max(128).nullable().optional(),
  status: SystemStatusSchema.optional(),
})
export type DeptUpdateInput = z.infer<typeof DeptUpdateInputSchema>

export const DeptIdInputSchema = z.object({
  id: z.string().min(1),
})
export type DeptIdInput = z.infer<typeof DeptIdInputSchema>

export const PostRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  sortOrder: z.number().int(),
  status: SystemStatusSchema,
  remark: z.string().nullable(),
})
export type PostRow = z.infer<typeof PostRowSchema>

export const PostListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
  status: SystemStatusSchema.nullable().default(null),
})
export type PostListInput = z.infer<typeof PostListInputSchema>

export const PostCreateInputSchema = z.object({
  code: codeSchema,
  name: z.string().min(1).max(128),
  sortOrder: z.number().int().min(0).max(999_999).default(0),
  status: SystemStatusSchema.default('ACTIVE'),
  remark: z.string().max(500).nullable().optional(),
})
export type PostCreateInput = z.infer<typeof PostCreateInputSchema>

export const PostUpdateInputSchema = z.object({
  id: z.string().min(1),
  code: codeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  sortOrder: z.number().int().min(0).max(999_999).optional(),
  status: SystemStatusSchema.optional(),
  remark: z.string().max(500).nullable().optional(),
})
export type PostUpdateInput = z.infer<typeof PostUpdateInputSchema>

export const PostIdInputSchema = z.object({
  id: z.string().min(1),
})
export type PostIdInput = z.infer<typeof PostIdInputSchema>

export const DictTypeRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  status: SystemStatusSchema,
  remark: z.string().nullable(),
})
export type DictTypeRow = z.infer<typeof DictTypeRowSchema>

export const DictTypeListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
  status: SystemStatusSchema.nullable().default(null),
})
export type DictTypeListInput = z.infer<typeof DictTypeListInputSchema>

export const DictTypeCreateInputSchema = z.object({
  code: codeSchema,
  name: z.string().min(1).max(128),
  status: SystemStatusSchema.default('ACTIVE'),
  remark: z.string().max(500).nullable().optional(),
})
export type DictTypeCreateInput = z.infer<typeof DictTypeCreateInputSchema>

export const DictTypeUpdateInputSchema = z.object({
  id: z.string().min(1),
  code: codeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  status: SystemStatusSchema.optional(),
  remark: z.string().max(500).nullable().optional(),
})
export type DictTypeUpdateInput = z.infer<typeof DictTypeUpdateInputSchema>

export const DictTypeIdInputSchema = z.object({
  id: z.string().min(1),
})
export type DictTypeIdInput = z.infer<typeof DictTypeIdInputSchema>

export const DictDataRowSchema = z.object({
  id: z.string(),
  dictTypeCode: z.string(),
  label: z.string(),
  value: z.string(),
  sortOrder: z.number().int(),
  status: SystemStatusSchema,
  remark: z.string().nullable(),
})
export type DictDataRow = z.infer<typeof DictDataRowSchema>

export const DictDataListInputSchema = z.object({
  dictTypeCode: z.string().trim().max(64).default(''),
  keyword: z.string().trim().max(128).default(''),
  status: SystemStatusSchema.nullable().default(null),
})
export type DictDataListInput = z.infer<typeof DictDataListInputSchema>

export const DictDataCreateInputSchema = z.object({
  dictTypeCode: codeSchema,
  label: z.string().min(1).max(128),
  value: z.string().min(1).max(128),
  sortOrder: z.number().int().min(0).max(999_999).default(0),
  status: SystemStatusSchema.default('ACTIVE'),
  remark: z.string().max(500).nullable().optional(),
})
export type DictDataCreateInput = z.infer<typeof DictDataCreateInputSchema>

export const DictDataUpdateInputSchema = z.object({
  id: z.string().min(1),
  dictTypeCode: codeSchema.optional(),
  label: z.string().min(1).max(128).optional(),
  value: z.string().min(1).max(128).optional(),
  sortOrder: z.number().int().min(0).max(999_999).optional(),
  status: SystemStatusSchema.optional(),
  remark: z.string().max(500).nullable().optional(),
})
export type DictDataUpdateInput = z.infer<typeof DictDataUpdateInputSchema>

export const DictDataIdInputSchema = z.object({
  id: z.string().min(1),
})
export type DictDataIdInput = z.infer<typeof DictDataIdInputSchema>

export const ConfigRowSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  value: z.string(),
  builtin: z.boolean(),
  remark: z.string().nullable(),
})
export type ConfigRow = z.infer<typeof ConfigRowSchema>

export const ConfigListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
})
export type ConfigListInput = z.infer<typeof ConfigListInputSchema>

export const ConfigCreateInputSchema = z.object({
  key: codeSchema,
  name: z.string().min(1).max(128),
  value: z.string().max(10_000).default(''),
  builtin: z.boolean().default(false),
  remark: z.string().max(500).nullable().optional(),
})
export type ConfigCreateInput = z.infer<typeof ConfigCreateInputSchema>

export const ConfigUpdateInputSchema = z.object({
  id: z.string().min(1),
  key: codeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  value: z.string().max(10_000).optional(),
  builtin: z.boolean().optional(),
  remark: z.string().max(500).nullable().optional(),
})
export type ConfigUpdateInput = z.infer<typeof ConfigUpdateInputSchema>

export const ConfigIdInputSchema = z.object({
  id: z.string().min(1),
})
export type ConfigIdInput = z.infer<typeof ConfigIdInputSchema>

export const NoticeTypeSchema = z.enum(['NOTICE', 'ANNOUNCEMENT'])
export type NoticeType = z.infer<typeof NoticeTypeSchema>

export const NoticeStatusSchema = z.enum(['DRAFT', 'PUBLISHED'])
export type NoticeStatus = z.infer<typeof NoticeStatusSchema>

export const NoticeRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: NoticeTypeSchema,
  status: NoticeStatusSchema,
  content: z.string(),
  publisher: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})
export type NoticeRow = z.infer<typeof NoticeRowSchema>

export const NoticeListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
  type: NoticeTypeSchema.nullable().default(null),
  status: NoticeStatusSchema.nullable().default(null),
})
export type NoticeListInput = z.infer<typeof NoticeListInputSchema>

export const NoticeCreateInputSchema = z.object({
  title: z.string().min(1).max(200),
  type: NoticeTypeSchema.default('NOTICE'),
  status: NoticeStatusSchema.default('DRAFT'),
  content: z.string().min(1).max(20_000),
  publisher: z.string().max(128).nullable().optional(),
})
export type NoticeCreateInput = z.infer<typeof NoticeCreateInputSchema>

export const NoticeUpdateInputSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200).optional(),
  type: NoticeTypeSchema.optional(),
  status: NoticeStatusSchema.optional(),
  content: z.string().min(1).max(20_000).optional(),
  publisher: z.string().max(128).nullable().optional(),
})
export type NoticeUpdateInput = z.infer<typeof NoticeUpdateInputSchema>

export const NoticeIdInputSchema = z.object({
  id: z.string().min(1),
})
export type NoticeIdInput = z.infer<typeof NoticeIdInputSchema>
