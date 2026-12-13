'use client';

import clsx from 'clsx';
import Image from 'next/image';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {DISCIPLINE_LABELS, EXPERTISE_COPY, WORK_ROWS, pick, type Discipline, type Lang, type WorkCard} from './content';
import {Chevron} from './chevron';
import type {OpenModalHandler} from './detail-modal';
import styles from './portfolio.module.css';

/** Every row is a five-card composition. */
const COUNT = 5;
const POSITIONS = Array.from({length: COUNT}, (_, index) => index);

/** A drag or swipe this far (px) moves the row one card; a shorter one is a click. */
const SWIPE = 40;
/** A sideways trackpad swipe this long (summed wheel deltaX, px) moves the row one card. */
const WHEEL_SWIPE = 60;
/** Wheel events stop this long (ms) before the next trackpad swipe counts: the momentum of one swipe is not a second. */
const WHEEL_GESTURE_GAP = 200;

const DISCIPLINE_ICONS: Record<Discipline, ReactNode> = {
  // a fan: what the mechanical works (ventilation, heating, cooling) are built around
  mechanical: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c0-3 1-6 4-6 2 0 2 3 0 4.5L12 10ZM14 12c3 0 6 1 6 4 0 2-3 2-4.5 0L14 12ZM12 14c0 3-1 6-4 6-2 0-2-3 0-4.5L12 14ZM10 12c-3 0-6-1-6-4 0-2 3-2 4.5 0L10 12Z" />
    </>
  ),
  electrical: <path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z" />
};

function Disciplines({disciplines, lang}: {disciplines: readonly Discipline[]; lang: Lang}) {
  if (disciplines.length === 0) return null;
  return (
    <span className={styles.workDisciplines}>
      {disciplines.map((discipline) => (
        <span
          key={discipline}
          className={styles.workDiscipline}
          role="img"
          aria-label={pick(DISCIPLINE_LABELS[discipline], lang)}
          title={pick(DISCIPLINE_LABELS[discipline], lang)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {DISCIPLINE_ICONS[discipline]}
          </svg>
        </span>
      ))}
    </span>
  );
}

/**
 * One row of works (owner, 13.12.2026): a 5-position carousel whose slide `s` shows the row's five cards rotated
 * so that card `s` is in the centre. Each card is a photo with the work's name and year under it and what it
 * involved (mechanical / electrical) in its corner. The centre card opens the detail dialog, a side card
 * re-centres the row; the arrows, a mouse drag, a finger swipe and a sideways trackpad swipe move it.
 */
function WorkRow({
  row,
  rowCount,
  title,
  cards,
  lang,
  onOpenModal
}: {
  row: number;
  rowCount: number;
  title: string;
  cards: readonly WorkCard[];
  lang: Lang;
  onOpenModal: OpenModalHandler;
}) {
  const [position, setPosition] = useState(0);
  const centreCards = useRef<Array<HTMLButtonElement | null>>([]);
  const refocusCentre = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{x: number; pointer: number} | null>(null);
  const dragged = useRef(false);

  const step = (delta: number) => setPosition((current) => (current + delta + COUNT) % COUNT);

  // A side card is clicked, the rail slides and that card goes inert: keep keyboard focus on the
  // card that is now in the centre instead of dropping it to <body>.
  useEffect(() => {
    if (!refocusCentre.current) return;
    refocusCentre.current = false;
    centreCards.current[position]?.focus({preventScroll: true});
  }, [position]);

  // A sideways two-finger swipe on a trackpad arrives as wheel events with deltaX. It moves the row one card
  // per gesture, and it is taken from the browser (non-passive listener), which would otherwise read it as
  // "go back a page". An up/down scroll is left to the page.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let travel = 0;
    let spent = false;
    let quiet = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        travel = 0;
        spent = false;
      }, WHEEL_GESTURE_GAP);
      if (spent) return;
      travel += event.deltaX;
      if (Math.abs(travel) < WHEEL_SWIPE) return;
      setPosition((current) => (current + (travel > 0 ? 1 : -1) + COUNT) % COUNT);
      spent = true;
    };
    stage.addEventListener('wheel', onWheel, {passive: false});
    return () => {
      stage.removeEventListener('wheel', onWheel);
      window.clearTimeout(quiet);
    };
  }, []);

  const label = (index: number) => pick(cards[index].title, lang);

  return (
    <section className={clsx(styles.expertiseSection, styles.expertiseRow)} aria-label={title}>
      <div className={styles.directionContext}>
        {String(row + 1).padStart(2, '0')} / {String(rowCount).padStart(2, '0')} · {title}
      </div>
      <div className={styles.expertiseCarousel}>
        <button type="button" className={styles.expertiseNav} aria-label={pick(EXPERTISE_COPY.prevSlide, lang)} onClick={() => step(-1)}>
          <Chevron direction="left" />
        </button>
        <div
          ref={stageRef}
          className={styles.expertiseStage}
          role="group"
          aria-label={`${title} — ${pick(EXPERTISE_COPY.carouselSuffix, lang)}`}
          // A mouse drag or a finger swipe moves the row. The pointer is captured only once it has really moved,
          // so a plain click still reaches its card; after a drag, the click that follows is swallowed.
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            drag.current = {x: event.clientX, pointer: event.pointerId};
            dragged.current = false;
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start || start.pointer !== event.pointerId) return;
            if (Math.abs(event.clientX - start.x) > 8 && !event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          }}
          onPointerUp={(event) => {
            const start = drag.current;
            drag.current = null;
            if (!start || start.pointer !== event.pointerId) return;
            const distance = event.clientX - start.x;
            if (Math.abs(distance) < SWIPE) return;
            dragged.current = true;
            step(distance < 0 ? 1 : -1);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onClickCapture={(event) => {
            if (!dragged.current) return;
            dragged.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <div className={styles.fullSlideRail} style={{transform: `translateX(-${position * 20}%)`}}>
            {POSITIONS.map((slideIndex) => (
              // Only the slide in view is reachable; the other four are off-screen and must not be
              // tabbable or announced.
              <div key={slideIndex} className={styles.fullSlide} inert={slideIndex !== position}>
                <div className={styles.fullSlideFive}>
                  {POSITIONS.map((slot) => {
                    const itemIndex = (slideIndex + slot + 3) % COUNT;
                    const card = cards[itemIndex];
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
                        className={clsx(styles.fullDirectionCard, styles.workCard, centred && styles.centered)}
                        data-testid={centred && slideIndex === position ? 'expertise-centre-card' : undefined}
                        onClick={(event) => {
                          if (!centred) {
                            refocusCentre.current = true;
                            setPosition(itemIndex);
                            return;
                          }
                          onOpenModal(
                            {
                              kicker: `${card.year} · ${title}`,
                              title: card.title,
                              text: {
                                ka: `${card.text.ka} ფოტო: ${card.image.credit}.`,
                                en: `${card.text.en} Photo: ${card.image.credit}.`
                              },
                              images: [card.image]
                            },
                            event.currentTarget
                          );
                        }}
                      >
                        <span className={styles.workPhoto}>
                          <Image
                            src={card.image.src}
                            width={card.image.width}
                            height={card.image.height}
                            alt=""
                            draggable={false}
                            unoptimized
                          />
                        </span>
                        <Disciplines disciplines={card.disciplines} lang={lang} />
                        <span className={styles.workFooter}>
                          <strong>{label(itemIndex)}</strong>
                          <span className={styles.workYear}>{card.year}</span>
                        </span>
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

/** The stacked rows, carrying `id="expertise"` — the target of the "directions" nav link. */
export function ExpertiseRows({lang, onOpenModal}: {lang: Lang; onOpenModal: OpenModalHandler}) {
  return (
    <div className={styles.fiveRows} id="expertise">
      {WORK_ROWS.map(({title, cards}, row) => (
        <WorkRow
          key={row}
          row={row}
          rowCount={WORK_ROWS.length}
          title={pick(title, lang)}
          cards={cards}
          lang={lang}
          onOpenModal={onOpenModal}
        />
      ))}
    </div>
  );
}
