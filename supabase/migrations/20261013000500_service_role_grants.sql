-- ============================================================================
-- Cafy — let the service role (secret key, used only by local scripts) write
-- rows whose CHECK constraints call private helpers. Without these grants a
-- service-role insert fails with "permission denied for function is_image_ref".
-- ============================================================================

grant usage on schema private to service_role;
grant execute on function private.is_safe_url(text) to service_role;
grant execute on function private.is_image_ref(text) to service_role;
