# Nrithya Dhama website (MVP)

A responsive Next.js website with Home, About, Programmes, Gallery, Admissions, Contact, a Supabase-backed enquiry form, a Student Portal, and a full admin area where staff manage enquiries, students, classes, attendance and announcements. See [Admin guide](#4-admin-guide) for how the admin side works.

## 1. Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 2. Configure Supabase (needed for saved enquiries and admin)

1. Create a project at https://supabase.com.
2. In Project Settings > API, copy the Project URL and anon/public key.
3. Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
```

   The service role key (Project Settings > API > `service_role`) is used **only on the server** by `/api/admin/students` to create, delete and reset passwords for student logins. Never prefix it with `NEXT_PUBLIC_` and never commit it.

4. In Supabase > SQL Editor, run the whole of `supabase/schema.sql`. It creates every table (enquiries, admins, students, classes, enrolments, attendance, announcements) with row level security. It is safe to run again after updates.
5. In Supabase Authentication > Providers, keep Email enabled and **disable public sign-ups** (students and staff are created by admins).
6. In Authentication > Users, create the staff account (e.g. for Dr Rekha Raju), then make it an admin in the SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'staff@example.com'
   on conflict do nothing;
   ```

7. Restart the development server after editing `.env.local`, then sign in at `/admin/login`.

**Security model:** only users listed in `admin_users` can read or change enquiries and student data. Students can only read their own profile, classes, attendance and published announcements. Anyone can submit an enquiry, but cannot set its status or notes.

## 3. Pages

- `/` Home
- `/about` About
- `/programmes` Programmes
- `/gallery` Seven supplied YouTube videos
- `/admissions` Enquiry form
- `/contact` Contact details and enquiry form
- `/student-portal` Student login and dashboard
- `/admin/login` Staff login (admins only)
- `/admin` Admin area (requires Supabase setup and an admin account):
  - **Dashboard** – counts and latest enquiries, quick actions
  - **Enquiries** – filter by status, search, change status, staff notes, delete, CSV export, “Enrol as student”
  - **Students** – create student logins (with an initial password), edit details, mark inactive, reset password, enrol in classes, delete, CSV export
  - **Classes** – create/edit/deactivate/delete classes, see enrolment counts
  - **Attendance** – pick a class and date, mark Present/Absent/Late/Excused with notes, edit past sessions, CSV export
  - **Announcements** – write, publish/unpublish, edit and delete announcements shown in the Student Portal

## 4. Admin guide

The admin area lives at `/admin`. It is where academy staff handle everything behind the public website and the Student Portal. Whatever an admin saves here appears straight away for students in `/student-portal`.

### 4.1 Signing in and access

- Go to `/admin/login` (there is also a **Staff Access** link in the site footer) and sign in with a staff email and password.
- Only accounts listed in the `admin_users` table can enter. Any other account, including a student's, is signed out with the message *"This account does not have admin access"*.
- If someone signs in elsewhere with an account that is not an admin and then opens `/admin`, they see a **No admin access** page with a sign-out button.
- Visiting any admin page while signed out redirects to `/admin/login`.
- Use **Sign out** at the bottom of the sidebar when you are finished, especially on a shared computer.

### 4.2 First-time setup walkthrough

Once Supabase is configured (section 2), a typical first session is:

1. **Classes**: create the academy's classes, e.g. *Bharatanatyam – Beginners*, with instructor, schedule and location.
2. **Students**: add each student with their email and an initial password, and tick the classes they attend.
3. Share each student's email and password with them so they can sign in at `/student-portal`.
4. **Announcements**: post a welcome note or upcoming dates.
5. **Attendance**: from then on, mark attendance after each class.

### 4.3 Dashboard (`/admin`)

- Summary cards: **new enquiries** (and the total), **active students**, **active classes**, **attendance records marked today** and **published announcements**.
- **Latest enquiries**: the six most recent, each with its status.
- **Quick actions**: shortcuts to mark today's attendance, add a student, create a class or post an announcement. Each shortcut opens the right form directly.

### 4.4 Enquiries (`/admin/enquiries`)

Every submission from the Admissions and Contact forms lands here, newest first.

- **Filter by status** with the buttons at the top. Each shows how many enquiries it holds.
- **Search** by name, email, phone, programme or message text.
- **Status**: change it from the dropdown on each enquiry. Suggested flow:

  | Status | Meaning |
  | --- | --- |
  | New | Just received, nobody has responded yet |
  | Contacted | Staff have called, emailed or messaged the person |
  | Follow-up Required | Waiting on something, e.g. a trial class or a reply |
  | Admitted | The person has joined as a student |
  | Closed | Not proceeding, or resolved |

- **Contact links**: click the email or phone to start an email or call. **WhatsApp** opens a chat with the number.
- **Staff notes**: add private notes (e.g. *"Trial class booked for Saturday"*). Students and the public never see them.
- **Enrol as student →** opens the *Add student* form already filled with the enquiry's name, email, phone and programme. When the student is created, the enquiry is set to **Admitted** automatically.
- **Delete** removes an enquiry permanently, after you confirm.
- **Export CSV** downloads the enquiries currently shown (it respects the filter and search).

### 4.5 Students (`/admin/students`)

Each student has a **login** (Supabase Auth user) and a **profile** (name, email, phone, programme, joined date, active flag).

- **+ Add student**: enter name, email, phone, programme, joined date and an **initial password** of at least 8 characters. You can also tick classes to enrol them in straight away. The student can sign in to the Student Portal immediately; their email is confirmed automatically, so no verification email is sent.
- **Edit**: change details or untick **Active student**. Changing the email also changes the email they sign in with.
- **Reset password**: set a new password and pass it on to the student.
- **Manage** (in the Classes column): tick or untick the classes the student is enrolled in.
- **Delete**: permanently removes the login, the profile, enrolments and all attendance history. To keep records for a student who has left, **mark them inactive instead**.
- **Search** and the **Active / Inactive / All** filter help find students. **Export CSV** downloads the list, including each student's classes.

> Creating, deleting and resetting passwords need `SUPABASE_SERVICE_ROLE_KEY` on the server. Without it, those three actions show an error and everything else still works.

### 4.6 Classes (`/admin/classes`)

- **+ New class**: title, programme (Bharatanatyam or Mohiniyattam), instructor, schedule (free text, e.g. *Sat & Sun, 10:00–11:30 am*) and location.
- Each class card shows how many students are enrolled.
- **Active** classes appear in enrolled students' portals and on the Attendance page. Untick **Active** to retire a class but keep its history.
- **Delete** removes the class along with its enrolments and attendance records.

### 4.7 Attendance (`/admin/attendance`)

1. Choose a **class** and a **date**. The date defaults to today, and future dates cannot be chosen.
2. Every student enrolled in that class is listed, set to **Present** by default.
3. Click **Present**, **Absent**, **Late** or **Excused** for each student, and add a note if needed. **Mark all: Present / Absent** sets every row at once.
4. Click **Save attendance**.

- If a date has already been marked, the saved values load and saving again updates them. There are never duplicate records.
- **Recent sessions** (right-hand panel) lists the last ten dates marked for the class, with how many students attended (Present or Late). Click a date to reopen it.
- **Export class CSV** downloads the full attendance history of the selected class.
- Students see their own records, and an attendance percentage, under *Attendance* in the Student Portal.

### 4.8 Announcements (`/admin/announcements`)

- **+ New announcement**: title and message. Tick **Publish now** to show it to students immediately, or leave it unticked to save a draft.
- **Publish / Unpublish** toggles whether students can see it. **Edit** and **Delete** are on each announcement.
- Published announcements appear, newest first, on every student's portal Overview and Announcements tabs.

### 4.9 Managing admins

Admins are managed in the Supabase SQL Editor, so a student can never grant themselves admin rights.

```sql
-- Add an admin (create the user first in Authentication > Users)
insert into public.admin_users (user_id)
select id from auth.users where email = 'new.staff@example.com'
on conflict do nothing;

-- List admins
select u.email, a.created_at
from public.admin_users a join auth.users u on u.id = a.user_id;

-- Remove an admin (their login still exists but loses admin access)
delete from public.admin_users
where user_id = (select id from auth.users where email = 'old.staff@example.com');
```

Admin accounts cannot be deleted from the Students page. Staff change their own password through Supabase (Authentication > Users > *Send password recovery*), or an existing admin can set one there.

### 4.10 How the data fits together

| Table | Holds | Who can read | Who can change |
| --- | --- | --- | --- |
| `enquiries` | Website enquiries, status, staff notes | Admins | Public can insert new ones; admins manage |
| `admin_users` | Which logins are admins | Admins | SQL Editor only |
| `student_profiles` | Student details; `id` = their login's id | The student (own row), admins | Admins |
| `student_classes` | Classes | Enrolled students, admins | Admins |
| `student_class_enrollments` | Which student is in which class | The student (own rows), admins | Admins |
| `student_attendance` | One row per student, class and date | The student (own rows), admins | Admins |
| `student_announcements` | Announcements and a published flag | Signed-in users (published only), admins | Admins |

Deleting a student's login cascades to their profile, enrolments and attendance. Deleting a class cascades to its enrolments and attendance.

### 4.11 Where the code lives

```
app/admin/layout.tsx            Access check (is_admin), sidebar, sign out
app/admin/login/page.tsx        Admin login
app/admin/page.tsx              Dashboard
app/admin/enquiries/page.tsx    Enquiries
app/admin/students/page.tsx     Students, enrolments, password reset
app/admin/classes/page.tsx      Classes
app/admin/attendance/page.tsx   Attendance marking
app/admin/announcements/page.tsx Announcements
app/api/admin/students/route.ts Server route: create / update login / delete students
components/admin/ui.tsx         Shared admin UI (modals, badges, CSV export, helpers)
lib/supabase-admin.ts           Server-only service-role client + admin check
supabase/schema.sql             Tables, is_admin() and row level security
```

Most admin pages talk to Supabase directly from the browser using the signed-in admin's session; row level security is what enforces the permissions. Actions that need to manage logins go through `/api/admin/students`. That route checks the caller's access token and confirms they are in `admin_users` before using the service role key.

### 4.12 Security notes

- Keep **public sign-ups disabled** in Supabase. Accounts are only created by admins.
- The service role key bypasses all security rules. Keep it only in `.env.local` and Vercel, never in client code, never with a `NEXT_PUBLIC_` prefix, and never in git.
- Hiding the admin pages is only for convenience; the real protection is the database rules in `supabase/schema.sql`. Re-run that file after pulling updates.
- Initial passwords set by admins are visible while typing. Ask students to keep them private, and reset them if shared by mistake.

### 4.13 Troubleshooting

| Problem | Fix |
| --- | --- |
| *"Admin is not configured"* | Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local` and restart `npm run dev` |
| *"Could not verify admin access. Has supabase/schema.sql been run?"* | Run `supabase/schema.sql` in the SQL Editor |
| *"This account does not have admin access"* | Add the account to `admin_users` (section 4.9) |
| *"SUPABASE_SERVICE_ROLE_KEY is not set on the server…"* | Add the key to `.env.local` / Vercel and restart or redeploy |
| *"A user with this email address has already been registered"* | That email already has a login. Use a different email, or delete the old login in Supabase Authentication |
| A student says they see no classes | Check the class is **Active** and the student is enrolled (Students > Manage) |
| A student says *"Your student profile has not been added yet"* | Their login exists without a profile (e.g. created by hand in Supabase). Delete that user in Supabase and re-add them from the Students page |
| Empty lists or *"permission denied"* errors | Make sure you are signed in as an admin and that the latest `schema.sql` has been run |

## 5. Deploy

Push the project to GitHub, import it into Vercel, and add the three environment variables from `.env.local` in Vercel Project Settings > Environment Variables. Deploy. Never commit `.env.local` or share your Supabase keys.

## 6. Content and permissions

Review all text, contact details, address, and video embeds before publishing. Ensure the academy has permission to publish identifiable student images/videos. The project intentionally does not invent class timings, fees, awards, testimonials, or founder biography.

## MVP limits

Video entries are currently maintained in the source code, not through an admin editor. Events management, fee management, chatbot, and advanced analytics are not included yet.
