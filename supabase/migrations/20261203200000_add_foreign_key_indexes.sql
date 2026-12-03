-- Add covering indexes for foreign keys reported by the Supabase database linter.
-- These are additive and safe to apply to the isolated test database.
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin_id ON public.admin_audit_log (admin_id);
CREATE INDEX IF NOT EXISTS idx_cargos_owner_id ON public.cargos (owner_id);
CREATE INDEX IF NOT EXISTS idx_commission_charges_payer_id ON public.commission_charges (payer_id);
CREATE INDEX IF NOT EXISTS idx_commission_charges_trip_id ON public.commission_charges (trip_id);
CREATE INDEX IF NOT EXISTS idx_driver_documents_driver_id ON public.driver_documents (driver_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_cargo_id ON public.negotiations (cargo_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_proposer_id ON public.negotiations (proposer_id);
CREATE INDEX IF NOT EXISTS idx_profile_role_requests_reviewed_by ON public.profile_role_requests (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_trips_cargo_id ON public.trips (cargo_id);
CREATE INDEX IF NOT EXISTS idx_trips_driver_id ON public.trips (driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_owner_id ON public.trips (owner_id);
