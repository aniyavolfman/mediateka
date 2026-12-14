# Spec: API documentation

Status: done. Task source: `ROADMAP.md`.

## Goal

A person who uses the API can open one page on the running server, read every endpoint, and send real requests from it. The page shows an OpenAPI description of the API as it behaves today. The description changes in the same commit as any endpoint it describes.

## Done when

### Access

- `GET /docs` serves a Swagger UI page.
- `GET /docs/openapi.yaml` serves the raw OpenAPI description.
- Both work without a session cookie.
- Both work when `NODE_ENV` is `development`, `test` or `production`.
- `GET /docs/` serves the same page as `GET /docs`.
- The page works with no internet connection.

### Coverage

- The description lists all nine endpoints: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
- `GET /auth/me` and every `/media` endpoint are marked as needing the `session` cookie.
- Every request field, query parameter and path parameter shows its limits as the API enforces them today, for example the title length, the rating range and the page size.

### Try it out

- "Try it out" works for every endpoint when `NODE_ENV` is `development`.
- After a `POST /auth/login` from the page, the browser keeps the `session` cookie and sends it with the next requests from the page.
- The page has no separate login form or token field.
- A note at the top of the page says that requests change real data in the local database (`dev.db`).

### Business rules

- The description states the rules that `PRD.md` lists under "Business rules", with no mark.
- The description states the current behaviour that is not confirmed, each with a "may change" mark. This covers:
  - every rule under "Business rules taken from code (not confirmed)" in `PRD.md`;
  - the current behaviour that `PRD.md` names under "Open questions", where it touches an endpoint: every status transition is allowed, the rating is optional and cannot be removed while the item stays completed, duplicate titles are allowed.
- The "may change" mark reads: "May change: not confirmed by the owner yet." It has no link.
- When the owner confirms or changes such a rule, the same change that updates the code removes or updates the mark.

### Errors

- Each endpoint lists only the error statuses it can return today, each with one example body:
  - 400: invalid body, query or path. Body `{ message, errors }`, with `errors` listing messages per field.
  - 401: no session or an expired session; on `POST /auth/login`, a wrong email or password.
  - 404 on `/media/{id}`: a missing item. The text says another user's item gives the same 404, with the "may change" mark.
  - 409 on `POST /auth/register`: the email is already taken.
- The 500 response (`Internal server error`) is described once for the whole API.
- The 404 for an unknown route (`Route not found`) is described once for the whole API.
- The 400 for a malformed JSON body (message under `errors.body`) is described once for the whole API, because any request with a body can get it.

### Examples

- `POST /auth/login` is prefilled with the demo user from `README.md`: `demo@example.com` / `password123`.
- `POST /auth/register` is prefilled with `new.user@example.com`.
- Media examples use fictional titles, for example the book "The Left Hand of Darkness" with status `completed` and rating `5`.
- Every success response with a body shows one example body. A `204` response has no body and no example.
- Response examples match the request examples. For example, `POST /media` with "The Left Hand of Darkness" returns that item with `id`, `completedAt`, `createdAt` and `updatedAt`.
- The `GET /media` example shows a page with two items and the fields `page`, `perPage`, `totalItems` and `totalPages`.
- All text in the description and on the page is in English.

### README and CLAUDE.md

- `README.md` has a short "API documentation" section with the link `http://localhost:3000/docs`.
- The "Docs" section of `CLAUDE.md` has a line that names `docs/openapi.yaml` and says to update it in the same change whenever an endpoint changes.

## Edge cases

- Login from the page before `npm run db:reset` has loaded the seed: the demo user does not exist, so the page shows the 401 response.
- Register from the page a second time with the prefilled email: the page shows the 409 response.
- `DELETE /media/{id}` from the page deletes a real item from the user's list.
- `POST /auth/logout` from the page ends the session; later `/media` requests from the page get 401.
- `PATCH /media/{id}` with an empty body: 400, "At least one field is required".
- A body with an unknown field: 400. An unknown query parameter on `GET /media`: ignored.
- Malformed JSON: 400, with the message under `errors.body`.
- `NODE_ENV=production`: the page and the description open, but "Try it out" for endpoints that need the `session` cookie may fail, because the cookie is secure-only. This is expected, not a bug.

## Out of scope

- Any change to how the API behaves. A bug found while writing the description is reported, not fixed.
- Decisions on the open questions in `PRD.md`.
- CORS, or access to the page from another origin.
- Description of planned features, such as sort by rating or filter by type. Each of those tasks adds its own part of the description.
- An automated check that the description matches the code. Keeping them in step is the manual rule in `ROADMAP.md`.

## Open questions

None.
