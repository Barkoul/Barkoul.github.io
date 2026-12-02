-- A cancelled trip is historical, not a permanent lock on its cargo.
-- Keep at most one non-cancelled trip per cargo while allowing a replacement trip
-- after the owner/driver cancels an agreed or loading trip.

ALTER TABLE public.trips
  DROP CONSTRAINT IF EXISTS trips_cargo_id_key;

-- Some installations may have the legacy uniqueness as a standalone index.
-- The constraint drop above removes its backing index when it is constraint-owned.
DROP INDEX IF EXISTS public.trips_cargo_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS trips_one_active_per_cargo_idx
  ON public.trips(cargo_id)
  WHERE status <> 'cancelled';
