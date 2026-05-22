-- 语块级时间轴（Whisper segments 规范化）；可选字段，旧库幂等补列
ALTER TABLE "speech_tasks" ADD COLUMN IF NOT EXISTS "transcriptSegments" JSONB;
