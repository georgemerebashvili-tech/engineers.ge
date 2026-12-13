'use client';

import {X} from 'lucide-react';
import {useEffect, useId, useRef, useState} from 'react';
import {
  GALLERY_ITEMS,
  MODAL_COPY,
  NAV_ARIA_LABEL,
  NAV_LINKS,
  RECOMMENDATIONS,
  SECTION_MENU_COPY,
  WORK_ROWS,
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

/**
 * The page's root carries the header's height (--top-h), the unrolled bar's under it (--bar-h, 0 while rolled up)
 * and the height the pinned year row holds at the top of the page (--hold-h, 0 while it is let go), see portfolio.tsx.
 */
const measured = (name: '--top-h' | '--bar-h' | '--hold-h') =>
  parseFloat(document.querySelector('header')?.parentElement?.style.getPropertyValue(name) ?? '') || 0;

/** Scrolls the window until `element` stands `below` px under its top edge. */
const scrollPageTo = (element: Element, below: number) =>
  window.scrollTo({top: window.scrollY + element.getBoundingClientRect().top - below, behavior: smoothBehavior()});

/**
 * Where the page's content starts: under the header, the bar (it stays unrolled while its parts are chosen) and the
 * year row, which stays pinned over the whole page until the menu's „თაიმლაინი“ lets it go.
 */
const underRow = () => measured('--top-h') + measured('--bar-h') + measured('--hold-h');

/** A row of works, 16px clear of the pinned year row. */
const toRow = (id: string) => {
  const row = document.getElementById(id);
  if (row) scrollPageTo(row, underRow() + 16);
};

/**
 * One card of a section: a card in a sideways row (gallery, recommendations) is scrolled into its row and the page
 * goes to the section; a card in a grid (top 10) is brought under the pinned year row itself.
 */
const toCard = (section: string, index: number) => {
  const card = document.querySelectorAll(`#${section} [data-item]`)[index];
  if (!card) return;
  const strip = card.closest('[data-strip]');
  if (strip) {
    const left = strip.scrollLeft + card.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollTo({left, behavior: smoothBehavior()});
  }
  scrollPageTo(strip ? document.getElementById(section)! : card, underRow() + 16);
};

/**
 * The section of a link that has just unrolled its bar, brought 16px clear of the year row pinned under the bar,
 * where its parts land. Measured once the bar holds that link's buttons (an empty bar is 32px shorter): its box is in
 * place as soon as React has drawn them, while clip-path still hides it.
 */
const toSection = (href: string, bar: Element) => {
  const section = document.getElementById(href.slice(1));
  if (section) scrollPageTo(section, bar.getBoundingClientRect().bottom + measured('--hold-h') + 16);
};

/**
 * The header's links (owner, 13.12.2026: „მიმართულებებს რომ დააჭერ, ქვემოთ ჰორიზონტალურად ლურჯი რომ ჩამოიწიოს და
 * გაჩნდეს გადასართავი ღილაკები — 02 / 06 · წარმოება, 03 / 06 · მონტაჟი … და რომ დააჭერ, ის ამოიწიოს … საიტი
 * აისქროლოს“). A link whose section has parts — the rows of works, the recommendations, the top 10, the gallery's
 * stories — opens a blue bar under the header with one button per part; a button scrolls the page to that part and
 * is marked as the one chosen. Owner, 13.12.2026: „რეკომენდაციებს რომ დავაჭერ, რასაც დავაჭერ, უნდა ამოვიდეს …
 * ზემოთ ან ქვემოთ“ — the link that unrolls a bar also takes the page to its section, up or down.
 *
 * Owner, 13.12.2026: „ან უნდა დააჭირო გათიშვის ღილაკს ან იგივე მენიუს ტექსტს, რომ ქვებარი აიკეცოს, ან სხვას რომ
 * დააჭერ, სხვა ჩაირთოს“. So the bar stays unrolled while parts are chosen, and only the × at its right end (owner:
 * „გათიშვის ღილაკი დაუმატე“) or the same link again rolls it up — Escape too, the ×'s keyboard twin. Another link
 * with parts swaps the bar's buttons for its own; a link without parts rolls it up and jumps to its section. While
 * it is unrolled the pinned year row stands under it, not under the header (portfolio.tsx). Without
 * JavaScript every link is still a plain jump to its section.
 *
 * Owner, 13.12.2026: „თაიმლაინი მაინც რომ არ დაიმალოს და სულ ჩანდეს, სანამ ამ ღილაკს არ დააჭერ“ — the year row
 * stays pinned over the whole page, and „თაიმლაინი“ (his choice of the button) lets it go and pins it again. So it
 * is a toggle, not a link: it opens no bar of years, the years are in the row itself.
 */
export function SectionMenu({lang, timelineHeld, onTimeline}: {lang: Lang; timelineHeld: boolean; onTimeline: () => void}) {
  const [open, setOpen] = useState<string | null>(null);
  // what the bar last held, kept while it slides back up
  const [shown, setShown] = useState<string | null>(null);
  // the part last chosen in each section's bar, marked when the bar shows it again
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const barId = useId();
  const navRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // the link whose bar was just unrolled: the page goes to its section once the bar shows its buttons
  const arriving = useRef<string | null>(null);

  const choices: Record<string, Choice[]> = {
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
    if (!open || arriving.current !== open || !barRef.current) return;
    arriving.current = null;
    toSection(open, barRef.current);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      linkOf(open)?.focus({preventScroll: true});
      setOpen(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const items = shown ? choices[shown] ?? [] : [];

  return (
    <>
      <nav ref={navRef} aria-label={pick(NAV_ARIA_LABEL, lang)}>
        {NAV_LINKS.map((link) => {
          if (link.href === '#timeline') {
            // a toggle, so a button to assistive technology; still a jump to the timeline without JavaScript
            return (
              <a
                key={link.href}
                href={link.href}
                role="button"
                aria-pressed={timelineHeld}
                onClick={(event) => {
                  event.preventDefault();
                  onTimeline();
                }}
                onKeyDown={(event) => {
                  if (event.key !== ' ') return;
                  event.preventDefault();
                  onTimeline();
                }}
              >
                {resolveText(link.label, lang)}
              </a>
            );
          }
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
                      if (open === link.href) return setOpen(null);
                      arriving.current = link.href;
                      setOpen(link.href);
                    }
                  : () => setOpen(null)
              }
            >
              {resolveText(link.label, lang)}
            </a>
          );
        })}
      </nav>
      <div
        id={barId}
        ref={barRef}
        className={styles.sectionBar}
        data-open={open ? '' : undefined}
        role="group"
        aria-label={shown ? `${pick(SECTION_MENU_COPY.label, lang)}: ${resolveText(NAV_LINKS.find((link) => link.href === shown)!.label, lang)}` : undefined}
        inert={!open}
      >
        <ul>
          {items.map((choice, index) => (
            <li key={choice.label}>
              <button
                type="button"
                aria-current={shown !== null && chosen[shown] === index ? 'true' : undefined}
                onClick={() => {
                  if (shown) setChosen((value) => ({...value, [shown]: index}));
                  choice.go();
                }}
              >
                {choice.label}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.sectionBarClose} aria-label={pick(MODAL_COPY.close, lang)} onClick={() => close(true)}>
          <X size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
