"use client";

import { useEffect } from "react";

const SELECTOR = "[data-reveal-text]";
const SETTLE_MS = 900;

function settle(node: HTMLElement) {
  node.classList.add("is-settled");
  node.style.removeProperty("--reveal-delay");
}

function revealNow(node: Element) {
  const el = node as HTMLElement;
  el.classList.add("is-revealed", "is-settled");
  el.style.removeProperty("--reveal-delay");
}

/** Fade-in blur for section text only. Images and embeds stay sharp. */
export default function TextReveal() {
  useEffect(() => {
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const settleTimers = new Map<HTMLElement, number>();

    const showAll = () => {
      root.classList.remove("has-text-reveal");
      document.querySelectorAll(SELECTOR).forEach(revealNow);
    };

    if (reduceMq.matches) {
      showAll();
      return;
    }

    root.classList.add("has-text-reveal");

    const seen = new WeakSet<Element>();
    let order = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        const incoming = entries
          .filter((entry) => entry.isIntersecting && !seen.has(entry.target))
          .sort((a, b) => {
            const ai = Number((a.target as HTMLElement).dataset.revealOrder ?? 0);
            const bi = Number((b.target as HTMLElement).dataset.revealOrder ?? 0);
            return ai - bi;
          });

        incoming.forEach((entry, index) => {
          const node = entry.target as HTMLElement;
          seen.add(node);
          const delay = Math.min(index * 50, 150);
          node.style.setProperty("--reveal-delay", `${delay}ms`);
          node.classList.add("is-revealed");
          observer.unobserve(node);

          const prev = settleTimers.get(node);
          if (prev) window.clearTimeout(prev);
          const timer = window.setTimeout(() => {
            settle(node);
            settleTimers.delete(node);
          }, delay + SETTLE_MS);
          settleTimers.set(node, timer);
        });
      },
      { threshold: 0, rootMargin: "0px 0px 64px 0px" },
    );

    const watch = (node: Element) => {
      if (!(node instanceof HTMLElement)) return;
      const mark = (el: HTMLElement) => {
        if (seen.has(el) || el.dataset.revealOrder) {
          if (!seen.has(el)) observer.observe(el);
          return;
        }
        el.dataset.revealOrder = String(order++);
        observer.observe(el);
      };
      if (node.matches(SELECTOR)) mark(node);
      node.querySelectorAll<HTMLElement>(SELECTOR).forEach(mark);
    };

    watch(document.body);

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) watch(node);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    const onReduce = () => {
      if (!reduceMq.matches) return;
      observer.disconnect();
      mutations.disconnect();
      settleTimers.forEach((timer) => window.clearTimeout(timer));
      settleTimers.clear();
      showAll();
    };
    reduceMq.addEventListener("change", onReduce);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      settleTimers.forEach((timer) => window.clearTimeout(timer));
      reduceMq.removeEventListener("change", onReduce);
      root.classList.remove("has-text-reveal");
    };
  }, []);

  return null;
}
