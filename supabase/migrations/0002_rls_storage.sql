-- RLS: herkes okur, yalnızca giriş yapmış kullanıcı yazar.
do $$
declare t text;
begin
  foreach t in array array['site_settings','opening_hours','special_hours','service_groups','services','gallery_images','announcements']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (true)', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (true) with check (true)', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (true)', t || '_delete', t);
  end loop;
end $$;

-- Storage: herkese açık okunan gallery kovası.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;

create policy gallery_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'gallery');
create policy gallery_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery');
create policy gallery_update on storage.objects for update to authenticated
  using (bucket_id = 'gallery') with check (bucket_id = 'gallery');
create policy gallery_delete on storage.objects for delete to authenticated
  using (bucket_id = 'gallery');
