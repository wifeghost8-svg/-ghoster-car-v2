-- ============================================================================
-- GHOSTER CAR — schéma Supabase complet (profils, annonces, favoris, photos)
-- À coller dans Supabase > SQL Editor > New query > Run.
-- À exécuter sur un projet Supabase NEUF (ou vide). Le script peut être relancé
-- sans casser les données (CREATE ... IF NOT EXISTS / DROP POLICY IF EXISTS).
--
-- Si ce projet contient encore les anciennes tables Lovable (vehicles avec une
-- colonne "data" jsonb), décommentez les 3 lignes DROP ci-dessous AVANT de lancer.
-- ATTENTION : cela supprime les anciennes annonces et favoris.
-- ============================================================================
-- drop table if exists public.favorites cascade;
-- drop table if exists public.vehicles cascade;
-- drop policy if exists "Read catalog photos" on storage.objects;
-- drop policy if exists "Upload own photos" on storage.objects;

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROFILS (1 ligne par compte, créée automatiquement à l'inscription)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  city        text check (city is null or city in ('Lubumbashi','Beni','Goma','Bukavu','Butembo','Kinshasa')),
  is_verified boolean not null default false
);

alter table public.profiles enable row level security;

-- Lecture publique, mais SANS le téléphone du profil (colonnes explicites).
revoke all on public.profiles from anon, authenticated;
grant select (id, full_name, city, is_verified) on public.profiles to anon, authenticated;
-- Un utilisateur ne peut modifier que ces 3 colonnes (jamais is_verified).
grant update (full_name, phone, city) on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists "Profils visibles par tous" on public.profiles;
create policy "Profils visibles par tous" on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists "Modifier son propre profil" on public.profiles;
create policy "Modifier son propre profil" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profils pour les comptes déjà existants
insert into public.profiles (id, full_name)
select id, split_part(email, '@', 1) from auth.users
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. ANNONCES
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  title           text not null,
  brand           text not null,
  model           text not null,
  year            integer not null check (year between 1950 and 2027),
  price_usd       numeric(12,2) not null check (price_usd > 0),
  mileage         integer not null default 0 check (mileage >= 0),
  transmission    text not null check (transmission in ('Automatique','Manuelle')),
  fuel_type       text not null check (fuel_type in ('Essence','Diesel','Hybride','Électrique')),
  condition       text not null check (condition in ('Occasion d’Europe','Occasion de Dubaï','Déjà utilisé en RDC','Neuf')),
  customs_status  text not null check (customs_status in ('Dédouané / Plaque RDC','En transit / Douane à payer')),
  city            text not null check (city in ('Lubumbashi','Beni','Goma','Bukavu','Butembo','Kinshasa')),
  phone_whatsapp  text not null check (phone_whatsapp ~ '^\+243[0-9]{9}$'),
  images_urls     text[] not null check (cardinality(images_urls) between 1 and 8),
  is_vip          boolean not null default false,
  status          text not null default 'active' check (status in ('active','pending','sold')),
  -- Colonnes en plus de votre liste, utilisées par les formulaires et fiches du site :
  category        text not null default '4x4 / SUV',
  engine          text not null default '',
  color           text not null default '',
  seller_name     text not null default '',
  neighborhood    text
);

create index if not exists vehicles_city_idx    on public.vehicles (city);
create index if not exists vehicles_status_idx  on public.vehicles (status, created_at desc);
create index if not exists vehicles_user_idx    on public.vehicles (user_id);

alter table public.vehicles enable row level security;

grant select on public.vehicles to anon;
grant select, insert, update, delete on public.vehicles to authenticated;
grant all on public.vehicles to service_role;

drop policy if exists "Annonces actives visibles par tous" on public.vehicles;
create policy "Annonces actives visibles par tous" on public.vehicles
  for select to anon, authenticated
  using (status = 'active' or auth.uid() = user_id);

drop policy if exists "Publier sa propre annonce" on public.vehicles;
create policy "Publier sa propre annonce" on public.vehicles
  for insert to authenticated
  with check (auth.uid() = user_id and is_vip = false and status = 'active');

drop policy if exists "Modifier sa propre annonce" on public.vehicles;
create policy "Modifier sa propre annonce" on public.vehicles
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Supprimer sa propre annonce" on public.vehicles;
create policy "Supprimer sa propre annonce" on public.vehicles
  for delete to authenticated using (auth.uid() = user_id);

-- Un vendeur ne peut jamais s'attribuer le badge VIP ni changer de propriétaire.
-- (Vous, depuis le tableau de bord Supabase / SQL Editor, pouvez toujours le faire.)
create or replace function public.protect_vehicle_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.is_vip  := old.is_vip;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_vehicle_fields on public.vehicles;
create trigger protect_vehicle_fields
  before update on public.vehicles
  for each row execute function public.protect_vehicle_fields();

-- ----------------------------------------------------------------------------
-- 3. FAVORIS
-- ----------------------------------------------------------------------------
create table if not exists public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  primary key (user_id, vehicle_id)
);

alter table public.favorites enable row level security;
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;

drop policy if exists "Lire ses favoris" on public.favorites;
create policy "Lire ses favoris" on public.favorites
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Ajouter un favori" on public.favorites;
create policy "Ajouter un favori" on public.favorites
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Retirer un favori" on public.favorites;
create policy "Retirer un favori" on public.favorites
  for delete to authenticated using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. STOCKAGE DES PHOTOS : bucket PUBLIC "vehicle-images"
--    Limite 1 Mo par fichier côté serveur (le site compresse déjà à 250 Ko max)
--    et seulement WebP / JPEG.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-images', 'vehicle-images', true, 1048576, array['image/webp','image/jpeg'])
on conflict (id) do update
  set public = true,
      file_size_limit = 1048576,
      allowed_mime_types = array['image/webp','image/jpeg'];

-- Lecture : tout le monde
drop policy if exists "Photos visibles par tous" on storage.objects;
create policy "Photos visibles par tous" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'vehicle-images');

-- Envoi : uniquement dans son propre dossier  <user_id>/fichier.webp
drop policy if exists "Envoyer ses photos" on storage.objects;
create policy "Envoyer ses photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'vehicle-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Suppression : uniquement ses propres fichiers
drop policy if exists "Supprimer ses photos" on storage.objects;
create policy "Supprimer ses photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'vehicle-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------------
-- 5. (Optionnel) Après vos premiers tests, pour badger un vendeur ou une annonce :
--   update public.profiles set is_verified = true where id = '<uuid du compte>';
--   update public.vehicles set is_vip = true where id = '<uuid de l’annonce>';
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 6. CORRECTIFS SÉCURITÉ / PERFORMANCE (déjà appliqués sur le projet)
-- ----------------------------------------------------------------------------
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop policy if exists "Modifier son propre profil" on public.profiles;
create policy "Modifier son propre profil" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Annonces actives visibles par tous" on public.vehicles;
create policy "Annonces actives visibles par tous" on public.vehicles
  for select to anon, authenticated
  using (status = 'active' or (select auth.uid()) = user_id);

drop policy if exists "Publier sa propre annonce" on public.vehicles;
create policy "Publier sa propre annonce" on public.vehicles
  for insert to authenticated
  with check ((select auth.uid()) = user_id and is_vip = false and status = 'active');

drop policy if exists "Modifier sa propre annonce" on public.vehicles;
create policy "Modifier sa propre annonce" on public.vehicles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Supprimer sa propre annonce" on public.vehicles;
create policy "Supprimer sa propre annonce" on public.vehicles
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Lire ses favoris" on public.favorites;
create policy "Lire ses favoris" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Ajouter un favori" on public.favorites;
create policy "Ajouter un favori" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Retirer un favori" on public.favorites;
create policy "Retirer un favori" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists favorites_vehicle_idx on public.favorites (vehicle_id);
