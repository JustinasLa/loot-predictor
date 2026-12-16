import { describe, expect, it, vi } from "vitest";
import { registerServiceWorker } from "../src/register-sw.js";

function stubBrowser(serviceWorker) {
  const listeners = {};
  vi.stubGlobal("window", { addEventListener: (type, listener) => { listeners[type] = listener; } });
  vi.stubGlobal("navigator", serviceWorker ? { serviceWorker } : {});
  return listeners;
}

describe("service worker registration", () => {
  it("registers sw.js next to the page after load in production", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("BASE_URL", "./");
    const register = vi.fn(() => Promise.resolve());
    const listeners = stubBrowser({ register });
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
    listeners.load();
    expect(register).toHaveBeenCalledWith("./sw.js");
  });

  it("ignores a failed registration, since the app works without it", async () => {
    vi.stubEnv("PROD", true);
    // A plain function: vi.fn would observe the promise and mark it handled.
    let calls = 0;
    const register = () => { calls += 1; return Promise.reject(new Error("blocked")); };
    const listeners = stubBrowser({ register });
    registerServiceWorker();
    listeners.load();
    // An uncaught rejection would fail the run as an unhandled error.
    await new Promise((resolve) => setTimeout(resolve));
    expect(calls).toBe(1);
  });

  it("does nothing in development, so the dev server is never cached", () => {
    vi.stubEnv("PROD", false);
    const register = vi.fn();
    const listeners = stubBrowser({ register });
    registerServiceWorker();
    expect(listeners.load).toBeUndefined();
  });

  it("does nothing in browsers without service workers", () => {
    vi.stubEnv("PROD", true);
    const listeners = stubBrowser(null);
    registerServiceWorker();
    expect(listeners.load).toBeUndefined();
  });
});
