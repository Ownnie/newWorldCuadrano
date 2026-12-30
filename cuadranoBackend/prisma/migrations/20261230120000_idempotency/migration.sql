-- AlterTable
ALTER TABLE "verificaciones" ADD COLUMN "clave_idempotencia" TEXT,
ADD COLUMN "huella_contenido" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "verificaciones_clave_idempotencia_key" ON "verificaciones"("clave_idempotencia");
