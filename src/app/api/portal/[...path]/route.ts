// Forward only the portal contract. Never forward browser cookies or follow redirects.
const allowed: Record<string, RegExp> = {
  GET: /^(health|config|auth\/me|applications|dashboard|rounds\/\d+\/status|applications\/[\w-]+\/rounds\/2\/responses|applications\/[\w-]+\/rounds\/\d+\/result)$/,
  POST: /^(auth\/(login|register)|applications|applications\/[\w-]+\/rounds\/\d+\/(attempt|respond))$/,
  PUT: /^applications\/[\w-]+\/rounds\/2\/respond$/,
  DELETE: /^applications\/[\w-]+$/,
};

function upstreamBase() {
  const raw = (process.env.PORTAL_API_URL?.trim() || "https://enrollments-2027-backend.onrender.com");
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return raw.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

async function forward(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/");
  if (!allowed[req.method]?.test(path)) return new Response(null, { status: 404 });
  const base = upstreamBase();
  if (!base) {
    return Response.json({ detail: "Enrollment service is not configured." }, { status: 502 });
  }
  const headers = new Headers({ Accept: "application/json" });
  const token = req.headers.get("authorization");
  if (token?.startsWith("Bearer ")) headers.set("Authorization", token);
  const body = req.body ? await req.text() : undefined;
  if (body) headers.set("Content-Type", "application/json");
  try {
    const options: RequestInit = {
      method: req.method, headers, body, cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(90000),
    };
    let upstream = await fetch(base + "/" + path, options);
    // Older deployments use /application for listing, creating and withdrawing.
    // Only retry a missing route, never a failed write or a round request.
    if (upstream.status === 404 && (path === "applications" || req.method === "DELETE")) {
      const error = await upstream.clone().json().catch(() => null);
      if (error?.detail === "Not Found") {
        upstream = await fetch(base + "/" + path.replace(/^applications/, "application"), options);
      }
    }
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
