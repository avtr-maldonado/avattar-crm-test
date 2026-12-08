-- §85 · La bandera «sin actividad» se enciende solo si la oportunidad está abandonada: nada agendado a
-- futuro, ningún contacto hecho en los últimos N días y más de N días de creada. N vive en la política
-- comercial de cada país (INV-05); 14 para los tres países existentes. Compatible con la versión anterior
-- de la app: una columna con valor por omisión que el código viejo no lee.

-- AlterTable
ALTER TABLE "commercial_policies" ADD COLUMN     "no_activity_after_days" INTEGER NOT NULL DEFAULT 14;
