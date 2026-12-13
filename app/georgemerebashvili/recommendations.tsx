import clsx from 'clsx';
import {Quote} from 'lucide-react';
import {RECOMMENDATIONS, RECOMMENDATIONS_COPY, pick, type Lang} from './content';
import styles from './portfolio.module.css';

/**
 * What the people the owner worked with say (owner, 13.12.2026: „აქ ჩაამატე რეკომენდატორები“, under the works'
 * last row, before Sazeo). A card is signed by the recommender's name, or by the role when no name may be shown,
 * then the role, the organisation and the year. With none it renders nothing (the nav link goes with it).
 */
export function Recommendations({lang}: {lang: Lang}) {
  if (RECOMMENDATIONS.length === 0) return null;

  return (
    <section className={clsx(styles.lower, styles.recommendations)} id="recommendations">
      <h2 className={styles.sectionHeading}>{pick(RECOMMENDATIONS_COPY.heading, lang)}</h2>
      <div className={styles.recommendationGrid}>
        {RECOMMENDATIONS.map((item) => {
          const signature = pick(item.name ?? item.role, lang);
          const from = [item.name && pick(item.role, lang), pick(item.organisation, lang), item.year]
            .filter(Boolean)
            .join(' · ');
          return (
            <figure key={item.quote.en} className={styles.recommendation}>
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
    </section>
  );
}
