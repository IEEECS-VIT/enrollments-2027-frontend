import { isIP } from "node:net";

// Forward only the portal contract. Never forward browser cookies or follow redirects.
const allowed: Record<string, RegExp> = {
  GET: /^(health|config|auth\/me|applications|dashboard|rounds\/\d+\/status|applications\/[\w-]+\/rounds\/2\/responses|applications\/[\w-]+\/rounds\/\d+\/result)$/,
  POST: /^(auth\/(login|register)|applications|applications\/[\w-]+\/rounds\/\d+\/(attempt|respond))$/,
  PUT: /^applications\/[\w-]+\/rounds\/2\/respond$/,
  DELETE: /^applications\/[\w-]+$/,
};

function upstreamBase() {
  // Fail closed: without a configured backend, ID tokens must not go anywhere.
  const raw = process.env.PORTAL_API_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return raw.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

// Server-only secret that lets the backend trust the student IP sent below.
// Without it the backend sees only Vercel's IPs and treats calls as direct traffic.
function relaySecret() {
  return process.env.PORTAL_RELAY_SECRET?.trim() || null;
}

// Vercel sets x-real-ip and x-forwarded-for from the real client and replaces
// any values the client sent, so they are safe to read here.
function clientIp(req: Request) {
  const candidate = req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return candidate && isIP(candidate) ? candidate : null;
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
  const secret = relaySecret();
  if (secret) {
    headers.set("X-Relay-Secret", secret);
    const ip = clientIp(req);
    if (ip) headers.set("X-Client-IP", ip);
  }
  const body = req.body ? await req.text() : undefined;
  if (body) headers.set("Content-Type", "application/json");
  try {
    const options: RequestInit = {
      method: req.method, headers, body, cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(90000),
    };
    const upstream = await fetch(base + "/" + path, options);
    if (upstream.status >= 500) throw new Error();
    const responseHeaders = new Headers({ "Content-Type": "application/json", "Cache-Control": "private, no-store" });
    const retryAfter = upstream.headers.get("retry-after");
    if (upstream.status === 429 && retryAfter && /^\d{1,5}$/.test(retryAfter.trim())) {
      responseHeaders.set("Retry-After", retryAfter.trim());
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ detail: "Enrollment service unavailable. Please retry." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
