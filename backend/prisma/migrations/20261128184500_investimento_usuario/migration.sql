ALTER TABLE "Investimento" ADD COLUMN "usuarioId" INTEGER;

UPDATE "Investimento" AS i
SET "usuarioId" = u.id
FROM "Usuario" AS u
WHERE u.email = 'professor@email.com'
  AND i."usuarioId" IS NULL;

DELETE FROM "Investimento" WHERE "usuarioId" IS NULL;

ALTER TABLE "Investimento" ALTER COLUMN "usuarioId" SET NOT NULL;

ALTER TABLE "Investimento"
ADD CONSTRAINT "Investimento_usuarioId_fkey"
FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "Investimento_usuarioId_idx" ON "Investimento"("usuarioId");
