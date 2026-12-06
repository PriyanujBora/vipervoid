import { build, loadEnv } from "vite";

const site =
  process.env.SITE_URL ||
  loadEnv("production", process.cwd(), "SITE_URL").SITE_URL;
if (!site)
  throw new Error(
    "Set SITE_URL to the public HTTPS origin for this deployment, then run npm run build:public again.",
  );
await build();
