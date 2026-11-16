-- Rejected payments would read as paid once the status column is gone, so remove them first.
UPDATE "order_items" SET "harga" = NULL, "harga_sumber_payment_id" = NULL WHERE "harga_sumber_payment_id" IN (SELECT "id" FROM "payments" WHERE "status" = 'ditolak');--> statement-breakpoint
DELETE FROM "payments" WHERE "status" = 'ditolak';--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "alasan";--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "diperiksa_pada";--> statement-breakpoint
DROP TYPE "public"."payment_status";