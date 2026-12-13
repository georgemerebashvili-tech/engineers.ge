'use client';

import clsx from 'clsx';
import {TIMELINE_COPY, TOP_COPY, langOfText, pick, resolveText, yearRecord, type Lang} from './content';
import type {OpenModalHandler} from './detail-modal';
import styles from './portfolio.module.css';
import {topDialog} from './top-objects';

/**
 * The selected year's story: the big year, the kicker, the title, the text and the focus-area
 * buttons. What a year does not have is not drawn: no text, no paragraph; no focus areas, no panel
 * (a milestone year is its label and nothing else). Text is plain React text, never innerHTML. The
 * written years are Georgian-only in the design, so on the English page their text is marked lang="ka".
 * The top 10 buildings of the year (owner, 13.12.2026: „დროის გრაფიკში ჩასვი“) are buttons under „TOP 10“, each
 * opening the same viewer as its card in the TOP 10 section.
 */
export function StoryCard({year, lang, onOpenModal}: {year: number; lang: Lang; onOpenModal: OpenModalHandler}) {
  const record = yearRecord(year);
  const kicker = record.tag ? `${year} / ${record.tag}` : String(year);
  const directions = Object.entries(record.directions);
  const objects = record.objects;
  const title = resolveText(record.title, lang);
  const text = resolveText(record.text, lang);

  return (
    <div className={styles.storyPanel} id="storyCard" aria-live="polite">
      <div className={styles.storyVisual}>
        <strong>{year}</strong>
      </div>
      <div className={clsx(styles.storyContent, directions.length === 0 && objects.length === 0 && styles.storyContentSolo)}>
        <div className={styles.storyDescription}>
          <span className={styles.storyKicker}>{kicker}</span>
          <h3 data-testid="story-title" lang={langOfText(title, lang)}>
            {title}
          </h3>
          {text && <p lang={langOfText(text, lang)}>{text}</p>}
        </div>
        {(directions.length > 0 || objects.length > 0) && (
          <div className={styles.directionPanel}>
            {directions.length > 0 && (
              <>
                <h4>{pick(TIMELINE_COPY.directionsHeading, lang)}</h4>
                <div className={styles.directionTags}>
                  {directions.map(([name, direction]) => (
                    <button
                      key={name}
                      type="button"
                      lang={langOfText(name, lang)}
                      onClick={(event) =>
                        onOpenModal(
                          {kicker, title: name, text: direction.text, images: direction.photos},
                          event.currentTarget
                        )
                      }
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </>
            )}
            {objects.length > 0 && (
              <>
                <h4>{pick(TOP_COPY.heading, lang)}</h4>
                <div className={styles.directionTags} data-testid="year-top-objects">
                  {objects.map((top) => (
                    <button key={top.name.en} type="button" onClick={(event) => onOpenModal(topDialog(top, lang), event.currentTarget)}>
                      {pick(top.name, lang)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
