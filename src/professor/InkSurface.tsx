import React, { useLayoutEffect, useRef } from "react";

// Keep the event target separate from SVG text. In WebKit a long press can
// otherwise start a text selection even when the SVG parent is non-selectable.
export function InkSurface(props: React.HTMLAttributes<HTMLDivElement>) {
  const surface = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = surface.current;
    const prevent = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };
    const start = (e: PointerEvent) => {
      prevent(e);
      if (e.pointerType === "pen" || e.pointerType === "mouse") {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed) selection.removeAllRanges();
        const focused = document.activeElement;
        if (
          focused instanceof HTMLElement &&
          focused.closest(".pf") &&
          focused.matches("input,textarea,[contenteditable=true]")
        )
          focused.blur();
      }
    };
    const events = [
      "selectstart",
      "contextmenu",
      "dragstart",
      "touchstart",
      "touchmove",
      "mousedown",
    ];
    for (const event of events)
      el.addEventListener(event, prevent, { passive: false });
    el.addEventListener("pointerdown", start, { passive: false });
    return () => {
      for (const event of events) el.removeEventListener(event, prevent);
      el.removeEventListener("pointerdown", start);
    };
  }, []);
  return (
    <div
      ref={surface}
      className="pfInkSurface"
      draggable={false}
      aria-hidden="true"
      {...props}
    />
  );
}
