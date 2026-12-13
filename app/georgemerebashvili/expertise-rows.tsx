'use client';

import clsx from 'clsx';
import {useEffect, useRef, useState} from 'react';
import {EXPERTISE_COPY, EXPERTISE_ITEMS, MISC_ROW, pick, type Bilingual, type ExpertiseItem, type Lang} from './content';
import type {OpenModalHandler} from './detail-modal';
import {Chevron} from './chevron';
import styles from './portfolio.module.css';

/** Every row is a five-card composition: the design's five directions, and the owner's sixth row (13.12.2026). */
const COUNT = 5;
const POSITIONS = Array.from({length: COUNT}, (_, index) => index);

/** The design's five direction rows, then the owner's sixth „სხვადასხვა“ row (certificates and photos). */
const ROWS: ReadonlyArray<{items: readonly ExpertiseItem[]; title?: Bilingual}> = [
  ...EXPERTISE_ITEMS.map(() => ({items: EXPERTISE_ITEMS})),
  {items: MISC_ROW.items, title: MISC_ROW.title}
];

/**
 * One of the stacked rows. Each row is its own 5-position carousel: slide `s` shows the row's five cards
 * rotated so that card `s` is the centre card. The centre card opens the detail dialog, a side card
 * re-centres the row. A direction row is named after its starting direction and its label follows the
 * centre card; a row with a `title` (the owner's „სხვადასხვა“) keeps that title.
 */
function ExpertiseRow({
  row,
  items,
  title,
  lang,
  year,
  onOpenModal
}: {
  row: number;
  items: readonly ExpertiseItem[];
  title?: Bilingual;
  lang: Lang;
  year: number;
  onOpenModal: OpenModalHandler;
}) {
  // the design starts row r on direction r
  const [position, setPosition] = useState(row % COUNT);
  const centreCards = useRef<Array<HTMLButtonElement | null>>([]);
  const refocusCentre = useRef(false);
  const touchStartX = useRef<number | null>(null);

  const step = (delta: number) => setPosition((current) => (current + delta + COUNT) % COUNT);

  // A side card is clicked, the rail slides and that card goes inert: keep keyboard focus on the
  // card that is now in the centre instead of dropping it to <body>.
  useEffect(() => {
    if (!refocusCentre.current) return;
    refocusCentre.current = false;
    centreCards.current[position]?.focus({preventScroll: true});
  }, [position]);

  const name = (index: number) => (lang === 'ka' ? items[index].ka : items[index].en);
  const rowLabel = title ? pick(title, lang) : name(row);
  const twoDigits = (value: number) => String(value).padStart(2, '0');

  return (
    <section className={clsx(styles.expertiseSection, styles.expertiseRow)} aria-label={rowLabel}>
      <div className={styles.directionContext}>
        {twoDigits(row + 1)} / {twoDigits(ROWS.length)} · {title ? rowLabel : name(position)}
      </div>
      <div className={styles.expertiseCarousel}>
        <button type="button" className={styles.expertiseNav} aria-label={pick(EXPERTISE_COPY.prevSlide, lang)} onClick={() => step(-1)}>
          <Chevron direction="left" />
        </button>
        <div
          className={styles.expertiseStage}
          role="group"
          aria-label={`${rowLabel} — ${pick(EXPERTISE_COPY.carouselSuffix, lang)}`}
          onTouchStart={(event) => {
            touchStartX.current = event.changedTouches[0].screenX;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const distance = event.changedTouches[0].screenX - touchStartX.current;
            if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
            touchStartX.current = null;
          }}
        >
          <div className={styles.fullSlideRail} style={{transform: `translateX(-${position * 20}%)`}}>
            {POSITIONS.map((slideIndex) => (
              // Only the slide in view is reachable; the other four are off-screen and must not be
              // tabbable or announced (the design left all 25 cards focusable).
              <div key={slideIndex} className={styles.fullSlide} inert={slideIndex !== position}>
                <div className={styles.fullSlideFive}>
                  {POSITIONS.map((slot) => {
                    const itemIndex = (slideIndex + slot + 3) % COUNT;
                    const item = items[itemIndex];
                    const centred = slot === 2;
                    return (
                      <button
                        key={slot}
                        type="button"
                        ref={
                          centred
                            ? (node) => {
                                centreCards.current[slideIndex] = node;
                              }
                            : undefined
                        }
                        className={clsx(styles.fullDirectionCard, centred && styles.centered)}
                        data-testid={centred && slideIndex === position ? 'expertise-centre-card' : undefined}
                        onClick={(event) => {
                          if (!centred) {
                            refocusCentre.current = true;
                            setPosition(itemIndex);
                            return;
                          }
                          onOpenModal(
                            {
                              kicker: title ? rowLabel : String(year),
                              title: {ka: item.ka, en: item.en},
                              text: {ka: item.descKa, en: item.descEn},
                              images: []
                            },
                            event.currentTarget
                          );
                        }}
                      >
                        <strong>{lang === 'ka' ? item.ka : item.en}</strong>
                        <span className={styles.fullDirectionIcon} aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className={styles.cardText}>{lang === 'ka' ? item.descKa : item.descEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <button type="button" className={styles.expertiseNav} aria-label={pick(EXPERTISE_COPY.nextSlide, lang)} onClick={() => step(1)}>
          <Chevron direction="right" />
        </button>
      </div>
      <div className={styles.expertiseDots}>
        {POSITIONS.map((index) => (
          <button
            key={index}
            type="button"
            className={clsx(styles.expertiseDot, index === position && styles.active)}
            aria-label={`${index + 1} / ${COUNT}`}
            aria-current={index === position ? 'true' : undefined}
            onClick={() => setPosition(index)}
          />
        ))}
      </div>
    </section>
  );
}

/** The stacked rows, carrying `id="expertise"` — the target the design's "Expertise" nav link never had. */
export function ExpertiseRows({
  lang,
  year,
  onOpenModal
}: {
  lang: Lang;
  year: number;
  onOpenModal: OpenModalHandler;
}) {
  return (
    <div className={styles.fiveRows} id="expertise">
      {ROWS.map(({items, title}, row) => (
        <ExpertiseRow key={row} row={row} items={items} title={title} lang={lang} year={year} onOpenModal={onOpenModal} />
      ))}
    </div>
  );
}
