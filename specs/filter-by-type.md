# Spec: Filter the media list by type

Status: in progress. Task source: `ROADMAP.md`.

## Goal

A user can ask `GET /media` for only the items of one type, for example only books, to see one part of their list. A request that does not ask for a type gets every type, as today.

## Done when

### Type filter

- The client picks one type per request with the query parameter `type`.
- The valid values are `book`, `movie`, `series` and `game`. Values match exactly, case included.
- A request with `type` returns only the items of that type.
- A request without `type` returns items of every type. Existing clients see no change.
- The API keeps no filter choice between requests.

### Works with the existing list features

- The type filter works together with the status filter. A request with both returns only the items that match both, for example `type=book&status=completed` gives completed books.
- The type filter works together with the rating sort. The filters pick the items; the sort orders them.
- The type filter works together with pagination. `totalItems` and `totalPages` count only the items that match the filters. `page` and `perPage` mean the same as without the filter.
- Ownership stays as today: the filtered list holds only the current user's items.

### Errors

- An invalid value of `type` gives 400, with the message under `type`. Examples: `type=podcast`, `type=Book`, an empty `type=`.
- A repeated `type`, for example `type=book&type=game`, gives 400, with the message under `type`.
- An unknown query parameter is still ignored, as today.

### Response

- The response body keeps today's shape: `items`, `page`, `perPage`, `totalItems`, `totalPages`. It has no field that echoes `type`.

### Docs

- `PRD.md`:
  - "Features" lists filtering the media list by type;
  - open question 7 notes that the owner decided on the type filter; the rest of question 7 stays open.
- `docs/openapi.yaml` describes `type`, its values, that it combines with `status` and `sort`, and the 400 cases.
- On the Swagger UI page, "Try it out" for `GET /media` with untouched fields sends no `type` and gets 200 with every type.

## Edge cases

- No item of the chosen type: 200 with an empty `items` array, `totalItems: 0` and `totalPages: 0`.
- Type and status filters that match no item together, for example `type=game&status=completed` with no completed games: 200 with an empty `items` array.
- Type filter with `sort=rating`: the items of that type are ordered as the rating sort spec says (`specs/sort-by-rating.md`), unrated items last.
- A page past the last one: an empty `items` array, as today.
- An empty list: an empty `items` array, as today.
- An item whose type changes: it moves to the filtered list of its new type on the next request.

## Out of scope

- More than one type in one request.
- Case-insensitive values and synonyms, for example `Book`, `books` or `film`.
- Remembering the chosen filter between requests.
- Item counts per type, for example "12 books, 5 games".
- New types or changes to the existing types.
- Search by title and the other items of open question 7 in `PRD.md`.
- Any change to the business rules or to the open questions in `PRD.md` other than the note on question 7.

## Open questions

None.
