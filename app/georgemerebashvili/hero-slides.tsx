'use client';

import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';
import {
  HERO_PARTNERS_BACKDROP,
  HERO_SLIDE_PANELS,
  HERO_SLIDE_ROWS,
  HERO_SLIDES_COPY,
  PARTNERS,
  PARTNERS_COPY,
  STATS_COPY,
  TOP_COPY,
  TOP_OBJECTS,
  WORK_ROWS,
  pick,
  topWhen,
  type Lang,
  type PortfolioImage,
  type TopObject,
  type WorkCard,
  type WorkRowKey
} from './content';
import type {OpenModalHandler} from './detail-modal';
import {workDialog} from './expertise-rows';
import styles from './portfolio.module.css';
import {openTopViewer} from './top-objects';

/** The first building of each sector, in his order. */
const TOP_SLIDE: readonly TopObject[] = TOP_OBJECTS.filter(
  (top, index) => TOP_OBJECTS.findIndex((other) => other.sector.en === top.sector.en) === index
).slice(0, HERO_SLIDE_PANELS);

type Slide = {kind: 'row'; key: WorkRowKey} | {kind: 'top'} | {kind: 'partners'};

/** The slides after the first (the hero's own text and figures); one with nothing to show is left out. */
export const HERO_SLIDES: readonly Slide[] = [
  ...HERO_SLIDE_ROWS.filter((key) => WORK_ROWS.some((row) => row.key === key && row.cards.length > 0)).map((key) => ({kind: 'row', key}) as const),
  ...(TOP_SLIDE.length > 0 ? [{kind: 'top'} as const] : []),
  ...(PARTNERS.length > 0 ? [{kind: 'partners'} as const] : [])
];

/** Every country of the partners, once, in their order. */
const countries = (lang: Lang) => [...new Set(PARTNERS.flatMap((partner) => (partner.country ? [pick(partner.country, lang)] : [])))];

/** „6 ნამუშევარი · 28 000 მ²“: how many works the row holds, and their area where it has one. */
const rowLead = (cards: readonly WorkCard[], lang: Lang) => {
  const area = cards.reduce((sum, card) => sum + (card.area ?? 0), 0);
  return [pick(HERO_SLIDES_COPY.works(cards.length), lang), area > 0 ? pick(STATS_COPY.area(area), lang) : ''].filter(Boolean).join(' · ');
};

/** One slanted picture of a slide: its photo, a small orange line over its name; it opens the viewer. */
function Panel({
  image,
  kicker,
  name,
  label,
  onOpen
}: {
  image: PortfolioImage & {position?: string};
  kicker: string;
  name: string;
  label: string;
  onOpen: (trigger: HTMLElement) => void;
}) {
  return (
    <li>
      <button type="button" className={styles.slidePanel} aria-label={label} onClick={(event) => onOpen(event.currentTarget)}>
        <Image
          src={image.src}
          width={image.width}
          height={image.height}
          alt=""
          style={image.position ? {objectPosition: image.position} : undefined}
          unoptimized
        />
        <span className={styles.slidePanelText}>
          <span>{kicker}</span>
          <strong>{name}</strong>
        </span>
      </button>
    </li>
  );
}

/**
 * The hero as a slider (owner, 13.12.2026: „ეს გვერდი სლაიდერი რომ იყოს, იცვლებოდეს“, then „მონტაჟები, პროექტირება
 * და ა.შ. … წარმოებაც და პროექტირებაც“): slide 0 is the hero's own text and figures, which stay where they are and
 * only fade (portfolio.module.css, `data-slide` on the copy); the others are laid over the same place — a direction's
 * works, the TOP 10, the partners. A slide moves on when the bar in its dot has filled — a CSS animation, so it stops
 * with the pointer on a slide's pictures or the keyboard on the slider, while the hero is out of view, in a hidden
 * tab, and for a reader who asked for less motion. Below 1225px the hero stays its first slide.
 */
export function HeroSlides({
  lang,
  slide,
  onSlide,
  onOpenModal
}: {
  lang: Lang;
  slide: number;
  onSlide: (slide: number) => void;
  onOpenModal: OpenModalHandler;
}) {
  const region = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const count = HERO_SLIDES.length + 1;

  useEffect(() => {
    const copy = region.current?.parentElement;
    if (!copy) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {threshold: 0.5});
    observer.observe(copy);
    return () => observer.disconnect();
  }, []);

  if (count < 2) return null;

  const slides = HERO_SLIDES.map((item, index) => {
    const active = slide === index + 1;
    const frame = {className: styles.heroSlide, 'data-active': active || undefined, inert: !active};
    if (item.kind === 'row') {
      const row = WORK_ROWS.find((candidate) => candidate.key === item.key)!;
      const title = pick(row.title, lang);
      return {
        name: title,
        body: (
          <div key={item.key} {...frame} data-kind={item.key}>
            <p className={styles.slideTitle}>{title}</p>
            <p className={styles.slideLead}>{rowLead(row.cards, lang)}</p>
            <ul className={styles.slidePanels}>
              {row.cards.slice(0, HERO_SLIDE_PANELS).map((card, place) => (
                <Panel
                  key={`${card.object.en}-${card.year}`}
                  image={card.image}
                  kicker={[card.place && pick(card.place, lang), String(card.year)].filter(Boolean).join(' · ')}
                  name={pick(card.object, lang)}
                  label={`${title}: ${pick(card.object, lang)}${card.place ? `, ${pick(card.place, lang)}` : ''}, ${card.year}`}
                  onOpen={(trigger) => {
                    const gallery = row.cards.map((work) => workDialog(work, title));
                    onOpenModal(gallery[place], trigger, gallery);
                  }}
                />
              ))}
            </ul>
          </div>
        )
      };
    }
    if (item.kind === 'top') {
      return {
        name: pick(TOP_COPY.heading, lang),
        body: (
          <div key="top" {...frame} data-kind="top">
            <p className={styles.slideTitle}>{pick(TOP_COPY.heading, lang)}</p>
            <p className={styles.slideLead}>{pick(TOP_COPY.note, lang)}</p>
            <ul className={styles.slidePanels}>
              {TOP_SLIDE.map((top) => (
                <Panel
                  key={top.name.en}
                  image={top.images[0]}
                  kicker={pick(top.sector, lang)}
                  name={pick(top.name, lang)}
                  label={`${pick(TOP_COPY.openObject, lang)}: ${[pick(top.sector, lang), pick(top.name, lang), topWhen(top, lang)].filter(Boolean).join(', ')}`}
                  onOpen={(trigger) => openTopViewer(top, lang, trigger, onOpenModal)}
                />
              ))}
            </ul>
          </div>
        )
      };
    }
    return {
      name: pick(PARTNERS_COPY.nav, lang),
      body: (
        <div key="partners" {...frame} data-kind="partners">
          {HERO_PARTNERS_BACKDROP && (
            <>
              <Image
                className={styles.slideBackdrop}
                src={HERO_PARTNERS_BACKDROP.images[0].src}
                width={HERO_PARTNERS_BACKDROP.images[0].width}
                height={HERO_PARTNERS_BACKDROP.images[0].height}
                alt=""
                unoptimized
              />
              <span className={styles.slideCaption}>
                {pick(HERO_SLIDES_COPY.photo, lang)}: {pick(HERO_PARTNERS_BACKDROP.name, lang)}
              </span>
            </>
          )}
          <p className={styles.slideTitle} data-long>
            {pick(PARTNERS_COPY.heading, lang)}
          </p>
          <p className={styles.slideLead}>{countries(lang).join(' · ')}</p>
          <ul className={styles.slidePartners}>
            {PARTNERS.map((partner) => (
              <li key={partner.name}>
                {partner.country && <span>{pick(partner.country, lang)}</span>}
                <strong>{partner.name}</strong>
                {partner.field && <span>{pick(partner.field, lang)}</span>}
              </li>
            ))}
          </ul>
          <a className={styles.slideMore} href="#partners">
            {pick(HERO_SLIDES_COPY.more, lang)} →
          </a>
        </div>
      )
    };
  });

  const names = [pick(HERO_SLIDES_COPY.home, lang), ...slides.map((item) => item.name)];

  return (
    <div ref={region} className={styles.heroSlides} data-paused={inView ? undefined : ''}>
      {slides.map((item) => item.body)}
      <div className={styles.heroDots}>
        {names.map((name, index) => (
          <button
            key={index}
            type="button"
            aria-label={`${pick(HERO_SLIDES_COPY.slide, lang)} ${index + 1} / ${count}: ${name}`}
            aria-current={index === slide || undefined}
            onClick={() => onSlide(index)}
          >
            {/* the bar that fills while the slide is up; when it is full, the next slide comes (key: it restarts) */}
            {index === slide && <span key={slide} className={styles.heroDotFill} onAnimationEnd={() => onSlide((slide + 1) % count)} />}
          </button>
        ))}
      </div>
    </div>
  );
}
