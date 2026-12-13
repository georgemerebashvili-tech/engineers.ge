import {Building2, ClipboardCheck, DraftingCompass, Factory, HardHat, Wrench, type LucideIcon} from 'lucide-react';
import type {CSSProperties} from 'react';
import {STATS_COPY, WORK_ROWS, pick, summarizeWorks, type Bilingual, type Lang} from './content';
import styles from './portfolio.module.css';

type Stat = {icon: LucideIcon; value: Bilingual; label: Bilingual};

/** The figures the works add up to; a figure with nothing behind it (no area entered, no work in a row) is left out. */
function figures(thisYear: number): {stats: Stat[]; works: number} {
  const summary = summarizeWorks(WORK_ROWS);
  const stats: Stat[] = [];
  const count = (value: number) => ({ka: String(value), en: String(value)});
  if (summary.objects > 0) stats.push({icon: Building2, value: count(summary.objects), label: STATS_COPY.objects});
  if (summary.designArea > 0) stats.push({icon: DraftingCompass, value: STATS_COPY.area(summary.designArea), label: STATS_COPY.designArea});
  if (summary.installationArea > 0)
    stats.push({icon: Wrench, value: STATS_COPY.area(summary.installationArea), label: STATS_COPY.installationArea});
  if (summary.supervisionArea > 0)
    stats.push({icon: ClipboardCheck, value: STATS_COPY.area(summary.supervisionArea), label: STATS_COPY.supervisionArea});
  // years counted the way people say them: since 2018 is "8 years" in 2026
  if (summary.engineeringSince !== undefined)
    stats.push({icon: HardHat, value: STATS_COPY.years(thisYear - summary.engineeringSince), label: STATS_COPY.engineeringYears});
  if (summary.manufacturingSince !== undefined)
    stats.push({icon: Factory, value: STATS_COPY.years(thisYear - summary.manufacturingSince), label: STATS_COPY.manufacturingYears});
  return {stats, works: summary.works};
}

/**
 * The career in numbers, in the hero under the company cards (owner, 13.12.2026: „სტატისტიკა ხომ არ გამოვიტანოთ …
 * ქვედა ზოლში ეგ ციფრები, ზემოთ კომპანიები … კუბიკებით … alignment left“). Before that they sat behind an icon in
 * the menu. One row of small tiles from the left edge of the copy; the figures are added up from the works on the
 * page (summarizeWorks), never typed in, so they move with them. Where the row is wider than the screen it scrolls
 * sideways rather than wrap, because a second row would make the hero copy taller than the hero.
 */
export function CareerStats({lang}: {lang: Lang}) {
  const {stats, works} = figures(new Date().getFullYear());
  if (stats.length === 0) return null;

  return (
    <ul
      className={styles.heroStats}
      aria-label={pick(STATS_COPY.heading, lang)}
      title={pick(STATS_COPY.source(works), lang)}
      data-testid="hero-stats"
    >
      {stats.map(({icon: Icon, value, label}, index) => (
        <li key={label.en} style={{'--i': index} as CSSProperties}>
          <Icon className={styles.heroStatIcon} size={16} strokeWidth={2.2} aria-hidden="true" />
          {/* the years are counted from today, so on New Year's night the server and the visitor can be a year apart */}
          <strong suppressHydrationWarning>{pick(value, lang)}</strong>
          <span>{pick(label, lang)}</span>
        </li>
      ))}
    </ul>
  );
}
