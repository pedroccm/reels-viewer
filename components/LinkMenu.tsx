"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";

/* Site-wide right-click menu for posts. Any element with `data-link` (grid card,
   drawer media, related thumbs) or inside a feed slide (`.fitem`, whose "open
   original" link holds the post URL) gets this menu instead of the browser's.
   Touch long-press is left alone: the feed uses it for its own hold gesture. */

type Menu = { x: number; y: number; link: string };

function linkFrom(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const tagged = target.closest<HTMLElement>("[data-link]");
  if (tagged?.dataset.link) return tagged.dataset.link;
  const slide = target.closest(".fitem");
  const a = slide?.querySelector<HTMLAnchorElement>('a[aria-label="abrir original"]');
  return a?.href || null;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for contexts without the async clipboard API (http, old browsers).
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

const itemStyle: CSSProperties = {
  display: "block",
  width: "100%",
  padding: "9px 14px",
  background: "none",
  border: 0,
  color: "#f4f4f7",
  font: "inherit",
  fontSize: 13.5,
  textAlign: "left",
  borderRadius: 6,
  cursor: "pointer",
};

export default function LinkMenu() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const lastPointer = useRef<string>("mouse");

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      lastPointer.current = e.pointerType;
    };
    const onContextMenu = (e: MouseEvent) => {
      if (lastPointer.current === "touch") return;
      if (boxRef.current?.contains(e.target as Node)) {
        e.preventDefault();
        return;
      }
      const link = linkFrom(e.target);
      if (!link) {
        setMenu(null);
        return;
      }
      e.preventDefault();
      setMenu({ x: e.clientX, y: e.clientY, link });
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  // Keep the menu inside the viewport.
  useEffect(() => {
    const box = boxRef.current;
    if (!menu || !box) return;
    const r = box.getBoundingClientRect();
    const x = Math.min(menu.x, window.innerWidth - r.width - 8);
    const y = Math.min(menu.y, window.innerHeight - r.height - 8);
    box.style.left = `${Math.max(8, x)}px`;
    box.style.top = `${Math.max(8, y)}px`;
  }, [menu]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(t);
  }, [toast]);

  async function copy() {
    if (!menu) return;
    const ok = await copyText(menu.link);
    setMenu(null);
    setToast(ok ? "Link copied" : "Could not copy link");
  }

  function open() {
    if (!menu) return;
    window.open(menu.link, "_blank", "noopener,noreferrer");
    setMenu(null);
  }

  const hover = (on: boolean) => (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.background = on ? "#2a2a38" : "none";
  };

  return (
    <>
      {menu && (
        <div
          ref={boxRef}
          role="menu"
          style={{
            position: "fixed",
            left: menu.x,
            top: menu.y,
            zIndex: 10000,
            minWidth: 180,
            padding: 4,
            background: "#1b1b27",
            border: "1px solid #2f2f3d",
            borderRadius: 10,
            boxShadow: "0 10px 30px rgba(0,0,0,.5)",
          }}
        >
          <button role="menuitem" style={itemStyle} onClick={copy} onMouseEnter={hover(true)} onMouseLeave={hover(false)}>
            Copy Link
          </button>
          <button role="menuitem" style={itemStyle} onClick={open} onMouseEnter={hover(true)} onMouseLeave={hover(false)}>
            Open post
          </button>
        </div>
      )}
      {toast && (
        <div
          role="status"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 28,
            transform: "translateX(-50%)",
            zIndex: 10001,
            padding: "8px 16px",
            background: "#1b1b27",
            border: "1px solid #2f2f3d",
            borderRadius: 999,
            color: "#f4f4f7",
            fontSize: 13,
            pointerEvents: "none",
          }}
        >
          {toast}
        </div>
      )}
    </>
  );
}
