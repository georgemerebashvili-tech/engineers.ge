'use client';

import Image from 'next/image';
import {STATS_COPY, TOP_COPY, WORK_FACTS, WORK_ROWS, pick, topObjects, yearSpan, type Lang, type TopObject} from './content';
import type {ModalContent, OpenModalHandler} from './detail-modal';
import styles from './portfolio.module.css';

const TOP = topObjects(WORK_ROWS);

/** What was done on a building, in the rows' own words: „პროექტირება · ზედამხედველობა“. */
const scopeOf = (top: TopObject, lang: Lang) =>
  top.rows.map((key) => pick(WORK_ROWS.find((row) => row.key === key)!.title, lang)).join(' · ');

const nameOf = (top: TopObject, lang: Lang) =>
  top.place ? `${pick(top.object, lang)}, ${pick(top.place, lang)}` : pick(top.object, lang);

/** A building's viewer: its photo, and beside it what, where, how large, when and what was done. */
function topDialog(top: TopObject, rank: number, lang: Lang): ModalContent {
  const facts: Array<NonNullable<ModalContent['facts']>[number]> = [{label: WORK_FACTS.object, value: top.object}];
  if (top.place) facts.push({label: WORK_FACTS.place, value: top.place});
  facts.push(
    {label: WORK_FACTS.area, value: STATS_COPY.area(top.area)},
    {label: TOP_COPY.year, value: yearSpan(top)},
    {label: WORK_FACTS.scope, value: {ka: scopeOf(top, 'ka'), en: scopeOf(top, 'en')}}
  );
  return {
    kicker: `#${rank} · ${pick(TOP_COPY.heading(TOP.length), lang)}`,
    title: nameOf(top, lang),
    text: top.text,
    images: [top.image],
    facts,
    credit: top.image.credit
  };
}

/**
 * The biggest buildings of the career, ranked by floor area (owner, 13.12.2026: „ტოპ 10 ობიექტი საქართველოში …
 * სექციაც გააკეთე“). Worked out from the works (topObjects), so it moves with them. A card opens the viewer, which
 * browses the whole list. With no work carrying an area it renders nothing (the nav link goes with it).
 */
export function TopObjects({lang, onOpenModal}: {lang: Lang; onOpenModal: OpenModalHandler}) {
  if (TOP.length === 0) return null;

  return (
    <section className={styles.lower} id="top">
      <h2 className={styles.sectionHeading}>{pick(TOP_COPY.heading(TOP.length), lang)}</h2>
      <p className={styles.topNote}>{pick(TOP_COPY.ranked, lang)}</p>
      <ol className={styles.topGrid}>
        {TOP.map((top, index) => {
          const name = nameOf(top, lang);
          const area = pick(STATS_COPY.area(top.area), lang);
          const rank = String(index + 1).padStart(2, '0');
          return (
            <li key={`${top.object.en}|${top.place?.en ?? ''}`} data-item>
              <button
                type="button"
                className={styles.topCard}
                // the visible text is part of the name (WCAG 2.5.3)
                aria-label={`${pick(TOP_COPY.openObject, lang)}: ${rank} ${name}, ${area}`}
                onClick={(event) => {
                  const dialogs = TOP.map((item, place) => topDialog(item, place + 1, lang));
                  onOpenModal(dialogs[index], event.currentTarget, dialogs);
                }}
              >
                <span className={styles.topPhoto}>
                  {/* the caption under it says what it shows */}
                  <Image src={top.image.src} width={top.image.width} height={top.image.height} alt="" unoptimized />
                  <span className={styles.topRank}>{rank}</span>
                </span>
                <strong>{name}</strong>
                <span className={styles.topArea}>{area}</span>
                <span className={styles.topMeta}>
                  {yearSpan(top)} · {scopeOf(top, lang)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
