-- =====================================================================
-- Edufy – Schema Schülerkonto, Eltern-Freigabe (unter 16), Merkliste, Pläne
-- Datei: supabase_setup.sql   (Aufgaben S-002, S-005, S-009, S-015)
--
-- Einspielen: Supabase → SQL Editor → kompletten Inhalt einfügen → „Run“.
-- Die Datei ist idempotent (mehrfach ausführbar, ohne Daten zu löschen) und
-- migriert einen Stand aus S-002 automatisch (neue Spalten, Constraints,
-- geänderte Funktionssignaturen).
-- Reihenfolge zu supabase_schulen_foerdervereine.sql ist egal. Läuft diese
-- Datei VOR dem Förderverein-Schema, fehlt nur der Fremdschlüssel
-- student_profiles.school_id → schools.id. Dann diese Datei nach dem
-- Förderverein-Schema einfach noch einmal ausführen (Hinweis im Log).
-- S-015 (Schulzuordnung über Einladungslink) prüft zur Laufzeit, ob
-- public.edufy_schule_einladbar(uuid) aus dem Förderverein-Schema existiert;
-- fehlt sie, wird die Schulangabe ignoriert (kein Fehler).
--
-- Zusätzlich nötig: Edge Function supabase/functions/schueler-eltern-freigabe
-- (Eltern-Mail verschicken; bei Ablehnung/Widerruf das Kind informieren und
-- dann löschen – siehe Kopf der index.ts). Nach diesem Update NEU deployen.
-- S-009: Edge Function supabase/functions/schueler-aufraeumen (täglicher
-- Lauf der Löschfristen, Einrichtung siehe docs/BETRIEB.md).
--
-- Entscheidungen, die hier umgesetzt sind (Marcus 2026-11-25 und 2026-11-29)
-- --------------------------------------------------------------------------
-- * Schülerinnen und Schüler nutzen Edufy kostenlos.
-- * M-1 Mindestalter 12 (großzügig gerechnet, ab dem Geburtsmonat).
-- * Unter 16: Konto startet mit status = 'wartet_auf_eltern' (eingeschränkt).
--   Ein Elternteil gibt per E-Mail-Link frei → status = 'aktiv'.
-- * M-2 Wartende Konten bleiben eingeschränkt bestehen (KEINE automatische
--   Löschung nach 30 Tagen). Ablehnung oder Widerruf durch die Eltern (Kind
--   unter 16) ⇒ Konto wird gelöscht; das Kind bekommt vorher eine Mail
--   (E-SK-5). Das geht NUR über die Edge Function (service_role), damit die
--   Mail sicher vor der Löschung verschickt wird.
-- * M-3 Die Eltern geben nur das Konto frei. Eine spätere Kontaktfunktion
--   braucht eine eigene Freigabe (eigene Tabelle/Spalte, nicht diese).
-- * M-4 Ab dem „sicheren“ 16. Geburtstag ist der Eltern-Link wirkungslos:
--   keine Freigabe, kein Widerruf, keine Löschung mehr über den Token. Die
--   Selbstfreischaltung mit 16 bleibt. M-5 keine Eltern-Info bei 16/17.
-- * Ab 16 (bei Registrierung): status = 'aktiv', keine Eltern-Adresse.
-- * Funktionen mit Außenwirkung (spätere Kontaktaufnahme) nur bei
--   status = 'aktiv' → current_student_is_active(). Merkliste und Pläne sind
--   unkritisch und auch für wartende Konten erlaubt.
-- * Datensparsamkeit: nur Vorname, Geburtsmonat + -jahr (kein Tag), Klasse
--   bzw. „mit der Schule fertig“, Schulform, freiwillig Schule (Freitext) und
--   PLZ. Die E-Mail-Adresse steht nur im Auth-Konto (auth.users).
-- * Kein Klartext-Token in der Datenbank: nur der SHA-256-Hash. IP-Adresse
--   und Browserkennung werden NICHT gespeichert. Nachweis (Art. 7 Abs. 1
--   DSGVO): Zeitpunkt, Eltern-E-Mail, Name, Bestätigung der Sorgeberechtigung,
--   Version der Seite UND der Mail (Legal 6.0, R-S13).
-- * R-S6 / Legal 3.6: Wird ein Konto gelöscht, archiviert ein Trigger erteilte
--   Freigaben in parental_consent_nachweise (ohne Fremdschlüssel, ohne
--   Kinderdaten, nur pseudonyme Konto-ID) bis zum Ende des dritten
--   Kalenderjahres. Zugriff nur service_role (GF/DSB über das Dashboard).
-- * R-S15: „Ich kenne dieses Kind nicht“ → Adresse aus der Anfrage löschen,
--   Hash der Adresse 12 Monate auf parental_email_sperrliste.
-- * M-7 / S-009: Löschung nach 24 Monaten ohne Anmeldung, Vorwarnung per
--   Mail 30 Tage vorher (student_profiles.loeschwarnung_gesendet_am; wird
--   bei der nächsten Anmeldung zurückgesetzt).
-- * S-009 Fristen (Legal 3.6, datenschutz.html) – Funktionen schueler_aufraeumen_*,
--   nur service_role, idempotent, Rückgabe = Anzahl betroffener Zeilen,
--   p_dry_run = true zählt nur:
--     - Eltern-Adresse aus ersetzten/fehlgeschlagenen/abgelaufenen, nicht
--       erteilten Anfragen 7 Tage nach ersetzt_am/Fehlschlag/ablauf_am löschen
--       (Token-Hash ersetzter Links ebenso; der Link einer nur abgelaufenen
--       Anfrage bleibt zum Ablehnen nutzbar)
--     - token_hash erteilter Freigaben, sobald das Kind sicher 16 ist → null
--     - Nachweise nach aufbewahren_bis löschen
--     - Sperrliste nach gesperrt_bis löschen
--     - Schülerkonten mit unbestätigter E-Mail-Adresse nach 7 Tagen löschen
--     - inaktive Konten (24 Monate, Vorwarnung ≥ 30 Tage vorher) löschen
--     - betrieb_protokoll nach 13 Monaten löschen
-- * S-015 Schulzuordnung: Kommt ein Schüler über den Einladungslink eines
--   aktiven Fördervereins (registrierung-schueler.html#schule=<school_id>),
--   setzt register_student student_profiles.school_id – aber nur, wenn
--   edufy_schule_einladbar() true liefert (sonst still ignoriert). Der
--   Schüler kann die Zuordnung im Dashboard abwählen bzw. später entfernen
--   (schueler_schulzuordnung_entfernen). Direkt setzen kann er school_id
--   nicht (keine Spaltenrechte). Die Freitext-Schulangabe bleibt für
--   Schüler ohne Einladung.
--
-- Alter (nur Monat + Jahr bekannt)
-- --------------------------------
-- * „Sicher 16“ erst ab dem Monat NACH dem Geburtsmonat (vorsichtig).
-- * Mindestalter 12 großzügig (ab dem Geburtsmonat).
-- * Gerechnet wird immer serverseitig mit dem Datum in Europe/Berlin.
--
-- Sicherheitskonzept
-- ------------------
-- * Jede Tabelle hat RLS aktiviert und ausdrücklich definierte Policies.
-- * anon hat KEINE Tabellenrechte. anon darf nur: get_parental_consent_info,
--   confirm_parental_consent, parental_consent_unbekannt (nur mit Token).
--   Ablehnen/Widerrufen (= Löschen) nur über die Edge Function.
-- * authenticated (Schüler) liest nur das eigene Profil, die eigenen
--   Freigabe-Anfragen (ohne Token-Hash), die eigene Merkliste und die eigenen
--   Pläne. Status, Geburtsdaten, school_id und Freigabe-Felder ändern
--   ausschließlich security-definer-Funktionen.
-- * Fehler werden als 'EDUFY:<CODE>' gemeldet, die Seiten übersetzen sie.
--
-- Registrierungsablauf (Frontend: registrierung-schueler.html)
-- ------------------------------------------------------------
-- 1. supabase.auth.signUp({ email, password, options: { data: {
--      rolle: 'schueler', registrierung: { vorname, geburtsjahr, geburtsmonat,
--      klassenstufe, schule_fertig, schulform, schule_name, plz, eltern_email,
--      datenschutz_version, school_id } }, emailRedirectTo: '<Domain>/dashboard-schueler.html' } })
-- 2a. Session vorhanden: sofort rpc('register_student', {...}); bei unter 16
--     danach functions.invoke('schueler-eltern-freigabe').
-- 2b. Keine Session (E-Mail-Bestätigung an): dashboard-schueler.html holt
--     register_student nach der Bestätigung nach und leert die Metadaten.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Hilfsfunktion: updated_at automatisch setzen
-- (identisch zu supabase_schulen_foerdervereine.sql – doppelt ist unschädlich)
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
-- Interne Hilfsfunktionen (nicht für Nutzer aufrufbar, siehe revoke unten)
-- ---------------------------------------------------------------------
-- Volle Monate seit dem Ersten des Geburtsmonats (Datum Europe/Berlin)
create or replace function public.edufy_schueler_monate_seit_geburt(p_jahr int, p_monat int)
returns int
language sql
stable
set search_path = ''
as $$
  select (extract(year from (now() at time zone 'Europe/Berlin'))::int * 12
          + extract(month from (now() at time zone 'Europe/Berlin'))::int)
       - (p_jahr * 12 + p_monat);
$$;

-- Alter, das sicher erreicht ist (vorsichtig: Geburtstag im Geburtsmonat
-- gilt erst im Folgemonat als erreicht). Grundlage für die 16-Jahres-Grenze.
create or replace function public.edufy_schueler_alter_sicher(p_jahr int, p_monat int)
returns int
language sql
stable
set search_path = ''
as $$
  select floor((public.edufy_schueler_monate_seit_geburt(p_jahr, p_monat) - 1) / 12.0)::int;
$$;

-- Höchstmögliches Alter (Geburtstag am 1. des Monats). Grundlage für das Mindestalter.
create or replace function public.edufy_schueler_alter_max(p_jahr int, p_monat int)
returns int
language sql
stable
set search_path = ''
as $$
  select floor(public.edufy_schueler_monate_seit_geburt(p_jahr, p_monat) / 12.0)::int;
$$;

-- SHA-256 (hex) eines Link-Tokens. Dieselbe Berechnung macht die Edge Function.
create or replace function public.edufy_token_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- Grobe E-Mail-Prüfung (die echte Prüfung ist der Versand)
create or replace function public.edufy_email_gueltig(p_email text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_email is not null
     and char_length(p_email) between 6 and 254
     and p_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$';
$$;

-- E-Mail teilweise verdecken (für die Eltern-Seite): l***@beispiel.de
create or replace function public.edufy_email_maskieren(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
           when p_email is null or position('@' in p_email) < 2 then null
           else left(p_email, 1) || '***' || substring(p_email from position('@' in p_email))
         end;
$$;


-- Prüfwert einer E-Mail-Adresse für die Sperrliste (klein geschrieben, ohne Leerzeichen)
create or replace function public.edufy_email_hash(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select public.edufy_token_hash(lower(btrim(coalesce(p_email, ''))));
$$;

-- Ende des dritten Kalenderjahres nach einem Zeitpunkt (Aufbewahrung Nachweis, Legal 3.6)
create or replace function public.edufy_ende_drittes_jahr(p_ts timestamptz)
returns date
language sql
stable
set search_path = ''
as $$
  select make_date(extract(year from (p_ts at time zone 'Europe/Berlin'))::int + 3, 12, 31);
$$;

-- Erlaubte Schulformen (gleiche Liste in registrierung-schueler.html,
-- dashboard-schueler.html, eltern-freigabe.html und der Edge Function)
create or replace function public.edufy_schulform_gueltig(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p in ('hauptschule', 'realschule', 'gymnasium', 'gesamtschule',
               'oberschule', 'gemeinschaftsschule', 'foerderschule',
               'berufsbildende_schule', 'fachoberschule', 'berufsoberschule',
               'berufliches_gymnasium', 'sonstige');
$$;

-- ---------------------------------------------------------------------
-- Tabelle: student_profiles – Schülerkonto (1:1 zu auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.student_profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  vorname                text not null check (char_length(vorname) between 1 and 50),
  geburtsjahr            smallint not null check (geburtsjahr between 1990 and 2100),
  geburtsmonat           smallint not null check (geburtsmonat between 1 and 12),
  klassenstufe           smallint null,
  schule_abgeschlossen   boolean not null default false,
  schulform              text not null,
  -- Zuordnung zu einer registrierten Schule: nur serverseitig (z. B. später über
  -- Einladungslink des Fördervereins, F-002). Fremdschlüssel siehe unten.
  school_id              uuid null,
  schule_name            text null check (schule_name is null or char_length(schule_name) between 2 and 200),
  plz                    text null check (plz is null or plz ~ '^[0-9]{5}$'),
  status                 text not null default 'wartet_auf_eltern'
                           constraint student_profiles_status_check
                           check (status in ('wartet_auf_eltern', 'aktiv', 'gesperrt')),
  freigabe_art           text null check (freigabe_art is null or freigabe_art in (
                           'ab_16_bei_registrierung', 'eltern', 'selbst_ab_16')),
  aktiviert_am           timestamptz null,
  datenschutzhinweis_am  timestamptz not null default now(),
  datenschutzhinweis_version text null,
  letzte_aktivitaet_am   timestamptz null,
  loeschwarnung_gesendet_am timestamptz null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- Migration vom Stand S-002 (idempotent)
alter table public.student_profiles add column if not exists schule_abgeschlossen boolean not null default false;
alter table public.student_profiles add column if not exists datenschutzhinweis_version text null;
alter table public.student_profiles add column if not exists letzte_aktivitaet_am timestamptz null;
alter table public.student_profiles add column if not exists loeschwarnung_gesendet_am timestamptz null;
alter table public.student_profiles alter column klassenstufe drop not null;

alter table public.student_profiles drop constraint if exists student_profiles_klassenstufe_check;
alter table public.student_profiles drop constraint if exists student_profiles_klasse_check;
alter table public.student_profiles add constraint student_profiles_klasse_check
  check ((schule_abgeschlossen and klassenstufe is null)
         or (not schule_abgeschlossen and klassenstufe between 5 and 13));
alter table public.student_profiles drop constraint if exists student_profiles_schulform_check;
alter table public.student_profiles add constraint student_profiles_schulform_check
  check (public.edufy_schulform_gueltig(schulform));
alter table public.student_profiles drop constraint if exists student_profiles_dsh_version_check;
alter table public.student_profiles add constraint student_profiles_dsh_version_check
  check (datenschutzhinweis_version is null or char_length(datenschutzhinweis_version) <= 40);

comment on table public.student_profiles is
  'Schülerkonten; id = auth.users.id. Nur Vorname, Geburtsmonat/-jahr, Klasse bzw. Schule abgeschlossen, Schulform, freiwillig Schule und PLZ.';
comment on column public.student_profiles.status is
  'wartet_auf_eltern = unter 16, Eltern-Freigabe steht aus (eingeschränkt: keine Unternehmenskontakte); '
  'aktiv = ab 16 oder Eltern haben freigegeben; gesperrt = durch Support gesperrt. Nur serverseitig änderbar.';
comment on column public.student_profiles.freigabe_art is
  'Wie das Konto aktiv wurde: ab_16_bei_registrierung, eltern (E-Mail-Link) oder selbst_ab_16 (später 16 geworden; '
  'auch gesetzt, wenn ein von den Eltern freigegebenes Konto 16 wird).';
comment on column public.student_profiles.klassenstufe is 'Klasse 5–13; null, wenn schule_abgeschlossen = true.';
comment on column public.student_profiles.schule_abgeschlossen is '„Ich bin schon fertig mit der Schule“ (dann keine Klasse).';
comment on column public.student_profiles.schule_name is 'Freiwillige Freitext-Angabe der Schule (keine Prüfung, keine Zuordnung).';
comment on column public.student_profiles.school_id is
  'Zuordnung zu einer Schule (S-015): nur über register_student nach Einladungslink eines aktiven Fördervereins '
  '(edufy_schule_einladbar); entfernen über schueler_schulzuordnung_entfernen. Nicht direkt änderbar.';
comment on column public.student_profiles.datenschutzhinweis_am is
  'Zeitpunkt, zu dem die Registrierung mit angezeigtem Datenschutzhinweis abgeschickt wurde.';
comment on column public.student_profiles.datenschutzhinweis_version is
  'Version des Datenschutzhinweises der Registrierung, z. B. schueler-dsh-v1-2026-11-29 (R-S13).';
comment on column public.student_profiles.letzte_aktivitaet_am is
  'Letzte Nutzung des Kontos (höchstens einmal täglich aktualisiert) – Grundlage für die Löschung nach 24 Monaten Inaktivität (M-7, S-009).';
comment on column public.student_profiles.loeschwarnung_gesendet_am is
  'Zeitpunkt der Vorwarnmail vor der Löschung wegen Inaktivität (S-009). Gilt nur, wenn sie nach der letzten Aktivität liegt; '
  'wird bei der nächsten Anmeldung (get_my_student_account) auf null gesetzt. Nur serverseitig.';

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
  before update on public.student_profiles
  for each row execute function public.edufy_set_updated_at();

-- Fremdschlüssel zu schools nur, wenn das Förderverein-Schema schon existiert
do $$
begin
  if to_regclass('public.schools') is null then
    raise notice 'student_profiles.school_id: Tabelle public.schools fehlt noch – Fremdschlüssel nicht angelegt. Nach supabase_schulen_foerdervereine.sql diese Datei erneut ausführen.';
  elsif not exists (select 1 from pg_constraint
                    where conname = 'student_profiles_school_id_fkey'
                      and conrelid = 'public.student_profiles'::regclass) then
    alter table public.student_profiles
      add constraint student_profiles_school_id_fkey
      foreign key (school_id) references public.schools (id) on delete set null;
  end if;
end;
$$;

create index if not exists student_profiles_school_idx on public.student_profiles (school_id);
create index if not exists student_profiles_aktivitaet_idx on public.student_profiles (letzte_aktivitaet_am);

-- ---------------------------------------------------------------------
-- Tabelle: parental_consents – Eltern-Freigaben (eine Zeile je verschickten Link)
-- ---------------------------------------------------------------------
create table if not exists public.parental_consents (
  id                          uuid primary key default gen_random_uuid(),
  student_id                  uuid not null references public.student_profiles (id) on delete cascade,
  -- null nach „Ich kenne dieses Kind nicht“ (Adresse gelöscht)
  eltern_email                text null check (eltern_email is null or char_length(eltern_email) between 3 and 254),
  -- SHA-256 (hex) des Link-Tokens. NIE den Klartext-Token speichern.
  -- null = Anfrage angelegt, E-Mail noch nicht verschickt (oder Link entwertet).
  token_hash                  text null check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$'),
  angefragt_am                timestamptz not null default now(),
  versand_versuch_am          timestamptz null,
  mail_gesendet_am            timestamptz null,
  versand_fehlgeschlagen_am   timestamptz null,
  ablauf_am                   timestamptz null,
  -- Version des Mailtexts, mit dem dieser Link verschickt wurde (Legal 6.0)
  mail_text_version           text null,
  -- Nachweis der Freigabe (Art. 7 Abs. 1, Art. 8 Abs. 2 DSGVO)
  bestaetigt_am               timestamptz null,
  eltern_name                 text null check (eltern_name is null or char_length(eltern_name) between 2 and 100),
  sorgeberechtigt_bestaetigt  boolean null,
  text_version                text null check (text_version is null or char_length(text_version) <= 40),
  abgelehnt_am                timestamptz null,
  widerrufen_am               timestamptz null,
  -- „Ich kenne dieses Kind nicht“
  unbekannt_am                timestamptz null,
  -- Link ungültig, weil ein neuerer verschickt wurde bzw. das Konto anders aktiv wurde
  ersetzt_am                  timestamptz null,
  constraint parental_consents_nachweis_check
    check (bestaetigt_am is null or (eltern_name is not null and sorgeberechtigt_bestaetigt is true))
);

-- Migration vom Stand S-002
alter table public.parental_consents alter column eltern_email drop not null;
alter table public.parental_consents add column if not exists mail_text_version text null;
alter table public.parental_consents add column if not exists unbekannt_am timestamptz null;
alter table public.parental_consents drop constraint if exists parental_consents_mail_version_check;
alter table public.parental_consents add constraint parental_consents_mail_version_check
  check (mail_text_version is null or char_length(mail_text_version) <= 40);

comment on table public.parental_consents is
  'Eltern-Freigaben für Schülerkonten unter 16. Eine Zeile je Link. Nur Token-Hash, keine IP/Browserkennung.';
comment on column public.parental_consents.token_hash is 'SHA-256 (hex) des Tokens aus dem E-Mail-Link. Der Klartext existiert nur in der E-Mail.';
comment on column public.parental_consents.ablauf_am is
  'Bis dahin kann über den Link freigegeben werden (14 Tage). Ablehnen geht auch danach, solange der Link nicht ersetzt und das Kind unter 16 ist.';
comment on column public.parental_consents.text_version is 'Versionsstand des Freigabetexts auf eltern-freigabe.html (Nachweis).';
comment on column public.parental_consents.mail_text_version is 'Versionsstand der Eltern-Mail, mit der dieser Link verschickt wurde (Nachweis).';
comment on column public.parental_consents.unbekannt_am is '„Ich kenne dieses Kind nicht“: Adresse und Token-Hash wurden entfernt, Adresse steht 12 Monate auf der Sperrliste.';

create unique index if not exists parental_consents_token_hash_uniq
  on public.parental_consents (token_hash) where token_hash is not null;
create index if not exists parental_consents_student_idx
  on public.parental_consents (student_id, angefragt_am desc);
create index if not exists parental_consents_eltern_email_idx
  on public.parental_consents (lower(eltern_email), versand_versuch_am);

-- ---------------------------------------------------------------------
-- Tabelle: parental_consent_nachweise – Nachweis erteilter Freigaben nach
-- Kontolöschung (R-S6, Legal 3.6). KEIN Fremdschlüssel (überlebt die
-- Löschkaskade), keine Kinderdaten, nur die frühere Konto-ID als Pseudonym.
-- Frist: bis aufbewahren_bis (Ende des dritten Kalenderjahres nach Widerruf
-- bzw. Löschung); Löschung der abgelaufenen Zeilen: schueler_aufraeumen_nachweise (S-009).
-- ---------------------------------------------------------------------
create table if not exists public.parental_consent_nachweise (
  id                          uuid primary key default gen_random_uuid(),
  konto_ref                   uuid not null,
  consent_ref                 uuid not null,
  eltern_name                 text null,
  eltern_email                text null,
  sorgeberechtigt_bestaetigt  boolean null,
  bestaetigt_am               timestamptz not null,
  text_version                text null,
  mail_text_version           text null,
  widerrufen_am               timestamptz null,
  konto_geloescht_am          timestamptz not null default now(),
  loeschgrund                 text not null
                                constraint parental_consent_nachweise_loeschgrund_check
                                check (loeschgrund in ('widerruf_eltern', 'konto_selbst', 'inaktivitaet', 'sonstiges')),
  kind_informiert             boolean null,
  aufbewahren_bis             date not null,
  constraint parental_consent_nachweise_consent_uniq unique (consent_ref)
);
-- Migration: Löschgrund inaktivitaet (S-009)
alter table public.parental_consent_nachweise drop constraint if exists parental_consent_nachweise_loeschgrund_check;
alter table public.parental_consent_nachweise add constraint parental_consent_nachweise_loeschgrund_check
  check (loeschgrund in ('widerruf_eltern', 'konto_selbst', 'inaktivitaet', 'sonstiges'));
create index if not exists parental_consent_nachweise_frist_idx on public.parental_consent_nachweise (aufbewahren_bis);
comment on table public.parental_consent_nachweise is
  'Nachweis erteilter Eltern-Freigaben nach Löschung des Kontos (Art. 5 Abs. 2, 7 Abs. 1, 17 Abs. 3 lit. e DSGVO). '
  'Nur service_role (GF/DSB). Ohne Vorname/Kontodaten des Kindes. Löschen nach aufbewahren_bis (S-009).';

-- ---------------------------------------------------------------------
-- Tabelle: parental_email_sperrliste – „Ich kenne dieses Kind nicht“ (R-S15)
-- Nur Hash der Adresse, 12 Monate.
-- ---------------------------------------------------------------------
create table if not exists public.parental_email_sperrliste (
  email_hash    text primary key check (email_hash ~ '^[0-9a-f]{64}$'),
  gesperrt_am   timestamptz not null default now(),
  gesperrt_bis  timestamptz not null
);
comment on table public.parental_email_sperrliste is
  'SHA-256 von Eltern-Adressen, die „Ich kenne dieses Kind nicht“ gewählt haben. Keine Anfragen bis gesperrt_bis (12 Monate). Nur serverseitig.';

-- ---------------------------------------------------------------------
-- Tabelle: student_favorites – Merkliste (Berufe, Studiengänge, Förderungen)
-- ---------------------------------------------------------------------
create table if not exists public.student_favorites (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null default auth.uid() references public.student_profiles (id) on delete cascade,
  typ         text not null check (typ in ('beruf', 'studium', 'foerderung')),
  -- id aus data/berufe.json, data/studium.json bzw. data/foerderungen.json (kebab-case)
  ref_id      text not null check (ref_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  created_at  timestamptz not null default now(),
  constraint student_favorites_uniq unique (student_id, typ, ref_id)
);
comment on table public.student_favorites is 'Merkliste eines Schülerkontos. ref_id verweist auf die id in data/*.json.';

-- ---------------------------------------------------------------------
-- Tabelle: student_plans – persönliche Pläne (max. 3 je Konto)
-- auswahl  = { schulform, klasse, bereich }  (je Text oder null, wie im Navigator)
-- schritte = [ { titel, erledigt, faellig_am (YYYY-MM-DD | null), notiz (≤ 280) } ], max. 20
-- ---------------------------------------------------------------------
create or replace function public.edufy_plan_auswahl_gueltig(p jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    return false;
  end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('schulform', 'klasse', 'bereich') then
      return false;
    end if;
    if jsonb_typeof(p -> k) not in ('string', 'null') then
      return false;
    end if;
    if jsonb_typeof(p -> k) = 'string' and char_length(p ->> k) > 80 then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create or replace function public.edufy_plan_schritte_gueltig(p jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  s  jsonb;
  k  text;
  d  date;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 20 then
    return false;
  end if;
  for s in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(s) <> 'object' then
      return false;
    end if;
    for k in select jsonb_object_keys(s) loop
      if k not in ('titel', 'erledigt', 'faellig_am', 'notiz') then
        return false;
      end if;
    end loop;
    if jsonb_typeof(s -> 'titel') is distinct from 'string'
       or char_length(btrim(s ->> 'titel')) not between 1 and 120 then
      return false;
    end if;
    if jsonb_typeof(s -> 'erledigt') is distinct from 'boolean' then
      return false;
    end if;
    if coalesce(jsonb_typeof(s -> 'faellig_am'), 'null') <> 'null' then
      if jsonb_typeof(s -> 'faellig_am') <> 'string'
         or (s ->> 'faellig_am') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        return false;
      end if;
      begin
        d := (s ->> 'faellig_am')::date;
      exception when others then
        return false;
      end;
      if extract(year from d) not between 2000 and 2100 then
        return false;
      end if;
    end if;
    if coalesce(jsonb_typeof(s -> 'notiz'), 'null') <> 'null' then
      if jsonb_typeof(s -> 'notiz') <> 'string' or char_length(s ->> 'notiz') > 280 then
        return false;
      end if;
    end if;
  end loop;
  return true;
end;
$$;

create table if not exists public.student_plans (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null default auth.uid() references public.student_profiles (id) on delete cascade,
  titel       text not null check (char_length(btrim(titel)) between 1 and 120),
  -- id eines Wegs aus data/bildungswege.json (z. B. msa-ausbildung--gymnasium)
  weg_id      text not null check (weg_id ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  auswahl     jsonb not null default '{}'::jsonb
                constraint student_plans_auswahl_check check (public.edufy_plan_auswahl_gueltig(auswahl)),
  schritte    jsonb not null default '[]'::jsonb
                constraint student_plans_schritte_check check (public.edufy_plan_schritte_gueltig(schritte)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.student_plans is
  'Persönliche Pläne eines Schülerkontos (max. 3). weg_id = id aus data/bildungswege.json; '
  'schritte mit titel, erledigt, faellig_am, notiz (≤ 280 Zeichen, Freitext des Kindes).';
create index if not exists student_plans_student_idx on public.student_plans (student_id, updated_at desc);

drop trigger if exists student_plans_set_updated_at on public.student_plans;
create trigger student_plans_set_updated_at
  before update on public.student_plans
  for each row execute function public.edufy_set_updated_at();

-- Höchstens 3 Pläne je Konto – auch bei parallelen Aufrufen (Sperre je Konto)
create or replace function public.edufy_student_plans_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('edufy_student_plans:' || new.student_id::text));
  if (select count(*) from public.student_plans p where p.student_id = new.student_id) >= 3 then
    raise exception 'EDUFY:PLAN_LIMIT';
  end if;
  return new;
end;
$$;
drop trigger if exists student_plans_limit on public.student_plans;
create trigger student_plans_limit
  before insert on public.student_plans
  for each row execute function public.edufy_student_plans_limit();

-- ---------------------------------------------------------------------
-- Trigger: erteilte Freigabe vor dem Löschen archivieren (R-S6, Legal 3.6)
-- Greift auch in der Löschkaskade (auth.users → student_profiles → parental_consents).
-- Löschgrund kommt aus der Transaktions-Einstellung edufy.loeschgrund.
-- ---------------------------------------------------------------------
create or replace function public.edufy_consent_nachweis_archivieren()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grund text := nullif(current_setting('edufy.loeschgrund', true), '');
  v_info  text := nullif(current_setting('edufy.kind_informiert', true), '');
begin
  if old.bestaetigt_am is null then
    return old;
  end if;
  if v_grund is null or v_grund not in ('widerruf_eltern', 'konto_selbst', 'inaktivitaet') then
    v_grund := 'sonstiges';
  end if;
  insert into public.parental_consent_nachweise (
    konto_ref, consent_ref, eltern_name, eltern_email, sorgeberechtigt_bestaetigt,
    bestaetigt_am, text_version, mail_text_version, widerrufen_am,
    konto_geloescht_am, loeschgrund, kind_informiert, aufbewahren_bis)
  values (
    old.student_id, old.id, old.eltern_name, old.eltern_email, old.sorgeberechtigt_bestaetigt,
    old.bestaetigt_am, old.text_version, old.mail_text_version, old.widerrufen_am,
    now(), v_grund,
    case when v_info is null then null else v_info = 'true' end,
    public.edufy_ende_drittes_jahr(now()))
  on conflict (consent_ref) do nothing;
  return old;
end;
$$;
drop trigger if exists parental_consents_nachweis_archivieren on public.parental_consents;
create trigger parental_consents_nachweis_archivieren
  before delete on public.parental_consents
  for each row execute function public.edufy_consent_nachweis_archivieren();

-- ---------------------------------------------------------------------
-- Hilfsfunktionen für Policies und spätere Funktionen
-- ---------------------------------------------------------------------
-- Ist das eigene Schülerkonto nutzbar (vorhanden, nicht gesperrt)?
create or replace function public.edufy_schueler_konto_nutzbar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.student_profiles p
                 where p.id = auth.uid() and p.status in ('wartet_auf_eltern', 'aktiv'));
$$;

-- Darf der angemeldete Nutzer etwas auf die Merkliste setzen? (höchstens 200 Einträge)
create or replace function public.edufy_schueler_darf_merken()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.edufy_schueler_konto_nutzbar()
     and (select count(*) from public.student_favorites f where f.student_id = auth.uid()) < 200;
$$;

-- Für alles mit Außenwirkung (z. B. spätere Kontaktaufnahme zu Unternehmen):
-- true nur bei status = 'aktiv'. Neue Funktionen/Policies MÜSSEN das prüfen.
-- Achtung M-3: Für Kinder unter 16 braucht die Kontaktfunktion zusätzlich
-- eine eigene Eltern-Freigabe – diese Funktion allein reicht dafür NICHT.
create or replace function public.current_student_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.student_profiles p
                 where p.id = auth.uid() and p.status = 'aktiv');
$$;

-- Steht eine Eltern-Adresse auf der Sperrliste?
create or replace function public.edufy_eltern_email_gesperrt(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.parental_email_sperrliste s
                 where s.email_hash = public.edufy_email_hash(p_email) and s.gesperrt_bis > now());
$$;

-- ---------------------------------------------------------------------
-- Row Level Security aktivieren
-- ---------------------------------------------------------------------
alter table public.student_profiles           enable row level security;
alter table public.parental_consents          enable row level security;
alter table public.student_favorites          enable row level security;
alter table public.student_plans              enable row level security;
alter table public.parental_consent_nachweise enable row level security;
alter table public.parental_email_sperrliste  enable row level security;

-- ---------------------------------------------------------------------
-- Tabellenrechte (zusätzlich zu RLS). Supabase vergibt standardmäßig alle
-- Rechte an anon/authenticated – deshalb erst alles entziehen.
-- ---------------------------------------------------------------------
revoke all on public.student_profiles, public.parental_consents, public.student_favorites,
              public.student_plans, public.parental_consent_nachweise, public.parental_email_sperrliste
  from anon, authenticated;

-- Profil: lesen; ändern nur unkritische Felder (nicht status, Geburtsdaten, school_id, Zeitstempel)
grant select on public.student_profiles to authenticated;
grant update (vorname, klassenstufe, schule_abgeschlossen, schulform, schule_name, plz)
  on public.student_profiles to authenticated;

-- Freigabe-Anfragen: nur lesen, ohne Token-Hash und ohne Namen des Elternteils
grant select (id, student_id, eltern_email, angefragt_am, mail_gesendet_am,
              versand_fehlgeschlagen_am, ablauf_am, bestaetigt_am, abgelehnt_am,
              widerrufen_am, unbekannt_am, ersetzt_am)
  on public.parental_consents to authenticated;

-- Merkliste: lesen, hinzufügen (student_id kommt aus dem Default auth.uid()), löschen
grant select, delete on public.student_favorites to authenticated;
grant insert (typ, ref_id) on public.student_favorites to authenticated;

-- Pläne: lesen, anlegen, ändern (nur Inhalte), löschen
grant select, delete on public.student_plans to authenticated;
grant insert (titel, weg_id, auswahl, schritte) on public.student_plans to authenticated;
grant update (titel, weg_id, auswahl, schritte) on public.student_plans to authenticated;

-- Nachweise und Sperrliste: keinerlei Rechte für anon/authenticated (nur service_role)

-- ---------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------
-- student_profiles: nur eigenes Profil (kein INSERT – nur über register_student;
-- kein DELETE – nur über delete_my_student_account)
drop policy if exists "student_profiles_select_eigenes" on public.student_profiles;
create policy "student_profiles_select_eigenes" on public.student_profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "student_profiles_update_eigenes" on public.student_profiles;
create policy "student_profiles_update_eigenes" on public.student_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- parental_consents: nur eigene Anfragen lesen (Schreiben nur über Funktionen)
drop policy if exists "parental_consents_select_eigene" on public.parental_consents;
create policy "parental_consents_select_eigene" on public.parental_consents
  for select to authenticated
  using (student_id = auth.uid());

-- student_favorites: nur eigene Einträge
drop policy if exists "student_favorites_select_eigene" on public.student_favorites;
create policy "student_favorites_select_eigene" on public.student_favorites
  for select to authenticated
  using (student_id = auth.uid());

drop policy if exists "student_favorites_insert_eigene" on public.student_favorites;
create policy "student_favorites_insert_eigene" on public.student_favorites
  for insert to authenticated
  with check (student_id = auth.uid() and public.edufy_schueler_darf_merken());

drop policy if exists "student_favorites_delete_eigene" on public.student_favorites;
create policy "student_favorites_delete_eigene" on public.student_favorites
  for delete to authenticated
  using (student_id = auth.uid());

-- student_plans: nur eigene Pläne (Anzahl begrenzt der Trigger student_plans_limit)
drop policy if exists "student_plans_select_eigene" on public.student_plans;
create policy "student_plans_select_eigene" on public.student_plans
  for select to authenticated
  using (student_id = auth.uid());

drop policy if exists "student_plans_insert_eigene" on public.student_plans;
create policy "student_plans_insert_eigene" on public.student_plans
  for insert to authenticated
  with check (student_id = auth.uid() and public.edufy_schueler_konto_nutzbar());

drop policy if exists "student_plans_update_eigene" on public.student_plans;
create policy "student_plans_update_eigene" on public.student_plans
  for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.edufy_schueler_konto_nutzbar());

drop policy if exists "student_plans_delete_eigene" on public.student_plans;
create policy "student_plans_delete_eigene" on public.student_plans
  for delete to authenticated
  using (student_id = auth.uid());

-- Nachweise und Sperrliste: ausdrücklich kein Zugriff für anon/authenticated
drop policy if exists "parental_consent_nachweise_kein_zugriff" on public.parental_consent_nachweise;
create policy "parental_consent_nachweise_kein_zugriff" on public.parental_consent_nachweise
  for all to anon, authenticated
  using (false) with check (false);

drop policy if exists "parental_email_sperrliste_kein_zugriff" on public.parental_email_sperrliste;
create policy "parental_email_sperrliste_kein_zugriff" on public.parental_email_sperrliste
  for all to anon, authenticated
  using (false) with check (false);

-- ---------------------------------------------------------------------
-- Alte Signaturen aus S-002 entfernen (Signatur geändert bzw. ersetzt)
-- ---------------------------------------------------------------------
drop function if exists public.register_student(text, int, int, int, text, text, text, text);
-- S-015: register_student hat jetzt zusätzlich p_school_id (alte Signatur entfernen)
drop function if exists public.register_student(text, int, int, int, boolean, text, text, text, text, text);
drop function if exists public.schueler_eltern_mail_vorbereiten(uuid, text, text);
-- Ablehnen/Widerrufen/Löschen per Token durfte anon direkt – jetzt nur noch
-- über die Edge Function (Kind wird vorher informiert, E-SK-5).
drop function if exists public.revoke_parental_consent(text, boolean);

-- ---------------------------------------------------------------------
-- RPC: register_student – legt das Schülerkonto an (security definer)
-- Fehler: NICHT_ANGEMELDET, ANDERE_ROLLE, PFLICHTFELD, UNGUELTIGES_GEBURTSDATUM,
--   ZU_JUNG, UNGUELTIGE_KLASSE, UNGUELTIGE_SCHULFORM, UNGUELTIGE_PLZ,
--   ELTERN_EMAIL_FEHLT, ELTERN_EMAIL_UNGUELTIG, ELTERN_EMAIL_GLEICH, ELTERN_EMAIL_GESPERRT
-- p_schule_fertig = true → p_klassenstufe wird ignoriert (null gespeichert).
-- p_school_id (S-015, aus dem Einladungslink): wird nur übernommen, wenn
--   public.edufy_schule_einladbar(p_school_id) existiert und true liefert
--   (Schule hat einen aktiven Förderverein). Sonst still ignoriert.
-- Rückgabe (nichts Geheimes!): jsonb { status: 'angelegt' | 'bereits_registriert',
--   konto_status, eltern_freigabe_noetig, eltern_mail_ausstehend }
-- ---------------------------------------------------------------------
create or replace function public.register_student(
  p_vorname              text,
  p_geburtsjahr          int,
  p_geburtsmonat         int,
  p_klassenstufe         int,
  p_schule_fertig        boolean,
  p_schulform            text,
  p_schule_name          text,
  p_plz                  text,
  p_eltern_email         text,
  p_datenschutz_version  text,
  p_school_id            uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid          uuid := auth.uid();
  v_email        text;
  v_status       text;
  v_vorname      text := btrim(coalesce(p_vorname, ''));
  v_schule       text := nullif(btrim(coalesce(p_schule_name, '')), '');
  v_plz          text := nullif(btrim(coalesce(p_plz, '')), '');
  v_eltern       text := lower(nullif(btrim(coalesce(p_eltern_email, '')), ''));
  v_fertig       boolean := coalesce(p_schule_fertig, false);
  v_klasse       int := case when coalesce(p_schule_fertig, false) then null else p_klassenstufe end;
  v_dsh          text := left(nullif(btrim(coalesce(p_datenschutz_version, '')), ''), 40);
  v_monate       int;
  v_unter_16     boolean;
  v_fv_konto     boolean := false;
  v_school       uuid := null;
  v_einladbar    boolean := false;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  -- Idempotenz: Profil gibt es schon → nur Stand zurückgeben
  select p.status into v_status from public.student_profiles p where p.id = v_uid;
  if v_status is not null then
    return jsonb_build_object(
      'status', 'bereits_registriert',
      'konto_status', v_status,
      'eltern_freigabe_noetig', v_status = 'wartet_auf_eltern',
      'eltern_mail_ausstehend', exists (
        select 1 from public.parental_consents c
        where c.student_id = v_uid and c.token_hash is null and c.eltern_email is not null
          and c.abgelehnt_am is null and c.widerrufen_am is null and c.ersetzt_am is null));
  end if;

  -- Ein Förderverein-Konto ist kein Schülerkonto
  if to_regclass('public.foerderverein_profiles') is not null then
    execute 'select exists (select 1 from public.foerderverein_profiles where id = $1)'
      into v_fv_konto using v_uid;
    if v_fv_konto then
      raise exception 'EDUFY:ANDERE_ROLLE';
    end if;
  end if;

  -- Eingaben prüfen
  if char_length(v_vorname) < 1 or char_length(v_vorname) > 50
     or p_geburtsjahr is null or p_geburtsmonat is null
     or (v_klasse is null and not v_fertig) or p_schulform is null then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if p_geburtsmonat not between 1 and 12 or p_geburtsjahr not between 1990 and 2100 then
    raise exception 'EDUFY:UNGUELTIGES_GEBURTSDATUM';
  end if;
  v_monate := public.edufy_schueler_monate_seit_geburt(p_geburtsjahr, p_geburtsmonat);
  if v_monate < 0 or public.edufy_schueler_alter_max(p_geburtsjahr, p_geburtsmonat) > 30 then
    raise exception 'EDUFY:UNGUELTIGES_GEBURTSDATUM';
  end if;
  -- M-1: Mindestalter 12 (großzügig: Geburtstag am Ersten des Monats angenommen)
  if public.edufy_schueler_alter_max(p_geburtsjahr, p_geburtsmonat) < 12 then
    raise exception 'EDUFY:ZU_JUNG';
  end if;
  if not v_fertig and v_klasse not between 5 and 13 then
    raise exception 'EDUFY:UNGUELTIGE_KLASSE';
  end if;
  if not public.edufy_schulform_gueltig(p_schulform) then
    raise exception 'EDUFY:UNGUELTIGE_SCHULFORM';
  end if;
  if v_schule is not null and (char_length(v_schule) < 2 or char_length(v_schule) > 200) then
    raise exception 'EDUFY:PFLICHTFELD';
  end if;
  if v_plz is not null and v_plz !~ '^[0-9]{5}$' then
    raise exception 'EDUFY:UNGUELTIGE_PLZ';
  end if;

  select lower(u.email) into v_email from auth.users u where u.id = v_uid;
  if v_email is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;

  -- S-015: Schulzuordnung nur bei einladbarer Schule (Prüfung zur Laufzeit,
  -- weil das Förderverein-Schema evtl. noch nicht eingespielt ist)
  if p_school_id is not null
     and to_regprocedure('public.edufy_schule_einladbar(uuid)') is not null then
    execute 'select public.edufy_schule_einladbar($1)' into v_einladbar using p_school_id;
    if coalesce(v_einladbar, false) then
      v_school := p_school_id;
    end if;
  end if;

  v_unter_16 := public.edufy_schueler_alter_sicher(p_geburtsjahr, p_geburtsmonat) < 16;
  if v_unter_16 then
    if v_eltern is null then
      raise exception 'EDUFY:ELTERN_EMAIL_FEHLT';
    end if;
    if not public.edufy_email_gueltig(v_eltern) then
      raise exception 'EDUFY:ELTERN_EMAIL_UNGUELTIG';
    end if;
    if v_eltern = v_email then
      raise exception 'EDUFY:ELTERN_EMAIL_GLEICH';
    end if;
    if public.edufy_eltern_email_gesperrt(v_eltern) then
      raise exception 'EDUFY:ELTERN_EMAIL_GESPERRT';
    end if;
  end if;

  begin
    insert into public.student_profiles (id, vorname, geburtsjahr, geburtsmonat, klassenstufe,
                                         schule_abgeschlossen, schulform, schule_name, plz, school_id,
                                         status, freigabe_art, aktiviert_am,
                                         datenschutzhinweis_am, datenschutzhinweis_version,
                                         letzte_aktivitaet_am)
    values (v_uid, v_vorname, p_geburtsjahr, p_geburtsmonat, v_klasse,
            v_fertig, p_schulform, v_schule, v_plz, v_school,
            case when v_unter_16 then 'wartet_auf_eltern' else 'aktiv' end,
            case when v_unter_16 then null else 'ab_16_bei_registrierung' end,
            case when v_unter_16 then null else now() end,
            now(), v_dsh, now());
  exception when unique_violation then
    -- paralleler Aufruf hat das Profil gerade angelegt
    select p.status into v_status from public.student_profiles p where p.id = v_uid;
    return jsonb_build_object('status', 'bereits_registriert', 'konto_status', v_status,
                              'eltern_freigabe_noetig', v_status = 'wartet_auf_eltern',
                              'eltern_mail_ausstehend', v_status = 'wartet_auf_eltern');
  end;

  -- Ab 16 wird die Eltern-Adresse bewusst nicht gespeichert
  if v_unter_16 then
    insert into public.parental_consents (student_id, eltern_email)
    values (v_uid, v_eltern);
  end if;

  return jsonb_build_object(
    'status', 'angelegt',
    'konto_status', case when v_unter_16 then 'wartet_auf_eltern' else 'aktiv' end,
    'eltern_freigabe_noetig', v_unter_16,
    'eltern_mail_ausstehend', v_unter_16);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: get_my_student_account – eigener Stand für das Dashboard
-- Nebenwirkungen (deshalb volatile):
--   * letzte_aktivitaet_am höchstens einmal je Tag aktualisieren (M-7) und
--     eine Vorwarnung vor der Löschung wegen Inaktivität zurücksetzen (S-009)
--   * Von den Eltern freigegebenes Konto ist sicher 16 → freigabe_art =
--     'selbst_ab_16' (Legal 3.3 (2)); ab jetzt entscheidet das Kind selbst.
-- Rückgabe: null (noch kein Profil) oder jsonb mit Profil und Freigabe-Stand
-- eltern.zustand: nicht_gesendet | wird_gesendet | gesendet | abgelaufen |
--   fehlgeschlagen | ersetzt | unbekannt | bestaetigt | adresse_geloescht
--   (S-009: Adresse 7 Tage nach Ablauf/Ersetzen gelöscht → neue Adresse nötig)
--   (| abgelehnt | widerrufen nur Altbestand)
-- schule_zuordnung (S-015): null oder { schulname, ort } der zugeordneten
--   Schule (keine IDs nach außen)
-- ---------------------------------------------------------------------
create or replace function public.get_my_student_account()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_p     public.student_profiles%rowtype;
  v_c     public.parental_consents%rowtype;
  v_n24   int := 0;
  v_zust  text;
  v_elt   jsonb := null;
  v_ab16  boolean;
  v_neu16 boolean := false;
  v_schule jsonb := null;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  select * into v_p from public.student_profiles p where p.id = v_uid;
  if not found then
    return null;
  end if;

  v_ab16 := public.edufy_schueler_alter_sicher(v_p.geburtsjahr, v_p.geburtsmonat) >= 16;

  if v_p.letzte_aktivitaet_am is null or v_p.letzte_aktivitaet_am < now() - interval '1 day'
     or v_p.loeschwarnung_gesendet_am is not null then
    update public.student_profiles
       set letzte_aktivitaet_am = now(), loeschwarnung_gesendet_am = null
     where id = v_uid;
  end if;
  if v_ab16 and v_p.status = 'aktiv' and v_p.freigabe_art = 'eltern' then
    update public.student_profiles set freigabe_art = 'selbst_ab_16' where id = v_uid;
    v_p.freigabe_art := 'selbst_ab_16';
    v_neu16 := true;
  end if;

  select * into v_c from public.parental_consents c
  where c.student_id = v_uid order by c.angefragt_am desc limit 1;
  if found then
    select count(*) into v_n24 from public.parental_consents c
    where c.student_id = v_uid and c.versand_versuch_am > now() - interval '24 hours';
    v_zust := case
      when v_c.widerrufen_am is not null then 'widerrufen'
      when v_c.bestaetigt_am is not null then 'bestaetigt'
      when v_c.abgelehnt_am is not null then 'abgelehnt'
      when v_c.unbekannt_am is not null then 'unbekannt'
      when v_c.eltern_email is null then 'adresse_geloescht'
      when v_c.mail_gesendet_am is null and v_c.versand_fehlgeschlagen_am is not null then 'fehlgeschlagen'
      when v_c.ersetzt_am is not null then 'ersetzt'
      when v_c.token_hash is null then 'nicht_gesendet'
      when v_c.mail_gesendet_am is null then 'wird_gesendet'
      when v_c.ablauf_am < now() then 'abgelaufen'
      else 'gesendet' end;
    v_elt := jsonb_build_object(
      'eltern_email', v_c.eltern_email,
      'zustand', v_zust,
      'angefragt_am', v_c.angefragt_am,
      'mail_gesendet_am', v_c.mail_gesendet_am,
      'ablauf_am', v_c.ablauf_am,
      'bestaetigt_am', v_c.bestaetigt_am,
      'anfragen_24h', v_n24,
      'anfragen_moeglich', greatest(0, 3 - v_n24));
  end if;

  -- S-015: zugeordnete Schule (schools evtl. noch nicht vorhanden → dynamisch)
  if v_p.school_id is not null and to_regclass('public.schools') is not null then
    execute 'select jsonb_build_object(''schulname'', s.name, ''ort'', s.ort)
               from public.schools s where s.id = $1'
      into v_schule using v_p.school_id;
  end if;

  return jsonb_build_object(
    'vorname', v_p.vorname,
    'geburtsjahr', v_p.geburtsjahr,
    'geburtsmonat', v_p.geburtsmonat,
    'klassenstufe', v_p.klassenstufe,
    'schule_abgeschlossen', v_p.schule_abgeschlossen,
    'schulform', v_p.schulform,
    'schule_name', v_p.schule_name,
    'plz', v_p.plz,
    'status', v_p.status,
    'freigabe_art', v_p.freigabe_art,
    'aktiviert_am', v_p.aktiviert_am,
    'created_at', v_p.created_at,
    'eltern', v_elt,
    'ab_16', v_ab16,
    'gerade_16_geworden', v_neu16,
    'schule_zuordnung', v_schule,
    'kann_selbst_freigeben', v_p.status = 'wartet_auf_eltern' and v_ab16);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: schueler_schulzuordnung_entfernen – S-015: eigene Schulzuordnung
-- entfernen (school_id = null). Idempotent. Wieder zuordnen geht nur über
-- einen neuen Einladungslink (derzeit nur bei der Registrierung).
-- Rückgabe: jsonb { entfernt: boolean }
-- ---------------------------------------------------------------------
create or replace function public.schueler_schulzuordnung_entfernen()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n   int := 0;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  if not exists (select 1 from public.student_profiles p where p.id = v_uid) then
    raise exception 'EDUFY:KEIN_SCHUELERKONTO';
  end if;
  update public.student_profiles set school_id = null
   where id = v_uid and school_id is not null;
  get diagnostics v_n = row_count;
  return jsonb_build_object('entfernt', v_n > 0);
end;
$$;

-- ---------------------------------------------------------------------
-- NUR Edge Function (Service-Role): Link-Token-Hash hinterlegen, Rate-Limit
-- prüfen und die Daten für die Eltern-Mail liefern.
-- Fehler: KEIN_SCHUELERKONTO, GESPERRT, KEINE_FREIGABE_NOETIG,
--   ELTERN_EMAIL_FEHLT, ELTERN_EMAIL_UNGUELTIG, ELTERN_EMAIL_GLEICH,
--   ELTERN_EMAIL_GESPERRT, UNGUELTIGER_HASH, LIMIT_ERREICHT
-- Rate-Limit: höchstens 3 Versandversuche je Schülerkonto und höchstens
-- 5 je Eltern-Adresse (über alle Konten) in 24 Stunden.
-- Ältere, noch offene Links werden nach erfolgreichem Versand ungültig (ersetzt_am).
-- ---------------------------------------------------------------------
create or replace function public.schueler_eltern_mail_vorbereiten(
  p_student_id    uuid,
  p_token_hash    text,
  p_eltern_email  text,
  p_mail_version  text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p        public.student_profiles%rowtype;
  v_c        public.parental_consents%rowtype;
  v_email    text;
  v_eltern   text := lower(nullif(btrim(coalesce(p_eltern_email, '')), ''));
  v_vers     text := left(nullif(btrim(coalesce(p_mail_version, '')), ''), 40);
  v_id       uuid;
  v_ablauf   timestamptz := now() + interval '14 days';
begin
  -- Zeile sperren: parallele Aufrufe laufen nacheinander (Rate-Limit sicher)
  select * into v_p from public.student_profiles p where p.id = p_student_id for update;
  if not found then
    raise exception 'EDUFY:KEIN_SCHUELERKONTO';
  end if;
  if v_p.status = 'gesperrt' then
    raise exception 'EDUFY:GESPERRT';
  end if;
  if v_p.status <> 'wartet_auf_eltern' then
    raise exception 'EDUFY:KEINE_FREIGABE_NOETIG';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'EDUFY:UNGUELTIGER_HASH';
  end if;

  select * into v_c from public.parental_consents c
  where c.student_id = p_student_id order by c.angefragt_am desc limit 1;

  if v_eltern is null then
    v_eltern := lower(v_c.eltern_email);
  end if;
  if v_eltern is null then
    raise exception 'EDUFY:ELTERN_EMAIL_FEHLT';
  end if;
  if not public.edufy_email_gueltig(v_eltern) then
    raise exception 'EDUFY:ELTERN_EMAIL_UNGUELTIG';
  end if;
  select lower(u.email) into v_email from auth.users u where u.id = p_student_id;
  if v_eltern = v_email then
    raise exception 'EDUFY:ELTERN_EMAIL_GLEICH';
  end if;
  if public.edufy_eltern_email_gesperrt(v_eltern) then
    raise exception 'EDUFY:ELTERN_EMAIL_GESPERRT';
  end if;

  if (select count(*) from public.parental_consents c
      where c.student_id = p_student_id
        and c.versand_versuch_am > now() - interval '24 hours') >= 3
     or (select count(*) from public.parental_consents c
         where lower(c.eltern_email) = v_eltern
           and c.versand_versuch_am > now() - interval '24 hours') >= 5 then
    raise exception 'EDUFY:LIMIT_ERREICHT';
  end if;

  if v_c.id is not null and v_c.token_hash is null and v_c.eltern_email is not null
     and v_c.abgelehnt_am is null and v_c.widerrufen_am is null and v_c.ersetzt_am is null
     and v_c.bestaetigt_am is null and v_c.unbekannt_am is null then
    -- Anfrage aus der Registrierung: erster Versand
    update public.parental_consents
       set token_hash = p_token_hash, eltern_email = v_eltern, versand_versuch_am = now(),
           ablauf_am = v_ablauf, mail_gesendet_am = null, versand_fehlgeschlagen_am = null,
           mail_text_version = v_vers
     where id = v_c.id
    returning id into v_id;
  else
    -- Erneut senden: neuen Link anlegen. Ältere offene Links werden erst nach
    -- erfolgreichem Versand ungültig (schueler_eltern_mail_ergebnis), damit ein
    -- fehlgeschlagener Versand keinen gültigen Link zerstört.
    insert into public.parental_consents (student_id, eltern_email, token_hash,
                                          versand_versuch_am, ablauf_am, mail_text_version)
    values (p_student_id, v_eltern, p_token_hash, now(), v_ablauf, v_vers)
    returning id into v_id;
  end if;

  -- Nur Vorname für die Mail (R-S8: Einzelangaben stehen nur auf der Seite)
  return jsonb_build_object(
    'consent_id', v_id,
    'eltern_email', v_eltern,
    'vorname', v_p.vorname,
    'ablauf_am', v_ablauf);
end;
$$;

-- NUR Edge Function: Versandergebnis festhalten. Erfolg → ältere offene Links
-- ungültig; Fehler → nur dieser (nie zugestellte) Link wird ungültig.
create or replace function public.schueler_eltern_mail_ergebnis(p_consent_id uuid, p_erfolg boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_erfolg then
    update public.parental_consents set mail_gesendet_am = now(), versand_fehlgeschlagen_am = null
     where id = p_consent_id;
    -- Ältere offene Links desselben Kontos ungültig machen
    update public.parental_consents o
       set ersetzt_am = now()
      from public.parental_consents n
     where n.id = p_consent_id and o.student_id = n.student_id and o.id <> n.id
       and o.ersetzt_am is null and o.bestaetigt_am is null
       and o.abgelehnt_am is null and o.widerrufen_am is null;
  else
    update public.parental_consents set versand_fehlgeschlagen_am = now(), token_hash = null,
                                        ersetzt_am = now()
     where id = p_consent_id and bestaetigt_am is null;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Interne Hilfe: Freigabe-Zeile zu einem Link-Token finden
-- ---------------------------------------------------------------------
create or replace function public.edufy_consent_zum_token(p_token text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Token: 43 Zeichen base64url (32 Byte); großzügig prüfen, nur Länge
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 200 then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  select c.id into v_id from public.parental_consents c
  where c.token_hash = public.edufy_token_hash(p_token);
  if v_id is null then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  return v_id;
end;
$$;

-- Interne Hilfe: Zustand eines Links aus Sicht der Eltern
--   ab_16 hat Vorrang (M-4): der Link ist dann wirkungslos.
create or replace function public.edufy_consent_zustand(p_c public.parental_consents, p_p public.student_profiles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_c.widerrufen_am is not null then 'widerrufen'
    when p_c.abgelehnt_am is not null then 'abgelehnt'
    when p_c.unbekannt_am is not null then 'unbekannt'
    when public.edufy_schueler_alter_sicher(p_p.geburtsjahr, p_p.geburtsmonat) >= 16 then 'ab_16'
    when p_c.bestaetigt_am is not null then 'bestaetigt'
    when p_c.ersetzt_am is not null then 'ersetzt'
    when p_c.ablauf_am is null or p_c.ablauf_am < now() then 'abgelaufen'
    else 'offen' end;
$$;

-- ---------------------------------------------------------------------
-- RPC (anon): get_parental_consent_info – was wird freigegeben? Stand des Links
-- Rückgabe: { zustand: offen | bestaetigt | abgelaufen | ersetzt | ab_16
--             (| abgelehnt | widerrufen | unbekannt nur Altbestand),
--   kind: {...} (nur bei offen/bestaetigt vollständig, bei abgelaufen nur
--   Vorname, sonst null),
--   aktionen: { freigeben, ablehnen, widerrufen, unbekannt } }
-- ---------------------------------------------------------------------
create or replace function public.get_parental_consent_info(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_c     public.parental_consents%rowtype;
  v_p     public.student_profiles%rowtype;
  v_email text;
  v_zust  text;
  v_kind  jsonb;
begin
  v_id := public.edufy_consent_zum_token(p_token);
  select * into v_c from public.parental_consents c where c.id = v_id;
  select * into v_p from public.student_profiles p where p.id = v_c.student_id;
  select u.email into v_email from auth.users u where u.id = v_c.student_id;

  v_zust := public.edufy_consent_zustand(v_c, v_p);

  if v_zust in ('offen', 'bestaetigt') then
    v_kind := jsonb_build_object(
      'vorname', v_p.vorname,
      'geburtsmonat', v_p.geburtsmonat,
      'geburtsjahr', v_p.geburtsjahr,
      'klassenstufe', v_p.klassenstufe,
      'schule_abgeschlossen', v_p.schule_abgeschlossen,
      'schulform', v_p.schulform,
      'schule_name', v_p.schule_name,
      'plz', v_p.plz,
      'email_maskiert', public.edufy_email_maskieren(v_email),
      'konto_seit', v_p.created_at,
      'konto_status', v_p.status);
  elsif v_zust = 'abgelaufen' then
    v_kind := jsonb_build_object('vorname', v_p.vorname);
  else
    -- ersetzt: Link ging evtl. an eine falsche Adresse; ab_16: Kind entscheidet selbst
    v_kind := null;
  end if;

  return jsonb_build_object(
    'zustand', v_zust,
    'kind', v_kind,
    'ablauf_am', case when v_zust in ('offen', 'abgelaufen') then v_c.ablauf_am else null end,
    'bestaetigt_am', case when v_zust = 'bestaetigt' then v_c.bestaetigt_am else null end,
    'aktionen', jsonb_build_object(
      'freigeben', v_zust = 'offen',
      'ablehnen', v_zust in ('offen', 'abgelaufen'),
      'widerrufen', v_zust = 'bestaetigt',
      'unbekannt', v_zust in ('offen', 'abgelaufen', 'ersetzt')
                   or (v_zust = 'ab_16' and v_c.bestaetigt_am is null)));
end;
$$;

-- ---------------------------------------------------------------------
-- RPC (anon): confirm_parental_consent – Elternteil gibt frei (idempotent)
-- Fehler: TOKEN_UNGUELTIG, TOKEN_ERSETZT, TOKEN_ABGELAUFEN, LINK_GESCHLOSSEN,
--   AB_16, NAME_FEHLT, SORGEBERECHTIGUNG_FEHLT, GESPERRT
-- Rückgabe: { zustand: 'bestaetigt', bereits: true|false, vorname }
-- ---------------------------------------------------------------------
create or replace function public.confirm_parental_consent(
  p_token            text,
  p_eltern_name      text,
  p_sorgeberechtigt  boolean,
  p_text_version     text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_c     public.parental_consents%rowtype;
  v_p     public.student_profiles%rowtype;
  v_name  text := btrim(coalesce(p_eltern_name, ''));
  v_vers  text := left(nullif(btrim(coalesce(p_text_version, '')), ''), 40);
begin
  v_id := public.edufy_consent_zum_token(p_token);
  select * into v_c from public.parental_consents c where c.id = v_id for update;
  select * into v_p from public.student_profiles p where p.id = v_c.student_id for update;

  -- Idempotenz: schon freigegeben → Erfolg melden, nichts ändern
  if v_c.bestaetigt_am is not null and v_c.widerrufen_am is null then
    return jsonb_build_object('zustand', 'bestaetigt', 'bereits', true, 'vorname', v_p.vorname);
  end if;
  if v_c.abgelehnt_am is not null or v_c.widerrufen_am is not null or v_c.unbekannt_am is not null then
    raise exception 'EDUFY:LINK_GESCHLOSSEN';
  end if;
  -- M-4: ab 16 entscheidet das Kind selbst – der Eltern-Link ist wirkungslos
  if public.edufy_schueler_alter_sicher(v_p.geburtsjahr, v_p.geburtsmonat) >= 16 then
    raise exception 'EDUFY:AB_16';
  end if;
  if v_c.ersetzt_am is not null then
    raise exception 'EDUFY:TOKEN_ERSETZT';
  end if;
  if v_c.ablauf_am is null or v_c.ablauf_am < now() then
    raise exception 'EDUFY:TOKEN_ABGELAUFEN';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'EDUFY:NAME_FEHLT';
  end if;
  if p_sorgeberechtigt is distinct from true then
    raise exception 'EDUFY:SORGEBERECHTIGUNG_FEHLT';
  end if;
  if v_p.status = 'gesperrt' then
    raise exception 'EDUFY:GESPERRT';
  end if;

  update public.parental_consents
     set bestaetigt_am = now(), eltern_name = v_name, sorgeberechtigt_bestaetigt = true,
         text_version = v_vers
   where id = v_c.id;

  -- Andere offene Links desselben Kontos werden überflüssig
  update public.parental_consents
     set ersetzt_am = now()
   where student_id = v_c.student_id and id <> v_c.id and ersetzt_am is null
     and bestaetigt_am is null and abgelehnt_am is null and widerrufen_am is null;

  if v_p.status = 'wartet_auf_eltern' then
    update public.student_profiles
       set status = 'aktiv', freigabe_art = 'eltern', aktiviert_am = now()
     where id = v_p.id;
  end if;

  return jsonb_build_object('zustand', 'bestaetigt', 'bereits', false, 'vorname', v_p.vorname);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC (anon): parental_consent_unbekannt – „Ich kenne dieses Kind nicht“ (R-S15)
-- Entfernt die Eltern-Adresse aus dieser (und älteren) Anfragen des Kontos,
-- entwertet den Link und setzt den Hash der Adresse für 12 Monate auf die
-- Sperrliste. Das Konto des Kindes bleibt bestehen (Legal 3.7 (2)).
-- Fehler: TOKEN_UNGUELTIG, BEREITS_FREIGEGEBEN
-- Rückgabe: { zustand: 'unbekannt' }
-- ---------------------------------------------------------------------
create or replace function public.parental_consent_unbekannt(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_c     public.parental_consents%rowtype;
  v_mail  text;
begin
  v_id := public.edufy_consent_zum_token(p_token);
  select * into v_c from public.parental_consents c where c.id = v_id for update;
  if v_c.bestaetigt_am is not null then
    raise exception 'EDUFY:BEREITS_FREIGEGEBEN';
  end if;
  v_mail := lower(v_c.eltern_email);
  if v_mail is not null then
    insert into public.parental_email_sperrliste (email_hash, gesperrt_am, gesperrt_bis)
    values (public.edufy_email_hash(v_mail), now(), now() + interval '12 months')
    on conflict (email_hash) do update
      set gesperrt_am = excluded.gesperrt_am, gesperrt_bis = excluded.gesperrt_bis;
  end if;
  update public.parental_consents
     set eltern_email = null, token_hash = null, unbekannt_am = now(),
         ersetzt_am = coalesce(ersetzt_am, now())
   where student_id = v_c.student_id and bestaetigt_am is null
     and (id = v_c.id or (v_mail is not null and lower(eltern_email) = v_mail));
  return jsonb_build_object('zustand', 'unbekannt');
end;
$$;

-- ---------------------------------------------------------------------
-- Interne Prüfung für Ablehnen/Widerrufen per Token (Legal 3.3, 3.7, M-2, M-4)
-- Nur erlaubt, wenn der Link nicht ersetzt ist und das Kind (sicher) unter 16.
-- Rückgabe 'ablehnung' (noch nicht freigegeben) oder 'widerruf' (freigegeben).
-- Fehler: TOKEN_UNGUELTIG, LINK_GESCHLOSSEN, AB_16, TOKEN_ERSETZT
-- ---------------------------------------------------------------------
create or replace function public.edufy_eltern_entscheidung_pruefen(p_c public.parental_consents, p_p public.student_profiles)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_zust text;
begin
  if p_c.id is null or p_p.id is null then
    raise exception 'EDUFY:TOKEN_UNGUELTIG';
  end if;
  v_zust := public.edufy_consent_zustand(p_c, p_p);
  if v_zust in ('abgelehnt', 'widerrufen', 'unbekannt') then
    raise exception 'EDUFY:LINK_GESCHLOSSEN';
  end if;
  if v_zust = 'ab_16' then
    raise exception 'EDUFY:AB_16';
  end if;
  if v_zust = 'ersetzt' then
    raise exception 'EDUFY:TOKEN_ERSETZT';
  end if;
  if v_zust = 'bestaetigt' then
    return 'widerruf';
  end if;
  return 'ablehnung';
end;
$$;

-- NUR Edge Function: Ablehnung/Widerruf vorbereiten – liefert die Daten für
-- die Mail an das Kind (E-SK-5), ändert noch nichts.
create or replace function public.schueler_eltern_entscheidung_vorbereiten(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_c     public.parental_consents%rowtype;
  v_p     public.student_profiles%rowtype;
  v_art   text;
  v_email text;
begin
  v_id := public.edufy_consent_zum_token(p_token);
  select * into v_c from public.parental_consents c where c.id = v_id;
  select * into v_p from public.student_profiles p where p.id = v_c.student_id;
  v_art := public.edufy_eltern_entscheidung_pruefen(v_c, v_p);
  select u.email into v_email from auth.users u where u.id = v_c.student_id;
  return jsonb_build_object('art', v_art, 'vorname', v_p.vorname, 'kind_email', v_email);
end;
$$;

-- NUR Edge Function: Ablehnung/Widerruf ausführen = Konto löschen (M-2).
-- Erteilte Freigaben archiviert der Trigger (Löschgrund widerruf_eltern).
create or replace function public.schueler_eltern_entscheidung_ausfuehren(p_token text, p_kind_informiert boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_c     public.parental_consents%rowtype;
  v_p     public.student_profiles%rowtype;
  v_art   text;
begin
  v_id := public.edufy_consent_zum_token(p_token);
  select * into v_c from public.parental_consents c where c.id = v_id for update;
  select * into v_p from public.student_profiles p where p.id = v_c.student_id for update;
  v_art := public.edufy_eltern_entscheidung_pruefen(v_c, v_p);

  if v_art = 'widerruf' then
    update public.parental_consents set widerrufen_am = now() where id = v_c.id;
  else
    update public.parental_consents set abgelehnt_am = now() where id = v_c.id;
  end if;
  perform set_config('edufy.loeschgrund', case when v_art = 'widerruf' then 'widerruf_eltern' else 'ablehnung_eltern' end, true);
  perform set_config('edufy.kind_informiert', case when p_kind_informiert then 'true' else 'false' end, true);

  -- Löscht auth.users → Kaskade auf student_profiles, parental_consents,
  -- student_favorites, student_plans (Nachweis vorher per Trigger archiviert)
  delete from auth.users u where u.id = v_c.student_id;
  return jsonb_build_object('zustand', 'konto_geloescht', 'art', v_art);
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: self_activate_student_at_16 – wer inzwischen sicher 16 ist, kann das
-- eingeschränkte Konto selbst freischalten (Art. 8 Abs. 1 DSGVO, Legal 3.3).
-- Fehler: NICHT_ANGEMELDET, KEIN_SCHUELERKONTO, NICHT_WARTEND, NOCH_NICHT_16
-- ---------------------------------------------------------------------
create or replace function public.self_activate_student_at_16()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_p   public.student_profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  select * into v_p from public.student_profiles p where p.id = v_uid for update;
  if not found then
    raise exception 'EDUFY:KEIN_SCHUELERKONTO';
  end if;
  if v_p.status <> 'wartet_auf_eltern' then
    raise exception 'EDUFY:NICHT_WARTEND';
  end if;
  if public.edufy_schueler_alter_sicher(v_p.geburtsjahr, v_p.geburtsmonat) < 16 then
    raise exception 'EDUFY:NOCH_NICHT_16';
  end if;
  update public.student_profiles
     set status = 'aktiv', freigabe_art = 'selbst_ab_16', aktiviert_am = now()
   where id = v_uid;
  update public.parental_consents
     set ersetzt_am = now()
   where student_id = v_uid and ersetzt_am is null and bestaetigt_am is null
     and abgelehnt_am is null and widerrufen_am is null;
  return jsonb_build_object('konto_status', 'aktiv');
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: delete_my_student_account – eigenes Schülerkonto komplett löschen
-- Löscht auth.users; Kaskade auf Profil, Freigaben, Merkliste, Pläne.
-- Eine erteilte Eltern-Freigabe archiviert der Trigger als Nachweis.
-- Fehler: NICHT_ANGEMELDET, KEIN_SCHUELERKONTO
-- ---------------------------------------------------------------------
create or replace function public.delete_my_student_account()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_fv     boolean := false;
begin
  if v_uid is null then
    raise exception 'EDUFY:NICHT_ANGEMELDET';
  end if;
  if to_regclass('public.foerderverein_profiles') is not null then
    execute 'select exists (select 1 from public.foerderverein_profiles where id = $1)'
      into v_fv using v_uid;
  end if;
  if v_fv or not (
       exists (select 1 from public.student_profiles p where p.id = v_uid)
       or exists (select 1 from auth.users u
                  where u.id = v_uid and u.raw_user_meta_data ->> 'rolle' = 'schueler')) then
    raise exception 'EDUFY:KEIN_SCHUELERKONTO';
  end if;
  perform set_config('edufy.loeschgrund', 'konto_selbst', true);
  delete from auth.users u where u.id = v_uid;
  return jsonb_build_object('status', 'geloescht');
end;
$$;

-- =====================================================================
-- S-009 Löschroutinen (Legal 3.6, datenschutz.html, M-2, M-7)
-- Aufruf täglich durch die Edge Function schueler-aufraeumen (service_role),
-- Einrichtung: docs/BETRIEB.md. Alle Funktionen:
--   * nur service_role (siehe Ausführungsrechte unten),
--   * idempotent (ein zweiter Lauf direkt danach liefert 0),
--   * Rückgabe = Anzahl betroffener Zeilen, p_dry_run = true zählt nur.
-- Jede Frist ist genau einmal als *_kandidaten-Funktion formuliert; Zählen
-- und Ausführen nutzen dieselbe Auswahl.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabelle: betrieb_protokoll – Ergebnis je Lauf, NUR Zähler und Fehlercodes
-- (keine personenbezogenen Daten). Zugriff nur service_role. 13 Monate.
-- ---------------------------------------------------------------------
create or replace function public.edufy_betrieb_nur_zaehler(p jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    return false;
  end if;
  for k in select jsonb_object_keys(p) loop
    if k !~ '^[a-z0-9_]{1,60}$' or jsonb_typeof(p -> k) <> 'number' then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create or replace function public.edufy_betrieb_nur_codes(p text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is null
      or (cardinality(p) <= 50
          and not exists (select 1 from unnest(p) c where c is null or c !~ '^[A-Z0-9_:]{1,80}$'));
$$;

create table if not exists public.betrieb_protokoll (
  id          bigint generated always as identity primary key,
  lauf_am     timestamptz not null default now(),
  bereich     text not null check (bereich in ('schueler', 'foerderverein')),
  dry_run     boolean not null default false,
  zaehler     jsonb not null default '{}'::jsonb
                constraint betrieb_protokoll_zaehler_check check (public.edufy_betrieb_nur_zaehler(zaehler)),
  fehler      text[] null
                constraint betrieb_protokoll_fehler_check check (public.edufy_betrieb_nur_codes(fehler)),
  dauer_ms    int null check (dauer_ms is null or dauer_ms >= 0)
);
comment on table public.betrieb_protokoll is
  'Protokoll der Aufräumläufe (S-009): nur Zähler je Schritt und Fehlercodes, keine personenbezogenen Daten. '
  'Nur service_role. Einträge älter als 13 Monate löscht schueler_aufraeumen_protokoll.';
create index if not exists betrieb_protokoll_lauf_idx on public.betrieb_protokoll (lauf_am desc);

alter table public.betrieb_protokoll enable row level security;
revoke all on public.betrieb_protokoll from anon, authenticated;
grant select, insert, delete on public.betrieb_protokoll to service_role;

drop policy if exists "betrieb_protokoll_kein_zugriff" on public.betrieb_protokoll;
create policy "betrieb_protokoll_kein_zugriff" on public.betrieb_protokoll
  for all to anon, authenticated
  using (false) with check (false);

drop policy if exists "betrieb_protokoll_service_role" on public.betrieb_protokoll;
create policy "betrieb_protokoll_service_role" on public.betrieb_protokoll
  for all to service_role
  using (true) with check (true);

-- NUR Edge Function: einen Lauf protokollieren (prüft: nur Zahlen/Codes)
create or replace function public.betrieb_protokoll_schreiben(
  p_bereich   text,
  p_dry_run   boolean,
  p_zaehler   jsonb,
  p_fehler    text[],
  p_dauer_ms  int
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not public.edufy_betrieb_nur_zaehler(p_zaehler) or not public.edufy_betrieb_nur_codes(p_fehler) then
    raise exception 'EDUFY:PROTOKOLL_UNGUELTIG';
  end if;
  insert into public.betrieb_protokoll (bereich, dry_run, zaehler, fehler, dauer_ms)
  values (p_bereich, coalesce(p_dry_run, false), p_zaehler,
          case when cardinality(p_fehler) = 0 then null else p_fehler end, p_dauer_ms)
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Interne Hilfe: Zeitpunkt der letzten Aktivität eines Schülerkontos
-- (Dashboard-Aufruf, Anmeldung laut Auth, sonst Anlage des Kontos)
-- ---------------------------------------------------------------------
create or replace function public.edufy_schueler_letzte_aktivitaet(p_profil_aktiv timestamptz,
                                                                  p_login timestamptz,
                                                                  p_angelegt timestamptz)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select greatest(p_profil_aktiv, p_login, p_angelegt);
$$;

-- ---------------------------------------------------------------------
-- 1) Eltern-Adressen aus nicht erteilten Anfragen (7 Tage, Legal 3.6)
--    ersetzt/fehlgeschlagen: Adresse UND Token-Hash löschen (Link ist tot)
--    nur abgelaufen:         Adresse löschen; der Link bleibt zum Ablehnen
--                            nutzbar (Eltern können jederzeit ablehnen)
--    Erteilte Freigaben bleiben (Nachweis, solange das Konto besteht).
-- ---------------------------------------------------------------------
create or replace function public.edufy_aufr_eltern_adressen_kandidaten()
returns table (id uuid, link_tot boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         (c.ersetzt_am is not null or c.versand_fehlgeschlagen_am is not null) as link_tot
    from public.parental_consents c
   where c.bestaetigt_am is null
     and (c.eltern_email is not null
          or (c.token_hash is not null
              and (c.ersetzt_am is not null or c.versand_fehlgeschlagen_am is not null)))
     and (c.ersetzt_am < now() - interval '7 days'
          or c.versand_fehlgeschlagen_am < now() - interval '7 days'
          or c.ablauf_am < now() - interval '7 days');
$$;

create or replace function public.schueler_aufraeumen_eltern_adressen(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.edufy_aufr_eltern_adressen_kandidaten();
    return v_n;
  end if;
  update public.parental_consents c
     set eltern_email = null,
         token_hash = case when k.link_tot then null else c.token_hash end
    from public.edufy_aufr_eltern_adressen_kandidaten() k
   where c.id = k.id;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 2) token_hash erteilter Freigaben, sobald das Kind sicher 16 ist (Legal 3.6)
-- ---------------------------------------------------------------------
create or replace function public.edufy_aufr_token_ab_16_kandidaten()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id
    from public.parental_consents c
    join public.student_profiles p on p.id = c.student_id
   where c.bestaetigt_am is not null
     and c.token_hash is not null
     and public.edufy_schueler_alter_sicher(p.geburtsjahr, p.geburtsmonat) >= 16;
$$;

create or replace function public.schueler_aufraeumen_token_ab_16(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.edufy_aufr_token_ab_16_kandidaten();
    return v_n;
  end if;
  update public.parental_consents c
     set token_hash = null
   where c.id in (select public.edufy_aufr_token_ab_16_kandidaten());
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 3) Nachweise nach aufbewahren_bis (Ende des 3. Kalenderjahres) löschen
--    aufbewahren_bis ist der letzte Tag der Aufbewahrung (Datum Europe/Berlin)
-- ---------------------------------------------------------------------
create or replace function public.schueler_aufraeumen_nachweise(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_heute date := (now() at time zone 'Europe/Berlin')::date;
  v_n     int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.parental_consent_nachweise n where n.aufbewahren_bis < v_heute;
    return v_n;
  end if;
  delete from public.parental_consent_nachweise n where n.aufbewahren_bis < v_heute;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 4) Sperrliste nach gesperrt_bis (12 Monate) löschen
-- ---------------------------------------------------------------------
create or replace function public.schueler_aufraeumen_sperrliste(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.parental_email_sperrliste s where s.gesperrt_bis <= now();
    return v_n;
  end if;
  delete from public.parental_email_sperrliste s where s.gesperrt_bis <= now();
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 5) Schülerkonten, deren E-Mail-Adresse nach 7 Tagen nicht bestätigt ist
--    (datenschutz.html „Schülerkonto“; die Registrierungsdaten inkl.
--    Eltern-Adresse stehen bis dahin in den Metadaten). Nur rolle = schueler,
--    nie Förderverein-Konten.
-- ---------------------------------------------------------------------
create or replace function public.edufy_aufr_unbestaetigt_kandidaten()
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if to_regclass('public.foerderverein_profiles') is not null then
    return query execute
      'select u.id from auth.users u
        where u.email_confirmed_at is null
          and u.created_at < now() - interval ''7 days''
          and u.raw_user_meta_data ->> ''rolle'' = ''schueler''
          and not exists (select 1 from public.foerderverein_profiles f where f.id = u.id)';
  else
    return query
      select u.id from auth.users u
       where u.email_confirmed_at is null
         and u.created_at < now() - interval '7 days'
         and u.raw_user_meta_data ->> 'rolle' = 'schueler';
  end if;
end;
$$;

create or replace function public.schueler_aufraeumen_unbestaetigt(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.edufy_aufr_unbestaetigt_kandidaten();
    return v_n;
  end if;
  perform set_config('edufy.loeschgrund', 'sonstiges', true);
  delete from auth.users u where u.id in (select public.edufy_aufr_unbestaetigt_kandidaten());
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 6) Vorwarnung vor der Löschung wegen Inaktivität (M-7): ab
--    24 Monaten − 30 Tagen ohne Aktivität. Eine Warnung zählt nur, wenn sie
--    nach der letzten Aktivität verschickt wurde.
--    Löschung frühestens: 24 Monate nach der Aktivität UND 30 Tage nach der Warnung.
-- ---------------------------------------------------------------------
create or replace function public.edufy_aufr_loeschwarnung_kandidaten()
returns table (id uuid, email text, vorname text, aktivitaet timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, u.email, p.vorname,
         public.edufy_schueler_letzte_aktivitaet(p.letzte_aktivitaet_am, u.last_sign_in_at, p.created_at)
    from public.student_profiles p
    join auth.users u on u.id = p.id
   where public.edufy_schueler_letzte_aktivitaet(p.letzte_aktivitaet_am, u.last_sign_in_at, p.created_at)
           < now() - (interval '24 months' - interval '30 days')
     and (p.loeschwarnung_gesendet_am is null
          or p.loeschwarnung_gesendet_am
               < public.edufy_schueler_letzte_aktivitaet(p.letzte_aktivitaet_am, u.last_sign_in_at, p.created_at));
$$;

-- NUR Edge Function: Empfänger der Vorwarnung (enthält E-Mail-Adressen –
-- nie protokollieren). p_nur_zaehlen = true → nur die Anzahl, keine Daten.
-- Rückgabe: { anzahl, kandidaten: [ { id, email, vorname, loeschung_ab } ] }
create or replace function public.schueler_loeschwarnung_kandidaten(p_limit int default 200,
                                                                   p_nur_zaehlen boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_anzahl int;
  v_liste  jsonb := '[]'::jsonb;
begin
  select count(*) into v_anzahl from public.edufy_aufr_loeschwarnung_kandidaten() k where k.email is not null;
  if not coalesce(p_nur_zaehlen, false) then
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', k.id,
             'email', k.email,
             'vorname', k.vorname,
             'loeschung_ab', greatest(k.aktivitaet + interval '24 months', now() + interval '30 days'))
             order by k.aktivitaet), '[]'::jsonb)
      into v_liste
      from (select * from public.edufy_aufr_loeschwarnung_kandidaten() k
             where k.email is not null
             order by k.aktivitaet
             limit greatest(0, least(coalesce(p_limit, 200), 1000))) k;
  end if;
  return jsonb_build_object('anzahl', v_anzahl, 'kandidaten', v_liste);
end;
$$;

-- NUR Edge Function: Vorwarnung erfolgreich verschickt → Zeitpunkt merken.
-- Idempotent: nur wenn das Konto noch eine Warnung braucht. Rückgabe 0 oder 1.
create or replace function public.schueler_loeschwarnung_gesendet(p_student_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  update public.student_profiles p
     set loeschwarnung_gesendet_am = now()
   where p.id = p_student_id
     and p.id in (select k.id from public.edufy_aufr_loeschwarnung_kandidaten() k);
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 7) Inaktive Konten löschen (M-7): 24 Monate ohne Aktivität UND Vorwarnung
--    (nach der letzten Aktivität) vor mindestens 30 Tagen. Ohne zugestellte
--    Warnung wird NICHT gelöscht. Löscht auth.users → Kaskade; eine erteilte
--    Eltern-Freigabe archiviert der Trigger (Löschgrund inaktivitaet).
-- ---------------------------------------------------------------------
create or replace function public.edufy_aufr_inaktiv_kandidaten()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
    from public.student_profiles p
    join auth.users u on u.id = p.id
   where public.edufy_schueler_letzte_aktivitaet(p.letzte_aktivitaet_am, u.last_sign_in_at, p.created_at)
           < now() - interval '24 months'
     and p.loeschwarnung_gesendet_am is not null
     and p.loeschwarnung_gesendet_am
           >= public.edufy_schueler_letzte_aktivitaet(p.letzte_aktivitaet_am, u.last_sign_in_at, p.created_at)
     and p.loeschwarnung_gesendet_am <= now() - interval '30 days';
$$;

create or replace function public.schueler_aufraeumen_inaktiv(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.edufy_aufr_inaktiv_kandidaten();
    return v_n;
  end if;
  perform set_config('edufy.loeschgrund', 'inaktivitaet', true);
  perform set_config('edufy.kind_informiert', 'true', true);
  delete from auth.users u where u.id in (select public.edufy_aufr_inaktiv_kandidaten());
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 8) Eigenes Protokoll nach 13 Monaten löschen
-- ---------------------------------------------------------------------
create or replace function public.schueler_aufraeumen_protokoll(p_dry_run boolean default false)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n int;
begin
  if coalesce(p_dry_run, false) then
    select count(*) into v_n from public.betrieb_protokoll b where b.lauf_am < now() - interval '13 months';
    return v_n;
  end if;
  delete from public.betrieb_protokoll b where b.lauf_am < now() - interval '13 months';
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- Ausführungsrechte. Supabase gibt neuen Funktionen standardmäßig
-- EXECUTE für anon/authenticated – deshalb überall ausdrücklich setzen.
-- ---------------------------------------------------------------------
revoke execute on function public.edufy_set_updated_at() from public, anon, authenticated;
revoke execute on function public.edufy_schueler_monate_seit_geburt(int, int) from public, anon, authenticated;
revoke execute on function public.edufy_schueler_alter_sicher(int, int) from public, anon, authenticated;
revoke execute on function public.edufy_schueler_alter_max(int, int) from public, anon, authenticated;
revoke execute on function public.edufy_token_hash(text) from public, anon, authenticated;
revoke execute on function public.edufy_email_hash(text) from public, anon, authenticated;
revoke execute on function public.edufy_email_gueltig(text) from public, anon, authenticated;
revoke execute on function public.edufy_email_maskieren(text) from public, anon, authenticated;
revoke execute on function public.edufy_ende_drittes_jahr(timestamptz) from public, anon, authenticated;
revoke execute on function public.edufy_consent_zum_token(text) from public, anon, authenticated;
revoke execute on function public.edufy_consent_zustand(public.parental_consents, public.student_profiles) from public, anon, authenticated;
revoke execute on function public.edufy_eltern_entscheidung_pruefen(public.parental_consents, public.student_profiles) from public, anon, authenticated;
revoke execute on function public.edufy_eltern_email_gesperrt(text) from public, anon, authenticated;
revoke execute on function public.edufy_student_plans_limit() from public, anon, authenticated;
revoke execute on function public.edufy_consent_nachweis_archivieren() from public, anon, authenticated;

-- Prüffunktionen in CHECK-Constraints: rein, ohne Datenzugriff – für Schüler ausführbar
revoke execute on function public.edufy_schulform_gueltig(text) from public, anon;
grant  execute on function public.edufy_schulform_gueltig(text) to authenticated, service_role;
revoke execute on function public.edufy_plan_auswahl_gueltig(jsonb) from public, anon;
grant  execute on function public.edufy_plan_auswahl_gueltig(jsonb) to authenticated, service_role;
revoke execute on function public.edufy_plan_schritte_gueltig(jsonb) from public, anon;
grant  execute on function public.edufy_plan_schritte_gueltig(jsonb) to authenticated, service_role;

-- Policy-Hilfen: nur für angemeldete Nutzer
revoke execute on function public.edufy_schueler_konto_nutzbar() from public, anon;
grant  execute on function public.edufy_schueler_konto_nutzbar() to authenticated;
revoke execute on function public.edufy_schueler_darf_merken() from public, anon;
grant  execute on function public.edufy_schueler_darf_merken() to authenticated;
revoke execute on function public.current_student_is_active() from public, anon;
grant  execute on function public.current_student_is_active() to authenticated;

-- Schüler (angemeldet)
revoke execute on function public.register_student(text, int, int, int, boolean, text, text, text, text, text, uuid) from public, anon;
grant  execute on function public.register_student(text, int, int, int, boolean, text, text, text, text, text, uuid) to authenticated;
revoke execute on function public.schueler_schulzuordnung_entfernen() from public, anon;
grant  execute on function public.schueler_schulzuordnung_entfernen() to authenticated;
revoke execute on function public.get_my_student_account() from public, anon;
grant  execute on function public.get_my_student_account() to authenticated;
revoke execute on function public.self_activate_student_at_16() from public, anon;
grant  execute on function public.self_activate_student_at_16() to authenticated;
revoke execute on function public.delete_my_student_account() from public, anon;
grant  execute on function public.delete_my_student_account() to authenticated;

-- Eltern (ohne Konto, nur mit Link-Token)
revoke execute on function public.get_parental_consent_info(text) from public;
grant  execute on function public.get_parental_consent_info(text) to anon, authenticated;
revoke execute on function public.confirm_parental_consent(text, text, boolean, text) from public;
grant  execute on function public.confirm_parental_consent(text, text, boolean, text) to anon, authenticated;
revoke execute on function public.parental_consent_unbekannt(text) from public;
grant  execute on function public.parental_consent_unbekannt(text) to anon, authenticated;

-- Nur Edge Function (Service-Role) – ausdrücklich NICHT für Schüler oder anon
revoke execute on function public.schueler_eltern_mail_vorbereiten(uuid, text, text, text) from public, anon, authenticated;
grant  execute on function public.schueler_eltern_mail_vorbereiten(uuid, text, text, text) to service_role;
revoke execute on function public.schueler_eltern_mail_ergebnis(uuid, boolean) from public, anon, authenticated;
grant  execute on function public.schueler_eltern_mail_ergebnis(uuid, boolean) to service_role;
revoke execute on function public.schueler_eltern_entscheidung_vorbereiten(text) from public, anon, authenticated;
grant  execute on function public.schueler_eltern_entscheidung_vorbereiten(text) to service_role;
revoke execute on function public.schueler_eltern_entscheidung_ausfuehren(text, boolean) from public, anon, authenticated;
grant  execute on function public.schueler_eltern_entscheidung_ausfuehren(text, boolean) to service_role;

-- Nachweise und Sperrliste: service_role (Supabase-Standard) braucht Tabellenrechte
grant select, insert, update, delete on public.parental_consent_nachweise to service_role;
grant select, insert, update, delete on public.parental_email_sperrliste to service_role;

-- S-009 Löschroutinen: interne Hilfen für niemanden, Schritte nur service_role
revoke execute on function public.edufy_betrieb_nur_zaehler(jsonb) from public, anon, authenticated;
grant  execute on function public.edufy_betrieb_nur_zaehler(jsonb) to service_role;
revoke execute on function public.edufy_betrieb_nur_codes(text[]) from public, anon, authenticated;
grant  execute on function public.edufy_betrieb_nur_codes(text[]) to service_role;
revoke execute on function public.edufy_schueler_letzte_aktivitaet(timestamptz, timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke execute on function public.edufy_aufr_eltern_adressen_kandidaten() from public, anon, authenticated, service_role;
revoke execute on function public.edufy_aufr_token_ab_16_kandidaten() from public, anon, authenticated, service_role;
revoke execute on function public.edufy_aufr_unbestaetigt_kandidaten() from public, anon, authenticated, service_role;
revoke execute on function public.edufy_aufr_loeschwarnung_kandidaten() from public, anon, authenticated, service_role;
revoke execute on function public.edufy_aufr_inaktiv_kandidaten() from public, anon, authenticated, service_role;

revoke execute on function public.betrieb_protokoll_schreiben(text, boolean, jsonb, text[], int) from public, anon, authenticated;
grant  execute on function public.betrieb_protokoll_schreiben(text, boolean, jsonb, text[], int) to service_role;
revoke execute on function public.schueler_aufraeumen_eltern_adressen(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_eltern_adressen(boolean) to service_role;
revoke execute on function public.schueler_aufraeumen_token_ab_16(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_token_ab_16(boolean) to service_role;
revoke execute on function public.schueler_aufraeumen_nachweise(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_nachweise(boolean) to service_role;
revoke execute on function public.schueler_aufraeumen_sperrliste(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_sperrliste(boolean) to service_role;
revoke execute on function public.schueler_aufraeumen_unbestaetigt(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_unbestaetigt(boolean) to service_role;
revoke execute on function public.schueler_loeschwarnung_kandidaten(int, boolean) from public, anon, authenticated;
grant  execute on function public.schueler_loeschwarnung_kandidaten(int, boolean) to service_role;
revoke execute on function public.schueler_loeschwarnung_gesendet(uuid) from public, anon, authenticated;
grant  execute on function public.schueler_loeschwarnung_gesendet(uuid) to service_role;
revoke execute on function public.schueler_aufraeumen_inaktiv(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_inaktiv(boolean) to service_role;
revoke execute on function public.schueler_aufraeumen_protokoll(boolean) from public, anon, authenticated;
grant  execute on function public.schueler_aufraeumen_protokoll(boolean) to service_role;

commit;
