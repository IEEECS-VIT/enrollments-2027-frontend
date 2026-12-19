// Forward only the portal contract. Never forward browser cookies or follow redirects.
const allowed: Record<string, RegExp> = {
  GET: /^(health|config|auth\/me|application|dashboard|rounds\/\d+\/status|applications\/[\w-]+\/rounds\/\d+\/result)$/,
  POST: /^(auth\/(login|register)|application|applications\/[\w-]+\/rounds\/\d+\/(attempt|respond))$/,
  PUT: /^applications\/[\w-]+\/rounds\/2\/respond$/,
  DELETE: /^application\/[\w-]+$/,
};

async function forward(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/");
  if (!allowed[req.method]?.test(path)) return new Response(null, { status: 404 });
  const headers = new Headers({ Accept: "application/json" });
  const token = req.headers.get("authorization");
  if (token?.startsWith("Bearer ")) headers.set("Authorization", token);
  const body = req.body ? await req.text() : undefined;
  if (body) headers.set("Content-Type", "application/json");
  try {
    const upstream = await fetch("https://enrollments-2027-backend.onrender.com/" + path, {
      method: req.method, headers, body, cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(90000),
    });
    if (upstream.status >= 500) throw new Error();
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ detail: "Enrollment service unavailable. Please retry." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
