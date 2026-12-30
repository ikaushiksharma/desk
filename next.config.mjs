import { execFileSync } from "node:child_process";
if (!process.env.TURBOPACK_GO && ["build", "dev"].includes(process.argv[2])) {
  const root = execFileSync("go", ["env", "GOROOT"], {
    encoding: "utf8",
  }).trim();
  process.env.TURBOPACK_GO = root + "/bin/go";
  process.env.PATH = root + "/bin:" + process.env.PATH;
}
export default {
  experimental: { goRoutes: true },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
