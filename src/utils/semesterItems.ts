/**
 * The six items a gift box can hold on the "Semester item" slide.
 * A profile picks one with `"semesterItem": "item-3"` in its JSON.
 *
 * Each item's art is `image`: a 400 x 400 px PNG with a transparent
 * background, under public/ (default public/images/items/<id>.png). Until that
 * file exists, or if it fails to load, the item's `shape` is drawn instead.
 * Keep the ids: profiles point at them.
 */
export type PlaceholderShape = "orb" | "star" | "diamond" | "hexagon" | "triangle" | "clover";

export interface SemesterItem {
  id: string;
  /** Small line above the title, like "Your sound status". */
  subtitle: string;
  /** The big word(s), like "Single". */
  title: string;
  /** One or two sentences under the item. Numbers are set in bold. */
  description: string;
  /** 400 x 400 px transparent PNG, path under public/. */
  image: string;
  /** Drawn when `image` is missing or fails to load. */
  shape: PlaceholderShape;
}

export const SEMESTER_ITEMS: readonly SemesterItem[] = [
  { id: "item-1", image: "images/items/item-1.png", subtitle: "Your semester item", title: "Smartphone", description: 'You refreshed the AMIS portal 1,420 times this year—making it your #1 "most streamed" adrenaline rush.', shape: "orb" },
  { id: "item-2", image: "images/items/item-2.png", subtitle: "Your semester item", title: "Headphones", description: 'You listened to 3,210 minutes of music this year. Just vibin\' while walking—ang datingan.', shape: "star" },
  { id: "item-3", image: "images/items/item-3.png", subtitle: "Your semester item", title: "Pen", description: 'You were in the top 0.1% of note-takers at laging nawawalan ng ballpen.', shape: "diamond" },
  { id: "item-4", image: "images/items/item-4.png", subtitle: "Your semester item", title: "Pad Paper", description: 'Your top genre was "Emergency Distribution"—98% of your sheets went straight to classmates who whispered, "Pahingi one-fourth."', shape: "hexagon" },
  { id: "item-5", image: "images/items/item-5.png", subtitle: "Your semester item", title: "Laptop", description: 'You logged 400+ hours of midnight Google Docs sessions, para lang i-clutch and 11:59PM deadline.', shape: "triangle" },
  { id: "item-6", image: "images/items/item-6.png", subtitle: "Your semester item", title: "Umbrella", description: 'You survived 50+ sudden Elbi downpours and scorching sun, uulan-aaraw bigla, ano na Elbi weather?"', shape: "clover" },
];
