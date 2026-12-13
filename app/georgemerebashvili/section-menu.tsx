'use client';

import {useEffect, useId, useRef, useState} from 'react';
import {
  GALLERY_ITEMS,
  NAV_ARIA_LABEL,
  NAV_LINKS,
  RECOMMENDATIONS,
  SECTION_MENU_COPY,
  WORK_ROWS,
  YEAR_VALUES,
  pick,
  resolveText,
  topObjects,
  type Lang
} from './content';
import {smoothBehavior} from './motion';
import styles from './portfolio.module.css';

type Choice = {label: string; go: () => void};

const TOP = topObjects(WORK_ROWS);
const ROWS = WORK_ROWS.filter((row) => row.cards.length > 0);
const twoDigits = (value: number) => String(value).padStart(2, '0');

/** The page's root carries the header's height (--top-h) and the pinned year row's (--pin-h), see portfolio.tsx. */
const measured = (name: '--top-h' | '--pin-h') =>
  parseFloat(document.querySelector('header')?.parentElement?.style.getPropertyValue(name) ?? '') || 0;

/** Scrolls the window until `element` stands `below` px under its top edge. */
const scrollPageTo = (element: Element, below: number) =>
  window.scrollTo({top: window.scrollY + element.getBoundingClientRect().top - below, behavior: smoothBehavior()});

/** A row of works: under the header and under the year row pinned while the timeline is read, 16px clear of both. */
const toRow = (id: string) => {
  const row = document.getElementById(id);
  if (row) scrollPageTo(row, measured('--top-h') + measured('--pin-h') + 16);
};

/**
 * One card of a section: a card in a sideways row (gallery, recommendations) is scrolled into its row and the page
 * goes to the section; a card in a grid (top 10) is brought under the header itself.
 */
const toCard = (section: string, index: number) => {
  const card = document.querySelectorAll(`#${section} [data-item]`)[index];
  if (!card) return;
  const strip = card.closest('[data-strip]');
  if (strip) {
    const left = strip.scrollLeft + card.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollTo({left, behavior: smoothBehavior()});
  }
  scrollPageTo(strip ? document.getElementById(section)! : card, measured('--top-h') + 16);
};

/**
 * The header's links (owner, 13.12.2026: „მიმართულებებს რომ დააჭერ, ქვემოთ ჰორიზონტალურად ლურჯი რომ ჩამოიწიოს და
 * გაჩნდეს გადასართავი ღილაკები — 02 / 06 · წარმოება, 03 / 06 · მონტაჟი … და რომ დააჭერ, ის ამოიწიოს … საიტი
 * აისქროლოს“). A link whose section has parts — the timeline's years, the rows of works, the recommendations, the
 * top 10, the gallery's stories — opens a blue bar under the header with one button per part instead of jumping;
 * a button closes the bar (it slides back up) and scrolls the page to that part. The link again, Escape or a click
 * outside the header closes it too. Without JavaScript every link is still a plain jump to its section.
 */
export function SectionMenu({lang, onYear}: {lang: Lang; onYear: (year: number) => void}) {
  const [open, setOpen] = useState<string | null>(null);
  // what the bar last held, kept while it slides back up
  const [shown, setShown] = useState<string | null>(null);
  const barId = useId();
  const navRef = useRef<HTMLElement>(null);

  const choices: Record<string, Choice[]> = {
    '#timeline': YEAR_VALUES.map((year) => ({
      label: String(year),
      go: () => {
        onYear(year);
        const timeline = document.getElementById('timeline');
        if (timeline) scrollPageTo(timeline, measured('--top-h'));
      }
    })),
    '#expertise': ROWS.map((row, index) => ({
      label: `${twoDigits(index + 1)} / ${twoDigits(ROWS.length)} · ${pick(row.title, lang)}`,
      go: () => toRow(`works-${row.key}`)
    })),
    '#recommendations': RECOMMENDATIONS.map((item, index) => ({
      label: pick(item.name ?? item.role, lang),
      go: () => toCard('recommendations', index)
    })),
    '#top': TOP.map((item, index) => ({
      label: `${twoDigits(index + 1)} · ${pick(item.object, lang)}${item.place ? `, ${pick(item.place, lang)}` : ''}`,
      go: () => toCard('top', index)
    })),
    '#gallery': GALLERY_ITEMS.map((story, index) => ({
      label: `${story.year} · ${pick(story.place, lang)}`,
      go: () => toCard('gallery', index)
    }))
  };

  const linkOf = (href: string) => navRef.current?.querySelector<HTMLAnchorElement>(`a[href="${href}"]`);

  const close = (focusLink: boolean) => {
    if (focusLink && open) linkOf(open)?.focus({preventScroll: true});
    setOpen(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      linkOf(open)?.focus({preventScroll: true});
      setOpen(null);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('header')) setOpen(null);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const items = shown ? choices[shown] ?? [] : [];

  return (
    <>
      <nav ref={navRef} aria-label={pick(NAV_ARIA_LABEL, lang)}>
        {NAV_LINKS.map((link) => {
          const parts = choices[link.href]?.length ?? 0;
          return (
            <a
              key={link.href}
              href={link.href}
              aria-expanded={parts > 0 ? open === link.href : undefined}
              aria-controls={parts > 0 ? barId : undefined}
              onClick={
                parts > 0
                  ? (event) => {
                      event.preventDefault();
                      setShown(link.href);
                      setOpen((value) => (value === link.href ? null : link.href));
                    }
                  : undefined
              }
            >
              {resolveText(link.label, lang)}
            </a>
          );
        })}
      </nav>
      <div
        id={barId}
        className={styles.sectionBar}
        data-open={open ? '' : undefined}
        role="group"
        aria-label={shown ? `${pick(SECTION_MENU_COPY.label, lang)}: ${resolveText(NAV_LINKS.find((link) => link.href === shown)!.label, lang)}` : undefined}
        inert={!open}
      >
        <ul>
          {items.map((choice) => (
            <li key={choice.label}>
              <button
                type="button"
                onClick={() => {
                  close(true);
                  choice.go();
                }}
              >
                {choice.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
