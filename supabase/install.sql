-- ============================================================================
-- Globe Chat — schéma complet, idempotent (rejouable sans perdre les données)
-- Source unique : installé par l'OAuth du chef (Function Cloudflare) ET par la
-- connexion manuelle. "Globe Chat, un projet d'ASSVA Code."
--
-- MODÈLE : le lien EST la clé du groupe. Le client envoie deux en-têtes :
--   x-group-slug : le slug secret contenu dans le lien d'invitation
--   x-member-id  : l'identifiant local du membre, généré sur son appareil
-- RLS honnête : lecture et écriture limitées au groupe du lien, impossible de
-- lister d'autres groupes, impossible de modifier le message d'un autre,
-- impossible de modifier une traduction en cache (insertion seule).
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  display_name text,
  language_label text not null,
  language_key text not null,
  settings jsonb not null default '{}'::jsonb,
  is_owner boolean not null default false,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  original_text text not null,
  detected_language text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.translations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  target_language_key text not null,
  target_language_label text not null,
  translated_text text not null,
  created_by_member_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (message_id, target_language_key)
);

-- ---------------------------------------------------------------------------
-- Index
-- ---------------------------------------------------------------------------
create index if not exists messages_group_created_idx on public.messages (group_id, created_at);
create index if not exists translations_message_lang_idx on public.translations (message_id, target_language_key);
create index if not exists translations_message_idx on public.translations (message_id);
create index if not exists members_group_idx on public.members (group_id);

-- ---------------------------------------------------------------------------
-- Privilèges (la clé anon du chef est publique par design, la RLS fait le tri)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.groups, public.members, public.messages, public.translations to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helpers : contexte de requête (en-têtes), jamais de données sensibles
-- ---------------------------------------------------------------------------
create or replace function public.gc_headers() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb
$$;

create or replace function public.gc_request_slug() returns text
language sql stable as $$
  select coalesce(public.gc_headers() ->> 'x-group-slug', '')
$$;

create or replace function public.gc_group_id() returns uuid
language sql stable security definer set search_path = public as $$
  select g.id from public.groups g where g.slug = public.gc_request_slug() limit 1
$$;

create or replace function public.gc_member_id() returns uuid
language sql stable as $$
  select case
    when coalesce(public.gc_headers() ->> 'x-member-id', '')
      ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then (public.gc_headers() ->> 'x-member-id')::uuid
    else null
  end
$$;

create or replace function public.gc_is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where m.id = public.gc_member_id()
      and m.group_id = public.gc_group_id()
      and m.is_owner
  )
$$;

-- Groupe dont je suis le chef (résolu par member_id, pour survivre au changement de slug).
create or replace function public.gc_owner_group_id() returns uuid
language sql stable security definer set search_path = public as $$
  select m.group_id from public.members m
  where m.id = public.gc_member_id() and m.is_owner
  limit 1
$$;

create or replace function public.gc_group_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(g.settings, '{}'::jsonb) from public.groups g where g.id = public.gc_group_id()
$$;

create or replace function public.gc_member_is_owner(p_member uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members m where m.id = p_member and m.is_owner)
$$;

create or replace function public.gc_group_has_owner(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members m where m.group_id = p_group and m.is_owner)
$$;

create or replace function public.gc_member_joined_at() returns timestamptz
language sql stable security definer set search_path = public as $$
  select m.joined_at from public.members m where m.id = public.gc_member_id()
$$;

create or replace function public.gc_message_in_group(p_message uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.messages m where m.id = p_message and m.group_id = public.gc_group_id())
$$;

create or replace function public.gc_message_in_owner_group(p_message uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.messages m where m.id = p_message and m.group_id = public.gc_owner_group_id())
$$;

create or replace function public.gc_jsonb_int(p jsonb, k text, d int) returns int
language sql immutable as $$
  select case when coalesce(p ->> k, '') ~ '^[0-9]{1,6}$' then (p ->> k)::int else d end
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.messages enable row level security;
alter table public.translations enable row level security;

-- groups ---------------------------------------------------------------------
drop policy if exists gc_groups_select on public.groups;
create policy gc_groups_select on public.groups for select
  using (slug = public.gc_request_slug());

drop policy if exists gc_groups_insert on public.groups;
create policy gc_groups_insert on public.groups for insert
  with check (slug = public.gc_request_slug() and char_length(slug) between 16 and 96);

drop policy if exists gc_groups_update on public.groups;
create policy gc_groups_update on public.groups for update
  using (id = public.gc_owner_group_id())
  with check (id = public.gc_owner_group_id());

drop policy if exists gc_groups_delete on public.groups;
create policy gc_groups_delete on public.groups for delete
  using (id = public.gc_owner_group_id());

-- members --------------------------------------------------------------------
drop policy if exists gc_members_select on public.members;
create policy gc_members_select on public.members for select
  using (group_id = public.gc_group_id());

-- Un seul chef par groupe : le premier membre "is_owner" gagne, les suivants sont refusés.
drop policy if exists gc_members_insert on public.members;
create policy gc_members_insert on public.members for insert
  with check (
    group_id = public.gc_group_id()
    and char_length(language_key) between 1 and 60
    and char_length(language_label) between 1 and 60
    and (
      is_owner = false
      or not public.gc_group_has_owner(public.gc_group_id())
    )
  );

-- Chacun met à jour sa propre fiche (pseudo, langue, dernière présence), sans devenir chef.
drop policy if exists gc_members_update_self on public.members;
create policy gc_members_update_self on public.members for update
  using (id = public.gc_member_id() and group_id = public.gc_group_id())
  with check (
    id = public.gc_member_id()
    and group_id = public.gc_group_id()
    and is_owner = public.gc_member_is_owner(public.gc_member_id())
  );

-- Le chef retire un membre (jamais lui-même). Ses messages restent (member_id → null).
drop policy if exists gc_members_delete_owner on public.members;
create policy gc_members_delete_owner on public.members for delete
  using (group_id = public.gc_owner_group_id() and id <> public.gc_member_id());

-- messages -------------------------------------------------------------------
drop policy if exists gc_messages_select on public.messages;
create policy gc_messages_select on public.messages for select
  using (
    group_id = public.gc_group_id()
    and deleted_at is null
    and (
      coalesce((public.gc_group_settings() ->> 'historyVisible')::boolean, true)
      or created_at >= coalesce(public.gc_member_joined_at(), '-infinity'::timestamptz)
    )
  );

drop policy if exists gc_messages_insert on public.messages;
create policy gc_messages_insert on public.messages for insert
  with check (
    group_id = public.gc_group_id()
    and member_id = public.gc_member_id()
    and char_length(original_text) between 1 and 4000
    and (
      coalesce(public.gc_group_settings() ->> 'writeMode', 'everyone') <> 'owner'
      or public.gc_is_owner()
    )
  );

-- Mise à jour : soft delete de ses propres messages, n'importe lequel pour le chef,
-- et remplissage unique de detected_language par un lecteur (garde-fou par trigger).
drop policy if exists gc_messages_update on public.messages;
create policy gc_messages_update on public.messages for update
  using (group_id = public.gc_group_id())
  with check (group_id = public.gc_group_id());

drop policy if exists gc_messages_delete on public.messages;
create policy gc_messages_delete on public.messages for delete
  using (group_id = public.gc_owner_group_id());

-- translations ---------------------------------------------------------------
drop policy if exists gc_translations_select on public.translations;
create policy gc_translations_select on public.translations for select
  using (public.gc_message_in_group(message_id));

-- Insertion seule : première traduction gagne (unique message + langue).
drop policy if exists gc_translations_insert on public.translations;
create policy gc_translations_insert on public.translations for insert
  with check (
    public.gc_message_in_group(message_id)
    and created_by_member_id = public.gc_member_id()
    and char_length(target_language_key) between 1 and 60
    and char_length(target_language_label) between 1 and 60
  );

-- Aucune policy UPDATE : une traduction en cache est immuable pour les membres.
-- Le chef peut vider le cache d'un message (DELETE), puis chacun retraduit.
drop policy if exists gc_translations_delete_owner on public.translations;
create policy gc_translations_delete_owner on public.translations for delete
  using (public.gc_message_in_owner_group(message_id));

-- ---------------------------------------------------------------------------
-- Trigger anti-spam + garde-fou des messages
-- ---------------------------------------------------------------------------
create or replace function public.gc_enforce_message_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb := public.gc_group_settings();
  v_max_len int := least(greatest(public.gc_jsonb_int(cfg, 'maxMessageLength', 2000), 100), 4000);
  v_per_min int := least(greatest(public.gc_jsonb_int(cfg, 'maxMessagesPerMinute', 12), 1), 60);
  v_recent int;
begin
  if char_length(btrim(coalesce(new.original_text, ''))) = 0 then
    raise exception 'globe_chat:empty';
  end if;
  if char_length(new.original_text) > v_max_len then
    raise exception 'globe_chat:too_long';
  end if;
  select count(*) into v_recent
    from public.messages m
   where m.member_id = new.member_id
     and m.created_at > now() - interval '1 minute';
  if v_recent >= v_per_min then
    raise exception 'globe_chat:rate_limited';
  end if;
  return new;
end $$;

drop trigger if exists gc_messages_limits on public.messages;
create trigger gc_messages_limits
  before insert on public.messages
  for each row execute function public.gc_enforce_message_limits();

create or replace function public.gc_guard_message_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_mine boolean := (old.member_id is not null and old.member_id = public.gc_member_id());
  am_owner boolean := (public.gc_owner_group_id() is not null and public.gc_owner_group_id() = old.group_id);
begin
  -- Opérations système (SQL editor, service) : aucun en-tête → la RLS ne s'applique pas.
  if public.gc_group_id() is null and public.gc_member_id() is null then
    return new;
  end if;

  if is_mine or am_owner then
    if new.id <> old.id
       or new.group_id <> old.group_id
       or new.created_at <> old.created_at
       or new.original_text <> old.original_text then
      raise exception 'globe_chat:forbidden';
    end if;
    -- member_id ne peut que devenir null (suppression d'un membre par le chef).
    if new.member_id is distinct from old.member_id and new.member_id is not null then
      raise exception 'globe_chat:forbidden';
    end if;
    return new;
  end if;

  -- Un simple lecteur peut seulement renseigner detected_language, une seule fois.
  if old.detected_language is null
     and new.detected_language is not null
     and new.id = old.id
     and new.group_id = old.group_id
     and new.created_at = old.created_at
     and new.original_text = old.original_text
     and new.member_id is not distinct from old.member_id
     and new.deleted_at is not distinct from old.deleted_at then
    return new;
  end if;

  raise exception 'globe_chat:forbidden';
end $$;

drop trigger if exists gc_messages_guard on public.messages;
create trigger gc_messages_guard
  before update on public.messages
  for each row execute function public.gc_guard_message_update();

-- ---------------------------------------------------------------------------
-- Trigger de contrôle des traductions (anti-empoisonnement du cache)
-- ---------------------------------------------------------------------------
create or replace function public.gc_enforce_translation_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_original text;
  v_max int;
begin
  select m.original_text into v_original from public.messages m where m.id = new.message_id;
  if v_original is null then
    raise exception 'globe_chat:unknown_message';
  end if;
  v_max := greatest(400, char_length(v_original) * 3 + 100);
  if char_length(btrim(coalesce(new.translated_text, ''))) = 0
     or char_length(new.translated_text) > v_max then
    raise exception 'globe_chat:translation_size';
  end if;
  return new;
end $$;

drop trigger if exists gc_translations_limits on public.translations;
create trigger gc_translations_limits
  before insert on public.translations
  for each row execute function public.gc_enforce_translation_limits();

-- ---------------------------------------------------------------------------
-- Temps réel : diffusion des changements sur le canal "group:<uuid>"
-- (fonctionne sans dépendre des policies, qui lisent les en-têtes HTTP)
-- ---------------------------------------------------------------------------
create or replace function public.gc_broadcast() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_group uuid;
  v_record jsonb;
  v_row jsonb;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;

  if tg_table_name = 'translations' then
    select m.group_id into v_group
      from public.messages m
     where m.id = (case when tg_op = 'DELETE' then old.message_id else new.message_id end);
    v_record := v_row || jsonb_build_object('group_id', v_group);
  elsif tg_table_name = 'groups' then
    v_group := case when tg_op = 'DELETE' then old.id else new.id end;
    v_record := v_row;
  else
    v_group := case when tg_op = 'DELETE' then old.group_id else new.group_id end;
    v_record := v_row;
  end if;

  if v_group is not null then
    perform realtime.send(
      jsonb_build_object('table', tg_table_name, 'op', tg_op, 'record', v_record),
      'change',
      'group:' || v_group::text,
      false
    );
  end if;
  return null;
exception when others then
  -- La diffusion ne doit jamais bloquer une écriture : le filet de sécurité
  -- côté client recharge les derniers messages après 30 secondes de silence.
  return null;
end $$;

drop trigger if exists gc_groups_broadcast on public.groups;
create trigger gc_groups_broadcast
  after insert or update or delete on public.groups
  for each row execute function public.gc_broadcast();

drop trigger if exists gc_members_broadcast on public.members;
create trigger gc_members_broadcast
  after insert or update or delete on public.members
  for each row execute function public.gc_broadcast();

drop trigger if exists gc_messages_broadcast on public.messages;
create trigger gc_messages_broadcast
  after insert or update or delete on public.messages
  for each row execute function public.gc_broadcast();

drop trigger if exists gc_translations_broadcast on public.translations;
create trigger gc_translations_broadcast
  after insert or update or delete on public.translations
  for each row execute function public.gc_broadcast();

-- ---------------------------------------------------------------------------
-- Publication Realtime : messages, members, translations (ajout explicite, idempotent)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.members;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.translations;
    exception when duplicate_object then null;
    end;
  else
    begin
      create publication supabase_realtime for table public.messages, public.members, public.translations;
    exception when others then null;
    end;
  end if;
exception when others then null;
end $$;

-- Recharge le cache de schéma PostgREST pour que l'API voie immédiatement les tables.
do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception when others then null;
end $$;
