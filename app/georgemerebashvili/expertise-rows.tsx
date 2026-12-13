'use client';

import clsx from 'clsx';
import Image from 'next/image';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {DISCIPLINES, EXPERTISE_COPY, STATS_COPY, WORK_FACTS, WORK_ROWS, pick, workName, type Discipline, type Lang, type WorkCard} from './content';
import {Chevron} from './chevron';
import type {ModalContent, OpenModalHandler} from './detail-modal';
import styles from './portfolio.module.css';

/** Cards drawn on each side of the centre card when a row has enough of them (five on the stage). */
const VISIBLE = 2;

/** A drag or swipe this far (px) moves the row one card; a shorter one is a click. */
const SWIPE = 40;
/** A sideways trackpad swipe this long (summed wheel deltaX, px) moves the row one card. */
const WHEEL_SWIPE = 60;
/** Wheel events stop this long (ms) before the next trackpad swipe counts: the momentum of one swipe is not a second. */
const WHEEL_GESTURE_GAP = 200;

/** A work's dialog: its photo, and beside it what it is, where, how large and what was done (owner, 13.12.2026). */
export function workDialog(card: WorkCard, row: string): ModalContent {
  const facts: Array<NonNullable<ModalContent['facts']>[number]> = [{label: WORK_FACTS.object, value: card.object}];
  if (card.place) facts.push({label: WORK_FACTS.place, value: card.place});
  if (card.area !== undefined) facts.push({label: WORK_FACTS.area, value: STATS_COPY.area(card.area)});
  if (card.disciplines.length > 0) {
    const scope = (lang: Lang) =>
      card.disciplines.map((discipline) => `${DISCIPLINES[discipline].code} — ${DISCIPLINES[discipline].title[lang]}`).join('\n');
    facts.push({label: WORK_FACTS.scope, value: {ka: scope('ka'), en: scope('en')}});
  }
  return {
    kicker: `${card.year} · ${row}`,
    title: workName(card),
    text: card.text,
    images: [card.image],
    facts,
    credit: card.image.credit
  };
}

function Disciplines({disciplines, lang}: {disciplines: readonly Discipline[]; lang: Lang}) {
  if (disciplines.length === 0) return null;
  return (
    <span className={styles.workDisciplines}>
      {disciplines.map((discipline) => (
        <span key={discipline} className={styles.workDiscipline} title={pick(DISCIPLINES[discipline].title, lang)}>
          {DISCIPLINES[discipline].code}
        </span>
      ))}
    </span>
  );
}

/** A card this many places from the centre is still in the DOM (off the stage), so a move of up to two places
 *  glides in a card that was already there instead of popping one in. */
const KEEP = 5;

/**
 * One row of works (owner, 13.12.2026): five cards, the current one in the centre. Each card is a photo with the
 * work's name and year under it and what it involved (mechanical / electrical) in its corner.
 *
 * „რომ დავაჭერ უაზროდ დახტის, არადა მარცხნივ ან მარჯვნივ უნდა გადავიდეს ნელა, ანიმაციურად“: the row moves by
 * cards. `position` is an unbounded card count; every card element is keyed by its place on that endless strip
 * and is translated by its distance from the centre, so a move glides the same elements sideways (CSS transition),
 * and the card that was clicked is the one that slides into the centre. Elements more than two places out sit
 * beyond the stage's clipped edge; the ones that fall off the far end are unmounted and new ones are mounted
 * there, out of sight, so the strip never visibly wraps. The centre card opens the detail dialog; a side card,
 * the arrows, the dots, a mouse drag, a finger swipe and a sideways trackpad swipe move the row.
 */
function WorkRow({
  id,
  row,
  rowCount,
  title,
  cards,
  lang,
  onOpenModal
}: {
  /** the row's anchor, for the „მიმართულებები“ menu: works-design, works-manufacturing … */
  id: string;
  row: number;
  rowCount: number;
  title: string;
  cards: readonly WorkCard[];
  lang: Lang;
  onOpenModal: OpenModalHandler;
}) {
  const [position, setPosition] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{x: number; pointer: number} | null>(null);
  const dragged = useRef(false);

  const count = cards.length;
  const wrap = (place: number) => ((place % count) + count) % count;
  const current = wrap(position);
  // a row of fewer than five works shows each of them once: three cards for three or four works, one for two
  const visible = Math.min(VISIBLE, Math.floor((count - 1) / 2));
  const step = (delta: number) => setPosition((value) => value + delta);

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
      setPosition((value) => value + (travel > 0 ? 1 : -1));
      spent = true;
    };
    stage.addEventListener('wheel', onWheel, {passive: false});
    return () => {
      stage.removeEventListener('wheel', onWheel);
      window.clearTimeout(quiet);
    };
  }, []);

  const places = Array.from({length: 2 * KEEP + 1}, (_, index) => position - KEEP + index);

  return (
    <section className={clsx(styles.expertiseSection, styles.expertiseRow)} aria-label={title} id={id}>
      <div className={styles.directionContext}>
        {String(row + 1).padStart(2, '0')} / {String(rowCount).padStart(2, '0')} · {title}{' '}
        {/* owner, 13.12.2026: „აქ დააწერე, რამდენი აქტივობაა“ */}
        <span className={styles.rowCount}>{pick(EXPERTISE_COPY.activities(count), lang)}</span>
      </div>
      <div className={styles.expertiseCarousel}>
        <button type="button" className={styles.expertiseNav} aria-label={pick(EXPERTISE_COPY.prevSlide, lang)} onClick={() => step(-1)}>
          <Chevron direction="left" />
        </button>
        <div
          ref={stageRef}
          className={styles.workStage}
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
          {places.map((place) => {
            const offset = place - position;
            const card = cards[wrap(place)];
            const centred = offset === 0;
            // off the stage (or hidden, in a short row): not reachable by Tab and not announced
            const away = Math.abs(offset) > visible;
            return (
              <button
                key={place}
                type="button"
                className={clsx(styles.workCard, centred && styles.centered)}
                style={{'--offset': offset} as CSSProperties}
                inert={away}
                aria-hidden={away || undefined}
                data-testid={centred ? 'expertise-centre-card' : undefined}
                onClick={(event) => {
                  if (!centred) {
                    // the clicked card itself glides to the centre and keeps focus
                    step(offset);
                    return;
                  }
                  // the dialog browses the whole row, starting at this work
                  const gallery = cards.map((work) => workDialog(work, title));
                  onOpenModal(gallery[wrap(place)], event.currentTarget, gallery);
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
                  <strong>{pick(workName(card), lang)}</strong>
                  <span className={styles.workYear}>{card.year}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" className={styles.expertiseNav} aria-label={pick(EXPERTISE_COPY.nextSlide, lang)} onClick={() => step(1)}>
          <Chevron direction="right" />
        </button>
      </div>
      <div className={styles.expertiseDots}>
        {cards.map((_, index) => (
          <button
            key={index}
            type="button"
            className={clsx(styles.expertiseDot, index === current && styles.active)}
            aria-label={`${index + 1} / ${count}`}
            aria-current={index === current ? 'true' : undefined}
            onClick={() => {
              // the shorter way round: in a row of five, a dot moves the row at most two cards
              const ahead = wrap(index - current);
              step(ahead > count / 2 ? ahead - count : ahead);
            }}
          />
        ))}
      </div>
    </section>
  );
}

/** The stacked rows, carrying `id="expertise"` — the target of the "directions" nav link. */
export function ExpertiseRows({lang, onOpenModal}: {lang: Lang; onOpenModal: OpenModalHandler}) {
  // a row with no works is not drawn at all (owner, 27.11.2026: nothing empty or placeholder-like on screen)
  const rows = WORK_ROWS.filter(({cards}) => cards.length > 0);
  return (
    <div className={styles.fiveRows} id="expertise">
      {rows.map(({key, title, cards}, row) => (
        <WorkRow
          key={key}
          id={`works-${key}`}
          row={row}
          rowCount={rows.length}
          title={pick(title, lang)}
          cards={cards}
          lang={lang}
          onOpenModal={onOpenModal}
        />
      ))}
    </div>
  );
}
