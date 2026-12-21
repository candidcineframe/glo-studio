-- Drive → gallery automatic import (tools/drive_import.py), 21 Dec 2026. Safe to run again.
-- The GitHub job signs in with the Supabase secret key (service_role). Table rights for that
-- role are kept to what the import needs: read jobs/settings, make galleries, add photos, log.
grant select on public.docs to service_role;
grant select, insert, update on public.gallery to service_role;
grant select, insert on public.gallery_item to service_role;
grant insert on public.activity_log to service_role;
