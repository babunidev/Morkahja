/**
 * Every text of the tutorial (D-092), in one place. `{Tap}` and `{tap}` become
 * "Click" and "click" with a mouse.
 */

/** A pop-up card. */
export interface TutorialCard {
  title?: string;
  text: string;
  /** The card stands above this element; without it, in the middle. */
  beside?: string;
}

/** Short labels over the screen, each at the element it is about. */
export interface TutorialLabel {
  at: string;
  text: string;
  /** Instead of `text` with a mouse. */
  mouseText?: string;
  place: 'above' | 'over' | 'below';
  maxWidth?: string;
  /** This label also holds the check mark. */
  main?: boolean;
}

/** One button of the bottom row; a longer label wraps. */
const FOOTER_LABEL_WIDTH = 'min(112px, 23vw)';

/** In the order they are shown when several fit the same moment. */
export const TUTORIAL_TIPS = {
  'welcome-new': { title: 'Welcome to Morkahja!', text: 'Choose a slot and create your first avatar.' },
  welcome: { title: 'Welcome to Morkahja!', text: 'Little tips will show you around.' },
  creation: {
    labels: [
      { at: '[aria-label="Choose race"]', text: 'Who are your people?', place: 'over' },
      { at: '[aria-label="Choose role"]', text: 'How do you face the world?', place: 'over' },
      { at: '[aria-label="Avatar name"]', text: 'What will they call you?', place: 'over' },
      { at: '[aria-label="Randomize portrait"]', text: 'Choose your look.', place: 'over', main: true },
      { at: '[aria-label="Accept avatar creation"]', text: 'Begin your journey.', place: 'above' },
    ],
  },
  skills: { text: 'Choose the skills your avatar starts with. They refill every night.' },
  specialization: {
    text: 'Your avatar is especially good at one kind of skill. One is already chosen. Keep it or pick another.',
    // Above the buttons, so the kinds of skill stay visible.
    beside: '[aria-label="Choose a specialization"] > div:last-child',
  },
  equipment: {
    text: 'These two items are ready for your journey. Keep them, or {tap} a slot to change one.',
    beside: '[aria-label="Choose your starting equipment"]',
  },
  ready: { title: 'Your avatar is ready!', text: 'Enter the world.', beside: '[aria-label^="Enter the world with"]' },
  encounter: {
    labels: [
      {
        at: '[data-morkahja-encounter-art]',
        text: 'Tap the picture to see its title.',
        mouseText: 'Mouse over the picture to see its title.',
        place: 'over',
        main: true,
      },
      { at: '.morkahja-region-plate-button', text: 'Open the map here.', place: 'below' },
      { at: '[aria-label="Solution actions"]', text: 'Use an item or a skill.', place: 'above' },
      { at: '[aria-label="Roll dice"]', text: 'Roll the die only when you have nothing else.', place: 'below' },
      { at: '[aria-label="Footer actions"] [aria-label="Inventory"]', text: 'Your items.', place: 'above', maxWidth: FOOTER_LABEL_WIDTH },
      { at: '[aria-label="Footer actions"] [aria-label="Skillbook"]', text: 'Your skills.', place: 'above', maxWidth: FOOTER_LABEL_WIDTH },
      { at: '[aria-label="Footer actions"] [aria-label="Lore"]', text: 'Read the lore!', place: 'above', maxWidth: FOOTER_LABEL_WIDTH },
      { at: '[aria-label="Footer actions"] [aria-label="Call for help"]', text: 'Call others to help you.', place: 'above', maxWidth: FOOTER_LABEL_WIDTH },
    ],
  },
  atranor: {
    text: 'Your essences are gone, and you stand in Atranor. Roll well to return to life. An Atranor item brings back more essences.',
  },
  'level-up': { text: 'You grew stronger! Choose a new skill.' },
  result: { text: 'The higher the roll, the better the outcome. {Tap} what you find to collect it.' },
  'essence-lost': { text: "Essences are your lives. Don't lose them all!" },
  recovery: { text: 'Keep your recovery file safe. It is the only way back to your account.' },
  gem: { text: 'Gems open new lands, dice and frames. Claim your Hearth Blessing under Achievements for more.' },
} satisfies Record<string, TutorialCard | { labels: TutorialLabel[] }>;

export type TutorialTipId = keyof typeof TUTORIAL_TIPS;
