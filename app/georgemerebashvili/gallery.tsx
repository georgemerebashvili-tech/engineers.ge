'use client';

import Image from 'next/image';
import {useRef} from 'react';
import {GALLERY_COPY, GALLERY_ITEMS, pick, type GalleryStory, type Lang} from './content';
import type {ModalContent, OpenModalHandler} from './detail-modal';
import {smoothBehavior} from './motion';
import {Chevron} from './chevron';
import styles from './portfolio.module.css';

const SCROLL_STEP = 380;

/** A story's viewer: the photo, and beside it the year, the place and what was done there. */
function storyDialog(story: GalleryStory, lang: Lang): ModalContent {
  return {
    kicker: pick(GALLERY_COPY.heading, lang),
    title: story.title,
    text: story.text,
    images: [story.image],
    facts: [
      {label: GALLERY_COPY.facts.year, value: String(story.year)},
      {label: GALLERY_COPY.facts.place, value: story.place}
    ],
    credit: story.image.credit
  };
}

/**
 * The photo stories (owner, 13.12.2026: „ფოტოგალერეა … სადაც დავწერთ წელი, სად ვართ და რას ვაკეთებთ“): each card
 * shows its photo, the year and place, and what was done. A card opens the viewer, which browses the whole gallery.
 * With no items it renders nothing (the nav link goes with it, see NAV_LINKS).
 */
export function Gallery({lang, onOpenModal}: {lang: Lang; onOpenModal: OpenModalHandler}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const scroll = (left: number) => stripRef.current?.scrollBy({left, behavior: smoothBehavior()});

  if (GALLERY_ITEMS.length === 0) return null;

  return (
    <section className={styles.lower} id="gallery">
      <h2 className={styles.sectionHeading}>{pick(GALLERY_COPY.heading, lang)}</h2>
      <div className={styles.galleryWrap}>
        <div ref={stripRef} className={styles.galleryStrip} data-strip>
          {GALLERY_ITEMS.map((story, index) => {
            const when = `${story.year} · ${pick(story.place, lang)}`;
            const title = pick(story.title, lang);
            return (
              <button
                key={story.image.src}
                data-item
                type="button"
                className={styles.galleryCard}
                // the visible text is part of the name (WCAG 2.5.3), in the page's current language
                aria-label={`${pick(GALLERY_COPY.openPhoto, lang)}: ${when} · ${title}`}
                title={pick(GALLERY_COPY.title, lang)}
                onClick={(event) => {
                  const dialogs = GALLERY_ITEMS.map((item) => storyDialog(item, lang));
                  onOpenModal(dialogs[index], event.currentTarget, dialogs);
                }}
              >
                <span className={styles.galleryPhoto}>
                  {/* the caption under it says what it shows */}
                  <Image
                    src={story.image.src}
                    width={story.image.width}
                    height={story.image.height}
                    alt=""
                    unoptimized
                  />
                </span>
                <span className={styles.galleryWhen}>{when}</span>
                <span className={styles.galleryLabel}>{title}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.galleryControls}>
          <button type="button" aria-label={pick(GALLERY_COPY.back, lang)} onClick={() => scroll(-SCROLL_STEP)}>
            <Chevron direction="left" />
          </button>
          <button type="button" aria-label={pick(GALLERY_COPY.forward, lang)} onClick={() => scroll(SCROLL_STEP)}>
            <Chevron direction="right" />
          </button>
        </div>
      </div>
    </section>
  );
}
