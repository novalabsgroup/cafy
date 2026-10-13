-- ============================================================================
-- Cafy — access control
--
-- Model:
--   * anon + authenticated  → read published/visible public content only.
--   * admins                → full read/write, decided by public.admin_members.
--   * nobody via the API    → writes to admin_members.
--
-- Being signed in grants nothing by itself. Admin status is never read from
-- user_metadata (which users can edit themselves).
-- ============================================================================

-- SECURITY DEFINER so the check can read admin_members regardless of the
-- caller's own policies — this is what keeps the policies below from becoming
-- recursive. search_path is pinned and execution is limited to signed-in users.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_members m
    where m.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

revoke all on function private.is_safe_url(text) from public;
revoke all on function private.is_image_ref(text) from public;
revoke all on function private.set_updated_at() from public;
-- Check constraints run as the writing role, and only admins write.
grant execute on function private.is_safe_url(text) to authenticated;
grant execute on function private.is_image_ref(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere and take write privileges away from visitors.
-- ---------------------------------------------------------------------------

alter table public.admin_members  enable row level security;
alter table public.site_settings  enable row level security;
alter table public.page_sections  enable row level security;
alter table public.business_hours enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.gallery_images enable row level security;
alter table public.testimonials   enable row level security;

revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon;
revoke truncate, references, trigger
  on all tables in schema public from authenticated;

-- Membership rows can only be written with the service role / SQL editor.
revoke insert, update, delete on public.admin_members from authenticated;
-- Singleton and day rows are seeded once; the dashboard only updates them.
revoke insert, delete on public.site_settings, public.business_hours, public.page_sections
  from authenticated;

-- ---------------------------------------------------------------------------
-- admin_members: a user may see their own row (used to show admin UI).
-- Nothing else, and no write policies at all.
-- ---------------------------------------------------------------------------

create policy "members can read own membership"
  on public.admin_members for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Public, always-readable configuration
-- ---------------------------------------------------------------------------

create policy "public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "admins can update site settings"
  on public.site_settings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "public can read business hours"
  on public.business_hours for select
  to anon, authenticated
  using (true);

create policy "admins can update business hours"
  on public.business_hours for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "public can read visible sections"
  on public.page_sections for select
  to anon, authenticated
  using (is_visible);

create policy "admins can read all sections"
  on public.page_sections for select
  to authenticated
  using ((select private.is_admin()));

create policy "admins can update sections"
  on public.page_sections for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Content tables: public sees visible/published rows, admins see and edit all.
-- ---------------------------------------------------------------------------

create policy "public can read visible categories"
  on public.categories for select
  to anon, authenticated
  using (is_visible);

create policy "public can read published products"
  on public.products for select
  to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.categories c
      where c.id = products.category_id and c.is_visible
    )
  );

create policy "public can read visible gallery images"
  on public.gallery_images for select
  to anon, authenticated
  using (is_visible);

create policy "public can read visible testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (is_visible);

do $$
declare
  t text;
begin
  foreach t in array array['categories','products','gallery_images','testimonials']
  loop
    execute format(
      'create policy "admins can read all %1$s" on public.%1$I for select
         to authenticated using ((select private.is_admin()))', t);
    execute format(
      'create policy "admins can insert %1$s" on public.%1$I for insert
         to authenticated with check ((select private.is_admin()))', t);
    execute format(
      'create policy "admins can update %1$s" on public.%1$I for update
         to authenticated using ((select private.is_admin()))
         with check ((select private.is_admin()))', t);
    execute format(
      'create policy "admins can delete %1$s" on public.%1$I for delete
         to authenticated using ((select private.is_admin()))', t);
  end loop;
end;
$$;
