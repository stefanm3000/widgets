import { Client } from "pg";
import { describe, expect, it } from "vitest";

import { secureDatabaseUrl } from "./connection-string.js";

describe("remote PostgreSQL transport", () => {
  it.each([
    "",
    "?sslmode=require",
    "?sslmode=prefer",
    "?sslmode=verify-ca&uselibpqcompat=true",
  ])("verifies the remote certificate and hostname for %s", (query) => {
    const connectionString = secureDatabaseUrl(
      `postgresql://user:secret@db.example/pulse${query}`,
    );
    const client = new Client({ connectionString });
    // Exercise the installed driver's interpretation, including libpq mode.
    const ssl = client.ssl;
    expect(ssl).toBeTruthy();
    expect(ssl).not.toHaveProperty("rejectUnauthorized", false);
    expect(ssl).not.toHaveProperty("checkServerIdentity");
    expect(new URL(connectionString).searchParams.get("sslmode")).toBe(
      "verify-full",
    );
  });

  it.each(["sslmode=disable", "sslmode=no-verify", "ssl=false", "ssl=0"])(
    "rejects an explicit TLS downgrade: %s",
    (query) => {
      expect(() =>
        secureDatabaseUrl(`postgresql://user:secret@db.example/pulse?${query}`),
      ).toThrow("Remote PostgreSQL connections require verified TLS");
    },
  );

  it("checks pg's effective host and preserves channel binding", () => {
    const url = new URL(
      secureDatabaseUrl(
        "postgresql://user:secret@localhost/pulse?host=db.example&channel_binding=require",
      ),
    );
    expect(url.searchParams.get("sslmode")).toBe("verify-full");
    expect(url.searchParams.get("channel_binding")).toBe("require");
  });

  it("uses the driver's last host override when a parameter is repeated", () => {
    const value =
      "postgresql://user:secret@localhost/pulse?host=localhost&host=db.example";
    expect(new URL(secureDatabaseUrl(value)).searchParams.get("sslmode")).toBe(
      "verify-full",
    );
  });

  it.each(["localhost", "127.0.0.1", "[::1]"])(
    "preserves local development on %s",
    (host) => {
      const value = `postgresql://pulse:pulse@${host}:5432/pulse`;
      expect(secureDatabaseUrl(value)).toBe(value);
    },
  );

  it("reports invalid input without disclosing credentials", () => {
    expect(() =>
      secureDatabaseUrl("https://user:secret@db.example/pulse"),
    ).toThrow("DATABASE_URL must be a PostgreSQL URL");
    expect(() => secureDatabaseUrl("not a URL containing secret")).toThrow(
      "DATABASE_URL must be a PostgreSQL URL",
    );
  });
});
