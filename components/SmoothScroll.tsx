"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

let activeLenis: Lenis | null = null;

export function getLenis() {
  return activeLenis;
}

export function scrollToId(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (activeLenis && !reduce) {
    activeLenis.scrollTo(node);
    return;
  }
  node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** Smooth page scroll. Off when prefers-reduced-motion is set. */
export default function SmoothScroll() {
  useEffect(() => {
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touchMq = window.matchMedia("(hover: none), (pointer: coarse)");

    let lenis: Lenis | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeFrame = 0;
    let resizePending = false;

    const flushResize = () => {
      resizeFrame = 0;
      if (!lenis) return;
      // Resizing mid-scroll hitches Lenis on Chrome and Firefox.
      if (lenis.isScrolling) {
        resizePending = true;
        return;
      }
      resizePending = false;
      lenis.resize();
    };

    const resize = () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(flushResize);
    };

    const onLenisScroll = () => {
      if (resizePending && lenis && !lenis.isScrolling) flushResize();
    };

    const stop = () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("load", resize);
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = 0;
      resizePending = false;
      resizeObserver?.disconnect();
      resizeObserver = null;
      lenis?.destroy();
      lenis = null;
      activeLenis = null;
      document.documentElement.classList.remove("lenis-running");
    };

    const start = () => {
      stop();
      if (reduceMq.matches) return;

      lenis = new Lenis({
        lerp: 0.05,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: touchMq.matches,
        syncTouchLerp: 0.05,
        autoRaf: true,
        autoResize: false,
        anchors: true,
        // Let real overflow areas scroll, but don't trap page scroll over controls.
        allowNestedScroll: true,
      });
      activeLenis = lenis;
      document.documentElement.classList.add("lenis-running");
      lenis.on("scroll", onLenisScroll);

      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(document.documentElement);
      window.addEventListener("resize", resize);
      window.addEventListener("load", resize);
    };

    start();
    reduceMq.addEventListener("change", start);
    touchMq.addEventListener("change", start);

    return () => {
      reduceMq.removeEventListener("change", start);
      touchMq.removeEventListener("change", start);
      stop();
    };
  }, []);

  return null;
}
