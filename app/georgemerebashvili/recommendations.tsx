'use client';

import clsx from 'clsx';
import {Quote} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {RECOMMENDATIONS, RECOMMENDATIONS_COPY, pick, type Lang} from './content';
import {smoothBehavior} from './motion';
import styles from './portfolio.module.css';

/** The distance (px) from one card's start to the next one's: its width plus the row's gap. */
const stepOf = (strip: HTMLElement) => {
  const first = strip.firstElementChild;
  if (!first) return 0;
  return first.getBoundingClientRect().width + parseFloat(getComputedStyle(strip).columnGap || '0');
};

/**
 * What the people the owner worked with say (owner, 13.12.2026: „აქ ჩაამატე რეკომენდატორები“, under the works' last
 * row, before Sazeo; then dots drawn under them and „რეკომენდაციებიც ბევრი რომ იყოს“). A row of cards, three on a
 * wide screen and one on a phone, that a swipe, the trackpad or the dots under it move through. There is one dot per
 * place the row can stop at (eight cards, three in view: six dots); they are drawn once the row is measured, in the
 * browser. A card is signed by the recommender's name, or by the role when no name may be shown, then the role,
 * the organisation and the year. With none it renders nothing (the nav link goes with it).
 */
export function Recommendations({lang}: {lang: Lang}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({positions: 1, active: 0});

  const measure = useCallback(() => {
    const strip = stripRef.current;
    const step = strip ? stepOf(strip) : 0;
    if (!strip || step === 0) return;
    const gap = parseFloat(getComputedStyle(strip).columnGap || '0');
    const inView = Math.max(1, Math.round((strip.clientWidth + gap) / step));
    const positions = Math.max(1, RECOMMENDATIONS.length - inView + 1);
    const active = Math.min(positions - 1, Math.round(strip.scrollLeft / step));
    setView((old) => (old.positions === positions && old.active === active ? old : {positions, active}));
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    strip.addEventListener('scroll', measure, {passive: true});
    return () => {
      observer.disconnect();
      strip.removeEventListener('scroll', measure);
    };
  }, [measure]);

  const goTo = (position: number) => {
    const strip = stripRef.current;
    if (strip) strip.scrollTo({left: position * stepOf(strip), behavior: smoothBehavior()});
  };

  if (RECOMMENDATIONS.length === 0) return null;
  const heading = pick(RECOMMENDATIONS_COPY.heading, lang);

  return (
    <section className={clsx(styles.lower, styles.recommendations)} id="recommendations">
      <h2 className={styles.sectionHeading}>{heading}</h2>
      {/* a scrolling region a keyboard can reach and move with the arrow keys */}
      <div ref={stripRef} className={styles.recommendationStrip} role="region" aria-label={heading} tabIndex={0} data-strip>
        {RECOMMENDATIONS.map((item) => {
          const signature = pick(item.name ?? item.role, lang);
          const from = [item.name && pick(item.role, lang), pick(item.organisation, lang), item.year]
            .filter(Boolean)
            .join(' · ');
          return (
            <figure key={item.quote.en} className={styles.recommendation} data-item>
              <Quote className={styles.recommendationMark} size={24} strokeWidth={2.2} aria-hidden="true" />
              <blockquote>
                <p>{pick(item.quote, lang)}</p>
              </blockquote>
              <figcaption>
                <strong>{signature}</strong>
                <span>{from}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
      {view.positions > 1 && (
        <div className={styles.recommendationDots} role="group" aria-label={pick(RECOMMENDATIONS_COPY.positions, lang)}>
          {Array.from({length: view.positions}, (_, position) => (
            <button
              key={position}
              type="button"
              aria-label={`${position + 1} / ${view.positions}`}
              aria-current={position === view.active ? 'true' : undefined}
              onClick={() => goTo(position)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
