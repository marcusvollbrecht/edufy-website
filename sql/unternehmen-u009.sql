-- =====================================================================
-- Edufy – Praktikumsbörse (U-009): Angebotsart, Zeitraum/Termine, Plätze,
--         Ferien/Schulpraktikum, Jugendarbeitsschutz-Regeln
-- Datei: sql/unternehmen-u009.sql
--
-- Einspielen: Supabase → SQL Editor → kompletten Inhalt einfügen → „Run“.
-- Die Datei ist idempotent (mehrfach ausführbar, ohne Daten zu löschen).
--
-- REIHENFOLGE (zwingend):
--   1. supabase_schulen_foerdervereine.sql
--   2. supabase_setup.sql
--   3. sql/unternehmen.sql
--   4. sql/unternehmen-u009.sql            (diese Datei)
-- WICHTIG: Wird sql/unternehmen.sql später erneut eingespielt, danach auch
-- diese Datei erneut einspielen. sql/unternehmen.sql setzt die öffentliche
-- Angebotsliste (list_public_offers), den Aufrufzähler und die Spaltenrechte
-- auf den Stand ohne U-009 zurück (die neuen Spalten und Daten bleiben erhalten,
-- sind aber öffentlich nicht sichtbar und für Unternehmen nicht schreibbar).
-- Fehlt eine Voraussetzung, bricht das Skript mit 'EDUFY:VORAUSSETZUNG_FEHLT'
-- ab und ändert NICHTS (eine Transaktion).
--
-- Was diese Datei macht
-- ---------------------
-- * Neue Spalten in public.offers (keine neue Tabelle):
--     angebotsart              'betriebspraktikum_schule' | 'praktikum_freiwillig' | 'informationsbesuch'
--                              (nur bei typ praktikum/schnuppertag, dort PFLICHT)
--     ende                     letzter Tag des Zeitraums (beginn = erster Tag)
--     termine                  einzelne Termine (höchstens 20), z. B. Schnuppertage
--     plaetze                  Anzahl Plätze (1–99, freiwillig)
--     stunden_pro_tag          Stunden pro Tag (1–10; bei Praktikum/Schnuppertag PFLICHT, Entscheidung Marcus
--                              2026-12-07 Runde 2; unter 15 bzw. Informationsbesuch höchstens 7, siehe unten)
--     ferien_moeglich          „in den Ferien möglich“
--     schulpraktikum_moeglich  „als Schulpraktikum (Pflichtpraktikum) möglich“
-- * Jugendarbeitsschutz (Legal-Vorprüfung 2026-12-07, Abschnitt 9; keine Rechtsprüfung durch Edufy):
--     - Praktikum/Schnuppertag: Angebotsart, Mindestalter, Zeitraum (Beginn UND Ende) oder
--       mindestens ein Termin sowie Stunden pro Tag sind Pflicht (CHECK offers_jarbschg_pflicht_check;
--       Entscheidung Marcus 2026-12-07 Runde 2, Empfehlung Legal).
--     - Stunden pro Tag: bei Mindestalter unter 15 oder Informationsbesuch höchstens 7
--       (CHECK offers_jarbschg_stunden_check). ANNAHME, keine Rechtsprüfung: vorsichtige
--       technische Obergrenze, angelehnt an die 7-Stunden-Grenze für Kinder im Betriebspraktikum
--       (§ 5 Abs. 2 i. V. m. § 7 S. 1 Nr. 2 JArbSchG) und an einen Schultag als Maßstab für den
--       Informationsbesuch. Ob im Einzelfall weniger zulässig ist (z. B. 2 Stunden nach § 5 Abs. 3),
--       prüft das Unternehmen selbst. Ab 15 bleibt die allgemeine Grenze 1–10.
--     - „Freiwilliges Praktikum mit Mitarbeit“ erst ab 15 (CHECK). Unter 15 also nur
--       schulisches Betriebspraktikum oder Informationsbesuch ohne Mitarbeit.
--     - „In den Ferien möglich“ mit Mindestalter unter 15 nur als Informationsbesuch
--       (CHECK; vorsichtige Annahme – Ferienpraktika unter 15, die nicht die Schule
--       veranstaltet, sind grundsätzlich unzulässig; Schul-Veranstaltungen in den
--       Ferien sind die Ausnahme und hier bewusst nicht abgebildet).
--     - Schulisches Betriebspraktikum ⇒ „als Schulpraktikum möglich“ (Trigger setzt es).
-- * Altbestand: veröffentlichte Praktika/Schnuppertage ohne eine der Pflichtangaben
--   (Angebotsart, Mindestalter, Zeitraum/Termin, Stunden pro Tag) oder mit mehr als
--   7 Stunden unter 15 bzw. beim Informationsbesuch werden beim Einspielen
--   ZURÜCKGEZOGEN (Entwurf). Das Unternehmen muss die Angaben ergänzen und neu
--   veröffentlichen („bitte ergänzen“ im Dashboard). Beide Regeln werden für den
--   Altbestand erst geprüft, wenn eine Zeile geändert wird (NOT VALID); gibt es
--   keinen Altbestand, werden sie sofort vollständig geprüft (VALIDATE).
-- * Sichtbarkeit: Ein Angebot ist öffentlich, solange es „aktuell“ ist
--   (edufy_offer_aktuell): Termine → mindestens ein Termin heute oder später;
--   sonst Zeitraum-Ende → Ende heute oder später; sonst wie bisher Beginn leer
--   oder heute oder später. Vergangene Termine liefert list_public_offers nicht aus.
-- * Umkreissuche: Es gibt KEINEN Geodienst und keine Entfernungsdaten. angebote.html
--   vergleicht nur den Anfang der Postleitzahl im Browser (grob, siehe dort).
-- * Keine Schülerdaten, keine neuen Rechte für anon (anon liest weiterhin nur über
--   list_public_offers). Bewerbung/Kontakt unverändert (S-008 offen).
--
-- Sicherheitskonzept
-- ------------------
-- * Keine neue Tabelle. RLS auf public.offers wird hier erneut ausdrücklich
--   eingeschaltet; die Zeilen-Policies aus sql/unternehmen.sql (nur eigene
--   Angebote, Anlegen/Ändern nur bei laufendem Pilot bzw. Status registriert)
--   gelten für die neuen Spalten unverändert. Der Block „RLS prüfen“ bricht ab,
--   wenn RLS oder eine der vier Policies fehlt.
-- * Spaltenrechte: authenticated darf die neuen Spalten anlegen/ändern; company_id,
--   Status, Pilotdaten bleiben gesperrt.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Voraussetzungen prüfen – sonst sauber abbrechen (nichts wird geändert)
-- ---------------------------------------------------------------------
do $$
declare
  v_fehlt text[] := '{}';
begin
  if to_regclass('public.offers') is null then v_fehlt := v_fehlt || 'public.offers'::text; end if;
  if to_regclass('public.companies') is null then v_fehlt := v_fehlt || 'public.companies'::text; end if;
  if to_regclass('public.offer_aufrufe') is null then v_fehlt := v_fehlt || 'public.offer_aufrufe'::text; end if;
  if to_regclass('public.unternehmen_einstellungen') is null then v_fehlt := v_fehlt || 'public.unternehmen_einstellungen'::text; end if;
  if to_regclass('public.student_profiles') is null then v_fehlt := v_fehlt || 'public.student_profiles'::text; end if;
  if to_regprocedure('public.edufy_heute()') is null then v_fehlt := v_fehlt || 'public.edufy_heute()'::text; end if;
  if to_regprocedure('public.edufy_pilot_laeuft(text, date)') is null then v_fehlt := v_fehlt || 'public.edufy_pilot_laeuft(text, date)'::text; end if;
  if to_regprocedure('public.edufy_offers_pruefen()') is null then v_fehlt := v_fehlt || 'public.edufy_offers_pruefen()'::text; end if;
  if cardinality(v_fehlt) > 0 then
    raise exception 'EDUFY:VORAUSSETZUNG_FEHLT – sql/unternehmen-u009.sql wurde abgebrochen, es wurde nichts geändert. Es fehlt: %', array_to_string(v_fehlt, ', ')
      using hint = 'Reihenfolge: 1. supabase_schulen_foerdervereine.sql, 2. supabase_setup.sql, 3. sql/unternehmen.sql, 4. sql/unternehmen-u009.sql';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. Hilfsfunktionen (rein bzw. nur Datum)
-- ---------------------------------------------------------------------
-- Termine gültig? höchstens 20, keine leeren Einträge
create or replace function public.edufy_termine_gueltig(p date[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is not null
     and cardinality(p) <= 20
     and array_position(p, null) is null;
$$;

-- Ist ein Angebot (noch) aktuell? Termine → ein Termin ab heute; sonst Ende ab heute;
-- sonst Beginn leer („nach Absprache“) oder ab heute.
create or replace function public.edufy_offer_aktuell(p_beginn date, p_ende date, p_termine date[])
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when coalesce(cardinality(p_termine), 0) > 0
      then exists (select 1 from unnest(p_termine) as t(d) where t.d >= public.edufy_heute())
    when p_ende is not null
      then p_ende >= public.edufy_heute()
    else p_beginn is null or p_beginn >= public.edufy_heute()
  end;
$$;

-- ---------------------------------------------------------------------
-- 2. Neue Spalten in public.offers
-- ---------------------------------------------------------------------
alter table public.offers add column if not exists angebotsart             text     null;
alter table public.offers add column if not exists ende                    date     null;
alter table public.offers add column if not exists termine                 date[]   not null default '{}';
alter table public.offers add column if not exists plaetze                 smallint null;
alter table public.offers add column if not exists stunden_pro_tag         smallint null;
alter table public.offers add column if not exists ferien_moeglich         boolean  not null default false;
alter table public.offers add column if not exists schulpraktikum_moeglich boolean  not null default false;

comment on column public.offers.angebotsart is
  'U-009: Pflicht bei typ praktikum/schnuppertag. betriebspraktikum_schule = schulisches Betriebspraktikum (Pflichtpraktikum der Schule); '
  'praktikum_freiwillig = freiwilliges Praktikum mit Mitarbeit (erst ab 15); informationsbesuch = Informationsbesuch ohne Mitarbeit.';
comment on column public.offers.ende is 'U-009: letzter Tag des Zeitraums (erster Tag = beginn). Nur mit beginn, nicht zusammen mit termine.';
comment on column public.offers.termine is 'U-009: einzelne Termine (höchstens 20, sortiert, ohne Doppelte); beginn = erster Termin (Trigger).';
comment on column public.offers.plaetze is 'U-009: Anzahl Plätze (freiwillig, 1–99).';
comment on column public.offers.stunden_pro_tag is 'U-009: Stunden pro Tag (1–10; Pflicht bei Praktikum/Schnuppertag; unter 15 oder Informationsbesuch höchstens 7 – vorsichtige Annahme). Keine Rechtsprüfung der Arbeitszeitgrenzen durch Edufy.';
comment on column public.offers.ferien_moeglich is 'U-009: „in den Ferien möglich“ (nur Praktikum/Schnuppertag; unter 15 nur als Informationsbesuch).';
comment on column public.offers.schulpraktikum_moeglich is 'U-009: „als Schulpraktikum (Pflichtpraktikum) möglich“ (nur Praktikum/Schnuppertag).';

-- ---------------------------------------------------------------------
-- 3. Altbestand: unvollständige veröffentlichte Praktika/Schnuppertage zurückziehen
--    (vor den Constraints; offers_pruefen setzt veroeffentlicht_am auf null)
-- ---------------------------------------------------------------------
-- (bei erneutem Einspielen zuerst die Pflicht- und Stunden-Regel entfernen; sie werden unten neu angelegt)
alter table public.offers drop constraint if exists offers_jarbschg_pflicht_check;
alter table public.offers drop constraint if exists offers_jarbschg_stunden_check;
update public.offers
   set veroeffentlicht = false
 where veroeffentlicht
   and typ in ('praktikum', 'schnuppertag')
   and (angebotsart is null or mindestalter is null or stunden_pro_tag is null
        or not (cardinality(termine) > 0 or (beginn is not null and ende is not null))
        or (stunden_pro_tag > 7 and (coalesce(mindestalter, 0) < 15 or angebotsart = 'informationsbesuch')));

-- ---------------------------------------------------------------------
-- 4. Constraints
-- ---------------------------------------------------------------------
alter table public.offers drop constraint if exists offers_angebotsart_check;
alter table public.offers add constraint offers_angebotsart_check check (
  angebotsart is null or angebotsart in ('betriebspraktikum_schule', 'praktikum_freiwillig', 'informationsbesuch'));

-- Angebotsart, Ferien und Schulpraktikum nur bei Praktikum/Schnuppertag
alter table public.offers drop constraint if exists offers_u009_nur_praktikum_check;
alter table public.offers add constraint offers_u009_nur_praktikum_check check (
  typ in ('praktikum', 'schnuppertag')
  or (angebotsart is null and not ferien_moeglich and not schulpraktikum_moeglich and cardinality(termine) = 0));

-- Freiwilliges Praktikum mit Mitarbeit erst ab 15 (§ 5 JArbSchG; Legal Abschnitt 9)
alter table public.offers drop constraint if exists offers_jarbschg_alter_check;
alter table public.offers add constraint offers_jarbschg_alter_check check (
  angebotsart is distinct from 'praktikum_freiwillig' or coalesce(mindestalter, 0) >= 15);

-- „In den Ferien möglich“ unter 15 nur als Informationsbesuch (vorsichtige Annahme, siehe Kopf)
alter table public.offers drop constraint if exists offers_jarbschg_ferien_check;
alter table public.offers add constraint offers_jarbschg_ferien_check check (
  not ferien_moeglich or angebotsart = 'informationsbesuch' or coalesce(mindestalter, 0) >= 15);

-- Schulisches Betriebspraktikum ist immer „als Schulpraktikum möglich“ (Trigger setzt es)
alter table public.offers drop constraint if exists offers_schulpraktikum_check;
alter table public.offers add constraint offers_schulpraktikum_check check (
  angebotsart is distinct from 'betriebspraktikum_schule' or schulpraktikum_moeglich);

-- Zeitraum: Ende nur mit Beginn, nicht vor dem Beginn; Termine gültig, nicht zusammen mit Ende
alter table public.offers drop constraint if exists offers_zeitraum_check;
alter table public.offers add constraint offers_zeitraum_check check (
  (ende is null or (beginn is not null and ende >= beginn))
  and public.edufy_termine_gueltig(termine)
  and (ende is null or cardinality(termine) = 0));

alter table public.offers drop constraint if exists offers_plaetze_check;
alter table public.offers add constraint offers_plaetze_check check (
  (plaetze is null or plaetze between 1 and 99)
  and (stunden_pro_tag is null or stunden_pro_tag between 1 and 10));

-- PFLICHT: Praktikum/Schnuppertag nur mit Angebotsart, Mindestalter, Stunden pro Tag und
-- Zeitraum (Beginn UND Ende) oder mindestens einem Termin (Trigger setzt Beginn = erster Termin).
-- NOT VALID: Altbestand (Entwürfe ohne diese Angaben) bleibt erhalten und löschbar,
-- jede Änderung einer solchen Zeile verlangt die Angaben. Ohne Altbestand → VALIDATE.
alter table public.offers drop constraint if exists offers_jarbschg_pflicht_check;
alter table public.offers add constraint offers_jarbschg_pflicht_check check (
  typ not in ('praktikum', 'schnuppertag')
  or (angebotsart is not null and mindestalter is not null and stunden_pro_tag is not null
      and (cardinality(termine) > 0 or (beginn is not null and ende is not null)))) not valid;

-- Stunden pro Tag unter 15 bzw. beim Informationsbesuch höchstens 7 (vorsichtige Annahme, siehe Kopf).
alter table public.offers drop constraint if exists offers_jarbschg_stunden_check;
alter table public.offers add constraint offers_jarbschg_stunden_check check (
  typ not in ('praktikum', 'schnuppertag')
  or stunden_pro_tag is null
  or stunden_pro_tag <= 7
  or (coalesce(mindestalter, 0) >= 15 and angebotsart is distinct from 'informationsbesuch')) not valid;

do $$
begin
  if not exists (select 1 from public.offers
                  where typ in ('praktikum', 'schnuppertag')
                    and (angebotsart is null or mindestalter is null or stunden_pro_tag is null
                         or not (cardinality(termine) > 0 or (beginn is not null and ende is not null)))) then
    alter table public.offers validate constraint offers_jarbschg_pflicht_check;
  end if;
  if not exists (select 1 from public.offers
                  where typ in ('praktikum', 'schnuppertag')
                    and stunden_pro_tag > 7
                    and (coalesce(mindestalter, 0) < 15 or angebotsart = 'informationsbesuch')) then
    alter table public.offers validate constraint offers_jarbschg_stunden_check;
  end if;
end;
$$;

create index if not exists offers_ferien_idx on public.offers (ferien_moeglich, schulpraktikum_moeglich) where veroeffentlicht;

-- ---------------------------------------------------------------------
-- 5. Trigger: Termine aufräumen, Beginn = erster Termin, Schulpraktikum setzen
--    (eigener Trigger, damit sql/unternehmen.sql ihn beim erneuten Einspielen
--    nicht überschreibt; läuft nach offers_pruefen – alphabetische Reihenfolge)
-- ---------------------------------------------------------------------
create or replace function public.edufy_offers_u009_pruefen()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.termine := array(select distinct d from unnest(coalesce(new.termine, '{}'::date[])) as x(d) where d is not null order by d);
  if cardinality(new.termine) > 0 then
    new.beginn := new.termine[1];
  end if;
  if new.angebotsart = 'betriebspraktikum_schule' then
    new.schulpraktikum_moeglich := true;
  end if;
  return new;
end;
$$;

drop trigger if exists offers_u009_pruefen on public.offers;
create trigger offers_u009_pruefen
  before insert or update on public.offers
  for each row execute function public.edufy_offers_u009_pruefen();

-- ---------------------------------------------------------------------
-- 6. RLS (ausdrücklich) und Spaltenrechte
-- ---------------------------------------------------------------------
alter table public.offers enable row level security;

-- RLS prüfen: die Zeilen-Policies aus sql/unternehmen.sql müssen vorhanden sein
do $$
declare
  v_fehlt text[] := '{}';
  v_name  text;
begin
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.offers'::regclass) then
    raise exception 'EDUFY:RLS_FEHLT – Row Level Security auf public.offers ist aus';
  end if;
  foreach v_name in array array['offers_select_eigene', 'offers_insert_eigene', 'offers_update_eigene', 'offers_delete_eigene'] loop
    if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'offers' and p.policyname = v_name) then
      v_fehlt := v_fehlt || v_name;
    end if;
  end loop;
  if cardinality(v_fehlt) > 0 then
    raise exception 'EDUFY:POLICY_FEHLT – auf public.offers fehlen: %', array_to_string(v_fehlt, ', ')
      using hint = 'Zuerst sql/unternehmen.sql einspielen, dann diese Datei.';
  end if;
end;
$$;

-- anon: weiterhin keine Tabellenrechte (nur list_public_offers)
revoke all on public.offers from anon;
grant insert (angebotsart, ende, termine, plaetze, stunden_pro_tag, ferien_moeglich, schulpraktikum_moeglich)
  on public.offers to authenticated;
grant update (angebotsart, ende, termine, plaetze, stunden_pro_tag, ferien_moeglich, schulpraktikum_moeglich)
  on public.offers to authenticated;

-- ---------------------------------------------------------------------
-- 7. RPC: list_public_offers – wie sql/unternehmen.sql (U-006), plus U-009-Felder
--    und Sichtbarkeit nach edufy_offer_aktuell. Rückgabetyp geändert → erst löschen.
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
  firma_beschreibung text,
  angebotsart        text,
  ende               date,
  termine            date[],
  plaetze            smallint,
  stunden_pro_tag    smallint,
  ferien_moeglich    boolean,
  schulpraktikum_moeglich boolean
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
  v_heute  date := public.edufy_heute();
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
           c.name, c.ort, c.branche, c.groesse, c.website, c.kurzbeschreibung,
           o.angebotsart, o.ende,
           array(select d from unnest(o.termine) as x(d) where d >= v_heute order by d),
           o.plaetze, o.stunden_pro_tag, o.ferien_moeglich, o.schulpraktikum_moeglich
      from public.offers o
      join public.companies c on c.id = o.company_id
     where o.veroeffentlicht
       and public.edufy_pilot_laeuft(c.status, c.pilot_ende)
       and public.edufy_offer_aktuell(o.beginn, o.ende, o.termine)
       and (o.sichtbarkeit in ('alle', 'region')
            or (o.sichtbarkeit = 'schulen' and v_school is not null and v_school = any (o.sichtbar_fuer_schulen)))
     order by o.veroeffentlicht_am desc nulls last, o.id
     limit 500;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. Zähler (U-006) mit derselben Sichtbarkeitsregel wie list_public_offers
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
       and public.edufy_offer_aktuell(o.beginn, o.ende, o.termine)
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

-- ---------------------------------------------------------------------
-- 9. Funktionsrechte
-- ---------------------------------------------------------------------
revoke execute on function public.edufy_termine_gueltig(date[]) from public, anon;
grant  execute on function public.edufy_termine_gueltig(date[]) to authenticated, service_role;
revoke execute on function public.edufy_offer_aktuell(date, date, date[]) from public, anon;
grant  execute on function public.edufy_offer_aktuell(date, date, date[]) to authenticated, service_role;
revoke execute on function public.edufy_offers_u009_pruefen() from public, anon, authenticated;

revoke execute on function public.list_public_offers() from public;
grant  execute on function public.list_public_offers() to anon, authenticated;
revoke execute on function public.edufy_offer_zaehlen(uuid, text) from public, anon, authenticated;
grant  execute on function public.edufy_offer_zaehlen(uuid, text) to service_role;

commit;
