# mediateka-api: product requirements

## Product

A REST API where a person keeps a personal list of books, movies, series and games. There is no frontend: clients use `curl` or any HTTP client. The project runs locally.

## Users

Each user is one person who keeps their own list. There are no roles and no shared lists.

## Features

- Accounts: register, log in, log out, see the current user. Login uses a session cookie that lasts 7 days.
- Media items: create, read one, list, update, delete.
- Each item has a title, a type (book, movie, series, game), a status (planned, in progress, completed), a rating and a completion date.
- The list is paginated, newest first, and can be filtered by status.
- The list can be sorted by rating, highest or lowest first. Items with no rating come last.
- The list can be filtered by type, one type per request. The type filter works together with the status filter and the rating sort.

There are no other features.

## Business rules

1. Users never see each other's items.
2. A rating is an integer from 1 to 5.
3. Only completed items have a rating.

There are no other business rules.

## Open questions

The current code behaviour stays in place until the owner decides.

1. Status transitions: should any be forbidden, for example from completed back to planned? Today every transition is allowed.
2. Rating on completed items: is it required? Can the user remove it while the item stays completed? Today it is optional and cannot be removed.
3. Completion date: should the user be able to set it, for example for a book read a year ago? Today only the server sets it.
4. Duplicate titles: are they allowed for one user? If not, is uniqueness per type? Today duplicates are allowed.
5. Limits: is there a maximum number of items per user, a request rate limit or a login attempt limit? Today there are none.
6. Clients: will a frontend or another client need CORS? Today there is no CORS setup.
7. Future features: are type filter, search, sorting, password change or account deletion planned? Decided: sorting by rating (`specs/sort-by-rating.md`) and the type filter (`specs/filter-by-type.md`). The rest stays open.

## Business rules taken from code (not confirmed)

The code does this today. The owner has not confirmed these rules, so they can change. Line numbers are from the initial commit and can drift.

1. Another user's item behaves as if it does not exist: `src/media/media.service.ts:66-74`, `src/media/media.service.ts:119-126`.
2. A rating sent with a status other than completed is rejected: `src/media/completion-rule.ts:22-31`.
3. An item that leaves the completed status loses its rating and completion date: `src/media/completion-rule.ts:32`.
4. The server sets the completion date when an item becomes completed: `src/media/completion-rule.ts:43`. It keeps that date while the item stays completed: `src/media/completion-rule.ts:35-40`. Clients cannot set it: `src/media/media.schema.ts:11-24`.
5. A new item is planned unless the client sends a status: `src/media/media.schema.ts:14`, `src/media/completion-rule.ts:20`.
6. A title is 1 to 100 characters after trimming spaces: `src/media/media.schema.ts:7`.
7. A password has at least 8 characters: `src/auth/auth.schema.ts:7`. An email belongs to one account only, compared in lower case: `prisma/schema.prisma:26`, `src/auth/auth.schema.ts:3`, `src/auth/auth.service.ts:48-53`.
8. A list page holds 1 to 100 items, 20 by default: `src/media/media.schema.ts:34`.
