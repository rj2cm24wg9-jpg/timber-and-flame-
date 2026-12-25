/**
 * General firewood advice used on product pages and the guide. It describes
 * seasoning and wood types in general; it makes no measured claim (moisture
 * content, drying time, volume) about Timber & Flame's own logs.
 */
export const SEASONING_NOTE = {
  full: {
    title: "Fully seasoned",
    text: "The logs have had time to dry, so they light more easily and give more heat with less smoke. This is the one to choose if you want to use them soon.",
  },
  part: {
    title: "Part-seasoned",
    text: "The logs have started drying but aren't finished. Stack them under cover with air around them and let them dry out before you burn them. They cost less because you do the waiting.",
  },
} as const;

export const WOOD_NOTE = {
  softwood: {
    title: "Softwood",
    text: "Lights quickly and burns hot and bright, but faster than hardwood, so you'll add logs more often.",
  },
  hardwood: {
    title: "Hardwood",
    text: "Denser, so it takes longer to get going but burns slowly and steadily for longer.",
  },
} as const;
