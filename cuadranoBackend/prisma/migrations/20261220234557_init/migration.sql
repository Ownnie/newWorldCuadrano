-- CreateEnum
CREATE TYPE "EstadoCaso" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "AccionCaso" AS ENUM ('CREATED', 'CLOSED', 'REOPENED');

-- CreateTable
CREATE TABLE "verificaciones" (
    "id" TEXT NOT NULL,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nombre" TEXT NOT NULL,
    "archivo_pedidos" TEXT NOT NULL,
    "archivo_entregas" TEXT NOT NULL,
    "archivo_facturas" TEXT NOT NULL,

    CONSTRAINT "verificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lineas_pedido" (
    "id" TEXT NOT NULL,
    "verificaciones_id" TEXT NOT NULL,
    "pedido_id" TEXT NOT NULL,
    "producto_id" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "fila_csv" INTEGER NOT NULL,

    CONSTRAINT "lineas_pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lineas_entrega" (
    "id" TEXT NOT NULL,
    "verificaciones_id" TEXT NOT NULL,
    "entrega_id" TEXT NOT NULL,
    "pedido_id" TEXT NOT NULL,
    "producto_id" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "fila_csv" INTEGER NOT NULL,

    CONSTRAINT "lineas_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lineas_factura" (
    "id" TEXT NOT NULL,
    "verificaciones_id" TEXT NOT NULL,
    "factura_id" TEXT NOT NULL,
    "pedido_id" TEXT NOT NULL,
    "producto_id" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "fila_csv" INTEGER NOT NULL,

    CONSTRAINT "lineas_factura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "casos_diferencia" (
    "id" TEXT NOT NULL,
    "verificaciones_id" TEXT NOT NULL,
    "pedido_id" TEXT NOT NULL,
    "producto_id" TEXT NOT NULL,
    "cantidad_pedida" INTEGER,
    "cantidad_entregada" INTEGER,
    "cantidad_facturada" INTEGER,
    "motivo" TEXT NOT NULL,
    "estado" "EstadoCaso" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "casos_diferencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eventos_caso" (
    "id" TEXT NOT NULL,
    "caso_id" TEXT NOT NULL,
    "accion" "AccionCaso" NOT NULL,
    "estado_anterior" "EstadoCaso",
    "estado_nuevo" "EstadoCaso" NOT NULL,
    "explicacion" TEXT,
    "responsable" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eventos_caso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lineas_pedido_verificaciones_id_pedido_id_producto_id_key" ON "lineas_pedido"("verificaciones_id", "pedido_id", "producto_id");

-- CreateIndex
CREATE UNIQUE INDEX "lineas_entrega_verificaciones_id_entrega_id_pedido_id_produ_key" ON "lineas_entrega"("verificaciones_id", "entrega_id", "pedido_id", "producto_id");

-- CreateIndex
CREATE UNIQUE INDEX "lineas_factura_verificaciones_id_factura_id_pedido_id_produ_key" ON "lineas_factura"("verificaciones_id", "factura_id", "pedido_id", "producto_id");

-- CreateIndex
CREATE UNIQUE INDEX "casos_diferencia_verificaciones_id_pedido_id_producto_id_key" ON "casos_diferencia"("verificaciones_id", "pedido_id", "producto_id");

-- AddForeignKey
ALTER TABLE "lineas_pedido" ADD CONSTRAINT "lineas_pedido_verificaciones_id_fkey" FOREIGN KEY ("verificaciones_id") REFERENCES "verificaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineas_entrega" ADD CONSTRAINT "lineas_entrega_verificaciones_id_fkey" FOREIGN KEY ("verificaciones_id") REFERENCES "verificaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineas_factura" ADD CONSTRAINT "lineas_factura_verificaciones_id_fkey" FOREIGN KEY ("verificaciones_id") REFERENCES "verificaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "casos_diferencia" ADD CONSTRAINT "casos_diferencia_verificaciones_id_fkey" FOREIGN KEY ("verificaciones_id") REFERENCES "verificaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos_caso" ADD CONSTRAINT "eventos_caso_caso_id_fkey" FOREIGN KEY ("caso_id") REFERENCES "casos_diferencia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lineas_pedido" ADD CONSTRAINT "lineas_pedido_cantidad_positiva" CHECK (cantidad > 0);
ALTER TABLE "lineas_entrega" ADD CONSTRAINT "lineas_entrega_cantidad_positiva" CHECK (cantidad > 0);
ALTER TABLE "lineas_factura" ADD CONSTRAINT "lineas_factura_cantidad_positiva" CHECK (cantidad > 0);