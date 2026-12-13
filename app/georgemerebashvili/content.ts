/**
 * Text and data of /georgemerebashvili, ported from the owner's supplied design
 * (data-ka / data-en pairs in the markup, timelineData / expertiseItems in its script).
 *
 * Placeholders are not shown (owner's word, 27.11.2026): a year without real content is not offered
 * on the strip, and a section without items (recommendations, gallery, awards) renders nothing and drops
 * its nav link. The data shapes stay, so adding a year to TIMELINE_DATA / MILESTONES, an item to
 * GALLERY_ITEMS or a card to AWARD_ITEMS brings it back without touching a component. Nothing here
 * may be invented: only what the owner stated or what is verified goes in — except the blocks marked
 * STATUS: DEMO, which show the owner a layout while he gathers the real material and are replaced before
 * upload (the new gallery and recommendations ones are not even drawn by a production build, see SHOW_DEMO).
 * The design's "KAIA" was corrected to "KAYA" on the owner's word (27.11.2026).
 */

export type Lang = 'ka' | 'en';
export type Bilingual = {ka: string; en: string};

export const pick = (text: Bilingual, lang: Lang): string => text[lang];

/** Plain strings (e.g. "Sazeo", "BMS / Sazeo") are never translated by the design; pairs follow the language. */
export const resolveText = (value: Bilingual | string, lang: Lang): string =>
  typeof value === 'string' ? value : value[lang];

/**
 * The `lang` attribute a resolved text needs: "ka" when the page is English but the text is
 * Georgian-only (a plain string of the design, not a pair), so that a screen reader does not read it
 * with an English voice (WCAG 3.1.2); nothing otherwise. Decided by the script of the text itself.
 */
export const langOfText = (text: string, lang: Lang): 'ka' | undefined =>
  lang === 'en' && /[\u10A0-\u10FF\u1C90-\u1CBF]/.test(text) ? 'ka' : undefined;

const bi = (ka: string, en: string): Bilingual => ({ka, en});

/* ------------------------------------------------------------------ header */

export const BRAND = bi('გიორგი მერებაშვილი', 'Giorgi Merebashvili');

export const NAV_ARIA_LABEL = bi('მთავარი მენიუ', 'Main menu');

/** The blue bar a menu link opens (section-menu.tsx): „გადასვლა: მიმართულებები“. */
export const SECTION_MENU_COPY = {label: bi('გადასვლა', 'Go to')};

export const THEME_BUTTON_LABEL = bi('თემის შეცვლა', 'Switch theme');

/* -------------------------------------------------------------------- hero */

export const HERO = {
  portraitAlt: 'გიორგი მერებაშვილის პორტრეტი ოფისში',
  /** Lines of the h1 (the design joined them with <br>). */
  nameLines: {ka: ['გიორგი', 'მერებაშვილი'], en: ['Giorgi', 'Merebashvili']},
  // no subtitle under the name: „ინჟინერი • მეწარმე“ went at the owner's word, 13.12.2026 (on the logos' rail: „წაშალე“)
  headline: bi('პროექტიდან მომსახურებამდე', 'From design to service'),
  future: bi('ერთად შევქმნათ უკეთესი მომავალი', 'Let’s build a better future together'),
  // owner, 13.12.2026, on the „ჩემი ისტორია“ button: „ეს წაშალე და დააწერე მუდმივი ზრდის 24 წელი“, then, with an arrow
  // from it to the strip's „პროფესიული გზა · 14 წელი“: „იდენტური რომ იყოს, სისტემიდან იღებდეს მონაცემებს“ — the years
  // are counted from professionSince (the first uploaded work), as the strip's are; with no work uploaded there is no
  // line. The number sits between the two halves of each language.
  growth: {ka: ['მუდმივი ზრდის ', ' წელი'], en: ['', ' years of constant growth']},
  // the group's name for a screen reader; its visible heading went at the owner's word, 13.12.2026: „კომპანიები და
  // საქმიანობის მიმართულებები — ეს ტექსტი წაშალე“
  companiesAriaLabel: bi('კომპანიები', 'Companies')
} as const;

export type PortfolioImage = {src: string; width: number; height: number};

/**
 * Company logos (public/georgemerebashvili/logos), WebP with alpha, cut at 2x of the largest size
 * they are shown at: the KAYA wordmark (cropped to its ink, 420x66) in a ~210px card slot, the
 * Sazeo wordmark (384x81, from the owner's sazeo.io/assets/sazeo-logo.556c2f84f0.png, 13.12.2026: „ეს ლოგო“) in its
 * company card.
 */
export const LOGOS = {
  kaya: {src: '/georgemerebashvili/logos/kaya.webp', width: 420, height: 66},
  sazeo: {src: '/georgemerebashvili/logos/sazeo-wordmark.webp', width: 384, height: 81},
  // the owner's kaya-engineering.com/wp-content/uploads/2025/09/KAIAA.png (13.12.2026), white on navy, redrawn as
  // kaya.webp's one blue on transparency so that it is dimmed as the other logos are
  kayaEngineering: {src: '/georgemerebashvili/logos/kaya-engineering.webp', width: 360, height: 118}
} as const satisfies Record<string, PortfolioImage>;

/**
 * Owner, 13.12.2026, beside the three cards: „stepup და ენჯინეერს.გე — ინჟინრების ონლაინ პლატფორმა“.
 * A company with no logo file (Stepup; engineers.ge, whose „E“ mark went at „ენჯინეერს.გე დააწერე“) shows its
 * `wordmark` set as text on the tile; `note` is what the company is, as the card's tooltip.
 * The order is the work's own (owner, 13.12.2026: „კომპანიები ლოგიკურად დაალაგე: ცოდნის გაზიარება, პროექტირება,
 * წარმოება, მონტაჟები“, each named on his picture — engineers.ge, Stepup, KAYA, KAYA Engineering, then Sazeo's
 * automation). What each does is not written under its logo: the line was tried and taken off the same day
 * („არ ვარგა, ეგ ტექსტი მოაშორე — მონტაჟები და აშ“).
 * `url`: „ლოგოებს … რომ დააჭერ საიტი ცალკე ფანჯარაში გახსენი“ — the card opens the company's site in a new tab. Only
 * addresses that answered on 13.12.2026 are here (kaya.ge, sazeo.io, kaya-engineering.com, engineers.ge); stepup.ge
 * has no DNS record, so Stepup's card is not a link until the owner gives an address.
 */
export const COMPANIES: ReadonlyArray<{
  name: string;
  monogram: string;
  note?: Bilingual;
  url?: string;
  logo?: {alt: Bilingual; image: PortfolioImage};
  wordmark?: string;
}> = [
  {
    name: 'engineers.ge',
    monogram: 'E',
    note: bi('ინჟინრების ონლაინ პლატფორმა', "Engineers' online platform"),
    url: 'https://engineers.ge',
    wordmark: 'engineers.ge'
  },
  {name: 'Stepup', monogram: 'S', wordmark: 'STEPUP'},
  {
    name: 'KAYA',
    monogram: 'K',
    url: 'https://kaya.ge',
    logo: {alt: bi('KAYA ლოგო', 'KAYA logo'), image: LOGOS.kaya}
  },
  {
    name: 'KAYA Engineering',
    monogram: 'K',
    url: 'https://kaya-engineering.com',
    logo: {alt: bi('KAYA Engineering ლოგო', 'KAYA Engineering logo'), image: LOGOS.kayaEngineering}
  },
  // not highlighted any more (owner, 13.12.2026: „Sazeo-ზე აქცენტი მოხსენი“)
  {
    name: 'Sazeo',
    monogram: 'S',
    url: 'https://sazeo.io',
    logo: {alt: bi('Sazeo ლოგო', 'Sazeo logo'), image: LOGOS.sazeo}
  }
];

/* ------------------------------------------------------------------ top 10 */

/**
 * One of the owner's top buildings. He picked them himself and sent their photos (13.12.2026: „აი ეს ტოპ 10
 * ობიექტი წესით ინტერნეტში ნახავ და ჩასვი“, then „ისანი მოლი დავამატე … რამდენი მ2 ფართია და რომელ წელს გაიხსნა
 * და შესაბამისად დროის გრაფიკში ჩასვი“). The area and the year are the published figures, each traceable to
 * `sources`; a figure nobody published is left out, never estimated (the card then shows nothing for it).
 */
export type TopObject = {
  name: Bilingual;
  place: Bilingual;
  /**
   * the sector it is a top building of, plural (owner, 13.12.2026: „ტოპ 10 დააწერე ტოპ 10 სექტორში … კლინიკები,
   * სასწავლო დაწესებულებები, სასტუმროები და აშ“); the list spans sectors on purpose
   */
  sector: Bilingual;
  /** total floor area as published, m² */
  area?: number;
  /** the year it opened; with `stage: 'design'`, the year of the design */
  year?: number;
  /** 'design': not built yet */
  stage?: 'design';
  text: Bilingual;
  /** the owner's photos of it; the card shows the first, its dialog all of them */
  images: readonly TopPhoto[];
  /** where the area and the year come from: not shown (owner, 13.12.2026: „წყაროები არ გვინდა“), kept so that every
   *  figure stays traceable */
  sources: readonly string[];
};

/** `position`: which part of the photo a card's crop keeps (CSS object-position); the viewer shows the whole photo. */
export type TopPhoto = PortfolioImage & {position?: string};

const topPhoto = (file: string, width: number, height: number, position?: string): TopPhoto => ({
  src: `/georgemerebashvili/top/${file}.webp`,
  width,
  height,
  ...(position ? {position} : {})
});

const TBILISI = bi('თბილისი', 'Tbilisi');

/** In the owner's order: the order his message listed them in. */
export const TOP_OBJECTS: readonly TopObject[] = [
  {
    name: bi('„აგროჰაბი“ სანაპიროზე', 'Agrohub on the Riverside'),
    place: TBILISI,
    sector: bi('მრავალფუნქციური ცენტრები', 'Mixed-use complexes'),
    // the sum of the three parts Studio 9 publishes (3 329 + 5 597 + 1 425); it gives no other total
    area: 10351,
    year: 2024,
    text: bi(
      'ხუთდონიანი შენობა ზვიად გამსახურდიას სანაპიროსა და ჯავახიშვილის ქუჩას შორის: ჰიპერმარკეტი 3 329 მ², პარკინგი 115 მანქანაზე 5 597 მ², რესტორანი ტერასებით 1 425 მ². გაიხსნა 2024 წლის მარტში. არქიტექტორი — Studio 9; Architizer A+Awards 2025-ის გამარჯვებული (Mixed Use).',
      'A five-level building between the Zviad Gamsakhurdia embankment and Javakhishvili Street: a 3,329 m² hypermarket, 5,597 m² of parking for 115 cars and a 1,425 m² restaurant with terraces. Opened in March 2024. Architect: Studio 9; winner of the Architizer A+Awards 2025 (Mixed Use).'
    ),
    images: [topPhoto('agrohub', 1600, 838)],
    sources: ['studio9.ge', 'economy.ge']
  },
  {
    name: bi('„არტიზანი“ — დიზაინ სასტუმრო', 'Artizan Design Hotel'),
    place: TBILISI,
    sector: bi('სასტუმროები', 'Hotels'),
    year: 2023,
    text: bi(
      'ხუთვარსკვლავიანი სასტუმრო 81 ნომრით ვერაზე, იაკობ ნიკოლაძის ქუჩა 12; იქვეა იაკობ ნიკოლაძის მუზეუმი.',
      'A five-star hotel with 81 rooms in Vera, 12 Iakob Nikoladze Street, with the Iakob Nikoladze Museum on site.'
    ),
    images: [topPhoto('artizan', 1024, 683)],
    sources: ['places.georgia.travel', 'trip.com']
  },
  {
    name: bi('„რუმს ჰოტელ კოხტა“', 'Rooms Hotel Kokhta'),
    place: bi('ბაკურიანი', 'Bakuriani'),
    sector: bi('სასტუმროები', 'Hotels'),
    area: 17500,
    year: 2019,
    text: bi(
      'სასტუმრო და აპარტამენტები კოხტა-მიტარბის კურორტზე, ფერდობზე პირდაპირი გასასვლელით (ski-in / ski-out); პირველ სტუმრებს 2019 წლის დეკემბრის ბოლოს უმასპინძლა. დღეს — Kokhta Bakuriani.',
      'A hotel with apartments in the Kokhta-Mitarbi resort, with direct access to the slopes (ski-in / ski-out); it took its first guests at the end of December 2019. Today: Kokhta Bakuriani.'
    ),
    images: [topPhoto('kokhta-1', 1024, 623), topPhoto('kokhta-2', 825, 465), topPhoto('kokhta-3', 1280, 1600)],
    sources: ['anagi.ge', 'cbw.ge', 'bm.ge']
  },
  {
    name: bi('თელავის აეროპორტი', 'Telavi Airport'),
    place: bi('თელავი', 'Telavi'),
    sector: bi('აეროპორტები', 'Airports'),
    area: 1800,
    year: 2023,
    stage: 'design',
    text: bi(
      'ტერმინალის კონცეპტ-დიზაინი. არქიტექტორი — Khmaladze Architects, დამკვეთი — საქართველოს გაერთიანებული აეროპორტები; პროექტირების ეტაპზე.',
      'Concept design of the terminal. Architect: Khmaladze Architects; client: United Airports of Georgia; in design.'
    ),
    // one photo, as he sent it (owner, 13.12.2026: „აეროპორტი დუბლირებულადაა ერთი უნდა წავშალოთ“ — a crop of it
    // stood beside it); the card keeps its top, the render with its title
    images: [topPhoto('telavi', 1280, 1280, 'center top')],
    sources: ['giorgikhmaladze.com']
  },
  {
    name: bi('„გაგუა კლინიკა“ — სამშობიარო', 'Gagua Clinic — maternity hospital'),
    place: TBILISI,
    sector: bi('კლინიკები', 'Clinics'),
    area: 13000,
    year: 2017,
    text: bi(
      'სამშობიარო კლინიკა 100 საწოლზე: 10 სამშობიარო ბლოკი, 4 საოპერაციო და ინტენსიური თერაპია. არქიტექტორი — Tsutskiridze+Architects.',
      'A 100-bed maternity hospital: 10 delivery suites, 4 operating theatres and intensive care. Architect: Tsutskiridze+Architects.'
    ),
    images: [topPhoto('gagua', 1600, 1200)],
    sources: ['archello.com', 'healthcaresnapshots.com']
  },
  {
    name: bi('ქუთაისის საერთაშორისო აეროპორტი', 'Kutaisi International Airport'),
    place: bi('ქუთაისი', 'Kutaisi'),
    sector: bi('აეროპორტები', 'Airports'),
    area: 30000,
    year: 2021,
    text: bi(
      'ახალი ტერმინალით აეროპორტის ფართი 4 800 მ²-დან 30 000 მ²-მდე გაიზარდა; განახლებული აეროპორტი 2021 წლის ივნისში გაიხსნა.',
      'The new terminal took the airport from 4,800 m² to 30,000 m²; the upgraded airport opened in June 2021.'
    ),
    images: [topPhoto('kutaisi-1', 1600, 687), topPhoto('kutaisi-2', 1600, 592)],
    sources: ['propertygeorgia.ge', 'agenda.ge']
  },
  {
    name: bi('„ბლექ სი არენა“', 'Black Sea Arena'),
    place: bi('შეკვეთილი', 'Shekvetili'),
    sector: bi('საკონცერტო არენები', 'Concert arenas'),
    area: 24000,
    year: 2016,
    text: bi(
      'ღია საკონცერტო არენა 9 000 მაყურებელზე, გასაშლელი სახურავით; გაიხსნა 2016 წლის ივლისში.',
      'An open-air concert arena for 9,000 people under a retractable roof; opened in July 2016.'
    ),
    images: [topPhoto('black-sea-arena', 1600, 1068)],
    sources: ['sbp.de', 'wikipedia.org']
  },
  {
    name: bi('„ისანი მოლი“', 'Isani Mall'),
    place: TBILISI,
    sector: bi('სავაჭრო ცენტრები', 'Shopping centres'),
    area: 7000,
    year: 2015,
    text: bi(
      'სავაჭრო ცენტრი ნავთლუღის ქუჩაზე, Carrefour-ის მარკეტით; გაიხსნა 2015 წლის 27 ნოემბერს.',
      'A shopping centre on Navtlugi Street, with a Carrefour market; opened on 27 November 2015.'
    ),
    images: [topPhoto('isani-mall', 1065, 520)],
    sources: ['fortuna.ge']
  },
  // owner, 13.12.2026: „შატო მუხრანი დაამატე“ — he sent its photo
  {
    name: bi('„შატო მუხრანი“', 'Château Mukhrani'),
    place: bi('მუხრანი', 'Mukhrani'),
    sector: bi('ისტორიული ძეგლები', 'Heritage buildings'),
    year: 2022,
    text: bi(
      'ივანე მუხრანბატონის XIX საუკუნის სასახლე. რესტავრაცია 2016 წელს დაიწყო: არქიტექტურა — Elgaard Architecture, ინტერიერი — Juan Pablo Molyneux. ოფიციალურად გაიხსნა 2022 წლის 29 ოქტომბერს.',
      'The 19th-century palace of Ivane Mukhranbatoni. Its restoration began in 2016: architecture by Elgaard Architecture, interiors by Juan Pablo Molyneux. It officially opened on 29 October 2022.'
    ),
    images: [topPhoto('mukhrani', 768, 412)],
    sources: ['cbw.ge', 'bm.ge', 'elgaardarchitecture.com']
  }
];

export const TOP_COPY = {
  // owner, 13.12.2026: „TOP 10“ — the heading and its menu link
  heading: bi('TOP 10', 'TOP 10'),
  nav: bi('TOP 10', 'TOP 10'),
  // owner, 13.12.2026: „ხაზი გაუსვი რომ სხვადასხვა კატეგორიის ტოპ 10 ია“
  note: bi('სხვადასხვა კატეგორიის ტოპ 10', 'A top 10 across categories'),
  sector: bi('TOP 10 სექტორი', 'TOP 10 sector'),
  opened: bi('გაიხსნა', 'Opened'),
  design: bi('კონცეპტ-დიზაინი', 'Concept design'),
  stage: bi('ეტაპი', 'Stage'),
  openObject: bi('გახსენით ობიექტი', 'Open project'),
  empty: bi('ცარიელი ადგილი', 'Empty place')
};

/** „გაიხსნა 2021“, or „კონცეპტ-დიზაინი · 2023“ for a design; empty when no year is published. */
export const topWhen = (top: TopObject, lang: Lang): string => {
  if (top.stage === 'design') return top.year ? `${pick(TOP_COPY.design, lang)} · ${top.year}` : pick(TOP_COPY.design, lang);
  return top.year ? `${pick(TOP_COPY.opened, lang)} ${top.year}` : '';
};

/* ---------------------------------------------------------------- timeline */

export const TIMELINE_COPY = {
  title: bi('ჩემი გზა', 'My journey'),
  yearsAriaLabel: bi('წლების არჩევა', 'Choose a year'),
  prevYear: bi('წინა წელი', 'Previous year'),
  nextYear: bi('შემდეგი წელი', 'Next year'),
  directionsHeading: bi('ამ წლის მიმართულებები', 'Focus areas this year'),
  firstWork: bi('პირველი ნამუშევარი', 'first work'),
  firstWorksHeading: bi('პირველი ნამუშევარი', 'First work'),
  help: bi(
    'აირჩიე წელი ან გამოიყენე ისრები. მიმართულებაზე დაჭერით გაიხსნება დეტალები.',
    'Select a year or use the arrows. Select an area for details.'
  )
};

export type YearDirection = {text: string; photos: readonly PortfolioImage[]};
export type YearRecord = {
  /** A plain string is Georgian-only, as in the design; a pair follows the page language. */
  title: Bilingual | string;
  /** Empty = no paragraph is shown. */
  text: Bilingual | string;
  /** Printed after the year in the card's kicker ("2018 / SAZEO"); absent = the year alone. */
  tag?: string;
  /** Focus-area buttons of the year; empty = the panel is not shown. */
  directions: Record<string, YearDirection>;
  /** The top 10 buildings that opened (or were designed) this year, from TOP_OBJECTS; each opens its dialog. */
  objects: readonly TopObject[];
  /** The directions whose first work is in this year (DIRECTION_LINES); each first work opens its viewer. */
  firsts: readonly DirectionLine[];
};

const dir = (text: string): YearDirection => ({text, photos: []});

/**
 * Years with a written story: the two verified ones (the design's timelineData, as written). A
 * milestone year with nothing more to say needs no record here: yearRecord() builds its card from MILESTONES.
 */
const TIMELINE_DATA: Record<number, Omit<YearRecord, 'objects' | 'firsts'>> = {
  2018: {
    title: 'კომპანიის დაარსება',
    text: '2018 წელს დაარსდა შპს „ციფრული მართვის ტექნოლოგიები“ (ს/კ 405285926). ბრენდის განვითარების გზა: DMT → Sazero → Sazeo.',
    tag: 'SAZEO',
    directions: {
      'კომპანია': dir('შპს „ციფრული მართვის ტექნოლოგიები“ დაარსდა 2018 წელს.'),
      'ბრენდის განვითარება': dir('DMT → Sazero → Sazeo.')
    }
  },
  2023: {
    title: 'Sazeo-ს MVP საქართველოში',
    text: '2023 წელს საქართველოში შეიქმნა Sazeo-ს MVP.',
    tag: 'SAZEO',
    directions: {
      'პროგრამული პლატფორმა': dir(
        'Sazeo-ს პროგრამული უზრუნველყოფა მუშაობს საკუთარ კონტროლერებთან და შენობაში უკვე არსებულ მოწყობილობებთან.'
      ),
      'BMS / IoT': dir('MVP საქართველოში — 2023 წელი.')
    }
  }
};

export type MilestoneIcon = 'baby' | 'school' | 'graduation' | 'briefcase';

type Milestone = {icon: MilestoneIcon; label: Bilingual};

/**
 * The design's milestone map of his life. The two degrees name their fields (owner, 13.12.2026: „პროფესია
 * თბოაირმომარაგება ვენტილაციის ინჟინერი მაგისტრატურა და ეკონომიკური ინფორმატიკა ბაკალავრიატი სადმე დავაწეროთ“; under
 * the hero's subtitle first, then „ეს ზედმეტია, ძაან გადატვირთულია“ — so here, on the years they began).
 */
const LIFE_MILESTONES: Record<number, readonly Milestone[]> = {
  1987: [{icon: 'baby', label: bi('დაბადება', 'Birth')}],
  1992: [{icon: 'school', label: bi('სკოლა', 'School')}],
  2005: [
    {icon: 'graduation', label: bi('ბაკალავრიატი — ეკონომიკური ინფორმატიკა', 'Bachelor’s degree — Economic informatics')},
    {icon: 'briefcase', label: bi('სამუშაო / მეწარმეობა', 'Work / entrepreneurship')}
  ],
  2008: [
    {
      icon: 'graduation',
      label: bi(
        'მაგისტრატურა — თბოაირმომარაგებისა და ვენტილაციის ინჟინერი',
        'Master’s degree — Heating, gas supply and ventilation engineering'
      )
    }
  ]
};

/**
 * The icons under the strip: his life's milestones only. A top 10 building is on the strip in the year it opened (a
 * design: the year of the design; owner 13.12.2026: „რომელ წელს გაიხსნა და შესაბამისად დროის გრაფიკში ჩასვი“), first
 * with a building icon, then without one: „უნივერსიტეტის მერე იკონები მოვშალოთ და ხაზები შემოვიტანოთ“ (DIRECTION_LINES).
 */
export const MILESTONES: Record<number, readonly Milestone[]> = LIFE_MILESTONES;

export type LifePhase = {key: 'childhood' | 'awareness' | 'profession'; from: number; label: Bilingual};

/**
 * The colored line under the strip (owner, 13.12.2026: „რაღაცა ასეთი ფერადი ხაზი მინდა იყოს წლებით ბავშვობა მერე
 * გააზრება მერე პროფესიული ცხოვრება“, drawn under 1987–1992, 2005–2008 and from 2015 to the end, the last one signed
 * „პროფესიული გზა 23 წელი“). A strip year belongs to the last phase that starts on or before it. The professional
 * years are not typed in: they are counted from the first year of what is uploaded as his work (professionSince).
 */
export const LIFE_PHASES: readonly LifePhase[] = [
  {key: 'childhood', from: 1987, label: bi('ბავშვობა', 'Childhood')},
  {key: 'awareness', from: 2005, label: bi('გააზრება', 'Coming of age')},
  {key: 'profession', from: 2009, label: bi('პროფესიული გზა', 'Professional path')}
];

export const phaseOf = (year: number): LifePhase | undefined => LIFE_PHASES.findLast((phase) => phase.from <= year);

/**
 * „პროფესიული გზა · 23 წელი“: the professional phase's label carries its years from `since` (professionSince) to today;
 * with nothing uploaded yet it is the name alone, never a made-up number.
 */
export const phaseLabel = (phase: LifePhase, lang: Lang, thisYear: number, since: number | undefined): string =>
  phase.key === 'profession' && since !== undefined
    ? `${pick(phase.label, lang)} · ${pick(STATS_COPY.years(thisYear - since), lang)}`
    : pick(phase.label, lang);


/**
 * Record for a year of YEAR_VALUES, with the top 10 objects of that year. A milestone year without a written record is
 * its milestone label(s); a year of one object and nothing else also tells that object's story and is tagged TOP 10.
 */
export function yearRecord(year: number): YearRecord {
  const objects = TOP_OBJECTS.filter((top) => top.year === year);
  const firsts = DIRECTION_LINES.filter((line) => line.from === year);
  const written = TIMELINE_DATA[year];
  if (written) return {...written, objects, firsts};
  const milestones = MILESTONES[year] ?? [];
  const named = [...milestones.map(({label}) => label), ...objects.map(({name}) => name)];
  // a year with nothing but a direction's first work is titled by it: „პროექტირება — პირველი ნამუშევარი“
  const labels =
    named.length > 0
      ? named
      : firsts.map(({label}) => bi(`${label.ka} — ${TIMELINE_COPY.firstWork.ka}`, `${label.en} — ${TIMELINE_COPY.firstWork.en}`));
  const onlyObjects = objects.length > 0 && milestones.length === 0;
  return {
    title: bi(labels.map((label) => label.ka).join(' · '), labels.map((label) => label.en).join(' · ')),
    text: onlyObjects && objects.length === 1 ? objects[0].text : '',
    tag: onlyObjects ? TOP_COPY.nav.en : undefined,
    directions: {},
    objects,
    firsts
  };
}

/* --------------------------------------------------------------- expertise */

export type ExpertiseItem = {ka: string; en: string; icon: string; descKa: string; descEn: string};

export const EXPERTISE_ITEMS: readonly ExpertiseItem[] = [
  {
    ka: 'პროექტირება',
    en: 'Design',
    icon: '▤',
    descKa: 'საინჟინრო სისტემების კონცეფცია, გამოთვლები და პროექტირება.',
    descEn: 'Engineering concepts, calculations and design.'
  },
  {
    ka: 'წარმოება',
    en: 'Manufacturing',
    icon: '▦',
    descKa: 'საკუთარი კონტროლერები და საინჟინრო მოწყობილობების განვითარება.',
    descEn: 'In-house controllers and engineering product development.'
  },
  {
    ka: 'მონტაჟი',
    en: 'Installation',
    icon: '⚒',
    descKa: 'საინჟინრო სისტემების მონტაჟი, გაშვება და გამართვა.',
    descEn: 'Installation, commissioning and system setup.'
  },
  {
    ka: 'ზედამხედველობა',
    en: 'Supervision',
    icon: '◎',
    descKa: 'სამუშაოების ტექნიკური კონტროლი, ხარისხი და შესაბამისობა პროექტთან.',
    descEn: 'Technical oversight, quality control and design compliance.'
  },
  {
    ka: 'სერვისი',
    en: 'Service',
    icon: '⚙',
    descKa: 'მონიტორინგი, დიაგნოსტიკა, ტექნიკური მომსახურება და მხარდაჭერა.',
    descEn: 'Monitoring, diagnostics, maintenance and support.'
  }
];

/* ------------------------------------------------------------------ works */

/**
 * What a work involved, shown as small badges in its card's corner (owner, 13.12.2026: „მექანიკა მარტო თუ
 * ელექტროობაც“, then „ჯობია იკონს ტექსტი იყოს HVACR და LV“). `code` is the badge, `title` its tooltip.
 */
export type Discipline = 'mechanical' | 'electrical';

export const DISCIPLINES: Record<Discipline, {code: string; title: Bilingual}> = {
  mechanical: {
    code: 'HVACR',
    title: bi('გათბობა, ვენტილაცია, კონდიცირება, სამაცივრო', 'Heating, ventilation, air conditioning and refrigeration')
  },
  electrical: {code: 'LV', title: bi('ელექტროობა, დაბალი ძაბვა', 'Low-voltage electrical')}
};

/**
 * Whose building an engineering work was done on (owner, 13.12.2026: „ობიექტი 19 რომ წერია, იყოს 19 კომერციული ობიექტი
 * და 12 კერძო“): a home or an apartment block is private, every other building commercial.
 */
export type ObjectKind = 'commercial' | 'private';

/**
 * A work card: its photo on top, its name and year under it, what it involved in the corner. Its dialog shows the
 * photo with an annotation beside it (owner, 13.12.2026: „რა ობიექტია, სადაა, რამდენი ფართია“).
 */
export type WorkCard = {
  /** what it is: „ბიზნეს-ცენტრი“ */
  object: Bilingual;
  /** where it is: „თბილისი“ */
  place?: Bilingual;
  /** its floor area, m² */
  area?: number;
  /** whose building it is; every engineering work has one, a manufactured piece or a „სხვადასხვა“ entry none */
  kind?: ObjectKind;
  year: number;
  disciplines: readonly Discipline[];
  /** what the detail dialog says under the photo */
  text: Bilingual;
  /** `credit` names the photo's author and licence (shown in the card's dialog) */
  image: PortfolioImage & {credit: string};
};

/** The name a card and its dialog show: „ბიზნეს-ცენტრი, თბილისი“. */
export const workName = ({object, place}: WorkCard): Bilingual =>
  place ? bi(`${object.ka}, ${place.ka}`, `${object.en}, ${place.en}`) : object;

/** The labels of a work's annotation in its dialog. */
export const WORK_FACTS = {
  object: bi('ობიექტი', 'Object'),
  place: bi('მდებარეობა', 'Location'),
  area: bi('ფართი', 'Area'),
  scope: bi('სამუშაო', 'Scope')
};

/**
 * STATUS: DEMO — owner: George, 13.12.2026; target: his real works (photo, name, year, what was done), uploaded
 * through the admin „პორტფოლიო“ menu. He asked for this on the local page: „ამ ქარდის რედიზაინი … სურათი, ქვემოთ
 * დასახელება და წელი, ზემოთ იკონი“ and „შინაარსის შესაბამისად რამე მოგონებული სურათები ჩასვი ინტერნეტიდან“.
 * Every name, year and text below is INVENTED and every photo is someone else's (Wikimedia Commons, free licences,
 * credited on each card). It went live on 13.12.2026 at the owner's choice („ავტვირთო ისე, როგორც არის“, over the
 * advice to keep it off the site until his real works exist); it is replaced with his real works as soon as he gives
 * them, and the figures counted from these rows (summarizeWorks, professionSince) follow by themselves.
 * One row per direction, in EXPERTISE_ITEMS order, then the „სხვადასხვა“ row (owner: certificates and photos).
 * Every row has five cards. The floor areas are invented too.
 */
export const WORK_ROWS_DEMO = {
  design: [
    {
      object: bi('ბიზნეს-ცენტრი', 'Business centre'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 12400,
      year: 2019,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('ვენტილაციის, გათბობისა და ელექტრომომარაგების პროექტი.', 'Ventilation, heating and power supply design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/CAD_computer-aided_design.jpg/500px-CAD_computer-aided_design.jpg', width: 500, height: 347, credit: 'Toolpathsubmanu · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('სასტუმრო', 'Hotel'),
      place: bi('ბათუმი', 'Batumi'),
      area: 8600,
      year: 2021,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('გათბობა-გაგრილების სისტემის სამგანზომილებიანი მოდელი.', 'A 3D model of the heating and cooling system.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/BricsCAD_User_Interface.jpg/500px-BricsCAD_User_Interface.jpg', width: 500, height: 281, credit: 'User id 5544332 · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('საწარმოო შენობა', 'Factory building'),
      place: bi('რუსთავი', 'Rustavi'),
      area: 6200,
      year: 2016,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('სავენტილაციო დანადგარების სამონტაჟო ნახაზები.', 'Installation drawings for the ventilation plant.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Shaft_drawing.jpg/500px-Shaft_drawing.jpg', width: 500, height: 356, credit: 'Ingener-k0nstruktor · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('საცხოვრებელი კომპლექსი', 'Residential complex'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 24000,
      year: 2023,
      kind: 'private',
      disciplines: ['mechanical', 'electrical'],
      text: bi('შიდა საინჟინრო ქსელების სრული პროექტი.', 'Full design of the building services.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Engineer_working_on_CAD_workstation_with_light_pen_Hughes_Aircraft_Company.jpg/500px-Engineer_working_on_CAD_workstation_with_light_pen_Hughes_Aircraft_Company.jpg', width: 500, height: 388, credit: 'Hughes Aircraft Company · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('სკოლა', 'School'),
      place: bi('ქუთაისი', 'Kutaisi'),
      area: 5400,
      year: 2014,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('გათბობისა და ვენტილაციის პროექტი.', 'Heating and ventilation design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Seattle_-_University_Bridge_blueprint%2C_1915_%2849781358396%29.jpg/500px-Seattle_-_University_Bridge_blueprint%2C_1915_%2849781358396%29.jpg', width: 500, height: 335, credit: 'Seattle Municipal Archives from Seattle, WA · CC BY 2.0 · Wikimedia Commons'}
    }
  ],
  manufacturing: [
    {
      object: bi('სავენტილაციო არხები', 'Ventilation ducts'),
      year: 2018,
      disciplines: ['mechanical'],
      text: bi('ფოლადის არხების დამზადება საკუთარ საამქროში.', 'Steel ducts made in our own workshop.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Durasteel_acoustical_duct_1.jpg/500px-Durasteel_acoustical_duct_1.jpg', width: 500, height: 375, credit: 'Achim Hering · CC BY 3.0 · Wikimedia Commons'}
    },
    {
      object: bi('ლითონის საამქრო', 'Sheet-metal workshop'),
      year: 2015,
      disciplines: ['mechanical'],
      text: bi('ფურცლოვანი ლითონის დამუშავება და ფასონური ნაწილები.', 'Sheet-metal work and duct fittings.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Worker_handling_a_metal_sheet_in_a_manufacturing_facility.jpg/500px-Worker_handling_a_metal_sheet_in_a_manufacturing_facility.jpg', width: 500, height: 333, credit: 'Shixart1985 · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      object: bi('მართვის კონტროლერი', 'Control board'),
      year: 2023,
      disciplines: ['electrical'],
      text: bi('საკუთარი კონტროლერის დაფის აწყობა და გამოცდა.', 'Assembling and testing our own controller board.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/CanoScan_5600F_main_PCB_top_view.jpg/500px-CanoScan_5600F_main_PCB_top_view.jpg', width: 500, height: 365, credit: 'Mister rf · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('მართვის კარადა', 'Control cabinet'),
      year: 2020,
      disciplines: ['electrical'],
      text: bi('ავტომატიკისა და დაცვის კარადის აწყობა.', 'Building an automation and protection cabinet.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5_%D0%B1%D0%BB%D0%BE%D0%BA%D0%B8_%D0%B7%D0%B0%D1%89%D0%B8%D1%82%D1%8B_%D1%80%D0%BE%D1%81%D1%81%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D1%85_%D0%B1%D1%80%D0%B5%D0%BD%D0%B4%D0%BE%D0%B2.jpg/500px-%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5_%D0%B1%D0%BB%D0%BE%D0%BA%D0%B8_%D0%B7%D0%B0%D1%89%D0%B8%D1%82%D1%8B_%D1%80%D0%BE%D1%81%D1%81%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D1%85_%D0%B1%D1%80%D0%B5%D0%BD%D0%B4%D0%BE%D0%B2.jpg', width: 500, height: 281, credit: 'Retired electrician · CC0 · Wikimedia Commons'}
    },
    {
      object: bi('აკუსტიკური არხები', 'Acoustic ducts'),
      year: 2022,
      disciplines: ['mechanical'],
      text: bi('ხმაურჩამხშობი არხების დამზადება.', 'Making sound-attenuating ducts.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Durasteel_acoustical_duct_3.jpg/500px-Durasteel_acoustical_duct_3.jpg', width: 500, height: 350, credit: 'Achim Hering · CC BY 3.0 · Wikimedia Commons'}
    }
  ],
  installation: [
    {
      object: bi('სავაჭრო ცენტრი', 'Shopping centre'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 32000,
      year: 2017,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('სავენტილაციო არხების მონტაჟი.', 'Installing the ventilation ducts.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Continued_installation_of_overhead_ductwork_in_the_HVAC_room_of_the_future_LIRR_concourse._%28CM014B%2C_03-11-2019%29_%2847387054561%29.jpg/500px-Continued_installation_of_overhead_ductwork_in_the_HVAC_room_of_the_future_LIRR_concourse._%28CM014B%2C_03-11-2019%29_%2847387054561%29.jpg', width: 500, height: 375, credit: 'MTA Capital Construction Mega Projects · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      object: bi('სატრანსპორტო ტერმინალი', 'Transport terminal'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 18500,
      year: 2019,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('არხების, დანადგარებისა და კვების ხაზების მონტაჟი.', 'Ducts, plant and power lines installed.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/HVAC_duct_installation_in_the_future_LIRR_passenger_concourse._%28CM014B%2C_03-21-2019%29_%2833565522128%29.jpg/500px-HVAC_duct_installation_in_the_future_LIRR_passenger_concourse._%28CM014B%2C_03-21-2019%29_%2833565522128%29.jpg', width: 500, height: 375, credit: 'MTA Capital Construction Mega Projects · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      object: bi('საავადმყოფო', 'Hospital'),
      place: bi('თელავი', 'Telavi'),
      area: 14200,
      year: 2016,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('სპილენძის მილსადენის მონტაჟი.', 'Copper pipework installed.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Cu_pipe_leonard.jpg/500px-Cu_pipe_leonard.jpg', width: 500, height: 332, credit: 'Achim Hering · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('ოფისების შენობა', 'Office building'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 9800,
      year: 2022,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('ჰაერის დამამუშავებელი დანადგარების დაყენება და მიერთება.', 'Air handling units set and connected.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Air_handling_units_in_large_commercial_building%2C_Brisbane.jpg/500px-Air_handling_units_in_large_commercial_building%2C_Brisbane.jpg', width: 500, height: 375, credit: 'Kgbo · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('სუპერმარკეტი', 'Supermarket'),
      place: bi('ზუგდიდი', 'Zugdidi'),
      area: 3600,
      year: 2020,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('სახურავის დანადგარების მონტაჟი და გაშვება.', 'Rooftop units installed and commissioned.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Rooftop_Packaged_Units.JPG/500px-Rooftop_Packaged_Units.JPG', width: 500, height: 331, credit: 'P199 · Public domain · Wikimedia Commons'}
    }
  ],
  supervision: [
    {
      object: bi('მრავალფუნქციური კომპლექსი', 'Mixed-use complex'),
      place: bi('ბათუმი', 'Batumi'),
      area: 41000,
      year: 2024,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('სამშენებლო სამუშაოების ტექნიკური ზედამხედველობა.', 'Technical supervision of the works.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Bird%27s_eye_view_of_LSST_construction_progress_%28rubin-dji-0029-0%29.jpg/500px-Bird%27s_eye_view_of_LSST_construction_progress_%28rubin-dji-0029-0%29.jpg', width: 500, height: 375, credit: 'Rubin Observatory/NSF/AURA · CC BY 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('სასწავლო ცენტრი', 'Training centre'),
      place: bi('გორი', 'Gori'),
      area: 4800,
      year: 2018,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('ხარისხის კონტროლი ობიექტზე.', 'Quality control on site.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Novo_Selo_Training_Area_Construction_%289826647%29.jpg/500px-Novo_Selo_Training_Area_Construction_%289826647%29.jpg', width: 500, height: 334, credit: 'U.S. Army photo by Hannah Mitchell · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('ლოგისტიკური ცენტრი', 'Logistics centre'),
      place: bi('რუსთავი', 'Rustavi'),
      area: 22000,
      year: 2021,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('სამუშაოების შესაბამისობა პროექტთან.', 'Checking the works against the design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Novo_Selo_Training_Area_Construction_%289826653%29.jpg/500px-Novo_Selo_Training_Area_Construction_%289826653%29.jpg', width: 500, height: 334, credit: 'U.S. Army photo by Hannah Mitchell · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('სამრეწველო ობიექტი', 'Industrial site'),
      place: bi('ქუთაისი', 'Kutaisi'),
      area: 15000,
      year: 2017,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('ობიექტის დათვალიერება და აქტები.', 'Site inspection and reports.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Mayhew_levee_repair_inspection_%2816142964469%29.jpg/500px-Mayhew_levee_repair_inspection_%2816142964469%29.jpg', width: 500, height: 333, credit: 'U.S. Army Corps of Engineers Sacramento District · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('სკოლის ტექნიკური ოთახი', 'School plant room'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 3900,
      year: 2025,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('ტექნიკური ოთახის მიღება-ჩაბარება.', 'Plant room handover.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Teknisk_rom_%28School_build._Lilleh._Norway_2024-09._Mechan._room_Air_ventil._Hot_water_Heat_recov._unit%29_Aggregat_Behandlet_tilluft_Avtrekksluft_Termometre_Isolerte_r%C3%B8r_kanaler_Stige_elkabler_etc_IMG_0347.jpg/500px-thumbnail.jpg', width: 500, height: 375, credit: 'Wolfmann · CC BY-SA 4.0 · Wikimedia Commons'}
    }
  ],
  service: [
    {
      object: bi('ბიზნეს-ცენტრი', 'Business centre'),
      place: bi('თბილისი', 'Tbilisi'),
      area: 12400,
      year: 2024,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('ჰაერის დამამუშავებელი დანადგარის სერვისი.', 'Air handling unit service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Air_handling_unit.JPG/500px-Air_handling_unit.JPG', width: 500, height: 333, credit: 'P199 · Public domain · Wikimedia Commons'}
    },
    {
      object: bi('სასტუმრო', 'Hotel'),
      place: bi('ბორჯომი', 'Borjomi'),
      area: 7200,
      year: 2023,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('ფილტრების შეცვლა და გამართვა.', 'Filter change and tuning.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/HVAC_Air_Handler_Unit%2C_pic1.JPG/500px-HVAC_Air_Handler_Unit%2C_pic1.JPG', width: 500, height: 375, credit: 'Alf van Beem · CC0 · Wikimedia Commons'}
    },
    {
      object: bi('საავადმყოფო', 'Hospital'),
      place: bi('ბათუმი', 'Batumi'),
      area: 16800,
      year: 2022,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('მონიტორინგი და დიაგნოსტიკა.', 'Monitoring and diagnostics.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Air_Handler_Unit_aanzuiging.JPG/500px-Air_Handler_Unit_aanzuiging.JPG', width: 500, height: 375, credit: 'Alf van Beem · CC0 · Wikimedia Commons'}
    },
    {
      object: bi('სკოლის საქვაბე', 'School boiler room'),
      place: bi('რუსთავი', 'Rustavi'),
      area: 4600,
      year: 2021,
      kind: 'commercial',
      disciplines: ['mechanical'],
      text: bi('საქვაბის სეზონური მომსახურება.', 'Seasonal boiler room service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Boiler_room_in_a_high_school.jpg/500px-Boiler_room_in_a_high_school.jpg', width: 500, height: 375, credit: 'Braedencapaul · CC0 · Wikimedia Commons'}
    },
    {
      object: bi('საქვაბე', 'Boiler room'),
      place: bi('ქუთაისი', 'Kutaisi'),
      area: 2100,
      year: 2020,
      kind: 'commercial',
      disciplines: ['mechanical', 'electrical'],
      text: bi('სასაქვაბე მეურნეობისა და ავტომატიკის სერვისი.', 'Boiler plant and controls service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Boiler_Room.jpg/500px-Boiler_Room.jpg', width: 500, height: 334, credit: 'Joshua Crauswell · CC BY-SA 2.0 · Wikimedia Commons'}
    }
  ],
  misc: [
    {
      object: bi('საინჟინრო გამოფენა', 'Engineering fair'),
      year: 2019,
      disciplines: [],
      text: bi('მონაწილეობა საინჟინრო გამოფენაზე.', 'Taking part in an engineering fair.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Festo_History_Trade-fair.jpg/500px-Festo_History_Trade-fair.jpg', width: 500, height: 389, credit: 'Festo (Unternehmen) · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('სტენდი გამოფენაზე', 'Fair stand'),
      year: 2022,
      disciplines: [],
      text: bi('ჩვენი სტენდი რეგიონულ გამოფენაზე.', 'Our stand at a regional fair.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/MESAP_2019._-_%C5%A1tand_HGK.jpg/500px-MESAP_2019._-_%C5%A1tand_HGK.jpg', width: 500, height: 375, credit: 'Silverije · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('სემინარი', 'Seminar'),
      year: 2021,
      disciplines: [],
      text: bi('საინჟინრო სემინარი სტუდენტებისთვის.', 'An engineering seminar for students.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/TSC_Conference_Room%2C_PSTU_%28from_the_audience_side%29.jpg/500px-TSC_Conference_Room%2C_PSTU_%28from_the_audience_side%29.jpg', width: 500, height: 375, credit: 'Jaad io · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('კონფერენცია', 'Conference'),
      year: 2023,
      disciplines: [],
      text: bi('მოხსენება დარგობრივ კონფერენციაზე.', 'A talk at an industry conference.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Audience_at_on_the_Black_Sea_Grain_conference_sessions.jpg/500px-Audience_at_on_the_Black_Sea_Grain_conference_sessions.jpg', width: 500, height: 333, credit: 'UkrAgroConsult · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      object: bi('არქივი', 'Archive'),
      year: 2012,
      disciplines: [],
      text: bi('ძველი ფოტოები სამუშაოდან.', 'Old photos from the job.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Seattle_City_Light_engineer%2C_circa_1980_%2848001331621%29.jpg/500px-Seattle_City_Light_engineer%2C_circa_1980_%2848001331621%29.jpg', width: 500, height: 335, credit: 'Seattle Municipal Archives from Seattle, WA · CC BY 2.0 · Wikimedia Commons'}
    }
  ]
} as const satisfies Record<string, readonly WorkCard[]>;

/** The rows the page shows, top to bottom: each direction's works, then the owner's „სხვადასხვა“ row. */
export type WorkRowKey = 'design' | 'manufacturing' | 'installation' | 'supervision' | 'service' | 'misc';

export const WORK_ROWS: ReadonlyArray<{key: WorkRowKey; title: Bilingual; cards: readonly WorkCard[]}> = [
  ...(['design', 'manufacturing', 'installation', 'supervision', 'service'] as const).map((key, index) => ({
    key,
    title: bi(EXPERTISE_ITEMS[index].ka, EXPERTISE_ITEMS[index].en),
    cards: WORK_ROWS_DEMO[key]
  })),
  {key: 'misc', title: bi('სხვადასხვა', 'Miscellaneous'), cards: WORK_ROWS_DEMO.misc}
];

/**
 * A line under the strip for each direction, from the year of its first work to today (owner, 13.12.2026, drawing two
 * lines from 2015 and 2016 signed „მონტაჟები“ and „პროექტირება“: „საიდანაც ჩავწერთ მონტაჟები პირველი ობიექტი იქედან
 * დაიწყოს მონტაჟები, საიდანაც წარმოება — იქედან გააჩინე წარმოების ხაზი და ა.შ.“). Nothing is typed in: a direction
 * with no work has no line, and an earlier work moves its start. The „სხვადასხვა“ row is not a direction. Earliest
 * first; directions that begin in the same year keep the menu's order.
 */
export type DirectionLine = {key: WorkRowKey; label: Bilingual; from: number; first: readonly WorkCard[]};
export const directionLines = (rows: typeof WORK_ROWS = WORK_ROWS): DirectionLine[] =>
  rows
    .filter((row) => row.key !== 'misc' && row.cards.length > 0)
    .map((row) => {
      const from = Math.min(...row.cards.map((card) => card.year));
      return {key: row.key, label: row.title, from, first: row.cards.filter((card) => card.year === from)};
    })
    .sort((a, b) => a.from - b.from);
export const DIRECTION_LINES: readonly DirectionLine[] = directionLines();

/**
 * The strip offers exactly the years that have something to show: milestones, top 10 buildings, written records and
 * the years a direction begins.
 */
export const YEAR_VALUES: readonly number[] = [
  ...new Set([
    ...Object.keys(MILESTONES).map(Number),
    ...TOP_OBJECTS.flatMap((top) => top.year ?? []),
    ...Object.keys(TIMELINE_DATA).map(Number),
    ...DIRECTION_LINES.map((line) => line.from)
  ])
].sort((a, b) => a - b);

/**
 * The year the page opens on: 2018 (the company's founding) while the strip offers it, otherwise
 * the latest year, so that an edit of the years can never leave the page with no selected year.
 */
export const DEFAULT_YEAR: number = YEAR_VALUES.includes(2018) ? 2018 : YEAR_VALUES[YEAR_VALUES.length - 1];

/** The rows whose works are engineering on a building (not manufacturing, not the „სხვადასხვა“ row). */
const ENGINEERING_ROWS: readonly WorkRowKey[] = ['design', 'installation', 'supervision', 'service'];

export type WorkSummary = {
  /** every work on the page */
  works: number;
  /** distinct buildings among the engineering works (a building designed and then supervised counts once), by kind */
  commercialObjects: number;
  privateObjects: number;
  designArea: number;
  installationArea: number;
  supervisionArea: number;
  /** the year of the first engineering / manufacturing work */
  engineeringSince?: number;
  manufacturingSince?: number;
};

/**
 * The career in numbers, added up from the works themselves (owner, 13.12.2026: „იმ იკონში ჩავსვათ რეალური
 * მონაცემები, რომელსაც ავკრებთ შეჯამებული მონაცემებიდან“). Nothing is typed in by hand: a work added to a
 * row moves the totals, so they cannot drift from what the page shows.
 */
export const summarizeWorks = (rows: typeof WORK_ROWS): WorkSummary => {
  const cardsOf = (key: WorkRowKey) => rows.find((row) => row.key === key)?.cards ?? [];
  const engineering = ENGINEERING_ROWS.flatMap(cardsOf);
  const area = (key: WorkRowKey) => cardsOf(key).reduce((sum, card) => sum + (card.area ?? 0), 0);
  const buildings = (kind: ObjectKind) =>
    new Set(engineering.filter((card) => card.kind === kind).map((card) => `${card.object.ka}|${card.place?.ka ?? ''}`)).size;
  const first = (cards: readonly WorkCard[]) => (cards.length > 0 ? Math.min(...cards.map((card) => card.year)) : undefined);
  return {
    works: rows.reduce((sum, row) => sum + row.cards.length, 0),
    commercialObjects: buildings('commercial'),
    privateObjects: buildings('private'),
    designArea: area('design'),
    installationArea: area('installation'),
    supervisionArea: area('supervision'),
    engineeringSince: first(engineering),
    manufacturingSince: first(cardsOf('manufacturing'))
  };
};

/**
 * The year his professional path begins: the earliest year of anything uploaded as his work — a card in any row of
 * works (the „სხვადასხვა“ row too: certificates and photos from the job) or a TOP 10 object (owner, 13.12.2026, of the
 * „პროფესიული გზა · 23 წელი“ label: „დინამიური უნდა იყოს ეს ციფრი, რეალურ მონაცემებზე უნდა დაეყრდნოს — სისტემაში რასაც
 * ავტვირთავთ“). A work added with an earlier year moves the label; with nothing uploaded there is no year.
 */
export const professionSince = (
  rows: ReadonlyArray<{cards: readonly WorkCard[]}> = WORK_ROWS,
  tops: readonly TopObject[] = TOP_OBJECTS
): number | undefined => {
  const years = [...rows.flatMap((row) => row.cards.map((card) => card.year)), ...tops.flatMap((top) => (top.year === undefined ? [] : [top.year]))];
  return years.length > 0 ? Math.min(...years) : undefined;
};

/**
 * The owner's own figures beside the ones added up from the works (owner, 13.12.2026: „სტატისტიკას დაუმატე ასევე
 * ავტომატიზაციაში 7 წელი ასევე 2 გამოგონება 3 საერთაშორისო ჯილდო 50 + … პარტნიორი“, then „დაამატე სხვა ქარდიც 80 +
 * თანამშრომელი“). The page holds no list behind them, so they are his word, typed in; automation is counted from 2019
 * so that the 7 of 2026 moves on by itself.
 */
export const OWNER_FIGURES = {
  automationSince: 2019,
  inventions: 2,
  internationalAwards: 3,
  partners: '50+',
  employees: '80+'
} as const;

export const STATS_COPY = {
  heading: bi('მოკლედ ციფრებში', 'In numbers'),
  commercialObjects: bi('კომერციული ობიექტი', 'commercial projects'),
  privateObjects: bi('კერძო ობიექტი', 'private projects'),
  designArea: bi('პროექტირება', 'designed'),
  installationArea: bi('მონტაჟი', 'installed'),
  supervisionArea: bi('ზედამხედველობა', 'supervised'),
  engineeringYears: bi('ინჟინერიაში', 'in engineering'),
  manufacturingYears: bi('წარმოებაში', 'in manufacturing'),
  automationYears: bi('ავტომატიზაციაში', 'in automation'),
  inventions: bi('გამოგონება', 'inventions'),
  internationalAwards: bi('საერთაშორისო ჯილდო', 'international awards'),
  // owner, 13.12.2026: „საერთაშორისო სიტყვა ადგილობრივი ამოიღე და დატოვე პროფილური პარტნიორი“
  partners: bi('პროფილური პარტნიორი', 'industry partners'),
  employees: bi('თანამშრომელი', 'employees'),
  years: (count: number) => bi(`${count} წელი`, `${count} ${count === 1 ? 'year' : 'years'}`),
  area: (value: number) => bi(`${groupThousands(value, '\u00a0')} მ²`, `${groupThousands(value, ',')} m²`),
  source: (works: number) =>
    bi(`დათვლილია ამ გვერდზე ჩატვირთული ${works} სამუშაოდან`, `Added up from the ${works} works on this page`)
};

/** 12400 -> „12 400“ (Georgian, a no-break space) or „12,400“ (English); not every browser knows ka-GE. */
export const groupThousands = (value: number, separator: string) =>
  String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, separator);

export const EXPERTISE_COPY = {
  prevSlide: bi('წინა სლაიდი', 'Previous slide'),
  nextSlide: bi('შემდეგი სლაიდი', 'Next slide'),
  /** Appended to the row's name: "პროექტირება — ხუთბარათიანი მოძრავი ბლოკი". */
  carouselSuffix: bi('ხუთბარათიანი მოძრავი ბლოკი', 'five-card carousel'),
  /** beside a row's name: how many works it holds */
  activities: (count: number) => bi(`${count} აქტივობა`, `${count} ${count === 1 ? 'activity' : 'activities'}`)
};

export const MODAL_COPY = {
  close: bi('დახურვა', 'Close'),
  previous: bi('წინა ფოტო', 'Previous photo'),
  next: bi('შემდეგი ფოტო', 'Next photo')
};

/* ------------------------------------------------------------------ demo */

/**
 * Demo content — the invented stories and recommendations below and the Wikimedia photos standing in for the
 * owner's own — is drawn only by the local dev server, never by a production build. The page may show nothing
 * invented (owner, 27.11.2026), and above all a recommendation nobody gave must not reach the site through an
 * upload made before the real texts arrive. Next.js fixes NODE_ENV at build time, so this is decided per build.
 */
const SHOW_DEMO = process.env.NODE_ENV !== 'production';

/**
 * STATUS: DEMO — owner: George, 13.12.2026; target: his tenth building. „10 უნდა იყოს, რამე თუ აკლია ცარიელი
 * გააკეთე და გეტყვი ჩაამატე“: the TOP 10 section shows an empty card for each missing place, on the local page only
 * (SHOW_DEMO), so that nothing placeholder-like reaches the public page (owner, 27.11.2026).
 */
export const TOP_EMPTY_SLOTS: number = SHOW_DEMO ? Math.max(0, 10 - TOP_OBJECTS.length) : 0;

/* -------------------------------------------------------- recommendations */

export const RECOMMENDATIONS_COPY = {
  heading: bi('რეკომენდაციები', 'Recommendations'),
  /** the dots under the row */
  positions: bi('რეკომენდაციების გადაფურცვლა', 'Scroll through the recommendations')
};

export type Recommendation = {
  quote: Bilingual;
  /** the recommender's name, only as they agreed to have it shown; without one the card is signed by the role */
  name?: Bilingual;
  role: Bilingual;
  organisation: Bilingual;
  year?: number;
};

/**
 * STATUS: DEMO — owner: George, 13.12.2026 („აქ ჩაამატე რეკომენდატორები“, under the works' last row; „რეკომენდაციებიც
 * ბევრი რომ იყოს“). The eight quotes are INVENTED to show the section; nobody said them, so they carry no name. Each real one replaces them
 * with the recommender's own words and their consent to be named. Not drawn by a production build (SHOW_DEMO).
 */
const RECOMMENDATIONS_DEMO: readonly Recommendation[] = [
  {
    quote: bi(
      'ვენტილაციის პროექტი ვადაზე ადრე ჩაგვაბარეს, ყველა შეკითხვას კი იმავე დღეს პასუხობდნენ.',
      'The ventilation design was handed over ahead of schedule, and every question was answered the same day.'
    ),
    role: bi('ტექნიკური დირექტორი', 'Technical director'),
    organisation: bi('სასტუმრო, ბათუმი', 'Hotel, Batumi'),
    year: 2023
  },
  {
    quote: bi(
      'ზედამხედველობისას ყველა ხარვეზი დროულად გამოჩნდა — ჩაბარებისას სიურპრიზი არ ყოფილა.',
      'During supervision every defect surfaced in time — the handover held no surprises.'
    ),
    role: bi('პროექტის მენეჯერი', 'Project manager'),
    organisation: bi('სამშენებლო კომპანია, თბილისი', 'Construction company, Tbilisi'),
    year: 2021
  },
  {
    quote: bi(
      'სავენტილაციო არხები ზუსტად ზომაზე მოვიდა და მონტაჟი გრაფიკით დასრულდა.',
      'The ducts arrived exactly to size and the installation finished on schedule.'
    ),
    role: bi('მთავარი ინჟინერი', 'Chief engineer'),
    organisation: bi('საპროექტო ბიურო, თბილისი', 'Design office, Tbilisi'),
    year: 2019
  },
  {
    quote: bi(
      'საქვაბის რეკონსტრუქცია ზამთრამდე დასრულდა — სკოლა ერთი დღითაც არ გაჩერებულა.',
      'The boiler room was rebuilt before winter — the school did not close for a single day.'
    ),
    role: bi('დირექტორი', 'Head teacher'),
    organisation: bi('სკოლა, ქუთაისი', 'School, Kutaisi'),
    year: 2021
  },
  {
    quote: bi(
      'ჩილერის გაშვების შემდეგ ელექტროენერგიის ხარჯი შესამჩნევად შემცირდა.',
      'After the chiller was recommissioned, the electricity bill dropped noticeably.'
    ),
    role: bi('შენობის მენეჯერი', 'Facility manager'),
    organisation: bi('საოფისე შენობა, თბილისი', 'Office building, Tbilisi'),
    year: 2020
  },
  {
    quote: bi(
      'თბური ტუმბო პირველივე ზამთრიდან უპრობლემოდ მუშაობს, დოკუმენტაციაც სრულად გადმოგვცეს.',
      'The heat pump has run without trouble since its first winter, and we were handed the full documentation.'
    ),
    role: bi('სახლის მეპატრონე', 'Home owner'),
    organisation: bi('კერძო სახლი, მცხეთა', 'Private house, Mtskheta'),
    year: 2019
  },
  {
    quote: bi(
      'მართვის სისტემამ ჩილერების ავარია დისტანციურად გვაჩვენა, სანამ წარმოება გაჩერდებოდა.',
      'The control system showed us a chiller fault remotely, before production had to stop.'
    ),
    role: bi('მთავარი ენერგეტიკოსი', 'Chief power engineer'),
    organisation: bi('საწარმო, რუსთავი', 'Factory, Rustavi'),
    year: 2018
  },
  {
    quote: bi(
      'გრაფიკი პირველივე თათბირზე შევათანხმეთ და ბოლომდე არ შეცვლილა.',
      'The schedule was agreed at the first meeting and held to the end.'
    ),
    role: bi('სამშენებლო ობიექტის ხელმძღვანელი', 'Site manager'),
    organisation: bi('სამშენებლო კომპანია, გორი', 'Construction company, Gori'),
    year: 2018
  }
];

/** What the section shows; with none it is not rendered and loses its nav link. */
export const RECOMMENDATIONS: readonly Recommendation[] = SHOW_DEMO ? RECOMMENDATIONS_DEMO : [];

/* --------------------------------------------------------------- partners */

export const PARTNERS_COPY = {
  heading: bi('უცხოელ პარტნიორებთან თანამშრომლობა', 'Working with international partners'),
  nav: bi('პარტნიორები', 'Partners')
};

export type Partner = {
  name: string;
  country?: Bilingual;
  /** what the company does */
  field?: Bilingual;
  /** what was done together */
  project?: Bilingual;
};

/**
 * Owner, 13.12.2026: „უცხოელებთან კოლაბორაცია“, then the names — „unstudio, tetratech, molinouxstudio, tuv sud“.
 * The names are his; the country and field are those of the companies themselves. „molinouxstudio“ is written as
 * JP Molyneux Studio, the nearest real firm (an interiors studio in New York): the owner is to confirm it.
 */
const PARTNER_LIST: readonly Partner[] = [
  {name: 'UNStudio', country: bi('ნიდერლანდები', 'Netherlands'), field: bi('არქიტექტურა', 'Architecture')},
  {name: 'Tetra Tech', country: bi('აშშ', 'USA'), field: bi('საინჟინრო კონსალტინგი', 'Engineering consulting')},
  {name: 'JP Molyneux Studio', country: bi('აშშ', 'USA'), field: bi('ინტერიერის დიზაინი', 'Interior design')},
  {name: 'TÜV SÜD', country: bi('გერმანია', 'Germany'), field: bi('ტესტირება და სერტიფიცირება', 'Testing and certification')}
];

/**
 * STATUS: DEMO — owner, 13.12.2026: „პირობითად დაწერე … ახლა რამე შეავსე“. What was done with each partner is
 * INVENTED until he says it; not drawn by a production build (SHOW_DEMO), where a card shows the name, country and
 * field only.
 */
const PARTNER_PROJECTS_DEMO: Record<string, Bilingual> = {
  UNStudio: bi('მრავალფუნქციური კომპლექსის საინჟინრო სისტემები, თბილისი', 'Building services of a mixed-use complex, Tbilisi'),
  'Tetra Tech': bi('საერთაშორისო პროექტის ტექნიკური ზედამხედველობა', 'Technical supervision on an international project'),
  'JP Molyneux Studio': bi('ინტერიერის პროექტის საინჟინრო ქსელები', 'Building services for an interiors project'),
  'TÜV SÜD': bi('სისტემების გამოცდა და ჩაბარება', 'Testing and handover of the systems')
};

export const PARTNERS: readonly Partner[] = PARTNER_LIST.map((partner) =>
  SHOW_DEMO && PARTNER_PROJECTS_DEMO[partner.name] ? {...partner, project: PARTNER_PROJECTS_DEMO[partner.name]} : partner
);

/* ------------------------------------------------------------ hero slides */

/**
 * Owner, 13.12.2026: „ეს გვერდი სლაიდერი რომ იყოს, იცვლებოდეს“, „3 საკმარისია ამ ეტაპზე და რამე სურათი ჩამისვი …
 * საკაიფო სტილში რომ იყოს“, then „ვაა რა მაგარი იდეა … მონტაჟები, პროექტირება და ა.შ. ჩატვირთე, კიდევ დაუმატე, რანდომ
 * მონაცემები იყოს, წარმოებაც და პროექტირებაც“. After the hero's own text and figures: a slide for each of these
 * directions with its row's works (the rows' cards — STATUS: DEMO, invented, see WORK_ROWS_DEMO), his TOP 10 (the first
 * building of each sector, in his order) and the partners over the photo of one of his buildings. Nothing on them is
 * written for them: names, places, sectors and photos are the sections' own. A slide whose list is empty is not shown.
 */
// and supervision and service too (owner, 13.12.2026: „ოკ“ to them): every direction of work, in the menu's order
export const HERO_SLIDE_ROWS: readonly WorkRowKey[] = ['design', 'manufacturing', 'installation', 'supervision', 'service'];

/** How many pictures a slide shows. */
export const HERO_SLIDE_PANELS = 5;

export const HERO_SLIDES_COPY = {
  slide: bi('სლაიდი', 'Slide'),
  home: bi('მთავარი', 'Home'),
  photo: bi('ფოტოზე', 'Pictured'),
  more: bi('ყველა პარტნიორი', 'All partners'),
  works: (count: number) => bi(`${count} ნამუშევარი`, `${count} ${count === 1 ? 'work' : 'works'}`)
};

export const HERO_PARTNERS_BACKDROP: TopObject | undefined = TOP_OBJECTS.find((top) => top.name.en === 'Kutaisi International Airport');

/* ---------------------------------------------------------------- gallery */

export const GALLERY_COPY = {
  heading: bi('ფოტოგალერეა', 'Photo gallery'),
  nav: bi('გალერეა', 'Gallery'),
  back: bi('წინა ფოტო', 'Previous photo'),
  forward: bi('შემდეგი ფოტო', 'Next photo'),
  /** Prefix of each card's accessible name, which then repeats the card's visible text. */
  openPhoto: bi('გახსენით ფოტო', 'Open photo'),
  title: bi('ფოტოს გადიდება', 'Enlarge photo'),
  /** the annotation beside the enlarged photo */
  facts: {year: bi('წელი', 'Year'), place: bi('მდებარეობა', 'Location')}
};

/** A photo and its story (owner, 13.12.2026: „სადაც დავწერთ წელი, სად ვართ და რას ვაკეთებთ“). */
export type GalleryStory = {
  year: number;
  place: Bilingual;
  /** what we were doing there: the card's caption and the enlarged photo's title */
  title: Bilingual;
  /** the story, beside the enlarged photo */
  text: Bilingual;
  /** `credit`: the author and licence of a photo that is not the owner's own */
  image: PortfolioImage & {credit?: string};
};

/**
 * STATUS: DEMO — owner: George, 13.12.2026 („ფოტოგალერეა ჩავამატოთ … ბევრი საინტერესო ისტორია გვაქვს“). The
 * seven stories are INVENTED and the photos are Wikimedia Commons stand-ins (author and licence in `credit`); each
 * is replaced by the owner's own photo and story. Not drawn by a production build (SHOW_DEMO). Newest first.
 */
const GALLERY_DEMO: readonly GalleryStory[] = [
  {
    year: 2024,
    place: bi('ბათუმი', 'Batumi'),
    title: bi('სასტუმროს ვენტილაციის გაშვება', 'Starting up a hotel\'s ventilation'),
    text: bi(
      'ზღვისპირა სასტუმროში მიწოდება-გაწოვის დანადგარები გავუშვით და ჰაერის ხარჯი ოთახ-ოთახ გავზომეთ.',
      'We started the supply and exhaust units of a seaside hotel and measured the airflow room by room.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Batumi_skyline.jpg/960px-Batumi_skyline.jpg', width: 960, height: 720, credit: 'Erez.Gt · CC BY 4.0 · Wikimedia Commons'}
  },
  {
    year: 2022,
    place: bi('თბილისი', 'Tbilisi'),
    title: bi('ბიზნეს-ცენტრის ზედამხედველობა', 'Supervising a business centre'),
    text: bi(
      'მონტაჟს კვირაში ერთხელ ობიექტზე ვამოწმებდით და ყოველ ეტაპს აქტით ვიბარებდით.',
      'We checked the installation on site every week and took over each stage with a signed record.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Panorama_of_Tbilisi%2C_Georgia.jpg/960px-Panorama_of_Tbilisi%2C_Georgia.jpg', width: 960, height: 720, credit: 'GeoO · CC BY-SA 4.0 · Wikimedia Commons'}
  },
  {
    year: 2021,
    place: bi('ქუთაისი', 'Kutaisi'),
    title: bi('სკოლის საქვაბის რეკონსტრუქცია', 'Rebuilding a school boiler room'),
    text: bi(
      'ძველი საქვაბე კონდენსაციური ქვაბებით შევცვალეთ და ზამთრის დაწყებამდე ჩავრთეთ.',
      'We replaced the old boiler room with condensing boilers and had it running before winter.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/2025-06-21_View_of_Kutaisi_1.jpg/960px-2025-06-21_View_of_Kutaisi_1.jpg', width: 960, height: 640, credit: 'Alexkom000 · CC BY 4.0 · Wikimedia Commons'}
  },
  {
    year: 2020,
    place: bi('თბილისი', 'Tbilisi'),
    title: bi('ჩილერის გაშვება', 'Starting up a chiller'),
    text: bi(
      'საოფისე შენობის ჩილერი სეზონის დაწყებამდე შევამოწმეთ, გავრეცხეთ და გავუშვით.',
      'We inspected, cleaned and started an office building\'s chiller before the cooling season.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Chiller.jpg/960px-Chiller.jpg', width: 960, height: 720, credit: 'P199 · Public domain · Wikimedia Commons'}
  },
  {
    year: 2019,
    place: bi('მცხეთა', 'Mtskheta'),
    title: bi('თბური ტუმბოს მონტაჟი', 'Installing a heat pump'),
    text: bi(
      'კერძო სახლში ჰაერი-წყალი თბური ტუმბო და იატაკის გათბობა დავამონტაჟეთ.',
      'We installed an air-to-water heat pump and underfloor heating in a private house.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Heat_Pump_Installation_%2851323299230%29.jpg/960px-Heat_Pump_Installation_%2851323299230%29.jpg', width: 960, height: 720, credit: 'Vernon Air Conditioning, Plumbing & Electrical Services · CC BY 2.0 · Wikimedia Commons'}
  },
  {
    year: 2018,
    place: bi('გორი', 'Gori'),
    title: bi('თათბირი ობიექტზე', 'A meeting on site'),
    text: bi(
      'მშენებლებთან ერთად სამონტაჟო გრაფიკი და სამუშაოების თანმიმდევრობა შევათანხმეთ.',
      'With the builders we agreed the installation schedule and the order of the works.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Construction_meeting_at_Ochlawaha_%285413342688%29.jpg/960px-Construction_meeting_at_Ochlawaha_%285413342688%29.jpg', width: 960, height: 640, credit: 'U.S. Fish and Wildlife Service Southeast Region · Public domain · Wikimedia Commons'}
  },
  {
    year: 2017,
    place: bi('რუსთავი', 'Rustavi'),
    title: bi('ჩილერების მართვის სისტემა', 'A control system for chillers'),
    text: bi(
      'საწარმოს ჩილერებს მართვის პანელი და დისტანციური მონიტორინგი დავუყენეთ.',
      'We fitted a factory\'s chillers with a control panel and remote monitoring.'
    ),
    image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Chiller_plant_SCADA_system.jpg/960px-Chiller_plant_SCADA_system.jpg', width: 960, height: 720, credit: 'Rsparks3 · CC0 · Wikimedia Commons'}
  }
];

/** What the gallery shows; with none it is not rendered and loses its nav link. */
export const GALLERY_ITEMS: readonly GalleryStory[] = SHOW_DEMO ? GALLERY_DEMO : [];

/* ----------------------------------------------------------------- awards */

export const AWARDS = {
  heading: bi('ჯილდოები და სერტიფიკატები', 'Awards and certificates')
};

/** Verified awards and certificates only. Empty today, so the awards section and its nav link are not rendered. */
export const AWARD_ITEMS: ReadonlyArray<{title: Bilingual; text: Bilingual}> = [];

/* ---------------------------------------------------------------- contact */

export const CONTACT = {
  heading: bi('კონტაქტი', 'Contact'),
  email: 'ceo@sazeo.io',
  emailLabel: bi('ელფოსტა', 'Email'),
  // owner, 13.12.2026: „ლინკდინი და მეილი“ (as icons in the header), „აქ ლინკდინის იკონი დასვი და ბმული“ (in the
  // contact) and the address: „esaa … george winner unda iyos“
  linkedin: 'https://www.linkedin.com/in/george-winner-06929a35/'
};

export const FOOTER = bi('© 2026 გიორგი მერებაშვილი', '© 2026 Giorgi Merebashvili');

/* ------------------------------------------------------------- navigation */

/**
 * The header links, in page order. Declared after the section data because recommendations, gallery
 * and awards are linked only while they have something to show.
 */
export const NAV_LINKS: ReadonlyArray<{href: string; label: Bilingual | string}> = [
  {href: '#home', label: bi('მთავარი', 'Home')},
  {href: '#timeline', label: bi('თაიმლაინი', 'Timeline')},
  {href: '#expertise', label: bi('მიმართულებები', 'Expertise')},
  ...(RECOMMENDATIONS.length > 0 ? [{href: '#recommendations', label: RECOMMENDATIONS_COPY.heading}] : []),
  ...(TOP_OBJECTS.length > 0 ? [{href: '#top', label: TOP_COPY.nav}] : []),
  ...(PARTNERS.length > 0 ? [{href: '#partners', label: PARTNERS_COPY.nav}] : []),
  ...(GALLERY_ITEMS.length > 0 ? [{href: '#gallery', label: GALLERY_COPY.nav}] : []),
  ...(AWARD_ITEMS.length > 0 ? [{href: '#awards', label: bi('ჯილდოები', 'Awards')}] : [])
  // no „კონტაქტი“ link (owner, 13.12.2026: „ეს წაშალე, ლინკდინი და ფოსტა უკვე საკმარისია“): the e-mail and LinkedIn
  // icons stand beside the menu, and the contact section still closes the page
];
