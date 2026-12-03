// Keep remote database traffic encrypted and authenticated regardless of driver
// defaults. node-postgres is changing the meaning of sslmode=require; use the
// explicit mode that verifies both the certificate chain and the server name.
export function secureDatabaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a PostgreSQL URL");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL must be a PostgreSQL URL");
  }

  // pg accepts a query-string host override. Inspect the host it will actually
  // connect to so that a loopback URL cannot bypass the remote TLS policy.
  const host = url.searchParams.getAll("host").at(-1) || url.hostname;
  const loopback = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host);
  if (loopback || host.startsWith("/")) return value;

  const mode = url.searchParams.get("sslmode");
  const ssl = url.searchParams.get("ssl");
  if (
    mode === "disable" ||
    mode === "no-verify" ||
    ssl === "false" ||
    ssl === "0"
  ) {
    throw new Error("Remote PostgreSQL connections require verified TLS");
  }
  url.searchParams.delete("ssl");
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
