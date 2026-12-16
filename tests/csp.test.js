import { describe, expect, it } from "vitest";
import viteConfig from "../vite.config.js";
import { CONTENT_SECURITY_POLICY, cspPlugin } from "../tools/csp.js";

describe("content security policy", () => {
  it("injects a production-only meta tag at the start of head", () => {
    const plugin = cspPlugin();
    expect(plugin.apply).toBe("build");
    const html = "<!doctype html><html><head><title>x</title></head><body></body></html>";
    expect(plugin.transformIndexHtml(html)).toBe(
      `<!doctype html><html><head>\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}"><title>x</title></head><body></body></html>`,
    );
  });

  it("is wired into the Vite build without inline allowances", () => {
    const plugins = viteConfig.plugins.flat(Infinity);
    expect(plugins.some((plugin) => plugin?.name === "loot-predictor-csp")).toBe(true);
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("form-action 'none'");
    expect(CONTENT_SECURITY_POLICY).not.toContain("unsafe-inline");
  });
});