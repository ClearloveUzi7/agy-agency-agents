// agy-toolbar-buttons (agy-agency-agents) -- spliced into azure-orbit customPreload.js.
// Injects a "✦ 专家" button to the right of the Antigravity model picker.
window.addEventListener("DOMContentLoaded", () => {
  const CFG = {
    id: "agy-agency-agents",
    label: "\u2726 \u4e13\u5bb6",
    title: "\u4e13\u5bb6\u667a\u80fd\u4f53\u5de5\u4f5c\u53f0 (Agency Agents)",
    urls: ["http://127.0.0.1:18799/"],
    width: 390,
    height: 520,
  };

  if (document.readyState === "loading") return;

  const isVisible = (node) => {
    if (!node || !node.isConnected) return false;
    for (let n = node; n; n = n.parentElement) {
      if (n.hidden || n.getAttribute("aria-hidden") === "true") return false;
      const s = window.getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden") return false;
    }
    return true;
  };

  const MODEL_RE = /\b(medium|high|low|auto|fast|minimal|max|thinking|none|quick|xhigh)\b\s*$/i;
  const NAME_RE = /^\s*(glim|gemini|claude|gpt|o[134]\b|deepseek|qwen|kimi|glm|grok|mistral|llama|moonshot)/i;

  function findModelTrigger() {
    const skip = '[role="menu"],[role="listbox"],[role="dialog"],#agy-modal-overlay,#agy-ext-panel,#agy-agency-panel';
    for (const btn of Array.from(document.querySelectorAll("button"))) {
      if (btn.closest(skip) || btn.hasAttribute("data-agy-ext-btn")) continue;
      const text = (btn.textContent || "").trim();
      if (!text || text.length > 60 || !(MODEL_RE.test(text) || NAME_RE.test(text))) continue;
      if (!isVisible(btn)) continue;
      const parent = btn.parentElement;
      if (!parent || parent.querySelectorAll("button").length < 2) continue;
      return btn;
    }
    return null;
  }

  function findComposerInput() {
    const candidates = [
      ...document.querySelectorAll("textarea"),
      ...document.querySelectorAll('[contenteditable="true"]'),
    ].filter((el) => isVisible(el) && !el.closest("#agy-agency-panel"));
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
    return candidates[0];
  }

  function insertIntoComposer(text) {
    const el = findComposerInput();
    if (!el) return false;
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
      const nextVal = before + text + after;
      if (setter) setter.call(el, nextVal);
      else el.value = nextVal;
      el.selectionStart = el.selectionEnd = start + text.length;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
    try {
      return document.execCommand("insertText", false, text);
    } catch {
      el.textContent = (el.textContent || "") + text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
  }

  function style(node, css) {
    Object.assign(node.style, css);
    return node;
  }

  const BTN_CSS = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    flex: "0 0 auto",
    height: "28px",
    padding: "0 10px",
    margin: "0 4px",
    borderRadius: "999px",
    border: "1px solid rgba(128,128,128,.35)",
    background: "rgba(128,128,128,.12)",
    color: "inherit",
    fontSize: "12.5px",
    fontWeight: "500",
    lineHeight: "1",
    cursor: "pointer",
    transition: "background .15s",
    fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
  };

  let panel = null;
  function closePanel() {
    if (panel) {
      panel.remove();
      panel = null;
    }
  }

  function openPanel(anchorBtn) {
    if (panel) {
      closePanel();
      return;
    }
    const root = document.createElement("div");
    root.id = "agy-agency-panel";
    const rect = anchorBtn ? anchorBtn.getBoundingClientRect() : null;
    const leftPos = rect
      ? Math.max(12, Math.min(window.innerWidth - CFG.width - 12, rect.left))
      : 16;
    const bottomPos = rect
      ? Math.max(56, window.innerHeight - rect.top + 8)
      : 64;

    style(root, {
      position: "fixed",
      left: `${leftPos}px`,
      bottom: `${bottomPos}px`,
      width: `${CFG.width}px`,
      height: `${CFG.height}px`,
      zIndex: "2147483001",
      display: "flex",
      flexDirection: "column",
      borderRadius: "14px",
      overflow: "hidden",
      background: "#18181b",
      color: "#f4f4f5",
      border: "1px solid rgba(255,255,255,.14)",
      boxShadow: "0 14px 44px rgba(0,0,0,.55)",
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
    });

    const head = style(document.createElement("div"), {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "6px 10px",
      fontSize: "12.5px",
      fontWeight: "600",
      background: "rgba(255,255,255,.05)",
      borderBottom: "1px solid rgba(255,255,255,.08)",
      cursor: "move",
      flex: "0 0 auto",
    });
    const titleSpan = document.createElement("span");
    titleSpan.textContent = CFG.title;
    const closeBtn = style(document.createElement("button"), {
      width: "22px",
      height: "22px",
      border: "0",
      borderRadius: "6px",
      background: "transparent",
      color: "#a1a1aa",
      cursor: "pointer",
      fontSize: "13px",
    });
    closeBtn.textContent = "\u2715";
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closePanel();
    });
    head.append(titleSpan, closeBtn);

    const body = style(document.createElement("div"), {
      flex: "1 1 auto",
      position: "relative",
      background: "#18181b",
    });
    const frame = document.createElement("iframe");
    frame.title = CFG.title;
    style(frame, {
      width: "100%",
      height: "100%",
      border: "0",
      display: "block",
      background: "#18181b",
    });
    const msg = style(document.createElement("div"), {
      position: "absolute",
      inset: "0",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      padding: "20px",
      textAlign: "center",
      fontSize: "13px",
      color: "#a1a1aa",
    });

    const targetUrl = CFG.urls[0];
    fetch(targetUrl + "api/health", { mode: "no-cors", cache: "no-store" })
      .then(() => {
        frame.src = targetUrl;
        body.append(frame);
      })
      .catch(() => {
        const t = document.createElement("div");
        t.textContent =
          "\u4e13\u5bb6\u5de5\u4f5c\u53f0\u670d\u52a1\u672a\u542f\u52a8\u3002\u8bf7\u5148\u5728\u4fa7\u680f\u6253\u5f00\u4e00\u6b21\u300c\u4e13\u5bb6\u5de5\u4f5c\u53f0\u300d\uff0c\u518d\u70b9\u91cd\u8bd5\u3002";
        const retry = style(document.createElement("button"), {
          ...BTN_CSS,
          height: "30px",
          padding: "0 14px",
        });
        retry.textContent = "\u91cd\u8bd5";
        retry.addEventListener("click", () => {
          closePanel();
          openPanel(anchorBtn);
        });
        msg.append(t, retry);
        body.append(msg);
      });

    head.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      const r = root.getBoundingClientRect();
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      Object.assign(root.style, {
        left: `${r.left}px`,
        top: `${r.top}px`,
        bottom: "auto",
      });
      const move = (ev) => {
        root.style.left = `${Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - dx))}px`;
        root.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - dy))}px`;
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      e.preventDefault();
    });

    root.append(head, body);
    document.body.append(root);
    panel = root;
  }

  window.addEventListener("message", (event) => {
    if (!event.origin.startsWith("http://127.0.0.1:18799") && !event.origin.startsWith("http://localhost:18799")) {
      return;
    }
    const data = event.data;
    if (data && data.type === "agy-agency-insert" && typeof data.text === "string") {
      const ok = insertIntoComposer(data.text);
 event.source?.postMessage({ type: "agy-agency-insert-result", requestId: data.requestId, ok }, event.origin);
 if (ok) closePanel();
    }
  });

  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && panel) closePanel();
    },
    true
  );

  function injectButtons() {
    if (!document.body) return;
    const trigger = findModelTrigger();
    const existing = document.querySelector(`[data-agy-ext-btn="${CFG.id}"]`);
    if (existing) {
      if (!trigger || existing.parentElement !== trigger.parentElement) {
        existing.remove();
      } else {
        return;
      }
    }
    if (!trigger || !trigger.parentElement) return;
    const b = style(document.createElement("button"), BTN_CSS);
    b.setAttribute("data-agy-ext-btn", CFG.id);
    b.title = CFG.title;
    b.setAttribute("aria-label", CFG.title);
    b.textContent = CFG.label;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openPanel(b);
    });
    trigger.parentElement.appendChild(b);
  }

  injectButtons();
  let pending;
  const observer = new MutationObserver(() => {
    if (pending) clearTimeout(pending);
    pending = setTimeout(() => {
      pending = undefined;
      injectButtons();
    }, 200);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
});
