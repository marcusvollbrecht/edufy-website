-- Altdaten für migration_f014.sh (Schema-Stand vor F-014). Quelle: QA-Scratchpad t/seed_alt.sql
-- Verein A: Zustimmung liegt vor, kein Pilot, Status noch wartet_auf_schulleitung (Bug-Zustand); Verein B: aktiv mit 12-stelligem Code
insert into auth.users (id, email, email_confirmed_at) values
 ('00000000-0000-0000-0000-0000000000a1','a@verein.de', now()),
 ('00000000-0000-0000-0000-0000000000b1','b@verein.de', now());
insert into public.schools (id, name, schulform, strasse, plz, ort, bundesland) values
 ('00000000-0000-0000-0000-00000000a5a5','Schule A','gymnasium','Weg 1','50667','Köln','NW'),
 ('00000000-0000-0000-0000-00000000b5b5','Schule B','realschule','Weg 2','80331','München','BY');
insert into public.foerdervereine (id, school_id, vereinsname, status, gemeinnuetzig) values
 ('00000000-0000-0000-0000-0000000000fa','00000000-0000-0000-0000-00000000a5a5','FV A','wartet_auf_schulleitung',false),
 ('00000000-0000-0000-0000-0000000000fb','00000000-0000-0000-0000-00000000b5b5','FV B','aktiv',true);
insert into public.foerderverein_profiles (id, foerderverein_id, vorname, nachname, funktion, email, vertretung_bestaetigt) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000fa','Thomas','A','vorsitz','a@verein.de',true),
 ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000fb','Petra','B','kassenwart','b@verein.de',true);
insert into public.schulleitung_zustimmungen (foerderverein_id, school_id, schulleitung_email, token_hash, angefragt_von_name, mail_version, ablauf_am,
  entscheidung, entschieden_am, name, funktion, zeichnungsbefugnis_bestaetigt, kenntnis_beteiligung_bestaetigt, gremien_bestaetigt, text_version, versand_status)
values ('00000000-0000-0000-0000-0000000000fa','00000000-0000-0000-0000-00000000a5a5','sl@schule-a.de', encode(sha256('tokenAAAAAAAAAAAAAAAAAAAAAAA'::bytea),'hex'),'Thomas A','v1', now()+interval '30 days',
  'zustimmung', now(), 'Dr. Krüger','schulleitung', true, true, true, 'schulleitung-zustimmung-v1-2026-12-02','versendet');
insert into public.foerderverein_einladungscodes (foerderverein_id, code) values ('00000000-0000-0000-0000-0000000000fb','abcdefghjkmn');
