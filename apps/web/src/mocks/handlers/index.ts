/**
 * 汇总所有 MSW handler，供 browser.ts 和 node.ts 使用。
 *
 * 使用惯例（类型3并行开发时）：
 *   - 每个 feature 在此目录下创建独立文件，例如 product.ts
 *   - 后端合并后，删除对应 handler 文件，并从此处移除 import
 *
 * 示例：
 *   import { productHandlers } from './product'
 *   export const handlers = [...productHandlers]
 */
export const handlers: never[] = []
