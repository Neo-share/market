-- AlterTable
ALTER TABLE "speech_tasks" ADD COLUMN     "savedMarks" JSONB,
ADD COLUMN     "savedPhonetics" JSONB,
ADD COLUMN     "savedTranscriptText" TEXT,
ADD COLUMN     "savedTranscriptWords" JSONB;
