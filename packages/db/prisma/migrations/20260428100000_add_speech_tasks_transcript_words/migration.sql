-- 旧库可能早于 transcriptWords 字段创建；幂等补列
ALTER TABLE "speech_tasks" ADD COLUMN IF NOT EXISTS "transcriptWords" JSONB;
