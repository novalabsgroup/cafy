-- ============================================================================
-- Cafy — admin RPCs
--
-- All functions here are SECURITY INVOKER: they run as the caller, so the RLS
-- policies still apply. The explicit is_admin() check only turns a silent
-- "0 rows changed" into a clear error. Visitors cannot execute them at all.
-- ============================================================================

create or replace function private.assert_admin()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin privileges required' using errcode = '42501';
  end if;
end;
$$;

revoke all on function private.assert_admin() from public, anon;
grant execute on function private.assert_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Reordering. p_ids is the full desired order; positions become 10, 20, 30…
-- ---------------------------------------------------------------------------

create or replace function public.reorder_items(p_table text, p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform private.assert_admin();

  if p_table not in ('categories', 'products', 'gallery_images', 'testimonials', 'page_sections') then
    raise exception 'unsupported table %', p_table using errcode = '22023';
  end if;

  if p_ids is null or cardinality(p_ids) = 0 then
    return;
  end if;

  if cardinality(p_ids) > 500 then
    raise exception 'too many items' using errcode = '22023';
  end if;

  execute format(
    'update public.%I t
        set sort_order = o.pos * 10
       from unnest($1) with ordinality as o(id, pos)
      where t.id = o.id
        and t.sort_order is distinct from o.pos * 10',
    p_table)
  using p_ids;
end;
$$;

revoke all on function public.reorder_items(text, uuid[]) from public, anon;
grant execute on function public.reorder_items(text, uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Deleting a category that still has products requires an explicit choice:
--   'none'   → refuse if the category has products
--   'move'   → move its products to p_target_id first
--   'delete' → delete its products too
-- Returns the image references that were attached to deleted rows so the
-- server can remove files nobody uses any more.
-- ---------------------------------------------------------------------------

create or replace function public.delete_category(
  p_id uuid,
  p_products_action text default 'none',
  p_target_id uuid default null
)
returns text[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
  v_images text[] := '{}';
  v_category_image text;
begin
  perform private.assert_admin();

  select image_path into v_category_image
  from public.categories
  where id = p_id
  for update;

  if not found then
    raise exception 'category not found' using errcode = 'P0002';
  end if;

  select count(*) into v_count from public.products where category_id = p_id;

  if v_count > 0 then
    if p_products_action = 'move' then
      if p_target_id is null or p_target_id = p_id then
        raise exception 'a different target category is required' using errcode = '22023';
      end if;
      if not exists (select 1 from public.categories where id = p_target_id) then
        raise exception 'target category not found' using errcode = 'P0002';
      end if;

      update public.products
         set category_id = p_target_id,
             sort_order = sort_order + coalesce(
               (select max(sort_order) from public.products where category_id = p_target_id), 0)
       where category_id = p_id;

    elsif p_products_action = 'delete' then
      select coalesce(array_agg(image_path) filter (where image_path is not null), '{}')
        into v_images
        from public.products
       where category_id = p_id;

      delete from public.products where category_id = p_id;

    else
      raise exception 'category has % products', v_count using errcode = '23503';
    end if;
  end if;

  delete from public.categories where id = p_id;

  if v_category_image is not null then
    v_images := v_images || v_category_image;
  end if;

  return v_images;
end;
$$;

revoke all on function public.delete_category(uuid, text, uuid) from public, anon;
grant execute on function public.delete_category(uuid, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Is a stored file still referenced anywhere? Checked before deleting a file
-- so replacing one image never breaks another record that shares it.
-- ---------------------------------------------------------------------------

create or replace function public.media_path_in_use(p_path text)
returns boolean
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  perform private.assert_admin();

  return exists (select 1 from public.products       where image_path = p_path)
      or exists (select 1 from public.categories     where image_path = p_path)
      or exists (select 1 from public.gallery_images where image_path = p_path)
      or exists (
           select 1 from public.site_settings
            where p_path in (logo_path, favicon_path, hero_image_path, about_image_path, og_image_path)
         );
end;
$$;

revoke all on function public.media_path_in_use(text) from public, anon;
grant execute on function public.media_path_in_use(text) to authenticated;
