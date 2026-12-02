-- =====================================================================
-- Edufy – Warteliste der Landingpage (index.html, Abschnitt #waitlist)
-- Aufgaben: G-002 (Warteliste), G-005 (Double-Opt-In) · Owner: edufy-dev-landing
-- Einspielen: Supabase → SQL Editor → komplett ausführen (idempotent,
-- migriert den G-002-Stand automatisch).
--
-- Sicherheitsmodell (ab G-005):
--   * RLS ist aktiv, es gibt KEINE Policies für anon/authenticated und KEINE
--     Tabellenrechte: Weder Lesen noch direktes Einfügen ist möglich.
--   * Eintragen nur über die Edge Function „warteliste-doi“ (service_role):
--     Sie prüft die Angaben, erzeugt ein Zufallstoken (nur der SHA-256-Hash wird
--     gespeichert), begrenzt die Mails je Adresse und verschickt die
--     Bestätigungsmail (Double-Opt-In).
--   * Bestätigen / Abmelden / Status: anon-RPCs per Token (warteliste-bestaetigt.html,
--     Token im URL-Fragment). Sie liefern keine personenbezogenen Daten zurück.
--   * Aktiv ist ein Eintrag erst mit bestaetigt_am (und ohne abgemeldet_am) →
--     für Auswertungen die View public.waitlist_aktiv verwenden.
--   * Unbestätigte Einträge werden 30 Tage nach dem Eintragen gelöscht:
--     public.warteliste_aufraeumen() (nur service_role/postgres; täglich per
--     pg_cron, falls die Erweiterung aktiv ist – siehe Ende der Datei).
-- =====================================================================

create table if not exists public.waitlist (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),

  -- Welcher Tab im Formular: Schule/Förderverein, Unternehmen, Eltern/Schüler
  typ              text not null
                   check (typ in ('schule', 'unternehmen', 'eltern')),

  name             text not null check (char_length(name) between 1 and 200),
  email            text not null check (char_length(email) between 3 and 320 and position('@' in email) > 1),
  organisation     text          check (organisation is null or char_length(organisation) <= 200),
  funktion         text          check (funktion is null or char_length(funktion) <= 200),

  -- Typ "schule": Bundesland (optional)
  bundesland       text          check (bundesland is null or char_length(bundesland) <= 60),
  -- Typ "unternehmen": Anzahl Ausbildungsplätze pro Jahr (optional)
  ausbildungsplaetze integer     check (ausbildungsplaetze is null or ausbildungsplaetze between 0 and 100000),
  -- Typ "eltern": Rolle (Elternteil / Schüler / Lehrkraft)
  rolle            text          check (rolle is null or rolle in ('elternteil', 'schueler', 'lehrkraft')),

  -- Einwilligungen
  consent_privacy  boolean not null default false,
  consent_age      boolean,      -- nur Typ "eltern": 16+ bzw. Eltern einverstanden
  consent_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- G-005: Double-Opt-In-Spalten (idempotent)
-- ---------------------------------------------------------------------
alter table public.waitlist add column if not exists bestaetigt_am   timestamptz;
alter table public.waitlist add column if not exists doi_token_hash  text;
alter table public.waitlist add column if not exists doi_gesendet_am timestamptz;
alter table public.waitlist add column if not exists abgemeldet_am   timestamptz;
-- Rate-Limit je Adresse: Anzahl Mails im laufenden 24-h-Fenster
alter table public.waitlist add column if not exists doi_mails_anzahl integer not null default 0;
alter table public.waitlist add column if not exists doi_fenster_beginn timestamptz;

alter table public.waitlist drop constraint if exists waitlist_doi_token_hash_format;
alter table public.waitlist add constraint waitlist_doi_token_hash_format
  check (doi_token_hash is null or (char_length(doi_token_hash) = 64 and doi_token_hash = lower(doi_token_hash)));

comment on table public.waitlist is
  'Vorregistrierungen von der Landingpage (G-002/G-005). Kein Zugriff für anon/authenticated; Eintragen nur über Edge Function warteliste-doi. Aktiv erst mit bestaetigt_am (View waitlist_aktiv).';
comment on column public.waitlist.bestaetigt_am   is 'Zeitpunkt der Bestätigung über den Link in der E-Mail (Double-Opt-In-Nachweis). NULL = unbestätigt.';
comment on column public.waitlist.doi_token_hash  is 'SHA-256 (hex) des Tokens aus dem Bestätigungs-/Abmeldelink. Das Token selbst wird nie gespeichert.';
comment on column public.waitlist.doi_gesendet_am is 'Zeitpunkt der letzten erfolgreich versendeten Bestätigungs- bzw. Info-Mail.';
comment on column public.waitlist.abgemeldet_am   is 'Abmeldung vermerkt (z. B. manuell nach E-Mail). Solche Einträge sind inaktiv und werden beim nächsten Aufräumlauf gelöscht. Abmeldung über den Link löscht sofort.';

-- Duplikate pro E-Mail (case-insensitive) und Typ verhindern
create unique index if not exists waitlist_email_typ_uniq
  on public.waitlist (lower(email), typ);
create unique index if not exists waitlist_doi_token_hash_uniq
  on public.waitlist (doi_token_hash) where doi_token_hash is not null;
create index if not exists waitlist_unbestaetigt_idx
  on public.waitlist (created_at) where bestaetigt_am is null;

-- RLS explizit aktivieren
alter table public.waitlist enable row level security;

-- G-002-Policy entfernen: kein direkter anon-Insert mehr (G-005)
drop policy if exists "waitlist_insert_public" on public.waitlist;
-- Bewusst KEINE Policies für anon/authenticated (service_role umgeht RLS).

-- Tabellenrechte minimal halten (Supabase vergibt standardmäßig breite Grants)
revoke all on table public.waitlist from public, anon, authenticated;
grant all on table public.waitlist to service_role;

-- ---------------------------------------------------------------------
-- View für Auswertung/Export: nur bestätigte, nicht abgemeldete Einträge
-- ---------------------------------------------------------------------
create or replace view public.waitlist_aktiv
  with (security_invoker = true) as
  select id, created_at, typ, name, email, organisation, funktion, bundesland,
         ausbildungsplaetze, rolle, consent_at, bestaetigt_am
    from public.waitlist
   where bestaetigt_am is not null
     and abgemeldet_am is null;
revoke all on public.waitlist_aktiv from public, anon, authenticated;
grant select on public.waitlist_aktiv to service_role;

-- ---------------------------------------------------------------------
-- Hilfsfunktion: Token → Hash (sha256 ist ab PostgreSQL 11 eingebaut)
-- ---------------------------------------------------------------------
create or replace function public.warteliste_token_hash(p_token text)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;
revoke all on function public.warteliste_token_hash(text) from public, anon, authenticated;
grant execute on function public.warteliste_token_hash(text) to service_role;

-- ---------------------------------------------------------------------
-- 1) Eintragen vorbereiten (nur service_role, aufgerufen von der Edge Function)
--    Ergebnis (jsonb):
--      { id, art: 'bestaetigen' | 'bereits_bestaetigt', email, typ, rolle }
--    Fehler: EDUFY:UNGUELTIGE_ANFRAGE, EDUFY:EINWILLIGUNG_FEHLT,
--            EDUFY:LIMIT_ERREICHT (je Adresse 3 Mails / 24 h, global 200 / h)
--    * Neue Adresse → neuer, unbestätigter Eintrag.
--    * Unbestätigt vorhanden → Angaben/Einwilligung aktualisieren, neues Token
--      (alter Link wird ungültig); created_at bleibt (30-Tage-Frist läuft weiter).
--    * Bereits bestätigt → Angaben bleiben unverändert, neues Token für den
--      Abmeldelink; die Function schickt eine Info-Mail („bereits eingetragen“).
--      So verrät die Antwort an das Formular nicht, ob eine Adresse eingetragen ist.
-- ---------------------------------------------------------------------
create or replace function public.warteliste_doi_vorbereiten(
  p_typ text,
  p_name text,
  p_email text,
  p_organisation text,
  p_funktion text,
  p_bundesland text,
  p_ausbildungsplaetze integer,
  p_rolle text,
  p_consent_privacy boolean,
  p_consent_age boolean,
  p_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_row   public.waitlist%rowtype;
  v_global integer;
begin
  if p_typ is null or p_typ not in ('schule', 'unternehmen', 'eltern') then
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  if p_token_hash is null or char_length(p_token_hash) <> 64 or p_token_hash <> lower(p_token_hash) then
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  if char_length(v_email) < 3 or char_length(v_email) > 320 or position('@' in v_email) < 2 then
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  if coalesce(p_consent_privacy, false) is not true
     or (p_typ = 'eltern' and coalesce(p_consent_age, false) is not true) then
    raise exception 'EDUFY:EINWILLIGUNG_FEHLT';
  end if;

  -- Globale Bremse gegen Missbrauch als Mail-Schleuder
  select count(*) into v_global
    from public.waitlist
   where doi_gesendet_am > now() - interval '1 hour';
  if v_global >= 200 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;

  select * into v_row
    from public.waitlist
   where lower(email) = v_email and typ = p_typ
   for update;

  if not found then
    insert into public.waitlist (
      typ, name, email, organisation, funktion, bundesland, ausbildungsplaetze, rolle,
      consent_privacy, consent_age, consent_at,
      doi_token_hash, doi_mails_anzahl, doi_fenster_beginn
    ) values (
      p_typ,
      btrim(p_name),
      btrim(p_email),
      nullif(btrim(coalesce(p_organisation, '')), ''),
      nullif(btrim(coalesce(p_funktion, '')), ''),
      nullif(btrim(coalesce(p_bundesland, '')), ''),
      p_ausbildungsplaetze,
      case when p_typ = 'eltern' then p_rolle else null end,
      true,
      case when p_typ = 'eltern' then true else null end,
      now(),
      p_token_hash, 1, now()
    )
    returning * into v_row;
    return jsonb_build_object('id', v_row.id, 'art', 'bestaetigen', 'email', v_row.email,
                              'typ', v_row.typ, 'rolle', v_row.rolle);
  end if;

  -- Rate-Limit je Adresse und Typ: höchstens 3 Mails in 24 Stunden
  if v_row.doi_fenster_beginn is null or v_row.doi_fenster_beginn < now() - interval '24 hours' then
    v_row.doi_mails_anzahl := 0;
    v_row.doi_fenster_beginn := now();
  end if;
  if v_row.doi_mails_anzahl >= 3 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;

  if v_row.bestaetigt_am is not null and v_row.abgemeldet_am is null then
    update public.waitlist
       set doi_token_hash = p_token_hash,
           doi_mails_anzahl = v_row.doi_mails_anzahl + 1,
           doi_fenster_beginn = v_row.doi_fenster_beginn
     where id = v_row.id;
    return jsonb_build_object('id', v_row.id, 'art', 'bereits_bestaetigt', 'email', v_row.email,
                              'typ', v_row.typ, 'rolle', v_row.rolle);
  end if;

  -- Unbestätigt (oder abgemeldet vermerkt): neu eintragen wie beim ersten Mal,
  -- Bestätigung erneut erforderlich. Explizite Feldzuordnung.
  update public.waitlist
     set name = btrim(p_name),
         email = btrim(p_email),
         organisation = nullif(btrim(coalesce(p_organisation, '')), ''),
         funktion = nullif(btrim(coalesce(p_funktion, '')), ''),
         bundesland = nullif(btrim(coalesce(p_bundesland, '')), ''),
         ausbildungsplaetze = p_ausbildungsplaetze,
         rolle = case when p_typ = 'eltern' then p_rolle else null end,
         consent_privacy = true,
         consent_age = case when p_typ = 'eltern' then true else null end,
         consent_at = now(),
         created_at = case when v_row.abgemeldet_am is not null then now() else v_row.created_at end,
         bestaetigt_am = null,
         abgemeldet_am = null,
         doi_token_hash = p_token_hash,
         doi_mails_anzahl = v_row.doi_mails_anzahl + 1,
         doi_fenster_beginn = v_row.doi_fenster_beginn
   where id = v_row.id
   returning * into v_row;
  return jsonb_build_object('id', v_row.id, 'art', 'bestaetigen', 'email', v_row.email,
                            'typ', v_row.typ, 'rolle', v_row.rolle);
end;
$$;
revoke all on function public.warteliste_doi_vorbereiten(text, text, text, text, text, text, integer, text, boolean, boolean, text)
  from public, anon, authenticated;
grant execute on function public.warteliste_doi_vorbereiten(text, text, text, text, text, text, integer, text, boolean, boolean, text)
  to service_role;

-- ---------------------------------------------------------------------
-- 2) Versandergebnis (nur service_role)
--    Erfolg → doi_gesendet_am setzen. Misserfolg bei einem Eintrag, der noch
--    nie eine Mail erhalten hat → Eintrag löschen (sonst nie bestätigbar).
-- ---------------------------------------------------------------------
create or replace function public.warteliste_doi_ergebnis(p_id uuid, p_erfolg boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(p_erfolg, false) then
    update public.waitlist set doi_gesendet_am = now() where id = p_id;
  else
    delete from public.waitlist
     where id = p_id and bestaetigt_am is null and doi_gesendet_am is null;
  end if;
end;
$$;
revoke all on function public.warteliste_doi_ergebnis(uuid, boolean) from public, anon, authenticated;
grant execute on function public.warteliste_doi_ergebnis(uuid, boolean) to service_role;

-- ---------------------------------------------------------------------
-- 3) Status per Token (anon) – für warteliste-bestaetigt.html
--    Liefert nur Zustand + Typ/Rolle (für die Anrede), keine Kontaktdaten.
--    zustand: 'offen' | 'bestaetigt' | 'abgelaufen' | 'ungueltig'
-- ---------------------------------------------------------------------
create or replace function public.warteliste_status(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.waitlist%rowtype;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 200 then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  select * into v_row from public.waitlist
   where doi_token_hash = public.warteliste_token_hash(p_token)
     and abgemeldet_am is null;
  if not found then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  if v_row.bestaetigt_am is not null then
    return jsonb_build_object('zustand', 'bestaetigt', 'typ', v_row.typ, 'rolle', v_row.rolle);
  end if;
  if v_row.created_at < now() - interval '30 days' then
    return jsonb_build_object('zustand', 'abgelaufen', 'typ', v_row.typ, 'rolle', v_row.rolle);
  end if;
  return jsonb_build_object('zustand', 'offen', 'typ', v_row.typ, 'rolle', v_row.rolle);
end;
$$;
revoke all on function public.warteliste_status(text) from public;
grant execute on function public.warteliste_status(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 4) Bestätigen (anon, per Token). Idempotent.
--    Fehler: EDUFY:TOKEN_UNGUELTIG, EDUFY:LINK_ABGELAUFEN
-- ---------------------------------------------------------------------
create or replace function public.warteliste_bestaetigen(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.waitlist%rowtype;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 200 then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  select * into v_row from public.waitlist
   where doi_token_hash = public.warteliste_token_hash(p_token)
     and abgemeldet_am is null
   for update;
  if not found then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  if v_row.bestaetigt_am is null then
    if v_row.created_at < now() - interval '30 days' then
      raise exception 'EDUFY:LINK_ABGELAUFEN';
    end if;
    update public.waitlist set bestaetigt_am = now() where id = v_row.id
      returning * into v_row;
  end if;
  return jsonb_build_object('zustand', 'bestaetigt', 'typ', v_row.typ, 'rolle', v_row.rolle);
end;
$$;
revoke all on function public.warteliste_bestaetigen(text) from public;
grant execute on function public.warteliste_bestaetigen(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 5) Abmelden (anon, per Token): Widerruf der Einwilligung → Eintrag wird
--    sofort vollständig gelöscht (auch unbestätigte Einträge).
--    Fehler: EDUFY:TOKEN_UNGUELTIG
-- ---------------------------------------------------------------------
create or replace function public.warteliste_abmelden(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_typ text;
  v_rolle text;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 200 then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  delete from public.waitlist
   where doi_token_hash = public.warteliste_token_hash(p_token)
  returning typ, rolle into v_typ, v_rolle;
  if v_typ is null then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  return jsonb_build_object('zustand', 'geloescht', 'typ', v_typ, 'rolle', v_rolle);
end;
$$;
revoke all on function public.warteliste_abmelden(text) from public;
grant execute on function public.warteliste_abmelden(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 6) Aufräumen (nur service_role/postgres): löscht
--    * unbestätigte Einträge 30 Tage nach dem Eintragen,
--    * als abgemeldet vermerkte Einträge.
--    Rückgabe: Anzahl gelöschter Zeilen.
--    Manuell: select public.warteliste_aufraeumen();
-- ---------------------------------------------------------------------
create or replace function public.warteliste_aufraeumen()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_anzahl integer;
begin
  delete from public.waitlist
   where (bestaetigt_am is null and created_at < now() - interval '30 days')
      or abgemeldet_am is not null;
  get diagnostics v_anzahl = row_count;
  return v_anzahl;
end;
$$;
revoke all on function public.warteliste_aufraeumen() from public, anon, authenticated;
grant execute on function public.warteliste_aufraeumen() to service_role;

-- Täglicher Lauf (03:17 Uhr UTC) – nur wenn pg_cron aktiv ist
-- (Supabase → Database → Extensions → pg_cron). Sonst manuell bzw. per
-- geplanter Edge Function/externem Cron mit service_role aufrufen.
do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $q$select cron.schedule('edufy-warteliste-aufraeumen', '17 3 * * *', 'select public.warteliste_aufraeumen()')$q$;
  end if;
exception when others then
  raise notice 'pg_cron-Job konnte nicht angelegt werden: %', sqlerrm;
end;
$cron$;
