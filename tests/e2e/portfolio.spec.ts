import {execFileSync} from 'node:child_process';
import {expect, test, type Locator, type Page} from '@playwright/test';
import {
  GALLERY_ITEMS,
  LIFE_PHASES,
  PARTNERS,
  RECOMMENDATIONS,
  STATS_COPY,
  TOP_OBJECTS,
  WORK_ROWS,
  directionLines,
  phaseLabel,
  professionSince
} from '../../app/georgemerebashvili/content';

/**
 * /georgemerebashvili — the owner's portfolio page (ported from his ChatGPT design), and the
 * storyabout.me badge on the home page that opens it.
 *
 * The page shows no placeholder (owner's word, 27.11.2026): only years with real content are on the
 * strip, the empty awards section is not rendered, and the logos replace the demo photos. The gallery and the
 * recommendations hold demo content that only the dev server draws (see "demo content" at the end).
 *
 * Note: a fresh browser context also shows the site's cookie banner, which is itself a
 * role="dialog" (components/cookie-consent.tsx) that sits AFTER the page in DOM and tab order. So
 * the portfolio dialog is always looked up by its name, never as a bare `getByRole('dialog')`, and
 * the focus checks name the control that must hold focus rather than "somewhere inside a dialog".
 */

const PAGE = '/georgemerebashvili';

/**
 * Every year the strip offers, with the story title it must show: a milestone year's title is its
 * label(s), in the page language; the two written years are Georgian-only in the owner's design. A top 10
 * building is on the strip in the year it opened (owner, 13.12.2026: „რომელ წელს გაიხსნა და შესაბამისად დროის
 * გრაფიკში ჩასვი“), titled by its name; `objects` = the buildings the year's card lists under „TOP 10“. The year
 * of a direction's first work is on the strip too (the staircase, owner 13.12.2026).
 */
const YEARS: ReadonlyArray<{year: number; ka: string; en: string; objects?: readonly string[]}> = [
  {year: 1987, ka: 'დაბადება', en: 'Birth'},
  {year: 1992, ka: 'სკოლა', en: 'School'},
  // owner, 13.12.2026: the degrees' fields („… სადმე დავაწეროთ“, not in the hero: „ეს ზედმეტია“)
  {year: 2005, ka: 'ბაკალავრიატი — ეკონომიკური ინფორმატიკა · სამუშაო / მეწარმეობა', en: 'Bachelor’s degree — Economic informatics · Work / entrepreneurship'},
  {year: 2008, ka: 'მაგისტრატურა — თბოაირმომარაგებისა და ვენტილაციის ინჟინერი', en: 'Master’s degree — Heating, gas supply and ventilation engineering'},
  // a year with nothing but a direction's first work (its step of the staircase begins here)
  {year: 2014, ka: 'პროექტირება — პირველი ნამუშევარი', en: 'Design — first work'},
  {year: 2015, ka: '„ისანი მოლი“', en: 'Isani Mall', objects: ['„ისანი მოლი“']},
  {year: 2016, ka: '„ბლექ სი არენა“', en: 'Black Sea Arena', objects: ['„ბლექ სი არენა“']},
  {year: 2017, ka: '„გაგუა კლინიკა“ — სამშობიარო', en: 'Gagua Clinic — maternity hospital', objects: ['„გაგუა კლინიკა“ — სამშობიარო']},
  {year: 2018, ka: 'კომპანიის დაარსება', en: 'კომპანიის დაარსება'},
  {year: 2019, ka: '„რუმს ჰოტელ კოხტა“', en: 'Rooms Hotel Kokhta', objects: ['„რუმს ჰოტელ კოხტა“']},
  {year: 2020, ka: 'სერვისი — პირველი ნამუშევარი', en: 'Service — first work'},
  {year: 2021, ka: 'ქუთაისის საერთაშორისო აეროპორტი', en: 'Kutaisi International Airport', objects: ['ქუთაისის საერთაშორისო აეროპორტი']},
  {year: 2022, ka: '„შატო მუხრანი“', en: 'Château Mukhrani', objects: ['„შატო მუხრანი“']},
  {year: 2023, ka: 'Sazeo-ს MVP საქართველოში', en: 'Sazeo-ს MVP საქართველოში', objects: ['„არტიზანი“ — დიზაინ სასტუმრო', 'თელავის აეროპორტი']},
  {year: 2024, ka: '„აგროჰაბი“ სანაპიროზე', en: 'Agrohub on the Riverside', objects: ['„აგროჰაბი“ სანაპიროზე']}
];

/** The placeholder wording of the owner's design (and its "to be specified" variants), in both languages. */
const PLACEHOLDERS =
  /demo|შესავსებია|სადემონსტრაციო|დასამატებელია|დასაზუსტებ|to be (completed|specified|determined|replaced|clarified)|will be added|are pending/i;

/**
 * Opens the page and waits until React has hydrated it. A click that lands before hydration does nothing (the
 * button has no handler yet): on a loaded machine (load 16, 13.12.2026) that failed 2 of 33 tests that pass alone.
 * The page's first effect writes the header height into --top-h on its root, so a set --top-h means the
 * handlers are attached.
 */
const openPortfolio = async (page: Page) => {
  const response = await page.goto(PAGE);
  await page.waitForFunction(() => document.querySelector('header')?.parentElement?.style.getPropertyValue('--top-h') !== '');
  // measure in the page's own font: next/font swaps Noto Sans Georgian in when it arrives (display: swap), and what is
  // measured before that is the fallback's width
  await page.waitForFunction(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts).some((face) => face.family.includes('Noto Sans Georgian') && face.status === 'loaded');
  });
  return response;
};

/**
 * Waits until the page stops scrolling and returns where it stopped. A smooth scroll still running is cut short by
 * the scroll Playwright makes before a click on the sticky header, which leaves the page where it was cut.
 */
const settle = async (page: Page) => {
  let last = -1;
  await expect.poll(async () => last === (last = await page.evaluate(() => Math.round(window.scrollY))), {intervals: [200]}).toBe(true);
  return last;
};

/**
 * Waits for the hero's figures to finish rising in. Only theirs: the slider's bar is an animation too, one that runs
 * 7s and is then removed (its `finished` rejects).
 */
const tilesRisen = (page: Page) =>
  page.evaluate(() =>
    Promise.all(document.querySelector('[data-testid="hero-stats"]')!.getAnimations({subtree: true}).map((animation) => animation.finished))
  );

/** The portfolio's own dialog: the cookie banner is a role="dialog" too, but it has an aria-label, not an aria-labelledby. */
const portfolioDialog = (page: Page) => page.locator('[role="dialog"][aria-labelledby]');

/** alt, title and aria-label of every element: the removed demo wording also lived in attributes. */
const attributeText = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('[alt],[title],[aria-label]'))
      .flatMap((element) => ['alt', 'title', 'aria-label'].map((name) => element.getAttribute(name) ?? ''))
      .join('\n')
  );

/** A year button of the strip (milestone years carry an icon whose label is part of the button's name). */
const yearButton = (page: Page, year: number) =>
  page.locator('#years').getByRole('button', {name: new RegExp(`^${year}`)});

test.describe('portfolio page', () => {
  test('answers 200 and shows the h1', async ({page}) => {
    const response = await openPortfolio(page);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', {level: 1, name: /გიორგი\s*მერებაშვილი/})).toBeVisible();
    await expect(page).toHaveTitle('გიორგი მერებაშვილი | პორტფოლიო');
  });

  test('the strip offers exactly the years that have content', async ({page}) => {
    await openPortfolio(page);
    await expect(page.getByTestId('story-title')).toBeVisible();
    // the year itself is the button's first text; the life phase's name under the strip is drawn inside it too
    const years = await page.locator('#years button').evaluateAll((buttons) => buttons.map((button) => button.firstChild!.textContent!.trim()));
    expect(years).toEqual(YEARS.map(({year}) => String(year)));
    // 2018 is the opening selection
    await expect(yearButton(page, 2018)).toHaveAttribute('aria-pressed', 'true');
  });

  test('picking a year shows that year\'s story', async ({page}) => {
    await openPortfolio(page);
    const title = page.getByTestId('story-title');
    const card = page.locator('#storyCard');
    await expect(card).toBeVisible();
    await expect(title).toHaveText('კომპანიის დაარსება');

    for (const {year, ka} of YEARS) {
      await yearButton(page, year).click();
      await expect(yearButton(page, year)).toHaveAttribute('aria-pressed', 'true');
      await expect(title).toHaveText(ka);
      await expect(title).toBeVisible();
      await expect(card.locator('strong').first()).toHaveText(String(year));
    }

    // the strip ends … 2021 2023 2024: "next" from 2024 stays, "previous" goes back to 2023
    await page.getByRole('button', {name: 'წინა წელი'}).click();
    await expect(yearButton(page, 2023)).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', {name: 'შემდეგი წელი'}).click();
    await expect(yearButton(page, 2024)).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', {name: 'შემდეგი წელი'}).click();
    await expect(yearButton(page, 2024)).toHaveAttribute('aria-pressed', 'true');
  });

  test('the year strip stops at both ends and the arrow keys carry the focus', async ({page}) => {
    await openPortfolio(page);
    const title = page.getByTestId('story-title');

    // lower end: "previous" and ArrowLeft at 1987 change nothing
    await yearButton(page, 1987).click();
    await page.getByRole('button', {name: 'წინა წელი'}).click();
    await expect(yearButton(page, 1987)).toHaveAttribute('aria-pressed', 'true');
    await yearButton(page, 1987).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(yearButton(page, 1987)).toHaveAttribute('aria-pressed', 'true');
    await expect(yearButton(page, 1987)).toBeFocused();

    // ArrowRight moves the selection to the next year and the focus with it
    await page.keyboard.press('ArrowRight');
    await expect(yearButton(page, 1992)).toHaveAttribute('aria-pressed', 'true');
    await expect(yearButton(page, 1992)).toBeFocused();
    await expect(title).toHaveText('სკოლა');
    await page.keyboard.press('ArrowLeft');
    await expect(yearButton(page, 1987)).toHaveAttribute('aria-pressed', 'true');
    await expect(yearButton(page, 1987)).toBeFocused();

    // upper end: ArrowRight at 2024 changes nothing
    await yearButton(page, 2024).click();
    await yearButton(page, 2024).focus();
    await page.keyboard.press('ArrowRight');
    await expect(yearButton(page, 2024)).toHaveAttribute('aria-pressed', 'true');
    await expect(yearButton(page, 2024)).toBeFocused();
  });

  test('a written year shows its kicker, text and focus areas', async ({page}) => {
    await openPortfolio(page);
    const card = page.locator('#storyCard');
    await expect(card.getByTestId('story-title')).toHaveText('კომპანიის დაარსება');
    await expect(card).toContainText('2018 / SAZEO');
    await expect(card.locator('p')).toContainText('(ს/კ 405285926)');
    await expect(card.locator('p')).toContainText('DMT → Sazero → Sazeo');
    await expect(card.getByRole('heading', {level: 4})).toHaveText('ამ წლის მიმართულებები');
    await expect(card.locator('button')).toHaveText(['კომპანია', 'ბრენდის განვითარება']);

    await yearButton(page, 2023).click();
    await expect(card).toContainText('2023 / SAZEO');
    // its focus areas, then the top 10 building of the year under „TOP 10“
    await expect(card.getByRole('heading', {level: 4})).toHaveText(['ამ წლის მიმართულებები', 'TOP 10']);
    await expect(card.locator('button')).toHaveText(['პროგრამული პლატფორმა', 'BMS / IoT', '„არტიზანი“ — დიზაინ სასტუმრო', 'თელავის აეროპორტი']);

    // a focus area opens the dialog (kicker = the card's kicker)
    await card.getByRole('button', {name: /BMS \/ IoT/}).click();
    const dialog = page.getByRole('dialog', {name: 'BMS / IoT'});
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('2023 / SAZEO');
    await expect(dialog).toContainText('MVP საქართველოში — 2023 წელი.');
    // no photos for this focus area: no photo area at all, and no "photos will be added" stand-in
    await expect(dialog.locator('img')).toHaveCount(0);
    expect(await dialog.innerText()).not.toMatch(PLACEHOLDERS);
  });

  test('a milestone year shows its label and nothing else', async ({page}) => {
    await openPortfolio(page);
    const card = page.locator('#storyCard');
    await yearButton(page, 2005).click();
    await expect(card.getByTestId('story-title')).toHaveText('ბაკალავრიატი — ეკონომიკური ინფორმატიკა · სამუშაო / მეწარმეობა');
    await expect(card.locator('strong').first()).toHaveText('2005');
    // no kicker tag, no text, no focus-area panel
    await expect(card.locator('p')).toHaveCount(0);
    await expect(card.locator('button')).toHaveCount(0);
    await expect(card.getByRole('heading', {level: 4})).toHaveCount(0);
    await expect(card).not.toContainText('SAZEO');
  });

  test('a top 10 building is on the strip in the year it opened, and its year tells it and opens its viewer', async ({page}) => {
    await openPortfolio(page);
    const card = page.locator('#storyCard');

    await yearButton(page, 2016).click();
    await expect(card).toContainText('2016 / TOP 10');
    await expect(card.getByTestId('story-title')).toHaveText('„ბლექ სი არენა“');
    await expect(card.locator('p')).toContainText('9 000 მაყურებელზე');
    await expect(card.getByRole('heading', {level: 4})).toHaveText(
      directionLines().some((line) => line.from === 2016) ? ['TOP 10', 'პირველი ნამუშევარი'] : ['TOP 10']
    );
    await card.getByRole('button', {name: '„ბლექ სი არენა“'}).click();
    const dialog = portfolioDialog(page);
    await expect(dialog.locator('h2')).toHaveText('„ბლექ სი არენა“, შეკვეთილი');
    await expect(dialog.locator('dl')).toContainText('TOP 10 სექტორისაკონცერტო არენები');
    await expect(dialog.locator('dl')).toContainText('გაიხსნა2016');
    await page.keyboard.press('Escape');
    await expect(card.getByRole('button', {name: '„ბლექ სი არენა“'})).toBeFocused();

    // every building with a published year is on the strip in that year, with no icon of its own (owner, 13.12.2026:
    // „უნივერსიტეტის მერე იკონები მოვშალოთ“): the strip's icons are his life's, up to the master's degree
    for (const top of TOP_OBJECTS) if (top.year !== undefined) await expect(yearButton(page, top.year)).toHaveCount(1);
    const icons = await page.locator('#years [role="img"]').evaluateAll((elements) =>
      elements.map((element) => Number(element.closest('button')!.firstChild!.textContent))
    );
    expect(icons.length).toBeGreaterThan(0);
    expect(Math.max(...icons)).toBeLessThanOrEqual(2008);
  });

  /**
   * Owner, 13.12.2026: „უნივერსიტეტის მერე იკონები მოვშალოთ და ხაზები შემოვიტანოთ, საიდანაც ჩავწერთ მონტაჟების პირველ
   * ობიექტს, იქედან დაიწყოს მონტაჟები …“, then (a line each was „ქაოსი“) „მთლიანად დაიშტრიხოს და კიბის საფეხურებს
   * დაემსგავსება, ყოველ აწევაზე პატარა ლადერი იკონად, როგორც ზრდა“ and „ტექსტი ამ აწევებს შიგნიდან ჩავუსვათ“.
   */
  test('a hatched staircase climbs a step where each direction\'s first work is, its name inside, a ladder against it', async ({page}) => {
    await openPortfolio(page);
    const lines = directionLines();
    // one step per direction with works, earliest at the bottom; each begins in the year of its own first work
    for (const row of WORK_ROWS.filter((row) => row.key !== 'misc')) {
      const line = lines.find((line) => line.key === row.key)!;
      expect(line.from).toBe(Math.min(...row.cards.map((card) => card.year)));
    }
    expect(lines.map((line) => line.from)).toEqual([...lines.map((line) => line.from)].sort((a, b) => a - b));
    await expect(page.getByTestId('step-label')).toHaveText(lines.map((line) => line.label.ka));
    const strip = await page.locator('#years').evaluate((years) => {
      const box = (element: Element) => element.getBoundingClientRect();
      const buttons = Array.from(years.querySelectorAll('button'));
      const yearOf = (element: Element) => Number(element.closest('button')!.firstChild!.textContent);
      const steps = Array.from(years.querySelectorAll('[data-step]')).map((piece) => {
        const style = getComputedStyle(piece);
        // the part clip-path leaves (the first piece is cut at its year's point, the last at its button's edge)
        const [, , right, left] = style.clipPath.match(/inset\((.*)\)/)![1].split(' ').map((value) => (value.includes('calc') ? NaN : parseFloat(value)));
        return {
          key: piece.getAttribute('data-step')!,
          year: yearOf(piece),
          top: box(piece).top,
          bottom: box(piece).bottom,
          left: box(piece).left,
          right: box(piece).right,
          start: piece.hasAttribute('data-step-start'),
          clip: style.clipPath,
          hatch: style.backgroundImage,
          layers: style.backgroundSize,
          riser: piece.hasAttribute('data-step-start') ? getComputedStyle(piece, '::before').width : null,
          riserDashes: piece.hasAttribute('data-step-start') ? getComputedStyle(piece, '::before').backgroundImage : null,
          clipRight: right,
          clipLeft: left
        };
      });
      const point = (button: Element) => (box(button).left + box(button).right) / 2;
      const labels = Array.from(years.querySelectorAll('[data-testid="step-label"]')).map((label) => ({
        year: yearOf(label),
        left: box(label).left,
        top: box(label).top,
        bottom: box(label).bottom,
        point: point(label.closest('button')!),
        ladder: label.querySelectorAll('svg').length,
        hidden: label.getAttribute('aria-hidden')
      }));
      const ladders = Array.from(years.querySelectorAll('[data-testid="step-ladder"]')).map((ladder) => ({
        year: yearOf(ladder),
        left: box(ladder).left,
        right: box(ladder).right,
        top: box(ladder).top,
        bottom: box(ladder).bottom,
        rungs: (ladder.querySelector('path')!.getAttribute('d')!.match(/h6/g) ?? []).length,
        hidden: ladder.getAttribute('aria-hidden')
      }));
      const others = [...Array.from(years.querySelectorAll('[data-testid="phase-label"]')), ...Array.from(years.querySelectorAll('[role="img"]'))].map(box);
      const all = [
        ...Array.from(years.querySelectorAll('[data-testid="step-label"]')).map(box),
        ...Array.from(years.querySelectorAll('[data-testid="step-ladder"]')).map(box),
        ...others
      ];
      let overlaps = 0;
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          if (all[i].left < all[j].right - 0.5 && all[j].left < all[i].right - 0.5 && all[i].top < all[j].bottom - 0.5 && all[j].top < all[i].bottom - 0.5) overlaps++;
      const starts = Object.fromEntries(steps.filter((step) => step.start).map((step) => [step.key, step]));
      const startPoint = Object.fromEntries(steps.filter((step) => step.start).map((step) => [step.key, point(buttons.find((button) => yearOf(button) === step.year)!)]));
      const lastYear = yearOf(buttons[buttons.length - 1]);
      return {steps, labels, ladders, overlaps, starts, startPoint, lastYear, years: buttons.map(yearOf), phaseTop: box(years.querySelector('[data-phase]')!).top};
    });
    for (const [row, line] of lines.entries()) {
      const pieces = strip.steps.filter((step) => step.key === line.key);
      // from its first work's year to the last year of the strip, one piece a year, nothing before
      expect(pieces.map((piece) => piece.year)).toEqual(strip.years.filter((year) => year >= line.from));
      expect(pieces.every((piece) => Math.abs(piece.top - pieces[0].top) <= 0.5)).toBe(true);
      for (let index = 1; index < pieces.length; index++) expect(Math.abs(pieces[index].left - pieces[index - 1].right)).toBeLessThanOrEqual(0.6);
      // hatched, a tread on top, a riser at its start; the step above sits right on this one's top. „ეს წყვეტილი ხაზები
      // და გაამკრთალე“: the tread and the riser are dashed 4px on, 4px off, in half-strength orange, the hatching faint
      const dashed = (gradient: string) => gradient.includes('rgba(255, 113, 0, 0.5) 0px, rgba(255, 113, 0, 0.5) 4px, rgba(0, 0, 0, 0) 4px, rgba(0, 0, 0, 0) 8px');
      expect(pieces.every((piece) => dashed(piece.hatch) && piece.hatch.includes('90deg') && piece.layers.startsWith('8px 2px'))).toBe(true);
      expect(pieces.every((piece) => piece.hatch.includes('rgba(255, 113, 0, 0.1)'))).toBe(true);
      expect(strip.starts[line.key].riser).toBe('2px');
      expect(dashed(strip.starts[line.key].riserDashes!)).toBe(true);
      if (row > 0) expect(Math.abs(strip.starts[line.key].bottom - strip.starts[lines[row - 1].key].top)).toBeLessThanOrEqual(0.5);
      // the lowest step stands over the professional path's line; the top one under the axis' points
      if (row === 0) expect(strip.starts[line.key].bottom).toBeLessThanOrEqual(strip.phaseTop);
      // its name inside its own step, just after the year's point
      const label = strip.labels[row];
      expect(label.year).toBe(line.from);
      expect(label.ladder).toBe(0);
      expect(label.hidden).toBe('true');
      // „კიბე გარედან მიადგი“: a three-rung ladder outside the step, against its riser, as tall as the step
      const ladder = strip.ladders[row];
      expect(ladder).toMatchObject({year: line.from, rungs: 3, hidden: 'true'});
      expect(ladder.right).toBeLessThanOrEqual(strip.startPoint[line.key]);
      expect(ladder.right).toBeGreaterThanOrEqual(strip.startPoint[line.key] - 4);
      // (tilted 8deg, its box rises ~1.2px over the step's top)
      expect(ladder.top).toBeGreaterThanOrEqual(strip.starts[line.key].top - 1.5);
      expect(ladder.bottom).toBeLessThanOrEqual(strip.starts[line.key].bottom + 0.5);
      expect(label.left - strip.startPoint[line.key]).toBeGreaterThanOrEqual(8);
      expect(label.left - strip.startPoint[line.key]).toBeLessThanOrEqual(16);
      expect(label.top).toBeGreaterThanOrEqual(strip.starts[line.key].top - 0.5);
      expect(label.bottom).toBeLessThanOrEqual(strip.starts[line.key].bottom + 0.5);
    }
    // no name or ladder meets another, a phase's name or a life icon
    expect(strip.overlaps).toBe(0);
  });

  test('a year where a direction begins names its first work, which opens that work\'s viewer', async ({page}) => {
    await openPortfolio(page);
    const [first] = directionLines();
    const card = page.locator('#storyCard');
    await yearButton(page, first.from).click();
    await expect(card.getByTestId('story-title')).toHaveText(`${first.label.ka} — პირველი ნამუშევარი`);
    const works = card.getByTestId('year-first-works').getByRole('button');
    await expect(works).toHaveText(first.first.map((work) => `${first.label.ka} · ${work.object.ka}${work.place ? `, ${work.place.ka}` : ''}`));
    await works.first().click();
    const dialog = portfolioDialog(page);
    await expect(dialog.locator('h2')).toHaveText(`${first.first[0].object.ka}${first.first[0].place ? `, ${first.first[0].place.ka}` : ''}`);
    await expect(dialog).toContainText(`${first.from} · ${first.label.ka}`);
    await page.keyboard.press('Escape');
    // a year that is also a top 10 building's keeps that building's story, the first work listed beside it
    const second = directionLines().find((line) => TOP_OBJECTS.some((top) => top.year === line.from))!;
    await yearButton(page, second.from).click();
    await expect(card.getByTestId('year-top-objects').getByRole('button')).toHaveCount(TOP_OBJECTS.filter((top) => top.year === second.from).length);
    await expect(card.getByTestId('year-first-works').getByRole('button')).toHaveText(
      second.first.map((work) => `${second.label.ka} · ${work.object.ka}${work.place ? `, ${work.place.ka}` : ''}`)
    );
  });

  /** Owner, 13.12.2026: „რაღაცა ასეთი ფერადი ხაზი მინდა იყოს წლებით ბავშვობა მერე გააზრება მერე პროფესიული ცხოვრება“. */
  test('a colored line under the strip marks childhood, coming of age and the professional path, each named once', async ({page}) => {
    await openPortfolio(page);
    // drawn under 1987–1992, 2005–2008 and from 2015 on; „პროფესიული გზა 23 წელი“ in 2026, counted from the first
    // year of the works and TOP 10 objects on the page (owner: „რეალურ მონაცემებზე უნდა დაეყრდნოს“)
    const firstWork = Math.min(...WORK_ROWS.flatMap((row) => row.cards.map((card) => card.year)), ...TOP_OBJECTS.flatMap((top) => top.year ?? []));
    await expect(page.getByTestId('phase-label')).toHaveText([
      'ბავშვობა',
      'გააზრება',
      `პროფესიული გზა · ${new Date().getFullYear() - firstWork} წელი`
    ]);
    const strip = await page.locator('#years').evaluate((years) => {
      const pieces = Array.from(years.querySelectorAll('[data-phase]')).map((element) => {
        const box = element.getBoundingClientRect();
        return {
          year: Number(element.parentElement!.firstChild!.textContent),
          phase: element.getAttribute('data-phase'),
          left: box.left,
          right: box.right,
          top: box.top,
          color: getComputedStyle(element).backgroundColor,
          hidden: element.getAttribute('aria-hidden')
        };
      });
      const icons = Math.max(...Array.from(years.querySelectorAll('[role="img"]')).map((icon) => icon.getBoundingClientRect().bottom));
      return {pieces, icons, years: years.querySelectorAll('button').length};
    });
    expect(strip.pieces).toHaveLength(strip.years);
    for (const piece of strip.pieces) {
      expect(piece.phase).toBe(piece.year < 2005 ? 'childhood' : piece.year < 2009 ? 'awareness' : 'profession');
      expect(piece.hidden).toBe('true');
      // under the milestone icons
      expect(piece.top).toBeGreaterThan(strip.icons);
    }
    // one color per phase; one unbroken line per phase with a gap between phases, all on one level (the picked
    // year's button is lifted 3px, its piece is not)
    expect(new Set(strip.pieces.map((piece) => `${piece.phase} ${piece.color}`)).size).toBe(3);
    expect(new Set(strip.pieces.map((piece) => piece.color)).size).toBe(3);
    for (let index = 1; index < strip.pieces.length; index++) {
      const [before, after] = [strip.pieces[index - 1], strip.pieces[index]];
      if (before.phase === after.phase) expect(Math.abs(after.left - before.right)).toBeLessThanOrEqual(0.6);
      else expect(after.left - before.right).toBeGreaterThanOrEqual(8);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(0.5);
    }
    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByTestId('phase-label')).toHaveText([
      'Childhood',
      'Coming of age',
      `Professional path · ${new Date().getFullYear() - firstWork} years`
    ]);
  });

  /** Owner, 13.12.2026, of „პროფესიული გზა · 23 წელი“: „დინამიური უნდა იყოს ეს ციფრი … სისტემაში რასაც ავტვირთავთ“. */
  test('the professional years come from the earliest uploaded work, of any row or the TOP 10, and are never made up', () => {
    const card = (year: number) => ({...WORK_ROWS[0].cards[0], year});
    const top = (year?: number) => ({...TOP_OBJECTS[0], year});
    const profession = LIFE_PHASES.find((phase) => phase.key === 'profession')!;
    // a work in the „სხვადასხვა“ row counts like any other; the earliest year wins wherever it is
    expect(professionSince([{cards: [card(2014)]}, {cards: [card(2003)]}], [top(2015)])).toBe(2003);
    expect(professionSince([{cards: [card(2014)]}], [top(2002), top()])).toBe(2002);
    // an object with no published year adds nothing; nothing uploaded, no year
    expect(professionSince([{cards: [card(2014)]}], [top()])).toBe(2014);
    expect(professionSince([{cards: []}], [top()])).toBeUndefined();
    expect(phaseLabel(profession, 'ka', 2026, 2003)).toBe('პროფესიული გზა · 23 წელი');
    expect(phaseLabel(profession, 'en', 2026, 2012)).toBe('Professional path · 14 years');
    expect(phaseLabel(profession, 'ka', 2026, undefined)).toBe('პროფესიული გზა');
  });

  test('milestone labels follow the page language', async ({page}) => {
    await openPortfolio(page);
    await page.getByRole('button', {name: 'EN', exact: true}).click();
    const title = page.getByTestId('story-title');
    for (const {year, en} of YEARS.filter(({year}) => year < 2018)) {
      await yearButton(page, year).click();
      await expect(title).toHaveText(en);
    }
    // the strip's milestone icons carry the English label too
    await expect(page.locator('#years').getByRole('img', {name: 'Work / entrepreneurship'})).toHaveCount(1);
  });

  test('Georgian-only text on the English page is marked lang="ka"', async ({page}) => {
    await openPortfolio(page);
    const card = page.locator('#storyCard');
    const title = card.getByTestId('story-title');
    // Georgian page: nothing is marked
    await expect(title).not.toHaveAttribute('lang', /.+/);

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    // 2018 is written in Georgian only: title, paragraph and focus-area buttons are marked
    await expect(title).toHaveAttribute('lang', 'ka');
    await expect(card.locator('p')).toHaveAttribute('lang', 'ka');
    await expect(card.getByRole('button', {name: 'კომპანია', exact: true})).toHaveAttribute('lang', 'ka');
    await expect(card.getByRole('heading', {level: 4})).not.toHaveAttribute('lang', /.+/);
    // the same goes for the dialog a focus area opens
    await card.getByRole('button', {name: 'კომპანია', exact: true}).click();
    const dialog = portfolioDialog(page);
    await expect(dialog.getByRole('heading', {level: 2})).toHaveAttribute('lang', 'ka');
    await expect(dialog.locator('p')).toHaveAttribute('lang', 'ka');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // a Latin-script focus-area name is not marked; a milestone title is English and is not marked
    await yearButton(page, 2023).click();
    await expect(card.getByRole('button', {name: 'BMS / IoT'})).not.toHaveAttribute('lang', /.+/);
    await yearButton(page, 2005).click();
    await expect(title).toHaveText('Bachelor’s degree — Economic informatics · Work / entrepreneurship');
    await expect(title).not.toHaveAttribute('lang', /.+/);

    // back to Georgian: nothing is marked again
    await page.getByRole('button', {name: 'ქარ', exact: true}).click();
    await yearButton(page, 2018).click();
    await expect(title).not.toHaveAttribute('lang', /.+/);
    await expect(card.getByRole('button', {name: 'კომპანია', exact: true})).not.toHaveAttribute('lang', /.+/);
  });

  test('the story kicker reads at WCAG AA contrast on its panel', async ({page}) => {
    await openPortfolio(page);
    await expect(page.getByTestId('story-title')).toBeVisible();
    // computed colours, so it holds in whichever theme the page opened in
    const ratio = await page.evaluate(() => {
      const channels = (css: string) => (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = ([red, green, blue]: number[]) => {
        const linear = (value: number) => {
          const unit = value / 255;
          return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
      };
      const kicker = document.querySelector('#storyCard h3')!.previousElementSibling!;
      const text = luminance(channels(getComputedStyle(kicker).color));
      const ground = luminance(channels(getComputedStyle(document.getElementById('storyCard')!).backgroundColor));
      return (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  test('no placeholder text on the page, in Georgian or English', async ({page}) => {
    await openPortfolio(page);
    await expect(page.getByTestId('story-title')).toBeVisible();
    // every year's card, then the whole page
    for (const {year} of YEARS) {
      await yearButton(page, year).click();
      expect(await page.locator('#storyCard').innerText()).not.toMatch(PLACEHOLDERS);
    }
    const georgian = await page.evaluate(() => document.body.innerText);
    expect(georgian).not.toMatch(PLACEHOLDERS);
    expect(georgian).toContain('© 2026 გიორგი მერებაშვილი');
    expect(await attributeText(page)).not.toMatch(PLACEHOLDERS);

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Timeline', exact: true})).toBeVisible();
    for (const {year} of YEARS) {
      await yearButton(page, year).click();
      expect(await page.locator('#storyCard').innerText()).not.toMatch(PLACEHOLDERS);
    }
    const english = await page.evaluate(() => document.body.innerText);
    expect(english).not.toMatch(PLACEHOLDERS);
    expect(english).toContain('© 2026 Giorgi Merebashvili');
    expect(await attributeText(page)).not.toMatch(PLACEHOLDERS);
  });

  test('no dialog the page can open carries placeholder text, in Georgian or English', async ({page}) => {
    // 4 focus areas + 6 rows' centre cards + the gallery's stories + the top 10, opened and closed in both languages
    test.setTimeout(240_000);
    await openPortfolio(page);
    await expect(page.getByTestId('story-title')).toBeVisible();
    const card = page.locator('#storyCard');
    const dialog = portfolioDialog(page);

    const scan = async (opener: Locator) => {
      await opener.click();
      await expect(dialog).toBeVisible();
      expect(await dialog.innerText()).not.toMatch(PLACEHOLDERS);
      // alt/title/aria-label of the whole page, dialog included
      expect(await attributeText(page)).not.toMatch(PLACEHOLDERS);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
    };

    for (const language of ['ka', 'en']) {
      if (language === 'en') await page.getByRole('button', {name: 'EN', exact: true}).click();
      // every focus-area button of every year (2018: 2, 2023: 2; the milestone years have none) and every top 10
      // building a year lists
      let focusAreas = 0;
      for (const {year} of YEARS) {
        await yearButton(page, year).click();
        const buttons = card.locator('button');
        const count = await buttons.count();
        for (let index = 0; index < count; index++) await scan(buttons.nth(index));
        focusAreas += count;
      }
      // … and the first work of every direction (the staircase's steps)
      const firstWorks = directionLines().reduce((sum, line) => sum + line.first.length, 0);
      expect(focusAreas, `focus areas in ${language}`).toBe(4 + firstWorks + YEARS.reduce((sum, {objects}) => sum + (objects?.length ?? 0), 0));
      // every expertise row's centre card
      const centres = page.getByTestId('expertise-centre-card');
      const rows = await centres.count();
      expect(rows, `expertise rows in ${language}`).toBeGreaterThan(0);
      for (let index = 0; index < rows; index++) await scan(centres.nth(index));
      // every gallery story (a story card carries a title; the strip's arrows do not)
      const stories = page.locator('#gallery button[title]');
      expect(await stories.count(), `gallery stories in ${language}`).toBe(GALLERY_ITEMS.length);
      for (let index = 0; index < GALLERY_ITEMS.length; index++) await scan(stories.nth(index));
      // every building of the top 10
      const tops = page.locator('#top button');
      expect(await tops.count(), `top 10 in ${language}`).toBe(TOP_OBJECTS.length);
      for (let index = 0; index < TOP_OBJECTS.length; index++) await scan(tops.nth(index));
    }
  });

  test('awards have no section and no nav link while empty; the menu follows the page, every link has a target', async ({page}) => {
    await openPortfolio(page);
    await expect(page.locator('#awards')).toHaveCount(0);
    await expect(page.locator('a[href="#awards"]')).toHaveCount(0);
    const nav = page.getByRole('navigation', {name: 'მთავარი მენიუ'});
    await expect(nav.locator('a')).toHaveText([
      'მთავარი',
      'თაიმლაინი',
      'მიმართულებები',
      'რეკომენდაციები',
      'TOP 10',
      'პარტნიორები',
      // owner, 13.12.2026, on the Sazeo band: „ზედმეტია წაშალე“ — no section, no link; and on „კონტაქტი“: „ეს წაშალე,
      // ლინკდინი და ფოსტა უკვე საკმარისია“ — the icons beside the menu lead there, the section still closes the page
      'გალერეა'
    ]);
    await expect(page.locator('#sazeo')).toHaveCount(0);
    await expect(page.locator('#contact')).toHaveCount(1);
    // each link's target exists, and the targets come down the page in the menu's order
    const inOrder = await nav.evaluate((element) => {
      const targets = Array.from(element.querySelectorAll('a')).map((link) => document.querySelector(link.getAttribute('href')!));
      return targets.every(Boolean) && targets.every((target, index) => index === 0 || !!(targets[index - 1]!.compareDocumentPosition(target!) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
    expect(inOrder).toBe(true);

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByRole('navigation', {name: 'Main menu'}).locator('a')).toHaveText([
      'Home',
      'Timeline',
      'Expertise',
      'Recommendations',
      'TOP 10',
      'Partners',
      'Gallery'
    ]);
  });

  test('contact shows the e-mail and nothing placeholder', async ({page}) => {
    await openPortfolio(page);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', {name: 'ceo@sazeo.io'})).toHaveAttribute('href', 'mailto:ceo@sazeo.io');
    await expect(contact.locator('p')).toHaveCount(0);
  });

  /**
   * Owner, 13.12.2026: „ლინკდინი და მეილი“ (icons in the header), „აქ ლინკდინის იკონი დასვი და ბმული“ (contact) and
   * the address: „esaa … george winner unda iyos“.
   */
  test('the header and the contact carry the e-mail and his LinkedIn, which opens in a new tab', async ({page}) => {
    await openPortfolio(page);
    const header = page.locator('header');
    const profile = 'https://www.linkedin.com/in/george-winner-06929a35/';
    // in the header, icons named for a screen reader, right after the menu and before the theme and language buttons
    await expect(header.getByRole('link', {name: 'ელფოსტა: ceo@sazeo.io'})).toHaveAttribute('href', 'mailto:ceo@sazeo.io');
    await expect(header.getByRole('link', {name: 'LinkedIn'})).toHaveAttribute('href', profile);
    const order = await header.evaluate((element) => {
      const links = element.querySelector('[data-testid="contact-links"]')!;
      const nav = element.querySelector('nav')!;
      const theme = element.querySelector('button[aria-label="თემის შეცვლა"]')!;
      return [nav, links, theme].map((node) => Math.round(node.getBoundingClientRect().left));
    });
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
    // „კონტაქტები მიწიე“: right after the menu's last link, where „კონტაქტი“ stood, the header's 24px from it
    const after = await header.evaluate((element) => {
      const links = element.querySelector('nav')!.querySelectorAll('a');
      return Math.round(element.querySelector('[data-testid="contact-links"]')!.getBoundingClientRect().left - links[links.length - 1].getBoundingClientRect().right);
    });
    expect(after).toBe(24);
    // the menu and the icons stand together in the middle: as far from the name as from the theme and language buttons
    const sides = await header.evaluate((element) => {
      const row = element.querySelector('nav')!.parentElement!;
      const box = (node: Element) => node.getBoundingClientRect();
      return [
        box(element.querySelector('nav')!).left - box(row.firstElementChild!).right,
        box(row.lastElementChild!).left - box(element.querySelector('[data-testid="contact-links"]')!).right
      ].map(Math.round);
    });
    expect(Math.abs(sides[0] - sides[1]), `${sides}`).toBeLessThanOrEqual(1);
    expect(sides[0]).toBeGreaterThan(24);
    for (const icon of await header.getByTestId('contact-links').locator('a').all()) {
      await expect(icon).toHaveCSS('width', '32px');
      await expect(icon).toHaveCSS('height', '32px');
      await expect(icon.locator('svg')).toHaveCount(1);
      // „იკონები 30%-ით გაზარდე“: 20px, they were 16
      await expect(icon.locator('svg')).toHaveAttribute('width', '20');
    }
    // in the contact, the icon beside the words; LinkedIn opens in a new tab and tells it nothing of this page
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', {name: 'LinkedIn'})).toHaveAttribute('href', profile);
    for (const link of [header.getByRole('link', {name: 'LinkedIn'}), contact.getByRole('link', {name: 'LinkedIn'})]) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    await expect(page.locator('a[href*="linkedin"]')).toHaveCount(2);
    // the header still fits one line beside the menu
    expect(await header.evaluate((element) => element.getBoundingClientRect().height)).toBe(52);
  });

  test('on a phone the e-mail and LinkedIn icons end the menu\'s row, and the header keeps two rows', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await openPortfolio(page);
    const header = await page.locator('header').evaluate((element) => {
      const top = (selector: string) => Math.round(element.querySelector(selector)!.getBoundingClientRect().top);
      const nav = element.querySelector('nav')!.getBoundingClientRect();
      const links = element.querySelector('[data-testid="contact-links"]')!.getBoundingClientRect();
      return {
        height: Math.round(element.getBoundingClientRect().height),
        rowOne: top('button[aria-label="თემის შეცვლა"]') < nav.top && top(':scope > div') < nav.top,
        sameRow: links.top < nav.bottom && links.bottom > nav.top,
        after: links.left >= nav.right,
        inside: links.right <= document.documentElement.clientWidth
      };
    });
    expect(header).toEqual({height: 90, rowOne: true, sameRow: true, after: true, inside: true});
  });

  test('every company logo loads and has an alt text', async ({page}) => {
    await openPortfolio(page);
    const logos = page.getByRole('group', {name: 'კომპანიები'}).locator('img');
    // five companies; Stepup has no logo file and engineers.ge's „E“ went („ენჯინეერს.გე დააწერე“): their names instead
    // in the work's own order (owner, 13.12.2026: „ლოგიკურად დაალაგე: ცოდნის გაზიარება, პროექტირება, წარმოება,
    // მონტაჟები“), and nothing written under the logos („არ ვარგა, ეგ ტექსტი მოაშორე — მონტაჟები და აშ“)
    const group = page.getByRole('group', {name: 'კომპანიები'});
    await expect(group.locator('strong')).toHaveText(['engineers.ge', 'Stepup', 'KAYA', 'KAYA Engineering', 'Sazeo']);
    await expect(group).not.toContainText('მონტაჟ');
    expect(await group.evaluate((element) => Array.from(element.querySelectorAll(':scope > div > *')).map((card) => card.children.length))).toEqual([3, 3, 3, 3, 3]);
    await expect(logos).toHaveCount(3);
    for (let index = 0; index < 3; index++) {
      const logo = logos.nth(index);
      await logo.scrollIntoViewIfNeeded();
      await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      await expect(logo).toHaveAttribute('alt', /\S/);
      await expect(logo).toHaveAttribute('alt', /ლოგო$/);
    }
    // KAYA Engineering has its own logo now (the owner's kaya-engineering.com KAIAA.png, 13.12.2026)
    await expect(logos.nth(1)).toHaveAttribute('alt', 'KAYA Engineering ლოგო');
    // no demo photo is left behind
    expect(await logos.evaluateAll((images) => images.map((img) => (img as HTMLImageElement).src))).toEqual([
      expect.stringContaining('/georgemerebashvili/logos/kaya.webp'),
      expect.stringContaining('/georgemerebashvili/logos/kaya-engineering.webp'),
      // owner, 13.12.2026: sazeo.io's own wordmark („ეს ლოგო“), not the app's check mark
      expect.stringContaining('/georgemerebashvili/logos/sazeo-wordmark.webp')
    ]);
  });

  /** Owner, 13.12.2026: „ლოგოებს კაიას, სტეპაპს და აშ რომ დააჭერ საიტი ცალკე ფანჯარაში გახსენი“. */
  test('a company card opens its site in a new tab; one with no known site is not a link', async ({page}) => {
    await openPortfolio(page);
    const group = page.getByRole('group', {name: 'კომპანიები'});
    const links = group.getByRole('link');
    // each card: its name, and the site it opens (none for Stepup)
    expect(
      await group.locator(':scope > div > *').evaluateAll((cards) =>
        cards.map((card) => [card.querySelector('strong')!.textContent, card instanceof HTMLAnchorElement ? card.href : null])
      )
    ).toEqual([
      ['engineers.ge', 'https://engineers.ge/'],
      ['Stepup', null],
      ['KAYA', 'https://kaya.ge/'],
      ['KAYA Engineering', 'https://kaya-engineering.com/'],
      ['Sazeo', 'https://sazeo.io/']
    ]);
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    // stepup.ge had no DNS record on 13.12.2026: Stepup's card stays a card
    await expect(group.locator(':scope > div > div', {hasText: 'Stepup'})).toHaveCount(1);
    await expect(group.locator('a', {hasText: 'Stepup'})).toHaveCount(0);
    // the keyboard reaches each and sees where it is
    await links.first().focus();
    await expect(links.first()).toHaveCSS('outline-style', 'solid');
  });

  test('a name set as text fits its tile at every width: engineers.ge and STEPUP', async ({page}) => {
    for (const [width, height] of [[1512, 744], [1280, 720], [1100, 700], [951, 700], [800, 700], [701, 700], [390, 844], [360, 800]] as const) {
      await page.setViewportSize({width, height});
      await openPortfolio(page);
      const words = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#home [role="group"] [aria-hidden="true"]')).map((word) => {
          const range = document.createRange();
          range.selectNodeContents(word);
          const text = range.getBoundingClientRect();
          const tile = word.parentElement!.getBoundingClientRect();
          return {
            text: word.textContent,
            inside: text.left >= tile.left - 0.5 && text.right <= tile.right + 0.5,
            size: parseFloat(getComputedStyle(word).fontSize),
            // the word's width against its tile's, for the failure message
            widths: `${Math.round(text.width * 10) / 10}/${Math.round(tile.width * 10) / 10}`
          };
        })
      );
      expect(words.map((word) => word.text), `${width}`).toEqual(['engineers.ge', 'STEPUP']);
      expect(words.every((word) => word.inside), `${width}: ${JSON.stringify(words)}`).toBe(true);
      // as wide as the tile, like the logos beside it, and never under 10px (engineers.ge is 10.9px in the
      // five-across row at 951px)
      expect(words.every((word) => word.size >= 10), `${width}: ${JSON.stringify(words)}`).toBe(true);
      // nothing under the logos any more (13.12.2026): each logo's tile in the middle of its card, as much room above
      // it as below
      const rooms = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#home [role="group"] > div > *')).map((card) => {
          const [outer, inner] = [card.getBoundingClientRect(), card.querySelector('div')!.getBoundingClientRect()];
          return Math.round(Math.abs(inner.top - outer.top - (outer.bottom - inner.bottom)));
        })
      );
      expect(rooms.every((room) => room <= 1), `${width}: ${rooms}`).toBe(true);
    }
  });

  /** Owner, 13.12.2026: „ლოგოს კონტენტი გაამკრთალე როგორც ზედა ქარდებია“. */
  test('the company logos are dimmed like the figures\' tiles, and come up under the mouse', async ({page}) => {
    // the cards along the bottom (below 1440px) stand on the figures' veil; the rail beside the photo shows the logos alone
    await page.setViewportSize({width: 1280, height: 720});
    await openPortfolio(page);
    const look = await page.evaluate(() => {
      const tile = getComputedStyle(document.querySelector('[data-testid="hero-stats"] li')!);
      const thumbs = Array.from(document.querySelectorAll('#home [role="group"] > div:last-child > * > div')).map((thumb) => {
        const style = getComputedStyle(thumb);
        const art = thumb.firstElementChild!;
        return {background: style.backgroundColor, shadow: style.boxShadow, opacity: getComputedStyle(art).opacity, filter: getComputedStyle(art).filter};
      });
      return {tile: {background: tile.backgroundColor, shadow: tile.boxShadow}, thumbs};
    });
    expect(look.thumbs).toHaveLength(5);
    for (const thumb of look.thumbs) {
      // the figures' own veil, not the white plate the logos stood on
      expect(thumb.background).toBe(look.tile.background);
      expect(thumb.shadow).toBe(look.tile.shadow);
      expect(thumb.opacity).toBe('0.72');
    }
    // the three logo files are drawn light grey; Stepup's and engineers.ge's names are light text
    expect(look.thumbs.filter((thumb) => thumb.filter === 'invert(1) grayscale(1)')).toHaveLength(3);
    const card = page.getByRole('group', {name: 'კომპანიები'}).locator('img').first();
    await card.hover();
    await expect.poll(() => card.evaluate((img) => getComputedStyle(img).opacity)).toBe('1');
    // „ლოგოების … სვეტი“ (variant d): from 1440px no veil, no frame — the same dimmed logos on the navy
    await page.mouse.move(0, 0);
    await page.setViewportSize({width: 1512, height: 744});
    await expect.poll(() => card.evaluate((img) => getComputedStyle(img).opacity)).toBe('0.72');
    const rail = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#home [role="group"] > div:last-child > *')).map((card) => {
        const thumb = getComputedStyle(card.firstElementChild!);
        return {card: getComputedStyle(card).backgroundColor, thumb: thumb.backgroundColor, shadow: thumb.boxShadow, opacity: getComputedStyle(card.firstElementChild!.firstElementChild!).opacity};
      })
    );
    expect(rail).toEqual(Array(5).fill({card: 'rgba(0, 0, 0, 0)', thumb: 'rgba(0, 0, 0, 0)', shadow: 'none', opacity: '0.72'}));
  });

  test('starts in English when the site language cookie is "en"', async ({page, context, baseURL}) => {
    // `lang` is the site's own locale cookie (i18n/routing.ts), written by the nav's language switch
    await context.addCookies([{name: 'lang', value: 'en', url: baseURL ?? 'http://localhost:3001'}]);
    await openPortfolio(page);
    await expect(page.getByRole('button', {name: 'Timeline', exact: true})).toBeVisible();
    await expect(page.getByRole('button', {name: 'EN', exact: true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('the EN toggle switches the page language', async ({page}) => {
    await openPortfolio(page);
    await expect(page.getByRole('button', {name: 'თაიმლაინი', exact: true})).toBeVisible();

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Timeline', exact: true})).toBeVisible();
    await expect(page.getByRole('heading', {level: 1})).toHaveText(/Giorgi\s*Merebashvili/);
    await expect(page.getByRole('button', {name: 'EN', exact: true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', {name: 'ქარ', exact: true}).click();
    await expect(page.getByRole('button', {name: 'თაიმლაინი', exact: true})).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ka');
  });

  test('the centre expertise card opens the dialog; Escape closes it and returns focus', async ({page}) => {
    await openPortfolio(page);
    const card = page.getByTestId('expertise-centre-card').first();
    await card.click();

    // the portfolio dialog, by its name (the h2): the cookie banner is a dialog too
    const dialog = page.getByRole('dialog', {name: 'ბიზნეს-ცენტრი, თბილისი'});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', {name: 'ბიზნეს-ცენტრი, თბილისი'})).toBeVisible();
    // a work card's dialog shows its photo, its year and row, and the photo's author and licence
    await expect(dialog.getByRole('img', {name: 'ბიზნეს-ცენტრი, თბილისი'})).toHaveCount(1);
    await expect(dialog).toContainText('2019 · პროექტირება');
    await expect(dialog).toContainText('Wikimedia Commons');
    expect(await dialog.innerText()).not.toMatch(PLACEHOLDERS);

    // the dialog paints above the cookie banner: the bottom edge of the screen is not the banner
    expect(
      await page.evaluate(
        () => !!document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 8)?.closest('[aria-label="Cookie consent"]')
      )
    ).toBe(false);

    // focus moves into the dialog and neither Tab nor Shift+Tab can leave it: from the dialog, Shift+Tab lands on
    // its last control and Tab from there wraps to its first (without the trap, Tab goes on to the cookie banner
    // and Shift+Tab back into the page)
    const close = dialog.getByRole('button', {name: 'დახურვა'});
    const next = dialog.getByRole('button', {name: 'შემდეგი ფოტო'});
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(next).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(next).toBeFocused();
    for (let press = 0; press < 9; press++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((box) => box.contains(document.activeElement))).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(card).toBeFocused();
  });

  test('a side expertise card re-centres its row and keeps keyboard focus', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]').first();
    const centre = row.getByTestId('expertise-centre-card');
    await expect(centre).toContainText('ბიზნეს-ცენტრი, თბილისი');

    // the copies of a card that are off the stage are aria-hidden: this is the one right of the centre
    await row.getByRole('button', {name: /სასტუმრო, ბათუმი/}).first().click();
    await expect(centre).toContainText('სასტუმრო, ბათუმი');
    await expect(centre).toBeFocused();
  });

  test('the row arrows move the carousel', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]').first();
    const centre = row.getByTestId('expertise-centre-card');
    await row.getByRole('button', {name: 'შემდეგი სლაიდი'}).click();
    await expect(centre).toContainText('სასტუმრო, ბათუმი');
    await row.getByRole('button', {name: 'წინა სლაიდი'}).click();
    await expect(centre).toContainText('ბიზნეს-ცენტრი, თბილისი');
  });

  test('the Expertise nav link has a target and, with JavaScript, opens the rows\' menu instead of jumping', async ({page}) => {
    await openPortfolio(page);
    await expect(page.locator('#expertise')).toHaveCount(1);
    const link = page.getByRole('link', {name: 'მიმართულებები'});
    await expect(link).toHaveAttribute('href', '#expertise');
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    await expect(page).not.toHaveURL(/#expertise$/);
  });
});

test.describe('portfolio page on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('the page does not scroll sideways and the story card sits inside the screen', async ({page}) => {
    await openPortfolio(page);
    await expect(page.locator('#storyCard')).toBeVisible();
    for (const {year} of YEARS) {
      await yearButton(page, year).click();
      // measure only once the card shows THIS year (the title is visible for the previous year too)
      await expect(page.locator('#storyCard strong').first()).toHaveText(String(year));
      await expect(page.getByTestId('story-title')).toBeVisible();
      const fit = await page.evaluate(() => {
        const root = document.documentElement;
        const panel = document.getElementById('storyCard')!;
        const card = panel.getBoundingClientRect();
        const band = panel.firstElementChild!.getBoundingClientRect();
        const stamp = panel.querySelector('strong')!.getBoundingClientRect();
        return {
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          left: card.left,
          right: card.right,
          yearIndent: stamp.left - band.left,
          minHeight: getComputedStyle(panel).minHeight
        };
      });
      expect(fit.scrollWidth, `year ${year}`).toBeLessThanOrEqual(fit.clientWidth + 1);
      expect(fit.left, `year ${year}`).toBeGreaterThanOrEqual(0);
      expect(fit.right, `year ${year}`).toBeLessThanOrEqual(fit.clientWidth + 1);
      // the big year sits at the left edge of its band (20px padding), like the text below it, not centred
      expect(fit.yearIndent, `year ${year}`).toBeLessThanOrEqual(24);
      // no empty strip under a short card
      expect(fit.minHeight, `year ${year}`).toBe('0px');
    }
  });

  test('the portrait fills its box with no empty band above or below it', async ({page}) => {
    await openPortfolio(page);
    const layout = await heroLayout(page);
    // the box had the ratio 1120/1366 while portrait.webp is 1148x1371: a ~10px band on a 390px phone
    expect(Math.abs(layout.portraitWidth - layout.pictureWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.portraitHeight - layout.pictureHeight)).toBeLessThanOrEqual(1);
  });

  test('the company logos fit their cards', async ({page}) => {
    await openPortfolio(page);
    const logos = page.getByRole('group', {name: 'კომპანიები'}).locator('img');
    await expect(logos).toHaveCount(3);
    for (let index = 0; index < 3; index++) {
      const logo = logos.nth(index);
      await logo.scrollIntoViewIfNeeded();
      await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      const drawn = await logo.evaluate((element) => {
        const img = element as HTMLImageElement;
        const tile = img.closest('div')!.getBoundingClientRect();
        const box = img.getBoundingClientRect();
        // object-fit: contain draws the whole picture at the largest size that fits the box
        const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
        return {
          fit: getComputedStyle(img).objectFit,
          inside: box.left >= tile.left - 1 && box.right <= tile.right + 1 && box.top >= tile.top - 1 && box.bottom <= tile.bottom + 1,
          artworkWidth: img.naturalWidth * scale,
          artworkHeight: img.naturalHeight * scale
        };
      });
      expect(drawn.fit, `logo ${index}`).toBe('contain');
      expect(drawn.inside, `logo ${index}`).toBe(true);
      // the artwork itself, not its box, is legible: the KAYA wordmark is ~88x14 here, the Sazeo mark ~48x48
      expect(drawn.artworkWidth, `logo ${index}`).toBeGreaterThanOrEqual(40);
      expect(drawn.artworkHeight, `logo ${index}`).toBeGreaterThanOrEqual(10);
    }
  });
});

/**
 * Where the hero draws the portrait and its copy, and how far down the year strip's milestone icons reach.
 * The portrait is object-fit: contain, so its drawn size is computed from its own pixels, not read off the box.
 */
const heroLayout = async (page: Page) => {
  const portrait = page.locator('#home img').first();
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  return page.evaluate(() => {
    const hero = document.getElementById('home')!;
    const picture = hero.children[0].getBoundingClientRect();
    const copyElement = hero.children[1];
    const copy = copyElement.getBoundingClientRect();
    const img = hero.querySelector('img')!;
    const box = img.getBoundingClientRect();
    const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    // the text's wrapper draws no box of its own on the wide hero (display: contents): its lines are measured instead
    const lines = [...copyElement.children]
      .flatMap((child) => (getComputedStyle(child).display === 'contents' ? [...child.children] : [child]))
      .map((child) => child.getBoundingClientRect());
    const icons = [...document.querySelectorAll('#timeline [class*="milestoneIcons"]')].map(
      (element) => element.getBoundingClientRect().bottom
    );
    return {
      heroHeight: hero.getBoundingClientRect().height,
      pictureLeft: picture.left,
      pictureWidth: picture.width,
      pictureHeight: picture.height,
      portraitLeft: box.left + (box.width - img.naturalWidth * scale) / 2,
      portraitWidth: img.naturalWidth * scale,
      portraitHeight: img.naturalHeight * scale,
      copyLeft: copy.left,
      // room left above the first and below the last line of the copy: negative = clipped by the hero
      copyRoomTop: Math.min(...lines.map((line) => line.top)) - copy.top,
      copyRoomBottom: copy.bottom - Math.max(...lines.map((line) => line.bottom)),
      iconCount: icons.length,
      iconsBottom: Math.max(...icons),
      viewportHeight: innerHeight
    };
  });
};

/**
 * Owner, 13.12.2026: the portrait goes to the left edge and the hero a little lower, so the timeline shows on
 * the first screen. 1512x744 is the owner's own window, where the hero was 575px and the milestone icons ended at
 * 747px, below the screen, with a 77px empty band on each side of the portrait.
 */
test.describe('portfolio hero on the owner\'s laptop window', () => {
  test.use({viewport: {width: 1512, height: 744}});

  for (const lang of ['ka', 'en'] as const) {
    test(`${lang}: the portrait touches the left edge and the year strip is on the first screen`, async ({page, context, baseURL}) => {
      await context.addCookies([{name: 'lang', value: lang, url: baseURL ?? 'http://localhost:3001'}]);
      await openPortfolio(page);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const layout = await heroLayout(page);

      // the portrait fills its column edge to edge: no empty band beside it, so the copy starts where it ends
      expect(layout.pictureLeft).toBe(0);
      expect(Math.abs(layout.portraitLeft - layout.pictureLeft)).toBeLessThanOrEqual(1);
      expect(Math.abs(layout.portraitWidth - layout.pictureWidth)).toBeLessThanOrEqual(1);
      expect(Math.abs(layout.portraitHeight - layout.pictureHeight)).toBeLessThanOrEqual(1);
      expect(Math.abs(layout.copyLeft - layout.pictureWidth)).toBeLessThanOrEqual(1);

      // a little lower, not a different page: 575px before, 540px now — and the figures beside the text, the degrees
      // and the growth line fit in it without making it taller
      expect(layout.heroHeight).toBe(540);

      // the whole year strip, milestone icons included, is on the first screen
      expect(layout.iconCount).toBeGreaterThan(0);
      expect(layout.iconsBottom).toBeLessThanOrEqual(layout.viewportHeight);

      // the lower hero keeps air around its copy (the company cards are its last line): with the design's old
      // gaps the copy filled the 540px hero to the pixel, the name touching the top edge
      expect(layout.copyRoomTop).toBeGreaterThanOrEqual(16);
      expect(layout.copyRoomBottom).toBeGreaterThanOrEqual(16);
    });
  }
});

test.describe('portfolio hero on a small laptop window', () => {
  test.use({viewport: {width: 1280, height: 720}});

  test('the hero copy is not clipped', async ({page}) => {
    await openPortfolio(page);
    const layout = await heroLayout(page);
    // with the design's old gaps the copy was 10px taller than the 486px hero here: the top of the name was cut off
    expect(layout.copyRoomTop).toBeGreaterThanOrEqual(0);
    expect(layout.copyRoomBottom).toBeGreaterThanOrEqual(0);
  });
});

test.describe('portfolio hero on a tall window', () => {
  test.use({viewport: {width: 1920, height: 1080}});

  test('keeps the design\'s full 620px hero and the portrait still fills its column', async ({page}) => {
    await openPortfolio(page);
    const layout = await heroLayout(page);
    expect(layout.heroHeight).toBe(620);
    expect(layout.pictureLeft).toBe(0);
    expect(Math.abs(layout.portraitWidth - layout.pictureWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.portraitHeight - layout.pictureHeight)).toBeLessThanOrEqual(1);
    expect(layout.copyRoomTop).toBeGreaterThanOrEqual(0);
    expect(layout.copyRoomBottom).toBeGreaterThanOrEqual(0);
  });
});

/** Where the header, the timeline's title + strip row, its title and its strip are on screen right now. */
const pinState = (page: Page) =>
  page.evaluate(() => {
    const box = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return {top: rect.top, bottom: rect.bottom};
    };
    const upper = document.querySelector('#timeline > div')!;
    return {
      header: box(document.querySelector('header')!),
      upper: {...box(upper), pinned: upper.hasAttribute('data-pinned')},
      title: box(upper.firstElementChild!),
      strip: {...box(upper.lastElementChild!), pinned: upper.lastElementChild!.hasAttribute('data-pinned')}
    };
  });

const scrollToRow = async (page: Page, index: number) => {
  await page.evaluate((index) => {
    document.querySelectorAll('#expertise > section')[index].scrollIntoView({block: 'center', behavior: 'instant'});
  }, index);
  // the pinned flag is set on the next animation frame after the scroll
  await page.waitForTimeout(200);
};

/** Owner, 13.12.2026: „რომ ავსქროლავ, ის ზემოთ დატოვე დროის მონაკვეთი“ — the year strip stays on top while scrolling. */
test.describe('the year strip stays under the header while the timeline scrolls', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('on a laptop the title + strip row pins below the header', async ({page}) => {
    await openPortfolio(page);
    const before = await pinState(page);
    expect(before.upper.pinned).toBe(false);

    await scrollToRow(page, 3);
    const pinned = await pinState(page);
    expect(Math.abs(pinned.upper.top - pinned.header.bottom)).toBeLessThanOrEqual(1);
    expect(pinned.upper.pinned).toBe(true);
    // 8px of air between the header and the pinned title
    expect(pinned.title.top - pinned.header.bottom).toBeGreaterThanOrEqual(7);

    await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
    await page.waitForTimeout(200);
    expect((await pinState(page)).upper.pinned).toBe(false);
  });

  // owner, 13.12.2026: „თაიმლაინი მაინც რომ არ დაიმალოს და სულ ჩანდეს, სანამ ამ ღილაკს არ დააჭერ“
  test('the row stays pinned over the whole page and nothing under it moves; „თაიმლაინი“ lets it go and pins it again', async ({page}) => {
    await openPortfolio(page);
    const pageY = (selector: string) => page.evaluate((selector) => Math.round(document.querySelector(selector)!.getBoundingClientRect().top + window.scrollY), selector);
    const atTop = async () => {
      const state = await pinState(page);
      return state.upper.pinned && Math.abs(state.upper.top - state.header.bottom) <= 1;
    };
    const held = () => page.evaluate(() => document.querySelector('#timeline > div')!.hasAttribute('data-held'));
    const contact = await pageY('#contact');
    const story = page.locator('#timeline > div').nth(2);
    const storyGap = async () => {
      const [box, state] = await Promise.all([story.boundingBox(), pinState(page)]);
      return box === null ? NaN : Math.round(box.y - state.upper.bottom);
    };
    // how the year's story stands under the row in the page's own layout
    const gap = await storyGap();
    const toggle = page.getByRole('button', {name: 'თაიმლაინი', exact: true});
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    for (const target of ['#expertise', '#recommendations', '#partners', '#contact']) {
      await page.evaluate((target) => document.querySelector(target)!.scrollIntoView({block: 'start', behavior: 'instant'}), target);
      await expect.poll(atTop).toBe(true);
    }
    expect(await held()).toBe(true);
    // held fixed past the timeline's end, it leaves its place to a placeholder: the page below does not move
    expect(await pageY('#contact')).toBe(contact);

    // „თაიმლაინი“ lets it go: it stays in the timeline, far above; the page does not move
    const y = await settle(page);
    const box = (await toggle.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await pinState(page)).upper.bottom < 0).toBe(true);
    expect(await held()).toBe(false);
    expect((await pinState(page)).upper.pinned).toBe(false);
    expect(await pageY('#contact')).toBe(contact);
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(y);

    // and pins it again, right where the reader is
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(atTop).toBe(true);
    expect(await pageY('#contact')).toBe(contact);

    // a year picked there shows its story: the page goes back up until the story stands under the pinned row as it
    // does when the timeline is read from its start
    await yearButton(page, 1992).click();
    await expect(page.getByTestId('story-title')).toHaveText('სკოლა');
    await expect.poll(atTop).toBe(true);
    await expect.poll(storyGap).toBe(gap);

    // back at the top of the page the row stands in its own place again
    await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
    await expect.poll(async () => (await pinState(page)).upper.pinned).toBe(false);
    expect(await held()).toBe(false);
  });

  test('a row chosen from the directions menu lands below the pinned row, not under it', async ({page}) => {
    await openPortfolio(page);
    await page.locator('a[href="#expertise"]').click();
    await settle(page);
    await page.locator('header').getByRole('button', {name: '01 / 06 · პროექტირება'}).click();
    const firstLabel = page.locator('#expertise > section').first().locator('div').first();
    await expect
      .poll(async () => {
        const [label, state] = await Promise.all([firstLabel.boundingBox(), pinState(page)]);
        return state.upper.pinned && label !== null && label.y >= state.upper.bottom;
      })
      .toBe(true);
  });
});

/** Owner, 13.12.2026: „რომ ავწევ, ჩემი სურათი გამოაჩინე ზემოთ, პატარაზე“. */
test.describe('the small portrait in the pinned row', () => {
  test.use({viewport: {width: 1512, height: 744}});

  const portraitState = (page: Page) =>
    page.evaluate(() => {
      const title = document.querySelector('#timeline h2')!.parentElement!;
      const upper = title.parentElement!;
      const portrait = title.querySelector('img')!.parentElement!;
      const range = document.createRange();
      range.selectNodeContents(title.querySelector('h2')!);
      const text = range.getBoundingClientRect();
      const box = portrait.getBoundingClientRect();
      const img = portrait.querySelector('img')!;
      return {
        pinned: upper.hasAttribute('data-pinned'),
        opacity: Number(getComputedStyle(portrait).opacity),
        loaded: img.complete && img.naturalWidth > 0,
        width: box.width,
        textClear: text.left - box.right,
        // the title's paragraphs that can be seen (the growth line fades out while the row is pinned)
        subtitle: Array.from(title.querySelectorAll('p')).filter((p) => getComputedStyle(p).opacity !== '0').length,
        stripClear: upper.lastElementChild!.getBoundingClientRect().left - text.right,
        height: upper.getBoundingClientRect().height
      };
    });

  test('appears beside the title only while the row is pinned, and the row keeps its height', async ({page}) => {
    await openPortfolio(page);
    const top = await portraitState(page);
    expect(top.pinned).toBe(false);
    expect(top.opacity).toBe(0);

    await scrollToRow(page, 3);
    // its fade-in is 0.3s
    await expect.poll(async () => (await portraitState(page)).opacity).toBe(1);
    const pinned = await portraitState(page);
    expect(pinned.pinned).toBe(true);
    expect(pinned.loaded).toBe(true);
    // „წაშალე [the subtitle] და სურათი ოდნავ გაადიდე“
    expect(pinned.width).toBe(64);
    await expect.poll(async () => (await portraitState(page)).subtitle).toBe(0);
    expect(top.subtitle).toBe(1);
    // the title moves over for it and still ends before the year strip
    expect(pinned.textClear).toBeGreaterThanOrEqual(8);
    expect(pinned.stripClear).toBeGreaterThanOrEqual(16);
    // only transforms and opacity change: nothing under the row moves when it pins
    expect(pinned.height).toBe(top.height);
  });
});

test.describe('the year strip on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('only the strip pins, right under the two-line header; the title scrolls away', async ({page}) => {
    await openPortfolio(page);
    await scrollToRow(page, 3);
    const state = await pinState(page);
    // the phone header wraps to two lines: the strip pins under its real height, not under a fixed 52px
    expect(state.header.bottom).toBeGreaterThan(60);
    expect(Math.abs(state.strip.top - state.header.bottom)).toBeLessThanOrEqual(1);
    expect(state.strip.pinned).toBe(true);
    expect(state.title.bottom).toBeLessThanOrEqual(state.header.bottom);
  });

  test('the strip stays pinned over the whole page, the page under it does not move', async ({page}) => {
    await openPortfolio(page);
    const pageY = () => page.evaluate(() => Math.round(document.getElementById('contact')!.getBoundingClientRect().top + window.scrollY));
    const contact = await pageY();
    await page.evaluate(() => document.getElementById('contact')!.scrollIntoView({block: 'start', behavior: 'instant'}));
    await expect
      .poll(async () => {
        const state = await pinState(page);
        return state.strip.pinned && Math.abs(state.strip.top - state.header.bottom) <= 1;
      })
      .toBe(true);
    expect(await page.evaluate(() => document.querySelector('#timeline > div')!.lastElementChild!.hasAttribute('data-held'))).toBe(true);
    expect(await pageY()).toBe(contact);
  });
});

/** Owner, 13.12.2026: a sixth row under the five direction rows, „სხვადასხვა“, for certificates and photos. */
test.describe('the sixth row', () => {
  test('six rows are numbered out of six and the last is the owner\'s „სხვადასხვა“ row', async ({page}) => {
    await openPortfolio(page);
    const rows = page.locator('#expertise > section');
    await expect(rows).toHaveCount(6);
    await expect(rows.first().locator('div').first()).toHaveText(/^01 \/ 06 · /);
    const misc = rows.nth(5);
    // and, owner: „აქ დააწერე, რამდენი აქტივობაა“
    await expect(misc.locator('div').first()).toHaveText('06 / 06 · სხვადასხვა 5 აქტივობა');
    await expect(misc.getByTestId('expertise-centre-card')).toContainText('საინჟინრო გამოფენა');

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(misc.locator('div').first()).toHaveText('06 / 06 · Miscellaneous 5 activities');
  });
});

/** Owner, 13.12.2026: „ეს იკონი ასიმეტრიულია“ — the ‹ › characters sat 3-4px below the centre of their circles. */
test.describe('the round arrow buttons', () => {
  test('draw their arrow in the centre of the circle', async ({page}) => {
    await openPortfolio(page);
    const offsets = await page.evaluate(() =>
      [...document.querySelectorAll(
        ['წინა სლაიდი', 'შემდეგი სლაიდი', 'წინა წელი', 'შემდეგი წელი'].map((name) => `#timeline button[aria-label="${name}"]`).join(', ')
      )].map((button) => {
        const path = button.querySelector('svg path') as SVGPathElement | null;
        if (!path) return {label: button.getAttribute('aria-label'), dx: Infinity, dy: Infinity};
        // the drawn box: the path's own box, grown by half the stroke, in screen pixels
        const box = path.getBBox();
        const matrix = path.getScreenCTM()!;
        const half = parseFloat(getComputedStyle(path).strokeWidth) / 2;
        const inkX = matrix.e + (box.x + box.width / 2) * matrix.a;
        const inkY = matrix.f + (box.y + box.height / 2) * matrix.d;
        const circle = button.getBoundingClientRect();
        return {
          label: button.getAttribute('aria-label'),
          dx: inkX - (circle.left + circle.width / 2),
          dy: inkY - (circle.top + circle.height / 2),
          inkHeight: (box.height + 2 * half) * matrix.d
        };
      })
    );
    // 6 rows x 2 arrows + the year strip's 2
    expect(offsets).toHaveLength(14);
    for (const offset of offsets) {
      expect(Math.abs(offset.dx), String(offset.label)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(offset.dy), String(offset.label)).toBeLessThanOrEqual(0.5);
    }
  });
});

/** Owner, 13.12.2026: a work card is its photo, with the name and year under it and what was done in the corner. */
test.describe('the work cards', () => {
  test('show a photo, the name and year under it, and mechanical / electrical icons in the corner', async ({page}) => {
    await openPortfolio(page);
    const card = page.locator('section[aria-label="პროექტირება"]').getByTestId('expertise-centre-card');
    await card.scrollIntoViewIfNeeded();
    const photo = card.locator('img');
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(card.locator('strong')).toHaveText('ბიზნეს-ცენტრი, თბილისი');
    await expect(card).toContainText('2019');
    // owner: „ჯობია იკონს ტექსტი იყოს HVACR და LV“
    await expect(card.getByText('HVACR', {exact: true})).toBeVisible();
    await expect(card.getByText('LV', {exact: true})).toBeVisible();

    const layout = await card.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const stage = element.closest('[role="group"]')!.getBoundingClientRect();
      const photoBox = element.querySelector('img')!.getBoundingClientRect();
      const name = element.querySelector('strong')!.getBoundingClientRect();
      const icons = element.querySelector('[title]')!.parentElement!.getBoundingClientRect();
      return {
        photoOnTop: photoBox.top - box.top <= 2 && photoBox.width >= box.width - 4,
        nameUnderPhoto: name.top >= photoBox.bottom - 0.5 && name.bottom <= box.bottom + 0.5,
        // „კონტენტი არ ჩანს ქარდზე“: the stage (it clips) was 184px and cut the 216px card's name and year off
        cardInsideStage: box.top >= stage.top - 0.5 && box.bottom <= stage.bottom + 0.5,
        iconsTopRight: icons.top - box.top <= 16 && box.right - icons.right <= 16
      };
    });
    expect(layout).toEqual({photoOnTop: true, nameUnderPhoto: true, cardInsideStage: true, iconsTopRight: true});
    // a work with mechanical works only shows one badge
    const hotel = page.locator('section[aria-label="პროექტირება"]').getByRole('button', {name: /სასტუმრო, ბათუმი/}).first();
    await expect(hotel.getByText('HVACR', {exact: true})).toHaveCount(1);
    await expect(hotel.getByText('LV', {exact: true})).toHaveCount(0);
  });

  test('a clicked side card glides into the centre; the row does not jump', async ({page}) => {
    // owner, 13.12.2026: „რომ დავაჭერ უაზროდ დახტის, არადა მარცხნივ ან მარჯვნივ უნდა გადავიდეს ნელა, ანიმაციურად“
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    await row.scrollIntoViewIfNeeded();
    const glide = await row.evaluate(async (section) => {
      const stage = section.querySelector('[role="group"]')!;
      const cards = [...stage.querySelectorAll<HTMLElement>(':scope > button:not([aria-hidden])')];
      const card = cards.find((button) => button.textContent!.includes('სასტუმრო, ბათუმი'))!;
      const fromCentre = () => {
        const box = card.getBoundingClientRect();
        const area = stage.getBoundingClientRect();
        return box.left + box.width / 2 - (area.left + area.width / 2);
      };
      // transitionrun fires when a transition is created, however slow the machine is
      const moved = new Set<EventTarget>();
      stage.addEventListener('transitionrun', (event) => {
        if ((event as TransitionEvent).propertyName === 'transform') moved.add(event.target!);
      });
      const before = fromCentre();
      card.click();
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return {
        before,
        after: fromCentre(),
        // the clicked element itself is the one now in the centre (no other copy appears there)
        centred: card.dataset.testid === 'expertise-centre-card',
        cardGlided: moved.has(card),
        cardsGlided: cards.filter((button) => moved.has(button)).length,
        seconds: parseFloat(getComputedStyle(card).transitionDuration)
      };
    });
    expect(glide.before).toBeGreaterThan(100);
    expect(Math.abs(glide.after)).toBeLessThanOrEqual(1);
    expect(glide.centred).toBe(true);
    expect(glide.cardGlided).toBe(true);
    // all five cards on the stage slide together, and slowly enough to follow
    expect(glide.cardsGlided).toBe(5);
    expect(glide.seconds).toBeGreaterThanOrEqual(0.5);
  });

  test('a mouse drag moves the row one card and opens nothing', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    const centre = row.getByTestId('expertise-centre-card');
    const stage = row.getByRole('group');
    await stage.scrollIntoViewIfNeeded();
    const box = (await stage.boundingBox())!;
    const y = box.y + box.height / 2;

    // drag the centre card to the left: the next work comes to the centre
    await page.mouse.move(box.x + box.width * 0.55, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, y, {steps: 8});
    await page.mouse.up();
    await expect(centre).toContainText('სასტუმრო, ბათუმი');
    await expect(portfolioDialog(page)).toHaveCount(0);

    // and to the right: back
    await page.mouse.move(box.x + box.width * 0.3, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.55, y, {steps: 8});
    await page.mouse.up();
    await expect(centre).toContainText('ბიზნეს-ცენტრი, თბილისი');

    // a plain click on the centre card still opens it
    await centre.click();
    await expect(portfolioDialog(page)).toBeVisible();
  });

  test('a sideways trackpad swipe moves the row one card; scrolling up and down does not', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    const centre = row.getByTestId('expertise-centre-card');
    const stage = row.getByRole('group');
    await stage.scrollIntoViewIfNeeded();
    const box = (await stage.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

    // one swipe arrives as a burst of wheel events (300px of deltaX here): it is one card, not five
    for (let index = 0; index < 12; index++) await page.mouse.wheel(25, 0);
    await expect(centre).toContainText('სასტუმრო, ბათუმი');
    await page.waitForTimeout(400);
    for (let index = 0; index < 12; index++) await page.mouse.wheel(-25, 0);
    await expect(centre).toContainText('ბიზნეს-ცენტრი, თბილისი');

    await page.waitForTimeout(400);
    for (let index = 0; index < 6; index++) await page.mouse.wheel(0, 60);
    await page.waitForTimeout(400);
    await expect(centre).toContainText('ბიზნეს-ცენტრი, თბილისი');
  });
});

/** Owner, 13.12.2026: a big dialog, the photo filling it, the annotation on its right, the row browsable inside it. */
test.describe('the work viewer', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('fills the screen, the photo covers its side, the annotation says what, where and how large', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    await row.scrollIntoViewIfNeeded();
    await row.getByTestId('expertise-centre-card').click();
    const dialog = portfolioDialog(page);
    await expect(dialog).toBeVisible();
    const layout = await dialog.evaluate((box) => {
      const outer = box.getBoundingClientRect();
      const photo = box.querySelector('img')!;
      const frame = photo.parentElement!.getBoundingClientRect();
      const image = photo.getBoundingClientRect();
      const facts = box.querySelector('dl')!.getBoundingClientRect();
      return {
        width: outer.width,
        margin: outer.top,
        // „მიუხედავად დიდი ან პატარა სურათისა … stretch“: the 500px photo fills its frame, edge to edge
        photoFillsFrame:
          Math.abs(image.width - frame.width) <= 1 && Math.abs(image.height - frame.height) <= 1 && frame.width > 600,
        fit: getComputedStyle(photo).objectFit,
        annotationRightOfPhoto: facts.left >= frame.right
      };
    });
    expect(layout.width).toBe(1280);
    expect(layout.margin).toBe(32);
    // owner, 13.12.2026, on the Telavi render cut at its sides: „არ ჩანს“ — the whole photo, at the largest size that fits
    expect(layout).toMatchObject({photoFillsFrame: true, fit: 'contain', annotationRightOfPhoto: true});
    const facts = dialog.locator('dl');
    await expect(facts).toContainText('ობიექტიბიზნეს-ცენტრი');
    await expect(facts).toContainText('მდებარეობათბილისი');
    await expect(facts).toContainText('ფართი12 400 მ²');
    await expect(facts).toContainText('HVACR');
    await expect(facts).toContainText('LV');
  });

  test('browses the whole row without closing, and Escape still returns to the card', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    const card = row.getByTestId('expertise-centre-card');
    await row.scrollIntoViewIfNeeded();
    await card.click();
    const dialog = portfolioDialog(page);
    const title = dialog.locator('h2');
    await expect(title).toHaveText('ბიზნეს-ცენტრი, თბილისი');
    // the strip holds the row's five works, the open one marked
    const thumbs = dialog.locator('button[aria-label*=" / 5"]');
    await expect(thumbs).toHaveCount(5);
    await expect(dialog.locator('button[aria-current="true"]')).toHaveAttribute('aria-label', 'ბიზნეს-ცენტრი, თბილისი · 1 / 5');

    await page.keyboard.press('ArrowRight');
    await expect(title).toHaveText('სასტუმრო, ბათუმი');
    await expect(dialog.getByRole('img', {name: 'სასტუმრო, ბათუმი'})).toHaveCount(1);
    await dialog.getByRole('button', {name: 'წინა ფოტო'}).click();
    await dialog.getByRole('button', {name: 'წინა ფოტო'}).click();
    // round the end: before the first comes the last
    await expect(title).toHaveText('სკოლა, ქუთაისი');
    await thumbs.nth(2).click();
    await expect(title).toHaveText('საწარმოო შენობა, რუსთავი');
    await expect(dialog).toContainText('ფართი6 200 მ²');

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(card).toBeFocused();
  });
});

/**
 * Owner, 13.12.2026: the career in numbers — first behind an icon in the menu („იმ იკონში ჩავსვათ რეალური
 * მონაცემები … შეჯამებული მონაცემებიდან“), then „სტატისტიკა ხომ არ გამოვიტანოთ … ქვედა ზოლში ეგ ციფრები, ზემოთ
 * კომპანიები … კუბიკებით … alignment left“, „ქარდები თანაბარი ზომის რომ იყოს“ and „8-ის ჯერადი … რომ 8-ზე იყოფოდეს“.
 * The expected figures are added up here from the works data with code of this file's own, so a figure typed in by
 * hand, or a wrong sum, does not pass.
 */
/**
 * Owner, 13.12.2026: the figures first stood in a row under the company cards; then „ზემოთ გაანაწილე სტატისტიკა და
 * კომპანიები ქვემოთ ჩამოწიე და მთელ სიგანეზე გაშალე სიმეტრიულად“, „გაადიდე და დაუმატე“ (automation 7 years, 2
 * inventions, 3 international awards, 50+ partners, then 80+ employees), „იკონები ძაან გადიდდა“ and „სიმაღლეში 2 ჯერ
 * შეამცირე“ on the company cards. His own figures are pinned here by hand.
 */
test.describe('the career in numbers beside the hero text', () => {
  test.use({viewport: {width: 1512, height: 744}});

  const expected = () => {
    let areaDesign = 0;
    let areaInstallation = 0;
    let areaSupervision = 0;
    let firstEngineering = Infinity;
    let firstManufacturing = Infinity;
    const buildings = {commercial: new Set<string>(), private: new Set<string>()};
    for (const row of WORK_ROWS) {
      for (const card of row.cards) {
        if (row.key === 'manufacturing') firstManufacturing = Math.min(firstManufacturing, card.year);
        if (row.key === 'manufacturing' || row.key === 'misc') continue;
        buildings[card.kind!].add(`${card.object.ka}, ${card.place?.ka}`);
        firstEngineering = Math.min(firstEngineering, card.year);
        if (row.key === 'design') areaDesign += card.area ?? 0;
        if (row.key === 'installation') areaInstallation += card.area ?? 0;
        if (row.key === 'supervision') areaSupervision += card.area ?? 0;
      }
    }
    const m2 = (value: number) => `${value.toLocaleString('en-US').split(',').join(' ')} მ²`;
    const year = new Date().getFullYear();
    return [
      // owner: „ობიექტი 19 რომ წერია, იყოს 19 კომერციული ობიექტი და 12 კერძო“
      `${buildings.commercial.size}კომერციული ობიექტი`,
      `${buildings.private.size}კერძო ობიექტი`,
      `${m2(areaDesign)}პროექტირება`,
      `${m2(areaInstallation)}მონტაჟი`,
      `${m2(areaSupervision)}ზედამხედველობა`,
      `${year - firstEngineering} წელიინჟინერიაში`,
      `${year - firstManufacturing} წელიწარმოებაში`,
      // the owner's own: „ავტომატიზაციაში 7 წელი“ in 2026
      `${year - 2019} წელიავტომატიზაციაში`,
      '2გამოგონება',
      '3საერთაშორისო ჯილდო',
      // „საერთაშორისო … ადგილობრივი ამოიღე და დატოვე პროფილური პარტნიორი“
      '50+პროფილური პარტნიორი',
      '80+თანამშრომელი'
    ];
  };

  /** Where the text, the tiles and the company cards are, once the tiles' rise-in is over. */
  const heroGrid = async (page: Page) => {
    await tilesRisen(page);
    return page.evaluate(() => {
      const round = (value: number) => Math.round(value * 100) / 100;
      const copy = document.querySelector('#home')!.children[1];
      const copyBox = copy.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(copy).paddingBottom);
      const text = copy.children[0].getBoundingClientRect();
      const list = document.querySelector('[data-testid="hero-stats"]')!;
      const listBox = list.getBoundingClientRect();
      const tiles = Array.from(list.querySelectorAll('li')).map((tile) => tile.getBoundingClientRect());
      const cards = Array.from(document.querySelectorAll('#home [role="group"] > div:last-child > *')).map((card) => card.getBoundingClientRect());
      const logo = document.querySelector('#home [role="group"] > div:last-child > * > div')!.getBoundingClientRect();
      const lines = (selector: string) => {
        const element = copy.querySelector(selector)!;
        return Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight));
      };
      return {
        // the figures stand to the right of the text, from the name's top down to where the growth line ends
        besideText: listBox.left - text.right,
        topsAligned: round(tiles[0].top - text.top),
        bottomsAligned: round(Math.max(...tiles.map((tile) => tile.bottom)) - copy.querySelector('h2')!.nextElementSibling!.getBoundingClientRect().bottom),
        // the space between each two lines of the text
        textGaps: Array.from(copy.children[0].children).slice(1).map((line, index) => round(line.getBoundingClientRect().top - copy.children[0].children[index].getBoundingClientRect().bottom)),
        columns: new Set(tiles.map((tile) => round(tile.left))).size,
        tileWidths: [...new Set(tiles.map((tile) => Math.round(tile.width)))],
        tileHeights: [...new Set(tiles.map((tile) => Math.round(tile.height)))],
        // between the two tiles of each row (rows: 0+1, 2+3, … 10+11)
        gapsAcross: [...new Set([0, 2, 4, 6, 8, 10].map((index) => round(tiles[index + 1].left - tiles[index].right)))],
        heading: document.querySelectorAll('#home [role="group"] > *').length,
        nameFits: copy.querySelector('h1')!.scrollWidth <= copy.querySelector('h1')!.clientWidth,
        tilesInList: tiles.every((tile) => tile.bottom <= listBox.bottom + 0.5),
        tilesAboveCards: Math.max(...tiles.map((tile) => tile.bottom)) <= cards[0].top,
        textAboveCards: text.bottom <= cards[0].top,
        cardWidths: [...new Set(cards.map((card) => Math.round(card.width)))],
        cardHeights: [...new Set(cards.map((card) => round(card.height)))],
        logoHeight: round(logo.height),
        // „მთელ სიგანეზე … სიმეტრიულად“: the cards run from the name's left edge to the figures' right edge, and stand
        // on the copy's bottom padding
        cardsFrom: round(cards[0].left - document.querySelector('#home h1')!.getBoundingClientRect().left),
        cardsTo: round(cards[cards.length - 1].right - listBox.right),
        cardsOnPadding: round(copyBox.bottom - padding - cards[0].bottom),
        headlineLines: lines('h2'),
        // each label wider than its own box, by name: its text's width/its box's, how far the box runs past its tile.
        // Linux Chrome sets the same text ~6% wider than a Mac (CI, 13.12.2026: 152px where a Mac draws ~143), so a
        // label that fits here can overflow there: the CI job (.github/workflows/portfolio.yml) runs this on Linux
        cut: Array.from(list.querySelectorAll('li > strong, li > span'))
          .map((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return {element, text: range.getBoundingClientRect().width, past: element.getBoundingClientRect().right - element.parentElement!.getBoundingClientRect().right};
          })
          .filter(({element, text, past}) => text > element.clientWidth + 0.5 || past > 0.5)
          .map(({element, text, past}) => `${element.textContent}: ${round(text)}/${element.clientWidth}, ${round(past)}`)
      };
    });
  };

  test('twelve tiles: the works added up, then his own figures; only the added-up ones say where they come from', async ({page}) => {
    // every engineering work says whose building it was, or it would be counted in neither tile
    for (const row of WORK_ROWS.filter((row) => !['manufacturing', 'misc'].includes(row.key)))
      for (const card of row.cards) expect(['commercial', 'private']).toContain(card.kind);
    await openPortfolio(page);
    const tiles = page.getByRole('list', {name: 'მოკლედ ციფრებში'}).locator('li');
    await expect(tiles).toHaveText(expected());
    await expect(tiles.locator('svg')).toHaveCount(12);
    const works = WORK_ROWS.reduce((sum, row) => sum + row.cards.length, 0);
    for (let index = 0; index < 12; index++) {
      if (index < 7) await expect(tiles.nth(index)).toHaveAttribute('title', `დათვლილია ამ გვერდზე ჩატვირთული ${works} სამუშაოდან`);
      else await expect(tiles.nth(index)).not.toHaveAttribute('title');
    }
    // the menu's only button is the „თაიმლაინი“ toggle, and it draws no icon
    const nav = page.getByRole('navigation', {name: 'მთავარი მენიუ'});
    await expect(nav.getByRole('button')).toHaveText(['თაიმლაინი']);
    await expect(nav.locator('svg')).toHaveCount(0);
  });

  /**
   * The wide hero (from 1440px), from the owner's marked-up pictures, 13.12.2026: „ტექსტი ზემოთ სათაურივით“, the name
   * „აწიე და ცენტრში, align center“, the sentence „მეორე ხაზზე გადმოიტანე“, the growth line under the figures („აქ
   * გადმოიტანე“), the roles and the orange line „წაშალე“, and the figures „ჩამოწიე დარჩენილი სივრცის 70%-ით“.
   * Where the rail, the text's lines and the figures are, once the tiles' rise-in is over.
   */
  const heroRail = async (page: Page) => {
    await tilesRisen(page);
    return page.evaluate(() => {
      const round = (value: number) => Math.round(value * 100) / 100;
      const box = (element: Element) => element.getBoundingClientRect();
      const middle = (element: Element) => round((box(element).left + box(element).right) / 2);
      const hero = document.querySelector('#home')!;
      const photo = box(hero.children[0]);
      const copy = hero.children[1];
      const style = getComputedStyle(copy);
      const content = {top: box(copy).top + parseFloat(style.paddingTop), bottom: box(copy).bottom - parseFloat(style.paddingBottom), right: box(copy).right - parseFloat(style.paddingRight)};
      const h1 = copy.querySelector('h1')!;
      const h2 = copy.querySelector('h2')!;
      const sentence = h2.nextElementSibling!;
      const list = copy.querySelector('[data-testid="hero-stats"]')!;
      const tiles = Array.from(list.querySelectorAll('li')).map(box);
      const group = copy.querySelector('[role="group"]')!;
      const cards = Array.from(group.querySelectorAll(':scope > div > *')).map(box);
      const lines = (element: Element) => Math.round(box(element).height / parseFloat(getComputedStyle(element).lineHeight));
      const names = Array.from(group.querySelectorAll('strong'));
      return {
        // the rail: 152px wide, 16px from the photo, the hero's height but 32px at each end, five equal cells
        railFromPhoto: round(box(group).left - photo.right),
        railWidth: round(box(group).width),
        railTop: round(box(group).top - content.top),
        railBottom: round(content.bottom - box(group).bottom),
        // „ლოგოები სიმაღლეში გაზარდე“, then „გაზარდე სიმეტრიულად“: each logo's box is 64px tall (it was 40, then 48), and
        // as wide as the rail's cell (152px less its 24px gap and 1px line)
        thumbs: [...new Set(Array.from(group.querySelectorAll(':scope > div > * > div')).map((thumb) => `${Math.round(box(thumb).width)}x${Math.round(box(thumb).height)}`))],
        // „ლოგოები გაზარდე სიმეტრიულად“: each logo as wide as its cell — a file as far as the tile's height lets it,
        // a wordmark's letters spread edge to edge
        artWidths: Array.from(group.querySelectorAll(':scope > div > * > div')).map((thumb) => {
          const tile = box(thumb);
          const img = thumb.querySelector('img');
          if (img) {
            // the picture is contained in the img's own box (the tile less its padding)
            const [width, height] = [Number(img.getAttribute('width')), Number(img.getAttribute('height'))];
            const frame = box(img);
            return Math.round(Math.min(frame.width / width, frame.height / height) * width);
          }
          const range = document.createRange();
          range.selectNodeContents(thumb.firstElementChild!);
          const text = range.getBoundingClientRect();
          return text.left - tile.left <= 0.5 && tile.right - text.right <= 0.5 ? Math.round(text.width) : -1;
        }),
        cardLefts: [...new Set(cards.map((card) => round(card.left)))],
        cardHeights: [...new Set(cards.map((card) => Math.round(card.height)))],
        cardGaps: [...new Set(cards.slice(1).map((card, index) => round(card.top - cards[index].bottom)))],
        railEdge: getComputedStyle(group).borderRightWidth,
        textFromRail: round(box(list).left - box(group).right),
        heading: group.children.length,
        // the card names are gone from the screen, not from a screen reader
        namesHidden: names.every((name) => box(name).width <= 1 && box(name).height <= 1 && getComputedStyle(name).display !== 'none'),
        names: names.map((name) => name.textContent),
        // the text and the figures share one axis, the middle of the copy beside the rail
        middles: [...new Set([h1, h2, sentence, list].map(middle))],
        nameLines: lines(h1),
        nameText: (h1 as HTMLElement).innerText,
        nameFits: h1.scrollWidth <= h1.clientWidth,
        headlineLines: lines(h2),
        sentenceLines: lines(sentence),
        // 16px from the name to the headline, 8px to the sentence under it
        gaps: [box(h2).top - box(h1).bottom, box(sentence).top - box(h2).bottom].map(round),
        // the room the hero has to spare: above the name, between the sentence and the figures, under the figures
        above: round(box(h1).top - content.top),
        between: round(box(list).top - box(sentence).bottom),
        below: round(content.bottom - box(list).bottom),
        listRight: round(box(list).right - content.right),
        columns: new Set(tiles.map((tile) => round(tile.left))).size,
        tileWidths: [...new Set(tiles.map((tile) => Math.round(tile.width)))],
        tileHeights: [...new Set(tiles.map((tile) => round(tile.height)))],
        gapsAcross: [...new Set([0, 1, 2].map((index) => round(tiles[index + 1].left - tiles[index].right)))],
        orangeLines: copy.querySelectorAll('[class*="orangeLine"]').length,
        // each label wider than its own box, by name (see the same check above)
        cut: Array.from(list.querySelectorAll('li > strong, li > span'))
          .map((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return {element, text: range.getBoundingClientRect().width, past: box(element).right - box(element.parentElement!).right};
          })
          .filter(({element, text, past}) => text > element.clientWidth + 0.5 || past > 0.5)
          .map(({element, text, past}) => `${element.textContent}: ${round(text)}/${element.clientWidth}, ${round(past)}`)
      };
    });
  };

  for (const [width, height] of [
    [1512, 744],
    [1440, 900],
    [1920, 1080]
  ] as const) {
    test(`${width}x${height}: the logos in a rail by the photo, the text centred over the figures`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openPortfolio(page);
      for (const lang of ['ka', 'en'] as const) {
        if (lang === 'en') await page.getByRole('button', {name: 'EN', exact: true}).click();
        const layout = await heroRail(page);
        // the rail: the five logos alone, one per equal cell, a hairline down its edge („ხაზი გადმოწიე ოდნავ“: 16px
        // further from the logos than it was), spread over the hero's height
        expect(Math.abs(layout.railFromPhoto - 16)).toBeLessThanOrEqual(0.5);
        expect(layout).toMatchObject({railWidth: 152, railTop: 16, railBottom: 16, railEdge: '1px', heading: 1, cardGaps: [0], thumbs: ['127x64']});
        expect(layout.artWidths).toEqual([127, 127, 127, 127, 127]);
        // the copy 32px from the rail, the figures the inset under them further (see listRight)
        expect(layout.textFromRail).toBe(32 + (width >= 1512 ? 48 : 24));
        expect(layout.cardLefts).toHaveLength(1);
        expect(layout.cardHeights).toHaveLength(1);
        expect(layout.namesHidden).toBe(true);
        expect(layout.names).toEqual(['engineers.ge', 'Stepup', 'KAYA', 'KAYA Engineering', 'Sazeo']);
        // „აწიე და ცენტრში“: every line on one axis, the name on one line
        expect(Math.max(...layout.middles) - Math.min(...layout.middles)).toBeLessThanOrEqual(1);
        expect(layout.nameText).toBe(lang === 'ka' ? 'გიორგი მერებაშვილი' : 'Giorgi Merebashvili');
        expect(layout).toMatchObject({nameLines: 1, nameFits: true, headlineLines: 1, sentenceLines: 1, orangeLines: 0, cut: []});
        expect(layout.gaps).toEqual([16, 8]);
        // „ჩამოწიე დარჩენილი სივრცის 70%-ით“, then the growth line went under the timeline's title and the figures
        // „მანდ ჩამოწიე ქვემოთ“: the room to spare is shared 6 : 9 : 2 above the name, between the sentence and the
        // figures (never under 24px) and under them
        const room = layout.above + layout.between + layout.below;
        expect(Math.abs(layout.above - (room * 6) / 17)).toBeLessThanOrEqual(1);
        expect(Math.abs(layout.below - (room * 2) / 17)).toBeLessThanOrEqual(1);
        expect(layout.between).toBeGreaterThanOrEqual(24);
        // the twelve figures four across in rows of 56px, „სიგანეში ოდნავ შეაპატარავე“: 48px in from each side of the
        // copy (24px under 1512px, where 48 would cut a label), on the text's axis
        expect(Math.abs(layout.listRight + (width >= 1512 ? 48 : 24))).toBeLessThanOrEqual(0.5);
        expect(layout.columns).toBe(4);
        expect(layout.tileWidths).toHaveLength(1);
        expect(layout.tileWidths[0]).toBeGreaterThanOrEqual(160);
        expect(layout.tileHeights).toEqual([56]);
        expect(layout.gapsAcross).toEqual([8]);
      }
    });
  }

  test('1280x720: the figures two across beside the text, the cards along the bottom across the whole copy', async ({page}) => {
    await page.setViewportSize({width: 1280, height: 720});
    await openPortfolio(page);
    const layout = await heroGrid(page);
    expect(layout.besideText).toBeGreaterThanOrEqual(32);
    expect(Math.abs(layout.topsAligned)).toBeLessThanOrEqual(0.5);
    // owner: an arrow from the headline, the sentence and the growth line down to the figures' bottom edge
    expect(Math.abs(layout.bottomsAligned)).toBeLessThanOrEqual(0.5);
    // „სიმეტრიულობა აკლია“: the three lines (name, headline, sentence) evenly spaced, never closer than 16px
    expect(layout.textGaps).toHaveLength(2);
    expect(Math.max(...layout.textGaps) - Math.min(...layout.textGaps)).toBeLessThanOrEqual(1);
    expect(Math.min(...layout.textGaps)).toBeGreaterThanOrEqual(15.5);
    // two columns of twelve tiles: six full rows
    expect(layout.columns).toBe(2);
    expect(layout.tileWidths).toHaveLength(1);
    expect(layout.tileWidths[0]).toBeGreaterThanOrEqual(160);
    expect(layout.tileWidths[0]).toBeLessThanOrEqual(224);
    expect(layout.gapsAcross).toEqual([8]);
    // the rows share the text's height: never under 48px, all of one height
    expect(layout.tileHeights).toHaveLength(1);
    expect(layout.tileHeights[0]).toBeGreaterThanOrEqual(48);
    // „კომპანიები და საქმიანობის მიმართულებები — ეს ტექსტი წაშალე“: the group holds its cards and nothing else
    expect(layout).toMatchObject({tilesInList: true, cut: [], nameFits: true, heading: 1});
    expect(layout).toMatchObject({tilesAboveCards: true, textAboveCards: true});
    // „სიმაღლეში 2 ჯერ შეამცირე“: 80px cards (they had stretched to ~165px), the logo under 56px
    expect(layout.cardWidths).toHaveLength(1);
    expect(layout.cardHeights).toEqual([80]);
    expect(layout.logoHeight).toBeLessThanOrEqual(56);
    expect(Math.abs(layout.cardsFrom)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(layout.cardsTo)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(layout.cardsOnPadding)).toBeLessThanOrEqual(0.5);
    // the name on two lines here
    expect(await page.locator('#home h1').evaluate((h1) => Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)))).toBe(2);
  });

  test('follows the page language', async ({page}) => {
    await openPortfolio(page);
    await page.getByRole('button', {name: 'EN', exact: true}).click();
    const tiles = page.getByRole('list', {name: 'In numbers'}).locator('li');
    await expect(tiles.first()).toHaveText(/^\d+commercial projects$/);
    await expect(tiles.nth(1)).toHaveText(/^\d+private projects$/);
    await expect(tiles.nth(2)).toHaveText(/^[\d,]+ m²designed$/);
    await expect(tiles.last()).toHaveText('80+employees');
    await expect(tiles.nth(10)).toHaveText('50+industry partners');
  });

  test('on a narrow laptop the row scrolls sideways, no label is cut, and its last tile scrolls clear of the fade', async ({page}) => {
    await page.setViewportSize({width: 1100, height: 700});
    await openPortfolio(page);
    await tilesRisen(page);
    const row = await page.getByTestId('hero-stats').evaluate((list) => {
      const hero = document.querySelector('#home')!.getBoundingClientRect();
      const tiles = Array.from(list.querySelectorAll('li'));
      const cut = Array.from(list.querySelectorAll('li > strong, li > span'))
        .filter((text) => text.scrollWidth > text.clientWidth + 1)
        .map((text) => `${text.textContent}: ${text.scrollWidth}/${text.clientWidth}`);
      const rows = new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().top))).size;
      const inHero = tiles.every((tile) => tile.getBoundingClientRect().bottom <= hero.bottom);
      list.scrollLeft = list.scrollWidth;
      const end = list.getBoundingClientRect().right - tiles[tiles.length - 1].getBoundingClientRect().right;
      return {scrolls: list.scrollWidth > list.clientWidth, cut, rows, inHero, end};
    });
    expect(row).toMatchObject({scrolls: true, cut: [], rows: 1, inHero: true});
    expect(row.end).toBeGreaterThanOrEqual(48);
  });
});

test.describe('the career in numbers on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('the tiles go two by two, all inside the screen', async ({page}) => {
    await openPortfolio(page);
    const tiles = await page.getByTestId('hero-stats').evaluate((list) =>
      Array.from(list.querySelectorAll('li')).map((tile) => tile.getBoundingClientRect())
    );
    // twelve: two full columns, none spans both
    expect(tiles).toHaveLength(12);
    expect(new Set(tiles.map((tile) => Math.round(tile.left))).size).toBe(2);
    expect(new Set(tiles.map((tile) => Math.round(tile.width))).size).toBe(1);
    expect(tiles.every((tile) => tile.left >= 0 && tile.right <= 390)).toBe(true);
  });
});

/**
 * Owner, 13.12.2026: „ჩემი ისტორია“ crossed out — „ეს წაშალე და დააწერე მუდმივი ზრდის 24 წელი“. The degrees stood
 * under the subtitle for an hour („… სადმე დავაწეროთ“), then „ეს ზედმეტია, ძაან გადატვირთულია“: they are on the
 * timeline's 2005 and 2008 (see YEARS).
 */
test.describe('the hero text', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('says „მუდმივი ზრდის N წელი“ under the timeline\'s title, N the same as the professional path; the hero holds three lines', async ({page}) => {
    await openPortfolio(page);
    const hero = page.locator('#home');
    // the „ჩემი ისტორია“ button is gone: the hero's only buttons are the slider's dots (a hidden slide's pictures are inert)
    expect(await hero.getByRole('button').evaluateAll((buttons) => buttons.every((button) => button.parentElement!.className.includes('heroDots')))).toBe(true);
    await expect(hero).not.toContainText('ჩემი ისტორია');
    // „იდენტური რომ იყოს, სისტემიდან იღებდეს მონაცემებს“: counted from the first uploaded work, the very number the
    // strip's „პროფესიული გზა“ shows
    const years = new Date().getFullYear() - professionSince()!;
    const growth = page.getByTestId('growth-line');
    await expect(growth).toHaveText(`მუდმივი ზრდის ${years} წელი`);
    await expect(page.getByTestId('phase-label').filter({hasText: 'პროფესიული გზა'})).toHaveText(`პროფესიული გზა · ${years} წელი`);
    await expect(growth.locator('strong')).toHaveCSS('color', 'rgb(255, 113, 0)');
    // „მარცხნივ გადაიტანე“: under „ჩემი გზა“ and its orange line, on one line, in the title's column
    const place = await growth.evaluate((line) => {
      const title = line.parentElement!;
      const box = line.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(line);
      return {
        inTitle: title.querySelector('h2')!.textContent,
        left: Math.round(box.left - title.querySelector('h2')!.getBoundingClientRect().left),
        under: box.top >= title.querySelector('[class*="orangeLine"]')!.getBoundingClientRect().bottom,
        lines: Math.round(box.height / parseFloat(getComputedStyle(line).lineHeight)),
        fits: range.getBoundingClientRect().right <= title.getBoundingClientRect().right
      };
    });
    expect(place).toEqual({inTitle: 'ჩემი გზა', left: 0, under: true, lines: 1, fits: true});
    await expect(hero.getByTestId('growth-line')).toHaveCount(0);
    await expect(hero).not.toContainText('მაგისტრატურა');
    await expect(hero).not.toContainText('ბაკალავრიატი');
    // the hero's text, top to bottom: name, headline, the sentence — no subtitle (on the logos' rail: „ინჟინერი მეწარმე
    // … წაშალე“), no orange line („ეს ხაზი წაშალე“), and the growth line under the timeline's title
    const order = await hero.evaluate((element) =>
      Array.from(element.querySelector('h1')!.parentElement!.children).map((child) => child.tagName.toLowerCase())
    );
    expect(order).toEqual(['h1', 'h2', 'p']);
    await expect(hero).not.toContainText('მეწარმე');
    await expect(hero.locator('[class*="orangeLine"]')).toHaveCount(0);
    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(growth).toHaveText(`${years} years of constant growth`);
    expect(await growth.evaluate((line) => line.getBoundingClientRect().right <= line.parentElement!.getBoundingClientRect().right)).toBe(true);
  });
});

/**
 * Owner, 13.12.2026: „აი ეს ტოპ 10 ობიექტი … ინტერნეტში ნახავ და ჩასვი“, then „ხაზი გაუსვი რომ სხვადასხვა კატეგორიის
 * ტოპ 10 ია ისანი მოლი დავამატე“. His own pick, in his order; the names and categories are pinned here by hand, so a
 * change to the list is a change to this test too.
 */
test.describe('the top 10 buildings', () => {
  test.use({viewport: {width: 1512, height: 744}});

  // owner, 13.12.2026: „ტოპ 10 დააწერე ტოპ 10 სექტორში … კლინიკები, სასწავლო დაწესებულებები, სასტუმროები და აშ“
  const PINNED: ReadonlyArray<{name: string; sector: string}> = [
    {name: '„აგროჰაბი“ სანაპიროზე, თბილისი', sector: 'მრავალფუნქციური ცენტრები'},
    {name: '„არტიზანი“ — დიზაინ სასტუმრო, თბილისი', sector: 'სასტუმროები'},
    {name: '„რუმს ჰოტელ კოხტა“, ბაკურიანი', sector: 'სასტუმროები'},
    {name: 'თელავის აეროპორტი, თელავი', sector: 'აეროპორტები'},
    {name: '„გაგუა კლინიკა“ — სამშობიარო, თბილისი', sector: 'კლინიკები'},
    {name: 'ქუთაისის საერთაშორისო აეროპორტი, ქუთაისი', sector: 'აეროპორტები'},
    {name: '„ბლექ სი არენა“, შეკვეთილი', sector: 'საკონცერტო არენები'},
    {name: '„ისანი მოლი“, თბილისი', sector: 'სავაჭრო ცენტრები'},
    {name: '„შატო მუხრანი“, მუხრანი', sector: 'ისტორიული ძეგლები'}
  ];
  const m2 = (value: number) => `${value.toLocaleString('en-US').split(',').join(' ')} მ²`;
  const photos = TOP_OBJECTS.reduce((sum, top) => sum + top.images.length, 0);

  test('his buildings in his order, each with its rank, sector, name, and the area and year only where published', async ({page}) => {
    expect(TOP_OBJECTS.map((top) => `${top.name.ka}, ${top.place.ka}`)).toEqual(PINNED.map((item) => item.name));
    await openPortfolio(page);
    const section = page.locator('#top');
    // owner, 13.12.2026: „TOP 10“
    await expect(section.getByRole('heading', {level: 2})).toHaveText('TOP 10');
    // „ხაზი გაუსვი რომ სხვადასხვა კატეგორიის ტოპ 10 ია“: the note is there, underlined
    const note = section.getByText('სხვადასხვა კატეგორიის ტოპ 10', {exact: true});
    await expect(note).toBeVisible();
    expect(await note.evaluate((element) => getComputedStyle(element).textDecorationLine)).toBe('underline');
    // seven sectors among nine buildings
    expect(new Set(PINNED.map((item) => item.sector)).size).toBe(7);

    await expect(section.locator('li strong')).toHaveText(PINNED.map((item) => item.name));
    await expect(section.locator('li[data-item]')).toHaveText(
      TOP_OBJECTS.map((top, index) => {
        const area = top.area === undefined ? '' : m2(top.area);
        const when = top.stage === 'design' ? `კონცეპტ-დიზაინი · ${top.year}` : top.year === undefined ? '' : `გაიხსნა ${top.year}`;
        return `${String(index + 1).padStart(2, '0')}${PINNED[index].sector}${PINNED[index].name}${area}${when}`;
      })
    );
    // a figure nobody published is not on the card at all: no empty line, no dash
    for (const [index, top] of TOP_OBJECTS.entries()) {
      const card = section.locator('li').nth(index);
      await expect(card.locator('span').filter({hasText: /მ²$/})).toHaveCount(top.area === undefined ? 0 : 1);
    }
    // the photos are on disk: every card's picture has loaded
    const loaded = await section.locator('li img').evaluateAll((images) => images.map((image) => (image as HTMLImageElement).naturalWidth > 0));
    expect(loaded).toEqual(TOP_OBJECTS.map(() => true));
    // Telavi's one photo is its render with three more under it: the card keeps the render at the top
    expect(await section.locator('li').nth(3).locator('img').evaluate((image) => getComputedStyle(image).objectPosition)).toBe('50% 0%');
    // „10 უნდა იყოს, რამე თუ აკლია ცარიელი გააკეთე“: the local page fills the ten places with empty cards, which
    // open nothing; the ten stand in two rows of five
    const empty = section.locator('li[data-empty]');
    await expect(empty).toHaveCount(10 - TOP_OBJECTS.length);
    await expect(empty).toHaveText(Array.from({length: 10 - TOP_OBJECTS.length}, (_, index) => `${String(TOP_OBJECTS.length + index + 1).padStart(2, '0')}ცარიელი ადგილი`));
    await expect(empty.locator('button')).toHaveCount(0);
    const tops = await section.locator('li').evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    expect(tops).toHaveLength(10);
    expect([...new Set(tops)]).toHaveLength(2);
    expect(tops.filter((top) => top === tops[0])).toHaveLength(5);
  });

  test('a card opens the viewer on its own first photo; the viewer browses every photo of every building', async ({page}) => {
    await openPortfolio(page);
    const cards = page.locator('#top button');
    const dialog = portfolioDialog(page);

    await cards.first().scrollIntoViewIfNeeded();
    await cards.first().click();
    await expect(dialog.locator('h2')).toHaveText(PINNED[0].name);
    await expect(dialog.locator('dl')).toContainText(`TOP 10 სექტორი${PINNED[0].sector}`);
    // „წყაროები არ გვინდა“
    await expect(dialog).not.toContainText('წყარო');
    await expect(dialog).not.toContainText('studio9.ge');
    // „არ ჩანს“: the viewer draws the whole photo, nothing of it is cut off
    expect(await dialog.locator('img').first().evaluate((image) => getComputedStyle(image).objectFit)).toBe('contain');
    await expect(dialog.locator(`button[aria-label$=" / ${photos}"]`)).toHaveCount(photos);
    await page.keyboard.press('ArrowLeft');
    await expect(dialog.locator('h2')).toHaveText(PINNED[PINNED.length - 1].name);
    await page.keyboard.press('Escape');
    await expect(cards.first()).toBeFocused();

    // Kokhta, three photos: its card opens the first, → shows the second, still Kokhta
    await cards.nth(2).click();
    await expect(dialog.locator('h2')).toHaveText(PINNED[2].name);
    const shown = () => dialog.locator('img').first().getAttribute('src');
    expect(await shown()).toContain('kokhta-1');
    await page.keyboard.press('ArrowRight');
    await expect(dialog.locator('h2')).toHaveText(PINNED[2].name);
    await expect.poll(shown).toContain('kokhta-2');
    await page.keyboard.press('Escape');

    // Telavi is a design: its stage, not an opening year; one photo of it, not two („აეროპორტი დუბლირებულადაა“)
    expect(TOP_OBJECTS[3].images).toHaveLength(1);
    await cards.nth(3).click();
    await expect(dialog.locator(`button[aria-label^="${PINNED[3].name} · "]`)).toHaveCount(1);
    await expect(dialog.locator('dl')).toContainText('ეტაპიკონცეპტ-დიზაინი · 2023');
    await expect(dialog.locator('dl')).not.toContainText('გაიხსნა');
    await expect(dialog.locator('dl')).toContainText(`ფართი${m2(1800)}`);
  });
});

/** Owner, 13.12.2026: „უცხოელებთან კოლაბორაცია“ — „unstudio, tetratech, molinouxstudio, tuv sud“. */
test.describe('international partners', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('four partners, each with its country and field, in one row', async ({page}) => {
    await openPortfolio(page);
    const cards = page.locator('#partners li');
    await expect(cards.locator('strong')).toHaveText(['UNStudio', 'Tetra Tech', 'JP Molyneux Studio', 'TÜV SÜD']);
    await expect(cards.nth(0)).toContainText('ნიდერლანდები · არქიტექტურა');
    await expect(cards.nth(3)).toContainText('გერმანია · ტესტირება და სერტიფიცირება');
    const tops = await cards.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(PARTNERS).toHaveLength(4);
  });
});

/**
 * Nine menu links did not fit and pushed the page 140px wider than a 960px window (13.12.2026). Eight now (no Sazeo),
 * and the e-mail and LinkedIn icons stand between them and the theme and language buttons.
 */
test.describe('the menu and the contact icons in the header', () => {
  for (const width of [1512, 1280, 1100, 960]) {
    test(`${width}px: the page does not scroll sideways${width >= 1280 ? ' and every link is in view' : ''}`, async ({page}) => {
      await page.setViewportSize({width, height: 800});
      await openPortfolio(page);
      const menu = await page.evaluate(() => {
        const nav = document.querySelector('header nav')!;
        const edge = nav.getBoundingClientRect().right;
        const actions = document.querySelector('header [data-testid="contact-links"]')!.getBoundingClientRect();
        const buttons = document.querySelector('header > div:last-child')!.getBoundingClientRect();
        const clipped = getComputedStyle(nav).overflowX !== 'visible';
        return {
          pageX: document.documentElement.scrollWidth - innerWidth,
          iconsBeforeButtons: actions.right <= buttons.left,
          hidden: nav.scrollWidth - nav.clientWidth,
          clipped,
          // links wider than the menu are scrolled inside it, never drawn over the language buttons
          clearOfButtons: Array.from(nav.querySelectorAll('a')).every((link) => {
            const right = link.getBoundingClientRect().right;
            return (clipped ? Math.min(right, edge) : right) <= actions.left;
          })
        };
      });
      expect(menu.pageX).toBe(0);
      if (width >= 1280) expect(menu.hidden).toBe(0);
      if (menu.hidden > 0) expect(menu.clipped).toBe(true);
      expect(menu.clearOfButtons).toBe(true);
      expect(menu.iconsBeforeButtons).toBe(true);
    });
  }
});

/** Owner, 13.12.2026: „ფოტოგალერეა … სადაც დავწერთ წელი, სად ვართ და რას ვაკეთებთ“, then „ფოტოგალერეა … დაამატე“. */
test.describe('the photo gallery', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('a card says the year, the place and what was done; the viewer browses every story', async ({page}) => {
    await openPortfolio(page);
    const section = page.locator('#gallery');
    await expect(section.getByRole('heading', {level: 2})).toHaveText('ფოტოგალერეა');
    const cards = section.locator('button[aria-label^="გახსენით ფოტო"]');
    const count = GALLERY_ITEMS.length;
    await expect(cards).toHaveCount(count);
    const [first, last] = [GALLERY_ITEMS[0], GALLERY_ITEMS[count - 1]];
    await expect(cards.first()).toHaveText(`${first.year} · ${first.place.ka}${first.title.ka}`);

    await cards.first().scrollIntoViewIfNeeded();
    await cards.first().click();
    const dialog = portfolioDialog(page);
    await expect(dialog.locator('h2')).toHaveText(first.title.ka);
    await expect(dialog.getByRole('img', {name: first.title.ka})).toHaveCount(1);
    await expect(dialog.locator('dl')).toContainText(`წელი${first.year}`);
    await expect(dialog.locator('dl')).toContainText(`მდებარეობა${first.place.ka}`);
    await expect(dialog).toContainText(first.text.ka);
    await expect(dialog.locator(`button[aria-label*=" / ${count}"]`)).toHaveCount(count);
    // before the first story comes the last
    await page.keyboard.press('ArrowLeft');
    await expect(dialog.locator('h2')).toHaveText(last.title.ka);
    await expect(dialog.locator('dl')).toContainText(`წელი${last.year}`);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(cards.first()).toBeFocused();
  });
});

/** Owner, 13.12.2026: „აქ ჩაამატე რეკომენდატორები“ (under the works' last row). */
test.describe('recommendations', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('come right after the works, each quote signed; the contact closes the page', async ({page}) => {
    await openPortfolio(page);
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll('main > section[id]')).map((section) => section.id));
    expect(ids.slice(ids.indexOf('timeline'), ids.indexOf('timeline') + 3)).toEqual(['timeline', 'recommendations', 'top']);
    // owner, 13.12.2026, on the Sazeo band that stood before the contact: „ზედმეტია წაშალე“
    expect(ids.slice(-2)).toEqual(['gallery', 'contact']);

    const quotes = page.locator('#recommendations figure');
    await expect(quotes).toHaveCount(RECOMMENDATIONS.length);
    for (const [index, item] of RECOMMENDATIONS.entries()) {
      const quote = quotes.nth(index);
      await expect(quote.locator('blockquote')).toHaveText(item.quote.ka);
      await expect(quote.locator('figcaption strong')).toHaveText((item.name ?? item.role).ka);
      await expect(quote.locator('figcaption span')).toContainText(item.organisation.ka);
    }
  });

  /** Which recommendation cards are wholly inside the row's box, and which dot is the current one. */
  const carousel = (page: Page) =>
    page.locator('#recommendations').evaluate((section) => {
      const strip = section.querySelector('[data-strip]')!.getBoundingClientRect();
      const shown = Array.from(section.querySelectorAll('figure'))
        .map((figure, index) => ({index, box: figure.getBoundingClientRect()}))
        .filter(({box}) => box.left >= strip.left - 1 && box.right <= strip.right + 1)
        .map(({index}) => index);
      const dots = Array.from(section.querySelectorAll('[role="group"] button'));
      return {shown, dots: dots.length, current: dots.findIndex((dot) => dot.getAttribute('aria-current') === 'true')};
    });

  test('owner: „რეკომენდაციებიც ბევრი“ — three in view, a dot for every place the row stops at', async ({page}) => {
    await openPortfolio(page);
    const count = RECOMMENDATIONS.length;
    expect(count).toBeGreaterThanOrEqual(8);
    await expect.poll(() => carousel(page)).toEqual({shown: [0, 1, 2], dots: count - 2, current: 0});
    const dots = page.locator('#recommendations [role="group"] button');
    await dots.last().click();
    await expect.poll(() => carousel(page)).toEqual({shown: [count - 3, count - 2, count - 1], dots: count - 2, current: count - 3});
    await dots.nth(2).click();
    await expect.poll(() => carousel(page)).toEqual({shown: [2, 3, 4], dots: count - 2, current: 2});
  });
});

test.describe('recommendations on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('one card in view, a dot for each', async ({page}) => {
    await openPortfolio(page);
    const dots = page.locator('#recommendations [role="group"] button');
    await expect(dots).toHaveCount(RECOMMENDATIONS.length);
    await dots.nth(4).click();
    await expect(dots.nth(4)).toHaveAttribute('aria-current', 'true');
  });
});

/**
 * Owner, 13.12.2026: „მიმართულებებს რომ დააჭერ, ქვემოთ ჰორიზონტალურად ლურჯი რომ ჩამოიწიოს და გაჩნდეს გადასართავი
 * ღილაკები — 02 / 06 · წარმოება, 03 / 06 · მონტაჟი … და რომ დააჭერ, ის ამოიწიოს … საიტი აისქროლოს“.
 */
test.describe('the section menu under the header', () => {
  test.use({viewport: {width: 1512, height: 744}});

  const bar = (page: Page) => page.locator('header [role="group"]');
  const menuLink = (page: Page, name: string) => page.getByRole('navigation', {name: 'მთავარი მენიუ'}).getByRole('link', {name, exact: true});
  const barState = (page: Page) =>
    bar(page).evaluate((element) => ({
      open: element.hasAttribute('data-open'),
      seen: getComputedStyle(element).visibility === 'visible',
      underHeader: Math.abs(element.getBoundingClientRect().top - element.parentElement!.getBoundingClientRect().bottom) <= 1
    }));
  /** Opens the link's bar unless it already shows it and chooses a part: the bar stays unrolled, the part marked. */
  const choose = async (page: Page, link: string, choice: string) => {
    if ((await menuLink(page, link).getAttribute('aria-expanded')) !== 'true') await menuLink(page, link).click();
    await settle(page);
    const button = bar(page).getByRole('button', {name: choice, exact: true});
    await button.click();
    await expect(button).toHaveAttribute('aria-current', 'true');
    await expect(bar(page).locator('[aria-current]')).toHaveCount(1);
    await expect.poll(() => barState(page)).toEqual({open: true, seen: true, underHeader: true});
  };
  /** How far below the pinned year row a card or section stands once the scroll is over (NaN while it is not pinned). */
  const belowRow = (page: Page, selector: string) =>
    page.evaluate((selector) => {
      const upper = document.querySelector('#timeline > div')!;
      return upper.hasAttribute('data-pinned') ? Math.round(document.querySelector(selector)!.getBoundingClientRect().top - upper.getBoundingClientRect().bottom) : NaN;
    }, selector);
  /** The pinned year row's top edge against the bar's and the header's bottom edges. */
  const pinnedRow = (page: Page) =>
    page.evaluate(() => {
      const upper = document.querySelector('#timeline > div')!;
      return {
        pinned: upper.hasAttribute('data-pinned'),
        top: Math.round(upper.getBoundingClientRect().top),
        bar: Math.round(document.querySelector('header [role="group"]')!.getBoundingClientRect().bottom),
        header: Math.round(document.querySelector('header')!.getBoundingClientRect().bottom)
      };
    });

  test('„მიმართულებები“ unrolls a blue bar of the six rows; a row scrolls the page to it and the bar stays, the year row pinned under it', async ({page}) => {
    await openPortfolio(page);
    const link = menuLink(page, 'მიმართულებები');
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => barState(page)).toEqual({open: true, seen: true, underHeader: true});
    const rows = WORK_ROWS.filter((row) => row.cards.length > 0);
    await expect(bar(page).getByRole('button', {name: /\//})).toHaveText(rows.map((row, index) => `0${index + 1} / 0${rows.length} · ${row.title.ka}`));

    // owner: „ან გათიშვის ღილაკს ან იგივე მენიუს ტექსტს“ — choosing a row does not roll the bar up
    await choose(page, 'მიმართულებები', '02 / 06 · წარმოება');
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    // the year row pins under the bar, not under the header it would be hidden by
    await expect.poll(async () => {
      const row = await pinnedRow(page);
      return row.pinned && row.top === row.bar;
    }).toBe(true);
    // the row's label stands 16–40px under the pinned year row
    const label = page.locator('#works-manufacturing > div').first();
    await expect
      .poll(async () => {
        const [box, state] = await Promise.all([label.boundingBox(), pinState(page)]);
        return state.upper.pinned && box !== null && box.y - state.upper.bottom >= 16 && box.y - state.upper.bottom <= 40;
      })
      .toBe(true);

    // another row: the mark moves to it
    await choose(page, 'მიმართულებები', `04 / 06 · ${rows[3].title.ka}`);
    await expect(page.locator(`#works-${rows[3].key} > div`).first()).toBeInViewport();

    // the link again rolls it up, and the year row slides back under the header, still pinned
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});
    await expect.poll(async () => {
      const row = await pinnedRow(page);
      return row.pinned && Math.abs(row.top - row.header) <= 1;
    }).toBe(true);
  });

  /**
   * A mouse click where the link is: locator.click() first scrolls a link of the sticky header "into view", which
   * moves the page on its own.
   */
  const press = async (page: Page, name: string) => {
    const box = (await menuLink(page, name).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };

  test('a link that unrolls its bar takes the page to its section, up or down, under the pinned year row; the same link rolls it up and the page stays', async ({page}) => {
    await openPortfolio(page);
    const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
    // owner: „რეკომენდაციებს რომ დავაჭერ … უნდა ამოვიდეს … ზემოთ ან ქვემოთ“ — the first click after loading, while
    // the bar has never held any buttons
    await press(page, 'რეკომენდაციები');
    await expect.poll(() => belowRow(page, '#recommendations')).toBe(16);
    await expect.poll(() => barState(page)).toEqual({open: true, seen: true, underHeader: true});
    const atRecommendations = await settle(page);

    // up: the rows of works, 16px under the year row, where a row lands
    await press(page, 'მიმართულებები');
    await expect.poll(() => belowRow(page, '#expertise')).toBe(16);
    expect(await settle(page)).toBeLessThan(atRecommendations);

    // down: the top 10
    await press(page, 'TOP 10');
    await expect.poll(() => belowRow(page, '#top')).toBe(16);
    const atTop = await settle(page);
    expect(atTop).toBeGreaterThan(atRecommendations);

    // read on a little: the same link then rolls the bar up and leaves the page where the reader is
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 400);
    await expect.poll(scrollY).toBeGreaterThan(atTop + 200);
    const reading = await settle(page);
    await press(page, 'TOP 10');
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});
    await page.waitForTimeout(400);
    expect(await scrollY()).toBe(reading);
  });

  test('unrolled while the year row is just below the header, the bar pushes the row under itself and it pins there', async ({page}) => {
    await openPortfolio(page);
    // the row stands 20px under the header, not pinned yet: the bar's 48px will reach over it
    await page.evaluate(() => {
      const header = document.querySelector('header')!.getBoundingClientRect().bottom;
      window.scrollTo({top: window.scrollY + document.querySelector('#timeline > div')!.getBoundingClientRect().top - header - 20, behavior: 'instant'});
    });
    await expect.poll(async () => (await pinnedRow(page)).pinned).toBe(false);
    // the push alone, with the page standing still: the link's own scroll to its section is held off here
    await page.evaluate(() => {
      window.scrollTo = () => {};
    });
    const before = await page.evaluate(() => window.scrollY);
    await press(page, 'მიმართულებები');
    await expect.poll(() => barState(page)).toMatchObject({open: true});
    await expect.poll(async () => {
      const row = await pinnedRow(page);
      return row.pinned && row.top === row.bar;
    }).toBe(true);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test('the top 10\'s, the gallery\'s and the recommendations\' menus bring their card into view under the pinned year row', async ({page}) => {
    await openPortfolio(page);
    await choose(page, 'TOP 10', '05 · „გაგუა კლინიკა“ — სამშობიარო, თბილისი');
    await expect.poll(() => belowRow(page, '#top li:nth-child(5)')).toBe(16);

    const inItsRow = (section: string, index: number) =>
      page.evaluate(
        ([section, index]) => {
          const card = document.querySelectorAll(`#${section} [data-item]`)[index as number].getBoundingClientRect();
          const row = document.querySelector(`#${section} [data-strip]`)!.getBoundingClientRect();
          const years = document.querySelector('#timeline > div')!.getBoundingClientRect();
          return card.left >= row.left - 1 && card.right <= row.right + 1 && card.top >= years.bottom && card.bottom <= innerHeight;
        },
        [section, index] as const
      );
    await choose(page, 'გალერეა', `${GALLERY_ITEMS[5].year} · ${GALLERY_ITEMS[5].place.ka}`);
    await expect.poll(() => inItsRow('gallery', 5)).toBe(true);
    await choose(page, 'რეკომენდაციები', RECOMMENDATIONS[6].role.ka);
    await expect.poll(() => inItsRow('recommendations', 6)).toBe(true);
  });

  test('only its × or the same link rolls it up (Escape too); a click outside keeps it, another link swaps it, a link without parts rolls it up and jumps', async ({page}) => {
    await openPortfolio(page);
    const gallery = menuLink(page, 'გალერეა');
    // owner: „გათიშვის ღილაკი დაუმატე“ — the × at the bar's right end
    await gallery.click();
    const close = bar(page).getByRole('button', {name: 'დახურვა'});
    const corner = await close.evaluate((button) => innerWidth - button.getBoundingClientRect().right);
    expect(corner).toBeLessThanOrEqual(64);
    await close.click();
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});
    await expect(gallery).toBeFocused();

    await gallery.click();
    await expect.poll(() => barState(page)).toMatchObject({open: true});
    await page.keyboard.press('Escape');
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});
    await expect(gallery).toBeFocused();

    // a click on the page outside the header leaves it unrolled (the slide takes .25s)
    await gallery.click();
    await page.locator('h1').click();
    await page.waitForTimeout(400);
    expect(await barState(page)).toEqual({open: true, seen: true, underHeader: true});

    // owner: „სხვას რომ დააჭერ, სხვა ჩაირთოს“ — another link swaps the bar's buttons for its own
    const top = menuLink(page, 'TOP 10');
    await top.click();
    await expect(gallery).toHaveAttribute('aria-expanded', 'false');
    await expect(top).toHaveAttribute('aria-expanded', 'true');
    // a button per building on the list (the empty places of the ten are not parts to jump to)
    await expect(bar(page).getByRole('button', {name: /^\d\d · /})).toHaveCount(TOP_OBJECTS.length);
    await expect.poll(() => barState(page)).toEqual({open: true, seen: true, underHeader: true});
    await top.click();
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});

    for (const name of ['მთავარი', 'პარტნიორები']) {
      await expect(menuLink(page, name)).not.toHaveAttribute('aria-expanded');
    }
    // a link without parts has nothing to put in the bar: it rolls it up and jumps to its section
    await top.click();
    await expect.poll(() => barState(page)).toMatchObject({open: true});
    await menuLink(page, 'პარტნიორები').click();
    await expect(page).toHaveURL(/#partners$/);
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});
    // the jump lands below the year row pinned over the page, not under it
    await settle(page);
    expect(await belowRow(page, '#partners')).toBeGreaterThanOrEqual(0);
  });
});

test.describe('the section menu on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('the bar unrolls under the two-line header, its buttons scroll sideways inside it, the year strip pins under it', async ({page}) => {
    await openPortfolio(page);
    const link = page.getByRole('link', {name: 'მიმართულებები'});
    await link.click();
    const state = await page.locator('header [role="group"]').evaluate((element) => {
      const header = element.parentElement!.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const list = element.querySelector('ul')!;
      return {
        underHeader: Math.abs(box.top - header.bottom) <= 1,
        twoLineHeader: header.height > 60,
        scrolls: list.scrollWidth > list.clientWidth,
        pageX: document.documentElement.scrollWidth - innerWidth
      };
    });
    expect(state).toEqual({underHeader: true, twoLineHeader: true, scrolls: true, pageX: 0});

    await page.locator('header [role="group"]').getByRole('button', {name: '02 / 06 · წარმოება'}).click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const strip = document.querySelector('#timeline > div')!.lastElementChild!;
          const bar = document.querySelector('header [role="group"]')!.getBoundingClientRect();
          return strip.hasAttribute('data-pinned') && Math.abs(strip.getBoundingClientRect().top - bar.bottom) < 0.5;
        })
      )
      .toBe(true);
  });
});

test.describe('the work cards on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('the row takes a sideways finger swipe and the name stays on one line', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    const style = await row.getByRole('group').evaluate((stage) => getComputedStyle(stage).touchAction);
    // pan-y: the browser keeps up/down scrolling and hands sideways moves to the row
    expect(style).toBe('pan-y');
    const name = row.getByTestId('expertise-centre-card').locator('strong');
    // one line of 15px text is ~20px tall; the old direction-card rule wrapped it to two lines of 17px (43px)
    const height = await name.evaluate((element) => element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).fontSize));
    expect(height).toBeLessThan(1.8);
  });

  test('one card is on the stage; the next one glides in and Tab reaches only the one that is seen', async ({page}) => {
    await openPortfolio(page);
    const row = page.locator('section[aria-label="პროექტირება"]');
    await row.scrollIntoViewIfNeeded();
    const seen = () =>
      row.evaluate((section) => {
        const stage = section.querySelector('[role="group"]')!.getBoundingClientRect();
        return [...section.querySelectorAll<HTMLElement>('[role="group"] > button')]
          .filter((button) => {
            const box = button.getBoundingClientRect();
            return getComputedStyle(button).visibility === 'visible' && box.right > stage.left && box.left < stage.right;
          })
          .map((button) => ({name: button.querySelector('strong')!.textContent, tabbable: !button.inert}));
      });
    expect(await seen()).toEqual([{name: 'ბიზნეს-ცენტრი, თბილისი', tabbable: true}]);
    // the cards off the stage are hidden, so Tab cannot land on a card nobody sees
    const reachable = await row.evaluate(
      (section) =>
        [...section.querySelectorAll<HTMLElement>('[role="group"] > button')].filter(
          (button) => !button.inert && getComputedStyle(button).visibility === 'visible'
        ).length
    );
    expect(reachable).toBe(1);

    await row.getByRole('button', {name: 'შემდეგი სლაიდი'}).click();
    await expect.poll(seen).toEqual([{name: 'სასტუმრო, ბათუმი', tabbable: true}]);
  });
});

test.describe('home page badge', () => {
  test('the storyabout.me badge links to the portfolio', async ({page}) => {
    await page.goto('/');
    const badge = page.locator(`a[href="${PAGE}"]`).first();
    await expect(badge).toBeAttached();
    await expect(badge).toContainText('storyabout.me');
  });
});

/**
 * The invented stories and recommendations show the owner a layout; they must never reach the site (owner,
 * 27.11.2026: nothing invented on the page). Next.js fixes NODE_ENV per build, so content.ts is loaded here under
 * both values. This covers the data switch (SHOW_DEMO), not a built bundle; the work cards' demo (and the figures
 * counted from it) is not covered: it is on the site by the owner's choice (13.12.2026) until his real works replace it.
 */
test.describe('demo content', () => {
  const load = (nodeEnv: 'production' | 'development') =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          "import {createJiti} from 'jiti'; const c = await createJiti(process.cwd() + '/').import('./app/georgemerebashvili/content.ts');" +
            ' console.log(JSON.stringify({recommendations: c.RECOMMENDATIONS.length, gallery: c.GALLERY_ITEMS.length,' +
            ' partnerProjects: c.PARTNERS.filter((partner) => partner.project).length, nav: c.NAV_LINKS.map((link) => link.href),' +
            ' topEmpty: c.TOP_EMPTY_SLOTS}));'
        ],
        {env: {...process.env, NODE_ENV: nodeEnv}}
      ).toString()
    );

  test('a production build draws no invented story, recommendation or partner project, and links neither section', () => {
    expect(load('production')).toEqual({
      recommendations: 0,
      gallery: 0,
      partnerProjects: 0,
      nav: ['#home', '#timeline', '#expertise', '#top', '#partners'],
      // nor the empty top 10 places
      topEmpty: 0
    });
    // the healthy control: the dev server draws them
    expect(load('development')).toMatchObject({
      recommendations: RECOMMENDATIONS.length,
      gallery: GALLERY_ITEMS.length,
      partnerProjects: 4,
      topEmpty: 10 - TOP_OBJECTS.length
    });
  });
});

/**
 * Owner, 13.12.2026: „ეს გვერდი სლაიდერი რომ იყოს, იცვლებოდეს“, „3 საკმარისია … რამე სურათი ჩამისვი“, then „მონტაჟები,
 * პროექტირება და ა.შ. … წარმოებაც და პროექტირებაც“ (hero-slides.tsx).
 */
test.describe('the hero slides', () => {
  test.use({viewport: {width: 1512, height: 744}});

  const ROWS = ['design', 'manufacturing', 'installation', 'supervision', 'service'] as const;
  const rowOf = (key: (typeof ROWS)[number]) => WORK_ROWS.find((row) => row.key === key)!;
  const dots = (page: Page) => page.locator('#home [class*="heroDots"] button');
  // the cookie banner of a fresh browser lies over the dots at this size: the dots are pressed as a script presses them
  const show = async (page: Page, index: number) => {
    await dots(page).nth(index).dispatchEvent('click');
    await expect(page.locator('#home > div').nth(1)).toHaveAttribute('data-slide', String(index));
  };
  const state = (page: Page) =>
    page.evaluate(() => {
      const box = (element: Element) => element.getBoundingClientRect();
      const copy = document.querySelector('#home h1')!.closest('[data-slide]')!;
      const rail = copy.querySelector('[role="group"]')!;
      const slide = copy.querySelector('[data-kind][data-active]');
      const region = copy.querySelector('[class*="heroSlides"]')!;
      const style = getComputedStyle(copy);
      return {
        hero: Math.round(box(document.querySelector('#home')!).height),
        h1: getComputedStyle(copy.querySelector('h1')!).opacity,
        stats: getComputedStyle(copy.querySelector('[data-testid="hero-stats"]')!).opacity,
        kind: slide?.getAttribute('data-kind') ?? null,
        opacity: slide ? getComputedStyle(slide).opacity : null,
        title: slide?.querySelector('p')?.textContent ?? null,
        lead: slide?.querySelectorAll('p')[1]?.textContent ?? null,
        names: slide ? Array.from(slide.querySelectorAll('li strong')).map((name) => name.textContent) : [],
        loaded: slide ? Array.from(slide.querySelectorAll('img')).every((img) => img.complete && img.naturalWidth > 0) : null,
        // the slide lies over the column beside the logos, 32px from their line to the copy's right padding
        place: slide
          ? [box(slide).left - box(rail).right, box(copy).right - parseFloat(style.paddingRight) - box(slide).right, box(slide).top - box(copy).top].map(
              (value) => Math.round(value) || 0
            )
          : null,
        inside: slide
          ? Array.from(slide.querySelectorAll('p, li, a, span')).every((element) => {
              const [inner, outer] = [box(element), box(slide)];
              return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
            })
          : null,
        // the dots under the slides, in the middle of the column, inside the hero
        dots: [
          box(region).left + box(region).width / 2 - (box(region.lastElementChild!).left + box(region.lastElementChild!).width / 2),
          box(copy).bottom - box(region.lastElementChild!).bottom
        ].map((value) => Math.round(value) || 0)
      };
    });

  test('the hero, a slide for each direction of work, the TOP 10 and the partners, the hero never changing height', async ({page}) => {
    // „ოკ“ to supervision and service as well: eight slides
    await openPortfolio(page);
    await expect(dots(page)).toHaveCount(8);
    expect(await dots(page).evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))).toEqual([
      'სლაიდი 1 / 8: მთავარი',
      ...ROWS.map((key, index) => `სლაიდი ${index + 2} / 8: ${rowOf(key).title.ka}`),
      'სლაიდი 7 / 8: TOP 10',
      'სლაიდი 8 / 8: პარტნიორები'
    ]);
    await expect(dots(page).first()).toHaveAttribute('aria-current', 'true');
    const first = await state(page);
    expect(first).toMatchObject({h1: '1', stats: '1', kind: null});
    expect(first.dots).toEqual([0, 0]);

    // each direction: its own works, the first five of its row, their photos loaded
    for (const [index, key] of ROWS.entries()) {
      await show(page, index + 1);
      await expect.poll(async () => (await state(page)).opacity).toBe('1');
      const row = rowOf(key);
      const area = row.cards.reduce((sum, card) => sum + (card.area ?? 0), 0);
      const now = await state(page);
      expect(now).toMatchObject({kind: key, h1: '0', stats: '0', title: row.title.ka, loaded: true, inside: true, hero: first.hero, dots: [0, 0]});
      expect(now.lead).toBe(`${row.cards.length} ნამუშევარი${area > 0 ? ` · ${STATS_COPY.area(area).ka}` : ''}`);
      expect(now.names).toEqual(row.cards.slice(0, 5).map((card) => card.object.ka));
      expect(now.place).toEqual([32, 0, 16]);
    }

    // the TOP 10: the first building of each sector, in his order
    await show(page, 6);
    await expect.poll(async () => (await state(page)).opacity).toBe('1');
    const sectors = new Set<string>();
    const firsts = TOP_OBJECTS.filter((top) => !sectors.has(top.sector.en) && sectors.add(top.sector.en)).slice(0, 5);
    expect(await state(page)).toMatchObject({kind: 'top', title: 'TOP 10', names: firsts.map((top) => top.name.ka), loaded: true, inside: true, hero: first.hero});

    // the partners over a photo of his own, with the countries they come from
    await show(page, 7);
    await expect.poll(async () => (await state(page)).opacity).toBe('1');
    expect(await state(page)).toMatchObject({
      kind: 'partners',
      names: PARTNERS.map((partner) => partner.name),
      lead: [...new Set(PARTNERS.map((partner) => partner.country!.ka))].join(' · '),
      loaded: true,
      inside: true,
      hero: first.hero
    });
    await expect(page.locator('[data-kind="partners"] a')).toHaveAttribute('href', '#partners');

    // back to the hero's own text
    await show(page, 0);
    await expect.poll(async () => (await state(page)).h1).toBe('1');
    expect((await state(page)).kind).toBeNull();
    // a hidden slide cannot be reached: it is inert
    expect(await page.locator('[data-kind]').evaluateAll((slides) => slides.every((slide) => (slide as HTMLElement).inert))).toBe(true);
  });

  test('a picture opens its work or building in the viewer', async ({page}) => {
    await openPortfolio(page);
    await show(page, 1);
    await page.locator('[data-kind="design"] button').first().dispatchEvent('click');
    const work = rowOf('design').cards[0];
    await expect(portfolioDialog(page)).toContainText(`${work.object.ka}, ${work.place!.ka}`);
    await page.keyboard.press('Escape');
    await show(page, 6);
    await page.locator('[data-kind="top"] button').first().dispatchEvent('click');
    await expect(portfolioDialog(page)).toContainText(TOP_OBJECTS[0].name.ka);
  });

  test('moves on by itself, and stops while a picture is under the pointer or the hero is out of view', async ({page}) => {
    // a slide stays 7s, and each stop is watched for 8s
    test.setTimeout(60_000);
    await openPortfolio(page);
    const slide = () => page.locator('#home > div').nth(1).getAttribute('data-slide');
    const bar = page.locator('#home [class*="heroDotFill"]');
    await expect.poll(slide, {timeout: 10_000}).toBe('1');
    // the bar stops under the pointer: the pointer is put on the pictures as the slide comes (a hover() would first
    // wait for them to stand still, and on a busy machine the 7s could run out meanwhile)
    await show(page, 1);
    const pictures = (await page.locator('[data-kind="design"] [class*="slidePanels"]').boundingBox())!;
    await page.mouse.move(pictures.x + pictures.width / 2, pictures.y + pictures.height / 2);
    await expect(bar).toHaveCSS('animation-play-state', 'paused');
    // a change already under way when the bar stopped lands first
    await page.waitForTimeout(500);
    const held = await slide();
    await page.waitForTimeout(8000);
    expect(await slide()).toBe(held);
    await page.mouse.move(8, 400);
    await expect(bar).toHaveCSS('animation-play-state', 'running');
    await expect.poll(slide, {timeout: 10_000}).not.toBe(held);
    // and out of view
    await page.evaluate(() => window.scrollTo(0, 2000));
    await expect(bar).toHaveCSS('animation-play-state', 'paused');
    await page.waitForTimeout(500);
    const away = await slide();
    await page.waitForTimeout(8000);
    expect(await slide()).toBe(away);
  });

  test('for less motion the slides only change by their dots', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await openPortfolio(page);
    const bar = page.locator('#home [class*="heroDotFill"]');
    await expect(bar).toHaveCSS('animation-name', 'none');
  });

  test('below 1225px the hero is one slide, with no dots', async ({page}) => {
    await page.setViewportSize({width: 1100, height: 700});
    await openPortfolio(page);
    await expect(dots(page).first()).toBeHidden();
    await expect(page.locator('#home h1')).toHaveCSS('opacity', '1');
  });
});
