// Local-only copy. No live API routes, credentials or Firebase client in the lab.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

mkdirSync("build", { recursive: true });
const dir = mkdtempSync(resolve("build", "lab-"));
const write = (file, text) => writeFileSync(resolve(dir, file), text);
for (const file of ["src", "public", "tsconfig.json", "postcss.config.mjs", "package.json"]) {
  cpSync(file, resolve(dir, file), {
    recursive: true,
    filter: (path) => resolve(path) !== resolve("src/app/api"),
  });
}
for (const file of ["Lab.tsx", "mock.ts", "Practice.tsx"]) {
  cpSync("qa/" + file, resolve(dir, "src/" + file));
}
function transform(file, marker, edit) {
  const source = readFileSync(file, "utf8");
  if (!source.includes(marker)) throw Error("Update lab adapter for " + file);
  write(file, edit(source, source.indexOf(marker)));
}
transform(
  "src/lib/auth.ts",
  "export function usernameError",
  (s, i) => '"use client";\nexport * from "../mock";\n' + s.slice(i),
);
transform(
  "src/lib/portal.ts",
  "export async function request",
  (s, i) => s.slice(0, i) + 'export { request } from "../mock";\n',
);
transform(
  "src/app/layout.tsx",
  "</body>",
  (s) => 'import Lab from "../Lab";\n' + s.replace("</body>", "<Lab /></body>"),
);
transform("src/app/rounds/Round.tsx", 'from "./QuizGuard"', (s) =>
  s.replace('from "./QuizGuard"', 'from "../../Practice"'),
);
write("next.config.mjs", "export default {devIndicators:false, distDir:'.next'};");
write("public/qa-booking.html", "<title>QA booking</title><h1>Sample booking page</h1><p>Local QA only. No appointment was created.</p>");
const server = spawn(
  process.execPath,
  [
    resolve("node_modules/next/dist/bin/next"),
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3210",
  ],
  {
    cwd: dir,
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_LOCAL_MUSIC: "false", NEXT_PUBLIC_MANAGEMENT_CALENDLY_URL: "/qa-booking.html" },
  },
);
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
