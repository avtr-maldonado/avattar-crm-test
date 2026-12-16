-- §88 · El folio de la oportunidad deja de ser OPP-AAAA-NNNNN y pasa a ser un número consecutivo global
-- que empieza en 4000: compatible con el ID del CRM anterior (llegó a ~3600) y distinguible de él.
--
-- 1. Contador nuevo de una sola fila (esquema de prisma migrate diff) con RLS deny-all, como todas.
-- 2. Renumera las existentes en el orden de su folio anterior (año, consecutivo): OPP-2026-00001 → 4000,
--    la siguiente → 4001… Incluye las borradas lógicamente: su folio también es único y no se reutiliza.
-- 3. Cada cambio deja CAMBIAR_FOLIO en audit_logs con el folio anterior y el nuevo, sin usuario: la
--    bitácora lo muestra y es el mapa para buscar por la referencia vieja o para revertir.
-- 4. El contador queda en el folio más alto; la siguiente alta toma el que sigue.
-- 5. Se borra folio_counters (el contador por año).
--
-- Todo en una transacción (deploy.sh la aplica con --single-transaction, después de respaldar la base).
-- Si queda algún folio que no sea numérico, la migración falla y no cambia nada.

-- CreateTable
CREATE TABLE "opportunity_folio_counter" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "last_number" INTEGER NOT NULL,

    CONSTRAINT "opportunity_folio_counter_pkey" PRIMARY KEY ("id")
);

ALTER TABLE public.opportunity_folio_counter ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_folio_counter FORCE ROW LEVEL SECURITY;

-- Renumeración, con su rastro en la bitácora.
CREATE TEMP TABLE folio_88 ON COMMIT DROP AS
SELECT
  id,
  folio AS anterior,
  (3999 + row_number() OVER (
    ORDER BY substring(folio FROM 5 FOR 4)::int, substring(folio FROM 10)::int
  ))::text AS nuevo
FROM opportunities
WHERE folio ~ '^OPP-[0-9]{4}-[0-9]{5}$';

INSERT INTO audit_logs (id, entity, entity_id, action, by_user_id, at, before, after)
SELECT 'folio88_' || id, 'Opportunity', id, 'CAMBIAR_FOLIO', NULL, now(),
       jsonb_build_object('folio', anterior), jsonb_build_object('folio', nuevo)
FROM folio_88;

UPDATE opportunities o
   SET folio = f.nuevo
  FROM folio_88 f
 WHERE o.id = f.id;

DO $$
DECLARE raros int;
BEGIN
  SELECT count(*) INTO raros FROM opportunities WHERE folio !~ '^[1-9][0-9]*$';
  IF raros > 0 THEN
    RAISE EXCEPTION 'folio_numerico: % oportunidades con un folio que no es OPP-AAAA-NNNNN ni numérico', raros;
  END IF;
END $$;

-- 3999 sin oportunidades: el primer folio es 4000.
INSERT INTO "opportunity_folio_counter" ("id", "last_number")
SELECT 1, GREATEST(3999, COALESCE(max(folio::int), 0)) FROM opportunities;

-- DropTable
DROP TABLE "folio_counters";
