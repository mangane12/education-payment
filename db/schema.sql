CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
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

CREATE TABLE IF NOT EXISTS students (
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
  FOREIGN KEY (course_id, owner_id) REFERENCES courses(id, owner_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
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
  FOREIGN KEY (course_id, owner_id) REFERENCES courses(id, owner_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id, course_id, owner_id) REFERENCES students(id, course_id, owner_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS students_course_idx ON students(course_id, owner_id, name);
CREATE INDEX IF NOT EXISTS payments_course_month_idx ON payments(course_id, owner_id, month_key DESC);
