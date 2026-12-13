'use client';

import clsx from 'clsx';
import Image from 'next/image';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {Chevron} from './chevron';
import {MODAL_COPY, langOfText, pick, resolveText, type Bilingual, type Lang, type PortfolioImage} from './content';
import styles from './portfolio.module.css';

export type ModalContent = {
  kicker: string;
  title: Bilingual | string;
  text: Bilingual | string;
  images: readonly PortfolioImage[];
  /** the annotation beside the photo: what, where, how large, what was done */
  facts?: ReadonlyArray<{label: Bilingual; value: Bilingual | string}>;
  /** the photo's author and licence, in small print under the annotation */
  credit?: string;
};

/** What the page keeps while a dialog is open: its content, the control that opened it, and the set it belongs to. */
export type OpenModal = {content: ModalContent; trigger: HTMLElement | null; gallery?: readonly ModalContent[]};

/** `gallery`: the dialogs the open one can be browsed through (it is one of them). */
export type OpenModalHandler = (content: ModalContent, trigger: HTMLElement, gallery?: readonly ModalContent[]) => void;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A finger or mouse moved this far (px) across the photo shows the next or previous one. */
const SWIPE = 40;

/**
 * The design's detail dialog (expertise cards, year directions, gallery photos), with the focus
 * handling the design lacked: focus moves into the dialog on open, Tab stays inside it, and focus
 * returns to the control that opened it on close. Escape, the backdrop and × close it; the page
 * behind does not scroll while it is open. Text and photos are drawn only when there are some; a
 * Georgian-only title or text on the English page is marked lang="ka".
 *
 * A dialog with a photo is a viewer (owner, 13.12.2026): it fills the screen, the photo fills its side of it,
 * the annotation stands to the right of it, and „გადიდებულზე შიგნიდანვე გალერეის დათვალიერება“ — when it was
 * opened from a set (a row of works), a strip of the set's photos under it, its arrows, the ← → keys and a swipe
 * across the photo go through the set without closing the dialog.
 */
export function DetailModal({
  content,
  trigger,
  gallery,
  lang,
  onClose
}: {
  content: ModalContent;
  trigger: HTMLElement | null;
  gallery?: readonly ModalContent[];
  lang: Lang;
  onClose: () => void;
}) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{x: number; pointer: number} | null>(null);
  // a set to browse: the one it was opened from, else the dialog's own photos, one at a time
  const slides = useMemo(
    () =>
      gallery && gallery.length > 1
        ? gallery
        : content.images.length > 1
          ? content.images.map((image) => ({...content, images: [image]}))
          : [content],
    [gallery, content]
  );
  const [index, setIndex] = useState(() => Math.max(0, slides.indexOf(content)));
  const shown = slides[index];
  const browsable = slides.length > 1;
  const go = (delta: number) => setIndex((value) => (value + delta + slides.length) % slides.length);

  useEffect(() => {
    boxRef.current?.focus();
    return () => {
      trigger?.focus({preventScroll: true});
    };
  }, [trigger]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (browsable && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        setIndex((value) => (value + (event.key === 'ArrowRight' ? 1 : -1) + slides.length) % slides.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, browsable, slides.length]);

  // the photo on show stays in sight in the strip (the strip scrolls; the page and the dialog do not)
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[index];
    if (!strip || !(thumb instanceof HTMLElement)) return;
    const left = thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2;
    strip.scrollTo({left: Math.max(0, left), behavior: 'smooth'});
  }, [index]);

  const keepFocusInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const box = boxRef.current;
    if (!box) return;
    const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) {
      event.preventDefault();
      box.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === box)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const title = resolveText(shown.title, lang);
  const text = resolveText(shown.text, lang);
  const photo = shown.images[0];
  const close = (
    <button type="button" className={styles.close} aria-label={pick(MODAL_COPY.close, lang)} onClick={onClose}>
      ×
    </button>
  );
  const heading = (
    <>
      <span className={styles.storyKicker}>{shown.kicker}</span>
      <h2 id={titleId} lang={langOfText(title, lang)}>
        {title}
      </h2>
    </>
  );

  return (
    <div className={styles.modal}>
      <div className={styles.modalBg} aria-hidden="true" onClick={onClose} />
      <div
        ref={boxRef}
        className={clsx(styles.modalBox, photo && styles.modalMedia)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
      >
        {close}
        {photo ? (
          <>
            <div
              className={styles.viewerPhoto}
              onPointerDown={(event) => {
                if (browsable) swipe.current = {x: event.clientX, pointer: event.pointerId};
              }}
              onPointerUp={(event) => {
                const start = swipe.current;
                swipe.current = null;
                if (!start || start.pointer !== event.pointerId) return;
                const distance = event.clientX - start.x;
                if (Math.abs(distance) >= SWIPE) go(distance < 0 ? 1 : -1);
              }}
              onPointerCancel={() => {
                swipe.current = null;
              }}
            >
              <Image key={photo.src} src={photo.src} width={photo.width} height={photo.height} alt={title} draggable={false} unoptimized />
              {browsable && (
                <span className={styles.viewerCount}>
                  {index + 1} / {slides.length}
                </span>
              )}
            </div>
            <div className={styles.viewerText}>
              {heading}
              {shown.facts && shown.facts.length > 0 && (
                <dl className={styles.viewerFacts}>
                  {shown.facts.map(({label, value}) => {
                    const resolved = resolveText(value, lang);
                    return (
                      <div key={label.en}>
                        <dt>{pick(label, lang)}</dt>
                        <dd lang={langOfText(resolved, lang)}>{resolved}</dd>
                      </div>
                    );
                  })}
                </dl>
              )}
              {text && <p lang={langOfText(text, lang)}>{text}</p>}
              {shown.credit && <small className={styles.viewerCredit}>{shown.credit}</small>}
            </div>
            {browsable && (
              <div className={styles.viewerStrip}>
                <button type="button" className={styles.viewerNav} aria-label={pick(MODAL_COPY.previous, lang)} onClick={() => go(-1)}>
                  <Chevron direction="left" />
                </button>
                <div ref={stripRef} className={styles.viewerThumbs}>
                  {slides.map((slide, slideIndex) => {
                    const image = slide.images[0];
                    return (
                      <button
                        key={slideIndex}
                        type="button"
                        className={styles.viewerThumb}
                        aria-label={`${resolveText(slide.title, lang)} · ${slideIndex + 1} / ${slides.length}`}
                        aria-current={slideIndex === index ? 'true' : undefined}
                        onClick={() => setIndex(slideIndex)}
                      >
                        {image && <Image src={image.src} width={image.width} height={image.height} alt="" draggable={false} unoptimized />}
                      </button>
                    );
                  })}
                </div>
                <button type="button" className={styles.viewerNav} aria-label={pick(MODAL_COPY.next, lang)} onClick={() => go(1)}>
                  <Chevron direction="right" />
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {heading}
            {text && <p lang={langOfText(text, lang)}>{text}</p>}
          </>
        )}
      </div>
    </div>
  );
}
