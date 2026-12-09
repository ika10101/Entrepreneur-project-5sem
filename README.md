# Nrithya Dhama website (MVP)

A responsive Next.js website with Home, About, Programmes, Gallery, Admissions, Contact, a Supabase-backed enquiry form, and a staff login/dashboard for reviewing and updating enquiry statuses.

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

## 4. Deploy

Push the project to GitHub, import it into Vercel, and add the three environment variables from `.env.local` in Vercel Project Settings > Environment Variables. Deploy. Never commit `.env.local` or share your Supabase keys.

## 5. Content and permissions

Review all text, contact details, address, and video embeds before publishing. Ensure the academy has permission to publish identifiable student images/videos. The project intentionally does not invent class timings, fees, awards, testimonials, or founder biography.

## MVP limits

Video entries are currently maintained in the source code, not through an admin editor. Events management, fee management, chatbot, and advanced analytics are not included yet.
