-- Restore the admin actions required by the isolated Barkoul test dashboard.
-- Keep privileged implementation functions in the private schema and expose only
-- SECURITY INVOKER wrappers through the public API. Every implementation checks
-- private.is_admin() before making a change.

CREATE OR REPLACE FUNCTION private.admin_record_commission_payment_impl(
  p_charge_id bigint,
  p_method text,
  p_reference text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_charge public.commission_charges%ROWTYPE;
BEGIN
  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF p_method NOT IN ('cash', 'electronic') THEN
    RAISE EXCEPTION 'Unsupported payment method';
  END IF;
  IF p_method = 'electronic' AND NULLIF(btrim(p_reference), '') IS NULL THEN
    RAISE EXCEPTION 'Electronic payment requires a verified reference';
  END IF;

  SELECT * INTO v_charge
  FROM public.commission_charges
  WHERE id = p_charge_id
  FOR UPDATE;

  IF NOT FOUND OR v_charge.status <> 'due' THEN
    RAISE EXCEPTION 'Charge unavailable';
  END IF;

  UPDATE public.commission_charges
  SET status = 'paid',
      payment_method = p_method,
      payment_reference = NULLIF(btrim(p_reference), ''),
      paid_at = now()
  WHERE id = p_charge_id;

  INSERT INTO public.admin_audit_log(admin_id, action, target_table, target_id)
  VALUES ((SELECT auth.uid()), 'commission_payment_recorded', 'commission_charges', p_charge_id::text);
END;
$function$;

CREATE OR REPLACE FUNCTION private.admin_review_driver_document_impl(
  p_document_id bigint,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF p_status NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'Unsupported document review status';
  END IF;

  PERFORM 1 FROM public.driver_documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Document not found';
  END IF;

  UPDATE public.driver_documents
  SET review_status = p_status
  WHERE id = p_document_id;

  INSERT INTO public.admin_audit_log(admin_id, action, target_table, target_id)
  VALUES (
    (SELECT auth.uid()),
    CASE WHEN p_status = 'verified' THEN 'driver_document_verified' ELSE 'driver_document_rejected' END,
    'driver_documents',
    p_document_id::text
  );
END;
$function$;

CREATE OR REPLACE FUNCTION private.admin_review_role_request_impl(
  p_request_id bigint,
  p_approve boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_req public.profile_role_requests%ROWTYPE;
BEGIN
  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT * INTO v_req
  FROM public.profile_role_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;
  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Request already reviewed';
  END IF;

  IF p_approve THEN
    UPDATE public.profiles SET role = v_req.requested_role WHERE id = v_req.user_id;
    UPDATE public.profile_role_requests
    SET status = 'approved', reviewed_at = now(), reviewed_by = (SELECT auth.uid())
    WHERE id = p_request_id;
  ELSE
    UPDATE public.profile_role_requests
    SET status = 'rejected', reviewed_at = now(), reviewed_by = (SELECT auth.uid())
    WHERE id = p_request_id;
  END IF;

  INSERT INTO public.admin_audit_log(admin_id, action, target_table, target_id)
  VALUES (
    (SELECT auth.uid()),
    CASE WHEN p_approve THEN 'role_request_approved' ELSE 'role_request_rejected' END,
    'profile_role_requests',
    p_request_id::text
  );
END;
$function$;

REVOKE ALL ON FUNCTION private.admin_record_commission_payment_impl(bigint, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.admin_review_driver_document_impl(bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.admin_review_role_request_impl(bigint, boolean) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION private.admin_record_commission_payment_impl(bigint, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.admin_review_driver_document_impl(bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.admin_review_role_request_impl(bigint, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_record_commission_payment(
  p_charge_id bigint,
  p_method text,
  p_reference text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
BEGIN
  PERFORM private.admin_record_commission_payment_impl(p_charge_id, p_method, p_reference);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_review_driver_document(p_document_id bigint, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
BEGIN
  PERFORM private.admin_review_driver_document_impl(p_document_id, p_status);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_review_role_request(p_request_id bigint, p_approve boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
BEGIN
  PERFORM private.admin_review_role_request_impl(p_request_id, p_approve);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_record_commission_payment(bigint, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_driver_document(bigint, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_role_request(bigint, boolean) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_record_commission_payment(bigint, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_driver_document(bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_role_request(bigint, boolean) TO authenticated;
