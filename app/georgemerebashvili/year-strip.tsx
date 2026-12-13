'use client';

import clsx from 'clsx';
import {useEffect, useRef, type CSSProperties, type ReactNode} from 'react';
import {
  DIRECTION_LINES,
  MILESTONES,
  TIMELINE_COPY,
  YEAR_VALUES,
  phaseLabel,
  phaseOf,
  pick,
  professionSince,
  type Lang,
  type MilestoneIcon
} from './content';
import {smoothBehavior} from './motion';
import {Chevron} from './chevron';
import styles from './portfolio.module.css';

const GLYPHS: Record<MilestoneIcon, ReactNode> = {
  baby: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9h.01M15 9h.01M9 15c1.8 2 4.2 2 6 0" />
      <path d="M11 3c0-2 3-2 3 0" />
    </>
  ),
  school: (
    <>
      <path d="M3 21V9l9-6 9 6v12H3Z" />
      <path d="M9 21v-7h6v7M7 10h.01M17 10h.01" />
    </>
  ),
  graduation: (
    <>
      <path d="m2 10 10-5 10 5-10 5-10-5Z" />
      <path d="M6 12v5c4 3 8 3 12 0v-5M22 10v7" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13c6 4 12 4 18 0M12 13v3" />
    </>
  )
};

/** A three-rung ladder: growth, against every step of the staircase (owner: „როგორც ზრდა, 2-3 საფეხურიანი“). */
function Ladder() {
  return (
    <svg width="9" height="11" viewBox="0 0 9 11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <path d="M1.5 .7v9.6M7.5 .7v9.6M1.5 3h6M1.5 5.5h6M1.5 8h6" />
    </svg>
  );
}

function Glyph({icon}: {icon: MilestoneIcon}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {GLYPHS[icon]}
    </svg>
  );
}

/**
 * The year ruler: prev/next buttons, arrow keys while focus is inside it, swipe, milestone icons,
 * and the selected year centred in view.
 */
export function YearStrip({year, lang, onChange}: {year: number; lang: Lang; onChange: (year: number) => void}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const centredOnce = useRef(false);
  const touchStartX = useRef<number | null>(null);
  // The design rebuilt the whole strip on every change, which dropped keyboard focus; here the
  // focus follows the selection when the change came from an arrow key.
  const followWithFocus = useRef(false);

  const move = (delta: number) => {
    const index = YEAR_VALUES.indexOf(year);
    const next = Math.min(YEAR_VALUES.length - 1, Math.max(0, index + delta));
    onChange(YEAR_VALUES[next]);
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    const chosen = viewport?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!viewport || !chosen) return;
    viewport.scrollTo({
      left: chosen.offsetLeft - viewport.clientWidth / 2 + chosen.offsetWidth / 2,
      // the first centring is a placement, not an animation
      behavior: centredOnce.current ? smoothBehavior() : 'instant'
    });
    centredOnce.current = true;
    if (followWithFocus.current) {
      followWithFocus.current = false;
      chosen.focus({preventScroll: true});
    }
  }, [year]);

  return (
    <div
      className={styles.yearNavigation}
      role="group"
      aria-label={pick(TIMELINE_COPY.yearsAriaLabel, lang)}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const target = YEAR_VALUES.indexOf(year) + delta;
        if (target < 0 || target >= YEAR_VALUES.length) return;
        followWithFocus.current = viewportRef.current?.contains(event.target as Node) ?? false;
        move(delta);
      }}
    >
      <button type="button" className={styles.yearSide} aria-label={pick(TIMELINE_COPY.prevYear, lang)} onClick={() => move(-1)}>
        <Chevron direction="left" />
      </button>
      <div
        ref={viewportRef}
        className={styles.yearViewport}
        id="yearViewport"
        onTouchStart={(event) => {
          touchStartX.current = event.changedTouches[0].screenX;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const delta = event.changedTouches[0].screenX - touchStartX.current;
          if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div className={styles.years} id="years">
          {YEAR_VALUES.map((value, index) => {
            // the colored line of the life phase the year is in: one piece per year, joined across the gaps; the phase's
            // name is written where it starts (content.ts, LIFE_PHASES)
            const phase = phaseOf(value);
            const previous = index > 0 ? phaseOf(YEAR_VALUES[index - 1]) : undefined;
            const next = index < YEAR_VALUES.length - 1 ? phaseOf(YEAR_VALUES[index + 1]) : undefined;
            return (
              <button
                key={value}
                type="button"
                className={clsx(styles.yearItem, value === year && styles.current)}
                aria-pressed={value === year}
                onClick={() => onChange(value)}
              >
                {value}
                {phase && (
                  <span
                    className={styles.phaseBand}
                    data-phase={phase.key}
                    data-phase-end={next?.key === phase.key ? undefined : ''}
                    aria-hidden="true"
                  >
                    {previous?.key !== phase.key && (
                      // counted from today, so on New Year's night the server and the visitor can be a year apart
                      <span className={styles.phaseLabel} data-testid="phase-label" suppressHydrationWarning>
                        {phaseLabel(phase, lang, new Date().getFullYear(), professionSince())}
                      </span>
                    )}
                  </span>
                )}
                {DIRECTION_LINES.map((line, row) =>
                  // the staircase (content.ts, DIRECTION_LINES): a hatched step per direction from its first work's year
                  // to the end of the strip, stacked on the professional path's line, earliest at the bottom, so the
                  // top edge climbs a step each time a direction begins; its name stands inside the step, a ladder
                  // leans on it from outside
                  line.from <= value ? (
                    <span
                      key={line.key}
                      className={styles.stepLayer}
                      style={{'--row': row, '--k': index} as CSSProperties}
                      data-step={line.key}
                      data-step-start={line.from === value ? '' : undefined}
                      data-step-end={index === YEAR_VALUES.length - 1 ? '' : undefined}
                      aria-hidden="true"
                    />
                  ) : null
                )}
                {DIRECTION_LINES.map((line, row) =>
                  line.from === value ? (
                    // owner: „კიბე გარედან მიადგი“ — the ladder leans on the step's riser from outside, the name is inside
                    <span key={line.key} style={{'--row': row} as CSSProperties}>
                      <span className={styles.stepLadder} data-testid="step-ladder" aria-hidden="true">
                        <Ladder />
                      </span>
                      <span className={styles.stepLabel} data-testid="step-label" aria-hidden="true">
                        {pick(line.label, lang)}
                      </span>
                    </span>
                  ) : null
                )}
                {MILESTONES[value] && (
                  <span className={styles.milestoneIcons}>
                    {MILESTONES[value].map(({icon, label}) => (
                      <span
                        key={icon + label.en}
                        className={styles.milestonePill}
                        title={pick(label, lang)}
                        role="img"
                        aria-label={pick(label, lang)}
                      >
                        <Glyph icon={icon} />
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" className={styles.yearSide} aria-label={pick(TIMELINE_COPY.nextYear, lang)} onClick={() => move(1)}>
        <Chevron direction="right" />
      </button>
    </div>
  );
}
