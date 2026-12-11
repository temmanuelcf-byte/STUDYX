begin;
-- À exécuter une fois dans le SQL Editor du projet Supabase.
-- Les comptes et mots de passe sont gérés par Supabase Auth.
create table if not exists public.studyx_backups (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null default 1 check (revision > 0),
 payload jsonb not null,
 updated_at timestamptz not null default now(),
 constraint valid_studyx_payload check (coalesce((
  payload->>'app' = 'STUDYX' and payload->>'schema' = '4'
  and jsonb_typeof(payload->'state') = 'object'
  and jsonb_typeof(payload->'state'->'events') = 'array'
  and jsonb_typeof(payload->'state'->'notes') = 'array'
  and octet_length(payload::text) <= 20971520
 ), false))
);
alter table public.studyx_backups enable row level security;
revoke all on public.studyx_backups from anon, authenticated;
grant select on public.studyx_backups to authenticated;
drop policy if exists "Lire sa sauvegarde" on public.studyx_backups;
create policy "Lire sa sauvegarde" on public.studyx_backups for select to authenticated
 using ((select auth.uid()) = user_id);

-- Écriture atomique et contrôle de révision pour ne pas écraser un autre appareil.
create or replace function public.save_studyx_backup(document jsonb, expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare identity uuid := auth.uid(); next_revision bigint;
begin
 if identity is null then raise exception 'Authentification requise' using errcode = '42501'; end if;
 if expected_revision is null or expected_revision < 0 then raise exception 'Révision invalide'; end if;
 insert into public.studyx_backups(user_id, payload, revision) select identity, document, 1 where expected_revision=0
 on conflict(user_id) do nothing returning revision into next_revision;
 if next_revision is null then
  update public.studyx_backups set payload=document, revision=revision+1, updated_at=now()
   where user_id=identity and revision=expected_revision returning revision into next_revision;
 end if;
 if next_revision is null then raise exception 'Conflit de sauvegarde' using errcode='40001'; end if;
 return next_revision;
end $$;
revoke all on function public.save_studyx_backup(jsonb,bigint) from public, anon;
grant execute on function public.save_studyx_backup(jsonb,bigint) to authenticated;

create or replace function public.delete_studyx_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Authentification requise' using errcode='42501'; end if;
 delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.delete_studyx_account() from public, anon;
grant execute on function public.delete_studyx_account() to authenticated;

commit;
