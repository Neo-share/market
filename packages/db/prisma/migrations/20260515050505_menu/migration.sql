-- AlterTable
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'menus'
      AND column_name = 'updatedAt'
  ) THEN
    ALTER TABLE "menus" ALTER COLUMN "updatedAt" DROP DEFAULT;
  END IF;
END
$$;
