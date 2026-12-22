# NetLeap IT Training & Solutions — Database Design

This design works with **any backend** you pick later — Java (Spring Boot), Supabase, Node.js, or anything else. It is designed for **PostgreSQL**, which is free, fast, and reliable for high traffic.

> [!TIP]
> You don't need to build all 12 tables on day one. The design is split into **3 phases** so you can start small (just 4 tables) and grow whenever you're ready.

---

## 1. Visual Map (ER Diagram)

```mermaid
erDiagram
    branches ||--o{ course_inquiries : receives
    branches ||--o{ internship_applications : receives
    branches ||--o{ team_members : hosts
    branches ||--o{ events : hosts
    branches ||--o{ gallery_items : tagged_in

    courses ||--o{ course_inquiries : about
    courses ||--o{ reviews : reviewed_for
    courses ||--o{ placements : leads_to

    internship_domains ||--o{ internship_applications : applied_for
    hiring_companies ||--o{ placements : hires

    branches {
        bigint id PK
        text name
        text city
        text address
        text phone
        boolean is_hq
    }

    courses {
        bigint id PK
        text code UK
        text title
        text track
        text description
        text image_url
        boolean is_active
        int sort_order
    }

    course_inquiries {
        bigint id PK
        bigint course_id FK
        bigint branch_id FK
        text name
        text email
        text mobile
        text city
        text message
        text status
        timestamptz created_at
    }

    internship_domains {
        bigint id PK
        text title UK
        text description
        text durations
        boolean is_open
        int sort_order
    }

    internship_applications {
        bigint id PK
        bigint domain_id FK
        bigint branch_id FK
        text name
        text email
        text phone
        text duration
        text education
        text status
        timestamptz created_at
    }

    reviews {
        bigint id PK
        bigint course_id FK
        text student_name
        text tag
        smallint rating
        text comment
        boolean is_approved
        timestamptz created_at
    }

    events {
        bigint id PK
        bigint branch_id FK
        text title
        text category
        text status
        text poster_url
        text description
        text event_date_label
        text time_range
        text location_label
        text organizer
        text registration_url
    }

    gallery_items {
        bigint id PK
        bigint branch_id FK
        text category
        text caption
        text image_url
        int sort_order
    }

    team_members {
        bigint id PK
        bigint branch_id FK
        text name
        text role
        text photo_url
        boolean is_active
        int sort_order
    }

    hiring_companies {
        bigint id PK
        text name UK
        text logo_url
        int sort_order
    }

    placements {
        bigint id PK
        bigint course_id FK
        bigint company_id FK
        text student_name
        text photo_url
        smallint placed_year
        boolean is_featured
    }

    admin_users {
        bigint id PK
        text email UK
        text password_hash
        text role
        boolean is_active
        timestamptz created_at
    }
```

---

## 2. Plain-English Table Breakdown

### Phase 1 — Must-Have (Branches, Courses & Student Leads)

| Table | What it stores | Website page | Seed rows from current site |
|---|---|---|---|
| `branches` | Nashik HQ, Sangamner, Chhatrapati Sambhaji Nagar addresses & phones | Footer, `contact.html`, `index.html` | **3** |@!
| `courses` | All course titles, tracks (`nciip` / `nciia`), descriptions, images | `courses.html`, `contact.html` dropdown | **19** (10 NCIIP+, 9 NCIIA+) |
| `course_inquiries` | Every student who submits the quote/enrollment form | `contact.html` | Starts empty (grows live) |
| `internship_applications` | Every student applying for an internship | `career.html` Apply modal | Starts empty (grows live) |

### Phase 2 — Dynamic Content (Update site without editing HTML)

| Table | What it stores | Website page | Seed rows from current site |
|---|---|---|---|
| `internship_domains` | Open internship domains & allowed durations | `career.html` | **11** |
| `reviews` | Student testimonials (hidden until `is_approved = true`) | `placements.html`, `index.html` | **8** |
| `events` | Bootcamps, workshops, and seminars | `events.html` | **1** live bootcamp |
| `gallery_items` | Photos grouped by `industry`, `internship`, `placement`, `memories`, `mou` | `gallery.html` | **44** |
| `team_members` | Faculty names, roles, and photos | `about.html` | **9** |

### Phase 3 — Placements & Admin (Optional / Later)

| Table | What it stores | Website page | Seed rows from current site |
|---|---|---|---|
| `hiring_companies` | Partner company names & logos (IBM, Wipro, ESDS, etc.) | `index.html` marquee, `placements.html` | **12** |
| `placements` | Placed student wall posters, linked to company & course | `placements.html` | **28** posters |
| `admin_users` | Staff accounts allowed to log into an admin panel | Future admin dashboard | **1–2** staff accounts |

---

## 3. Design Decisions (Why This Schema Is Fast & Safe)

- **Lowercase `snake_case` names:** Avoids PostgreSQL case-sensitivity bugs with Java/JPA, Supabase, and SQL tools.
- **`bigint generated always as identity` IDs:** SQL-standard, compact (8 bytes), fast sequential inserts, never runs out.
- **`text` + `check` constraints:** No arbitrary `varchar(120)` cutoffs, while still blocking invalid values (for example, `rating` must be `1..5`, `status` must be one of the allowed stages).
- **`timestamptz` everywhere:** Always stores timezone (important for IST vs UTC when deployed on cloud servers).
- **Safe foreign keys (`on delete set null`):** If NetLeap ever retires a course or branch, old student inquiries and reviews are **never accidentally deleted**.
- **Every foreign key is indexed:** PostgreSQL does not auto-index FKs, so explicit indexes keep joins fast.
- **Partial indexes for public pages:** Public visitors only read *active* courses, *approved* reviews, and *live/upcoming* events — partial indexes stay tiny and blazing fast even after years of data.
- **Never store images inside the database:** Only store the file path or URL (`image_url`, `photo_url`, `logo_url`). Keep actual image files in a CDN/static storage for speed and low cost.

---

## 4. PostgreSQL SQL Schema (Ready to Run)

> [!NOTE]
> Save this as `schema.sql` later when you pick your database (Supabase SQL Editor, Neon, or Spring Boot Flyway migration).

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
```

---

## 5. Open Questions to Confirm With the NetLeap Team

1. **Internship count:** The original website mentions **`350+` internships** in the About/Achievements paragraph and **`1000+` internships** in the Proud Moments box. Confirm which figure should be used everywhere.
2. **Branch tracking on forms:** Should students choose a preferred branch (`Nashik`, `Sangamner`, or `Chhatrapati Sambhaji Nagar`) when submitting an inquiry or internship application? (`branch_id` is already ready for it.)
3. **Course fees & duration:** Do you want to show course **duration / fee / syllabus PDF link** in `courses` later, or keep fees private until inquiry?
4. **Student details on placements:** Right now `placements` has `student_name`, `company_id`, `course_id`, and `placed_year`. Confirm you have permission to store/display those publicly, and whether any alumni data needs updating.
5. **Security before launch:** If you later connect directly from a browser using Supabase, turn on **Row-Level Security (RLS)** on every table (public can `INSERT` inquiries/applications/reviews and `SELECT` approved/active public items; only `admin`/`staff` can read inquiries or update/delete anything).
