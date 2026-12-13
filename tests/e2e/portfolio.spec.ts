import {expect, test, type Locator, type Page} from '@playwright/test';

/**
 * /georgemerebashvili — the owner's portfolio page (ported from his ChatGPT design), and the
 * storyabout.me badge on the home page that opens it.
 *
 * The page shows no placeholder (owner's word, 27.11.2026): only years with real content are on the
 * strip, the empty gallery and awards sections are not rendered, and the logos replace the demo photos.
 *
 * Note: a fresh browser context also shows the site's cookie banner, which is itself a
 * role="dialog" (components/cookie-consent.tsx) that sits AFTER the page in DOM and tab order. So
 * the portfolio dialog is always looked up by its name, never as a bare `getByRole('dialog')`, and
 * the focus checks name the control that must hold focus rather than "somewhere inside a dialog".
 */

const PAGE = '/georgemerebashvili';

/**
 * Every year the strip offers, with the story title it must show: a milestone year's title is its
 * label(s), in the page language; the two written years are Georgian-only in the owner's design.
 */
const YEARS: ReadonlyArray<{year: number; ka: string; en: string}> = [
  {year: 1987, ka: 'დაბადება', en: 'Birth'},
  {year: 1992, ka: 'სკოლა', en: 'School'},
  {year: 2005, ka: 'უნივერსიტეტი · სამუშაო / მეწარმეობა', en: 'University · Work / entrepreneurship'},
  {year: 2008, ka: 'მაგისტრატურა', en: "Master's degree"},
  {year: 2018, ka: 'კომპანიის დაარსება', en: 'კომპანიის დაარსება'},
  {year: 2023, ka: 'Sazeo-ს MVP საქართველოში', en: 'Sazeo-ს MVP საქართველოში'}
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
    expect(years).toEqual(['1987', '1992', '2005', '2008', '2018', '2023']);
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

    // the strip is 1987 1992 2005 2008 2018 2023: "next" from 2023 stays, "previous" goes back to 2018
    await page.getByRole('button', {name: 'წინა წელი'}).click();
    await expect(yearButton(page, 2018)).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', {name: 'შემდეგი წელი'}).click();
    await expect(yearButton(page, 2023)).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', {name: 'შემდეგი წელი'}).click();
    await expect(yearButton(page, 2023)).toHaveAttribute('aria-pressed', 'true');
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

    // upper end: ArrowRight at 2023 changes nothing
    await yearButton(page, 2023).click();
    await yearButton(page, 2023).focus();
    await page.keyboard.press('ArrowRight');
    await expect(yearButton(page, 2023)).toHaveAttribute('aria-pressed', 'true');
    await expect(yearButton(page, 2023)).toBeFocused();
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
    await expect(card.locator('button')).toHaveText(['პროგრამული პლატფორმა', 'BMS / IoT']);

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
    await expect(page.getByRole('link', {name: 'Timeline'})).toBeVisible();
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
    // 4 focus areas + 6 rows' centre cards, opened and closed in both languages
    test.setTimeout(120_000);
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
      // every focus-area button of every year (2018: 2, 2023: 2; the milestone years have none)
      let focusAreas = 0;
      for (const {year} of YEARS) {
        await yearButton(page, year).click();
        const buttons = card.locator('button');
        const count = await buttons.count();
        for (let index = 0; index < count; index++) await scan(buttons.nth(index));
        focusAreas += count;
      }
      expect(focusAreas, `focus areas in ${language}`).toBe(4);
      // every expertise row's centre card
      const centres = page.getByTestId('expertise-centre-card');
      const rows = await centres.count();
      expect(rows, `expertise rows in ${language}`).toBeGreaterThan(0);
      for (let index = 0; index < rows; index++) await scan(centres.nth(index));
    }
  });

  test('gallery and awards have no section and no nav link while they hold nothing', async ({page}) => {
    await openPortfolio(page);
    await expect(page.locator('#gallery')).toHaveCount(0);
    await expect(page.locator('#awards')).toHaveCount(0);
    const nav = page.getByRole('navigation', {name: 'მთავარი მენიუ'});
    await expect(nav.getByRole('link')).toHaveText(['მთავარი', 'თაიმლაინი', 'მიმართულებები', 'Sazeo', 'კონტაქტი']);
    await expect(page.locator('a[href="#gallery"], a[href="#awards"]')).toHaveCount(0);

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByRole('navigation', {name: 'Main menu'}).getByRole('link')).toHaveText([
      'Home',
      'Timeline',
      'Expertise',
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
    await expect(logos).toHaveCount(3);
    for (let index = 0; index < 3; index++) {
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
      expect.stringContaining('/georgemerebashvili/logos/kaya.webp')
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
    await expect(page.getByRole('link', {name: 'Timeline'})).toBeVisible();
    await expect(page.getByRole('button', {name: 'EN', exact: true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('the EN toggle switches the page language', async ({page}) => {
    await openPortfolio(page);
    await expect(page.getByRole('link', {name: 'თაიმლაინი'})).toBeVisible();

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(page.getByRole('link', {name: 'Timeline'})).toBeVisible();
    await expect(page.getByRole('heading', {level: 1})).toHaveText(/Giorgi\s*Merebashvili/);
    await expect(page.getByRole('button', {name: 'EN', exact: true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', {name: 'ქარ', exact: true}).click();
    await expect(page.getByRole('link', {name: 'თაიმლაინი'})).toBeVisible();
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
    await expect(dialog.locator('img')).toHaveCount(1);
    await expect(dialog).toContainText('2019 · პროექტირება');
    await expect(dialog).toContainText('Wikimedia Commons');
    expect(await dialog.innerText()).not.toMatch(PLACEHOLDERS);

    // the dialog paints above the cookie banner: the bottom edge of the screen is not the banner
    expect(
      await page.evaluate(
        () => !!document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 8)?.closest('[aria-label="Cookie consent"]')
      )
    ).toBe(false);

    // focus moves into the dialog and neither Tab nor Shift+Tab can leave it: its only control is
    // the close button, so every press must land on it (without the trap, Tab goes on to the
    // cookie banner and Shift+Tab back into the page)
    const close = dialog.getByRole('button', {name: 'დახურვა'});
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();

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

  test('the Expertise nav link has a target', async ({page}) => {
    await openPortfolio(page);
    await expect(page.locator('#expertise')).toHaveCount(1);
    await page.getByRole('link', {name: 'მიმართულებები'}).click();
    await expect(page).toHaveURL(/#expertise$/);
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

  test('the directions link lands below the pinned row, not under it', async ({page}) => {
    await openPortfolio(page);
    await page.locator('a[href="#expertise"]').click();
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
        subtitleClear: title.querySelector('p')!.getBoundingClientRect().top - box.bottom,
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
    expect(pinned.width).toBe(56);
    // the title moves over for it, the subtitle stays below it, and the title still ends before the year strip
    expect(pinned.textClear).toBeGreaterThanOrEqual(8);
    expect(pinned.subtitleClear).toBeGreaterThanOrEqual(0);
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
});

/** Owner, 13.12.2026: a sixth row under the five direction rows, „სხვადასხვა“, for certificates and photos. */
test.describe('the sixth row', () => {
  test('six rows are numbered out of six and the last is the owner\'s „სხვადასხვა“ row', async ({page}) => {
    await openPortfolio(page);
    const rows = page.locator('#expertise > section');
    await expect(rows).toHaveCount(6);
    await expect(rows.first().locator('div').first()).toHaveText(/^01 \/ 06 · /);
    const misc = rows.nth(5);
    await expect(misc.locator('div').first()).toHaveText('06 / 06 · სხვადასხვა');
    await expect(misc.getByTestId('expertise-centre-card')).toContainText('საინჟინრო გამოფენა');

    await page.getByRole('button', {name: 'EN', exact: true}).click();
    await expect(misc.locator('div').first()).toHaveText('06 / 06 · Miscellaneous');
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
    await expect(card.getByRole('img', {name: 'მექანიკა'})).toBeVisible();
    await expect(card.getByRole('img', {name: 'ელექტროობა'})).toBeVisible();

    const layout = await card.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const stage = element.closest('[role="group"]')!.getBoundingClientRect();
      const photoBox = element.querySelector('img')!.getBoundingClientRect();
      const name = element.querySelector('strong')!.getBoundingClientRect();
      const icons = element.querySelector('[role="img"]')!.parentElement!.getBoundingClientRect();
      return {
        photoOnTop: photoBox.top - box.top <= 2 && photoBox.width >= box.width - 4,
        nameUnderPhoto: name.top >= photoBox.bottom - 0.5 && name.bottom <= box.bottom + 0.5,
        // „კონტენტი არ ჩანს ქარდზე“: the stage (it clips) was 184px and cut the 216px card's name and year off
        cardInsideStage: box.top >= stage.top - 0.5 && box.bottom <= stage.bottom + 0.5,
        iconsTopRight: icons.top - box.top <= 16 && box.right - icons.right <= 16
      };
    });
    expect(layout).toEqual({photoOnTop: true, nameUnderPhoto: true, cardInsideStage: true, iconsTopRight: true});
    // a work with mechanical works only shows one icon
    const hotel = page.locator('section[aria-label="პროექტირება"]').getByRole('button', {name: /სასტუმრო, ბათუმი/}).first();
    await expect(hotel.getByRole('img')).toHaveCount(1);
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
