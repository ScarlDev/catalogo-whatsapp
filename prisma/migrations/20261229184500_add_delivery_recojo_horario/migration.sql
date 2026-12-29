-- AlterTable
ALTER TABLE "negocios"
ADD COLUMN     "acepta_delivery" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "acepta_recojo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "costo_delivery" DECIMAL(10,2),
ADD COLUMN     "direccion_local" TEXT,
ADD COLUMN     "abierto_ahora" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "horario_texto" TEXT;

-- AlterTable
ALTER TABLE "pedidos"
ADD COLUMN     "tipo_entrega" TEXT NOT NULL DEFAULT 'delivery',
ADD COLUMN     "costo_delivery" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "direccion_entrega" TEXT;
