-- AlterTable
ALTER TABLE "detalle_pedidos" ADD COLUMN "opciones_texto" TEXT;

-- CreateTable
CREATE TABLE "grupos_opciones" (
    "id" TEXT NOT NULL,
    "producto_id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "obligatorio" BOOLEAN NOT NULL DEFAULT false,
    "seleccion_multiple" BOOLEAN NOT NULL DEFAULT false,
    "max_selecciones" INTEGER,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "grupos_opciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opciones_producto" (
    "id" TEXT NOT NULL,
    "grupo_id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "precio_extra" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "opciones_producto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "grupos_opciones_producto_id_orden_idx" ON "grupos_opciones"("producto_id", "orden");

-- CreateIndex
CREATE INDEX "opciones_producto_grupo_id_orden_idx" ON "opciones_producto"("grupo_id", "orden");

-- AddForeignKey
ALTER TABLE "grupos_opciones" ADD CONSTRAINT "grupos_opciones_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opciones_producto" ADD CONSTRAINT "opciones_producto_grupo_id_fkey" FOREIGN KEY ("grupo_id") REFERENCES "grupos_opciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
