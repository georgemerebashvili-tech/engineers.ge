import clsx from 'clsx';
import {Linkedin, Mail} from 'lucide-react';
import {CONTACT, pick, type Lang} from './content';
import styles from './portfolio.module.css';

/**
 * The e-mail and LinkedIn links (owner, 13.12.2026: „ლინკდინი და მეილი“ in the header, „აქ ლინკდინის იკონი დასვი და
 * ბმული“ in the contact): icons alone in the header, an icon beside the address in the contact section.
 */
export function ContactLinks({lang, withText = false}: {lang: Lang; withText?: boolean}) {
  // 20px in the header too (owner, 13.12.2026: „იკონები 30%-ით გაზარდე“ — they were 16px)
  const icon = {size: 20, strokeWidth: 2.2, 'aria-hidden': true} as const;
  return (
    <div className={clsx(styles.contactLinks, withText && styles.contactLinksText)} data-testid="contact-links">
      <a
        href={`mailto:${CONTACT.email}`}
        aria-label={withText ? undefined : `${pick(CONTACT.emailLabel, lang)}: ${CONTACT.email}`}
        title={withText ? undefined : CONTACT.email}
      >
        <Mail {...icon} />
        {withText && <span>{CONTACT.email}</span>}
      </a>
      <a
        href={CONTACT.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={withText ? undefined : 'LinkedIn'}
        title={withText ? undefined : 'LinkedIn'}
      >
        <Linkedin {...icon} />
        {withText && <span>LinkedIn</span>}
      </a>
    </div>
  );
}
