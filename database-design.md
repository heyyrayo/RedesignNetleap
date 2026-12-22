
## PostgreSQL SQL Schema (Ready to Run)

```sql
-- ============================================
-- PHASE 1: Branches, Courses & Leads
-- ============================================

create table branches (
  id bigint generated always as identity primary key,
  name text not null unique,
  city text not null,
  address text not null,
  phone text not null,
  is_hq boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table courses (
  id bigint generated always as identity primary key,
  code text not null unique,
  title text not null,
  track text not null check (track in ('nciip', 'nciia')),
  description text not null,
  image_url text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index courses_active_track_idx
  on courses (track, sort_order)
  where is_active = true;

create table course_inquiries (
  id bigint generated always as identity primary key,
  course_id bigint references courses(id) on delete set null,
  branch_id bigint references branches(id) on delete set null,
  name text not null,
  email text not null,
  mobile text not null,
  city text not null,
  message text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'enrolled', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index course_inquiries_course_id_idx on course_inquiries (course_id);
create index course_inquiries_branch_id_idx on course_inquiries (branch_id);
create index course_inquiries_open_idx
  on course_inquiries (created_at desc)
  where status = 'new';

create table internship_domains (
  id bigint generated always as identity primary key,
  title text not null unique,
  description text not null,
  durations text not null default '45 Days / 3 / 6 Months',
  is_open boolean not null default true,
  sort_order integer not null default 0
);

create table internship_applications (
  id bigint generated always as identity primary key,
  domain_id bigint references internship_domains(id) on delete set null,
  branch_id bigint references branches(id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  duration text not null check (duration in ('45 Days', '3 Months', '6 Months')),
  education text,
  status text not null default 'new'
    check (status in ('new', 'shortlisted', 'joined', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index internship_apps_domain_id_idx on internship_applications (domain_id);
create index internship_apps_branch_id_idx on internship_applications (branch_id);
create index internship_apps_open_idx
  on internship_applications (created_at desc)
  where status = 'new';

-- ============================================
-- PHASE 2: Dynamic Website Content
-- ============================================

create table reviews (
  id bigint generated always as identity primary key,
  course_id bigint references courses(id) on delete set null,
  student_name text not null,
  tag text not null default 'Student',
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) >= 10),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index reviews_course_id_idx on reviews (course_id);
create index reviews_approved_idx
  on reviews (created_at desc)
  where is_approved = true;

create table events (
  id bigint generated always as identity primary key,
  branch_id bigint references branches(id) on delete set null,
  title text not null,
  category text not null check (category in ('bootcamp', 'workshop', 'seminar')),
  status text not null default 'upcoming'
    check (status in ('live', 'upcoming', 'past')),
  poster_url text not null,
  description text not null,
  event_date_label text not null,
  time_range text not null,
  location_label text not null,
  organizer text not null,
  registration_url text not null,
  created_at timestamptz not null default now()
);

create index events_branch_id_idx on events (branch_id);
create index events_active_idx
  on events (status, id desc)
  where status in ('live', 'upcoming');

create table gallery_items (
  id bigint generated always as identity primary key,
  branch_id bigint references branches(id) on delete set null,
  category text not null
    check (category in ('industry', 'internship', 'placement', 'memories', 'mou')),
  caption text not null,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index gallery_items_branch_id_idx on gallery_items (branch_id);
create index gallery_items_category_idx on gallery_items (category, sort_order);

create table team_members (
  id bigint generated always as identity primary key,
  branch_id bigint references branches(id) on delete set null,
  name text not null,
  role text not null,
  photo_url text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create index team_members_branch_id_idx on team_members (branch_id);
create index team_members_active_idx
  on team_members (sort_order)
  where is_active = true;

-- ============================================
-- PHASE 3: Placements & Staff Login (Optional)
-- ============================================

create table hiring_companies (
  id bigint generated always as identity primary key,
  name text not null unique,
  logo_url text not null,
  sort_order integer not null default 0
);

create table placements (
  id bigint generated always as identity primary key,
  course_id bigint references courses(id) on delete set null,
  company_id bigint references hiring_companies(id) on delete set null,
  student_name text not null,
  photo_url text not null,
  placed_year smallint check (placed_year between 2015 and 2100),
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index placements_course_id_idx on placements (course_id);
create index placements_company_id_idx on placements (company_id);

create table admin_users (
  id bigint generated always as identity primary key,
  email text not null unique,
  password_hash text not null,
  role text not null default 'admin' check (role in ('admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
