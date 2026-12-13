import {
  Award,
  Building2,
  ClipboardCheck,
  Cpu,
  DraftingCompass,
  Factory,
  Handshake,
  HardHat,
  House,
  Lightbulb,
  Users,
  Wrench,
  type LucideIcon
} from 'lucide-react';
import type {CSSProperties} from 'react';
import {OWNER_FIGURES, STATS_COPY, WORK_ROWS, pick, summarizeWorks, type Bilingual, type Lang} from './content';
import styles from './portfolio.module.css';

/**
 * `counted`: added up from the works on the page (its tile says so on hover); otherwise the owner's own figure.
 * `wide`: on a wide screen and a phone the tile spans both columns: when the figures are an odd number, two columns
 * leave one over, so the first heads the grid on a row of its own (portfolio.module.css).
 */
type Stat = {icon: LucideIcon; value: Bilingual; label: Bilingual; counted?: true; wide?: true};

/**
 * The figures the works add up to, then the owner's own (OWNER_FIGURES); a counted figure with nothing behind it (no
 * area entered, no work in a row) is left out.
 */
function figures(thisYear: number): {stats: Stat[]; works: number} {
  const summary = summarizeWorks(WORK_ROWS);
  const stats: Stat[] = [];
  const count = (value: number | string) => ({ka: String(value), en: String(value)});
  const counted = (icon: LucideIcon, value: Bilingual, label: Bilingual) => stats.push({icon, value, label, counted: true});
  // owner, 13.12.2026: „ობიექტი 19 რომ წერია, იყოს 19 კომერციული ობიექტი და 12 კერძო“ — side by side on the top row
  if (summary.commercialObjects > 0) counted(Building2, count(summary.commercialObjects), STATS_COPY.commercialObjects);
  if (summary.privateObjects > 0) counted(House, count(summary.privateObjects), STATS_COPY.privateObjects);
  if (summary.designArea > 0) counted(DraftingCompass, STATS_COPY.area(summary.designArea), STATS_COPY.designArea);
  if (summary.installationArea > 0) counted(Wrench, STATS_COPY.area(summary.installationArea), STATS_COPY.installationArea);
  if (summary.supervisionArea > 0) counted(ClipboardCheck, STATS_COPY.area(summary.supervisionArea), STATS_COPY.supervisionArea);
  // years counted the way people say them: since 2018 is "8 years" in 2026
  if (summary.engineeringSince !== undefined)
    counted(HardHat, STATS_COPY.years(thisYear - summary.engineeringSince), STATS_COPY.engineeringYears);
  if (summary.manufacturingSince !== undefined)
    counted(Factory, STATS_COPY.years(thisYear - summary.manufacturingSince), STATS_COPY.manufacturingYears);
  stats.push(
    {icon: Cpu, value: STATS_COPY.years(thisYear - OWNER_FIGURES.automationSince), label: STATS_COPY.automationYears},
    {icon: Lightbulb, value: count(OWNER_FIGURES.inventions), label: STATS_COPY.inventions},
    {icon: Award, value: count(OWNER_FIGURES.internationalAwards), label: STATS_COPY.internationalAwards},
    {icon: Handshake, value: count(OWNER_FIGURES.partners), label: STATS_COPY.partners},
    {icon: Users, value: count(OWNER_FIGURES.employees), label: STATS_COPY.employees}
  );
  if (stats.length % 2 === 1) stats[0] = {...stats[0], wide: true};
  return {stats, works: summary.works};
}

/**
 * The career in numbers, in the hero (owner, 13.12.2026: first „სტატისტიკა ხომ არ გამოვიტანოთ … კუბიკებით“, then
 * „ზემოთ გაანაწილე სტატისტიკა“ and „გაადიდე და დაუმატე“). On a wide screen the tiles fill the room beside the text,
 * two across; below that they are one row under the company cards that scrolls sideways (portfolio.module.css). The
 * counted figures are added up from the works on the page (summarizeWorks), so they move with them; the owner's own
 * come after them (OWNER_FIGURES).
 */
export function CareerStats({lang}: {lang: Lang}) {
  const {stats, works} = figures(new Date().getFullYear());

  return (
    <ul className={styles.heroStats} aria-label={pick(STATS_COPY.heading, lang)} data-testid="hero-stats">
      {stats.map(({icon: Icon, value, label, counted, wide}, index) => (
        <li
          key={label.en}
          style={{'--i': index} as CSSProperties}
          title={counted && pick(STATS_COPY.source(works), lang)}
          data-counted={counted && ''}
          data-wide={wide && ''}
        >
          <Icon className={styles.heroStatIcon} size={16} strokeWidth={2.2} aria-hidden="true" />
          {/* the years are counted from today, so on New Year's night the server and the visitor can be a year apart */}
          <strong suppressHydrationWarning>{pick(value, lang)}</strong>
          <span>{pick(label, lang)}</span>
        </li>
      ))}
    </ul>
  );
}
