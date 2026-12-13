import styles from './portfolio.module.css';

/**
 * The arrow of the round prev/next buttons, drawn as a path whose box (stroke included) is centred in its
 * 16px square, so it sits in the middle of the circle. The ‹ › characters it replaces were placed by the
 * font's metrics and sat 4px below the centre (owner, 13.12.2026: „ეს იკონი ასიმეტრიულია“).
 */
export function Chevron({direction}: {direction: 'left' | 'right'}) {
  return (
    <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d={direction === 'left' ? 'M10.5 3 5.5 8l5 5' : 'M5.5 3l5 5-5 5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
