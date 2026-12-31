-- =============================================================================
-- Migration PostgreSQL local -> Supabase PostgreSQL
-- Projet : Carnet de Suivi (EduPay)
--
-- Objectif :
--   Reproduire exactement le schéma existant (db/schema.sql) dans le schéma
--   `public` de Supabase et sécuriser l'accès face à l'API REST publique
--   (PostgREST) de Supabase.
--
-- Prérequis :
--   - À exécuter dans Supabase SQL Editor (rôle `postgres`) ou via psql
--     connecté en Session Pooler (port 5432) / Direct Connection.
--   - Ce script est idempotent (safe à relancer) et transactionnel.
--   - Ne contient aucune opération destructive (ni DROP, ni TRUNCATE).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Tables et contraintes (reproduction fidèle de db/schema.sql)
--    Note : gen_random_uuid() est natif depuis PostgreSQL 13 (aucune extension
--    externe requise sur Supabase).
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.courses (
  id text PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  title varchar(120) NOT NULL,
  year varchar(30) NOT NULL,
  monthly_fee integer NOT NULL CHECK (monthly_fee BETWEEN 500 AND 10000000),
  color text NOT NULL CHECK (color IN ('cobalt', 'vert', 'ambre', 'framboise', 'indigo')),
  is_closed boolean NOT NULL DEFAULT false,
  student_count integer NOT NULL DEFAULT 0 CHECK (student_count >= 0),
  arrears_count integer NOT NULL DEFAULT 0 CHECK (arrears_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, owner_id)
);

CREATE TABLE IF NOT EXISTS public.students (
  id text PRIMARY KEY,
  course_id text NOT NULL,
  owner_id uuid NOT NULL,
  name varchar(120) NOT NULL,
  grade varchar(40) NOT NULL,
  parent_phone varchar(40) NOT NULL DEFAULT '',
  start_month varchar(7) NOT NULL CHECK (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, course_id, owner_id),
  FOREIGN KEY (course_id, owner_id) REFERENCES public.courses(id, owner_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.payments (
  id text PRIMARY KEY,
  course_id text NOT NULL,
  owner_id uuid NOT NULL,
  student_id text NOT NULL,
  student_name varchar(120) NOT NULL,
  student_grade varchar(40) NOT NULL,
  month_key varchar(7) NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  month_label varchar(40) NOT NULL,
  amount integer NOT NULL CHECK (amount BETWEEN 1 AND 10000000),
  paid_date varchar(10) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, month_key),
  FOREIGN KEY (course_id, owner_id) REFERENCES public.courses(id, owner_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id, course_id, owner_id) REFERENCES public.students(id, course_id, owner_id) ON DELETE CASCADE
);

-- -----------------------------------------------------------------------------
-- 2. Index
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS students_course_idx
  ON public.students(course_id, owner_id, name);

CREATE INDEX IF NOT EXISTS payments_course_month_idx
  ON public.payments(course_id, owner_id, month_key DESC);

-- -----------------------------------------------------------------------------
-- 3. Sécurité Supabase : blocage de l'exposition publique (PostgREST / GraphQL)
--
--    L'application n'utilise NI @supabase/supabase-js NI Supabase Auth.
--    Toutes les opérations passent par le backend Next.js via `pg`.
--    Activer RLS sans politique permissive + révoquer les droits des rôles
--    `anon`, `authenticated` et `PUBLIC` interdit tout accès direct depuis
--    l'API publique Supabase tout en laissant le backend serveur (`postgres`
--    ou un rôle serveur dédié avec BYPASSRLS) accéder aux données.
-- -----------------------------------------------------------------------------

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.app_users FROM PUBLIC;
REVOKE ALL ON TABLE public.courses   FROM PUBLIC;
REVOKE ALL ON TABLE public.students  FROM PUBLIC;
REVOKE ALL ON TABLE public.payments  FROM PUBLIC;

-- Les rôles Supabase `anon` et `authenticated` existent sur tout projet Supabase.
-- Le bloc DO évite une erreur si le script est rejoué sur un PostgreSQL local.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public.app_users FROM anon;
    REVOKE ALL ON TABLE public.courses   FROM anon;
    REVOKE ALL ON TABLE public.students  FROM anon;
    REVOKE ALL ON TABLE public.payments  FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public.app_users FROM authenticated;
    REVOKE ALL ON TABLE public.courses   FROM authenticated;
    REVOKE ALL ON TABLE public.students  FROM authenticated;
    REVOKE ALL ON TABLE public.payments  FROM authenticated;
  END IF;
END
$$;

COMMIT;

-- -----------------------------------------------------------------------------
-- 4. Requêtes de vérification post-migration (optionnelles, à exécuter à part)
-- -----------------------------------------------------------------------------
-- SELECT table_name,
--        (SELECT c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
--         WHERE n.nspname = 'public' AND c.relname = t.table_name) AS rls_enabled
-- FROM information_schema.tables t
-- WHERE t.table_schema = 'public'
--   AND t.table_name IN ('app_users', 'courses', 'students', 'payments')
-- ORDER BY t.table_name;
--
-- SELECT 'app_users' AS table_name, count(*) AS row_count FROM public.app_users
-- UNION ALL SELECT 'courses',  count(*) FROM public.courses
-- UNION ALL SELECT 'students', count(*) FROM public.students
-- UNION ALL SELECT 'payments', count(*) FROM public.payments;
