import {
  ConfigCreateInputSchema,
  ConfigIdInputSchema,
  ConfigListInputSchema,
  ConfigUpdateInputSchema,
  DeptCreateInputSchema,
  DeptIdInputSchema,
  DeptListInputSchema,
  DeptUpdateInputSchema,
  DictDataCreateInputSchema,
  DictDataIdInputSchema,
  DictDataListInputSchema,
  DictDataUpdateInputSchema,
  DictTypeCreateInputSchema,
  DictTypeIdInputSchema,
  DictTypeListInputSchema,
  DictTypeUpdateInputSchema,
  NoticeCreateInputSchema,
  NoticeIdInputSchema,
  NoticeListInputSchema,
  NoticeUpdateInputSchema,
  PostCreateInputSchema,
  PostIdInputSchema,
  PostListInputSchema,
  PostUpdateInputSchema,
  RBAC_PERMISSION_CODES,
} from '@repo/shared'
import { permissionProcedure, router } from '../../trpc/trpc'
import * as systemService from './system.service'

export const systemRouter = router({
  listDepts: permissionProcedure(RBAC_PERMISSION_CODES.DEPT_LIST)
    .input(DeptListInputSchema)
    .query(({ ctx, input }) => systemService.listDepts(ctx, input)),
  createDept: permissionProcedure(RBAC_PERMISSION_CODES.DEPT_CREATE)
    .input(DeptCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createDept(ctx, input)),
  updateDept: permissionProcedure(RBAC_PERMISSION_CODES.DEPT_UPDATE)
    .input(DeptUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updateDept(ctx, input)),
  deleteDept: permissionProcedure(RBAC_PERMISSION_CODES.DEPT_DELETE)
    .input(DeptIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deleteDept(ctx, input)),

  listPosts: permissionProcedure(RBAC_PERMISSION_CODES.POST_LIST)
    .input(PostListInputSchema)
    .query(({ ctx, input }) => systemService.listPosts(ctx, input)),
  createPost: permissionProcedure(RBAC_PERMISSION_CODES.POST_CREATE)
    .input(PostCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createPost(ctx, input)),
  updatePost: permissionProcedure(RBAC_PERMISSION_CODES.POST_UPDATE)
    .input(PostUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updatePost(ctx, input)),
  deletePost: permissionProcedure(RBAC_PERMISSION_CODES.POST_DELETE)
    .input(PostIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deletePost(ctx, input)),

  listDictTypes: permissionProcedure(RBAC_PERMISSION_CODES.DICT_TYPE_LIST)
    .input(DictTypeListInputSchema)
    .query(({ ctx, input }) => systemService.listDictTypes(ctx, input)),
  createDictType: permissionProcedure(RBAC_PERMISSION_CODES.DICT_TYPE_CREATE)
    .input(DictTypeCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createDictType(ctx, input)),
  updateDictType: permissionProcedure(RBAC_PERMISSION_CODES.DICT_TYPE_UPDATE)
    .input(DictTypeUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updateDictType(ctx, input)),
  deleteDictType: permissionProcedure(RBAC_PERMISSION_CODES.DICT_TYPE_DELETE)
    .input(DictTypeIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deleteDictType(ctx, input)),

  listDictData: permissionProcedure(RBAC_PERMISSION_CODES.DICT_DATA_LIST)
    .input(DictDataListInputSchema)
    .query(({ ctx, input }) => systemService.listDictData(ctx, input)),
  createDictData: permissionProcedure(RBAC_PERMISSION_CODES.DICT_DATA_CREATE)
    .input(DictDataCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createDictData(ctx, input)),
  updateDictData: permissionProcedure(RBAC_PERMISSION_CODES.DICT_DATA_UPDATE)
    .input(DictDataUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updateDictData(ctx, input)),
  deleteDictData: permissionProcedure(RBAC_PERMISSION_CODES.DICT_DATA_DELETE)
    .input(DictDataIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deleteDictData(ctx, input)),

  listConfigs: permissionProcedure(RBAC_PERMISSION_CODES.CONFIG_LIST)
    .input(ConfigListInputSchema)
    .query(({ ctx, input }) => systemService.listConfigs(ctx, input)),
  createConfig: permissionProcedure(RBAC_PERMISSION_CODES.CONFIG_CREATE)
    .input(ConfigCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createConfig(ctx, input)),
  updateConfig: permissionProcedure(RBAC_PERMISSION_CODES.CONFIG_UPDATE)
    .input(ConfigUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updateConfig(ctx, input)),
  deleteConfig: permissionProcedure(RBAC_PERMISSION_CODES.CONFIG_DELETE)
    .input(ConfigIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deleteConfig(ctx, input)),

  listNotices: permissionProcedure(RBAC_PERMISSION_CODES.NOTICE_LIST)
    .input(NoticeListInputSchema)
    .query(({ ctx, input }) => systemService.listNotices(ctx, input)),
  createNotice: permissionProcedure(RBAC_PERMISSION_CODES.NOTICE_CREATE)
    .input(NoticeCreateInputSchema)
    .mutation(({ ctx, input }) => systemService.createNotice(ctx, input)),
  updateNotice: permissionProcedure(RBAC_PERMISSION_CODES.NOTICE_UPDATE)
    .input(NoticeUpdateInputSchema)
    .mutation(({ ctx, input }) => systemService.updateNotice(ctx, input)),
  deleteNotice: permissionProcedure(RBAC_PERMISSION_CODES.NOTICE_DELETE)
    .input(NoticeIdInputSchema)
    .mutation(({ ctx, input }) => systemService.deleteNotice(ctx, input)),
})
