# Repository instructions

Read `README.md` and `planning/frontend/CURRENT_STATE.md` before starting work.
Follow the existing scope, feature boundaries and phase permissions. A phase
starts only after the owner's explicit permission.

The API lives in the
[HawalekNow](https://github.com/mohamedfathy5242420-cloud/HawalekNow) repository.
Its [Git workflow](https://github.com/mohamedfathy5242420-cloud/HawalekNow/blob/main/docs/GIT_WORKFLOW.md)
applies here too. A change that needs both sides needs one pull request in each
repository; merge the backend one first, because CI here builds backend `main`.

- Put every HTTP request model in its own file. The filename matches the type
  exactly, such as `LoginRequest.ts`. Do not create aggregate request files.
- Keep `core`, `shared` and `features` boundaries; `tools/boundaries.mjs` checks them.
- Keep Arabic and English translation keys identical.
- Run build, lint, format, translation checks and affected tests before reporting
  the work complete.
