# React + Vite

## Authentication security setup

Apply `backend/migrations/004_login_attempts.sql` to the Supabase database before using the API login route. The signup form requires at least 8 characters, uppercase and lowercase letters, a number, and a symbol. Set the same password strength policy in Supabase Auth settings so it is enforced for every signup path.

Password sign-in goes through the backend, which stores only a normalized email, failure count, and temporary lock expiry. On the fourth failed attempt it pauses sign-in for five minutes and asks Supabase Auth to email the account's recovery link. Configure Supabase Auth email delivery and the password reset redirect URL for the deployed app. Passwords are sent over HTTPS to Supabase Auth and are never stored by this app.

## Student verification

Apply `backend/migrations/005_student_verification.sql` after the login-attempt migration. Set `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` from the Supabase project's server-side secret key settings. Keep this key only on the backend; it is used to create short-lived image links for super admins and delete submitted images after review. Assign the `super_admin` role to the reviewer in `public.role_assignments` (replace the email below with the reviewer’s Auth email and run in the SQL editor):

```sql
insert into public.role_assignments (user_id, role)
select u.id, 'super_admin'
from auth.users u
where u.email = 'austineouma905@gmail.com'
  and not exists (
    select 1 from public.role_assignments r
    where r.user_id = u.id and r.role = 'super_admin'
  );
```

Students can upload their student ID and a selfie; the account remains restricted until the super admin approves it. This is a manual photo comparison, not automated liveness or proof that a card is genuine. Provide an in-person alternative and explain retention and access before collecting real student images.

Set `RESEND_API_KEY`, `MAIL_FROM`, and `APP_URL` in `backend/.env` to email every assigned super admin when a student submits verification. Create a Resend API key and verify the sender domain before using it. The notice contains no student ID or images. The submission screen reports if the provider could not send the email.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
