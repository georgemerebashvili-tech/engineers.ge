/**
 * Text and data of /georgemerebashvili, ported from the owner's supplied design
 * (data-ka / data-en pairs in the markup, timelineData / expertiseItems in its script).
 *
 * Placeholders are not shown (owner's word, 27.11.2026): a year without real content is not offered
 * on the strip, and a section without real items (gallery, awards) renders nothing and drops its nav
 * link. The data shapes stay, so adding a year to TIMELINE_DATA / MILESTONES, an item to
 * GALLERY_ITEMS or a card to AWARD_ITEMS brings it back without touching a component. Nothing here
 * may be invented: only what the owner stated or what is verified goes in. The design's "KAIA" was
 * corrected to "KAYA" on the owner's word (27.11.2026).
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

export const THEME_BUTTON_LABEL = bi('თემის შეცვლა', 'Switch theme');

/* -------------------------------------------------------------------- hero */

export const HERO = {
  portraitAlt: 'გიორგი მერებაშვილის პორტრეტი ოფისში',
  /** Lines of the h1 (the design joined them with <br>). */
  nameLines: {ka: ['გიორგი', 'მერებაშვილი'], en: ['Giorgi', 'Merebashvili']},
  subtitle: bi('ინჟინერი • მეწარმე • Sazeo-ს დამფუძნებელი', 'Engineer • Entrepreneur • Founder of Sazeo'),
  headline: bi('პროექტიდან მომსახურებამდე', 'From design to service'),
  future: bi('ერთად შევქმნათ უკეთესი მომავალი', 'Let’s build a better future together'),
  cta: bi('ჩემი ისტორია', 'My story'),
  companiesAriaLabel: bi('კომპანიები', 'Companies'),
  companiesTitle: bi('კომპანიები და საქმიანობის მიმართულებები', 'Companies and ventures')
} as const;

export type PortfolioImage = {src: string; width: number; height: number};

/**
 * Company logos (public/georgemerebashvili/logos), WebP with alpha, cut at 2x of the largest size
 * they are shown at: the KAYA wordmark (cropped to its ink, 420x66) in a ~210px card slot, the
 * Sazeo app mark (256x256) at 128px in the Sazeo section.
 */
export const LOGOS = {
  kaya: {src: '/georgemerebashvili/logos/kaya.webp', width: 420, height: 66},
  sazeo: {src: '/georgemerebashvili/logos/sazeo.webp', width: 256, height: 256}
} as const satisfies Record<string, PortfolioImage>;

export const COMPANIES: ReadonlyArray<{
  name: string;
  monogram: string;
  selected?: boolean;
  alt: Bilingual;
  image: PortfolioImage;
}> = [
  {name: 'KAYA', monogram: 'K', alt: bi('KAYA ლოგო', 'KAYA logo'), image: LOGOS.kaya},
  {name: 'Sazeo', monogram: 'S', selected: true, alt: bi('Sazeo ლოგო', 'Sazeo logo'), image: LOGOS.sazeo},
  {
    name: 'KAYA Engineering',
    monogram: 'K',
    // the image is the KAYA wordmark; the card's visible name says "KAYA Engineering"
    alt: bi('KAYA ლოგო', 'KAYA logo'),
    image: LOGOS.kaya
  }
];

/* ---------------------------------------------------------------- timeline */

export const TIMELINE_COPY = {
  title: bi('ჩემი გზა', 'My journey'),
  lead: bi(
    'ინჟინრისა და მეწარმის ისტორია ბავშვობიდან დღემდე.',
    "An engineer's and entrepreneur's journey from childhood to today."
  ),
  yearsAriaLabel: bi('წლების არჩევა', 'Choose a year'),
  prevYear: bi('წინა წელი', 'Previous year'),
  nextYear: bi('შემდეგი წელი', 'Next year'),
  directionsHeading: bi('ამ წლის მიმართულებები', 'Focus areas this year'),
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
  text: string;
  /** Printed after the year in the card's kicker ("2018 / SAZEO"); absent = the year alone. */
  tag?: string;
  /** Focus-area buttons of the year; empty = the panel is not shown. */
  directions: Record<string, YearDirection>;
};

const dir = (text: string): YearDirection => ({text, photos: []});

/**
 * Years with a written story: the two verified ones (the design's timelineData, as written). A
 * milestone year with nothing more to say needs no record here: yearRecord() builds its card from MILESTONES.
 */
const TIMELINE_DATA: Record<number, YearRecord> = {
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

/** The design's milestone map (icons under the strip). Its years are on the strip even without a TIMELINE_DATA record. */
export const MILESTONES: Record<number, ReadonlyArray<{icon: MilestoneIcon; label: Bilingual}>> = {
  1987: [{icon: 'baby', label: bi('დაბადება', 'Birth')}],
  1992: [{icon: 'school', label: bi('სკოლა', 'School')}],
  2005: [
    {icon: 'graduation', label: bi('უნივერსიტეტი', 'University')},
    {icon: 'briefcase', label: bi('სამუშაო / მეწარმეობა', 'Work / entrepreneurship')}
  ],
  2008: [{icon: 'graduation', label: bi('მაგისტრატურა', "Master's degree")}]
};

/** The strip offers exactly the years that have something to show: milestones and written records. */
export const YEAR_VALUES: readonly number[] = [
  ...new Set([...Object.keys(MILESTONES), ...Object.keys(TIMELINE_DATA)].map(Number))
].sort((a, b) => a - b);

/**
 * The year the page opens on: 2018 (the company's founding) while the strip offers it, otherwise
 * the latest year, so that an edit of the years can never leave the page with no selected year.
 */
export const DEFAULT_YEAR: number = YEAR_VALUES.includes(2018) ? 2018 : YEAR_VALUES[YEAR_VALUES.length - 1];

/** Record for a year of YEAR_VALUES. A milestone year without a record is its milestone label(s) and nothing else. */
export function yearRecord(year: number): YearRecord {
  const written = TIMELINE_DATA[year];
  if (written) return written;
  const labels = (MILESTONES[year] ?? []).map(({label}) => label);
  return {
    title: bi(labels.map((label) => label.ka).join(' · '), labels.map((label) => label.en).join(' · ')),
    text: '',
    directions: {}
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

/** What a work involved, shown as small icons on its card (owner, 13.12.2026: „მექანიკა მარტო თუ ელექტროობაც“). */
export type Discipline = 'mechanical' | 'electrical';

export const DISCIPLINE_LABELS: Record<Discipline, Bilingual> = {
  mechanical: bi('მექანიკა', 'Mechanical'),
  electrical: bi('ელექტროობა', 'Electrical')
};

/** A work card: its photo on top, its name and year under it, what it involved in the corner. */
export type WorkCard = {
  title: Bilingual;
  year: number;
  disciplines: readonly Discipline[];
  /** what the detail dialog says under the photo */
  text: Bilingual;
  /** `credit` names the photo's author and licence (shown in the card's dialog) */
  image: PortfolioImage & {credit: string};
};

/**
 * STATUS: DEMO — owner: George, 13.12.2026; target: his real works (photo, name, year, what was done), uploaded
 * through the admin „პორტფოლიო“ menu. He asked for this on the local page: „ამ ქარდის რედიზაინი … სურათი, ქვემოთ
 * დასახელება და წელი, ზემოთ იკონი“ and „შინაარსის შესაბამისად რამე მოგონებული სურათები ჩასვი ინტერნეტიდან“.
 * Every name, year and text below is INVENTED and every photo is someone else's (Wikimedia Commons, free licences,
 * credited on each card). None of it may go live as his work: before the upload it is replaced with his real
 * works, or the upload waits (the page shows no placeholder, owner 27.11.2026).
 * One row per direction, in EXPERTISE_ITEMS order, then the „სხვადასხვა“ row (owner: certificates and photos).
 * Every row has five cards: the carousel is a five-card composition.
 */
export const WORK_ROWS_DEMO = {
  design: [
    {
      title: bi('ბიზნეს-ცენტრი, თბილისი', 'Business centre, Tbilisi'),
      year: 2019,
      disciplines: ['mechanical', 'electrical'],
      text: bi('ვენტილაციის, გათბობისა და ელექტრომომარაგების პროექტი.', 'Ventilation, heating and power supply design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/CAD_computer-aided_design.jpg/500px-CAD_computer-aided_design.jpg', width: 500, height: 347, credit: 'Toolpathsubmanu · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('სასტუმრო, ბათუმი', 'Hotel, Batumi'),
      year: 2021,
      disciplines: ['mechanical'],
      text: bi('გათბობა-გაგრილების სისტემის სამგანზომილებიანი მოდელი.', 'A 3D model of the heating and cooling system.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/BricsCAD_User_Interface.jpg/500px-BricsCAD_User_Interface.jpg', width: 500, height: 281, credit: 'User id 5544332 · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('საწარმოო შენობა, რუსთავი', 'Factory building, Rustavi'),
      year: 2016,
      disciplines: ['mechanical'],
      text: bi('სავენტილაციო დანადგარების სამონტაჟო ნახაზები.', 'Installation drawings for the ventilation plant.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Shaft_drawing.jpg/500px-Shaft_drawing.jpg', width: 500, height: 356, credit: 'Ingener-k0nstruktor · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('საცხოვრებელი კომპლექსი, თბილისი', 'Residential complex, Tbilisi'),
      year: 2023,
      disciplines: ['mechanical', 'electrical'],
      text: bi('შიდა საინჟინრო ქსელების სრული პროექტი.', 'Full design of the building services.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Engineer_working_on_CAD_workstation_with_light_pen_Hughes_Aircraft_Company.jpg/500px-Engineer_working_on_CAD_workstation_with_light_pen_Hughes_Aircraft_Company.jpg', width: 500, height: 388, credit: 'Hughes Aircraft Company · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('სკოლა, ქუთაისი', 'School, Kutaisi'),
      year: 2014,
      disciplines: ['mechanical'],
      text: bi('გათბობისა და ვენტილაციის პროექტი.', 'Heating and ventilation design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Seattle_-_University_Bridge_blueprint%2C_1915_%2849781358396%29.jpg/500px-Seattle_-_University_Bridge_blueprint%2C_1915_%2849781358396%29.jpg', width: 500, height: 335, credit: 'Seattle Municipal Archives from Seattle, WA · CC BY 2.0 · Wikimedia Commons'}
    }
  ],
  manufacturing: [
    {
      title: bi('სავენტილაციო არხები', 'Ventilation ducts'),
      year: 2018,
      disciplines: ['mechanical'],
      text: bi('ფოლადის არხების დამზადება საკუთარ საამქროში.', 'Steel ducts made in our own workshop.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Durasteel_acoustical_duct_1.jpg/500px-Durasteel_acoustical_duct_1.jpg', width: 500, height: 375, credit: 'Achim Hering · CC BY 3.0 · Wikimedia Commons'}
    },
    {
      title: bi('ლითონის საამქრო', 'Sheet-metal workshop'),
      year: 2015,
      disciplines: ['mechanical'],
      text: bi('ფურცლოვანი ლითონის დამუშავება და ფასონური ნაწილები.', 'Sheet-metal work and duct fittings.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Worker_handling_a_metal_sheet_in_a_manufacturing_facility.jpg/500px-Worker_handling_a_metal_sheet_in_a_manufacturing_facility.jpg', width: 500, height: 333, credit: 'Shixart1985 · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      title: bi('მართვის კონტროლერი', 'Control board'),
      year: 2023,
      disciplines: ['electrical'],
      text: bi('საკუთარი კონტროლერის დაფის აწყობა და გამოცდა.', 'Assembling and testing our own controller board.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/CanoScan_5600F_main_PCB_top_view.jpg/500px-CanoScan_5600F_main_PCB_top_view.jpg', width: 500, height: 365, credit: 'Mister rf · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('მართვის კარადა', 'Control cabinet'),
      year: 2020,
      disciplines: ['electrical'],
      text: bi('ავტომატიკისა და დაცვის კარადის აწყობა.', 'Building an automation and protection cabinet.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5_%D0%B1%D0%BB%D0%BE%D0%BA%D0%B8_%D0%B7%D0%B0%D1%89%D0%B8%D1%82%D1%8B_%D1%80%D0%BE%D1%81%D1%81%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D1%85_%D0%B1%D1%80%D0%B5%D0%BD%D0%B4%D0%BE%D0%B2.jpg/500px-%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5_%D0%B1%D0%BB%D0%BE%D0%BA%D0%B8_%D0%B7%D0%B0%D1%89%D0%B8%D1%82%D1%8B_%D1%80%D0%BE%D1%81%D1%81%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D1%85_%D0%B1%D1%80%D0%B5%D0%BD%D0%B4%D0%BE%D0%B2.jpg', width: 500, height: 281, credit: 'Retired electrician · CC0 · Wikimedia Commons'}
    },
    {
      title: bi('აკუსტიკური არხები', 'Acoustic ducts'),
      year: 2022,
      disciplines: ['mechanical'],
      text: bi('ხმაურჩამხშობი არხების დამზადება.', 'Making sound-attenuating ducts.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Durasteel_acoustical_duct_3.jpg/500px-Durasteel_acoustical_duct_3.jpg', width: 500, height: 350, credit: 'Achim Hering · CC BY 3.0 · Wikimedia Commons'}
    }
  ],
  installation: [
    {
      title: bi('სავაჭრო ცენტრი, თბილისი', 'Shopping centre, Tbilisi'),
      year: 2017,
      disciplines: ['mechanical'],
      text: bi('სავენტილაციო არხების მონტაჟი.', 'Installing the ventilation ducts.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Continued_installation_of_overhead_ductwork_in_the_HVAC_room_of_the_future_LIRR_concourse._%28CM014B%2C_03-11-2019%29_%2847387054561%29.jpg/500px-Continued_installation_of_overhead_ductwork_in_the_HVAC_room_of_the_future_LIRR_concourse._%28CM014B%2C_03-11-2019%29_%2847387054561%29.jpg', width: 500, height: 375, credit: 'MTA Capital Construction Mega Projects · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      title: bi('სატრანსპორტო ტერმინალი, თბილისი', 'Transport terminal, Tbilisi'),
      year: 2019,
      disciplines: ['mechanical', 'electrical'],
      text: bi('არხების, დანადგარებისა და კვების ხაზების მონტაჟი.', 'Ducts, plant and power lines installed.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/HVAC_duct_installation_in_the_future_LIRR_passenger_concourse._%28CM014B%2C_03-21-2019%29_%2833565522128%29.jpg/500px-HVAC_duct_installation_in_the_future_LIRR_passenger_concourse._%28CM014B%2C_03-21-2019%29_%2833565522128%29.jpg', width: 500, height: 375, credit: 'MTA Capital Construction Mega Projects · CC BY 2.0 · Wikimedia Commons'}
    },
    {
      title: bi('საავადმყოფო, თელავი', 'Hospital, Telavi'),
      year: 2016,
      disciplines: ['mechanical'],
      text: bi('სპილენძის მილსადენის მონტაჟი.', 'Copper pipework installed.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Cu_pipe_leonard.jpg/500px-Cu_pipe_leonard.jpg', width: 500, height: 332, credit: 'Achim Hering · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('ოფისების შენობა, თბილისი', 'Office building, Tbilisi'),
      year: 2022,
      disciplines: ['mechanical', 'electrical'],
      text: bi('ჰაერის დამამუშავებელი დანადგარების დაყენება და მიერთება.', 'Air handling units set and connected.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Air_handling_units_in_large_commercial_building%2C_Brisbane.jpg/500px-Air_handling_units_in_large_commercial_building%2C_Brisbane.jpg', width: 500, height: 375, credit: 'Kgbo · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('სუპერმარკეტი, ზუგდიდი', 'Supermarket, Zugdidi'),
      year: 2020,
      disciplines: ['mechanical', 'electrical'],
      text: bi('სახურავის დანადგარების მონტაჟი და გაშვება.', 'Rooftop units installed and commissioned.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Rooftop_Packaged_Units.JPG/500px-Rooftop_Packaged_Units.JPG', width: 500, height: 331, credit: 'P199 · Public domain · Wikimedia Commons'}
    }
  ],
  supervision: [
    {
      title: bi('მრავალფუნქციური კომპლექსი, ბათუმი', 'Mixed-use complex, Batumi'),
      year: 2024,
      disciplines: ['mechanical', 'electrical'],
      text: bi('სამშენებლო სამუშაოების ტექნიკური ზედამხედველობა.', 'Technical supervision of the works.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Bird%27s_eye_view_of_LSST_construction_progress_%28rubin-dji-0029-0%29.jpg/500px-Bird%27s_eye_view_of_LSST_construction_progress_%28rubin-dji-0029-0%29.jpg', width: 500, height: 375, credit: 'Rubin Observatory/NSF/AURA · CC BY 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('სასწავლო ცენტრი, გორი', 'Training centre, Gori'),
      year: 2018,
      disciplines: ['mechanical'],
      text: bi('ხარისხის კონტროლი ობიექტზე.', 'Quality control on site.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Novo_Selo_Training_Area_Construction_%289826647%29.jpg/500px-Novo_Selo_Training_Area_Construction_%289826647%29.jpg', width: 500, height: 334, credit: 'U.S. Army photo by Hannah Mitchell · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('ლოგისტიკური ცენტრი, რუსთავი', 'Logistics centre, Rustavi'),
      year: 2021,
      disciplines: ['mechanical', 'electrical'],
      text: bi('სამუშაოების შესაბამისობა პროექტთან.', 'Checking the works against the design.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Novo_Selo_Training_Area_Construction_%289826653%29.jpg/500px-Novo_Selo_Training_Area_Construction_%289826653%29.jpg', width: 500, height: 334, credit: 'U.S. Army photo by Hannah Mitchell · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('სამრეწველო ობიექტი, ქუთაისი', 'Industrial site, Kutaisi'),
      year: 2017,
      disciplines: ['mechanical'],
      text: bi('ობიექტის დათვალიერება და აქტები.', 'Site inspection and reports.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Mayhew_levee_repair_inspection_%2816142964469%29.jpg/500px-Mayhew_levee_repair_inspection_%2816142964469%29.jpg', width: 500, height: 333, credit: 'U.S. Army Corps of Engineers Sacramento District · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('სკოლის ტექნიკური ოთახი, თბილისი', 'School plant room, Tbilisi'),
      year: 2025,
      disciplines: ['mechanical', 'electrical'],
      text: bi('ტექნიკური ოთახის მიღება-ჩაბარება.', 'Plant room handover.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Teknisk_rom_%28School_build._Lilleh._Norway_2024-09._Mechan._room_Air_ventil._Hot_water_Heat_recov._unit%29_Aggregat_Behandlet_tilluft_Avtrekksluft_Termometre_Isolerte_r%C3%B8r_kanaler_Stige_elkabler_etc_IMG_0347.jpg/500px-thumbnail.jpg', width: 500, height: 375, credit: 'Wolfmann · CC BY-SA 4.0 · Wikimedia Commons'}
    }
  ],
  service: [
    {
      title: bi('ბიზნეს-ცენტრი, თბილისი', 'Business centre, Tbilisi'),
      year: 2024,
      disciplines: ['mechanical', 'electrical'],
      text: bi('ჰაერის დამამუშავებელი დანადგარის სერვისი.', 'Air handling unit service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Air_handling_unit.JPG/500px-Air_handling_unit.JPG', width: 500, height: 333, credit: 'P199 · Public domain · Wikimedia Commons'}
    },
    {
      title: bi('სასტუმრო, ბორჯომი', 'Hotel, Borjomi'),
      year: 2023,
      disciplines: ['mechanical'],
      text: bi('ფილტრების შეცვლა და გამართვა.', 'Filter change and tuning.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/HVAC_Air_Handler_Unit%2C_pic1.JPG/500px-HVAC_Air_Handler_Unit%2C_pic1.JPG', width: 500, height: 375, credit: 'Alf van Beem · CC0 · Wikimedia Commons'}
    },
    {
      title: bi('საავადმყოფო, ბათუმი', 'Hospital, Batumi'),
      year: 2022,
      disciplines: ['mechanical', 'electrical'],
      text: bi('მონიტორინგი და დიაგნოსტიკა.', 'Monitoring and diagnostics.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Air_Handler_Unit_aanzuiging.JPG/500px-Air_Handler_Unit_aanzuiging.JPG', width: 500, height: 375, credit: 'Alf van Beem · CC0 · Wikimedia Commons'}
    },
    {
      title: bi('სკოლის საქვაბე, რუსთავი', 'School boiler room, Rustavi'),
      year: 2021,
      disciplines: ['mechanical'],
      text: bi('საქვაბის სეზონური მომსახურება.', 'Seasonal boiler room service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Boiler_room_in_a_high_school.jpg/500px-Boiler_room_in_a_high_school.jpg', width: 500, height: 375, credit: 'Braedencapaul · CC0 · Wikimedia Commons'}
    },
    {
      title: bi('საქვაბე, ქუთაისი', 'Boiler room, Kutaisi'),
      year: 2020,
      disciplines: ['mechanical', 'electrical'],
      text: bi('სასაქვაბე მეურნეობისა და ავტომატიკის სერვისი.', 'Boiler plant and controls service.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Boiler_Room.jpg/500px-Boiler_Room.jpg', width: 500, height: 334, credit: 'Joshua Crauswell · CC BY-SA 2.0 · Wikimedia Commons'}
    }
  ],
  misc: [
    {
      title: bi('საინჟინრო გამოფენა', 'Engineering fair'),
      year: 2019,
      disciplines: [],
      text: bi('მონაწილეობა საინჟინრო გამოფენაზე.', 'Taking part in an engineering fair.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Festo_History_Trade-fair.jpg/500px-Festo_History_Trade-fair.jpg', width: 500, height: 389, credit: 'Festo (Unternehmen) · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('სტენდი გამოფენაზე', 'Fair stand'),
      year: 2022,
      disciplines: [],
      text: bi('ჩვენი სტენდი რეგიონულ გამოფენაზე.', 'Our stand at a regional fair.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/MESAP_2019._-_%C5%A1tand_HGK.jpg/500px-MESAP_2019._-_%C5%A1tand_HGK.jpg', width: 500, height: 375, credit: 'Silverije · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('სემინარი', 'Seminar'),
      year: 2021,
      disciplines: [],
      text: bi('საინჟინრო სემინარი სტუდენტებისთვის.', 'An engineering seminar for students.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/TSC_Conference_Room%2C_PSTU_%28from_the_audience_side%29.jpg/500px-TSC_Conference_Room%2C_PSTU_%28from_the_audience_side%29.jpg', width: 500, height: 375, credit: 'Jaad io · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('კონფერენცია', 'Conference'),
      year: 2023,
      disciplines: [],
      text: bi('მოხსენება დარგობრივ კონფერენციაზე.', 'A talk at an industry conference.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Audience_at_on_the_Black_Sea_Grain_conference_sessions.jpg/500px-Audience_at_on_the_Black_Sea_Grain_conference_sessions.jpg', width: 500, height: 333, credit: 'UkrAgroConsult · CC BY-SA 4.0 · Wikimedia Commons'}
    },
    {
      title: bi('არქივი', 'Archive'),
      year: 2012,
      disciplines: [],
      text: bi('ძველი ფოტოები სამუშაოდან.', 'Old photos from the job.'),
      image: {src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Seattle_City_Light_engineer%2C_circa_1980_%2848001331621%29.jpg/500px-Seattle_City_Light_engineer%2C_circa_1980_%2848001331621%29.jpg', width: 500, height: 335, credit: 'Seattle Municipal Archives from Seattle, WA · CC BY 2.0 · Wikimedia Commons'}
    }
  ]
} as const satisfies Record<string, readonly WorkCard[]>;

/** The rows the page shows, top to bottom: each direction's works, then the owner's „სხვადასხვა“ row. */
export const WORK_ROWS: ReadonlyArray<{title: Bilingual; cards: readonly WorkCard[]}> = [
  ...(['design', 'manufacturing', 'installation', 'supervision', 'service'] as const).map((key, index) => ({
    title: bi(EXPERTISE_ITEMS[index].ka, EXPERTISE_ITEMS[index].en),
    cards: WORK_ROWS_DEMO[key]
  })),
  {title: bi('სხვადასხვა', 'Miscellaneous'), cards: WORK_ROWS_DEMO.misc}
];

export const EXPERTISE_COPY = {
  prevSlide: bi('წინა სლაიდი', 'Previous slide'),
  nextSlide: bi('შემდეგი სლაიდი', 'Next slide'),
  /** Appended to the row's name: "პროექტირება — ხუთბარათიანი მოძრავი ბლოკი". */
  carouselSuffix: bi('ხუთბარათიანი მოძრავი ბლოკი', 'five-card carousel')
};

export const MODAL_COPY = {
  close: bi('დახურვა', 'Close')
};

/* ------------------------------------------------------------------ sazeo */

export const SAZEO = {
  facts: [
    {mark: '▤', text: bi('შპს „ციფრული მართვის ტექნოლოგიები“', 'Digital Management Technologies LLC')},
    {mark: '▣', text: bi('ს/კ 405285926', 'Company ID 405285926')},
    {mark: '▦', text: bi('დაარსდა 2018 წელს', 'Founded in 2018')}
  ],
  highlights: [
    bi('MVP საქართველოში — 2023 წელს', 'MVP in Georgia — 2023'),
    bi('ბრენდის გზა: DMT → Sazero → Sazeo', 'Brand evolution: DMT → Sazero → Sazeo'),
    bi('პროგრამა საკუთარ კონტროლერებთან ერთად', 'Software paired with proprietary controllers'),
    bi('შენობაში არსებული მოწყობილობების ინტეგრაცია', 'Integration with existing building equipment')
  ],
  image: LOGOS.sazeo,
  imageAlt: bi('Sazeo ლოგო', 'Sazeo logo')
} as const;

/* ---------------------------------------------------------------- gallery */

export const GALLERY_COPY = {
  heading: bi('გალერეა', 'Gallery'),
  back: bi('წინა ფოტო', 'Previous photo'),
  forward: bi('შემდეგი ფოტო', 'Next photo'),
  /** Prefix of each card's accessible name; the visible label follows it ("გახსენით ფოტო: პროექტირება"). */
  openPhoto: bi('გახსენით ფოტო', 'Open photo'),
  modalKicker: 'GALLERY',
  title: bi('ფოტოს გადიდება', 'Enlarge photo')
};

/**
 * Real project photos. Empty today, so the gallery section and its nav link are not rendered; the
 * first item brings both back. `label` is a plain string for names the design never translates.
 */
export const GALLERY_ITEMS: ReadonlyArray<{
  label: Bilingual | string;
  alt: string;
  image: PortfolioImage;
}> = [];

/* ----------------------------------------------------------------- awards */

export const AWARDS = {
  heading: bi('ჯილდოები და სერტიფიკატები', 'Awards and certificates')
};

/** Verified awards and certificates only. Empty today, so the awards section and its nav link are not rendered. */
export const AWARD_ITEMS: ReadonlyArray<{title: Bilingual; text: Bilingual}> = [];

/* ---------------------------------------------------------------- contact */

export const CONTACT = {
  heading: bi('კონტაქტი', 'Contact'),
  email: 'ceo@sazeo.io'
};

export const FOOTER = bi('© 2026 გიორგი მერებაშვილი', '© 2026 Giorgi Merebashvili');

/* ------------------------------------------------------------- navigation */

/**
 * The header links, in page order. Declared after the section data because gallery and awards are
 * linked only while they have something to show. `label` is a plain string for "Sazeo", which the
 * design never translates.
 */
export const NAV_LINKS: ReadonlyArray<{href: string; label: Bilingual | string}> = [
  {href: '#home', label: bi('მთავარი', 'Home')},
  {href: '#timeline', label: bi('თაიმლაინი', 'Timeline')},
  {href: '#expertise', label: bi('მიმართულებები', 'Expertise')},
  {href: '#sazeo', label: 'Sazeo'},
  ...(GALLERY_ITEMS.length > 0 ? [{href: '#gallery', label: GALLERY_COPY.heading}] : []),
  ...(AWARD_ITEMS.length > 0 ? [{href: '#awards', label: bi('ჯილდოები', 'Awards')}] : []),
  {href: '#contact', label: bi('კონტაქტი', 'Contact')}
];
