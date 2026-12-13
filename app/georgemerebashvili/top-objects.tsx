'use client';

import Image from 'next/image';
import type {CSSProperties} from 'react';
import {STATS_COPY, TOP_COPY, TOP_EMPTY_SLOTS, TOP_OBJECTS, WORK_FACTS, pick, topWhen, type Lang, type TopObject} from './content';
import type {ModalContent, OpenModalHandler} from './detail-modal';
import styles from './portfolio.module.css';

const nameOf = (top: TopObject, lang: Lang) => `${pick(top.name, lang)}, ${pick(top.place, lang)}`;

const rankOf = (top: TopObject) => String(TOP_OBJECTS.indexOf(top) + 1).padStart(2, '0');

/** A building's viewer: its photos, and beside them what, its TOP 10 sector, where, how large and when. */
export function topDialog(top: TopObject, lang: Lang): ModalContent {
  const facts: Array<NonNullable<ModalContent['facts']>[number]> = [
    {label: WORK_FACTS.object, value: top.name},
    {label: TOP_COPY.sector, value: top.sector},
    {label: WORK_FACTS.place, value: top.place}
  ];
  if (top.area !== undefined) facts.push({label: WORK_FACTS.area, value: STATS_COPY.area(top.area)});
  if (top.stage === 'design') facts.push({label: TOP_COPY.stage, value: {ka: topWhen(top, 'ka'), en: topWhen(top, 'en')}});
  else if (top.year !== undefined) facts.push({label: TOP_COPY.opened, value: String(top.year)});
  return {
    kicker: `#${Number(rankOf(top))} · ${pick(TOP_COPY.heading, lang)}`,
    title: nameOf(top, lang),
    text: top.text,
    images: top.images,
    facts
  };
}

/**
 * Every photo of every building, one slide each, in the list's order: the viewer browses them all from any card
 * (a slide of the viewer shows one photo, so a building's second and third photos are slides of their own).
 */
const topSlides = (lang: Lang): ModalContent[] =>
  TOP_OBJECTS.flatMap((top) => {
    const dialog = topDialog(top, lang);
    return top.images.map((image) => ({...dialog, images: [image]}));
  });

/** The slide of a building's first photo. */
const firstSlide = (index: number) => TOP_OBJECTS.slice(0, index).reduce((count, top) => count + top.images.length, 0);

/** Opens the viewer on a building's first photo; it browses every photo of the list (the cards and the hero's slide). */
export const openTopViewer = (top: TopObject, lang: Lang, trigger: HTMLElement, onOpenModal: OpenModalHandler) => {
  const slides = topSlides(lang);
  onOpenModal(slides[firstSlide(TOP_OBJECTS.indexOf(top))], trigger, slides);
};

/**
 * The owner's top buildings across sectors, in his order (owner, 13.12.2026: „აი ეს ტოპ 10 ობიექტი … ჩასვი“,
 * „ხაზი გაუსვი რომ სხვადასხვა კატეგორიის ტოპ 10 ია“). A card shows its rank, sector, name, area and year; a figure
 * nobody published is not shown. A card opens the viewer, which browses every photo of the whole list.
 */
export function TopObjects({lang, onOpenModal}: {lang: Lang; onOpenModal: OpenModalHandler}) {
  if (TOP_OBJECTS.length === 0) return null;

  return (
    <section className={styles.lower} id="top">
      <h2 className={styles.sectionHeading}>{pick(TOP_COPY.heading, lang)}</h2>
      <p className={styles.topNote}>{pick(TOP_COPY.note, lang)}</p>
      <ol className={styles.topGrid} style={{'--top-columns': TOP_OBJECTS.length + TOP_EMPTY_SLOTS > 8 ? 5 : 4} as CSSProperties}>
        {TOP_OBJECTS.map((top) => {
          const name = nameOf(top, lang);
          const sector = pick(top.sector, lang);
          const area = top.area === undefined ? '' : pick(STATS_COPY.area(top.area), lang);
          const when = topWhen(top, lang);
          const rank = rankOf(top);
          return (
            <li key={top.name.en} data-item>
              <button
                type="button"
                className={styles.topCard}
                // the visible text is part of the name, in its order (WCAG 2.5.3)
                aria-label={`${pick(TOP_COPY.openObject, lang)}: ${[`${rank} ${sector}`, name, area, when].filter(Boolean).join(', ')}`}
                onClick={(event) => openTopViewer(top, lang, event.currentTarget, onOpenModal)}
              >
                <span className={styles.topPhoto}>
                  {/* the caption under it says what it shows */}
                  <Image
                    src={top.images[0].src}
                    width={top.images[0].width}
                    height={top.images[0].height}
                    alt=""
                    style={top.images[0].position ? {objectPosition: top.images[0].position} : undefined}
                    unoptimized
                  />
                  <span className={styles.topRank}>{rank}</span>
                </span>
                <span className={styles.topKind}>{sector}</span>
                <strong>{name}</strong>
                {area && <span className={styles.topArea}>{area}</span>}
                {when && <span className={styles.topMeta}>{when}</span>}
              </button>
            </li>
          );
        })}
        {/* STATUS: DEMO (TOP_EMPTY_SLOTS): the places still to fill, on the local page only */}
        {Array.from({length: TOP_EMPTY_SLOTS}, (_, index) => (
          <li key={`empty-${index}`} className={styles.topEmpty} data-empty>
            <span className={styles.topPhoto}>
              <span className={styles.topRank}>{String(TOP_OBJECTS.length + index + 1).padStart(2, '0')}</span>
            </span>
            <span className={styles.topMeta}>{pick(TOP_COPY.empty, lang)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
