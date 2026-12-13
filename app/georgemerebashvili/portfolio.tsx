'use client';

import clsx from 'clsx';
import Image from 'next/image';
import {Fragment, useCallback, useEffect, useRef, useState, type CSSProperties} from 'react';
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
  THEME_BUTTON_LABEL,
  TIMELINE_COPY,
  pick,
  professionSince,
  type Lang
} from './content';
import {DetailModal, type ModalContent, type OpenModal, type OpenModalHandler} from './detail-modal';
import {CareerStats} from './career-stats';
import {ContactLinks} from './contact-links';
import {ExpertiseRows} from './expertise-rows';
import {notoSansGeorgian} from './font';
import {Gallery} from './gallery';
import {HeroSlides} from './hero-slides';
import {smoothBehavior} from './motion';
import styles from './portfolio.module.css';
import {Partners} from './partners';
import {Recommendations} from './recommendations';
import {SectionMenu} from './section-menu';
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
  // the first year of his uploaded work: the hero's growth line and the strip's professional path count from it
  const professionStart = professionSince();
  // the hero's slide: 0 is its own text and figures (hero-slides.tsx)
  const [heroSlide, setHeroSlide] = useState(0);
  const [modal, setModal] = useState<OpenModal | null>(null);
  const {toggleTheme} = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const timelineUpperRef = useRef<HTMLDivElement>(null);
  const pinSpaceRef = useRef<HTMLDivElement>(null);
  // owner, 13.12.2026: the year row stays pinned over the whole page until the menu's „თაიმლაინი“ lets it go
  const [timelineHeld, setTimelineHeld] = useState(true);

  const openModal = useCallback<OpenModalHandler>((content: ModalContent, trigger: HTMLElement, gallery?: readonly ModalContent[]) => {
    setModal({content, trigger, gallery});
  }, []);
  const closeModal = useCallback(() => setModal(null), []);

  // A year picked in the row pinned over a later part of the page (owner, 13.12.2026: „სულ ჩანდეს“) shows its
  // story where the story is: the page goes back up until the story stands under the row as it does when the
  // timeline is read from its start. Picked while the story is below the row, nothing moves, as before.
  const pickYear = (value: number) => {
    setYear(value);
    const upper = timelineUpperRef.current;
    const space = pinSpaceRef.current;
    const story = upper?.parentElement?.querySelector(`.${styles.storyPanel}`);
    if (!upper || !space || !story) return;
    const pinnable = getComputedStyle(upper).display === 'contents' ? upper.lastElementChild! : upper;
    const row = pinnable.getBoundingClientRect();
    const box = story.getBoundingClientRect();
    if (box.top >= row.bottom) return;
    // held, the row's margin below it is its placeholder's
    const style = getComputedStyle(pinnable);
    const gap = parseFloat(space.style.marginBottom || style.marginBottom) || 0;
    window.scrollTo({top: window.scrollY + box.top - (parseFloat(style.top) + row.height + gap), behavior: smoothBehavior()});
  };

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
    const space = pinSpaceRef.current;
    const section = upper?.parentElement;
    const strip = upper?.lastElementChild;
    if (!root || !header || !upper || !space || !section || !(strip instanceof HTMLElement)) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const pinnable = getComputedStyle(upper).display === 'contents' ? strip : upper;
      const other = pinnable === upper ? strip : upper;
      const headerBox = header.getBoundingClientRect();
      root.style.setProperty('--top-h', `${headerBox.height}px`);
      // the section menu's bar, while unrolled under the header (section-menu.tsx), holds the pinned row below itself:
      // what it adds below the header's edge (it starts over the header's 1px border, so not its own height)
      const bar = header.querySelector('[role="group"][data-open]');
      root.style.setProperty('--bar-h', `${bar ? Math.max(0, bar.getBoundingClientRect().bottom - headerBox.bottom) : 0}px`);
      const box = pinnable.getBoundingClientRect();
      const style = getComputedStyle(pinnable);
      const free = section.hasAttribute('data-free');
      root.style.setProperty('--pin-h', `${box.height}px`);
      // what the row covers at the top of the page wherever it is read: the menu's scroll targets land under it
      root.style.setProperty('--hold-h', `${free ? 0 : box.height}px`);
      other.removeAttribute('data-pinned');
      other.removeAttribute('data-held');
      other.style.left = other.style.width = '';
      // owner, 13.12.2026: „სულ ჩანდეს“ — sticky keeps the row up only until the timeline ends. Near that end, while
      // sticky still holds it where it is, the row is held fixed in the same place instead (data-held) and a
      // placeholder of its size and margins keeps everything under it where it was; it goes back to sticky when the
      // page is scrolled up past the place it pinned at. `top` follows the bar's slide in both.
      const top = parseFloat(style.top);
      const wasHeld = pinnable.hasAttribute('data-held');
      // a held row has no margins of its own (a fixed `top` would count them): its placeholder keeps the flow's
      const margin = wasHeld ? {top: space.style.marginTop, bottom: space.style.marginBottom} : {top: style.marginTop, bottom: style.marginBottom};
      const natural = wasHeld ? space.getBoundingClientRect().top : box.top;
      const lastTop =
        section.getBoundingClientRect().bottom - parseFloat(getComputedStyle(section).paddingBottom) - parseFloat(margin.bottom) - box.height;
      const held = !free && natural <= top + 0.5 && lastTop < top + innerHeight;
      pinnable.toggleAttribute('data-held', held);
      space.style.cssText = held ? `display: block; height: ${box.height}px; margin: ${margin.top} 0 ${margin.bottom}` : '';
      const across = held ? (wasHeld ? space.getBoundingClientRect() : box) : null;
      pinnable.style.left = across ? `${across.left}px` : '';
      pinnable.style.width = across ? `${across.width}px` : '';
      // pinned = standing at its sticky offset; read from the computed `top`, which follows the slide when the bar
      // unrolls or rolls up, so the row keeps its background through the move
      pinnable.toggleAttribute('data-pinned', !free && pinnable.getBoundingClientRect().top <= parseFloat(getComputedStyle(pinnable).top) + 0.5);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const sizes = new ResizeObserver(schedule);
    for (const element of [header, upper, strip]) sizes.observe(element);
    // the bar unrolling or rolling up, and the end of the pinned row's slide that follows it
    const unrolled = new MutationObserver(schedule);
    unrolled.observe(header, {subtree: true, attributeFilter: ['data-open']});
    // and the menu's „თაიმლაინი“ letting the row go or pinning it again
    unrolled.observe(section, {attributeFilter: ['data-free']});
    upper.addEventListener('transitionend', schedule);
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      unrolled.disconnect();
      upper.removeEventListener('transitionend', schedule);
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
        <SectionMenu lang={lang} timelineHeld={timelineHeld} onTimeline={() => setTimelineHeld((held) => !held)} />
        <ContactLinks lang={lang} />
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
          <div className={styles.heroCopy} data-slide={heroSlide}>
            {/* owner, 13.12.2026: „ზემოთ გაანაწილე სტატისტიკა და კომპანიები ქვემოთ ჩამოწიე და მთელ სიგანეზე გაშალე
                სიმეტრიულად“ — the text, the figures beside it, the companies across the whole width under both; on the
                wide hero the logos stand in a column by the photo, the text centred over the figures (the CSS's 1440px
                block) */}
            <div className={styles.heroText}>
              <h1>
                {/* the space keeps the two words apart where the wide hero sets the name on one line (the <br> hidden) */}
                {HERO.nameLines[lang].map((line, index) => (
                  <Fragment key={line}>
                    {index > 0 && (
                      <>
                        {' '}
                        <br />
                      </>
                    )}
                    {line}
                  </Fragment>
                ))}
              </h1>
              {/* no orange line under the name (owner, 13.12.2026: „ეს ხაზი წაშალე“) */}
              <h2>{pick(HERO.headline, lang)}</h2>
              <p className={styles.futureStatement}>{pick(HERO.future, lang)}</p>
            </div>
            <CareerStats lang={lang} />
            <div className={styles.companyGroup} role="group" aria-label={pick(HERO.companiesAriaLabel, lang)}>
              <div className={styles.companyCards}>
                {COMPANIES.map((company) => {
                  const card = (
                    <>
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
                          // no logo file: the name, set as a wordmark (it is not repeated to a screen reader)
                          <span
                            className={styles.companyWordmark}
                            style={{'--chars': (company.wordmark ?? company.name).length} as CSSProperties}
                            aria-hidden="true"
                          >
                            {/* a letter a span: in the wide hero's rail the letters spread over the logo's whole width */}
                            {Array.from(company.wordmark ?? company.name, (letter, index) => (
                              <span key={index}>{letter}</span>
                            ))}
                          </span>
                        )}
                      </div>
                      <span className={styles.companyMonogram}>{company.monogram}</span>
                      {/* the name for a screen reader: the logo shows it */}
                      <strong>{company.name}</strong>
                    </>
                  );
                  const title = company.note && pick(company.note, lang);
                  // owner, 13.12.2026: „ლოგოებს … რომ დააჭერ საიტი ცალკე ფანჯარაში გახსენი“
                  return company.url ? (
                    <a
                      key={company.name}
                      className={styles.companyCard}
                      href={company.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={title}
                    >
                      {card}
                    </a>
                  ) : (
                    <div key={company.name} className={styles.companyCard} title={title}>
                      {card}
                    </div>
                  );
                })}
              </div>
            </div>
            <HeroSlides lang={lang} slide={heroSlide} onSlide={setHeroSlide} onOpenModal={openModal} />
          </div>
        </section>

        <section className={styles.timeline} id="timeline" data-free={timelineHeld ? undefined : ''}>
          <div ref={timelineUpperRef} className={styles.timelineUpper}>
            <div className={styles.timelineTitle}>
              {/* shown only while this row is pinned (owner, 13.12.2026): the hero's portrait, small, beside the title */}
              <span className={styles.pinnedPortrait} aria-hidden="true">
                <Image src="/georgemerebashvili/portrait.webp" alt="" width={1148} height={1371} sizes="112px" />
              </span>
              <h2>{pick(TIMELINE_COPY.title, lang)}</h2>
              <div className={styles.orangeLine} />
              {/* owner, 13.12.2026: „მუდმივი ზრდის 24 წელი“ in place of the hero's „ჩემი ისტორია“ button, then „იდენტური
                  რომ იყოს, სისტემიდან იღებდეს მონაცემებს“ (the strip's professional path's years, from the first uploaded
                  work) and „მარცხნივ გადაიტანე“: here, under the title, beside the strip that shows the same years */}
              {professionStart !== undefined && (
                <p className={styles.growthLine} data-testid="growth-line">
                  {HERO.growth[lang][0]}
                  {/* counted from today, so on New Year's night the server and the visitor can be a year apart */}
                  <strong suppressHydrationWarning>{new Date().getFullYear() - professionStart}</strong>
                  {HERO.growth[lang][1]}
                </p>
              )}
            </div>
            <YearStrip year={year} lang={lang} onChange={pickYear} />
          </div>
          {/* takes the pinned row's place while the row is held fixed past the timeline's end */}
          <div ref={pinSpaceRef} className={styles.pinSpace} aria-hidden="true" />
          {/* right under the strip: a year's story must appear where the year was picked, not below five carousels */}
          <StoryCard year={year} lang={lang} onOpenModal={openModal} />
          <p className={styles.timelineHelp}>{pick(TIMELINE_COPY.help, lang)}</p>
          <ExpertiseRows lang={lang} onOpenModal={openModal} />
        </section>

        <Recommendations lang={lang} />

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

        {/* owner, 13.12.2026, on the Sazeo band before the contact: „ზედმეტია წაშალე“ — Sazeo is one of the company
            cards in the hero and the 2018 and 2023 years of the timeline */}
        <section className={styles.contact} id="contact">
          <h2>{pick(CONTACT.heading, lang)}</h2>
          <ContactLinks lang={lang} withText />
        </section>
      </main>

      <footer>{pick(FOOTER, lang)}</footer>

      {modal && (
        <DetailModal content={modal.content} trigger={modal.trigger} gallery={modal.gallery} lang={lang} onClose={closeModal} />
      )}
    </div>
  );
}
