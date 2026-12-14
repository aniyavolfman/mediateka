import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it.each(["/docs", "/docs/"])(
    "serves the Swagger UI page at %s without a session",
    async (url) => {
      const res = await request(app).get(url);

      expect(res.status).toBe(200);
      expect(res.type).toBe("text/html");
      expect(res.text).toContain('url: "/docs/openapi.yaml"');
    },
  );

  it.each(["/docs/swagger-ui.css", "/docs/swagger-ui-bundle.js"])(
    "serves %s from the server, not from the internet",
    async (url) => {
      const res = await request(app).get(url);

      expect(res.status).toBe(200);
    },
  );

  it("hides other files of the Swagger UI package", async () => {
    const res = await request(app).get("/docs/package.json");

    expect(res.status).toBe(404);
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("describes every endpoint", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    for (const path of [
      "/auth/register:",
      "/auth/login:",
      "/auth/logout:",
      "/auth/me:",
      "/media:",
      "/media/{id}:",
    ]) {
      expect(res.text).toContain(`\n  ${path}\n`);
    }
  });
});
