'use client';

import clsx from 'clsx';
import Image from 'next/image';
import {Fragment, useCallback, useEffect, useRef, useState} from 'react';
import {useTheme} from '@/components/theme-provider';
import {
  AWARD_ITEMS,
  AWARDS,
  BRAND,
  COMPANIES,
  CONTACT,
  DEFAULT_YEAR,
  FOOTER,
  HERO,
  NAV_ARIA_LABEL,
  NAV_LINKS,
  SAZEO,
  THEME_BUTTON_LABEL,
  TIMELINE_COPY,
  pick,
  resolveText,
  type Lang
} from './content';
import {DetailModal, type ModalContent, type OpenModal, type OpenModalHandler} from './detail-modal';
import {CareerStats} from './career-stats';
import {ExpertiseRows} from './expertise-rows';
import {notoSansGeorgian} from './font';
import {Gallery} from './gallery';
import {smoothBehavior} from './motion';
import styles from './portfolio.module.css';
import {Partners} from './partners';
import {Recommendations} from './recommendations';
import {StoryCard} from './story-card';
import {TopObjects} from './top-objects';
import {YearStrip} from './year-strip';

/**
 * The owner's portfolio design as one interactive page. The first render (server and client) is the
 * Georgian page, or English when the site's own locale is `en` (decided in page.tsx); the ka/EN
 * toggle then switches every string. ☀ / ☾ drives the site-wide theme, so the site and this page
 * never disagree (portfolio.module.css keys its dark palette off `html.dark`).
 */
export function Portfolio({initialLang}: {initialLang: Lang}) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [modal, setModal] = useState<OpenModal | null>(null);
  const {toggleTheme} = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const timelineUpperRef = useRef<HTMLDivElement>(null);

  const openModal = useCallback<OpenModalHandler>((content: ModalContent, trigger: HTMLElement, gallery?: readonly ModalContent[]) => {
    setModal({content, trigger, gallery});
  }, []);
  const closeModal = useCallback(() => setModal(null), []);

  // <html lang> follows the page language while it is on screen (the design set it from the toggle).
  useEffect(() => {
    const html = document.documentElement;
    const previous = html.lang;
    html.lang = lang;
    return () => {
      html.lang = previous;
    };
  }, [lang]);

  // The design's `html{scroll-behavior:smooth;scroll-padding-top:64px}`, scoped to this page's lifetime
  // (and not smooth for visitors who asked for reduced motion). `data-scroll-behavior="smooth"` is
  // Next's own opt-in to switch smooth scrolling off while it changes route, so leaving this page
  // (or arriving from one) jumps to the top instead of animating there.
  useEffect(() => {
    const html = document.documentElement;
    const before = {
      behavior: html.style.scrollBehavior,
      padding: html.style.scrollPaddingTop,
      flag: html.dataset.scrollBehavior
    };
    const smooth = smoothBehavior() === 'smooth';
    html.style.scrollBehavior = smooth ? 'smooth' : 'auto';
    html.style.scrollPaddingTop = '64px';
    if (smooth) html.dataset.scrollBehavior = 'smooth';
    return () => {
      html.style.scrollBehavior = before.behavior;
      html.style.scrollPaddingTop = before.padding;
      if (before.flag === undefined) delete html.dataset.scrollBehavior;
      else html.dataset.scrollBehavior = before.flag;
    };
  }, []);

  // The year strip stays under the header while the timeline is read (owner, 13.12.2026); CSS does the
  // pinning (position: sticky). Two things CSS cannot know are measured here: the header's real height
  // (it wraps to two lines on a phone), which is where the strip pins, and whether it is pinned right now,
  // which is when it gets its full-width background and shadow. On a phone only the strip itself pins
  // (its title row is display: contents there); on wider screens the whole title + strip row does.
  useEffect(() => {
    const root = rootRef.current;
    const header = headerRef.current;
    const upper = timelineUpperRef.current;
    const strip = upper?.lastElementChild;
    if (!root || !header || !upper || !(strip instanceof HTMLElement)) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const pinnable = getComputedStyle(upper).display === 'contents' ? strip : upper;
      const top = header.getBoundingClientRect().height;
      root.style.setProperty('--top-h', `${top}px`);
      root.style.setProperty('--pin-h', `${pinnable.getBoundingClientRect().height}px`);
      (pinnable === upper ? strip : upper).removeAttribute('data-pinned');
      pinnable.toggleAttribute('data-pinned', pinnable.getBoundingClientRect().top <= top + 0.5);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const sizes = new ResizeObserver(schedule);
    for (const element of [header, upper, strip]) sizes.observe(element);
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div ref={rootRef} className={clsx(styles.root, notoSansGeorgian.variable)}>
      <header ref={headerRef} className={styles.top}>
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true" />
          <span>{pick(BRAND, lang)}</span>
        </div>
        <nav aria-label={pick(NAV_ARIA_LABEL, lang)}>
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {resolveText(link.label, lang)}
            </a>
          ))}
        </nav>
        <div className={styles.headActions}>
          <button
            type="button"
            aria-label={pick(THEME_BUTTON_LABEL, lang)}
            title={pick(THEME_BUTTON_LABEL, lang)}
            onClick={toggleTheme}
          >
            ☀ / ☾
          </button>
          <button
            type="button"
            className={clsx(lang === 'ka' && styles.active)}
            aria-pressed={lang === 'ka'}
            onClick={() => setLang('ka')}
          >
            ქარ
          </button>
          <button
            type="button"
            className={clsx(lang === 'en' && styles.active)}
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            EN
          </button>
        </div>
      </header>

      <main id="main-content">
        <section className={styles.hero} id="home">
          <div className={styles.heroPicture}>
            <Image
              src="/georgemerebashvili/portrait.webp"
              alt={HERO.portraitAlt}
              fill
              preload
              fetchPriority="high"
              sizes="(max-width: 700px) 100vw, 42vw"
            />
          </div>
          <div className={styles.heroCopy}>
            <h1>
              {HERO.nameLines[lang].map((line, index) => (
                <Fragment key={line}>
                  {index > 0 && <br />}
                  {line}
                </Fragment>
              ))}
            </h1>
            <p className={styles.heroSubtitle}>{pick(HERO.subtitle, lang)}</p>
            <div className={styles.orangeLine} />
            <h2>{pick(HERO.headline, lang)}</h2>
            <p className={styles.futureStatement}>{pick(HERO.future, lang)}</p>
            <button
              type="button"
              className={styles.cta}
              onClick={() => document.getElementById('timeline')?.scrollIntoView({behavior: smoothBehavior()})}
            >
              <span aria-hidden="true">▶</span>
              <span>{pick(HERO.cta, lang)}</span>
            </button>
            <div className={styles.companyGroup} role="group" aria-label={pick(HERO.companiesAriaLabel, lang)}>
              <div className={styles.companyTitle}>{pick(HERO.companiesTitle, lang)}</div>
              <div className={styles.companyCards}>
                {COMPANIES.map((company) => (
                  <div
                    key={company.name}
                    className={styles.companyCard}
                    title={company.note && pick(company.note, lang)}
                  >
                    <div className={styles.companyThumb}>
                      {company.logo ? (
                        <Image
                          src={company.logo.image.src}
                          width={company.logo.image.width}
                          height={company.logo.image.height}
                          alt={pick(company.logo.alt, lang)}
                          unoptimized
                        />
                      ) : (
                        // no logo file yet: the name, set as a wordmark (it is not repeated to a screen reader)
                        <span className={styles.companyWordmark} aria-hidden="true">
                          {company.name}
                        </span>
                      )}
                    </div>
                    <span className={styles.companyMonogram}>{company.monogram}</span>
                    <strong>{company.name}</strong>
                  </div>
                ))}
              </div>
            </div>
            <CareerStats lang={lang} />
          </div>
        </section>

        <section className={styles.timeline} id="timeline">
          <div ref={timelineUpperRef} className={styles.timelineUpper}>
            <div className={styles.timelineTitle}>
              {/* shown only while this row is pinned (owner, 13.12.2026): the hero's portrait, small, beside the title */}
              <span className={styles.pinnedPortrait} aria-hidden="true">
                <Image src="/georgemerebashvili/portrait.webp" alt="" width={1148} height={1371} sizes="112px" />
              </span>
              <h2>{pick(TIMELINE_COPY.title, lang)}</h2>
              <div className={styles.orangeLine} />
            </div>
            <YearStrip year={year} lang={lang} onChange={setYear} />
          </div>
          {/* right under the strip: a year's story must appear where the year was picked, not below five carousels */}
          <StoryCard year={year} lang={lang} onOpenModal={openModal} />
          <p className={styles.timelineHelp}>{pick(TIMELINE_COPY.help, lang)}</p>
          <ExpertiseRows lang={lang} onOpenModal={openModal} />
        </section>

        <Recommendations lang={lang} />

        <section className={styles.sazeo} id="sazeo">
          <div className={styles.sazeoLogo}>
            <span className={styles.slash} />
            Sazeo
          </div>
          <div className={styles.sazeoFacts}>
            {SAZEO.facts.map((fact) => (
              <div key={fact.mark}>
                {fact.mark} <span>{pick(fact.text, lang)}</span>
              </div>
            ))}
          </div>
          <div className={styles.sazeoHighlights}>
            {SAZEO.highlights.map((highlight) => (
              <div key={highlight.en}>{pick(highlight, lang)}</div>
            ))}
          </div>
          <Image
            className={styles.sazeoMark}
            src={SAZEO.image.src}
            width={SAZEO.image.width}
            height={SAZEO.image.height}
            alt={pick(SAZEO.imageAlt, lang)}
            unoptimized
          />
        </section>

        <TopObjects lang={lang} onOpenModal={openModal} />

        <Partners lang={lang} />

        <Gallery lang={lang} onOpenModal={openModal} />

        {/* no verified awards yet: no section (and no nav link, see NAV_LINKS) */}
        {AWARD_ITEMS.length > 0 && (
          <section className={clsx(styles.lower, styles.white)} id="awards">
            <h2 className={styles.sectionHeading}>{pick(AWARDS.heading, lang)}</h2>
            <div className={styles.awardGrid}>
              {AWARD_ITEMS.map((card) => (
                <div key={card.title.en} className={styles.awardCard}>
                  <strong>{pick(card.title, lang)}</strong>
                  <p>{pick(card.text, lang)}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={styles.contact} id="contact">
          <h2>{pick(CONTACT.heading, lang)}</h2>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </section>
      </main>

      <footer>{pick(FOOTER, lang)}</footer>

      {modal && (
        <DetailModal content={modal.content} trigger={modal.trigger} gallery={modal.gallery} lang={lang} onClose={closeModal} />
      )}
    </div>
  );
}
