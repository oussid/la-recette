"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useI18n } from "@/i18n/client";
import { prefersReducedMotion } from "@/lib/scroll";

type Tab = { id: string; name: string };

/** How long a tapped tab stays selected if the browser never fires `scrollend`. */
const LOCK_FALLBACK_MS = 1000;

/**
 * Sticky category strip with scroll-spy: the active tab follows the section under the
 * sticky chrome, its underline slides to it, and the strip scrolls to keep it centred.
 * Tapping a tab smooth-scrolls to its section (plain anchors still work without JS).
 */
export function CategoryTabs({ tabs }: { tabs: Tab[] }) {
  const { t, dir } = useI18n();
  const [active, setActive] = useState(tabs[0]?.id);
  const navRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef(new Map<string, HTMLAnchorElement>());
  /** Set while a tap-initiated scroll runs, so the spy doesn't flick through the tabs in between. */
  const lock = useRef<number | null>(null);

  useEffect(() => {
    const sections = tabs.map((t) => document.getElementById(t.id)).filter((el): el is HTMLElement => el !== null);
    let frame = 0;

    const spy = () => {
      frame = 0;
      const nav = navRef.current;
      if (lock.current !== null || !nav || !sections.length) return;
      const line = nav.getBoundingClientRect().bottom + 8;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const current = atBottom ? sections.at(-1)! : sections.findLast((s) => s.getBoundingClientRect().top <= line) ?? sections[0];
      setActive(current.id);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(spy);
    };
    const unlock = () => {
      if (lock.current === null) return;
      clearTimeout(lock.current);
      lock.current = null;
      schedule();
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("scrollend", unlock);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scrollend", unlock);
    };
  }, [tabs]);

  // Slide the underline under the active tab and bring that tab into view within the strip.
  useEffect(() => {
    const strip = stripRef.current;
    const bar = barRef.current;
    const tab = active ? tabRefs.current.get(active) : undefined;
    if (!strip || !bar || !tab) return;
    // The bar is placed from the left in both directions (offsetLeft is too).
    bar.style.width = `${tab.offsetWidth}px`;
    bar.style.transform = `translateX(${tab.offsetLeft}px)`;
    const centred = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    strip.scrollTo({
      // In RTL, scrollLeft runs from 0 (right edge) down to negative values.
      left: dir === "rtl" ? centred - (strip.scrollWidth - strip.clientWidth) : centred,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [active, dir]);

  const select = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    e.preventDefault();
    if (lock.current !== null) clearTimeout(lock.current);
    lock.current = window.setTimeout(() => (lock.current = null), LOCK_FALLBACK_MS);
    setActive(id);
    section.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    section.focus({ preventScroll: true });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav
      ref={navRef}
      aria-label={t("menu.categories")}
      className="sticky top-(--header-h) z-20 h-(--tabs-h) border-b border-border bg-white/85 backdrop-blur-xl"
    >
      <div ref={stripRef} className="scrollbar-none mx-auto h-full max-w-2xl overflow-x-auto">
        <div className="relative h-full w-max px-4">
          <ul className="flex h-full gap-6">
            {tabs.map((t) => (
              <li key={t.id} className="h-full">
                <a
                  ref={(el) => {
                    if (el) tabRefs.current.set(t.id, el);
                    else tabRefs.current.delete(t.id);
                  }}
                  href={`#${t.id}`}
                  aria-current={t.id === active ? "location" : undefined}
                  data-label={t.name}
                  onClick={(e) => select(e, t.id)}
                  // The invisible bold ::after reserves the bold width, so tabs don't shift when activated.
                  className="inline-flex h-full flex-col justify-center whitespace-nowrap text-[15px] text-muted-foreground transition-colors after:invisible after:h-0 after:overflow-hidden after:font-bold after:content-[attr(data-label)] hover:text-ink aria-[current]:font-bold aria-[current]:text-ink"
                >
                  {t.name}
                </a>
              </li>
            ))}
          </ul>
          <span
            ref={barRef}
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-0 rounded-full bg-ink transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
          />
        </div>
      </div>
    </nav>
  );
}
