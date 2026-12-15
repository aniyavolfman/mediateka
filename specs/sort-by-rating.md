# Spec: Sort the media list by rating

Status: done. Task source: `ROADMAP.md`.

## Goal

A user can ask `GET /media` for their list ordered by rating, highest first or lowest first, to see their best or worst items. A request that does not ask for the rating sort gets the list in today's order, newest first.

## Done when

### Default order

- A request without `sort` returns the list newest first, as today. Existing clients see no change.

### Rating sort

- The client turns the rating sort on per request with the query parameter `sort=rating`. The API keeps no sort choice between requests.
- The query parameter `order` sets the direction:
  - `order=desc`: rating 5 first, rating 1 last;
  - `order=asc`: rating 1 first, rating 5 last.
- `sort=rating` without `order` gives `desc`.
- Items with no rating come after all rated items, in both directions.
- Items with the same rating are ordered newest first, in both directions. The group of items with no rating is ordered newest first too.
- The order is stable: across the pages of one sorted list, each item appears on exactly one page while the data does not change.

### Works with the existing list features

- The rating sort works together with the status filter. The filter picks the items; the sort orders them.
- The rating sort works together with pagination. `page`, `perPage`, `totalItems` and `totalPages` mean the same as without the sort.
- Ownership stays as today: the sorted list holds only the current user's items.

### Errors

- An invalid value of `sort` gives 400, with the message under `sort`. The only valid value is `rating`.
- An invalid value of `order` gives 400, with the message under `order`. The valid values are `desc` and `asc`.
- `order` without `sort=rating` gives 400, with the message under `order`.
- An unknown query parameter is still ignored, as today.

### Response

- The response body keeps today's shape: `items`, `page`, `perPage`, `totalItems`, `totalPages`. It has no field that echoes `sort` or `order`.

### Docs

- `PRD.md`:
  - "Features" lists sorting the media list by rating;
  - open question 7 notes that the owner decided on sorting by rating; the rest of question 7 stays open.
- `docs/openapi.yaml` describes `sort` and `order`, their values, the default `desc`, and the 400 cases.
- On the Swagger UI page, "Try it out" for `GET /media` with untouched fields sends no `order` and gets 200. The default `desc` is stated in the `order` description, not as a schema default, because Swagger UI sends a schema default with every request.

## Edge cases

- Status filter `planned` or `in_progress` with the rating sort: no item has a rating, so the list is newest first.
- A list where no item has a rating: the list is newest first, in both directions.
- A list where every item has the same rating: the list is newest first, in both directions.
- `order=desc` and `order=asc` on the same data: rated items appear in reverse rating order, but unrated items stay at the end, and items with the same rating keep newest first. The `asc` list is not the `desc` list reversed.
- `GET /media?order=asc` with no `sort`: 400, with the message under `order`.
- A page past the last one: an empty `items` array, as today.
- An empty list: an empty `items` array, as today.

## Out of scope

- Sorting by any other field, for example title or completion date.
- Sorting by more than one field the client chooses.
- Remembering the chosen order between requests.
- Filter by type. It is a separate task in `ROADMAP.md`.
- Making the rating sort the default order.
- Any change to the rating rules or to the open questions in `PRD.md` other than the note on question 7.

## Open questions

None.
