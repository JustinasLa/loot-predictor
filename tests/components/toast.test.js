// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACTION_TOAST_MS, showToast, TOAST_MS } from "../../src/ui/components/toast.js";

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

  it("holds an Undo toast open while hovered or focused and restarts the countdown on leave", () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button id="outside">Out</button><div id="toast-region" role="status"></div>';
    const region = document.getElementById("toast-region");
    const undo = vi.fn();
    const toast = showToast("Got it!", document, { action: { label: "Undo", onClick: undo } });
    const button = toast.querySelector(".toast-undo");

    vi.advanceTimersByTime(ACTION_TOAST_MS - 100);
    toast.dispatchEvent(new MouseEvent("mouseenter"));
    expect(toast.classList.contains("is-held")).toBe(true);
    vi.advanceTimersByTime(ACTION_TOAST_MS * 3);
    expect(region.contains(toast)).toBe(true);

    // Focus moving in keeps it held after the pointer leaves.
    button.focus();
    toast.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(ACTION_TOAST_MS * 3);
    expect(region.contains(toast)).toBe(true);

    document.getElementById("outside").focus();
    expect(toast.classList.contains("is-held")).toBe(false);
    expect(toast.classList.contains("is-resumed")).toBe(true);
    vi.advanceTimersByTime(ACTION_TOAST_MS - 1);
    expect(region.contains(toast)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(region.contains(toast)).toBe(false);
    expect(undo).not.toHaveBeenCalled();
  });

  it("ignores hover on a toast that was already replaced or undone", () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="toast-region" role="status"></div>';
    const region = document.getElementById("toast-region");
    const undo = vi.fn();
    const first = showToast("First", document, { action: { label: "Undo", onClick: undo } });
    first.querySelector(".toast-undo").click();
    expect(undo).toHaveBeenCalledOnce();
    expect(region.children).toHaveLength(0);
    const second = showToast("Second");
    first.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(TOAST_MS);
    expect(region.contains(second)).toBe(false);
    expect(first.classList.contains("is-resumed")).toBe(false);
  });

  it("does nothing without a toast region", () => {
    document.body.innerHTML = "";
    expect(showToast("Hi", document)).toBeNull();
  });
});
