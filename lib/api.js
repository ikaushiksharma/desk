export async function api(path, body) {
  const r = await fetch(
    ["login", "logout", "session"].includes(path)
      ? "/api/auth?action=" + path
      : "/api/" + path,
    body
      ? {
          method: ["login", "logout"].includes(path) ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (r.status === 401 && path !== "login") location.reload();
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
