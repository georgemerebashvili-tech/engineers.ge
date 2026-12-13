import {execFileSync} from 'node:child_process';
import {expect, test, type Locator, type Page} from '@playwright/test';
import {GALLERY_ITEMS, PARTNERS, RECOMMENDATIONS, TOP_OBJECTS, WORK_ROWS} from '../../app/georgemerebashvili/content';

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
 * გრაფიკში ჩასვი“), titled by its name; `objects` = the buildings the year's card lists under „TOP 10“.
 */
const YEARS: ReadonlyArray<{year: number; ka: string; en: string; objects?: readonly string[]}> = [
  {year: 1987, ka: 'დაბადება', en: 'Birth'},
  {year: 1992, ka: 'სკოლა', en: 'School'},
  {year: 2005, ka: 'უნივერსიტეტი · სამუშაო / მეწარმეობა', en: 'University · Work / entrepreneurship'},
  {year: 2008, ka: 'მაგისტრატურა', en: "Master's degree"},
  {year: 2015, ka: '„ისანი მოლი“', en: 'Isani Mall', objects: ['„ისანი მოლი“']},
  {year: 2016, ka: '„ბლექ სი არენა“', en: 'Black Sea Arena', objects: ['„ბლექ სი არენა“']},
  {year: 2017, ka: '„გაგუა კლინიკა“ — სამშობიარო', en: 'Gagua Clinic — maternity hospital', objects: ['„გაგუა კლინიკა“ — სამშობიარო']},
  {year: 2018, ka: 'კომპანიის დაარსება', en: 'კომპანიის დაარსება'},
  {year: 2019, ka: '„რუმს ჰოტელ კოხტა“', en: 'Rooms Hotel Kokhta', objects: ['„რუმს ჰოტელ კოხტა“']},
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
    const years = (await page.locator('#years button').allTextContents()).map((text) => text.trim());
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
    await expect(card.getByTestId('story-title')).toHaveText('უნივერსიტეტი · სამუშაო / მეწარმეობა');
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
    // the strip's building icon names it
    await expect(yearButton(page, 2016).getByRole('img', {name: '„ბლექ სი არენა“'})).toHaveCount(1);
    await expect(yearButton(page, 2023).getByRole('img', {name: 'თელავის აეროპორტი'})).toHaveCount(1);

    await yearButton(page, 2016).click();
    await expect(card).toContainText('2016 / TOP 10');
    await expect(card.getByTestId('story-title')).toHaveText('„ბლექ სი არენა“');
    await expect(card.locator('p')).toContainText('9 000 მაყურებელზე');
    await expect(card.getByRole('heading', {level: 4})).toHaveText(['TOP 10']);
    await card.getByRole('button', {name: '„ბლექ სი არენა“'}).click();
    const dialog = portfolioDialog(page);
    await expect(dialog.locator('h2')).toHaveText('„ბლექ სი არენა“, შეკვეთილი');
    await expect(dialog.locator('dl')).toContainText('TOP 10 სექტორისაკონცერტო არენები');
    await expect(dialog.locator('dl')).toContainText('გაიხსნა2016');
    await page.keyboard.press('Escape');
    await expect(card.getByRole('button', {name: '„ბლექ სი არენა“'})).toBeFocused();

    // every building with a published year is on the strip in that year; one without is on no year
    for (const top of TOP_OBJECTS) {
      const icons = page.locator('#years').getByRole('img', {name: top.name.ka, exact: true});
      if (top.year === undefined) await expect(icons).toHaveCount(0);
      else await expect(yearButton(page, top.year).getByRole('img', {name: top.name.ka, exact: true})).toHaveCount(1);
    }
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
    await expect(title).toHaveText('University · Work / entrepreneurship');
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
      expect(focusAreas, `focus areas in ${language}`).toBe(4 + YEARS.reduce((sum, {objects}) => sum + (objects?.length ?? 0), 0));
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
      'გალერეა',
      // owner, 13.12.2026: „ეს ჩაიტანე ბოლოში“
      'Sazeo',
      'კონტაქტი'
    ]);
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
      'Gallery',
      'Sazeo',
      'Contact'
    ]);
  });

  test('contact shows the e-mail and nothing placeholder', async ({page}) => {
    await openPortfolio(page);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', {name: 'ceo@sazeo.io'})).toHaveAttribute('href', 'mailto:ceo@sazeo.io');
    await expect(contact.locator('p')).toHaveCount(0);
  });

  test('every company logo loads and has an alt text', async ({page}) => {
    await openPortfolio(page);
    const logos = page.getByRole('group', {name: 'კომპანიები'}).locator('img');
    // five companies; Stepup has no logo file yet and shows its name instead
    await expect(page.getByRole('group', {name: 'კომპანიები'}).locator('strong')).toHaveText([
      'KAYA',
      'Sazeo',
      'KAYA Engineering',
      'Stepup',
      'engineers.ge'
    ]);
    await expect(logos).toHaveCount(4);
    for (let index = 0; index < 4; index++) {
      const logo = logos.nth(index);
      await logo.scrollIntoViewIfNeeded();
      await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      await expect(logo).toHaveAttribute('alt', /\S/);
      await expect(logo).toHaveAttribute('alt', /ლოგო$/);
    }
    // the third card shows the KAYA wordmark, so its alt says KAYA (the card's visible name says KAYA Engineering)
    await expect(logos.nth(2)).toHaveAttribute('alt', 'KAYA ლოგო');
    // no demo photo is left behind
    expect(await logos.evaluateAll((images) => images.map((img) => (img as HTMLImageElement).src))).toEqual([
      expect.stringContaining('/georgemerebashvili/logos/kaya.webp'),
      expect.stringContaining('/georgemerebashvili/logos/sazeo.webp'),
      expect.stringContaining('/georgemerebashvili/logos/kaya.webp'),
      expect.stringContaining('/georgemerebashvili/logos/engineers.svg')
    ]);
  });

  test('the Sazeo section shows the Sazeo mark', async ({page}) => {
    await openPortfolio(page);
    const mark = page.locator('#sazeo img');
    await expect(mark).toBeVisible(); // 1440px wide: above the 1250px breakpoint that hides it
    await mark.scrollIntoViewIfNeeded();
    await expect.poll(() => mark.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(mark).toHaveAttribute('alt', 'Sazeo ლოგო');
    // it sits on the same light tile as the hero logos: its blue is only 2.57:1 on the dark-mode section
    await expect(mark).toHaveCSS('background-color', 'rgb(246, 249, 252)');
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
    await expect(logos).toHaveCount(4);
    for (let index = 0; index < 4; index++) {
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
    const lines = [...copyElement.children].map((child) => child.getBoundingClientRect());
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

      // a little lower, not a different page: 575px before, 540px now
      expect(layout.heroHeight).toBeLessThan(575);
      expect(layout.heroHeight).toBeGreaterThanOrEqual(480);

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
        subtitle: title.querySelector('p'),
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
    expect(pinned.subtitle).toBeNull();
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
    expect(layout).toMatchObject({photoFillsFrame: true, fit: 'cover', annotationRightOfPhoto: true});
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
test.describe('the career in numbers under the company cards', () => {
  test.use({viewport: {width: 1512, height: 744}});

  const expected = () => {
    let areaDesign = 0;
    let areaInstallation = 0;
    let areaSupervision = 0;
    let firstEngineering = Infinity;
    let firstManufacturing = Infinity;
    const buildings = new Set<string>();
    for (const row of WORK_ROWS) {
      for (const card of row.cards) {
        if (row.key === 'manufacturing') firstManufacturing = Math.min(firstManufacturing, card.year);
        if (row.key === 'manufacturing' || row.key === 'misc') continue;
        buildings.add(`${card.object.ka}, ${card.place?.ka}`);
        firstEngineering = Math.min(firstEngineering, card.year);
        if (row.key === 'design') areaDesign += card.area ?? 0;
        if (row.key === 'installation') areaInstallation += card.area ?? 0;
        if (row.key === 'supervision') areaSupervision += card.area ?? 0;
      }
    }
    const m2 = (value: number) => `${value.toLocaleString('en-US').split(',').join(' ')} მ²`;
    const year = new Date().getFullYear();
    return [
      `${buildings.size}ობიექტი`,
      `${m2(areaDesign)}პროექტირება`,
      `${m2(areaInstallation)}მონტაჟი`,
      `${m2(areaSupervision)}ზედამხედველობა`,
      `${year - firstEngineering} წელიინჟინერიაში`,
      `${year - firstManufacturing} წელიწარმოებაში`
    ];
  };

  /** Where the tiles and the company cards are, once the tiles' rise-in is over. */
  const tileLayout = async (page: Page) => {
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
    return page.evaluate(() => {
      const round = (value: number) => Math.round(value * 100) / 100;
      const list = document.querySelector('[data-testid="hero-stats"]')!;
      const tiles = Array.from(list.querySelectorAll('li')).map((tile) => tile.getBoundingClientRect());
      const cards = Array.from(document.querySelectorAll('#home [role="group"] > div:last-child > div')).map((card) => card.getBoundingClientRect());
      const hero = document.querySelector('#home')!.getBoundingClientRect();
      return {
        tileWidths: [...new Set(tiles.map((tile) => round(tile.width)))],
        tileHeights: [...new Set(tiles.map((tile) => round(tile.height)))],
        cardWidths: [...new Set(cards.map((card) => round(card.width)))],
        cardHeights: [...new Set(cards.map((card) => round(card.height)))],
        tileLefts: tiles.map((tile) => round(tile.left)),
        // the two rows start and end together
        rowStarts: [round(tiles[0].left), round(cards[0].left)],
        rowEnds: [round(tiles[tiles.length - 1].right), round(cards[cards.length - 1].right)],
        gaps: [...new Set(tiles.slice(1).map((tile, index) => round(tile.left - tiles[index].right)))],
        belowCards: round(tiles[0].top - cards[0].bottom),
        // „alignment left“: the row starts where the hero's name does
        nameLeft: round(document.querySelector('#home h1')!.getBoundingClientRect().left),
        inHero: tiles.every((tile) => tile.bottom <= hero.bottom),
        cut: Array.from(list.querySelectorAll('li > strong, li > span')).filter(
          (text) => text.scrollWidth > text.clientWidth + 1 || text.getBoundingClientRect().right > text.parentElement!.getBoundingClientRect().right + 0.5
        ).length,
        scrolls: list.scrollWidth > list.clientWidth
      };
    });
  };

  test('six tiles under the cards add up the works; the menu has no icon any more', async ({page}) => {
    await openPortfolio(page);
    const tiles = page.getByRole('list', {name: 'მოკლედ ციფრებში'}).locator('li');
    await expect(tiles).toHaveText(expected());
    await expect(tiles.locator('svg')).toHaveCount(6);
    const works = WORK_ROWS.reduce((sum, row) => sum + row.cards.length, 0);
    await expect(page.getByTestId('hero-stats')).toHaveAttribute('title', `დათვლილია ამ გვერდზე ჩატვირთული ${works} სამუშაოდან`);
    // the menu's only button is the „თაიმლაინი“ toggle, and it draws no icon
    const nav = page.getByRole('navigation', {name: 'მთავარი მენიუ'});
    await expect(nav.getByRole('button')).toHaveText(['თაიმლაინი']);
    await expect(nav.locator('svg')).toHaveCount(0);
  });

  for (const [width, height] of [
    [1512, 744],
    [1440, 900],
    [1280, 720]
  ] as const) {
    test(`${width}x${height}: five equal cards and six equal tiles make two rows of one length, from the left`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openPortfolio(page);
      const layout = await tileLayout(page);
      // 5 × 136 + 4 × 8 = 6 × 112 + 5 × 8 = 712: every size and gap a multiple of 8
      expect(layout.cardWidths).toEqual([136]);
      expect(layout.tileWidths).toEqual([112]);
      expect(layout.cardHeights).toEqual([88]);
      expect(layout.tileHeights).toEqual([40]);
      expect(layout.gaps).toEqual([8]);
      expect(layout.belowCards).toBe(8);
      expect(layout.rowStarts[0]).toBe(layout.rowStarts[1]);
      expect(layout.rowEnds[0]).toBe(layout.rowEnds[1]);
      expect(layout.rowEnds[0] - layout.rowStarts[0]).toBeCloseTo(712, 1);
      // „alignment left“: the rows start where the hero's name does
      expect(layout.rowStarts[0]).toBe(layout.nameLeft);
      expect(layout).toMatchObject({inHero: true, cut: 0, scrolls: false});
    });
  }

  test('follows the page language', async ({page}) => {
    await openPortfolio(page);
    await page.getByRole('button', {name: 'EN', exact: true}).click();
    const tiles = page.getByRole('list', {name: 'In numbers'}).locator('li');
    await expect(tiles.first()).toHaveText(/^\d+projects$/);
    await expect(tiles.nth(1)).toHaveText(/^[\d,]+ m²designed$/);
  });

  test('on a narrow laptop the row scrolls sideways and its last tile scrolls clear of the fade', async ({page}) => {
    await page.setViewportSize({width: 1100, height: 700});
    await openPortfolio(page);
    const layout = await tileLayout(page);
    expect(layout).toMatchObject({scrolls: true, cut: 0, inHero: true});
    const end = await page.getByTestId('hero-stats').evaluate((list) => {
      list.scrollLeft = list.scrollWidth;
      const tiles = list.querySelectorAll('li');
      return list.getBoundingClientRect().right - tiles[tiles.length - 1].getBoundingClientRect().right;
    });
    expect(end).toBeGreaterThanOrEqual(48);
  });
});

test.describe('the career in numbers on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('the tiles go two by two, all inside the screen', async ({page}) => {
    await openPortfolio(page);
    const tiles = await page.getByTestId('hero-stats').evaluate((list) =>
      Array.from(list.querySelectorAll('li')).map((tile) => tile.getBoundingClientRect())
    );
    expect(tiles).toHaveLength(6);
    expect(new Set(tiles.map((tile) => Math.round(tile.left))).size).toBe(2);
    expect(new Set(tiles.map((tile) => Math.round(tile.width))).size).toBe(1);
    expect(tiles.every((tile) => tile.left >= 0 && tile.right <= 390)).toBe(true);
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

/** Nine menu links did not fit and pushed the page 140px wider than a 960px window (13.12.2026). */
test.describe('the menu with nine links', () => {
  for (const width of [1512, 1280, 1100, 960]) {
    test(`${width}px: the page does not scroll sideways${width >= 1280 ? ' and every link is in view' : ''}`, async ({page}) => {
      await page.setViewportSize({width, height: 800});
      await openPortfolio(page);
      const menu = await page.evaluate(() => {
        const nav = document.querySelector('header nav')!;
        const edge = nav.getBoundingClientRect().right;
        const actions = document.querySelector('header > div:last-child')!.getBoundingClientRect();
        const clipped = getComputedStyle(nav).overflowX !== 'visible';
        return {
          pageX: document.documentElement.scrollWidth - innerWidth,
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

/** Owner, 13.12.2026: „აქ ჩაამატე რეკომენდატორები“ (under the works' last row, before Sazeo). */
test.describe('recommendations', () => {
  test.use({viewport: {width: 1512, height: 744}});

  test('come right after the works, each quote signed; Sazeo closes the page before the contact', async ({page}) => {
    await openPortfolio(page);
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll('main > section[id]')).map((section) => section.id));
    expect(ids.slice(ids.indexOf('timeline'), ids.indexOf('timeline') + 3)).toEqual(['timeline', 'recommendations', 'top']);
    // owner, 13.12.2026: „ეს ჩაიტანე ბოლოში“
    expect(ids.slice(-2)).toEqual(['sazeo', 'contact']);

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
    await expect(bar(page).getByRole('button', {name: /^\d\d · /})).toHaveCount(10);
    await expect.poll(() => barState(page)).toEqual({open: true, seen: true, underHeader: true});
    await top.click();
    await expect.poll(() => barState(page)).toMatchObject({open: false, seen: false});

    for (const name of ['მთავარი', 'Sazeo', 'პარტნიორები', 'კონტაქტი']) {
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
 * both values. This covers the data switch (SHOW_DEMO), not a built bundle; the work cards' demo (and the top 10
 * worked out from it) is not covered: it is replaced with the real works before an upload.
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
            ' partnerProjects: c.PARTNERS.filter((partner) => partner.project).length, nav: c.NAV_LINKS.map((link) => link.href)}));'
        ],
        {env: {...process.env, NODE_ENV: nodeEnv}}
      ).toString()
    );

  test('a production build draws no invented story, recommendation or partner project, and links neither section', () => {
    expect(load('production')).toEqual({
      recommendations: 0,
      gallery: 0,
      partnerProjects: 0,
      nav: ['#home', '#timeline', '#expertise', '#top', '#partners', '#sazeo', '#contact']
    });
    // the healthy control: the dev server draws them
    expect(load('development')).toMatchObject({recommendations: RECOMMENDATIONS.length, gallery: GALLERY_ITEMS.length, partnerProjects: 4});
  });
});
