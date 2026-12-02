-- =====================================================================
-- Edufy – Schema Schulen, Fördervereine, Förderverein-Profile, Provisionen
-- Datei: supabase_schulen_foerdervereine.sql   (Aufgaben F-001, F-001b, F-008,
--        Sprint 4: F-012, F-003, F-006, F-002, F-004)
--
-- Einspielen: Supabase → SQL Editor → kompletten Inhalt einfügen → „Run“.
-- Die Datei ist idempotent (mehrfach ausführbar, ohne Daten zu löschen).
-- Voraussetzung: keine. Reihenfolge zu anderen Schemas egal
-- (supabase_setup.sql für Schüler kann vorher oder nachher laufen).
--
-- Migration vom Stand Sprint 1 (F-001b) auf F-008
-- ------------------------------------------------
-- Einfach diese Datei komplett erneut ausführen – am besten VOR dem Deployment
-- der neuen Förderverein-Seiten. Es werden keine Daten und keine Spalten gelöscht:
-- * foerdervereine.status: Werte jetzt 'registriert', 'wartet_auf_schulleitung',
--   'aktiv', 'pausiert', 'beendet' (Default 'registriert'). Vorhandene Zeilen
--   mit 'neu' werden zu 'registriert'; 'aktiv' und 'pausiert' bleiben.
-- * foerderverein_profiles: Die Datenschutz-Checkbox entfällt (Rechtsgrundlage
--   der Registrierung ist Art. 6 Abs. 1 lit. b DSGVO, keine Einwilligung).
--   Neue Spalte datenschutzhinweis_am (Zeitpunkt, zu dem die Registrierung mit
--   angezeigtem Datenschutzhinweis abgeschickt wurde). Bestehende Zeilen erhalten
--   den Wert aus datenschutz_akzeptiert_am. Die alten Spalten
--   datenschutz_akzeptiert / datenschutz_akzeptiert_am bleiben als historischer
--   Nachweis erhalten, sind jetzt aber nullable und werden nicht mehr befüllt.
--   Sie können in einer späteren Migration gelöscht werden.
-- * register_foerderverein: neue Signatur ohne p_datenschutz_akzeptiert
--   (15 Parameter). Die alte Signatur (16 Parameter) bleibt als Übergangs-
--   Wrapper bestehen, damit noch geöffnete alte Seiten weiter funktionieren.
--   Entfernen, sobald die neuen Seiten live sind (siehe Ende der Datei).
--
-- Migration auf Sprint 4 (F-012/F-003/F-006/F-002/F-004)
-- -------------------------------------------------------
-- Datei komplett erneut ausführen (vor dem Deployment der neuen Seiten und der
-- Edge Function foerderverein-mails). Nichts wird gelöscht. Neu:
-- * foerdervereine.status_grund/status_geaendert_am, foerderverein_profiles.
--   hinzugefuegt_ueber/eingeladen_von
-- * Tabellen foerderverein_einladungen, schulleitung_zustimmungen,
--   pilotvereinbarungen, foerderverein_einladungscodes,
--   foerderverein_beitrittsanfragen (alle mit RLS + Policies)
-- * RPCs für Dashboard, Einladungen, Schulleitung, Schüler-Einladung,
--   Kontolöschung und foerderverein_aufraeumen() (Cron, Service-Role).
-- Details im Abschnitt „Sprint 4“ am Ende der Datei.
--
-- Sicherheitskonzept
-- ------------------
-- * Jede Tabelle hat RLS aktiviert und ausdrücklich definierte Policies.
-- * Für „anon“ (nicht angemeldet) gibt es KEINE Tabellenrechte. anon darf nur
--   check_school_registered(name, plz) (nur true/false) sowie die Funktionen
--   mit Token bzw. Einladungscode aus Sprint 4 (fv_einladung_info,
--   fv_schulleitung_info/_entscheiden/_widerrufen, fv_schueler_einladung_info,
--   fv_schule_kurzinfo).
-- * Angemeldete Förderverein-Nutzer sehen/ändern nur ihr eigenes Profil
--   und ihren eigenen Verein; Provisionen nur lesend für den eigenen Verein.
-- * Angelegt werden Schule + Verein + Profil ausschließlich über die
--   Funktion public.register_foerderverein(...) (security definer). Sie läuft
--   mit auth.uid() des angemeldeten Nutzers, prüft alle Eingaben und fängt
--   Duplikate ab. Direkte INSERTs durch Nutzer sind nicht erlaubt.
--
-- Registrierungsablauf (Frontend: registrierung-foerderverein.html)
-- -----------------------------------------------------------------
-- 0. Nach Schritt 1 des Formulars: rpc('check_school_registered',
--      { p_name, p_plz }) – bei true wird die Registrierung nicht fortgesetzt.
-- 1. supabase.auth.signUp({ email, password, options: { data: {
--      rolle: 'foerderverein', registrierung: { …alle Formularfelder… } },
--      emailRedirectTo: '<Domain>/foerderverein-bestaetigung.html' } })
-- 2a. E-Mail-Bestätigung AUS (signUp liefert Session):
--     sofort rpc('register_foerderverein', {...}) aufrufen.
-- 2b. E-Mail-Bestätigung AN (keine Session): Daten liegen in user_metadata.
--     Nach Klick auf den Bestätigungslink landet der Nutzer angemeldet auf
--     foerderverein-bestaetigung.html. Die Seite prüft: Profil vorhanden?
--     Wenn nein → rpc('register_foerderverein', …) mit den Werten aus
--     user_metadata.registrierung nachholen und die Metadaten danach leeren
--     (Datensparsamkeit). Die Funktion ist idempotent: ein zweiter Aufruf
--     liefert nur den bestehenden Verein zurück.
--     Bei endgültigem Fehler (z. B. SCHULE_BEREITS_REGISTRIERT) leert die
--     Seite die Metadaten ebenfalls (Name, Telefon, Vereinsdaten).
-- =====================================================================

begin;


-- ---------------------------------------------------------------------
-- Hilfsfunktion: updated_at automatisch setzen
-- ---------------------------------------------------------------------
create or replace function public.edufy_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Tabelle: schools – Schulen
-- ---------------------------------------------------------------------
create table if not exists public.schools (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 200),
  schulform   text not null check (schulform in (
                'grundschule', 'hauptschule', 'realschule', 'gymnasium',
                'gesamtschule', 'oberschule', 'gemeinschaftsschule',
                'foerderschule', 'berufsbildende_schule', 'sonstige')),
  strasse     text not null check (char_length(strasse) between 2 and 200),
  plz         text not null check (plz ~ '^[0-9]{5}$'),
  ort         text not null check (char_length(ort) between 2 and 100),
  bundesland  text not null check (bundesland in (
                'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
                'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH')),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.schools is 'Schulen. Wird von Förderverein-, Schüler- und Unternehmensbereich referenziert.';
comment on column public.schools.bundesland is 'Kürzel nach ISO 3166-2:DE ohne Präfix (z. B. NW, BY).';

-- Dublettenschutz: gleiche Schule (Name ohne Groß/Klein & Leerzeichen am Rand) + gleiche PLZ
create unique index if not exists schools_name_plz_uniq
  on public.schools (lower(btrim(name)), plz);

drop trigger if exists schools_set_updated_at on public.schools;
create trigger schools_set_updated_at
  before update on public.schools
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: foerdervereine – ein Förderverein je Schule
-- ---------------------------------------------------------------------
create table if not exists public.foerdervereine (
  id                  uuid primary key default gen_random_uuid(),
  school_id           uuid not null unique references public.schools (id) on delete restrict,
  vereinsname         text not null check (char_length(vereinsname) between 2 and 200),
  vereinsregister_nr  text check (vereinsregister_nr is null or char_length(vereinsregister_nr) <= 50),
  registergericht     text check (registergericht is null or char_length(registergericht) <= 100),
  gemeinnuetzig       boolean not null,
  -- IBAN wird bewusst NICHT bei der Registrierung abgefragt (erst für Auszahlungen, späteres Ticket).
  iban                text check (iban is null or char_length(iban) between 15 and 34),
  -- Status nur serverseitig änderbar (kein UPDATE-Recht für Nutzer, siehe Tabellenrechte)
  status              text not null default 'registriert'
                        constraint foerdervereine_status_check check (status in (
                          'registriert', 'wartet_auf_schulleitung', 'zustimmung_liegt_vor',
                          'gremien_in_klaerung', 'aktiv', 'pausiert', 'beendet')),
  created_by          uuid references auth.users (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
comment on table public.foerdervereine is 'Fördervereine. Genau ein Verein pro Schule (school_id unique).';
comment on column public.foerdervereine.iban is 'Später für Auszahlungen; wird im Onboarding (F-001) nicht abgefragt.';
-- Migration Sprint 1 → F-008: Status-Werte umstellen (idempotent).
-- Der alte Check hieß automatisch ebenfalls foerdervereine_status_check.
alter table public.foerdervereine drop constraint if exists foerdervereine_status_check;
update public.foerdervereine set status = 'registriert' where status = 'neu';
alter table public.foerdervereine alter column status set default 'registriert';
-- F-014: zusätzlich 'zustimmung_liegt_vor' und 'gremien_in_klaerung' (Drop + Add ist idempotent)
alter table public.foerdervereine add constraint foerdervereine_status_check
  check (status in ('registriert', 'wartet_auf_schulleitung', 'zustimmung_liegt_vor',
                    'gremien_in_klaerung', 'aktiv', 'pausiert', 'beendet'));

comment on column public.foerdervereine.status is
  'registriert = Registrierung abgeschlossen, noch nicht aktiv; '
  'wartet_auf_schulleitung = Gespräch geführt, formale Zustimmung der Schulleitung steht aus (F-006); '
  'aktiv = Zustimmung liegt vor und Jahresvereinbarung ist geschlossen (F-007); '
  'pausiert = vorübergehend nicht aktiv (Altwert Sprint 1 / Support); '
  'beendet = Jahresvereinbarung beendet oder Zustimmung widerrufen. '
  'Nur serverseitig (Service-Role/Support) änderbar.';

drop trigger if exists foerdervereine_set_updated_at on public.foerdervereine;
create trigger foerdervereine_set_updated_at
  before update on public.foerdervereine
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: foerderverein_profiles – Ansprechpersonen (1:1 zu auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.foerderverein_profiles (
  id                          uuid primary key references auth.users (id) on delete cascade,
  foerderverein_id            uuid not null references public.foerdervereine (id) on delete cascade,
  vorname                     text not null check (char_length(vorname) between 1 and 100),
  nachname                    text not null check (char_length(nachname) between 1 and 100),
  funktion                    text not null check (funktion in (
                                'vorsitz', 'stellv_vorsitz', 'kassenwart',
                                'schriftfuehrung', 'beisitz', 'sonstiges')),
  email                       text not null check (char_length(email) between 3 and 254),
  telefon                     text check (telefon is null or char_length(telefon) <= 40),
  vertretung_bestaetigt       boolean not null default false,
  -- datenschutzhinweis_am: Registrierung mit angezeigtem Datenschutzhinweis abgeschickt (F-008)
  datenschutzhinweis_am       timestamptz not null default now(),
  -- Veraltet seit F-008 (Checkbox „einverstanden“ aus Sprint 1), nur noch historischer Nachweis
  datenschutz_akzeptiert      boolean,
  datenschutz_akzeptiert_am   timestamptz,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);
comment on table public.foerderverein_profiles is 'Ansprechpersonen eines Fördervereins; id = auth.users.id.';
comment on column public.foerderverein_profiles.vertretung_bestaetigt is 'Person hat bestätigt, Vorstandsmitglied oder vom Vorstand beauftragt zu sein.';

-- Migration Sprint 1 → F-008: Datenschutz-Checkbox → Hinweis (idempotent, nichts wird gelöscht)
alter table public.foerderverein_profiles add column if not exists datenschutzhinweis_am timestamptz;
update public.foerderverein_profiles
   set datenschutzhinweis_am = coalesce(datenschutz_akzeptiert_am, created_at)
 where datenschutzhinweis_am is null;
alter table public.foerderverein_profiles alter column datenschutzhinweis_am set default now();
alter table public.foerderverein_profiles alter column datenschutzhinweis_am set not null;
alter table public.foerderverein_profiles drop constraint if exists foerderverein_profiles_datenschutz_akzeptiert_check;
alter table public.foerderverein_profiles alter column datenschutz_akzeptiert drop not null;
alter table public.foerderverein_profiles alter column datenschutz_akzeptiert_am drop not null;

comment on column public.foerderverein_profiles.datenschutzhinweis_am is
  'Zeitpunkt, zu dem die Registrierung mit angezeigtem Datenschutzhinweis (Art. 13 DSGVO) abgeschickt wurde. '
  'Rechtsgrundlage der Registrierung: Art. 6 Abs. 1 lit. b DSGVO – keine Einwilligung.';
comment on column public.foerderverein_profiles.datenschutz_akzeptiert is
  'VERALTET seit F-008: Checkbox aus Sprint 1, wird nicht mehr befüllt. Nur historischer Wert; später löschen.';
comment on column public.foerderverein_profiles.datenschutz_akzeptiert_am is
  'VERALTET seit F-008: Zeitpunkt der Checkbox aus Sprint 1, wird nicht mehr befüllt. Nur historischer Wert; später löschen.';

create index if not exists foerderverein_profiles_verein_idx
  on public.foerderverein_profiles (foerderverein_id);

drop trigger if exists foerderverein_profiles_set_updated_at on public.foerderverein_profiles;
create trigger foerderverein_profiles_set_updated_at
  before update on public.foerderverein_profiles
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: provisions – Gerüst für Provisionen aus Unternehmensverträgen
-- (contract_id verweist später auf contracts aus dem Unternehmensbereich;
--  Fremdschlüssel wird nach Abstimmung über den PM ergänzt.)
-- ---------------------------------------------------------------------
create table if not exists public.provisions (
  id                uuid primary key default gen_random_uuid(),
  foerderverein_id  uuid not null references public.foerdervereine (id) on delete restrict,
  contract_id       uuid null,
  betrag            numeric(12, 2) not null check (betrag >= 0),
  status            text not null default 'offen' check (status in ('offen', 'freigegeben', 'ausgezahlt', 'storniert')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.provisions is 'Provisionen je Förderverein. Schreiben nur durch Backend/Service-Role, Nutzer lesen nur.';

create index if not exists provisions_verein_idx on public.provisions (foerderverein_id);

drop trigger if exists provisions_set_updated_at on public.provisions;
create trigger provisions_set_updated_at
  before update on public.provisions
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Hilfsfunktion für Policies: Verein des angemeldeten Nutzers
-- (security definer, damit Policies sich nicht gegenseitig rekursiv prüfen)
-- ---------------------------------------------------------------------
create or replace function public.current_foerderverein_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.foerderverein_id
  from public.foerderverein_profiles p
  where p.id = auth.uid();
$$;

revoke execute on function public.current_foerderverein_id() from public, anon;
grant execute on function public.current_foerderverein_id() to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security aktivieren
-- ---------------------------------------------------------------------
alter table public.schools                enable row level security;
alter table public.foerdervereine         enable row level security;
alter table public.foerderverein_profiles enable row level security;
alter table public.provisions             enable row level security;

-- ---------------------------------------------------------------------
-- Tabellenrechte (zusätzlich zu RLS): anon bekommt nichts,
-- authenticated nur Lesen + Ändern ausgewählter Spalten.
-- ---------------------------------------------------------------------
revoke all on public.schools, public.foerdervereine,
              public.foerderverein_profiles, public.provisions
  from anon, authenticated;

grant select on public.schools, public.foerdervereine,
                public.foerderverein_profiles, public.provisions
  to authenticated;

-- Verein: Stammdaten änderbar; school_id, iban, status nicht (Support/Backend).
-- Wichtig für F-006/F-007: status (Schulleitung, Aktivierung) bleibt rein serverseitig.
grant update (vereinsname, vereinsregister_nr, registergericht, gemeinnuetzig)
  on public.foerdervereine to authenticated;

-- Profil: persönliche Angaben änderbar; Vereinszuordnung/E-Mail/Datenschutz-Zeitstempel nicht
grant update (vorname, nachname, funktion, telefon)
  on public.foerderverein_profiles to authenticated;

-- ---------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------
-- schools: nur die Schule des eigenen Vereins lesen (Änderungen über Support)
drop policy if exists "schools_select_eigene" on public.schools;
create policy "schools_select_eigene" on public.schools
  for select to authenticated
  using (id = (select f.school_id from public.foerdervereine f
               where f.id = public.current_foerderverein_id()));

-- foerdervereine: eigenen Verein lesen und ändern
drop policy if exists "foerdervereine_select_eigener" on public.foerdervereine;
create policy "foerdervereine_select_eigener" on public.foerdervereine
  for select to authenticated
  using (id = public.current_foerderverein_id());

drop policy if exists "foerdervereine_update_eigener" on public.foerdervereine;
create policy "foerdervereine_update_eigener" on public.foerdervereine
  for update to authenticated
  using (id = public.current_foerderverein_id())
  with check (id = public.current_foerderverein_id());

-- foerderverein_profiles: nur eigenes Profil lesen und ändern
-- (kein INSERT – Anlage nur über register_foerderverein; kein DELETE – über Support/Kontolöschung)
drop policy if exists "fv_profiles_select_eigenes" on public.foerderverein_profiles;
create policy "fv_profiles_select_eigenes" on public.foerderverein_profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "fv_profiles_update_eigenes" on public.foerderverein_profiles;
create policy "fv_profiles_update_eigenes" on public.foerderverein_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- provisions: nur lesen, nur eigener Verein
drop policy if exists "provisions_select_eigener_verein" on public.provisions;
create policy "provisions_select_eigener_verein" on public.provisions
  for select to authenticated
  using (foerderverein_id = public.current_foerderverein_id());

-- ---------------------------------------------------------------------
-- Dublettenerkennung (F-001b): unscharfer Vergleich von Schulnamen
-- ---------------------------------------------------------------------
-- edufy_schulname_key(name, ort, sortiert) bildet einen Vergleichsschlüssel:
--   * Kleinschreibung, ä/ö/ü → ae/oe/ue, ß → ss, Akzente entfernt
--   * Satzzeichen, Bindestriche, Leerzeichen spielen keine Rolle
--   * „schule“ in jeder Schreibweise entfernt (Goetheschule = Goethe-Schule)
--   * Füllwörter (der/die/am/zur …, städtische/staatliche) und der Ortsname
--     werden ignoriert („Goethe-Gymnasium Musterstadt“ = „Goethe Gymnasium“)
--   * Abkürzungen gym./gymn. → gymnasium, st. → sankt
--   * sortiert = true: Wortreihenfolge egal („Gymnasium Goethe“ = „Goethe-Gymnasium“)
-- Bewusst ohne pg_trgm: Erweiterungsfunktionen liegen bei Supabase im Schema
-- „extensions“; security-definer-Funktionen mit leerem search_path müssten
-- sie schema-qualifiziert aufrufen, was je nach Projekt-Setup bricht. Der
-- Vergleich ist auf dieselbe PLZ beschränkt, dadurch bleibt die Gefahr von
-- Fehltreffern klein.
-- Grundnormalisierung: Kleinbuchstaben, Umlaute/ß/Akzente, nur a–z, 0–9 und Leerzeichen
create or replace function public.edufy_text_normalisieren(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
           translate(
             replace(replace(replace(replace(
               lower(replace(replace(replace(replace(coalesce(p_text, ''),
                 'Ä', 'ä'), 'Ö', 'ö'), 'Ü', 'ü'), 'ẞ', 'ß')),
               'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss'),
             'áàâãåéèêëíìîïóòôõúùûçñ', 'aaaaaeeeeiiiiooooouuucn'),
           '[^a-z0-9]+', ' ', 'g');
$$;

create or replace function public.edufy_schulname_key(
  p_name     text,
  p_ort      text default null,
  p_sortiert boolean default false
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_stop   text[] := array['der', 'die', 'das', 'des', 'dem', 'den', 'am', 'an', 'auf',
                           'im', 'in', 'zu', 'zum', 'zur', 'und', 'fuer', 'von', 'vom',
                           'staedtische', 'staedtisches', 'staedt', 'staatliche', 'staatliches'];
  v_ort    text[] := '{}';
  v_toks   text[] := '{}';
  v_tok    text;
  v_runde  int;
begin
  if p_ort is not null then
    v_ort := regexp_split_to_array(btrim(public.edufy_text_normalisieren(p_ort)), ' ');
  end if;

  -- Runde 1 mit Entfernen des Ortsnamens, Runde 2 ohne (falls sonst nichts übrig bliebe)
  for v_runde in 1..2 loop
    v_toks := '{}';
    foreach v_tok in array regexp_split_to_array(btrim(public.edufy_text_normalisieren(p_name)), ' ') loop
      if v_tok = '' or v_tok = any (v_stop) or (v_runde = 1 and v_tok = any (v_ort)) then
        continue;
      end if;
      v_tok := replace(v_tok, 'schule', '');
      if v_tok in ('gym', 'gymn') then v_tok := 'gymnasium'; end if;
      if v_tok = 'st' then v_tok := 'sankt'; end if;
      if v_tok <> '' then
        v_toks := v_toks || v_tok;
      end if;
    end loop;
    exit when cardinality(v_toks) > 0;
  end loop;

  if cardinality(v_toks) = 0 then
    return replace(public.edufy_text_normalisieren(p_name), ' ', '');
  end if;
  if p_sortiert then
    return array_to_string(array(select t from unnest(v_toks) as t order by t), ' ');
  end if;
  return array_to_string(v_toks, '');
end;
$$;

-- true, wenn ein eingegebener Schulname zu einer gespeicherten Schule passt
create or replace function public.edufy_schule_passt(p_eingabe text, p_name text, p_ort text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select public.edufy_schulname_key(p_eingabe, p_ort, false) = public.edufy_schulname_key(p_name, p_ort, false)
      or public.edufy_schulname_key(p_eingabe, p_ort, true)  = public.edufy_schulname_key(p_name, p_ort, true);
$$;

revoke execute on function public.edufy_text_normalisieren(text) from public, anon, authenticated;
revoke execute on function public.edufy_schulname_key(text, text, boolean) from public, anon, authenticated;
revoke execute on function public.edufy_schule_passt(text, text, text) from public, anon, authenticated;

-- Zusätzlicher Dublettenschutz auf Datenbankebene (gleicher Schlüssel + PLZ).
-- Wird nur angelegt, wenn die vorhandenen Daten keine Dubletten enthalten –
-- sonst Hinweis im Log, damit das Skript nicht abbricht.
do $$
begin
  if not exists (select 1 from pg_indexes
                 where schemaname = 'public' and indexname = 'schools_key_plz_uniq') then
    if exists (select 1 from public.schools
               group by public.edufy_schulname_key(name, ort, false), plz
               having count(*) > 1) then
      raise notice 'schools_key_plz_uniq nicht angelegt: es gibt bereits ähnliche Schulnamen mit gleicher PLZ. Bitte bereinigen und Skript erneut ausführen.';
    else
      create unique index schools_key_plz_uniq
        on public.schools (public.edufy_schulname_key(name, ort, false), plz);
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: check_school_registered – frühe Dublettenprüfung im Formular (Schritt 1)
-- Für anon aufrufbar. Gibt NUR true/false zurück (gibt es zu diesem Namen und
-- dieser PLZ schon einen registrierten Förderverein?) – keine Vereins- oder
-- Personendaten, keine Liste von Schulen.
-- ---------------------------------------------------------------------
create or replace function public.check_school_registered(p_name text, p_plz text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_plz  text := btrim(coalesce(p_plz, ''));
begin
  if char_length(v_name) < 2 or char_length(v_name) > 200 or v_plz !~ '^[0-9]{5}$' then
    return false;
  end if;
  return exists (
    select 1
    from public.schools s
    join public.foerdervereine f on f.school_id = s.id
    where s.plz = v_plz
      and public.edufy_schule_passt(v_name, s.name, s.ort)
  );
end;
$$;

revoke execute on function public.check_school_registered(text, text) from public;
grant execute on function public.check_school_registered(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- RPC: register_foerderverein – legt Schule (falls neu), Verein und Profil an
-- Fehler werden als 'EDUFY:<CODE>' gemeldet, das Frontend übersetzt sie.
--   NICHT_ANGEMELDET, PFLICHTFELD, UNGUELTIGE_PLZ, UNGUELTIGE_SCHULFORM,
--   UNGUELTIGES_BUNDESLAND, UNGUELTIGE_FUNKTION, VERTRETUNG_FEHLT,
--   SCHULE_BEREITS_REGISTRIERT
-- (DATENSCHUTZ_FEHLT entfällt seit F-008: keine Einwilligung mehr nötig,
--  der Datenschutzhinweis wird angezeigt und datenschutzhinweis_am gesetzt.)
-- Rückgabe: jsonb { status: 'angelegt' | 'bereits_registriert', foerderverein_id, school_id }
-- Der neue Verein startet mit foerdervereine.status = 'registriert'.
-- ---------------------------------------------------------------------
create or replace function public.register_foerderverein(
  p_schulname              text,
  p_schulform              text,
  p_strasse                text,
  p_plz                    text,
  p_ort                    text,
  p_bundesland             text,
  p_vereinsname            text,
  p_vereinsregister_nr     text,
  p_registergericht        text,
  p_gemeinnuetzig          boolean,
  p_vorname                text,
  p_nachname               text,
  p_funktion               text,
  p_telefon                text,
  p_vertretung_bestaetigt  boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_email      text;
  v_school_id  uuid;
  v_verein_id  uuid;
  v_schulname  text := btrim(coalesce(p_schulname, ''));
  v_strasse    text := btrim(coalesce(p_strasse, ''));
  v_plz        text := btrim(coalesce(p_plz, ''));
  v_ort        text := btrim(coalesce(p_ort, ''));
  v_verein     text := btrim(coalesce(p_vereinsname, ''));
  v_vr_nr      text := nullif(btrim(coalesce(p_vereinsregister_nr, '')), '');
  v_gericht    text := nullif(btrim(coalesce(p_registergericht, '')), '');
  v_vorname    text := btrim(coalesce(p_vorname, ''));
  v_nachname   text := btrim(coalesce(p_nachname, ''));
  v_telefon    text := nullif(btrim(coalesce(p_telefon, '')), '');
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  -- Idempotenz: bereits registriert → bestehenden Verein zurückgeben
  select p.foerderverein_id into v_verein_id
  from public.foerderverein_profiles p where p.id = v_uid;
  if v_verein_id is not null then
    select f.school_id into v_school_id from public.foerdervereine f where f.id = v_verein_id;
    return jsonb_build_object('status', 'bereits_registriert',
                              'foerderverein_id', v_verein_id,
                              'school_id', v_school_id);
  end if;

  -- Eingaben prüfen
  if char_length(v_schulname) < 2 or char_length(v_strasse) < 2 or char_length(v_ort) < 2
     or char_length(v_verein) < 2 or char_length(v_vorname) < 1 or char_length(v_nachname) < 1
     or p_gemeinnuetzig is null then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if v_plz !~ '^[0-9]{5}$' then
    raise exception 'EDUFY:UNGUELTIGE_PLZ';
  end if;
  if p_schulform is null or p_schulform not in ('grundschule', 'hauptschule', 'realschule', 'gymnasium',
       'gesamtschule', 'oberschule', 'gemeinschaftsschule', 'foerderschule',
       'berufsbildende_schule', 'sonstige') then
    raise exception 'EDUFY:UNGUELTIGE_SCHULFORM';
  end if;
  if p_bundesland is null or p_bundesland not in ('BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
       'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH') then
    raise exception 'EDUFY:UNGUELTIGES_BUNDESLAND';
  end if;
  if p_funktion is null or p_funktion not in ('vorsitz', 'stellv_vorsitz', 'kassenwart',
       'schriftfuehrung', 'beisitz', 'sonstiges') then
    raise exception 'EDUFY:UNGUELTIGE_FUNKTION';
  end if;
  if p_vertretung_bestaetigt is distinct from true then
    raise exception 'EDUFY:VERTRETUNG_FEHLT';
  end if;
  if char_length(v_schulname) > 200 or char_length(v_strasse) > 200 or char_length(v_ort) > 100
     or char_length(v_verein) > 200 or char_length(v_vorname) > 100 or char_length(v_nachname) > 100
     or char_length(coalesce(v_vr_nr, '')) > 50 or char_length(coalesce(v_gericht, '')) > 100
     or char_length(coalesce(v_telefon, '')) > 40 then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;

  -- E-Mail aus dem Auth-Konto übernehmen (nicht aus Nutzereingabe)
  select u.email into v_email from auth.users u where u.id = v_uid;
  if v_email is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  -- Schule suchen bzw. anlegen. Unscharfer Vergleich (gleiche PLZ + normalisierter
  -- Name, siehe edufy_schule_passt). Passende Schule mit Verein → Fehler.
  if exists (select 1
             from public.schools s
             join public.foerdervereine f on f.school_id = s.id
             where s.plz = v_plz
               and public.edufy_schule_passt(v_schulname, s.name, s.ort)) then
    raise exception 'EDUFY:SCHULE_BEREITS_REGISTRIERT';
  end if;

  select s.id into v_school_id
  from public.schools s
  where s.plz = v_plz
    and public.edufy_schule_passt(v_schulname, s.name, s.ort)
  order by s.created_at
  limit 1;

  if v_school_id is null then
    begin
      insert into public.schools (name, schulform, strasse, plz, ort, bundesland, created_by)
      values (v_schulname, p_schulform, v_strasse, v_plz, v_ort, p_bundesland, v_uid)
      returning id into v_school_id;
    exception when unique_violation then
      -- paralleler Aufruf hat die Schule gerade angelegt
      raise exception 'EDUFY:SCHULE_BEREITS_REGISTRIERT';
    end;
  end if;

  begin
    insert into public.foerdervereine (school_id, vereinsname, vereinsregister_nr,
                                       registergericht, gemeinnuetzig, status, created_by)
    values (v_school_id, v_verein, v_vr_nr, v_gericht, p_gemeinnuetzig, 'registriert', v_uid)
    returning id into v_verein_id;
  exception when unique_violation then
    raise exception 'EDUFY:SCHULE_BEREITS_REGISTRIERT';
  end;

  insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion,
                                             email, telefon, vertretung_bestaetigt,
                                             datenschutzhinweis_am)
  values (v_uid, v_verein_id, v_vorname, v_nachname, p_funktion,
          v_email, v_telefon, true, now());

  return jsonb_build_object('status', 'angelegt',
                            'foerderverein_id', v_verein_id,
                            'school_id', v_school_id);
end;
$$;

revoke execute on function public.register_foerderverein(
  text, text, text, text, text, text, text, text, text, boolean,
  text, text, text, text, boolean) from public, anon;
grant execute on function public.register_foerderverein(
  text, text, text, text, text, text, text, text, text, boolean,
  text, text, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Übergangs-Wrapper (F-008): alte Signatur mit p_datenschutz_akzeptiert.
-- Damit funktionieren Seiten im alten Stand (noch offene Browser-Tabs oder
-- Frontend-Deployment nach dem SQL) weiter. Der Wert wird ignoriert.
-- Entfernen, sobald die neuen Seiten live sind:
--   drop function if exists public.register_foerderverein(
--     text, text, text, text, text, text, text, text, text, boolean,
--     text, text, text, text, boolean, boolean);
-- ---------------------------------------------------------------------
create or replace function public.register_foerderverein(
  p_schulname              text,
  p_schulform              text,
  p_strasse                text,
  p_plz                    text,
  p_ort                    text,
  p_bundesland             text,
  p_vereinsname            text,
  p_vereinsregister_nr     text,
  p_registergericht        text,
  p_gemeinnuetzig          boolean,
  p_vorname                text,
  p_nachname               text,
  p_funktion               text,
  p_telefon                text,
  p_vertretung_bestaetigt  boolean,
  p_datenschutz_akzeptiert boolean
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select public.register_foerderverein(
    p_schulname, p_schulform, p_strasse, p_plz, p_ort, p_bundesland,
    p_vereinsname, p_vereinsregister_nr, p_registergericht, p_gemeinnuetzig,
    p_vorname, p_nachname, p_funktion, p_telefon, p_vertretung_bestaetigt);
$$;

revoke execute on function public.register_foerderverein(
  text, text, text, text, text, text, text, text, text, boolean,
  text, text, text, text, boolean, boolean) from public, anon;
grant execute on function public.register_foerderverein(
  text, text, text, text, text, text, text, text, text, boolean,
  text, text, text, text, boolean, boolean) to authenticated;

-- =====================================================================
-- Sprint 4 (2026-12-02): Dashboard (F-012), weitere Ansprechpersonen (F-003),
-- Zustimmung der Schulleitung (F-006), Pilotvereinbarung, Schüler-Einladungs-
-- code (F-002), Aufräumen (F-004).
--
-- Statusmodell foerdervereine.status (nur serverseitig geändert; F-014):
--   registriert ──(Mail an Schulleitung verschickt)──▶ wartet_auf_schulleitung
--   wartet_auf_schulleitung ──(Zustimmung, Gremien „nein“, Pilot fehlt)──▶ zustimmung_liegt_vor
--   wartet_auf_schulleitung ──(Zustimmung, Gremien „ja“/„weiß nicht“)──▶ gremien_in_klaerung
--   gremien_in_klaerung ──(Edufy bestätigt: fv_admin_gremien_geklaert, service_role)──▶
--       zustimmung_liegt_vor bzw. aktiv (wenn die Pilotvereinbarung schon vorliegt)
--   zustimmung_liegt_vor ──(Pilotvereinbarung angenommen)──▶ aktiv
--   (Reihenfolge Zustimmung/Pilot egal; aktiv wird der Verein, sobald gültige Zustimmung,
--    geklärte Gremien und Pilotvereinbarung vorliegen – edufy_fv_status_aktualisieren)
--   wartet_auf_schulleitung ──(Ablehnung / Anfrage abgelaufen)──▶ registriert
--   aktiv ──(Widerruf der Schulleitung)──▶ pausiert (status_grund schulleitung_widerruf)
--   zustimmung_liegt_vor / gremien_in_klaerung ──(Widerruf)──▶ registriert
--   pausiert/schulleitung_widerruf ──(neue Anfrage)──▶ wartet_auf_schulleitung ──▶ …
--   aktiv/pausiert ──(Pilotvereinbarung gekündigt)──▶ beendet (status_grund pilot_gekuendigt)
--
-- Tokens (Ansprechperson-Einladung, Schulleitung): Die Edge Function
-- foerderverein-mails erzeugt das Token, in der Datenbank steht NUR der
-- SHA-256-Hash. Das Token steht im Link hinter „#“ (nicht in Server-Logs).
-- Schüler-Einladungscode: kein Geheimnis (wird bewusst verteilt), daher im
-- Klartext; zufällig, 8 Zeichen ohne verwechselbare Zeichen (F-014, zum Abtippen;
-- alte 12-stellige Codes bleiben gültig), funktioniert nur bei status = 'aktiv'.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Spalten-Ergänzungen bestehender Tabellen (idempotent)
-- ---------------------------------------------------------------------
alter table public.foerdervereine add column if not exists status_grund text;
alter table public.foerdervereine add column if not exists status_geaendert_am timestamptz;
alter table public.foerdervereine drop constraint if exists foerdervereine_status_grund_check;
alter table public.foerdervereine add constraint foerdervereine_status_grund_check
  check (status_grund is null or status_grund in (
    'schulleitung_angefragt', 'schulleitung_abgelehnt', 'schulleitung_widerruf',
    'schulleitung_anfrage_abgelaufen', 'pilot_gekuendigt', 'support'));
comment on column public.foerdervereine.status is
  'registriert = Registrierung abgeschlossen, noch nicht aktiv; '
  'wartet_auf_schulleitung = Anfrage an die Schulleitung verschickt, Entscheidung steht aus (F-006); '
  'zustimmung_liegt_vor = Schulleitung hat zugestimmt, keine weiteren Gremien offen, Pilotvereinbarung fehlt noch (F-014); '
  'gremien_in_klaerung = Schulleitung hat zugestimmt, weitere Gremien/Stellen werden durch Edufy geklärt; '
  'nur Edufy (service_role, fv_admin_gremien_geklaert) beendet diesen Status (F-014, Muster B.6); '
  'aktiv = Zustimmung der Schulleitung liegt vor, Gremien geklärt und Pilotvereinbarung ist angenommen; '
  'pausiert = vorübergehend nicht aktiv (z. B. Widerruf der Schulleitung, Support); '
  'beendet = Pilotvereinbarung gekündigt bzw. Zusammenarbeit beendet. '
  'Nur serverseitig (security-definer-Funktionen, Service-Role/Support) änderbar.';
comment on column public.foerdervereine.status_grund is 'Grund der letzten Statusänderung (nur serverseitig).';

alter table public.foerderverein_profiles add column if not exists hinzugefuegt_ueber text not null default 'registrierung';
alter table public.foerderverein_profiles drop constraint if exists foerderverein_profiles_hinzugefuegt_check;
alter table public.foerderverein_profiles add constraint foerderverein_profiles_hinzugefuegt_check
  check (hinzugefuegt_ueber in ('registrierung', 'einladung'));
alter table public.foerderverein_profiles add column if not exists eingeladen_von uuid
  references auth.users (id) on delete set null;
comment on column public.foerderverein_profiles.hinzugefuegt_ueber is 'registrierung = hat den Verein registriert; einladung = über Einladung einer Ansprechperson hinzugekommen (F-003).';

-- ---------------------------------------------------------------------
-- Hilfsfunktionen (nicht von außen aufrufbar)
-- ---------------------------------------------------------------------
create or replace function public.edufy_fv_token_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

create or replace function public.edufy_fv_email_gueltig(p_email text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_email is not null
     and char_length(p_email) between 6 and 254
     and p_email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:].]{2,}$';
$$;

-- m.mustermann@schule.de → m***@schule.de (für Anzeigen ohne Konto)
create or replace function public.edufy_fv_email_maskieren(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_email is null or position('@' in p_email) < 2 then null
              else left(p_email, 1) || '***' || substr(p_email, position('@' in p_email)) end;
$$;

-- Einladungscode für Schülerinnen und Schüler (F-014: Kurzcode zum Abtippen):
-- 8 Zeichen, nur Großbuchstaben/Ziffern ohne leicht verwechselbare Zeichen
-- (kein B/8, G/6, I/L/1, O/0, S/5, Z/2) → 24 Zeichen, 24^8 ≈ 1,1 · 10^11 Codes.
-- Der Code ist kein Geheimnis (wird bewusst verteilt); er funktioniert nur bei status = 'aktiv'.
-- Ablehnungsverfahren (Byte < 240 = 10 · 24) statt Modulo, damit alle Zeichen gleich häufig sind.
create or replace function public.edufy_fv_neuer_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_abc text := 'ACDEFHJKMNPQRTUVWXY34679';
  v_b   bytea;
  v_r   text := '';
  v_i   int;
  v_x   int;
begin
  while char_length(v_r) < 8 loop
    v_b := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
    for v_i in 0..31 loop
      continue when v_i in (6, 8, 22, 24);   -- Versions-/Variantenbits der UUIDs
      v_x := get_byte(v_b, v_i);
      continue when v_x >= 240;
      v_r := v_r || substr(v_abc, (v_x % 24) + 1, 1);
      exit when char_length(v_r) = 8;
    end loop;
  end loop;
  return v_r;
end;
$$;

-- Eingabe eines Einladungscodes normalisieren: Leerzeichen/Bindestriche entfernen;
-- 8 Zeichen → Großbuchstaben (Kurzcode), sonst Kleinbuchstaben (alte 12-stellige Codes)
create or replace function public.edufy_fv_code_normalisieren(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when char_length(x) = 8 then upper(x) else lower(x) end
    from (select replace(replace(btrim(coalesce(p_code, '')), '-', ''), ' ', '') as x) t;
$$;

-- Aktuelle Textversionen (bei jeder inhaltlichen Textänderung hochzählen –
-- Seite und Datenbank müssen übereinstimmen, sonst TEXT_VERALTET)
create or replace function public.edufy_fv_textversion(p_art text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_art
    when 'schulleitung' then 'schulleitung-zustimmung-v2-2026-12-02'
    when 'pilot'        then 'pilotvereinbarung-entwurf-v0-2026-12-02'
    else null end;
$$;

-- ---------------------------------------------------------------------
-- Tabelle: foerderverein_einladungen – weitere Ansprechpersonen (F-003)
-- ---------------------------------------------------------------------
create table if not exists public.foerderverein_einladungen (
  id                uuid primary key default gen_random_uuid(),
  foerderverein_id  uuid not null references public.foerdervereine (id) on delete cascade,
  email             text not null check (char_length(email) between 3 and 254),
  token_hash        text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  eingeladen_von    uuid references auth.users (id) on delete set null,
  mail_version      text not null check (char_length(mail_version) between 1 and 80),
  versand_status    text not null default 'ausstehend'
                      check (versand_status in ('ausstehend', 'versendet', 'fehlgeschlagen')),
  erstellt_am       timestamptz not null default now(),
  ablauf_am         timestamptz not null,
  angenommen_am     timestamptz,
  angenommen_von    uuid references auth.users (id) on delete set null,
  zurueckgezogen_am timestamptz
);
comment on table public.foerderverein_einladungen is
  'Einladungen weiterer Ansprechpersonen (F-003). Nur Token-Hash, Link 14 Tage gültig. '
  'Anlage nur über die Edge Function foerderverein-mails (Service-Role). Aufräumen: foerderverein_aufraeumen().';
create index if not exists fv_einladungen_verein_idx on public.foerderverein_einladungen (foerderverein_id);

-- ---------------------------------------------------------------------
-- Tabelle: schulleitung_zustimmungen – Anfrage + Nachweis der Entscheidung (F-006)
-- ---------------------------------------------------------------------
create table if not exists public.schulleitung_zustimmungen (
  id                              uuid primary key default gen_random_uuid(),
  foerderverein_id                uuid not null references public.foerdervereine (id) on delete cascade,
  school_id                       uuid not null references public.schools (id) on delete cascade,
  schulleitung_email              text not null check (char_length(schulleitung_email) between 3 and 254),
  token_hash                      text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  angefragt_von                   uuid references auth.users (id) on delete set null,
  angefragt_von_name              text not null check (char_length(angefragt_von_name) between 1 and 210),
  mail_version                    text not null check (char_length(mail_version) between 1 and 80),
  versand_status                  text not null default 'ausstehend'
                                    check (versand_status in ('ausstehend', 'versendet', 'fehlgeschlagen')),
  angefragt_am                    timestamptz not null default now(),
  ablauf_am                       timestamptz not null,
  ersetzt_am                      timestamptz,
  entscheidung                    text check (entscheidung in ('zustimmung', 'ablehnung')),
  entschieden_am                  timestamptz,
  name                            text check (name is null or char_length(name) between 2 and 150),
  funktion                        text check (funktion is null or funktion in (
                                    'schulleitung', 'stellv_schulleitung', 'sonstige_zeichnungsbefugt')),
  zeichnungsbefugnis_bestaetigt   boolean,
  kenntnis_beteiligung_bestaetigt boolean,
  gremien_bestaetigt              boolean,
  schulkanaele_erlaubt            boolean,
  gremien_antwort                 text check (gremien_antwort is null or gremien_antwort in ('ja', 'nein', 'weiss_nicht')),
  gremien_details                 text check (gremien_details is null or char_length(gremien_details) <= 300),
  gremien_geklaert_am             timestamptz,
  gremien_geklaert_notiz          text check (gremien_geklaert_notiz is null or char_length(gremien_geklaert_notiz) <= 500),
  bestaetigung_mail_am            timestamptz,
  widerruf_mail_am                timestamptz,
  text_version                    text check (text_version is null or char_length(text_version) <= 80),
  widerrufen_am                   timestamptz,
  widerruf_name                   text check (widerruf_name is null or char_length(widerruf_name) between 2 and 150),
  constraint schulleitung_entscheidung_vollstaendig check (
    entscheidung is null
    or (entschieden_am is not null and name is not null and funktion is not null
        and zeichnungsbefugnis_bestaetigt is true and text_version is not null)),
  constraint schulleitung_zustimmung_inhalt check (
    entscheidung is distinct from 'zustimmung'
    or (kenntnis_beteiligung_bestaetigt is true and (gremien_bestaetigt is true or gremien_antwort is not null))),
  constraint schulleitung_widerruf_nur_nach_zustimmung check (
    widerrufen_am is null or entscheidung = 'zustimmung')
);
comment on table public.schulleitung_zustimmungen is
  'Anfragen an die Schulleitung und Nachweis der Entscheidung (Name, Funktion, Zeichnungsbefugnis, '
  'Kenntnis der Beteiligung, Gremien, Textversion, Zeitpunkt). Keine IP/Browserkennung. Nur Token-Hash.';
create index if not exists schulleitung_zustimmungen_verein_idx on public.schulleitung_zustimmungen (foerderverein_id);
-- Höchstens eine gültige Zustimmung je Verein
create unique index if not exists schulleitung_zustimmung_gueltig_uniq
  on public.schulleitung_zustimmungen (foerderverein_id)
  where entscheidung = 'zustimmung' and widerrufen_am is null;

-- ---------------------------------------------------------------------
-- Tabelle: pilotvereinbarungen – Annahme im Dashboard (F-006/F-011)
-- Nachweis: Version, Zeitpunkt, Person (Snapshot, bleibt auch nach Konto-Löschung)
-- ---------------------------------------------------------------------
create table if not exists public.pilotvereinbarungen (
  id                     uuid primary key default gen_random_uuid(),
  foerderverein_id       uuid not null references public.foerdervereine (id) on delete restrict,
  version                text not null check (char_length(version) between 1 and 80),
  angenommen_am          timestamptz not null default now(),
  angenommen_von         uuid references auth.users (id) on delete set null,
  angenommen_name        text not null check (char_length(angenommen_name) between 1 and 210),
  angenommen_funktion    text not null check (char_length(angenommen_funktion) between 1 and 40),
  angenommen_email       text not null check (char_length(angenommen_email) between 3 and 254),
  vertretung_bestaetigt  boolean not null check (vertretung_bestaetigt),
  gekuendigt_am          timestamptz,
  gekuendigt_von         uuid references auth.users (id) on delete set null,
  gekuendigt_name        text check (gekuendigt_name is null or char_length(gekuendigt_name) between 1 and 210)
);
comment on table public.pilotvereinbarungen is
  'Annahme der Pilotvereinbarung (kostenlos, jederzeit kündbar). Nachweis mit Version/Zeitpunkt/Person. '
  'Löschen des Vereins ist bei vorhandener Vereinbarung nur über den Support möglich (on delete restrict).';
create index if not exists pilotvereinbarungen_verein_idx on public.pilotvereinbarungen (foerderverein_id);
create unique index if not exists pilotvereinbarung_aktiv_uniq
  on public.pilotvereinbarungen (foerderverein_id) where gekuendigt_am is null;

-- ---------------------------------------------------------------------
-- Tabelle: foerderverein_einladungscodes – Schüler-Einladungslink/QR (F-002)
-- ---------------------------------------------------------------------
create table if not exists public.foerderverein_einladungscodes (
  foerderverein_id  uuid primary key references public.foerdervereine (id) on delete cascade,
  code              text not null unique
                      constraint foerderverein_einladungscodes_code_check
                      check (code ~ '^([ACDEFHJKMNPQRTUVWXY34679]{8}|[a-z2-9]{12})$'),
  erstellt_am       timestamptz not null default now(),
  erneuert_am       timestamptz
);
comment on table public.foerderverein_einladungscodes is
  'Ein Einladungscode je Verein für einladung.html#code=… (8 Zeichen, auch zum Abtippen); gültig nur, solange der Verein aktiv ist. Erneuerbar.';

-- ---------------------------------------------------------------------
-- Tabelle: foerderverein_beitrittsanfragen – nur für das Rate-Limit der
-- Anfrage „Ansprechperson um Einladung bitten“ (F-003). Speichert keine
-- Klartext-Adresse, nur deren Hash; Aufräumen nach 30 Tagen.
-- ---------------------------------------------------------------------
create table if not exists public.foerderverein_beitrittsanfragen (
  id                uuid primary key default gen_random_uuid(),
  foerderverein_id  uuid not null references public.foerdervereine (id) on delete cascade,
  email_hash        text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  versand_status    text not null default 'ausstehend'
                      check (versand_status in ('ausstehend', 'versendet', 'fehlgeschlagen')),
  erstellt_am       timestamptz not null default now()
);
create index if not exists fv_beitrittsanfragen_verein_idx on public.foerderverein_beitrittsanfragen (foerderverein_id, erstellt_am);
create index if not exists fv_beitrittsanfragen_email_idx on public.foerderverein_beitrittsanfragen (email_hash, erstellt_am);

-- ---------------------------------------------------------------------
-- RLS + Rechte der neuen Tabellen
-- ---------------------------------------------------------------------
alter table public.foerderverein_einladungen       enable row level security;
alter table public.schulleitung_zustimmungen add column if not exists schulkanaele_erlaubt boolean;
comment on column public.schulleitung_zustimmungen.schulkanaele_erlaubt is
  'Schulleitung erlaubt, dass der Verein den Einladungslink auch über Kanäle der Schule verteilt '
  '(Elternbrief, Schul-Messenger, Aushang). Ohne diese Angabe nur vereinseigene Kanäle. ANWALT: Frage 2 c.';

-- F-014: Gremien-Abfrage statt Gremien-Checkbox, Nachweis-Mails an die Schulleitung (idempotent)
alter table public.schulleitung_zustimmungen add column if not exists gremien_antwort text;
alter table public.schulleitung_zustimmungen add column if not exists gremien_details text;
alter table public.schulleitung_zustimmungen add column if not exists gremien_geklaert_am timestamptz;
alter table public.schulleitung_zustimmungen add column if not exists gremien_geklaert_notiz text;
alter table public.schulleitung_zustimmungen add column if not exists bestaetigung_mail_am timestamptz;
alter table public.schulleitung_zustimmungen add column if not exists widerruf_mail_am timestamptz;
alter table public.schulleitung_zustimmungen drop constraint if exists schulleitung_zustimmungen_gremien_antwort_check;
alter table public.schulleitung_zustimmungen add constraint schulleitung_zustimmungen_gremien_antwort_check
  check (gremien_antwort is null or gremien_antwort in ('ja', 'nein', 'weiss_nicht'));
alter table public.schulleitung_zustimmungen drop constraint if exists schulleitung_zustimmungen_gremien_details_check;
alter table public.schulleitung_zustimmungen add constraint schulleitung_zustimmungen_gremien_details_check
  check (gremien_details is null or char_length(gremien_details) <= 300);
alter table public.schulleitung_zustimmungen drop constraint if exists schulleitung_zustimmungen_gremien_geklaert_notiz_check;
alter table public.schulleitung_zustimmungen add constraint schulleitung_zustimmungen_gremien_geklaert_notiz_check
  check (gremien_geklaert_notiz is null or char_length(gremien_geklaert_notiz) <= 500);
alter table public.schulleitung_zustimmungen drop constraint if exists schulleitung_zustimmung_inhalt;
alter table public.schulleitung_zustimmungen add constraint schulleitung_zustimmung_inhalt check (
  entscheidung is distinct from 'zustimmung'
  or (kenntnis_beteiligung_bestaetigt is true and (gremien_bestaetigt is true or gremien_antwort is not null)));
comment on column public.schulleitung_zustimmungen.gremien_bestaetigt is
  'Altfeld bis Textversion v1 (Checkbox „Gremien liegen vor oder ich hole sie ein“). Ab v2 null; siehe gremien_antwort.';
comment on column public.schulleitung_zustimmungen.gremien_antwort is
  'F-014: Antwort der Schulleitung „Müssen nach Ihrer Kenntnis weitere Gremien zustimmen?“ (ja/nein/weiss_nicht). '
  'Bei ja/weiss_nicht bleibt der Verein in gremien_in_klaerung, bis Edufy gremien_geklaert_am setzt. ANWALT: Frage 2.';
comment on column public.schulleitung_zustimmungen.gremien_details is 'Freiwillige Angabe der Schulleitung, welche Gremien/Stellen (max. 300 Zeichen).';
comment on column public.schulleitung_zustimmungen.gremien_geklaert_am is 'Von Edufy gesetzt (fv_admin_gremien_geklaert), wenn die weiteren Gremien/Stellen zugestimmt haben bzw. nicht nötig sind.';
comment on column public.schulleitung_zustimmungen.bestaetigung_mail_am is 'Zeitpunkt der Bestätigungsmail an die Schulleitung nach ihrer Entscheidung (höchstens eine).';
comment on column public.schulleitung_zustimmungen.widerruf_mail_am is 'Zeitpunkt der Bestätigungsmail an die Schulleitung nach ihrem Widerruf (höchstens eine).';

-- F-014: Einladungscodes – Kurzcode (8 Zeichen) zusätzlich zu alten 12-stelligen Codes erlaubt
alter table public.foerderverein_einladungscodes drop constraint if exists foerderverein_einladungscodes_code_check;
alter table public.foerderverein_einladungscodes add constraint foerderverein_einladungscodes_code_check
  check (code ~ '^([ACDEFHJKMNPQRTUVWXY34679]{8}|[a-z2-9]{12})$');
-- Nur interne Testphase (keine echten Nutzer): alte 12-stellige Codes einmalig durch
-- Kurzcodes ersetzen. Idempotent – danach gibt es keine 12-stelligen Codes mehr.
do $$
declare
  r record;
  v_try int;
begin
  for r in select c.foerderverein_id from public.foerderverein_einladungscodes c where char_length(c.code) = 12 loop
    for v_try in 1..5 loop
      begin
        update public.foerderverein_einladungscodes
           set code = public.edufy_fv_neuer_code(), erneuert_am = now()
         where foerderverein_id = r.foerderverein_id;
        exit;
      exception when unique_violation then
        null;
      end;
    end loop;
  end loop;
end;
$$;

alter table public.schulleitung_zustimmungen       enable row level security;
alter table public.pilotvereinbarungen             enable row level security;
alter table public.foerderverein_einladungscodes   enable row level security;
alter table public.foerderverein_beitrittsanfragen enable row level security;

revoke all on public.foerderverein_einladungen, public.schulleitung_zustimmungen,
              public.pilotvereinbarungen, public.foerderverein_einladungscodes,
              public.foerderverein_beitrittsanfragen
  from anon, authenticated;

-- Lesen nur ohne Token-Hash (Spaltenrechte); Schreiben ausschließlich über Funktionen
grant select (id, foerderverein_id, email, eingeladen_von, versand_status, erstellt_am,
              ablauf_am, angenommen_am, angenommen_von, zurueckgezogen_am)
  on public.foerderverein_einladungen to authenticated;
grant select (id, foerderverein_id, school_id, schulleitung_email, angefragt_von, angefragt_von_name,
              versand_status, angefragt_am, ablauf_am, ersetzt_am, entscheidung, entschieden_am,
              name, funktion, zeichnungsbefugnis_bestaetigt, kenntnis_beteiligung_bestaetigt,
              gremien_bestaetigt, schulkanaele_erlaubt, gremien_antwort, gremien_details,
              gremien_geklaert_am, bestaetigung_mail_am, widerruf_mail_am,
              text_version, widerrufen_am, widerruf_name)
  on public.schulleitung_zustimmungen to authenticated;
grant select on public.pilotvereinbarungen to authenticated;
grant select on public.foerderverein_einladungscodes to authenticated;

grant select, insert, update, delete on public.foerderverein_einladungen, public.schulleitung_zustimmungen,
  public.pilotvereinbarungen, public.foerderverein_einladungscodes, public.foerderverein_beitrittsanfragen
  to service_role;

drop policy if exists "fv_einladungen_select_eigener_verein" on public.foerderverein_einladungen;
create policy "fv_einladungen_select_eigener_verein" on public.foerderverein_einladungen
  for select to authenticated
  using (foerderverein_id = public.current_foerderverein_id());

drop policy if exists "schulleitung_zustimmungen_select_eigener_verein" on public.schulleitung_zustimmungen;
create policy "schulleitung_zustimmungen_select_eigener_verein" on public.schulleitung_zustimmungen
  for select to authenticated
  using (foerderverein_id = public.current_foerderverein_id());

drop policy if exists "pilotvereinbarungen_select_eigener_verein" on public.pilotvereinbarungen;
create policy "pilotvereinbarungen_select_eigener_verein" on public.pilotvereinbarungen
  for select to authenticated
  using (foerderverein_id = public.current_foerderverein_id());

drop policy if exists "fv_einladungscodes_select_eigener_verein" on public.foerderverein_einladungscodes;
create policy "fv_einladungscodes_select_eigener_verein" on public.foerderverein_einladungscodes
  for select to authenticated
  using (foerderverein_id = public.current_foerderverein_id());

-- Beitrittsanfragen: für Nutzer ausdrücklich gesperrt (nur Service-Role)
drop policy if exists "fv_beitrittsanfragen_kein_zugriff" on public.foerderverein_beitrittsanfragen;
create policy "fv_beitrittsanfragen_kein_zugriff" on public.foerderverein_beitrittsanfragen
  for all to anon, authenticated
  using (false) with check (false);

-- ---------------------------------------------------------------------
-- Interne Funktionen: Einladungscode, Statusübergänge
-- ---------------------------------------------------------------------
create or replace function public.edufy_fv_code_sicherstellen(p_verein uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_try  int;
begin
  select c.code into v_code from public.foerderverein_einladungscodes c where c.foerderverein_id = p_verein;
  if v_code is not null then
    return v_code;
  end if;
  for v_try in 1..5 loop
    begin
      insert into public.foerderverein_einladungscodes (foerderverein_id, code)
      values (p_verein, public.edufy_fv_neuer_code())
      on conflict (foerderverein_id) do nothing;
      exit;
    exception when unique_violation then
      null;   -- Code zufällig schon vergeben → neuer Versuch
    end;
  end loop;
  select c.code into v_code from public.foerderverein_einladungscodes c where c.foerderverein_id = p_verein;
  return v_code;
end;
$$;

-- Leitet den Status aus den Fakten ab (F-014):
--   gültige Zustimmung + offene Gremien           → gremien_in_klaerung
--   gültige Zustimmung + Pilotvereinbarung         → aktiv (Einladungscode wird angelegt)
--   gültige Zustimmung ohne Pilotvereinbarung      → zustimmung_liegt_vor
--   keine gültige Zustimmung (z. B. nach Widerruf) → zustimmung_liegt_vor/gremien_in_klaerung
--                                                    fallen auf registriert zurück
-- Nur in den Status registriert, wartet_auf_schulleitung, zustimmung_liegt_vor,
-- gremien_in_klaerung und pausiert/schulleitung_widerruf wird etwas geändert –
-- aktiv/beendet/sonstige Pausen bleiben unberührt. Rückgabe: neuer Status.
create or replace function public.edufy_fv_status_aktualisieren(p_verein uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_f      public.foerdervereine;
  v_z      public.schulleitung_zustimmungen;
  v_pilot  boolean;
  v_ziel   text;
begin
  select * into v_f from public.foerdervereine f where f.id = p_verein for update;
  if not found then
    return null;
  end if;
  if not (v_f.status in ('registriert', 'wartet_auf_schulleitung', 'zustimmung_liegt_vor', 'gremien_in_klaerung')
          or (v_f.status = 'pausiert' and v_f.status_grund = 'schulleitung_widerruf')) then
    return v_f.status;
  end if;
  select * into v_z from public.schulleitung_zustimmungen z
   where z.foerderverein_id = p_verein and z.entscheidung = 'zustimmung' and z.widerrufen_am is null
   limit 1;
  v_pilot := exists (select 1 from public.pilotvereinbarungen p
                     where p.foerderverein_id = p_verein and p.gekuendigt_am is null);
  if v_z.id is null then
    if v_f.status in ('zustimmung_liegt_vor', 'gremien_in_klaerung') then
      update public.foerdervereine
         set status = 'registriert', status_geaendert_am = now()
       where id = p_verein;
      return 'registriert';
    end if;
    return v_f.status;
  end if;
  if v_z.gremien_antwort in ('ja', 'weiss_nicht') and v_z.gremien_geklaert_am is null then
    v_ziel := 'gremien_in_klaerung';
  elsif v_pilot then
    v_ziel := 'aktiv';
  else
    v_ziel := 'zustimmung_liegt_vor';
  end if;
  if v_ziel is distinct from v_f.status then
    update public.foerdervereine
       set status = v_ziel, status_grund = null, status_geaendert_am = now()
     where id = p_verein;
  end if;
  if v_ziel = 'aktiv' then
    perform public.edufy_fv_code_sicherstellen(p_verein);
  end if;
  return v_ziel;
end;
$$;

-- Zustand einer Schulleitungs-Anfrage als Text
create or replace function public.edufy_fv_schulleitung_zustand(z public.schulleitung_zustimmungen)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when z.entscheidung = 'zustimmung' and z.widerrufen_am is not null then 'widerrufen'
    when z.entscheidung = 'zustimmung' then 'zugestimmt'
    when z.entscheidung = 'ablehnung' then 'abgelehnt'
    when z.ersetzt_am is not null then 'ersetzt'
    when z.ablauf_am <= now() then 'abgelaufen'
    when z.versand_status = 'fehlgeschlagen' then 'versand_fehlgeschlagen'
    else 'offen' end;
$$;

create or replace function public.edufy_fv_einladung_zustand(e public.foerderverein_einladungen)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when e.angenommen_am is not null then 'angenommen'
    when e.zurueckgezogen_am is not null then 'zurueckgezogen'
    when e.ablauf_am <= now() then 'abgelaufen'
    when e.versand_status = 'fehlgeschlagen' then 'versand_fehlgeschlagen'
    else 'offen' end;
$$;

-- ---------------------------------------------------------------------
-- RPC: get_my_foerderverein – alles für das Dashboard in einem Aufruf (F-012)
-- Rückgabe null, wenn das Konto keinem Verein zugeordnet ist.
-- Andere Ansprechpersonen: nur Name, Funktion, E-Mail (keine Telefonnummer).
-- ---------------------------------------------------------------------
create or replace function public.get_my_foerderverein()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_p     public.foerderverein_profiles;
  v_f     public.foerdervereine;
  v_s     public.schools;
  v_z     public.schulleitung_zustimmungen;
  v_pilot public.pilotvereinbarungen;
  v_code  text;
  v_res   jsonb;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  select * into v_p from public.foerderverein_profiles p where p.id = v_uid;
  if not found then
    return null;
  end if;
  select * into v_f from public.foerdervereine f where f.id = v_p.foerderverein_id;
  select * into v_s from public.schools s where s.id = v_f.school_id;

  -- maßgebliche Schulleitungs-Anfrage: gültige Zustimmung, sonst die neueste
  select * into v_z from public.schulleitung_zustimmungen z
   where z.foerderverein_id = v_f.id
   order by (z.entscheidung = 'zustimmung' and z.widerrufen_am is null) desc, z.angefragt_am desc
   limit 1;

  select * into v_pilot from public.pilotvereinbarungen p
   where p.foerderverein_id = v_f.id
   order by (p.gekuendigt_am is null) desc, p.angenommen_am desc
   limit 1;

  if v_f.status = 'aktiv' then
    select c.code into v_code from public.foerderverein_einladungscodes c where c.foerderverein_id = v_f.id;
  end if;

  v_res := jsonb_build_object(
    'verein', jsonb_build_object(
      'id', v_f.id,
      'vereinsname', v_f.vereinsname,
      'vereinsregister_nr', v_f.vereinsregister_nr,
      'registergericht', v_f.registergericht,
      'gemeinnuetzig', v_f.gemeinnuetzig,
      'status', v_f.status,
      'status_grund', v_f.status_grund,
      'registriert_am', v_f.created_at),
    'schule', jsonb_build_object(
      'id', v_s.id,
      'name', v_s.name,
      'schulform', v_s.schulform,
      'strasse', v_s.strasse,
      'plz', v_s.plz,
      'ort', v_s.ort,
      'bundesland', v_s.bundesland),
    'ich', jsonb_build_object(
      'vorname', v_p.vorname,
      'nachname', v_p.nachname,
      'funktion', v_p.funktion,
      'telefon', v_p.telefon,
      'email', v_p.email),
    'ansprechpersonen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'vorname', p.vorname, 'nachname', p.nachname, 'funktion', p.funktion,
               'email', p.email, 'ich', p.id = v_uid, 'seit', p.created_at)
             order by p.created_at)
        from public.foerderverein_profiles p where p.foerderverein_id = v_f.id), '[]'::jsonb),
    'einladungen', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'email', e.email, 'erstellt_am', e.erstellt_am, 'ablauf_am', e.ablauf_am,
               'zustand', public.edufy_fv_einladung_zustand(e))
             order by e.erstellt_am desc)
        from public.foerderverein_einladungen e
       where e.foerderverein_id = v_f.id and e.angenommen_am is null and e.zurueckgezogen_am is null
         and e.ablauf_am > now() - interval '30 days'), '[]'::jsonb),
    'schulleitung', case when v_z.id is null then null else jsonb_build_object(
      'zustand', public.edufy_fv_schulleitung_zustand(v_z),
      'email', v_z.schulleitung_email,
      'angefragt_am', v_z.angefragt_am,
      'ablauf_am', v_z.ablauf_am,
      'entschieden_am', v_z.entschieden_am,
      'name', v_z.name,
      'funktion', v_z.funktion,
      'schulkanaele_erlaubt', v_z.schulkanaele_erlaubt,
      'gremien_antwort', v_z.gremien_antwort,
      'gremien_details', v_z.gremien_details,
      'gremien_geklaert_am', v_z.gremien_geklaert_am,
      'widerrufen_am', v_z.widerrufen_am) end,
    'pilot', case when v_pilot.id is null then null else jsonb_build_object(
      'version', v_pilot.version,
      'angenommen_am', v_pilot.angenommen_am,
      'angenommen_name', v_pilot.angenommen_name,
      'gekuendigt_am', v_pilot.gekuendigt_am,
      'gekuendigt_name', v_pilot.gekuendigt_name) end,
    'pilot_version_aktuell', public.edufy_fv_textversion('pilot'),
    'schulleitung_version_aktuell', public.edufy_fv_textversion('schulleitung'),
    'einladungscode', v_code);
  return v_res;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: Pilotvereinbarung annehmen / kündigen (Dashboard)
-- ---------------------------------------------------------------------
create or replace function public.fv_pilot_annehmen(p_version text, p_vertretung_bestaetigt boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_p   public.foerderverein_profiles;
  v_f   public.foerdervereine;
begin
  if v_uid is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  select * into v_p from public.foerderverein_profiles p where p.id = v_uid;
  if not found then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_p.foerderverein_id for update;
  if exists (select 1 from public.pilotvereinbarungen p
             where p.foerderverein_id = v_f.id and p.gekuendigt_am is null) then
    return jsonb_build_object('status', 'bereits_angenommen', 'verein_status', v_f.status);
  end if;
  if v_f.status = 'beendet' then raise exception 'EDUFY:VEREIN_BEENDET'; end if;
  if v_f.status = 'pausiert' and v_f.status_grund is distinct from 'schulleitung_widerruf' then
    raise exception 'EDUFY:VEREIN_PAUSIERT';
  end if;
  if p_version is distinct from public.edufy_fv_textversion('pilot') then
    raise exception 'EDUFY:TEXT_VERALTET';
  end if;
  if p_vertretung_bestaetigt is distinct from true then
    raise exception 'EDUFY:VERTRETUNG_FEHLT';
  end if;
  insert into public.pilotvereinbarungen (foerderverein_id, version, angenommen_von, angenommen_name,
                                          angenommen_funktion, angenommen_email, vertretung_bestaetigt)
  values (v_f.id, p_version, v_uid, v_p.vorname || ' ' || v_p.nachname,
          v_p.funktion, v_p.email, true);
  return jsonb_build_object('status', 'angenommen',
                            'verein_status', public.edufy_fv_status_aktualisieren(v_f.id));
end;
$$;

create or replace function public.fv_pilot_kuendigen(p_bestaetigt boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_p   public.foerderverein_profiles;
  v_f   public.foerdervereine;
begin
  if v_uid is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if p_bestaetigt is distinct from true then raise exception 'EDUFY:BESTAETIGUNG_FEHLT'; end if;
  select * into v_p from public.foerderverein_profiles p where p.id = v_uid;
  if not found then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_p.foerderverein_id for update;
  update public.pilotvereinbarungen
     set gekuendigt_am = now(), gekuendigt_von = v_uid, gekuendigt_name = v_p.vorname || ' ' || v_p.nachname
   where foerderverein_id = v_f.id and gekuendigt_am is null;
  if not found then raise exception 'EDUFY:KEINE_PILOTVEREINBARUNG'; end if;
  if v_f.status in ('aktiv', 'pausiert') then
    update public.foerdervereine
       set status = 'beendet', status_grund = 'pilot_gekuendigt', status_geaendert_am = now()
     where id = v_f.id;
    return jsonb_build_object('status', 'gekuendigt', 'verein_status', 'beendet');
  end if;
  return jsonb_build_object('status', 'gekuendigt', 'verein_status', v_f.status);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: Einladungen verwalten (Dashboard)
-- ---------------------------------------------------------------------
create or replace function public.fv_einladung_zurueckziehen(p_einladung_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verein uuid := public.current_foerderverein_id();
begin
  if auth.uid() is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if v_verein is null then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  update public.foerderverein_einladungen
     set zurueckgezogen_am = now()
   where id = p_einladung_id and foerderverein_id = v_verein
     and angenommen_am is null and zurueckgezogen_am is null;
  if not found then raise exception 'EDUFY:EINLADUNG_UNBEKANNT'; end if;
  return jsonb_build_object('status', 'zurueckgezogen');
end;
$$;

create or replace function public.fv_einladungscode_erneuern()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verein uuid := public.current_foerderverein_id();
  v_status text;
  v_try    int;
  v_code   text;
begin
  if auth.uid() is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if v_verein is null then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  select f.status into v_status from public.foerdervereine f where f.id = v_verein;
  if v_status <> 'aktiv' then raise exception 'EDUFY:VEREIN_NICHT_AKTIV'; end if;
  perform public.edufy_fv_code_sicherstellen(v_verein);
  for v_try in 1..5 loop
    begin
      v_code := public.edufy_fv_neuer_code();
      update public.foerderverein_einladungscodes
         set code = v_code, erneuert_am = now()
       where foerderverein_id = v_verein;
      return jsonb_build_object('status', 'erneuert', 'code', v_code);
    exception when unique_violation then
      null;
    end;
  end loop;
  raise exception 'EDUFY:INTERN';
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: Konto bzw. Verein löschen (Dashboard, mit Bestätigung)
-- * Weitere Ansprechpersonen vorhanden → nur das eigene Konto wird gelöscht.
-- * Letzte Ansprechperson, nie Pilotvereinbarung/Provision → Verein, Anfragen,
--   Einladungen, Code und (falls von niemandem sonst verwendet) die Schule
--   werden gelöscht, danach das Konto.
-- * Sonst EDUFY:NUR_PER_SUPPORT (Nachweise/Verträge) → Seite bietet E-Mail an.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_foerderverein_account(p_bestaetigt boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_p       public.foerderverein_profiles;
  v_school  uuid;
  v_andere  int;
begin
  if v_uid is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if p_bestaetigt is distinct from true then raise exception 'EDUFY:BESTAETIGUNG_FEHLT'; end if;
  select * into v_p from public.foerderverein_profiles p where p.id = v_uid;
  if not found then
    -- Konto ohne Verein (z. B. Registrierung nicht abgeschlossen): nur Förderverein-Konten
    if exists (select 1 from auth.users u
               where u.id = v_uid and u.raw_user_meta_data ->> 'rolle' = 'foerderverein') then
      delete from auth.users u where u.id = v_uid;
      return jsonb_build_object('status', 'konto_geloescht');
    end if;
    raise exception 'EDUFY:NICHT_IM_VEREIN';
  end if;

  perform 1 from public.foerdervereine f where f.id = v_p.foerderverein_id for update;
  select count(*) into v_andere from public.foerderverein_profiles p
   where p.foerderverein_id = v_p.foerderverein_id and p.id <> v_uid;

  if v_andere > 0 then
    delete from auth.users u where u.id = v_uid;   -- Profil folgt per on delete cascade
    return jsonb_build_object('status', 'konto_geloescht');
  end if;

  if exists (select 1 from public.pilotvereinbarungen p where p.foerderverein_id = v_p.foerderverein_id)
     or exists (select 1 from public.provisions pr where pr.foerderverein_id = v_p.foerderverein_id) then
    raise exception 'EDUFY:NUR_PER_SUPPORT';
  end if;

  select f.school_id into v_school from public.foerdervereine f where f.id = v_p.foerderverein_id;
  delete from public.foerdervereine f where f.id = v_p.foerderverein_id;   -- Profile, Einladungen, Anfragen, Code: cascade
  begin
    delete from public.schools s where s.id = v_school;
  exception when foreign_key_violation then
    null;   -- Schule wird noch anderweitig verwendet (z. B. Unternehmensbereich) → bleibt
  end;
  delete from auth.users u where u.id = v_uid;
  return jsonb_build_object('status', 'verein_geloescht');
end;
$$;

-- ---------------------------------------------------------------------
-- Ansprechperson einladen (F-003) – Edge Function (Service-Role)
-- Rate-Limit: höchstens 5 Einladungen je Verein in 24 h, höchstens 10 offene.
-- ---------------------------------------------------------------------
create or replace function public.fv_einladung_vorbereiten(
  p_user_id uuid, p_email text, p_token_hash text, p_mail_version text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p      public.foerderverein_profiles;
  v_f      public.foerdervereine;
  v_s      public.schools;
  v_email  text := lower(btrim(coalesce(p_email, '')));
  v_id     uuid;
  v_ablauf timestamptz := now() + interval '14 days';
begin
  select * into v_p from public.foerderverein_profiles p where p.id = p_user_id;
  if not found then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_p.foerderverein_id for update;
  if v_f.status = 'beendet' then raise exception 'EDUFY:VEREIN_BEENDET'; end if;
  if coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$' then raise exception 'EDUFY:UNGUELTIGER_HASH'; end if;
  if not public.edufy_fv_email_gueltig(v_email) then raise exception 'EDUFY:EMAIL_UNGUELTIG'; end if;
  if exists (select 1 from public.foerderverein_profiles p
             where p.foerderverein_id = v_f.id and lower(p.email) = v_email) then
    raise exception 'EDUFY:BEREITS_ANSPRECHPERSON';
  end if;
  if (select count(*) from public.foerderverein_einladungen e
      where e.foerderverein_id = v_f.id and e.erstellt_am > now() - interval '24 hours') >= 5
     or (select count(*) from public.foerderverein_einladungen e
         where e.foerderverein_id = v_f.id and e.angenommen_am is null
           and e.zurueckgezogen_am is null and e.ablauf_am > now()) >= 10 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;
  select * into v_s from public.schools s where s.id = v_f.school_id;

  insert into public.foerderverein_einladungen (foerderverein_id, email, token_hash, eingeladen_von,
                                               mail_version, ablauf_am)
  values (v_f.id, v_email, p_token_hash, p_user_id, left(coalesce(p_mail_version, 'unbekannt'), 80), v_ablauf)
  returning id into v_id;

  return jsonb_build_object(
    'id', v_id, 'email', v_email, 'ablauf_am', v_ablauf,
    'vereinsname', v_f.vereinsname, 'schulname', v_s.name, 'ort', v_s.ort,
    'einladender_name', v_p.vorname || ' ' || v_p.nachname);
end;
$$;

-- ---------------------------------------------------------------------
-- Schulleitung anfragen (F-006) – Edge Function (Service-Role)
-- Link 30 Tage gültig. Rate-Limit: 3 Anfragen je Verein in 24 h.
-- Die Adresse darf nicht die einer eigenen Ansprechperson sein.
-- ---------------------------------------------------------------------
create or replace function public.fv_schulleitung_anfrage_vorbereiten(
  p_user_id uuid, p_email text, p_token_hash text, p_mail_version text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p      public.foerderverein_profiles;
  v_f      public.foerdervereine;
  v_s      public.schools;
  v_email  text := lower(btrim(coalesce(p_email, '')));
  v_id     uuid;
  v_ablauf timestamptz := now() + interval '30 days';
begin
  select * into v_p from public.foerderverein_profiles p where p.id = p_user_id;
  if not found then raise exception 'EDUFY:NICHT_IM_VEREIN'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_p.foerderverein_id for update;
  if v_f.status = 'beendet' then raise exception 'EDUFY:VEREIN_BEENDET'; end if;
  if v_f.status = 'pausiert' and v_f.status_grund is distinct from 'schulleitung_widerruf' then
    raise exception 'EDUFY:VEREIN_PAUSIERT';
  end if;
  if exists (select 1 from public.schulleitung_zustimmungen z
             where z.foerderverein_id = v_f.id and z.entscheidung = 'zustimmung' and z.widerrufen_am is null) then
    raise exception 'EDUFY:BEREITS_ZUGESTIMMT';
  end if;
  if coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$' then raise exception 'EDUFY:UNGUELTIGER_HASH'; end if;
  if not public.edufy_fv_email_gueltig(v_email) then raise exception 'EDUFY:EMAIL_UNGUELTIG'; end if;
  if exists (select 1 from public.foerderverein_profiles p
             where p.foerderverein_id = v_f.id and lower(p.email) = v_email) then
    raise exception 'EDUFY:SCHULLEITUNG_EMAIL_EIGEN';
  end if;
  if (select count(*) from public.schulleitung_zustimmungen z
      where z.foerderverein_id = v_f.id and z.angefragt_am > now() - interval '24 hours') >= 3 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;
  select * into v_s from public.schools s where s.id = v_f.school_id;

  insert into public.schulleitung_zustimmungen (foerderverein_id, school_id, schulleitung_email, token_hash,
                                               angefragt_von, angefragt_von_name, mail_version, ablauf_am)
  values (v_f.id, v_f.school_id, v_email, p_token_hash, p_user_id, v_p.vorname || ' ' || v_p.nachname,
          left(coalesce(p_mail_version, 'unbekannt'), 80), v_ablauf)
  returning id into v_id;

  return jsonb_build_object(
    'id', v_id, 'email', v_email, 'ablauf_am', v_ablauf,
    'vereinsname', v_f.vereinsname, 'schulname', v_s.name, 'ort', v_s.ort,
    'bundesland', v_s.bundesland, 'anfragender_name', v_p.vorname || ' ' || v_p.nachname,
    'anfragende_funktion', v_p.funktion);
end;
$$;

-- ---------------------------------------------------------------------
-- „Ansprechperson um Einladung bitten“ (F-003) – Edge Function (Service-Role)
-- Die anfragende Person erfährt KEINE Daten des Vereins; die Adressen der
-- Ansprechpersonen gehen nur an die Edge Function (für den Versand).
-- Rate-Limit: je Verein 3 und je anfragender Adresse 3 Anfragen in 24 h.
-- ---------------------------------------------------------------------
create or replace function public.fv_beitritt_anfrage_vorbereiten(
  p_schulname text, p_plz text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name   text := btrim(coalesce(p_schulname, ''));
  v_plz    text := btrim(coalesce(p_plz, ''));
  v_email  text := lower(btrim(coalesce(p_email, '')));
  v_hash   text;
  v_f      public.foerdervereine;
  v_s      public.schools;
  v_id     uuid;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 200 or v_plz !~ '^[0-9]{5}$' then
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  if not public.edufy_fv_email_gueltig(v_email) then raise exception 'EDUFY:EMAIL_UNGUELTIG'; end if;
  v_hash := public.edufy_fv_token_hash(v_email);

  if (select count(*) from public.foerderverein_beitrittsanfragen b
      where b.email_hash = v_hash and b.erstellt_am > now() - interval '24 hours') >= 3 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;

  select f.* into v_f
    from public.schools s join public.foerdervereine f on f.school_id = s.id
   where s.plz = v_plz and public.edufy_schule_passt(v_name, s.name, s.ort)
   order by f.created_at limit 1;
  if v_f.id is null or v_f.status = 'beendet' then
    return jsonb_build_object('gefunden', false);
  end if;
  if exists (select 1 from public.foerderverein_profiles p
             where p.foerderverein_id = v_f.id and lower(p.email) = v_email) then
    return jsonb_build_object('gefunden', false, 'bereits_ansprechperson', true);
  end if;
  if (select count(*) from public.foerderverein_beitrittsanfragen b
      where b.foerderverein_id = v_f.id and b.erstellt_am > now() - interval '24 hours') >= 3 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;
  select * into v_s from public.schools s where s.id = v_f.school_id;

  insert into public.foerderverein_beitrittsanfragen (foerderverein_id, email_hash)
  values (v_f.id, v_hash) returning id into v_id;

  return jsonb_build_object(
    'gefunden', true, 'id', v_id,
    'vereinsname', v_f.vereinsname, 'schulname', v_s.name, 'ort', v_s.ort,
    'empfaenger', coalesce((select jsonb_agg(p.email order by p.created_at)
                              from public.foerderverein_profiles p
                             where p.foerderverein_id = v_f.id), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------
-- Versandergebnis (Edge Function). Erst bei erfolgreichem Versand werden
-- ältere offene Anfragen/Einladungen ersetzt und der Status gesetzt.
-- ---------------------------------------------------------------------
create or replace function public.fv_mail_ergebnis(p_art text, p_id uuid, p_erfolg boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text := case when p_erfolg then 'versendet' else 'fehlgeschlagen' end;
  v_z      public.schulleitung_zustimmungen;
  v_e      public.foerderverein_einladungen;
begin
  if p_art = 'schulleitung' then
    update public.schulleitung_zustimmungen set versand_status = v_status where id = p_id
    returning * into v_z;
    if v_z.id is null then raise exception 'EDUFY:UNGUELTIGE_ANFRAGE'; end if;
    if p_erfolg then
      update public.schulleitung_zustimmungen
         set ersetzt_am = now()
       where foerderverein_id = v_z.foerderverein_id and id <> v_z.id
         and entscheidung is null and ersetzt_am is null;
      update public.foerdervereine
         set status = 'wartet_auf_schulleitung', status_grund = 'schulleitung_angefragt', status_geaendert_am = now()
       where id = v_z.foerderverein_id
         and (status = 'registriert' or (status = 'pausiert' and status_grund = 'schulleitung_widerruf'));
    end if;
  elsif p_art = 'einladung' then
    update public.foerderverein_einladungen set versand_status = v_status where id = p_id
    returning * into v_e;
    if v_e.id is null then raise exception 'EDUFY:UNGUELTIGE_ANFRAGE'; end if;
    if p_erfolg then
      -- ältere offene Einladungen an dieselbe Adresse gelten als ersetzt
      update public.foerderverein_einladungen
         set zurueckgezogen_am = now()
       where foerderverein_id = v_e.foerderverein_id and id <> v_e.id and email = v_e.email
         and angenommen_am is null and zurueckgezogen_am is null;
    end if;
  elsif p_art = 'beitritt' then
    update public.foerderverein_beitrittsanfragen set versand_status = v_status where id = p_id;
  elsif p_art in ('schulleitung_bestaetigung', 'schulleitung_widerruf') then
    -- F-014: Bestätigungsmail an die Schulleitung. Der Zeitpunkt wurde beim Vorbereiten
    -- schon gesetzt (verhindert doppelte Mails); bei Fehlschlag wieder freigeben.
    if not p_erfolg then
      if p_art = 'schulleitung_bestaetigung' then
        update public.schulleitung_zustimmungen set bestaetigung_mail_am = null where id = p_id;
      else
        update public.schulleitung_zustimmungen set widerruf_mail_am = null where id = p_id;
      end if;
    end if;
  else
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------
-- F-014: Bestätigungsmail an die Schulleitung nach Entscheidung bzw. Widerruf
-- (Nachweis für die Akte). Aufruf nur durch die Edge Function (Service-Role),
-- ausgelöst von schulleitung-zustimmung.html mit dem Token (nur der Hash kommt
-- hier an). Höchstens EINE Mail je Entscheidung und je Widerruf: Der Zeitpunkt
-- wird sofort gesetzt; fv_mail_ergebnis gibt ihn bei Fehlschlag wieder frei.
-- Rückgabe {senden:false} wenn schon verschickt.
-- ---------------------------------------------------------------------
create or replace function public.fv_schulleitung_bestaetigung_vorbereiten(p_token_hash text, p_art text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_z public.schulleitung_zustimmungen;
  v_f public.foerdervereine;
  v_s public.schools;
begin
  if coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$' then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  if p_art is null or p_art not in ('entscheidung', 'widerruf') then raise exception 'EDUFY:UNGUELTIGE_ANFRAGE'; end if;
  select * into v_z from public.schulleitung_zustimmungen z where z.token_hash = p_token_hash for update;
  if not found then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  if p_art = 'entscheidung' then
    if v_z.entscheidung is null then raise exception 'EDUFY:NOCH_NICHT_ENTSCHIEDEN'; end if;
    if v_z.bestaetigung_mail_am is not null then
      return jsonb_build_object('senden', false);
    end if;
    update public.schulleitung_zustimmungen set bestaetigung_mail_am = now() where id = v_z.id;
  else
    if v_z.widerrufen_am is null then raise exception 'EDUFY:NOCH_NICHT_ENTSCHIEDEN'; end if;
    if v_z.widerruf_mail_am is not null then
      return jsonb_build_object('senden', false);
    end if;
    update public.schulleitung_zustimmungen set widerruf_mail_am = now() where id = v_z.id;
  end if;
  select * into v_f from public.foerdervereine f where f.id = v_z.foerderverein_id;
  select * into v_s from public.schools s where s.id = v_z.school_id;
  return jsonb_build_object(
    'senden', true,
    'id', v_z.id,
    'art', p_art,
    'email', v_z.schulleitung_email,
    'entscheidung', v_z.entscheidung,
    'entschieden_am', v_z.entschieden_am,
    'name', v_z.name,
    'funktion', v_z.funktion,
    'gremien_antwort', v_z.gremien_antwort,
    'gremien_details', v_z.gremien_details,
    'schulkanaele_erlaubt', v_z.schulkanaele_erlaubt,
    'text_version', v_z.text_version,
    'widerrufen_am', v_z.widerrufen_am,
    'widerruf_name', v_z.widerruf_name,
    'vereinsname', v_f.vereinsname,
    'schulname', v_s.name,
    'ort', v_s.ort,
    'bundesland', v_s.bundesland);
end;
$$;

-- ---------------------------------------------------------------------
-- F-014: Gremien geklärt – NUR Edufy (service_role, z. B. SQL-Editor):
--   select public.fv_admin_gremien_geklaert('<zustimmung-id>', 'Schulkonferenz 12.01. zugestimmt');
-- Setzt gremien_geklaert_am und berechnet den Vereinsstatus neu
-- (gremien_in_klaerung → zustimmung_liegt_vor bzw. aktiv). Idempotent.
-- Muster B.6 Infoschreiben: „Der Verein wird erst tätig, wenn Edufy die Erledigung bestätigt hat.“
-- ---------------------------------------------------------------------
create or replace function public.fv_admin_gremien_geklaert(p_zustimmung_id uuid, p_notiz text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_z     public.schulleitung_zustimmungen;
  v_notiz text := nullif(btrim(coalesce(p_notiz, '')), '');
begin
  if v_notiz is null or char_length(v_notiz) > 500 then raise exception 'EDUFY:PFLICHTFELD'; end if;
  select * into v_z from public.schulleitung_zustimmungen z where z.id = p_zustimmung_id for update;
  if not found then raise exception 'EDUFY:UNGUELTIGE_ANFRAGE'; end if;
  if v_z.entscheidung is distinct from 'zustimmung' or v_z.widerrufen_am is not null then
    raise exception 'EDUFY:KEINE_ZUSTIMMUNG';
  end if;
  if v_z.gremien_geklaert_am is null then
    update public.schulleitung_zustimmungen
       set gremien_geklaert_am = now(), gremien_geklaert_notiz = v_notiz
     where id = v_z.id;
  end if;
  return jsonb_build_object('ok', true,
                            'verein_status', public.edufy_fv_status_aktualisieren(v_z.foerderverein_id));
end;
$$;

-- ---------------------------------------------------------------------
-- Einladung ansehen (anon, mit Token) und annehmen (angemeldet) – F-003
-- ---------------------------------------------------------------------
create or replace function public.fv_einladung_info(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_e  public.foerderverein_einladungen;
  v_f  public.foerdervereine;
  v_s  public.schools;
  v_von text;
  v_zustand text;
begin
  if char_length(coalesce(p_token, '')) not between 20 and 200 then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  select * into v_e from public.foerderverein_einladungen e
   where e.token_hash = public.edufy_fv_token_hash(p_token);
  if not found then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  v_zustand := public.edufy_fv_einladung_zustand(v_e);
  if v_zustand = 'versand_fehlgeschlagen' then v_zustand := 'offen'; end if;
  if v_zustand = 'zurueckgezogen' then
    return jsonb_build_object('zustand', v_zustand);
  end if;
  select * into v_f from public.foerdervereine f where f.id = v_e.foerderverein_id;
  select * into v_s from public.schools s where s.id = v_f.school_id;
  select p.vorname into v_von from public.foerderverein_profiles p where p.id = v_e.eingeladen_von;
  if v_f.status = 'beendet' then
    return jsonb_build_object('zustand', 'verein_beendet');
  end if;
  return jsonb_build_object(
    'zustand', v_zustand,
    'vereinsname', v_f.vereinsname,
    'schulname', v_s.name,
    'ort', v_s.ort,
    'eingeladen_von', v_von,
    'email_maskiert', public.edufy_fv_email_maskieren(v_e.email),
    -- F-014: volle Adresse nur bei offener Einladung zum Vorausfüllen des Formulars.
    -- Wer das Token (256 Bit, nur per Mail an genau diese Adresse verschickt) hat,
    -- kennt die Adresse ohnehin; die Annahme prüft sie zusätzlich gegen das Konto.
    'email', case when v_zustand = 'offen' then v_e.email end,
    'ablauf_am', v_e.ablauf_am);
end;
$$;

create or replace function public.fv_einladung_annehmen(
  p_token text, p_vorname text, p_nachname text, p_funktion text, p_telefon text,
  p_vertretung_bestaetigt boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_email    text;
  v_e        public.foerderverein_einladungen;
  v_f        public.foerdervereine;
  v_eigen    uuid;
  v_vorname  text := btrim(coalesce(p_vorname, ''));
  v_nachname text := btrim(coalesce(p_nachname, ''));
  v_telefon  text := nullif(btrim(coalesce(p_telefon, '')), '');
begin
  if v_uid is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if char_length(coalesce(p_token, '')) not between 20 and 200 then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  select * into v_e from public.foerderverein_einladungen e
   where e.token_hash = public.edufy_fv_token_hash(p_token) for update;
  if not found then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;

  select p.foerderverein_id into v_eigen from public.foerderverein_profiles p where p.id = v_uid;
  if v_eigen is not null then
    if v_eigen = v_e.foerderverein_id then
      if v_e.angenommen_am is null then
        update public.foerderverein_einladungen set angenommen_am = now(), angenommen_von = v_uid where id = v_e.id;
      end if;
      return jsonb_build_object('status', 'bereits_ansprechperson', 'foerderverein_id', v_eigen);
    end if;
    raise exception 'EDUFY:BEREITS_IN_VEREIN';
  end if;

  if v_e.angenommen_am is not null then raise exception 'EDUFY:EINLADUNG_ANGENOMMEN'; end if;
  if v_e.zurueckgezogen_am is not null then raise exception 'EDUFY:EINLADUNG_ZURUECKGEZOGEN'; end if;
  if v_e.ablauf_am <= now() then raise exception 'EDUFY:EINLADUNG_ABGELAUFEN'; end if;

  select f.* into v_f from public.foerdervereine f where f.id = v_e.foerderverein_id;
  if v_f.status = 'beendet' then raise exception 'EDUFY:VEREIN_BEENDET'; end if;

  select lower(u.email) into v_email from auth.users u where u.id = v_uid;
  if v_email is null then raise exception 'EDUFY:NICHT_ANGEMELDET'; end if;
  if v_email <> v_e.email then raise exception 'EDUFY:EMAIL_PASST_NICHT'; end if;

  if char_length(v_vorname) < 1 or char_length(v_nachname) < 1
     or char_length(v_vorname) > 100 or char_length(v_nachname) > 100
     or char_length(coalesce(v_telefon, '')) > 40 then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if p_funktion is null or p_funktion not in ('vorsitz', 'stellv_vorsitz', 'kassenwart',
       'schriftfuehrung', 'beisitz', 'sonstiges') then
    raise exception 'EDUFY:UNGUELTIGE_FUNKTION';
  end if;
  if p_vertretung_bestaetigt is distinct from true then raise exception 'EDUFY:VERTRETUNG_FEHLT'; end if;

  insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion, email,
                                             telefon, vertretung_bestaetigt, datenschutzhinweis_am,
                                             hinzugefuegt_ueber, eingeladen_von)
  values (v_uid, v_e.foerderverein_id, v_vorname, v_nachname, p_funktion, v_email,
          v_telefon, true, now(), 'einladung', v_e.eingeladen_von);
  update public.foerderverein_einladungen set angenommen_am = now(), angenommen_von = v_uid where id = v_e.id;

  return jsonb_build_object('status', 'angenommen', 'foerderverein_id', v_e.foerderverein_id,
                            'vereinsname', v_f.vereinsname);
end;
$$;

-- ---------------------------------------------------------------------
-- Schulleitung: Anfrage ansehen, entscheiden, widerrufen (anon, mit Token) – F-006
-- ---------------------------------------------------------------------
create or replace function public.fv_schulleitung_info(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_z  public.schulleitung_zustimmungen;
  v_f  public.foerdervereine;
  v_s  public.schools;
  v_funktion text;
  v_zustand text;
begin
  if char_length(coalesce(p_token, '')) not between 20 and 200 then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  select * into v_z from public.schulleitung_zustimmungen z
   where z.token_hash = public.edufy_fv_token_hash(p_token);
  if not found then
    return jsonb_build_object('zustand', 'ungueltig');
  end if;
  v_zustand := public.edufy_fv_schulleitung_zustand(v_z);
  if v_zustand = 'versand_fehlgeschlagen' then v_zustand := 'offen'; end if;
  if v_zustand = 'ersetzt' then
    return jsonb_build_object('zustand', v_zustand);
  end if;
  select * into v_f from public.foerdervereine f where f.id = v_z.foerderverein_id;
  select * into v_s from public.schools s where s.id = v_z.school_id;
  -- Funktion der anfragenden Person im Verein (nur solange sie Ansprechperson ist)
  select p.funktion into v_funktion from public.foerderverein_profiles p
   where p.id = v_z.angefragt_von and p.foerderverein_id = v_z.foerderverein_id;
  if v_f.status = 'beendet' and v_zustand = 'offen' then
    v_zustand := 'verein_beendet';
  end if;
  return jsonb_build_object(
    'zustand', v_zustand,
    'schulname', v_s.name,
    'ort', v_s.ort,
    'bundesland', v_s.bundesland,
    'vereinsname', v_f.vereinsname,
    'angefragt_von', v_z.angefragt_von_name,
    'angefragt_von_funktion', v_funktion,
    'angefragt_am', v_z.angefragt_am,
    'ablauf_am', v_z.ablauf_am,
    'entschieden_am', v_z.entschieden_am,
    'name', v_z.name,
    'funktion', v_z.funktion,
    'kenntnis_beteiligung', v_z.kenntnis_beteiligung_bestaetigt,
    'gremien_antwort', v_z.gremien_antwort,
    'gremien_details', v_z.gremien_details,
    'gremien_geklaert_am', v_z.gremien_geklaert_am,
    'schulkanaele_erlaubt', v_z.schulkanaele_erlaubt,
    'widerrufen_am', v_z.widerrufen_am,
    'widerruf_name', v_z.widerruf_name,
    'bestaetigung_mail_am', v_z.bestaetigung_mail_am,
    'widerruf_mail_am', v_z.widerruf_mail_am,
    'entschieden_text_version', v_z.text_version,
    'text_version', public.edufy_fv_textversion('schulleitung'));
end;
$$;

-- F-014: Gremien-Checkbox (p_gremien boolean) ersetzt durch Abfrage p_gremien_antwort
-- ('ja' | 'nein' | 'weiss_nicht'); alte Signatur entfernen (Seite und SQL zusammen einspielen)
drop function if exists public.fv_schulleitung_entscheiden(text, text, text, text, boolean, boolean, boolean, text, boolean);

create or replace function public.fv_schulleitung_entscheiden(
  p_token text, p_entscheidung text, p_name text, p_funktion text,
  p_zeichnungsbefugnis boolean, p_kenntnis_beteiligung boolean,
  p_gremien_antwort text, p_gremien_details text,
  p_text_version text, p_schulkanaele boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_z       public.schulleitung_zustimmungen;
  v_f       public.foerdervereine;
  v_name    text := btrim(coalesce(p_name, ''));
  v_details text := nullif(btrim(coalesce(p_gremien_details, '')), '');
  v_neu     text;
begin
  if char_length(coalesce(p_token, '')) not between 20 and 200 then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  select * into v_z from public.schulleitung_zustimmungen z
   where z.token_hash = public.edufy_fv_token_hash(p_token) for update;
  if not found then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_z.foerderverein_id for update;

  if v_z.entscheidung is not null then raise exception 'EDUFY:BEREITS_ENTSCHIEDEN'; end if;
  if v_z.ersetzt_am is not null then raise exception 'EDUFY:TOKEN_ERSETZT'; end if;
  if v_z.ablauf_am <= now() then raise exception 'EDUFY:ABGELAUFEN'; end if;
  if v_f.status = 'beendet' then raise exception 'EDUFY:VEREIN_BEENDET'; end if;
  if p_entscheidung is null or p_entscheidung not in ('zustimmung', 'ablehnung') then
    raise exception 'EDUFY:UNGUELTIGE_ANFRAGE';
  end if;
  if p_text_version is distinct from public.edufy_fv_textversion('schulleitung') then
    raise exception 'EDUFY:TEXT_VERALTET';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 150 then raise exception 'EDUFY:PFLICHTFELD'; end if;
  if p_funktion is null or p_funktion not in ('schulleitung', 'stellv_schulleitung', 'sonstige_zeichnungsbefugt') then
    raise exception 'EDUFY:UNGUELTIGE_FUNKTION';
  end if;
  if p_zeichnungsbefugnis is distinct from true then raise exception 'EDUFY:ZEICHNUNGSBEFUGNIS_FEHLT'; end if;
  if p_entscheidung = 'zustimmung' then
    if p_kenntnis_beteiligung is distinct from true then raise exception 'EDUFY:BESTAETIGUNG_FEHLT'; end if;
    if p_gremien_antwort is null or p_gremien_antwort not in ('ja', 'nein', 'weiss_nicht') then
      raise exception 'EDUFY:GREMIEN_FEHLT';
    end if;
    if char_length(coalesce(v_details, '')) > 300 then raise exception 'EDUFY:PFLICHTFELD'; end if;
  end if;

  update public.schulleitung_zustimmungen
     set entscheidung = p_entscheidung, entschieden_am = now(), name = v_name, funktion = p_funktion,
         zeichnungsbefugnis_bestaetigt = true,
         kenntnis_beteiligung_bestaetigt = (p_entscheidung = 'zustimmung'),
         gremien_bestaetigt = null,
         gremien_antwort = case when p_entscheidung = 'zustimmung' then p_gremien_antwort end,
         gremien_details = case when p_entscheidung = 'zustimmung' and p_gremien_antwort = 'ja' then v_details end,
         schulkanaele_erlaubt = (p_entscheidung = 'zustimmung' and p_schulkanaele is true),
         text_version = p_text_version
   where id = v_z.id;

  -- andere offene Anfragen dieses Vereins sind damit erledigt
  update public.schulleitung_zustimmungen
     set ersetzt_am = now()
   where foerderverein_id = v_z.foerderverein_id and id <> v_z.id
     and entscheidung is null and ersetzt_am is null;

  if p_entscheidung = 'zustimmung' then
    v_neu := public.edufy_fv_status_aktualisieren(v_z.foerderverein_id);
  else
    if v_f.status = 'wartet_auf_schulleitung' then
      update public.foerdervereine
         set status = 'registriert', status_grund = 'schulleitung_abgelehnt', status_geaendert_am = now()
       where id = v_f.id;
      v_neu := 'registriert';
    else
      v_neu := v_f.status;
    end if;
  end if;
  return jsonb_build_object('zustand', case when p_entscheidung = 'zustimmung' then 'zugestimmt' else 'abgelehnt' end,
                            'verein_status', v_neu);
end;
$$;

create or replace function public.fv_schulleitung_widerrufen(p_token text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_z    public.schulleitung_zustimmungen;
  v_f    public.foerdervereine;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if char_length(coalesce(p_token, '')) not between 20 and 200 then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  select * into v_z from public.schulleitung_zustimmungen z
   where z.token_hash = public.edufy_fv_token_hash(p_token) for update;
  if not found then raise exception 'EDUFY:TOKEN_UNGUELTIG'; end if;
  if v_z.entscheidung is distinct from 'zustimmung' then raise exception 'EDUFY:KEINE_ZUSTIMMUNG'; end if;
  if v_z.widerrufen_am is not null then
    return jsonb_build_object('zustand', 'widerrufen');
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 150 then raise exception 'EDUFY:PFLICHTFELD'; end if;
  select * into v_f from public.foerdervereine f where f.id = v_z.foerderverein_id for update;

  update public.schulleitung_zustimmungen
     set widerrufen_am = now(), widerruf_name = v_name
   where id = v_z.id;

  if v_f.status = 'aktiv' then
    update public.foerdervereine
       set status = 'pausiert', status_grund = 'schulleitung_widerruf', status_geaendert_am = now()
     where id = v_f.id;
  elsif v_f.status in ('wartet_auf_schulleitung', 'zustimmung_liegt_vor', 'gremien_in_klaerung') then
    update public.foerdervereine
       set status = 'registriert', status_grund = 'schulleitung_widerruf', status_geaendert_am = now()
     where id = v_f.id;
  end if;
  return jsonb_build_object('zustand', 'widerrufen');
end;
$$;

-- ---------------------------------------------------------------------
-- Schüler-Einladung (F-002) – anon
-- fv_schueler_einladung_info(code): Schule zum Code, nur wenn der Verein aktiv ist.
-- fv_schule_kurzinfo(school_id): Name/Ort einer Schule mit aktivem Verein
--   (für registrierung-schueler.html#schule=<school_id>).
-- edufy_schule_einladbar(school_id): für spätere Prüfung in register_student
--   (nicht von außen aufrufbar; security-definer-Funktionen dürfen sie nutzen).
-- Es werden nur öffentliche Schulangaben (Name, Ort) zurückgegeben.
-- ---------------------------------------------------------------------
create or replace function public.edufy_schule_einladbar(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.foerdervereine f
                 where f.school_id = p_school_id and f.status = 'aktiv');
$$;

create or replace function public.fv_schueler_einladung_info(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_code text := public.edufy_fv_code_normalisieren(p_code);
  v_s    public.schools;
begin
  if v_code !~ '^([ACDEFHJKMNPQRTUVWXY34679]{8}|[a-z2-9]{12})$' then
    return jsonb_build_object('gueltig', false);
  end if;
  select s.* into v_s
    from public.foerderverein_einladungscodes c
    join public.foerdervereine f on f.id = c.foerderverein_id
    join public.schools s on s.id = f.school_id
   where c.code = v_code and f.status = 'aktiv';
  if v_s.id is null then
    return jsonb_build_object('gueltig', false);
  end if;
  return jsonb_build_object('gueltig', true, 'school_id', v_s.id, 'schulname', v_s.name, 'ort', v_s.ort);
end;
$$;

create or replace function public.fv_schule_kurzinfo(p_school_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_s public.schools;
begin
  select s.* into v_s from public.schools s
   where s.id = p_school_id and public.edufy_schule_einladbar(s.id);
  if v_s.id is null then
    return jsonb_build_object('gueltig', false);
  end if;
  return jsonb_build_object('gueltig', true, 'school_id', v_s.id, 'schulname', v_s.name, 'ort', v_s.ort);
end;
$$;

-- ---------------------------------------------------------------------
-- F-004: Aufräumen (nur Service-Role; Cron richtet Marcus ein, z. B. täglich)
--   select public.foerderverein_aufraeumen(true);   -- Probelauf: nur zählen
--   select public.foerderverein_aufraeumen();       -- ausführen
-- Fristen (DSB/Anwalt prüfen lassen):
--   * unbestätigte Förderverein-Konten (E-Mail nie bestätigt): 30 Tage nach Anlage
--   * bestätigte Förderverein-Konten ohne Verein (Registrierung nie abgeschlossen,
--     Dublette, Einladung nie angenommen): 30 Tage nach Anlage
--   * Registrierungs-/Einladungsdaten in den Konto-Metadaten bei vorhandenem Profil: sofort
--   * Ansprechperson-Einladungen (nicht offen): 30 Tage nach Ablauf/Annahme/Rückzug
--   * Schulleitungs-Anfragen ohne Entscheidung: 30 Tage nach Ablauf bzw. Ersetzung
--   * Ablehnungen der Schulleitung: 12 Monate nach der Entscheidung
--   * Zustimmungen (auch widerrufene): bleiben als Nachweis, solange der Verein besteht
--     (Frist nach Vereinsende klärt der Anwalt – ANWALT: Frage 1/6)
--   * Beitrittsanfragen (nur Hash, Rate-Limit): 30 Tage
--   * Status „wartet_auf_schulleitung“ ohne offene Anfrage und ohne Zustimmung → registriert
--   * Status „zustimmung_liegt_vor“/„gremien_in_klaerung“ ohne gültige Zustimmung → registriert
--     (Sicherheitsnetz; regulär erledigt das der Widerruf)
--   * Vereine ohne Ansprechperson (Konto im Supabase-Dashboard gelöscht), ohne
--     Pilotvereinbarung/Provision, älter als 30 Tage: Verein (+ ungenutzte Schule) löschen;
--     mit Pilotvereinbarung nur zählen (manuell prüfen)
-- ---------------------------------------------------------------------
create or replace function public.foerderverein_aufraeumen(p_probelauf boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_frist        interval := interval '30 days';
  v_unbestaetigt int := 0;
  v_ohne_verein  int := 0;
  v_metadaten    int := 0;
  v_einladungen  int := 0;
  v_anfragen     int := 0;
  v_ablehnungen  int := 0;
  v_beitritte    int := 0;
  v_status       int := 0;
  v_verwaist     int := 0;
  v_verwaist_mit int := 0;
  v_schueler     boolean := to_regclass('public.student_profiles') is not null;
  v_ids          uuid[];
  r              record;
begin
  -- 1) Unbestätigte Förderverein-Konten
  select coalesce(array_agg(u.id), '{}') into v_ids from auth.users u
   where u.raw_user_meta_data ->> 'rolle' = 'foerderverein'
     and u.email_confirmed_at is null
     and u.created_at < now() - v_frist
     and not exists (select 1 from public.foerderverein_profiles p where p.id = u.id);
  if v_schueler then
    -- Sicherheitsnetz: niemals Konten mit Schülerprofil löschen
    execute 'select coalesce(array_agg(x), ''{}'') from unnest($1) as x
              where not exists (select 1 from public.student_profiles s where s.id = x)'
      into v_ids using v_ids;
  end if;
  v_unbestaetigt := cardinality(v_ids);
  if not p_probelauf then
    delete from auth.users u where u.id = any (v_ids);
  end if;

  -- 2) Bestätigte Förderverein-Konten ohne Verein (Registrierung nie abgeschlossen,
  --    Dublette, Einladung nie angenommen)
  select coalesce(array_agg(u.id), '{}') into v_ids from auth.users u
   where u.raw_user_meta_data ->> 'rolle' = 'foerderverein'
     and u.email_confirmed_at is not null
     and u.created_at < now() - v_frist
     and not exists (select 1 from public.foerderverein_profiles p where p.id = u.id);
  if v_schueler then
    execute 'select coalesce(array_agg(x), ''{}'') from unnest($1) as x
              where not exists (select 1 from public.student_profiles s where s.id = x)'
      into v_ids using v_ids;
  end if;
  v_ohne_verein := cardinality(v_ids);
  if not p_probelauf then
    delete from auth.users u where u.id = any (v_ids);
  end if;

  -- 3) Metadaten-Reste (Registrierung/Einladung) bei vorhandenem Profil
  select count(*) into v_metadaten from auth.users u
   where (u.raw_user_meta_data ? 'registrierung' and u.raw_user_meta_data -> 'registrierung' <> 'null'::jsonb
          or u.raw_user_meta_data ? 'einladung' and u.raw_user_meta_data -> 'einladung' <> 'null'::jsonb)
     and exists (select 1 from public.foerderverein_profiles p where p.id = u.id);
  if not p_probelauf then
    update auth.users u
       set raw_user_meta_data = u.raw_user_meta_data - 'registrierung' - 'einladung'
     where (u.raw_user_meta_data ? 'registrierung' or u.raw_user_meta_data ? 'einladung')
       and exists (select 1 from public.foerderverein_profiles p where p.id = u.id);
  end if;

  -- 4) Einladungen weiterer Ansprechpersonen (offene bleiben bis 30 Tage nach Ablauf)
  select count(*) into v_einladungen from public.foerderverein_einladungen e
   where coalesce(e.angenommen_am, e.zurueckgezogen_am, e.ablauf_am) < now() - v_frist;
  if not p_probelauf then
    delete from public.foerderverein_einladungen e
     where coalesce(e.angenommen_am, e.zurueckgezogen_am, e.ablauf_am) < now() - v_frist;
  end if;

  -- 5) Schulleitungs-Anfragen ohne Entscheidung (abgelaufen oder ersetzt)
  select count(*) into v_anfragen from public.schulleitung_zustimmungen z
   where z.entscheidung is null
     and (z.ablauf_am < now() - v_frist or (z.ersetzt_am is not null and z.ersetzt_am < now() - v_frist));
  if not p_probelauf then
    delete from public.schulleitung_zustimmungen z
     where z.entscheidung is null
       and (z.ablauf_am < now() - v_frist or (z.ersetzt_am is not null and z.ersetzt_am < now() - v_frist));
  end if;

  -- 6) Ablehnungen nach 12 Monaten
  select count(*) into v_ablehnungen from public.schulleitung_zustimmungen z
   where z.entscheidung = 'ablehnung' and z.entschieden_am < now() - interval '12 months';
  if not p_probelauf then
    delete from public.schulleitung_zustimmungen z
     where z.entscheidung = 'ablehnung' and z.entschieden_am < now() - interval '12 months';
  end if;

  -- 7) Beitrittsanfragen (Rate-Limit-Einträge)
  select count(*) into v_beitritte from public.foerderverein_beitrittsanfragen b
   where b.erstellt_am < now() - v_frist;
  if not p_probelauf then
    delete from public.foerderverein_beitrittsanfragen b where b.erstellt_am < now() - v_frist;
  end if;

  -- 8) „wartet_auf_schulleitung“ ohne offene Anfrage und ohne gültige Zustimmung → registriert
  select count(*) into v_status from public.foerdervereine f
   where f.status = 'wartet_auf_schulleitung'
     and not exists (select 1 from public.schulleitung_zustimmungen z
                     where z.foerderverein_id = f.id
                       and ((z.entscheidung is null and z.ersetzt_am is null and z.ablauf_am > now())
                            or (z.entscheidung = 'zustimmung' and z.widerrufen_am is null)));
  if not p_probelauf then
    update public.foerdervereine f
       set status = 'registriert', status_grund = 'schulleitung_anfrage_abgelaufen', status_geaendert_am = now()
     where f.status = 'wartet_auf_schulleitung'
       and not exists (select 1 from public.schulleitung_zustimmungen z
                       where z.foerderverein_id = f.id
                         and ((z.entscheidung is null and z.ersetzt_am is null and z.ablauf_am > now())
                              or (z.entscheidung = 'zustimmung' and z.widerrufen_am is null)));
  end if;

  -- 8b) F-014: „zustimmung_liegt_vor“/„gremien_in_klaerung“ ohne gültige Zustimmung → registriert
  select count(*) + v_status into v_status from public.foerdervereine f
   where f.status in ('zustimmung_liegt_vor', 'gremien_in_klaerung')
     and not exists (select 1 from public.schulleitung_zustimmungen z
                     where z.foerderverein_id = f.id and z.entscheidung = 'zustimmung' and z.widerrufen_am is null);
  if not p_probelauf then
    update public.foerdervereine f
       set status = 'registriert', status_geaendert_am = now()
     where f.status in ('zustimmung_liegt_vor', 'gremien_in_klaerung')
       and not exists (select 1 from public.schulleitung_zustimmungen z
                       where z.foerderverein_id = f.id and z.entscheidung = 'zustimmung' and z.widerrufen_am is null);
  end if;

  -- 9) Vereine ohne Ansprechperson
  for r in
    select f.id, f.school_id,
           (exists (select 1 from public.pilotvereinbarungen p where p.foerderverein_id = f.id)
            or exists (select 1 from public.provisions pr where pr.foerderverein_id = f.id)) as gebunden
      from public.foerdervereine f
     where f.created_at < now() - v_frist
       and not exists (select 1 from public.foerderverein_profiles p where p.foerderverein_id = f.id)
  loop
    if r.gebunden then
      v_verwaist_mit := v_verwaist_mit + 1;
      continue;
    end if;
    v_verwaist := v_verwaist + 1;
    if not p_probelauf then
      delete from public.foerdervereine f where f.id = r.id;
      begin
        delete from public.schools s where s.id = r.school_id;
      exception when foreign_key_violation then
        null;
      end;
    end if;
  end loop;

  return jsonb_build_object(
    'probelauf', p_probelauf,
    'konten_unbestaetigt', v_unbestaetigt,
    'konten_ohne_verein', v_ohne_verein,
    'metadaten_bereinigt', v_metadaten,
    'einladungen', v_einladungen,
    'schulleitung_anfragen', v_anfragen,
    'schulleitung_ablehnungen', v_ablehnungen,
    'beitrittsanfragen', v_beitritte,
    'status_zurueckgesetzt', v_status,
    'vereine_ohne_ansprechperson_geloescht', v_verwaist,
    'vereine_ohne_ansprechperson_manuell_pruefen', v_verwaist_mit);
end;
$$;

-- ---------------------------------------------------------------------
-- Ausführungsrechte (Supabase gibt neuen Funktionen standardmäßig EXECUTE
-- für anon/authenticated – deshalb überall ausdrücklich setzen)
-- ---------------------------------------------------------------------
revoke execute on function public.edufy_fv_token_hash(text) from public, anon, authenticated;
revoke execute on function public.edufy_fv_email_gueltig(text) from public, anon, authenticated;
revoke execute on function public.edufy_fv_email_maskieren(text) from public, anon, authenticated;
revoke execute on function public.edufy_fv_neuer_code() from public, anon, authenticated;
revoke execute on function public.edufy_fv_code_normalisieren(text) from public, anon, authenticated;
revoke execute on function public.edufy_fv_textversion(text) from public, anon, authenticated;
revoke execute on function public.edufy_fv_code_sicherstellen(uuid) from public, anon, authenticated;
revoke execute on function public.edufy_fv_status_aktualisieren(uuid) from public, anon, authenticated;
revoke execute on function public.edufy_fv_schulleitung_zustand(public.schulleitung_zustimmungen) from public, anon, authenticated;
revoke execute on function public.edufy_fv_einladung_zustand(public.foerderverein_einladungen) from public, anon, authenticated;
revoke execute on function public.edufy_schule_einladbar(uuid) from public, anon, authenticated;
grant  execute on function public.edufy_schule_einladbar(uuid) to service_role;

-- Angemeldete Förderverein-Nutzer
revoke execute on function public.get_my_foerderverein() from public, anon;
grant  execute on function public.get_my_foerderverein() to authenticated;
revoke execute on function public.fv_pilot_annehmen(text, boolean) from public, anon;
grant  execute on function public.fv_pilot_annehmen(text, boolean) to authenticated;
revoke execute on function public.fv_pilot_kuendigen(boolean) from public, anon;
grant  execute on function public.fv_pilot_kuendigen(boolean) to authenticated;
revoke execute on function public.fv_einladung_zurueckziehen(uuid) from public, anon;
grant  execute on function public.fv_einladung_zurueckziehen(uuid) to authenticated;
revoke execute on function public.fv_einladungscode_erneuern() from public, anon;
grant  execute on function public.fv_einladungscode_erneuern() to authenticated;
revoke execute on function public.delete_my_foerderverein_account(boolean) from public, anon;
grant  execute on function public.delete_my_foerderverein_account(boolean) to authenticated;
revoke execute on function public.fv_einladung_annehmen(text, text, text, text, text, boolean) from public, anon;
grant  execute on function public.fv_einladung_annehmen(text, text, text, text, text, boolean) to authenticated;

-- Ohne Konto, nur mit Token bzw. Einladungscode
revoke execute on function public.fv_einladung_info(text) from public;
grant  execute on function public.fv_einladung_info(text) to anon, authenticated;
revoke execute on function public.fv_schulleitung_info(text) from public;
grant  execute on function public.fv_schulleitung_info(text) to anon, authenticated;
revoke execute on function public.fv_schulleitung_entscheiden(text, text, text, text, boolean, boolean, text, text, text, boolean) from public;
grant  execute on function public.fv_schulleitung_entscheiden(text, text, text, text, boolean, boolean, text, text, text, boolean) to anon, authenticated;
revoke execute on function public.fv_schulleitung_widerrufen(text, text) from public;
grant  execute on function public.fv_schulleitung_widerrufen(text, text) to anon, authenticated;
revoke execute on function public.fv_schueler_einladung_info(text) from public;
grant  execute on function public.fv_schueler_einladung_info(text) to anon, authenticated;
revoke execute on function public.fv_schule_kurzinfo(uuid) from public;
grant  execute on function public.fv_schule_kurzinfo(uuid) to anon, authenticated;

-- Nur Edge Function foerderverein-mails bzw. Cron (Service-Role)
revoke execute on function public.fv_einladung_vorbereiten(uuid, text, text, text) from public, anon, authenticated;
grant  execute on function public.fv_einladung_vorbereiten(uuid, text, text, text) to service_role;
revoke execute on function public.fv_schulleitung_anfrage_vorbereiten(uuid, text, text, text) from public, anon, authenticated;
grant  execute on function public.fv_schulleitung_anfrage_vorbereiten(uuid, text, text, text) to service_role;
revoke execute on function public.fv_beitritt_anfrage_vorbereiten(text, text, text) from public, anon, authenticated;
grant  execute on function public.fv_beitritt_anfrage_vorbereiten(text, text, text) to service_role;
revoke execute on function public.fv_mail_ergebnis(text, uuid, boolean) from public, anon, authenticated;
grant  execute on function public.fv_mail_ergebnis(text, uuid, boolean) to service_role;
revoke execute on function public.foerderverein_aufraeumen(boolean) from public, anon, authenticated;
grant  execute on function public.foerderverein_aufraeumen(boolean) to service_role;
revoke execute on function public.fv_schulleitung_bestaetigung_vorbereiten(text, text) from public, anon, authenticated;
grant  execute on function public.fv_schulleitung_bestaetigung_vorbereiten(text, text) to service_role;
revoke execute on function public.fv_admin_gremien_geklaert(uuid, text) from public, anon, authenticated;
grant  execute on function public.fv_admin_gremien_geklaert(uuid, text) to service_role;

-- ---------------------------------------------------------------------
-- F-014: Datenmigration Status (idempotent). Vereine, die nach dem alten Modell
-- trotz gültiger Zustimmung auf „wartet_auf_schulleitung“ stehen (Zustimmung vor
-- Pilotvereinbarung), bekommen den richtigen Status (zustimmung_liegt_vor).
-- Alte Zustimmungen (Textversion v1) haben gremien_antwort = null → gelten als geklärt.
-- ---------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select f.id from public.foerdervereine f
     where f.status = 'wartet_auf_schulleitung'
       and exists (select 1 from public.schulleitung_zustimmungen z
                   where z.foerderverein_id = f.id and z.entscheidung = 'zustimmung' and z.widerrufen_am is null)
  loop
    perform public.edufy_fv_status_aktualisieren(r.id);
  end loop;
end;
$$;

revoke execute on function public.edufy_set_updated_at() from public, anon, authenticated;

commit;
