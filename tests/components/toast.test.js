// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { showToast, TOAST_MS, ACTION_TOAST_MS } from "../../src/ui/components/toast.js";

afterEach(() => vi.useRealTimers());

describe("toast component", () => {
  it("replaces the current toast and hides after 2.5 seconds", () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="toast-region" role="status"></div>';
    const region = document.getElementById("toast-region");
    showToast("First");
    const second = showToast("Got it! 1 opened.");
    expect(region.children).toHaveLength(1);
    expect(second.textContent).toBe("Got it! 1 opened.");
    expect(second.querySelector(".toast-check").getAttribute("aria-hidden")).toBe("true");
    vi.advanceTimersByTime(TOAST_MS - 1);
    expect(region.textContent).toBe("Got it! 1 opened.");
    vi.advanceTimersByTime(1);
    expect(region.textContent).toBe("");
  });

  it("does nothing without a toast region", () => {
    document.body.innerHTML = "";
    expect(showToast("Hi", document)).toBeNull();
  });

  it("pauses an action toast while hovered or focused and resumes on leave", () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="toast-region" role="status"></div>';
    const region = document.getElementById("toast-region");
    const onClick = vi.fn();
    const toast = showToast("Marked 5 opened", document, { action: { label: "Undo", onClick } });
    const button = toast.querySelector(".toast-undo");
    vi.advanceTimersByTime(3000);
    toast.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(10000);
    expect(region.textContent).toBe("Marked 5 openedUndo");
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    toast.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(10000);
    expect(region.textContent).toBe("Marked 5 openedUndo");
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    vi.advanceTimersByTime(ACTION_TOAST_MS - 3000 - 1);
    expect(region.textContent).toBe("Marked 5 openedUndo");
    vi.advanceTimersByTime(1);
    expect(region.textContent).toBe("");
  });

  it("pauses an action toast while touched", () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="toast-region" role="status"></div>';
    const region = document.getElementById("toast-region");
    const toast = showToast("Marked 5 opened", document, { action: { label: "Undo", onClick: vi.fn() } });
    toast.dispatchEvent(new Event("touchstart"));
    vi.advanceTimersByTime(ACTION_TOAST_MS + 1000);
    expect(region.textContent).toBe("Marked 5 openedUndo");
    toast.dispatchEvent(new Event("touchend"));
    vi.advanceTimersByTime(ACTION_TOAST_MS - 1);
    expect(region.textContent).toBe("Marked 5 openedUndo");
    vi.advanceTimersByTime(1);
    expect(region.textContent).toBe("");
  });
});
