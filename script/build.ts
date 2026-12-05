import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile, writeFile } from "fs/promises";
import path from "path";
import { pathToFileURL } from "url";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("pre-rendering public pages for search engines...");
  const ssrOutDir = path.resolve("dist", ".seo-ssr");
  await viteBuild({
    build: {
      ssr: path.resolve("client", "src", "seo", "static-pages.tsx"),
      outDir: ssrOutDir,
      emptyOutDir: true,
      rollupOptions: { output: { entryFileNames: "static-pages.mjs" } },
    },
    logLevel: "warn",
  });
  const ssrModule = await import(pathToFileURL(path.join(ssrOutDir, "static-pages.mjs")).href);
  const staticPages: Record<string, string> = ssrModule.renderAllStaticPages();
  for (const [pagePath, html] of Object.entries(staticPages)) {
    if (!html || html.length < 200) throw new Error(`Static render for ${pagePath} is empty`);
  }
  await writeFile(path.resolve("dist", "seo-static-pages.json"), JSON.stringify(staticPages));
  await rm(ssrOutDir, { recursive: true, force: true });
  console.log(`pre-rendered ${Object.keys(staticPages).length} public pages`);

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
