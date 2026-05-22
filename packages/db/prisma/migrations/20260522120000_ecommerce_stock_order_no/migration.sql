-- 商品库存
ALTER TABLE "products" ADD COLUMN "stock" INTEGER NOT NULL DEFAULT 0;

-- 订单号：先 nullable 回填再设 NOT NULL + UNIQUE
ALTER TABLE "orders" ADD COLUMN "orderNo" TEXT;

UPDATE "orders"
SET "orderNo" = 'ORD' || to_char("createdAt", 'YYYYMMDD') || upper(substr(md5("id"), 1, 6))
WHERE "orderNo" IS NULL;

ALTER TABLE "orders" ALTER COLUMN "orderNo" SET NOT NULL;

CREATE UNIQUE INDEX "orders_orderNo_key" ON "orders"("orderNo");

CREATE INDEX "orders_status_createdAt_idx" ON "orders"("status", "createdAt");
