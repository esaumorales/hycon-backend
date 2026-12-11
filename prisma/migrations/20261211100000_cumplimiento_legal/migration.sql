-- Prueba del consentimiento: la Ley 29733 pone la carga en la empresa
ALTER TABLE "users" ADD COLUMN "consent_accepted_at" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN "consent_version" VARCHAR(20);

-- Comprobante que pide el cliente; la factura necesita RUC y razon social
ALTER TABLE "orders" ADD COLUMN "receipt_type" VARCHAR(10) NOT NULL DEFAULT 'boleta';
ALTER TABLE "orders" ADD COLUMN "tax_id" VARCHAR(11);
ALTER TABLE "orders" ADD COLUMN "business_name" VARCHAR(200);

-- Consentimiento de quien cotiza sin tener cuenta
ALTER TABLE "quote_requests" ADD COLUMN "consent_accepted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "quote_requests" ADD COLUMN "consent_version" VARCHAR(20) NOT NULL DEFAULT 'v1';
