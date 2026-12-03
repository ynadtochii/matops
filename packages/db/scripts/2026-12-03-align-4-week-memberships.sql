-- Alma Jiu Jitsu (production): move memberships to 4-week periods on the
-- "BJJ Unlimited - Founders" plan, from the owner's paper list of 2026-12-03.
--
-- For each listed member: the membership starts on the pay day, every period
-- is 4 weeks, earlier month rows are replaced by confirmed periods (Paid on =
-- the day the money came in), and old purchases are discarded. Hugo Marchante,
-- Anatolii Zhadan and Vinicius Simoni get a new membership. Afonso Arrais,
-- Rafael Tavares and José Marques (never paid, not on the list) are cancelled.
-- The two duplicate plans are archived. Every changed or written period gets a
-- membership_month_audit row by yevhenii with reason "2026-12-03 4-week alignment".
--
-- Not touched: Adam Ennis (stays on the archived "Founders 3 Months" plan;
-- archiving keeps access), Yev Hen, Joao Barbosa, unregistered people.
-- Sudip Thapa's one provisional booking stays provisional (seat counts are
-- app logic).
--
-- Run once, production only, in the Neon SQL editor (branch production).
-- Not safe to run twice: it stops if the alignment reason is already in the audit.
-- Status: run on production 2026-12-03 after a dry run (46 audit rows written).

BEGIN;

CREATE TEMP TABLE align (
  name text NOT NULL,
  person_id uuid NOT NULL,
  assignment_id uuid,
  start_day date NOT NULL
) ON COMMIT DROP;

CREATE TEMP TABLE pay (
  person_id uuid NOT NULL,
  first_period int NOT NULL,
  periods int NOT NULL,
  paid_on date NOT NULL,
  note text
) ON COMMIT DROP;

INSERT INTO align (name, person_id, assignment_id, start_day) VALUES
  ('Rudi Jones',            'f010ee57-23c6-444e-815d-3dd9a133b9c3', 'a65cb316-be84-4744-ad99-c6f020e4a8a1', '2026-11-02'),
  ('Dmytro Kysliuk',        '71928768-6f4d-4c2b-99fc-909434e89fa8', '1fc7dd1b-54ef-46c5-a7fe-921e4235ed41', '2026-11-02'),
  ('Rob Mcmackin',          '2b520745-d8c4-4887-9355-24fb230c4fd1', 'e72e06ca-6eb1-402d-a298-4891cf37de33', '2026-11-02'),
  ('Joao Gil',              'de5fdc9a-08a7-4c68-b1e6-db58142d0202', 'f6c75132-0b8d-4ef3-a241-4bd91b045d3d', '2026-11-02'),
  ('Alexandre Suspiro',     'a36a2597-f1e0-4060-a17e-dcc181c13bb3', 'a658983f-af61-4f00-98cb-d1086f846102', '2026-11-23'),
  ('Tomas Temes',           'ac21198c-5620-4b6e-b52e-9f2b0cdeb2b5', '82238630-04ee-47a2-bc3b-3e338532e762', '2026-10-30'),
  ('Manuel Luzio',          'c2decdb5-b53d-449a-921e-4b24b2216bb3', '4cdd737a-0923-4247-875c-9af8de7f1886', '2026-11-02'),
  ('Vinicius Ribeiro',      '04a14b02-4894-40f3-9b13-e645d42c4bb0', '50d1ccda-9a1d-4207-b90e-88ad3856edad', '2026-11-01'),
  ('Vinicius Simoni',       'a16baffb-bdf3-41e5-8f0b-7e6b61529d52', NULL,                                   '2026-11-02'),
  ('Oleksandr Polianychka', '9755fc38-27c3-42af-b839-049964eb97fb', '0eb4c12a-6c55-42c1-942c-2f18a022db49', '2026-11-06'),
  ('Eneas Minxolli',        '944a85e5-33fe-4d96-90dc-fb972fd88bc5', 'daace941-aa9c-4257-beaa-104e3dcdb731', '2026-11-10'),
  ('Alexandre Sobreira',    '55220663-a335-44b9-abed-7b2ab3d5418f', '11e2dc4f-8e5f-4b38-a3bf-de9a7858d1db', '2026-11-13'),
  ('Christo Genchev',       '976cf713-4d14-4b73-85f5-d2b4a1289abc', 'a1fa67e3-c583-4f6d-9284-9ed1b6fef730', '2026-11-16'),
  ('Luís Miranda',          '894a21b1-cd38-4427-bbcd-3ad888429cf5', '0f0362d0-801b-4626-b470-1b0cd8c06b41', '2026-12-01'),
  ('Anatolii Zhadan',       'cf77ec03-cf34-4a5f-ab0b-47948e68aacc', NULL,                                   '2026-12-01'),
  ('Sudip Thapa',           '95be4399-6669-4f90-802e-24cc0bc2dfd9', '18208aed-ed35-4277-8383-b6d0ae97c171', '2026-12-02'),
  ('Hugo Marchante',        '3bff83ed-355c-4199-9d33-40206fe45785', NULL,                                   '2026-12-02');

INSERT INTO pay (person_id, first_period, periods, paid_on, note) VALUES
  ('f010ee57-23c6-444e-815d-3dd9a133b9c3', 0, 4, '2026-11-02', NULL),
  ('71928768-6f4d-4c2b-99fc-909434e89fa8', 0, 3, '2026-11-02', NULL),
  ('2b520745-d8c4-4887-9355-24fb230c4fd1', 0, 3, '2026-11-02', NULL),
  ('de5fdc9a-08a7-4c68-b1e6-db58142d0202', 0, 3, '2026-11-02', NULL),
  ('a36a2597-f1e0-4060-a17e-dcc181c13bb3', 0, 3, '2026-11-23', NULL),
  ('ac21198c-5620-4b6e-b52e-9f2b0cdeb2b5', 0, 1, '2026-10-30', NULL),
  ('c2decdb5-b53d-449a-921e-4b24b2216bb3', 0, 1, '2026-11-02', NULL),
  ('04a14b02-4894-40f3-9b13-e645d42c4bb0', 0, 1, '2026-11-01', NULL),
  ('a16baffb-bdf3-41e5-8f0b-7e6b61529d52', 0, 1, '2026-11-02', NULL),
  ('a16baffb-bdf3-41e5-8f0b-7e6b61529d52', 1, 1, '2026-11-30', 'December cash as agreed'),
  ('9755fc38-27c3-42af-b839-049964eb97fb', 0, 1, '2026-11-06', NULL),
  ('944a85e5-33fe-4d96-90dc-fb972fd88bc5', 0, 1, '2026-11-10', NULL),
  ('55220663-a335-44b9-abed-7b2ab3d5418f', 0, 1, '2026-11-13', NULL),
  ('976cf713-4d14-4b73-85f5-d2b4a1289abc', 0, 1, '2026-11-16', NULL),
  ('894a21b1-cd38-4427-bbcd-3ad888429cf5', 0, 1, '2026-12-01', NULL),
  ('cf77ec03-cf34-4a5f-ab0b-47948e68aacc', 0, 1, '2026-12-01', NULL),
  ('95be4399-6669-4f90-802e-24cc0bc2dfd9', 0, 1, '2026-12-02', NULL),
  ('3bff83ed-355c-4199-9d33-40206fe45785', 0, 1, '2026-12-02', NULL);

DO $$
DECLARE
  org constant text := 'c1MVwarUjSdesaVpMVS05s486sFGqFCV';
  actor constant text := '9dogdPoyvudllv8OvsxInGPE1KeGwj3I';
  founders constant uuid := '523d9f40-b819-4bb4-8870-741efc00eaf0';
  tz constant text := 'Europe/Lisbon';
  why constant text := '2026-12-03 4-week alignment';
  full_minor constant int := 6900;
  rule_from constant int := 3;
  rule_minor constant int := 5900;
  a record;
  p record;
  m record;
  aid uuid;
  purchase uuid;
  total int;
  share int;
  i int;
BEGIN
  IF EXISTS (SELECT 1 FROM membership_month_audit WHERE organization_id = org AND reason = why) THEN
    RAISE EXCEPTION 'Already run: the audit holds "%"', why;
  END IF;

  FOR a IN SELECT * FROM align LOOP
    IF a.assignment_id IS NULL THEN
      IF EXISTS (SELECT 1 FROM access_assignment WHERE person_id = a.person_id AND status <> 'cancelled') THEN
        RAISE EXCEPTION '% already has a membership', a.name;
      END IF;
      INSERT INTO access_assignment
        (organization_id, person_id, plan_id, assigning_entity_id, start_month, starts_on, period_weeks, status, assigned_by)
      VALUES (org, a.person_id, founders, org, a.start_day, a.start_day, 4, 'active', actor)
      RETURNING id INTO aid;
      UPDATE align SET assignment_id = aid WHERE person_id = a.person_id;
    ELSE
      aid := a.assignment_id;
      IF NOT EXISTS (SELECT 1 FROM access_assignment WHERE id = aid AND person_id = a.person_id AND status = 'active') THEN
        RAISE EXCEPTION '% has no active membership %', a.name, aid;
      END IF;
      FOR m IN SELECT * FROM membership_month WHERE assignment_id = aid LOOP
        INSERT INTO membership_month_audit
          (organization_id, assignment_id, month, event, before_status, after_status, reason, price_minor, currency, deadline, calendar_time_zone, actor_id)
        VALUES (org, aid, m.month, 'corrected', m.status, 'unpaid', why, m.price_minor, m.currency, m.deadline, m.calendar_time_zone, actor);
      END LOOP;
      DELETE FROM membership_month WHERE assignment_id = aid;
      UPDATE membership_purchase SET discarded_at = now(), discarded_by = actor
      WHERE assignment_id = aid AND discarded_at IS NULL;
      UPDATE access_assignment SET
        plan_id = founders,
        start_month = a.start_day,
        starts_on = a.start_day,
        end_month = NULL,
        period_anchor = NULL,
        period_anchor_from = NULL,
        earlier_anchors = '[]'::jsonb,
        period_weeks = 4,
        updated_at = now()
      WHERE id = aid;
    END IF;
  END LOOP;

  FOR p IN
    SELECT pay.*, align.assignment_id, align.start_day
    FROM pay JOIN align USING (person_id)
    ORDER BY align.name, pay.first_period
  LOOP
    share := CASE WHEN p.periods >= rule_from THEN rule_minor ELSE full_minor END;
    total := share * p.periods;
    INSERT INTO membership_purchase
      (organization_id, assignment_id, first_month, months, total_minor, currency, discount_from_months, discount_month_minor, recorded_by)
    VALUES (org, p.assignment_id, p.start_day + 28 * p.first_period, p.periods, total, 'EUR', rule_from, rule_minor, actor)
    RETURNING id INTO purchase;
    FOR i IN p.first_period .. p.first_period + p.periods - 1 LOOP
      INSERT INTO membership_month
        (organization_id, assignment_id, month, status, version, reviewed_by, reviewed_at, price_minor, currency, calendar_time_zone, cash_paid_on, payment_note, purchase_id)
      VALUES (org, p.assignment_id, p.start_day + 28 * i, 'confirmed', 1, actor, now(), share, 'EUR', tz, p.paid_on, p.note, purchase);
      INSERT INTO membership_month_audit
        (organization_id, assignment_id, month, event, before_status, after_status, reason, price_minor, currency, calendar_time_zone, actor_id)
      VALUES (org, p.assignment_id, p.start_day + 28 * i, 'confirmed', NULL, 'confirmed', why, share, 'EUR', tz, actor);
    END LOOP;
  END LOOP;

  FOR m IN
    SELECT mm.* FROM membership_month mm
    WHERE mm.assignment_id IN (
      '0d68cbfb-9f02-406d-8f97-65460b7072c7',
      'b1cee1b8-f5ca-4b37-a8f4-cfea4e7f21a9',
      'db78b945-3d3c-4ec8-8c00-a3db77745053')
  LOOP
    IF m.status <> 'unpaid' THEN
      RAISE EXCEPTION 'Membership % has a % period, expected none paid', m.assignment_id, m.status;
    END IF;
  END LOOP;
  DELETE FROM membership_month WHERE assignment_id IN (
    '0d68cbfb-9f02-406d-8f97-65460b7072c7',
    'b1cee1b8-f5ca-4b37-a8f4-cfea4e7f21a9',
    'db78b945-3d3c-4ec8-8c00-a3db77745053');
  UPDATE access_assignment SET status = 'cancelled', updated_at = now()
  WHERE id IN (
    '0d68cbfb-9f02-406d-8f97-65460b7072c7',
    'b1cee1b8-f5ca-4b37-a8f4-cfea4e7f21a9',
    'db78b945-3d3c-4ec8-8c00-a3db77745053')
    AND status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Afonso, Rafael and José were not active';
  END IF;

  UPDATE access_plan SET archived_at = now(), updated_at = now()
  WHERE id IN ('9018f982-13a0-4796-b4b8-69127f8916c9', '31a289bd-c89d-4d03-a927-4a472a697cc9')
    AND archived_at IS NULL;
END $$;

SELECT
  pe.name,
  pl.name AS plan,
  aa.status,
  aa.start_month,
  aa.period_weeks,
  (SELECT string_agg(mm.month || ' ' || mm.status || ' ' || mm.price_minor / 100.0 || ' paid ' || mm.cash_paid_on, '; ' ORDER BY mm.month)
     FROM membership_month mm WHERE mm.assignment_id = aa.id) AS periods,
  (SELECT max(mm.month) + 28 FROM membership_month mm
     WHERE mm.assignment_id = aa.id AND mm.status = 'confirmed') AS next_due
FROM access_assignment aa
JOIN person pe ON pe.id = aa.person_id
JOIN access_plan pl ON pl.id = aa.plan_id
WHERE aa.organization_id = 'c1MVwarUjSdesaVpMVS05s486sFGqFCV'
ORDER BY aa.status, next_due NULLS LAST, pe.name;

COMMIT;
