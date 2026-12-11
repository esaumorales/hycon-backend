-- Un solo pedido de revision, garantizado por la base.
--
-- El guion miraba si existia y si no lo creaba, y dos corridas a la vez podian
-- colarse las dos. El indice es parcial a proposito: solo alcanza a las filas
-- del proveedor "revision", asi que los cobros de clientes no se tocan.
CREATE UNIQUE INDEX IF NOT EXISTS "payments_revision_unico"
  ON "payments" ("provider")
  WHERE "provider" = 'revision';
