"use client";

import { useEffectEvent, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./workspace-shell.module.css";

interface FormPopoverProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  boundaryRef?: RefObject<HTMLElement | null>;
  panelRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  maxHeight?: number;
  minimumSpace?: number;
  className?: string;
}

export function FormPopover({ open, anchorRef, boundaryRef, panelRef, onClose, children, width: desiredWidth, maxHeight = 280, minimumSpace = 180, className = "" }: FormPopoverProps) {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = panelRef ?? ownRef;
  const close = useEffectEvent(onClose);

  useLayoutEffect(() => {
    if (!open) return;
    function positionMenu() {
      const anchor = anchorRef.current;
      const panel = ref.current;
      if (!anchor || !panel) return;
      const rect = anchor.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const left = viewport?.offsetLeft ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const width = viewport?.width ?? window.innerWidth;
      const below = top + height - rect.bottom - 20;
      const above = rect.top - top - 20;
      const placeAbove = below < minimumSpace && above > below;
      const available = Math.max(60, Math.min(maxHeight, placeAbove ? above : below));
      const panelWidth = Math.min(desiredWidth ?? rect.width, width - 24);
      panel.style.width = `${panelWidth}px`;
      panel.style.maxHeight = `${available}px`;
      panel.style.left = `${Math.max(left + 12, Math.min(rect.left, left + width - panelWidth - 12))}px`;
      const panelHeight = panel.getBoundingClientRect().height;
      panel.style.top = `${placeAbove ? Math.max(top + 12, rect.top - panelHeight - 8) : rect.bottom + 8}px`;
      panel.style.visibility = rect.bottom > top && rect.top < top + height && rect.width > 0 ? "visible" : "hidden";
    }
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!anchorRef.current?.contains(target) && !boundaryRef?.current?.contains(target) && !ref.current?.contains(target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        close();
        anchorRef.current?.focus();
      }
    }
    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    window.visualViewport?.addEventListener("resize", positionMenu);
    window.visualViewport?.addEventListener("scroll", positionMenu);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    const observer = new ResizeObserver(positionMenu);
    if (anchorRef.current) observer.observe(anchorRef.current);
    if (ref.current) observer.observe(ref.current);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
      window.visualViewport?.removeEventListener("resize", positionMenu);
      window.visualViewport?.removeEventListener("scroll", positionMenu);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      observer.disconnect();
    };
  }, [open, anchorRef, boundaryRef, ref, desiredWidth, maxHeight, minimumSpace]);

  return open ? createPortal(<div ref={ref} className={`${styles.locationPopover} ${className}`}>{children}</div>, document.body) : null;
}
