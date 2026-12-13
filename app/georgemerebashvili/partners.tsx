import clsx from 'clsx';
import {PARTNERS, PARTNERS_COPY, pick, type Lang} from './content';
import styles from './portfolio.module.css';

/**
 * The international companies the owner has worked with (owner, 13.12.2026: „უცხოელებთან კოლაბორაცია“ —
 * „unstudio, tetratech, molinouxstudio, tuv sud“). A card: the name set as a wordmark (no logo files yet), the
 * country and what the company does, and what was done together when it is known. With none it renders nothing.
 */
export function Partners({lang}: {lang: Lang}) {
  if (PARTNERS.length === 0) return null;

  return (
    <section className={clsx(styles.lower, styles.white)} id="partners">
      <h2 className={styles.sectionHeading}>{pick(PARTNERS_COPY.heading, lang)}</h2>
      <ul className={styles.partnerGrid}>
        {PARTNERS.map((partner) => {
          const about = [partner.country && pick(partner.country, lang), partner.field && pick(partner.field, lang)]
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={partner.name} className={styles.partnerCard}>
              <strong lang="en">{partner.name}</strong>
              {about && <span>{about}</span>}
              {partner.project && <p>{pick(partner.project, lang)}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
