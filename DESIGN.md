# Design and architecture

## Overview

The project is a single-page React application built with TypeScript and Vite. Feature code is grouped under `src/features`, with separate areas for authentication, warehouse operations, audits, and administration.

## Structure

- `src/app` contains the application shell and feature navigation.
- `src/features/auth` handles login and registration.
- `src/features/warehouse` contains pallet and location workflows, their API client, types, and pathfinding logic.
- `src/features/audit` contains the audit dashboard and its API client.
- `src/features/admin` contains user and role management and its API client.
- `src/api.ts` builds backend URLs from `VITE_API_BASE_URL`.

## API and session flow

Feature API clients use `fetch`. Login stores the returned token in `sessionStorage` under `warehouseToken`; authenticated clients send it as a bearer token. The session-scoped storage means closing the browser tab ends the stored session.

The backend base URL defaults to `https://iitassessmentbackend.onrender.com` and can be overridden with `VITE_API_BASE_URL`. Setup steps are in the [README API setup section](README.md#api-setup).

## UI and styling

The app uses React components and Tailwind CSS through the Vite plugin. Feature components own their local interaction state, while API modules keep network calls separate from presentation.
