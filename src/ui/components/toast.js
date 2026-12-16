// One-line confirmation toasts in the #toast-region live region. A toast can
// carry a small picture and one action button (e.g. Undo), and then stays up
// a little longer so the button can be reached. Hover or focus holds a toast
// open; the countdown restarts when both leave.
export const TOAST_MS = 2500;
export const ACTION_TOAST_MS = 5000;
let timer = null;

/**
 * Shows `text` as a toast, replacing any current one. Returns the toast element,
 * whose `dismiss()` takes it down early unless a newer toast replaced it.
 * `options.art` is an image URL; `options.action` is `{ label, onClick }`.
 */
export function showToast(text, doc = document, options = {}) {
  const region = doc.getElementById("toast-region");
  if (!region) return null;
  clearTimeout(timer);
  const { art, action } = options;
  const ms = action ? ACTION_TOAST_MS : TOAST_MS;
  const toast = doc.createElement("div");
  toast.className = "toast";
  toast.style.setProperty("--toast-ms", `${ms}ms`);
  const lead = doc.createElement(art ? "img" : "span");
  if (art) {
    lead.className = "toast-art";
    lead.src = art;
    lead.alt = "";
  } else {
    lead.className = "toast-check";
  }
  lead.setAttribute("aria-hidden", "true");
  const label = doc.createElement("span");
  label.textContent = text;
  toast.append(lead, label);
  const hide = () => {
    toast.remove();
    timer = null;
  };
  if (action) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "toast-undo";
    button.textContent = action.label;
    button.addEventListener("click", () => {
      clearTimeout(timer);
      hide();
      action.onClick();
    });
    toast.append(button);
  }
  toast.dismiss = () => {
    if (!toast.isConnected) return;
    clearTimeout(timer);
    hide();
  };
  let hovered = false;
  let focused = false;
  const hold = () => {
    if (!toast.isConnected) return;
    clearTimeout(timer);
    const held = hovered || focused;
    toast.classList.toggle("is-held", held);
    if (!held) {
      toast.classList.add("is-resumed");
      timer = setTimeout(hide, ms);
    }
  };
  toast.addEventListener("mouseenter", () => { hovered = true; hold(); });
  toast.addEventListener("mouseleave", () => { hovered = false; hold(); });
  toast.addEventListener("focusin", () => { focused = true; hold(); });
  toast.addEventListener("focusout", (event) => { focused = toast.contains(event.relatedTarget); hold(); });
  region.replaceChildren(toast);
  timer = setTimeout(hide, ms);
  return toast;
}
