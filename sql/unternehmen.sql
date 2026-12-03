-- =====================================================================
-- Edufy – Schema Unternehmen: Firmenprofil, Mitglieder, Angebote,
--         Pilot-Freigabe (max. 20), Schulstatistik (k-anonym)
-- Datei: sql/unternehmen.sql   (Aufgaben U-001, U-002, U-006, U-008)
--
-- Einspielen: Supabase → SQL Editor → kompletten Inhalt einfügen → „Run“.
-- Die Datei ist idempotent (mehrfach ausführbar, ohne Daten zu löschen).
--
-- REIHENFOLGE (zwingend):
--   1. supabase_schulen_foerdervereine.sql   (schools, foerdervereine)
--   2. supabase_setup.sql                    (student_profiles, student_favorites)
--   3. sql/unternehmen.sql                   (diese Datei)
-- Fehlt eine Voraussetzung, bricht das Skript am Anfang mit
-- 'EDUFY:VORAUSSETZUNG_FEHLT …' ab und ändert NICHTS (eine Transaktion).
--
-- Entscheidungen, die hier umgesetzt sind (Marcus 2026-11-25, Runde 2)
-- --------------------------------------------------------------------
-- * Pilotphase für Unternehmen: 6 Monate kostenlos, höchstens 20 Pilot-
--   unternehmen, keine automatische Verlängerung. Aufnahme in den Pilot nur
--   durch Edufy (service_role / SQL Editor), nie durch das Unternehmen selbst.
--   Das Limit prüft ein Trigger serverseitig – auch bei direkten UPDATEs.
-- * Unternehmen sehen NUR anonyme Statistiken je Schule (school_stats).
--   Jede Zelle mit weniger als 10 Personen wird unterdrückt (k-Anonymität),
--   dazu sekundäre Unterdrückung, damit sich keine Zelle aus der Summe
--   zurückrechnen lässt. Keine Namen, keine Einzeldaten, keine Kontaktdaten.
-- * Kontaktaufnahme durch Schülerinnen und Schüler (S-008) ist NICHT Teil
--   dieser Datei. Es gibt keinen Weg von Unternehmen zu Schülerdaten.
-- * Keine Preise, keine Zahlungsdaten (Stripe kommt später, U-003).
-- * Interessen-Statistik aus der Merkliste ist standardmäßig AUS
--   (unternehmen_einstellungen.statistik_interessen_freigegeben = false),
--   weil die Datenschutzerklärung (#merkliste-plan) heute zusagt, die
--   Merkliste nicht für Statistiken zu nutzen. Einschalten erst nach
--   Legal-Freigabe + angepasster Datenschutzerklärung (siehe unten).
--
-- Sicherheitskonzept
-- ------------------
-- * Jede Tabelle hat RLS aktiviert und ausdrücklich definierte Policies.
-- * anon hat KEINE Tabellenrechte. anon darf nur list_public_offers()
--   aufrufen (veröffentlichte Angebote laufender Pilotunternehmen, ohne
--   interne Felder wie Status, Pilotdaten, created_by, company_id).
-- * Mitglieder eines Unternehmens (authenticated) sehen und ändern nur ihr
--   eigenes Unternehmen, ihr eigenes Mitgliedsprofil und die eigenen
--   Angebote. Status und Pilotdaten sind nicht änderbar (keine Spalten-
--   rechte + Schutz-Trigger).
-- * Anlage von Unternehmen + Mitglied ausschließlich über die Funktion
--   register_company(...) (security definer). Fehler kommen als
--   'EDUFY:<CODE>', die Seiten übersetzen sie.
-- * school_stats() und list_partner_schools() lesen Schüler- bzw.
--   Schuldaten nur per security definer und geben nur Aggregate bzw.
--   Name/Ort zurück – und nur an Mitglieder laufender Pilotunternehmen.
--
-- Registrierungsablauf (Frontend: registrierung-unternehmen.html)
-- ---------------------------------------------------------------
-- 1. supabase.auth.signUp({ email, password, options: { data: {
--      rolle: 'unternehmen', registrierung: { …Formularfelder… } },
--      emailRedirectTo: '<Domain>/unternehmen-bestaetigung.html' } })
-- 2a. Session vorhanden: sofort rpc('register_company', {...}).
-- 2b. Keine Session (E-Mail-Bestätigung an): unternehmen-bestaetigung.html
--     holt register_company nach dem Klick auf den Link mit den Werten aus
--     user_metadata.registrierung nach und leert die Metadaten danach.
--     register_company ist idempotent.
--
-- Für Edufy (Marcus) – Pilot-Freigabe im SQL Editor
-- -------------------------------------------------
--   -- Übersicht
--   select id, name, ort, status, pilot_start, pilot_ende, created_at
--     from public.companies order by created_at;
--   -- In den Pilot aufnehmen (Start heute, Ende automatisch nach 6 Monaten)
--   select public.admin_set_company_status('<company-uuid>', 'pilot_aktiv');
--   -- Ablehnen / beenden (veröffentlichte Angebote werden zurückgezogen)
--   select public.admin_set_company_status('<company-uuid>', 'abgelehnt');
--   select public.admin_set_company_status('<company-uuid>', 'beendet');
--   -- Pilotplätze (Standard 20) bzw. Interessen-Statistik (Standard aus)
--   update public.unternehmen_einstellungen set pilot_max_unternehmen = 20;
--   update public.unternehmen_einstellungen set statistik_interessen_freigegeben = true;
--   -- Externer Bewerbungsweg je Angebot („So bewirbst du dich“, U-006) – Standard an
--   -- (interner Test); vor echtem Pilot Anwaltsfrage 4 (Unternehmen) klären:
--   update public.unternehmen_einstellungen set bewerbung_extern_erlaubt = false;
--   -- Aufrufzähler: höchstens so viele Zählungen je Angebot, Art und Tag (Standard 500)
--   update public.unternehmen_einstellungen set aufrufe_max_pro_tag = 500;
--
-- U-006 (2026-12-02): offers.bewerbung_url (nur https) / bewerbung_hinweis (≤ 300),
--   offers.verguetung_euro_monat / verguetung_text, anonymer Zähler offer_aufrufe
--   (nur Angebot + Tag + Art + Anzahl; keine IP, keine Sitzung, kein Konto) über
--   offer_view() / offer_bewerbung_klick() (anon), Auswertung offer_stats() (Unternehmen).
--   Angebote anlegen/ändern nur, solange der Pilot nach DATUM läuft (oder Status registriert).
-- U-008 (2026-12-03): offer_stats_monate() (Unternehmen) – Monatssummen der anonymen
--   Zähler je eigenem Angebot seit Pilotstart (für Summe seit Pilotstart, Monatsverlauf,
--   Druck und CSV-Export im Dashboard). Liest nur offer_aufrufe (Angebot/Tag/Art/Anzahl),
--   keine Schülerdaten; keine neue Tabelle, keine neuen Tabellenrechte.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Voraussetzungen prüfen – sonst sauber abbrechen (nichts wird geändert)
-- ---------------------------------------------------------------------
do $$
declare
  v_fehlt text[] := '{}';
begin
  if to_regclass('public.schools') is null then v_fehlt := v_fehlt || 'public.schools'::text; end if;
  if to_regclass('public.foerdervereine') is null then v_fehlt := v_fehlt || 'public.foerdervereine'::text; end if;
  if to_regclass('public.foerderverein_profiles') is null then v_fehlt := v_fehlt || 'public.foerderverein_profiles'::text; end if;
  if to_regclass('public.student_profiles') is null then v_fehlt := v_fehlt || 'public.student_profiles'::text; end if;
  if to_regclass('public.student_favorites') is null then v_fehlt := v_fehlt || 'public.student_favorites'::text; end if;
  if to_regprocedure('public.edufy_set_updated_at()') is null then v_fehlt := v_fehlt || 'public.edufy_set_updated_at()'::text; end if;
  if cardinality(v_fehlt) > 0 then
    raise exception 'EDUFY:VORAUSSETZUNG_FEHLT – sql/unternehmen.sql wurde abgebrochen, es wurde nichts geändert. Es fehlt: %', array_to_string(v_fehlt, ', ')
      using hint = 'Reihenfolge: 1. supabase_schulen_foerdervereine.sql, 2. supabase_setup.sql, 3. sql/unternehmen.sql';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Hilfsfunktionen (rein, ohne Datenzugriff)
-- ---------------------------------------------------------------------
-- Heutiges Datum in Deutschland
create or replace function public.edufy_heute()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Berlin')::date;
$$;

-- Läuft der Pilot (Status UND Datum)? Nach pilot_ende ist der Pilot vorbei,
-- auch wenn der Status noch nicht umgestellt wurde (keine Verlängerung).
create or replace function public.edufy_pilot_laeuft(p_status text, p_ende date)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status = 'pilot_aktiv' and (p_ende is null or p_ende >= public.edufy_heute());
$$;

-- PLZ-Bereiche für die Sichtbarkeit „Region“: 1–20 Einträge, je 2–5 Ziffern
create or replace function public.edufy_plz_bereiche_gueltig(p text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is not null
     and cardinality(p) <= 20
     and not exists (select 1 from unnest(p) as x where x is null or x !~ '^[0-9]{2,5}$');
$$;

-- Website: nur http(s), ohne Leerzeichen, mit Punkt im Hostnamen
create or replace function public.edufy_website_gueltig(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is null
      or (char_length(p) <= 200 and p ~* '^https?://[a-z0-9äöü]([a-z0-9äöü-]*[a-z0-9äöü])?(\.[a-z0-9äöü]([a-z0-9äöü-]*[a-z0-9äöü])?)*\.[a-z]{2,}(:[0-9]{1,5})?([/?#][^[:space:]]*)?$');
$$;

-- Bewerbungslink (U-006): nur https, sonst wie Website, höchstens 300 Zeichen
create or replace function public.edufy_bewerbung_url_gueltig(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is null
      or (char_length(p) <= 300 and p ~* '^https://[a-z0-9äöü]([a-z0-9äöü-]*[a-z0-9äöü])?(\.[a-z0-9äöü]([a-z0-9äöü-]*[a-z0-9äöü])?)*\.[a-z]{2,}(:[0-9]{1,5})?([/?#][^[:space:]]*)?$');
$$;

-- ---------------------------------------------------------------------
-- Tabelle: unternehmen_einstellungen – eine Zeile, nur für Edufy
-- ---------------------------------------------------------------------
create table if not exists public.unternehmen_einstellungen (
  id                                boolean primary key default true check (id),
  pilot_max_unternehmen             int not null default 20 check (pilot_max_unternehmen between 0 and 1000),
  pilot_dauer_monate                int not null default 6 check (pilot_dauer_monate between 1 and 24),
  -- Mindestgröße je Statistik-Zelle; nie unter 10 (Entscheidung/Legal Frage 17 b)
  statistik_k                       int not null default 10 check (statistik_k between 10 and 1000),
  statistik_interessen_freigegeben  boolean not null default false,
  statistik_abrufe_pro_tag          int not null default 200 check (statistik_abrufe_pro_tag between 1 and 10000),
  updated_at                        timestamptz not null default now()
);
comment on table public.unternehmen_einstellungen is
  'Einstellungen Unternehmensbereich (genau eine Zeile). Nur Edufy (service_role/SQL Editor). '
  'statistik_interessen_freigegeben erst nach Legal-Freigabe und Anpassung der Datenschutzerklärung (#merkliste-plan) einschalten.';
-- U-006: externer Bewerbungsweg (Schalter) und Rate-Limit des Aufrufzählers
alter table public.unternehmen_einstellungen
  add column if not exists bewerbung_extern_erlaubt boolean not null default true;
alter table public.unternehmen_einstellungen
  add column if not exists aufrufe_max_pro_tag int not null default 500;
alter table public.unternehmen_einstellungen drop constraint if exists unternehmen_einstellungen_aufrufe_check;
alter table public.unternehmen_einstellungen add constraint unternehmen_einstellungen_aufrufe_check
  check (aufrufe_max_pro_tag between 1 and 100000);
comment on column public.unternehmen_einstellungen.bewerbung_extern_erlaubt is
  'U-006: Bewerbungslink/-hinweis der Angebote öffentlich anzeigen (Übergang bis S-008). Default true nur für den internen Test; '
  'vor echtem Pilot Anwaltsfrage 4 (Unternehmen) klären.';
comment on column public.unternehmen_einstellungen.aufrufe_max_pro_tag is
  'U-006: höchstens so viele Zählungen je Angebot, Art (detail/bewerbung) und Tag (Rate-Limit des anonymen Zählers).';
insert into public.unternehmen_einstellungen (id) values (true) on conflict (id) do nothing;

drop trigger if exists unternehmen_einstellungen_set_updated_at on public.unternehmen_einstellungen;
create trigger unternehmen_einstellungen_set_updated_at
  before update on public.unternehmen_einstellungen
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: companies – Unternehmen (Firmenprofil)
-- ---------------------------------------------------------------------
create table if not exists public.companies (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 2 and 200),
  rechtsform        text not null,
  branche           text not null,
  groesse           text not null,
  strasse           text not null check (char_length(strasse) between 2 and 200),
  plz               text not null check (plz ~ '^[0-9]{5}$'),
  ort               text not null check (char_length(ort) between 2 and 100),
  website           text null,
  kurzbeschreibung  text null check (kurzbeschreibung is null or char_length(kurzbeschreibung) <= 1000),
  -- Status nur durch Edufy änderbar (keine Spaltenrechte + Trigger)
  status            text not null default 'registriert',
  pilot_start       date null,
  pilot_ende        date null,
  status_geaendert_am timestamptz null,
  created_by        uuid null references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Constraints benannt und idempotent (spätere Änderungen der Wertelisten möglich)
alter table public.companies drop constraint if exists companies_rechtsform_check;
alter table public.companies add constraint companies_rechtsform_check check (rechtsform in (
  'einzelunternehmen', 'gbr', 'ohg', 'kg', 'gmbh', 'gmbh_co_kg', 'ug', 'ag', 'eg',
  'ev', 'oeffentlich', 'sonstige'));
alter table public.companies drop constraint if exists companies_branche_check;
alter table public.companies add constraint companies_branche_check check (branche in (
  'handwerk', 'industrie', 'bau', 'handel', 'it', 'gesundheit_pflege', 'soziales',
  'gastronomie_tourismus', 'logistik', 'finanzen_versicherung', 'oeffentlicher_dienst',
  'landwirtschaft_umwelt', 'medien_gestaltung', 'dienstleistung', 'sonstige'));
alter table public.companies drop constraint if exists companies_groesse_check;
alter table public.companies add constraint companies_groesse_check check (groesse in (
  '1-9', '10-49', '50-249', '250+'));
alter table public.companies drop constraint if exists companies_status_check;
alter table public.companies add constraint companies_status_check check (status in (
  'registriert', 'pilot_aktiv', 'abgelehnt', 'beendet'));
alter table public.companies drop constraint if exists companies_website_check;
alter table public.companies add constraint companies_website_check check (public.edufy_website_gueltig(website));
alter table public.companies drop constraint if exists companies_pilot_check;
alter table public.companies add constraint companies_pilot_check check (
  (pilot_ende is null or pilot_start is not null) and (pilot_ende is null or pilot_ende >= pilot_start));

comment on table public.companies is 'Unternehmen (Firmenprofil). Anlage nur über register_company().';
comment on column public.companies.status is
  'registriert = angemeldet, Prüfung durch Edufy steht aus; pilot_aktiv = im Pilot (kostenlos, bis pilot_ende); '
  'abgelehnt = nicht in den Pilot aufgenommen; beendet = Pilot beendet/abgelaufen. Nur Edufy (service_role) ändert ihn.';
comment on column public.companies.pilot_ende is 'Letzter Pilottag. Danach läuft der Pilot nicht mehr (keine automatische Verlängerung).';

-- Dublettenschutz: gleicher Name (ohne Groß/Klein, Rand-Leerzeichen) + gleiche PLZ
create unique index if not exists companies_name_plz_uniq on public.companies (lower(btrim(name)), plz);
create index if not exists companies_status_idx on public.companies (status);

drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at
  before update on public.companies
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: company_members – Konto ↔ Unternehmen (ein Konto = ein Unternehmen)
-- ---------------------------------------------------------------------
create table if not exists public.company_members (
  user_id                uuid primary key references auth.users (id) on delete cascade,
  company_id             uuid not null references public.companies (id) on delete cascade,
  rolle                  text not null default 'admin',
  vorname                text not null check (char_length(vorname) between 1 and 100),
  nachname               text not null check (char_length(nachname) between 1 and 100),
  funktion               text not null,
  email                  text not null check (char_length(email) between 3 and 254),
  telefon                text null check (telefon is null or char_length(telefon) <= 40),
  vertretung_bestaetigt  boolean not null default false,
  datenschutzhinweis_am  timestamptz not null default now(),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
alter table public.company_members drop constraint if exists company_members_rolle_check;
alter table public.company_members add constraint company_members_rolle_check check (rolle in ('admin', 'mitglied'));
alter table public.company_members drop constraint if exists company_members_funktion_check;
alter table public.company_members add constraint company_members_funktion_check check (funktion in (
  'inhaber', 'geschaeftsfuehrung', 'ausbildungsleitung', 'personal', 'sonstiges'));

comment on table public.company_members is 'Ansprechpersonen eines Unternehmens; user_id = auth.users.id. Weitere Mitglieder später per Einladung.';
comment on column public.company_members.datenschutzhinweis_am is
  'Registrierung mit angezeigtem Datenschutzhinweis abgeschickt (Art. 13 DSGVO). Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO.';

create index if not exists company_members_company_idx on public.company_members (company_id);

drop trigger if exists company_members_set_updated_at on public.company_members;
create trigger company_members_set_updated_at
  before update on public.company_members
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: offers – Angebote (Praktikum, Ausbildung, duales Studium, Schnuppertag)
-- ---------------------------------------------------------------------
create table if not exists public.offers (
  id                     uuid primary key default gen_random_uuid(),
  company_id             uuid not null references public.companies (id) on delete cascade,
  typ                    text not null,
  titel                  text not null check (char_length(titel) between 3 and 120),
  beschreibung           text not null check (char_length(beschreibung) between 20 and 3000),
  -- id aus data/berufe.json (kebab-case), keine harte Referenz (Inhalt liegt als JSON vor)
  beruf_id               text null check (beruf_id is null or beruf_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  plz                    text not null check (plz ~ '^[0-9]{5}$'),
  ort                    text not null check (char_length(ort) between 2 and 100),
  beginn                 date null,     -- null = nach Absprache
  dauer                  text null check (dauer is null or char_length(dauer) between 1 and 60),
  mindestalter           smallint null check (mindestalter is null or mindestalter between 12 and 25),
  veroeffentlicht        boolean not null default false,
  veroeffentlicht_am     timestamptz null,
  sichtbarkeit           text not null default 'alle',
  sichtbar_plz_bereiche  text[] not null default '{}',
  sichtbar_fuer_schulen  uuid[] not null default '{}',
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
-- U-006: Bewerbungsweg (Übergang bis S-008) und Vergütung – alles freiwillig
alter table public.offers add column if not exists bewerbung_url         text null;
alter table public.offers add column if not exists bewerbung_hinweis     text null;
alter table public.offers add column if not exists verguetung_euro_monat int  null;
alter table public.offers add column if not exists verguetung_text       text null;
alter table public.offers drop constraint if exists offers_bewerbung_url_check;
alter table public.offers add constraint offers_bewerbung_url_check check (public.edufy_bewerbung_url_gueltig(bewerbung_url));
alter table public.offers drop constraint if exists offers_bewerbung_hinweis_check;
alter table public.offers add constraint offers_bewerbung_hinweis_check check (
  bewerbung_hinweis is null or char_length(bewerbung_hinweis) between 1 and 300);
alter table public.offers drop constraint if exists offers_verguetung_check;
alter table public.offers add constraint offers_verguetung_check check (
  (verguetung_euro_monat is null or verguetung_euro_monat between 1 and 10000)
  and (verguetung_text is null or char_length(verguetung_text) between 1 and 100));
comment on column public.offers.bewerbung_url is
  'U-006: optionaler Link zum Bewerbungsweg des Unternehmens (nur https). Öffentlich nur, wenn unternehmen_einstellungen.bewerbung_extern_erlaubt.';
comment on column public.offers.bewerbung_hinweis is
  'U-006: optionaler Text zum Bewerbungsweg (≤ 300 Zeichen), z. B. „Bewerbung per Mail an … oder über unsere Karriereseite“.';
comment on column public.offers.verguetung_euro_monat is 'U-006: optionale Vergütung in Euro pro Monat (brutto).';
comment on column public.offers.verguetung_text is 'U-006: optionale Vergütung als Text, z. B. „1. Jahr 1.000 €, 2. Jahr 1.100 €“.';

alter table public.offers drop constraint if exists offers_typ_check;
alter table public.offers add constraint offers_typ_check check (typ in (
  'praktikum', 'ausbildung', 'duales_studium', 'schnuppertag'));
alter table public.offers drop constraint if exists offers_sichtbarkeit_check;
alter table public.offers add constraint offers_sichtbarkeit_check check (
  (sichtbarkeit = 'alle'    and cardinality(sichtbar_plz_bereiche) = 0 and cardinality(sichtbar_fuer_schulen) = 0)
  or (sichtbarkeit = 'region'  and cardinality(sichtbar_plz_bereiche) between 1 and 20 and cardinality(sichtbar_fuer_schulen) = 0
      and public.edufy_plz_bereiche_gueltig(sichtbar_plz_bereiche))
  or (sichtbarkeit = 'schulen' and cardinality(sichtbar_fuer_schulen) between 1 and 50 and cardinality(sichtbar_plz_bereiche) = 0));

comment on table public.offers is
  'Angebote von Unternehmen. Öffentlich (anon) nur über list_public_offers(): veröffentlicht + Pilot läuft.';
comment on column public.offers.sichtbarkeit is
  'alle = öffentlich für alle; region = öffentlich, gedacht für PLZ-Bereiche in sichtbar_plz_bereiche (Filterhilfe); '
  'schulen = nur für angemeldete Schülerinnen/Schüler, deren Konto einer der Schulen in sichtbar_fuer_schulen zugeordnet ist.';

create index if not exists offers_company_idx on public.offers (company_id);
create index if not exists offers_public_idx on public.offers (veroeffentlicht, typ);

drop trigger if exists offers_set_updated_at on public.offers;
create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function public.edufy_set_updated_at();

-- ---------------------------------------------------------------------
-- Tabelle: school_stats_abrufe – Protokoll der Statistik-Abrufe
-- (nur Unternehmens- und Schul-ID + Zeit, keine Schülerdaten; für Rate-Limit
--  und Missbrauchskontrolle; Löschung nach 90 Tagen über S-009/F-004-Routine)
-- ---------------------------------------------------------------------
create table if not exists public.school_stats_abrufe (
  id          bigint generated always as identity primary key,
  company_id  uuid not null references public.companies (id) on delete cascade,
  school_id   uuid not null references public.schools (id) on delete cascade,
  user_id     uuid null references auth.users (id) on delete set null,
  abgerufen_am timestamptz not null default now()
);
comment on table public.school_stats_abrufe is
  'Protokoll der Abrufe von school_stats (Rate-Limit, Missbrauchskontrolle). Nur service_role. Löschfrist 90 Tage (Routine folgt).';
create index if not exists school_stats_abrufe_company_idx on public.school_stats_abrufe (company_id, abgerufen_am);

-- ---------------------------------------------------------------------
-- Tabelle: offer_aufrufe – anonymer Zähler je Angebot und Tag (U-006)
-- Nur Angebot, Tag, Art und Anzahl: KEINE IP, keine Sitzung, kein Konto,
-- keine Uhrzeit. Schreiben nur über offer_view()/offer_bewerbung_klick(),
-- lesen nur über offer_stats() (eigene Angebote). Rate-Limit: höchstens
-- unternehmen_einstellungen.aufrufe_max_pro_tag je Angebot, Art und Tag.
-- Löschung: mit dem Angebot (cascade); ältere Tage als 400 Tage über
-- edufy_offer_aufrufe_aufraeumen() (Routine S-009/F-004).
-- ---------------------------------------------------------------------
create table if not exists public.offer_aufrufe (
  offer_id  uuid not null references public.offers (id) on delete cascade,
  tag       date not null,
  art       text not null,
  anzahl    int  not null default 0 check (anzahl >= 0),
  primary key (offer_id, tag, art)
);
alter table public.offer_aufrufe drop constraint if exists offer_aufrufe_art_check;
alter table public.offer_aufrufe add constraint offer_aufrufe_art_check check (art in ('detail', 'bewerbung'));
comment on table public.offer_aufrufe is
  'U-006: anonyme Tageszähler je Angebot (detail = Beschreibung geöffnet, bewerbung = Klick auf „So bewirbst du dich“). '
  'Ohne Personenbezug (keine IP/Sitzung/Konto). Nur über RPCs.';

-- ---------------------------------------------------------------------
-- Hilfsfunktionen für Policies (security definer, gegen rekursive Policies)
-- ---------------------------------------------------------------------
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.company_id from public.company_members m where m.user_id = auth.uid();
$$;

create or replace function public.current_company_rolle()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.rolle from public.company_members m where m.user_id = auth.uid();
$$;

-- Darf das eigene Unternehmen Angebote anlegen/ändern? Nur bei registriert
-- (Entwürfe vorbereiten) oder laufendem Pilot (Status UND Datum, U-006) –
-- nicht bei abgelehnt/beendet/abgelaufen. Löschen bleibt immer erlaubt.
create or replace function public.edufy_company_darf_bearbeiten()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.companies c
                 where c.id = public.current_company_id()
                   and (c.status = 'registriert' or public.edufy_pilot_laeuft(c.status, c.pilot_ende)));
$$;

-- ---------------------------------------------------------------------
-- Trigger: Status/Pilot-Schutz und Pilot-Limit (companies)
-- ---------------------------------------------------------------------
-- Belegte Pilotplätze (ohne p_ausser) – security definer, damit RLS nicht verfälscht
create or replace function public.edufy_pilot_plaetze_belegt(p_ausser uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.companies c
   where c.id is distinct from p_ausser
     and public.edufy_pilot_laeuft(c.status, c.pilot_ende);
$$;

-- Sind alle Schulen Schulen mit aktivem Förderverein?
create or replace function public.edufy_schulen_aktiv(p_ids uuid[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from unnest(coalesce(p_ids, '{}'::uuid[])) as s(id)
     where not exists (select 1 from public.schools sc
                       join public.foerdervereine f on f.school_id = sc.id
                       where sc.id = s.id and f.status = 'aktiv'));
$$;

-- SECURITY INVOKER (bewusst): current_user ist hier die Rolle des Aufrufers
-- (anon/authenticated über die Web-API, service_role/postgres für Edufy).
-- Aus security-definer-Funktionen (register_company, admin_set_company_status)
-- heraus ist current_user der Eigentümer → erlaubt.
create or replace function public.edufy_companies_status_pruefen()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_max    int;
  v_monate int;
  v_belegt int;
begin
  -- 1. Nur Edufy darf Status und Pilotdaten setzen (Rollen der Web-API sind anon/authenticated)
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if new.status <> 'registriert' or new.pilot_start is not null or new.pilot_ende is not null then
        raise exception 'EDUFY:NUR_EDUFY';
      end if;
    elsif new.status is distinct from old.status
       or new.pilot_start is distinct from old.pilot_start
       or new.pilot_ende is distinct from old.pilot_ende
       or new.status_geaendert_am is distinct from old.status_geaendert_am then
      raise exception 'EDUFY:NUR_EDUFY';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    new.status_geaendert_am := now();
  end if;

  -- 2. Wechsel auf pilot_aktiv: Limit prüfen, Pilotdaten setzen
  if new.status = 'pilot_aktiv' and (tg_op = 'INSERT' or old.status is distinct from 'pilot_aktiv') then
    -- parallele Freigaben serialisieren, damit nie mehr als das Limit aktiv wird
    perform pg_advisory_xact_lock(hashtext('edufy_pilot_limit'));
    select e.pilot_max_unternehmen, e.pilot_dauer_monate into v_max, v_monate
      from public.unternehmen_einstellungen e where e.id;
    v_max := coalesce(v_max, 20);
    v_monate := coalesce(v_monate, 6);
    v_belegt := public.edufy_pilot_plaetze_belegt(new.id);
    if v_belegt >= v_max then
      raise exception 'EDUFY:PILOT_LIMIT_ERREICHT'
        using detail = format('%s von %s Pilotplätzen sind belegt.', v_belegt, v_max);
    end if;
    new.pilot_start := coalesce(new.pilot_start, public.edufy_heute());
    if new.pilot_ende is null then
      new.pilot_ende := (new.pilot_start + make_interval(months => v_monate))::date - 1;
    end if;
    if new.pilot_ende < public.edufy_heute() then
      -- Keine stille Verlängerung: abgelaufener Pilot nur mit neuem, ausdrücklichem Enddatum
      raise exception 'EDUFY:PILOT_ABGELAUFEN'
        using hint = 'Für eine erneute Aufnahme pilot_ende ausdrücklich in die Zukunft setzen.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists companies_status_pruefen on public.companies;
create trigger companies_status_pruefen
  before insert or update on public.companies
  for each row execute function public.edufy_companies_status_pruefen();

-- Pilot verlassen (abgelehnt/beendet/registriert) → Angebote zurückziehen
create or replace function public.edufy_companies_angebote_zurueckziehen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'pilot_aktiv' and new.status <> 'pilot_aktiv' then
    update public.offers set veroeffentlicht = false where company_id = new.id and veroeffentlicht;
  end if;
  return null;
end;
$$;

drop trigger if exists companies_angebote_zurueckziehen on public.companies;
create trigger companies_angebote_zurueckziehen
  after update of status on public.companies
  for each row execute function public.edufy_companies_angebote_zurueckziehen();

-- ---------------------------------------------------------------------
-- Trigger: Angebote prüfen (offers)
-- ---------------------------------------------------------------------
-- SECURITY INVOKER (bewusst, siehe edufy_companies_status_pruefen)
create or replace function public.edufy_offers_pruefen()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status text;
  v_ende   date;
  v_anzahl int;
begin
  if tg_op = 'INSERT' then
    -- company_id kommt nie vom Client: immer das eigene Unternehmen
    if current_user in ('anon', 'authenticated') then
      new.company_id := public.current_company_id();
      if new.company_id is null then
        raise exception 'EDUFY:KEIN_UNTERNEHMEN';
      end if;
    end if;
    select count(*) into v_anzahl from public.offers o where o.company_id = new.company_id;
    if v_anzahl >= 50 then
      raise exception 'EDUFY:ZU_VIELE_ANGEBOTE';
    end if;
  elsif new.company_id is distinct from old.company_id then
    raise exception 'EDUFY:NUR_EDUFY';
  end if;

  -- Veröffentlichen nur, solange der Pilot läuft
  if new.veroeffentlicht and (tg_op = 'INSERT' or not old.veroeffentlicht) then
    select c.status, c.pilot_ende into v_status, v_ende from public.companies c where c.id = new.company_id;
    if not public.edufy_pilot_laeuft(v_status, v_ende) then
      raise exception 'EDUFY:PILOT_NICHT_AKTIV';
    end if;
    new.veroeffentlicht_am := now();
  elsif not new.veroeffentlicht then
    new.veroeffentlicht_am := null;
  elsif tg_op = 'UPDATE' then
    new.veroeffentlicht_am := old.veroeffentlicht_am;
  end if;

  -- Sichtbarkeit „schulen“: nur Schulen mit aktivem Förderverein
  if new.sichtbarkeit = 'schulen'
     and (tg_op = 'INSERT' or new.sichtbar_fuer_schulen is distinct from old.sichtbar_fuer_schulen
          or new.sichtbarkeit is distinct from old.sichtbarkeit)
     and not public.edufy_schulen_aktiv(new.sichtbar_fuer_schulen) then
    raise exception 'EDUFY:UNGUELTIGE_SCHULE';
  end if;
  -- U-006: leere Texte → null (CHECKs prüfen danach Länge bzw. https)
  new.bewerbung_url := nullif(btrim(coalesce(new.bewerbung_url, '')), '');
  new.bewerbung_hinweis := nullif(btrim(coalesce(new.bewerbung_hinweis, '')), '');
  new.verguetung_text := nullif(btrim(coalesce(new.verguetung_text, '')), '');
  -- Duplikate in Arrays entfernen
  new.sichtbar_fuer_schulen := array(select distinct x from unnest(new.sichtbar_fuer_schulen) as x order by x);
  new.sichtbar_plz_bereiche := array(select distinct x from unnest(new.sichtbar_plz_bereiche) as x order by x);
  return new;
end;
$$;

drop trigger if exists offers_pruefen on public.offers;
create trigger offers_pruefen
  before insert or update on public.offers
  for each row execute function public.edufy_offers_pruefen();

-- ---------------------------------------------------------------------
-- Row Level Security aktivieren
-- ---------------------------------------------------------------------
alter table public.unternehmen_einstellungen enable row level security;
alter table public.companies                 enable row level security;
alter table public.company_members           enable row level security;
alter table public.offers                    enable row level security;
alter table public.school_stats_abrufe       enable row level security;
alter table public.offer_aufrufe             enable row level security;

-- ---------------------------------------------------------------------
-- Tabellenrechte (zusätzlich zu RLS). Supabase vergibt standardmäßig alle
-- Rechte an anon/authenticated – deshalb erst alles entziehen.
-- ---------------------------------------------------------------------
revoke all on public.unternehmen_einstellungen, public.companies, public.company_members,
              public.offers, public.school_stats_abrufe, public.offer_aufrufe
  from anon, authenticated;

-- Unternehmen: lesen; ändern nur Profilfelder (nicht status, pilot_*, created_by)
grant select on public.companies to authenticated;
grant update (name, rechtsform, branche, groesse, strasse, plz, ort, website, kurzbeschreibung)
  on public.companies to authenticated;

-- Mitglieder: lesen; eigene Kontaktangaben ändern
grant select on public.company_members to authenticated;
grant update (vorname, nachname, funktion, telefon) on public.company_members to authenticated;

-- Angebote: lesen, anlegen, ändern (ohne company_id), löschen
grant select, delete on public.offers to authenticated;
grant insert (typ, titel, beschreibung, beruf_id, plz, ort, beginn, dauer, mindestalter,
              veroeffentlicht, sichtbarkeit, sichtbar_plz_bereiche, sichtbar_fuer_schulen,
              bewerbung_url, bewerbung_hinweis, verguetung_euro_monat, verguetung_text)
  on public.offers to authenticated;
grant update (typ, titel, beschreibung, beruf_id, plz, ort, beginn, dauer, mindestalter,
              veroeffentlicht, sichtbarkeit, sichtbar_plz_bereiche, sichtbar_fuer_schulen,
              bewerbung_url, bewerbung_hinweis, verguetung_euro_monat, verguetung_text)
  on public.offers to authenticated;

-- service_role (Edufy-Backend/Dashboard) braucht volle Tabellenrechte
grant select, insert, update, delete on public.unternehmen_einstellungen, public.companies,
  public.company_members, public.offers, public.school_stats_abrufe, public.offer_aufrufe to service_role;

-- ---------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------
-- unternehmen_einstellungen + school_stats_abrufe: kein Zugriff für anon/authenticated
drop policy if exists "unternehmen_einstellungen_kein_zugriff" on public.unternehmen_einstellungen;
create policy "unternehmen_einstellungen_kein_zugriff" on public.unternehmen_einstellungen
  for all to anon, authenticated
  using (false) with check (false);

drop policy if exists "school_stats_abrufe_kein_zugriff" on public.school_stats_abrufe;
create policy "school_stats_abrufe_kein_zugriff" on public.school_stats_abrufe
  for all to anon, authenticated
  using (false) with check (false);

-- offer_aufrufe: kein direkter Zugriff (nur über security-definer-RPCs)
drop policy if exists "offer_aufrufe_kein_zugriff" on public.offer_aufrufe;
create policy "offer_aufrufe_kein_zugriff" on public.offer_aufrufe
  for all to anon, authenticated
  using (false) with check (false);

-- companies: eigenes Unternehmen lesen; ändern nur Rolle admin (kein INSERT/DELETE durch Nutzer)
drop policy if exists "companies_select_eigenes" on public.companies;
create policy "companies_select_eigenes" on public.companies
  for select to authenticated
  using (id = public.current_company_id());

drop policy if exists "companies_update_eigenes" on public.companies;
create policy "companies_update_eigenes" on public.companies
  for update to authenticated
  using (id = public.current_company_id() and public.current_company_rolle() = 'admin')
  with check (id = public.current_company_id() and public.current_company_rolle() = 'admin');

-- company_members: Mitglieder des eigenen Unternehmens lesen, eigenes Profil ändern
drop policy if exists "company_members_select_eigenes_unternehmen" on public.company_members;
create policy "company_members_select_eigenes_unternehmen" on public.company_members
  for select to authenticated
  using (company_id = public.current_company_id());

drop policy if exists "company_members_update_eigenes" on public.company_members;
create policy "company_members_update_eigenes" on public.company_members
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- offers: nur eigene Angebote; anlegen/ändern nur, solange nicht abgelehnt/beendet
drop policy if exists "offers_select_eigene" on public.offers;
create policy "offers_select_eigene" on public.offers
  for select to authenticated
  using (company_id = public.current_company_id());

drop policy if exists "offers_insert_eigene" on public.offers;
create policy "offers_insert_eigene" on public.offers
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.edufy_company_darf_bearbeiten());

drop policy if exists "offers_update_eigene" on public.offers;
create policy "offers_update_eigene" on public.offers
  for update to authenticated
  using (company_id = public.current_company_id() and public.edufy_company_darf_bearbeiten())
  with check (company_id = public.current_company_id() and public.edufy_company_darf_bearbeiten());

drop policy if exists "offers_delete_eigene" on public.offers;
create policy "offers_delete_eigene" on public.offers
  for delete to authenticated
  using (company_id = public.current_company_id());

-- ---------------------------------------------------------------------
-- RPC: register_company – legt Unternehmen + Mitglied (admin) an
-- Fehler: NICHT_ANGEMELDET, ANDERE_ROLLE, PFLICHTFELD, UNGUELTIGE_PLZ,
--   UNGUELTIGE_RECHTSFORM, UNGUELTIGE_BRANCHE, UNGUELTIGE_GROESSE,
--   UNGUELTIGE_FUNKTION, UNGUELTIGE_WEBSITE, VERTRETUNG_FEHLT,
--   FIRMA_BEREITS_REGISTRIERT
-- Rückgabe: jsonb { status: 'angelegt' | 'bereits_registriert', company_id }
-- ---------------------------------------------------------------------
create or replace function public.register_company(
  p_name                   text,
  p_rechtsform             text,
  p_branche                text,
  p_groesse                text,
  p_strasse                text,
  p_plz                    text,
  p_ort                    text,
  p_website                text,
  p_kurzbeschreibung       text,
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
  v_company_id uuid;
  v_name       text := btrim(coalesce(p_name, ''));
  v_strasse    text := btrim(coalesce(p_strasse, ''));
  v_plz        text := btrim(coalesce(p_plz, ''));
  v_ort        text := btrim(coalesce(p_ort, ''));
  v_website    text := nullif(btrim(coalesce(p_website, '')), '');
  v_kurz       text := nullif(btrim(coalesce(p_kurzbeschreibung, '')), '');
  v_vorname    text := btrim(coalesce(p_vorname, ''));
  v_nachname   text := btrim(coalesce(p_nachname, ''));
  v_telefon    text := nullif(btrim(coalesce(p_telefon, '')), '');
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  -- Idempotenz
  select m.company_id into v_company_id from public.company_members m where m.user_id = v_uid;
  if v_company_id is not null then
    return jsonb_build_object('status', 'bereits_registriert', 'company_id', v_company_id);
  end if;

  -- Ein Konto hat genau eine Rolle (kein Schüler- oder Förderverein-Konto als Unternehmen)
  if exists (select 1 from public.student_profiles s where s.id = v_uid)
     or exists (select 1 from public.foerderverein_profiles f where f.id = v_uid) then
    raise exception 'EDUFY:ANDERE_ROLLE';
  end if;

  if char_length(v_name) < 2 or char_length(v_strasse) < 2 or char_length(v_ort) < 2
     or char_length(v_vorname) < 1 or char_length(v_nachname) < 1 then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if char_length(v_name) > 200 or char_length(v_strasse) > 200 or char_length(v_ort) > 100
     or char_length(v_vorname) > 100 or char_length(v_nachname) > 100
     or char_length(coalesce(v_kurz, '')) > 1000 or char_length(coalesce(v_telefon, '')) > 40 then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if v_plz !~ '^[0-9]{5}$' then
    raise exception 'EDUFY:UNGUELTIGE_PLZ';
  end if;
  if p_rechtsform is null or p_rechtsform not in ('einzelunternehmen', 'gbr', 'ohg', 'kg', 'gmbh',
       'gmbh_co_kg', 'ug', 'ag', 'eg', 'ev', 'oeffentlich', 'sonstige') then
    raise exception 'EDUFY:UNGUELTIGE_RECHTSFORM';
  end if;
  if p_branche is null or p_branche not in ('handwerk', 'industrie', 'bau', 'handel', 'it',
       'gesundheit_pflege', 'soziales', 'gastronomie_tourismus', 'logistik', 'finanzen_versicherung',
       'oeffentlicher_dienst', 'landwirtschaft_umwelt', 'medien_gestaltung', 'dienstleistung', 'sonstige') then
    raise exception 'EDUFY:UNGUELTIGE_BRANCHE';
  end if;
  if p_groesse is null or p_groesse not in ('1-9', '10-49', '50-249', '250+') then
    raise exception 'EDUFY:UNGUELTIGE_GROESSE';
  end if;
  if p_funktion is null or p_funktion not in ('inhaber', 'geschaeftsfuehrung', 'ausbildungsleitung',
       'personal', 'sonstiges') then
    raise exception 'EDUFY:UNGUELTIGE_FUNKTION';
  end if;
  if v_website is not null and v_website !~* '^https?://' then
    v_website := 'https://' || v_website;
  end if;
  if not public.edufy_website_gueltig(v_website) then
    raise exception 'EDUFY:UNGUELTIGE_WEBSITE';
  end if;
  if p_vertretung_bestaetigt is distinct from true then
    raise exception 'EDUFY:VERTRETUNG_FEHLT';
  end if;

  select u.email into v_email from auth.users u where u.id = v_uid;
  if v_email is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  begin
    insert into public.companies (name, rechtsform, branche, groesse, strasse, plz, ort,
                                  website, kurzbeschreibung, status, created_by)
    values (v_name, p_rechtsform, p_branche, p_groesse, v_strasse, v_plz, v_ort,
            v_website, v_kurz, 'registriert', v_uid)
    returning id into v_company_id;
  exception when unique_violation then
    raise exception 'EDUFY:FIRMA_BEREITS_REGISTRIERT';
  end;

  insert into public.company_members (user_id, company_id, rolle, vorname, nachname, funktion,
                                      email, telefon, vertretung_bestaetigt, datenschutzhinweis_am)
  values (v_uid, v_company_id, 'admin', v_vorname, v_nachname, p_funktion,
          v_email, v_telefon, true, now());

  return jsonb_build_object('status', 'angelegt', 'company_id', v_company_id);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: get_my_company – Stand für Bestätigungsseite und Dashboard
-- Rückgabe: null (kein Unternehmen) oder jsonb mit Profil, eigener Person
-- und pilot_laeuft (Status + Datum). Keine Pilot-Belegung anderer Firmen.
-- ---------------------------------------------------------------------
create or replace function public.get_my_company()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.company_members;
  v_c   public.companies;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  select * into v_m from public.company_members m where m.user_id = v_uid;
  if v_m.user_id is null then
    return null;
  end if;
  select * into v_c from public.companies c where c.id = v_m.company_id;
  return jsonb_build_object(
    'company', jsonb_build_object(
      'id', v_c.id, 'name', v_c.name, 'rechtsform', v_c.rechtsform, 'branche', v_c.branche,
      'groesse', v_c.groesse, 'strasse', v_c.strasse, 'plz', v_c.plz, 'ort', v_c.ort,
      'website', v_c.website, 'kurzbeschreibung', v_c.kurzbeschreibung,
      'status', v_c.status, 'pilot_start', v_c.pilot_start, 'pilot_ende', v_c.pilot_ende,
      'created_at', v_c.created_at),
    'pilot_laeuft', public.edufy_pilot_laeuft(v_c.status, v_c.pilot_ende),
    'heute', public.edufy_heute(),
    'bewerbung_extern_erlaubt', coalesce((select e.bewerbung_extern_erlaubt from public.unternehmen_einstellungen e where e.id), false),
    'aufrufe_max_pro_tag', (select e.aufrufe_max_pro_tag from public.unternehmen_einstellungen e where e.id),
    'member', jsonb_build_object(
      'vorname', v_m.vorname, 'nachname', v_m.nachname, 'funktion', v_m.funktion,
      'email', v_m.email, 'telefon', v_m.telefon, 'rolle', v_m.rolle));
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: list_partner_schools – Schulen mit aktivem Förderverein (nur Name/Ort)
-- Nur für Mitglieder laufender Pilotunternehmen.
-- ---------------------------------------------------------------------
create or replace function public.list_partner_schools()
returns table (id uuid, name text, ort text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company uuid := public.current_company_id();
  v_status  text;
  v_ende    date;
begin
  if auth.uid() is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  if v_company is null then
    raise exception 'EDUFY:KEIN_UNTERNEHMEN';
  end if;
  select c.status, c.pilot_ende into v_status, v_ende from public.companies c where c.id = v_company;
  if not public.edufy_pilot_laeuft(v_status, v_ende) then
    raise exception 'EDUFY:PILOT_NICHT_AKTIV';
  end if;
  return query
    select s.id, s.name, s.ort
      from public.schools s
      join public.foerdervereine f on f.school_id = s.id
     where f.status = 'aktiv'
     order by s.ort, s.name;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: school_stats(p_school_id) – nur Aggregate, k-anonym
-- * Nur Mitglieder laufender Pilotunternehmen, nur Schulen mit aktivem Förderverein.
-- * Gezählt werden nur Schülerkonten mit status = 'aktiv' und school_id = Schule
--   (Zuordnung nur serverseitig, z. B. Einladungslink F-002).
-- * Unter k (mind. 10) aktiven Konten: keine Zahlen, nur status 'zu_wenige'.
-- * Klassenstufen-Gruppen: Zellen < k unterdrückt; zusätzlich sekundäre
--   Unterdrückung (nie genau eine unterdrückte Zelle, Summe der unterdrückten
--   Zellen ≥ k), damit nichts aus der Gesamtzahl zurückgerechnet werden kann.
-- * Interessen (Merkliste, Berufe/Studium): nur wenn von Edufy freigegeben,
--   je Eintrag Anzahl verschiedener Konten ≥ k, höchstens 20 Einträge.
-- * Rate-Limit je Unternehmen und Tag (Einstellung statistik_abrufe_pro_tag).
-- Fehler: NICHT_ANGEMELDET, KEIN_UNTERNEHMEN, PILOT_NICHT_AKTIV,
--         SCHULE_NICHT_VERFUEGBAR, ZU_VIELE_ABFRAGEN
-- ---------------------------------------------------------------------
create or replace function public.school_stats(p_school_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_company   uuid;
  v_status    text;
  v_ende      date;
  v_k         int;
  v_limit     int;
  v_interessen_an boolean;
  v_schule    record;
  v_gesamt    int;
  v_abrufe    int;
  v_gruppen   text[] := array['5-7', '8', '9', '10', '11-13', 'fertig'];
  v_werte     int[]  := array[0, 0, 0, 0, 0, 0];
  v_unterdr   boolean[] := array[false, false, false, false, false, false];
  v_summe_u   int;
  v_anzahl_u  int;
  v_min_i     int;
  v_n         int;
  i           int;
  v_klassen   jsonb := '[]'::jsonb;
  v_interessen jsonb := null;
  v_weitere   boolean := false;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  v_company := public.current_company_id();
  if v_company is null then
    raise exception 'EDUFY:KEIN_UNTERNEHMEN';
  end if;
  select c.status, c.pilot_ende into v_status, v_ende from public.companies c where c.id = v_company;
  if not public.edufy_pilot_laeuft(v_status, v_ende) then
    raise exception 'EDUFY:PILOT_NICHT_AKTIV';
  end if;

  select s.id, s.name, s.ort into v_schule
    from public.schools s
    join public.foerdervereine f on f.school_id = s.id
   where s.id = p_school_id and f.status = 'aktiv';
  if not found then
    raise exception 'EDUFY:SCHULE_NICHT_VERFUEGBAR';
  end if;

  select greatest(10, e.statistik_k), e.statistik_abrufe_pro_tag, e.statistik_interessen_freigegeben
    into v_k, v_limit, v_interessen_an
    from public.unternehmen_einstellungen e where e.id;
  v_k := coalesce(v_k, 10);
  v_limit := coalesce(v_limit, 200);
  v_interessen_an := coalesce(v_interessen_an, false);

  select count(*) into v_abrufe from public.school_stats_abrufe a
   where a.company_id = v_company and a.abgerufen_am > now() - interval '24 hours';
  if v_abrufe >= v_limit then
    raise exception 'EDUFY:ZU_VIELE_ABFRAGEN';
  end if;
  insert into public.school_stats_abrufe (company_id, school_id, user_id) values (v_company, v_schule.id, v_uid);

  select count(*) into v_gesamt
    from public.student_profiles p
   where p.school_id = v_schule.id and p.status = 'aktiv';

  if v_gesamt < v_k then
    return jsonb_build_object(
      'status', 'zu_wenige', 'k', v_k,
      'schule', jsonb_build_object('name', v_schule.name, 'ort', v_schule.ort),
      'schueler_aktiv', null, 'klassenstufen', '[]'::jsonb,
      'interessen', null, 'interessen_freigegeben', v_interessen_an,
      'stand', now());
  end if;

  -- Klassenstufen-Gruppen zählen
  for i in 1..6 loop
    select count(*)::int into v_n
      from public.student_profiles p
     where p.school_id = v_schule.id and p.status = 'aktiv'
       and case v_gruppen[i]
             when '5-7'    then not p.schule_abgeschlossen and p.klassenstufe between 5 and 7
             when '8'      then not p.schule_abgeschlossen and p.klassenstufe = 8
             when '9'      then not p.schule_abgeschlossen and p.klassenstufe = 9
             when '10'     then not p.schule_abgeschlossen and p.klassenstufe = 10
             when '11-13'  then not p.schule_abgeschlossen and p.klassenstufe between 11 and 13
             else p.schule_abgeschlossen
           end;
    v_werte[i] := v_n;
  end loop;

  -- Primäre Unterdrückung: 0 < Wert < k (0 bleibt 0 – „keine“ verrät niemanden)
  for i in 1..6 loop
    v_unterdr[i] := v_werte[i] > 0 and v_werte[i] < v_k;
  end loop;

  -- Sekundäre Unterdrückung: solange genau eine Zelle unterdrückt ist oder die
  -- Summe der unterdrückten Zellen unter k liegt, die kleinste sichtbare Zelle > 0 dazunehmen
  loop
    v_summe_u := 0; v_anzahl_u := 0;
    for i in 1..6 loop
      if v_unterdr[i] then v_summe_u := v_summe_u + v_werte[i]; v_anzahl_u := v_anzahl_u + 1; end if;
    end loop;
    exit when v_anzahl_u = 0 or (v_anzahl_u >= 2 and v_summe_u >= v_k);
    v_min_i := null;
    for i in 1..6 loop
      if not v_unterdr[i] and v_werte[i] > 0 and (v_min_i is null or v_werte[i] < v_werte[v_min_i]) then
        v_min_i := i;
      end if;
    end loop;
    exit when v_min_i is null;   -- nichts mehr übrig: alles Unterdrückbare ist unterdrückt
    v_unterdr[v_min_i] := true;
  end loop;

  for i in 1..6 loop
    v_klassen := v_klassen || jsonb_build_object(
      'gruppe', v_gruppen[i],
      'anzahl', case when v_unterdr[i] then null else v_werte[i] end,
      'unterdrueckt', v_unterdr[i]);
  end loop;

  if v_interessen_an then
    select coalesce(jsonb_agg(jsonb_build_object('typ', t.typ, 'ref_id', t.ref_id, 'anzahl', t.n)
                              order by t.n desc, t.typ, t.ref_id), '[]'::jsonb)
      into v_interessen
      from (select f.typ, f.ref_id, count(distinct f.student_id)::int as n
              from public.student_favorites f
              join public.student_profiles p on p.id = f.student_id
             where p.school_id = v_schule.id and p.status = 'aktiv' and f.typ in ('beruf', 'studium')
             group by f.typ, f.ref_id
            having count(distinct f.student_id) >= v_k
             order by n desc, f.typ, f.ref_id
             limit 20) t;
    select exists (select 1
                     from public.student_favorites f
                     join public.student_profiles p on p.id = f.student_id
                    where p.school_id = v_schule.id and p.status = 'aktiv' and f.typ in ('beruf', 'studium')
                    group by f.typ, f.ref_id
                   having count(distinct f.student_id) < v_k)
      into v_weitere;
  end if;

  return jsonb_build_object(
    'status', 'ok', 'k', v_k,
    'schule', jsonb_build_object('name', v_schule.name, 'ort', v_schule.ort),
    -- Sicherheitsnetz: bliebe genau eine Zelle unterdrückt, verriete die Gesamtzahl sie
    'schueler_aktiv', case when v_anzahl_u = 1 then null else v_gesamt end,
    'klassenstufen', v_klassen,
    'interessen', v_interessen,
    'interessen_weitere_unterdrueckt', v_weitere,
    'interessen_freigegeben', v_interessen_an,
    'stand', now());
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: list_public_offers – öffentliche Angebotsliste (anon + angemeldet)
-- Nur veröffentlichte Angebote laufender Pilotunternehmen, Beginn nicht in
-- der Vergangenheit. Ohne interne Felder (Status, Pilotdaten, company_id,
-- created_by, Schul-IDs). Sichtbarkeit „schulen“ nur für angemeldete
-- Schülerkonten, die einer dieser Schulen zugeordnet sind.
-- Keine Sortierung nach Profilen (DSA Art. 28, Legal Frage 15): neueste zuerst.
-- U-006: + Vergütung; Bewerbungslink/-hinweis nur, wenn
-- unternehmen_einstellungen.bewerbung_extern_erlaubt (sonst null).
-- Rückgabetyp geändert → vorher löschen (create or replace reicht nicht).
-- ---------------------------------------------------------------------
drop function if exists public.list_public_offers();
create function public.list_public_offers()
returns table (
  id                 uuid,
  typ                text,
  titel              text,
  beschreibung       text,
  beruf_id           text,
  plz                text,
  ort                text,
  beginn             date,
  dauer              text,
  mindestalter       smallint,
  sichtbarkeit       text,
  plz_bereiche       text[],
  verguetung_euro_monat int,
  verguetung_text    text,
  bewerbung_url      text,
  bewerbung_hinweis  text,
  veroeffentlicht_am timestamptz,
  firma_name         text,
  firma_ort          text,
  firma_branche      text,
  firma_groesse      text,
  firma_website      text,
  firma_beschreibung text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_school uuid := null;
  v_extern boolean;
begin
  select coalesce(e.bewerbung_extern_erlaubt, false) into v_extern
    from public.unternehmen_einstellungen e where e.id;
  v_extern := coalesce(v_extern, false);
  if v_uid is not null then
    select p.school_id into v_school
      from public.student_profiles p
     where p.id = v_uid and p.status in ('wartet_auf_eltern', 'aktiv');
  end if;
  return query
    select o.id, o.typ, o.titel, o.beschreibung, o.beruf_id, o.plz, o.ort, o.beginn, o.dauer,
           o.mindestalter, o.sichtbarkeit, o.sichtbar_plz_bereiche,
           o.verguetung_euro_monat, o.verguetung_text,
           case when v_extern then o.bewerbung_url end,
           case when v_extern then o.bewerbung_hinweis end,
           o.veroeffentlicht_am,
           c.name, c.ort, c.branche, c.groesse, c.website, c.kurzbeschreibung
      from public.offers o
      join public.companies c on c.id = o.company_id
     where o.veroeffentlicht
       and public.edufy_pilot_laeuft(c.status, c.pilot_ende)
       and (o.beginn is null or o.beginn >= public.edufy_heute())
       and (o.sichtbarkeit in ('alle', 'region')
            or (o.sichtbarkeit = 'schulen' and v_school is not null and v_school = any (o.sichtbar_fuer_schulen)))
     order by o.veroeffentlicht_am desc nulls last, o.id
     limit 500;
end;
$$;

-- ---------------------------------------------------------------------
-- Zähler (U-006): edufy_offer_zaehlen – intern, nicht direkt aufrufbar
-- Zählt nur Angebote, die der Aufrufer laut list_public_offers sehen darf
-- (veröffentlicht, Pilot läuft, Beginn nicht vorbei, Sichtbarkeit passt).
-- Bewerbungsklicks nur, wenn ein Bewerbungsweg angezeigt wird.
-- Rate-Limit: höchstens aufrufe_max_pro_tag je Angebot, Art und Tag –
-- darüber wird still nicht mehr gezählt. Unbekannte/unsichtbare Angebote:
-- still nichts (keine Auskunft, ob es sie gibt). Speichert nichts außer
-- Angebot, Tag, Art und Anzahl.
-- ---------------------------------------------------------------------
create or replace function public.edufy_offer_zaehlen(p_offer_id uuid, p_art text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_school uuid := null;
  v_max    int;
  v_extern boolean;
  v_ok     boolean;
begin
  if p_offer_id is null or p_art is null or p_art not in ('detail', 'bewerbung') then
    return;
  end if;
  select e.aufrufe_max_pro_tag, e.bewerbung_extern_erlaubt into v_max, v_extern
    from public.unternehmen_einstellungen e where e.id;
  v_max := coalesce(v_max, 500);
  v_extern := coalesce(v_extern, false);
  if v_uid is not null then
    select p.school_id into v_school
      from public.student_profiles p
     where p.id = v_uid and p.status in ('wartet_auf_eltern', 'aktiv');
  end if;
  select exists (
    select 1 from public.offers o
      join public.companies c on c.id = o.company_id
     where o.id = p_offer_id
       and o.veroeffentlicht
       and public.edufy_pilot_laeuft(c.status, c.pilot_ende)
       and (o.beginn is null or o.beginn >= public.edufy_heute())
       and (o.sichtbarkeit in ('alle', 'region')
            or (o.sichtbarkeit = 'schulen' and v_school is not null and v_school = any (o.sichtbar_fuer_schulen)))
       and (p_art = 'detail'
            or (v_extern and (o.bewerbung_url is not null or o.bewerbung_hinweis is not null))))
    into v_ok;
  if not v_ok then
    return;
  end if;
  insert into public.offer_aufrufe as a (offer_id, tag, art, anzahl)
  values (p_offer_id, public.edufy_heute(), p_art, 1)
  on conflict (offer_id, tag, art) do update
    set anzahl = a.anzahl + 1
    where a.anzahl < v_max;
end;
$$;

-- Öffentlich (anon): Beschreibung eines Angebots wurde geöffnet
create or replace function public.offer_view(p_offer_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  select public.edufy_offer_zaehlen(p_offer_id, 'detail');
$$;

-- Öffentlich (anon): Klick auf „So bewirbst du dich“ (externer Link)
create or replace function public.offer_bewerbung_klick(p_offer_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  select public.edufy_offer_zaehlen(p_offer_id, 'bewerbung');
$$;

-- Unternehmen: Summen der letzten p_tage Tage (Standard 30, heute eingeschlossen)
-- je eigenem Angebot. Auch nach dem Pilot lesbar (eigene Zahlen).
create or replace function public.offer_stats(p_tage int default 30)
returns table (offer_id uuid, aufrufe int, bewerbung_klicks int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company uuid := public.current_company_id();
  v_tage    int := least(greatest(coalesce(p_tage, 30), 1), 400);
begin
  if auth.uid() is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  if v_company is null then
    raise exception 'EDUFY:KEIN_UNTERNEHMEN';
  end if;
  return query
    select o.id,
           coalesce(sum(a.anzahl) filter (where a.art = 'detail'), 0)::int,
           coalesce(sum(a.anzahl) filter (where a.art = 'bewerbung'), 0)::int
      from public.offers o
      left join public.offer_aufrufe a
        on a.offer_id = o.id and a.tag > public.edufy_heute() - v_tage
     where o.company_id = v_company
     group by o.id;
end;
$$;

-- U-008: Monatssummen je eigenem Angebot seit Pilotstart (höchstens die
-- gespeicherten 400 Tage). Nur Monate mit Zählungen; leere Monate ergänzt
-- das Dashboard. Auch nach dem Pilot lesbar (eigene Zahlen). Gelöschte
-- Angebote sind nicht enthalten (Zähler werden mit dem Angebot gelöscht).
-- Rückgabe: offer_id, monat (erster Tag des Monats), aufrufe (= Beschreibung
-- geöffnet), bewerbung_klicks (= Klicks auf „Zur Bewerbung“).
create or replace function public.offer_stats_monate()
returns table (offer_id uuid, monat date, aufrufe int, bewerbung_klicks int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company uuid := public.current_company_id();
  v_start   date;
begin
  if auth.uid() is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  if v_company is null then
    raise exception 'EDUFY:KEIN_UNTERNEHMEN';
  end if;
  select c.pilot_start into v_start from public.companies c where c.id = v_company;
  return query
    select a.offer_id,
           date_trunc('month', a.tag::timestamp)::date,
           coalesce(sum(a.anzahl) filter (where a.art = 'detail'), 0)::int,
           coalesce(sum(a.anzahl) filter (where a.art = 'bewerbung'), 0)::int
      from public.offer_aufrufe a
      join public.offers o on o.id = a.offer_id
     where o.company_id = v_company
       and (v_start is null or a.tag >= v_start)
       and a.tag > public.edufy_heute() - 400
     group by a.offer_id, date_trunc('month', a.tag::timestamp)::date
     order by 2, 1;
end;
$$;

-- Aufräumen (Routine, nur Edufy): Tageszähler älter als 400 Tage löschen
create or replace function public.edufy_offer_aufrufe_aufraeumen()
returns int
language sql
volatile
security definer
set search_path = ''
as $$
  with d as (delete from public.offer_aufrufe a where a.tag < public.edufy_heute() - 400 returning 1)
  select count(*)::int from d;
$$;

-- ---------------------------------------------------------------------
-- RPC: admin_set_company_status – nur Edufy (service_role / SQL Editor)
-- Setzt Status; bei pilot_aktiv greifen Limit und Pilotdaten (Trigger).
-- ---------------------------------------------------------------------
create or replace function public.admin_set_company_status(
  p_company_id  uuid,
  p_status      text,
  p_pilot_start date default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_c public.companies;
begin
  if p_status is null or p_status not in ('registriert', 'pilot_aktiv', 'abgelehnt', 'beendet') then
    raise exception 'EDUFY:UNGUELTIGER_STATUS';
  end if;
  update public.companies c
     set status = p_status,
         pilot_start = case when p_status = 'pilot_aktiv' and c.status <> 'pilot_aktiv'
                            then coalesce(p_pilot_start, c.pilot_start) else c.pilot_start end,
         -- Pilot beendet vor dem geplanten Ende → Ende auf gestern bzw. heute begrenzen
         pilot_ende = case when p_status = 'beendet' and c.pilot_ende is not null and c.pilot_ende > public.edufy_heute()
                           then greatest(c.pilot_start, public.edufy_heute()) else c.pilot_ende end
   where c.id = p_company_id
  returning * into v_c;
  if v_c.id is null then
    raise exception 'EDUFY:UNBEKANNTES_UNTERNEHMEN';
  end if;
  return jsonb_build_object('id', v_c.id, 'name', v_c.name, 'status', v_c.status,
                            'pilot_start', v_c.pilot_start, 'pilot_ende', v_c.pilot_ende);
end;
$$;

-- ---------------------------------------------------------------------
-- Ausführungsrechte
-- ---------------------------------------------------------------------
-- Interne Hilfen: niemand außer Eigentümer/service_role
-- edufy_heute/edufy_pilot_laeuft: rein, werden im Angebots-Trigger (invoker) gebraucht
revoke execute on function public.edufy_heute() from public, anon;
grant  execute on function public.edufy_heute() to authenticated, service_role;
revoke execute on function public.edufy_pilot_laeuft(text, date) from public, anon;
grant  execute on function public.edufy_pilot_laeuft(text, date) to authenticated, service_role;
revoke execute on function public.edufy_pilot_plaetze_belegt(uuid) from public, anon, authenticated;
grant  execute on function public.edufy_pilot_plaetze_belegt(uuid) to service_role;
revoke execute on function public.edufy_schulen_aktiv(uuid[]) from public, anon;
grant  execute on function public.edufy_schulen_aktiv(uuid[]) to authenticated, service_role;
revoke execute on function public.edufy_companies_status_pruefen() from public, anon, authenticated;
revoke execute on function public.edufy_companies_angebote_zurueckziehen() from public, anon, authenticated;
revoke execute on function public.edufy_offers_pruefen() from public, anon, authenticated;
revoke execute on function public.admin_set_company_status(uuid, text, date) from public, anon, authenticated;
grant  execute on function public.admin_set_company_status(uuid, text, date) to service_role;

-- Prüffunktionen in CHECK-Constraints: rein, ohne Datenzugriff – für Unternehmen ausführbar
revoke execute on function public.edufy_plz_bereiche_gueltig(text[]) from public, anon;
grant  execute on function public.edufy_plz_bereiche_gueltig(text[]) to authenticated, service_role;
revoke execute on function public.edufy_website_gueltig(text) from public, anon;
grant  execute on function public.edufy_website_gueltig(text) to authenticated, service_role;
revoke execute on function public.edufy_bewerbung_url_gueltig(text) from public, anon;
grant  execute on function public.edufy_bewerbung_url_gueltig(text) to authenticated, service_role;

-- Policy-Hilfen und RPCs für angemeldete Nutzer
revoke execute on function public.current_company_id() from public, anon;
grant  execute on function public.current_company_id() to authenticated, service_role;
revoke execute on function public.current_company_rolle() from public, anon;
grant  execute on function public.current_company_rolle() to authenticated, service_role;
revoke execute on function public.edufy_company_darf_bearbeiten() from public, anon;
grant  execute on function public.edufy_company_darf_bearbeiten() to authenticated, service_role;
revoke execute on function public.register_company(text, text, text, text, text, text, text, text, text,
  text, text, text, text, boolean) from public, anon;
grant  execute on function public.register_company(text, text, text, text, text, text, text, text, text,
  text, text, text, text, boolean) to authenticated;
revoke execute on function public.get_my_company() from public, anon;
grant  execute on function public.get_my_company() to authenticated;
revoke execute on function public.list_partner_schools() from public, anon;
grant  execute on function public.list_partner_schools() to authenticated;
revoke execute on function public.school_stats(uuid) from public, anon;
grant  execute on function public.school_stats(uuid) to authenticated;

-- Öffentlich: nur die Angebotsliste und die anonymen Zähler (U-006)
revoke execute on function public.list_public_offers() from public;
grant  execute on function public.list_public_offers() to anon, authenticated;
revoke execute on function public.edufy_offer_zaehlen(uuid, text) from public, anon, authenticated;
grant  execute on function public.edufy_offer_zaehlen(uuid, text) to service_role;
revoke execute on function public.offer_view(uuid) from public;
grant  execute on function public.offer_view(uuid) to anon, authenticated;
revoke execute on function public.offer_bewerbung_klick(uuid) from public;
grant  execute on function public.offer_bewerbung_klick(uuid) to anon, authenticated;
revoke execute on function public.offer_stats(int) from public, anon;
grant  execute on function public.offer_stats(int) to authenticated;
revoke execute on function public.offer_stats_monate() from public, anon;
grant  execute on function public.offer_stats_monate() to authenticated;
revoke execute on function public.edufy_offer_aufrufe_aufraeumen() from public, anon, authenticated;
grant  execute on function public.edufy_offer_aufrufe_aufraeumen() to service_role;

commit;
