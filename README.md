# React + Vite

## Authentication security setup

Apply `backend/migrations/004_login_attempts.sql` to the Supabase database before using the API login route. The signup form requires at least 8 characters, uppercase and lowercase letters, a number, and a symbol. Set the same password strength policy in Supabase Auth settings so it is enforced for every signup path.

Password sign-in goes through the backend, which stores only a normalized email, failure count, and temporary lock expiry. On the fourth failed attempt it pauses sign-in for five minutes and asks Supabase Auth to email the account's recovery link. Configure Supabase Auth email delivery and the password reset redirect URL for the deployed app. Passwords are sent over HTTPS to Supabase Auth and are never stored by this app.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
