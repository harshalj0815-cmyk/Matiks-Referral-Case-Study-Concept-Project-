"use client";

import { useEffect } from "react";

const SELECTOR = "[data-reveal-text]";

function revealNow(node: Element) {
  node.classList.add("is-revealed");
  (node as HTMLElement).style.removeProperty("--reveal-delay");
}

/** Fade-in blur for section text only. Images and embeds stay sharp. */
export default function TextReveal() {
  useEffect(() => {
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;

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
    const observer = new IntersectionObserver(
      (entries) => {
        const incoming = entries
          .filter((entry) => entry.isIntersecting && !seen.has(entry.target))
          .sort((a, b) => {
            const top = a.boundingClientRect.top - b.boundingClientRect.top;
            if (Math.abs(top) > 1) return top;
            return a.boundingClientRect.left - b.boundingClientRect.left;
          });

        incoming.forEach((entry, index) => {
          const node = entry.target as HTMLElement;
          seen.add(node);
          const delay = Math.min(index * 50, 150);
          node.style.setProperty("--reveal-delay", `${delay}ms`);
          node.classList.add("is-revealed");
          observer.unobserve(node);
        });
      },
      { threshold: 0, rootMargin: "0px 0px 64px 0px" },
    );

    const watch = (node: Element) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.matches(SELECTOR) && !seen.has(node)) observer.observe(node);
      node.querySelectorAll(SELECTOR).forEach((child) => {
        if (!seen.has(child)) observer.observe(child);
      });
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
      showAll();
    };
    reduceMq.addEventListener("change", onReduce);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      reduceMq.removeEventListener("change", onReduce);
      root.classList.remove("has-text-reveal");
    };
  }, []);

  return null;
}
