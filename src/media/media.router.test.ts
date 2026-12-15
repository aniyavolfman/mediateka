import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Created in this order, so F is the newest.
  beforeEach(async () => {
    const items = [
      { title: "A", type: "book", status: "completed", rating: 5 },
      { title: "B", type: "book", status: "completed", rating: 3 },
      { title: "C", type: "book", status: "completed", rating: 5 },
      { title: "D", type: "book", status: "planned" },
      { title: "E", type: "book", status: "completed" },
      { title: "F", type: "book", status: "in_progress" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  function titles(res: request.Response): string[] {
    const body = res.body as { items: { title: string }[] };
    return body.items.map((item) => item.title);
  }

  it("keeps the newest first order without sort", async () => {
    const res = await agent.get("/media");

    expect(titles(res)).toEqual(["F", "E", "D", "C", "B", "A"]);
  });

  it("sorts by rating from highest, unrated last, ties newest first", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["C", "A", "B", "F", "E", "D"]);
  });

  it("gives the same order for order=desc as for no order", async () => {
    const res = await agent.get("/media?sort=rating&order=desc");

    expect(titles(res)).toEqual(["C", "A", "B", "F", "E", "D"]);
  });

  it("sorts by rating from lowest with unrated items still last", async () => {
    const res = await agent.get("/media?sort=rating&order=asc");

    expect(titles(res)).toEqual(["B", "C", "A", "F", "E", "D"]);
  });

  it("sorts only the items that match the status filter", async () => {
    const res = await agent.get("/media?status=completed&sort=rating");

    expect(titles(res)).toEqual(["C", "A", "B", "E"]);
    expect(res.body).toMatchObject({ totalItems: 4 });
  });

  it("splits the sorted list into pages with the same totals", async () => {
    const pages = await Promise.all(
      [1, 2, 3].map((page) =>
        agent.get(`/media?sort=rating&perPage=2&page=${page}`),
      ),
    );

    expect(pages.map(titles)).toEqual([
      ["C", "A"],
      ["B", "F"],
      ["E", "D"],
    ]);
    expect(pages[1]?.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 6,
      totalPages: 3,
    });
  });

  it("keeps the response shape", async () => {
    const res = await agent.get("/media?sort=rating&order=asc");

    expect(Object.keys(res.body as object).sort()).toEqual([
      "items",
      "page",
      "perPage",
      "totalItems",
      "totalPages",
    ]);
  });

  it("rejects an invalid sort value", async () => {
    const res = await agent.get("/media?sort=title");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it("rejects an invalid order value", async () => {
    const res = await agent.get("/media?sort=rating&order=up");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.order");
  });

  it("rejects order without sort", async () => {
    const res = await agent.get("/media?order=asc");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors", {
      order: ["order needs sort=rating"],
    });
  });
});

describe("GET /media filtered by type", () => {
  // Created in this order, so F is the newest.
  beforeEach(async () => {
    const items = [
      { title: "A", type: "book", status: "completed", rating: 3 },
      { title: "B", type: "game", status: "completed", rating: 5 },
      { title: "C", type: "book", status: "planned" },
      { title: "D", type: "movie", status: "in_progress" },
      { title: "E", type: "book", status: "completed", rating: 5 },
      { title: "F", type: "game", status: "planned" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  function titles(res: request.Response): string[] {
    const body = res.body as { items: { title: string }[] };
    return body.items.map((item) => item.title);
  }

  it("lists only the items of the chosen type", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["E", "C", "A"]);
    expect(res.body).toMatchObject({ totalItems: 3, totalPages: 1 });
  });

  it("lists every type without type", async () => {
    const res = await agent.get("/media");

    expect(titles(res)).toEqual(["F", "E", "D", "C", "B", "A"]);
  });

  it("combines the type filter with the status filter", async () => {
    const res = await agent.get("/media?type=book&status=completed");

    expect(titles(res)).toEqual(["E", "A"]);
    expect(res.body).toMatchObject({ totalItems: 2 });
  });

  it("sorts only the items of the chosen type by rating", async () => {
    const res = await agent.get("/media?type=book&sort=rating&order=asc");

    expect(titles(res)).toEqual(["A", "E", "C"]);
  });

  it("counts only the items of the chosen type in the page totals", async () => {
    const res = await agent.get("/media?type=book&perPage=2&page=2");

    expect(res.body).toMatchObject({
      items: [{ title: "A" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns an empty page when no item has the chosen type", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("leaves out another user's items of the chosen type", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Other", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["E", "C", "A"]);
  });

  it("keeps the response shape", async () => {
    const res = await agent.get("/media?type=book");

    expect(Object.keys(res.body as object).sort()).toEqual([
      "items",
      "page",
      "perPage",
      "totalItems",
      "totalPages",
    ]);
  });

  it.each([
    ["an unknown type", "type=podcast"],
    ["a type in another case", "type=Book"],
    ["an empty type", "type="],
    ["a repeated type", "type=book&type=game"],
  ])("rejects %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
