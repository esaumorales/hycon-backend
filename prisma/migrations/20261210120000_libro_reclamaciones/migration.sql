-- Hojas del Libro de Reclamaciones virtual (Anexo I del D.S. 011-2011-PCM).
-- complaint_id es la numeracion correlativa que exige el reglamento.
CREATE TABLE "complaints" (
  "complaint_id" SERIAL NOT NULL,
  "uuid" UUID NOT NULL,
  "full_name" VARCHAR(160) NOT NULL,
  "document_type" VARCHAR(20) NOT NULL,
  "document_number" VARCHAR(20) NOT NULL,
  "email" VARCHAR(150) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "address" VARCHAR(250) NOT NULL,
  "reply_by" VARCHAR(20) NOT NULL DEFAULT 'correo',
  "is_minor" BOOLEAN NOT NULL DEFAULT false,
  "guardian_name" VARCHAR(160),
  "guardian_document" VARCHAR(20),
  "guardian_phone" VARCHAR(30),
  "guardian_email" VARCHAR(150),
  "guardian_address" VARCHAR(250),
  "item_kind" VARCHAR(20) NOT NULL,
  "item_description" TEXT NOT NULL,
  "claimed_amount" DECIMAL(10,2),
  "order_code" VARCHAR(40),
  "kind" VARCHAR(20) NOT NULL,
  "detail" TEXT NOT NULL,
  "request" TEXT NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  "answer" TEXT,
  "answered_at" TIMESTAMP(3),
  "due_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "complaints_pkey" PRIMARY KEY ("complaint_id")
);

CREATE UNIQUE INDEX "complaints_uuid_key" ON "complaints"("uuid");
CREATE INDEX "complaints_created_at_idx" ON "complaints"("created_at");
CREATE INDEX "complaints_status_idx" ON "complaints"("status");
