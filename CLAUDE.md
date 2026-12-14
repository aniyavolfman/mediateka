# mediateka-api

REST API for a personal list of books, movies, series and games. Express 5, Prisma 7 on SQLite, Zod 4. API only, runs locally.

## Docs

- `PRD.md`: product scope, users, business rules and open questions. Read it before you change how media items, auth or validation behave, and when a request touches an open question.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or plan new work.
- `docs/openapi.yaml`: OpenAPI description of the API. Update it in the same change whenever an endpoint changes.
- `specs/`: one spec per feature. Read the feature's spec before you plan, build or review that feature.

## Reuse first

Extend these before you write a new helper or schema.

- Request validation: `validate({ body, query, params })` in `src/middleware/validate.ts`. It replaces `req.body` with the parsed body. Parsed query and params go to `res.locals.query` and `res.locals.params`; controllers read them there, typed as `Response<unknown, Locals>` (see `src/media/media.controller.ts`).
- Current user: `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`. Session cookie: `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in the same file.
- Status, rating and completion date: `applyCompletionRule` in `src/media/completion-rule.ts`. Every create and update of a media item passes through it.
- Token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- Errors: throw `createError(status, message)` from `http-errors`, or a `ZodError` with a `path` for a 400 on one field. `errorHandler` in `src/middleware/error-handler.ts` turns both into `{ message, errors }`.
- Media schemas in `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, plus inferred types. Enums come from the generated Prisma enums.
- Auth schemas in `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.
- Env: `env` in `src/config/env.ts`. Add new variables to its schema and to `.env.example`.
- Media reads and writes: `src/media/media.service.ts`, with the shared `mediaSelect`.

## Checks

The project needs Node 24 (`.nvmrc`). The default shell Node can be older, so start each command with `source ~/.nvm/nvm.sh && nvm use &&`.

- `npm run typecheck`
- `npm run lint`
- `npm run format:check`: it also checks Markdown. It flags `.vscode/settings.json`, an untracked local editor file; leave that file to the user.

## Gotchas

- Ownership: every media query filters by the `userId` from `getAuthUser`. Another user's item gives 404, the same as a missing one.
- Body schemas are `z.strictObject`, so unknown fields give 400. `listMediaQuerySchema` is `z.object` and drops unknown query parameters.
- TypeScript runs on Node type stripping (`erasableSyntaxOnly`, no build). Use union types and `as const` objects in place of `enum`, `namespace` and constructor parameter properties. Relative imports end in `.ts`.
- The Prisma client lives in `generated/prisma/`, which is gitignored. A change to `prisma/schema.prisma` needs a new migration and a regenerated client; ask the user first, because the data model is theirs to approve.
- `dev.db` holds the user's local data. `npm run db:reset` wipes it; ask before you run it or any migration.
- `cookies.txt` holds a live session cookie from the README curl flow. Treat it as a secret.
