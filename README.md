# IIT Assessment Frontend

React and TypeScript frontend for the warehouse assessment application. It includes sign-in and registration, warehouse pallet and location workflows, audit dashboards, and user administration.

## Getting started

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Vite prints the local development URL when the server starts. To create a production build, run `npm run build`.

## API setup

The frontend uses `VITE_API_BASE_URL` as its backend base URL. Copy `.env.example` to `.env.local` and set the URL for the backend you want to use:

```env
VITE_API_BASE_URL=https://iitassessmentbackend.onrender.com
```

For a local backend, set it to `http://127.0.0.1:8000`. Restart the Vite dev server after changing the environment file. If the variable is omitted, the frontend defaults to the hosted backend URL above.

Login and registration requests do not send a bearer token. Other API requests use the token saved in session storage after login. The frontend API clients are in `src/features/*/api.ts`; the shared base URL helper is in `src/api.ts`.

## Project documentation

- [Design and architecture](DESIGN.md)
- [AI usage disclosure](AI_USAGE.md)

## Available scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — type-check and build the app.
- `npm run lint` — run ESLint.
- `npm run preview` — serve the production build locally.

There is currently no `npm test` script or Playwright configuration in this repository.
