// ---------------- Types ----------------
export type Category = string;

export type Item = {
  id: string;
  name: string;
  category: Category;
  volumeM3: number; // packed volume per unit (m³)
  surchargeEUR?: number; // optional handling per unit
  keywords?: string[]; // extra search keywords
};

// ---------------- Catalog ----------------
export const CATALOG: Item[] = [
  // Living & Dining Room
  {
    id: "sofa_3",
    name: "Sofa (3-seater)",
    category: "Living & Dining Room",
    volumeM3: 1.4,
  },
  {
    id: "sofa_corner",
    name: "Corner sofa",
    category: "Living & Dining Room",
    volumeM3: 2.5,
  },
  {
    id: "armchair",
    name: "Armchair",
    category: "Living & Dining Room",
    volumeM3: 0.6,
  },
  {
    id: "recliner",
    name: "Recliner chair",
    category: "Living & Dining Room",
    volumeM3: 0.8,
  },
  {
    id: "coffee_table",
    name: "Coffee table",
    category: "Living & Dining Room",
    volumeM3: 0.3,
  },
  {
    id: "side_table",
    name: "Side table",
    category: "Living & Dining Room",
    volumeM3: 0.15,
  },
  {
    id: "tv_55",
    name: 'TV up to 55"',
    category: "Living & Dining Room",
    volumeM3: 0.2,
  },
  {
    id: "tv_56_64",
    name: "TV 56–64″",
    category: "Living & Dining Room",
    volumeM3: 0.25,
  },
  {
    id: "tv_65_plus",
    name: 'TV 65"+',
    category: "Living & Dining Room",
    volumeM3: 0.4,
  },
  {
    id: "tv_stand",
    name: "TV stand / unit",
    category: "Living & Dining Room",
    volumeM3: 0.4,
  },
  {
    id: "dining_table",
    name: "Dining table",
    category: "Living & Dining Room",
    volumeM3: 1.2,
  },
  {
    id: "dining_chair",
    name: "Dining chair",
    category: "Living & Dining Room",
    volumeM3: 0.2,
  },
  {
    id: "bookcase",
    name: "Bookcase (tall)",
    category: "Living & Dining Room",
    volumeM3: 0.6,
  },
  {
    id: "lamp_floor",
    name: "Floor lamp",
    category: "Living & Dining Room",
    volumeM3: 0.14,
  },
  {
    id: "frame_large",
    name: "Large picture / frame",
    category: "Living & Dining Room",
    volumeM3: 0.08,
  },

  // Kitchen & Appliances
  {
    id: "fridge_freezer",
    name: "Fridge-freezer",
    category: "Kitchen & Appliances",
    volumeM3: 0.8,
    surchargeEUR: 10,
  },
  {
    id: "fridge_under",
    name: "Fridge (under-counter)",
    category: "Kitchen & Appliances",
    volumeM3: 0.4,
    surchargeEUR: 10,
  },
  {
    id: "washing_machine",
    name: "Washing machine",
    category: "Kitchen & Appliances",
    volumeM3: 0.5,
    surchargeEUR: 10,
  },
  {
    id: "tumble_dryer",
    name: "Tumble dryer",
    category: "Kitchen & Appliances",
    volumeM3: 0.5,
    surchargeEUR: 10,
  },
  {
    id: "dishwasher",
    name: "Dishwasher",
    category: "Kitchen & Appliances",
    volumeM3: 0.5,
    surchargeEUR: 10,
  },
  {
    id: "oven_cooker",
    name: "Oven / cooker",
    category: "Kitchen & Appliances",
    volumeM3: 0.7,
    surchargeEUR: 10,
  },
  {
    id: "microwave",
    name: "Microwave",
    category: "Kitchen & Appliances",
    volumeM3: 0.1,
  },
  {
    id: "kitchen_table",
    name: "Kitchen table",
    category: "Kitchen & Appliances",
    volumeM3: 0.6,
  },
  {
    id: "bar_stool",
    name: "Bar stool",
    category: "Kitchen & Appliances",
    volumeM3: 0.15,
  },

  // Bedroom(s) & Office
  {
    id: "bed_single",
    name: "Bed frame (single)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.8,
  },
  {
    id: "bed_double",
    name: "Bed frame (double)",
    category: "Bedroom(s) & Office",
    volumeM3: 1.2,
  },
  {
    id: "bed_king",
    name: "Bed frame (king)",
    category: "Bedroom(s) & Office",
    volumeM3: 1.5,
  },
  {
    id: "bed_super_king",
    name: "Bed frame (super king)",
    category: "Bedroom(s) & Office",
    volumeM3: 1.8,
  },
  {
    id: "mattress_single",
    name: "Mattress (single)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.45,
  },
  {
    id: "mattress_double",
    name: "Mattress (double)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.7,
  },
  {
    id: "mattress_king",
    name: "Mattress (king)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.8,
  },
  {
    id: "mattress_super_king",
    name: "Mattress (super king)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.95,
  },
  {
    id: "wardrobe_2dr",
    name: "Wardrobe (2-door)",
    category: "Bedroom(s) & Office",
    volumeM3: 1.5,
  },
  {
    id: "wardrobe_3dr",
    name: "Wardrobe (3-door)",
    category: "Bedroom(s) & Office",
    volumeM3: 2.1,
  },
  {
    id: "chest_drawers",
    name: "Chest of drawers",
    category: "Bedroom(s) & Office",
    volumeM3: 0.7,
  },
  {
    id: "bedside",
    name: "Bedside table",
    category: "Bedroom(s) & Office",
    volumeM3: 0.2,
  },
  {
    id: "desk_std",
    name: "Desk (standard)",
    category: "Bedroom(s) & Office",
    volumeM3: 0.8,
  },
  {
    id: "desk_large",
    name: "Desk (large)",
    category: "Bedroom(s) & Office",
    volumeM3: 1.1,
  },
  {
    id: "office_chair",
    name: "Office chair",
    category: "Bedroom(s) & Office",
    volumeM3: 0.3,
  },
  {
    id: "pc_tower",
    name: "PC / tower",
    category: "Bedroom(s) & Office",
    volumeM3: 0.1,
  },
  {
    id: "monitor",
    name: "Monitor",
    category: "Bedroom(s) & Office",
    volumeM3: 0.08,
  },

  // Garage & Cellar
  {
    id: "bicycle",
    name: "Bicycle",
    category: "Garage & Cellar",
    volumeM3: 0.5,
  },
  {
    id: "lawn_mower",
    name: "Lawn mower",
    category: "Garage & Cellar",
    volumeM3: 0.46,
  },
  {
    id: "tool_chest",
    name: "Tool chest",
    category: "Garage & Cellar",
    volumeM3: 0.35,
  },
  {
    id: "shelves_garage",
    name: "Shelving unit (garage)",
    category: "Garage & Cellar",
    volumeM3: 0.9,
  },
  {
    id: "box_large",
    name: "Box (large)",
    category: "Garage & Cellar",
    volumeM3: 0.1,
  },
  {
    id: "box_medium",
    name: "Box (medium)",
    category: "Garage & Cellar",
    volumeM3: 0.07,
  },
  { id: "ladder", name: "Ladder", category: "Garage & Cellar", volumeM3: 0.3 },
  {
    id: "garden_set",
    name: "Garden furniture set",
    category: "Garage & Cellar",
    volumeM3: 1.2,
  },

  // Others
  { id: "suitcase", name: "Suitcase", category: "Others", volumeM3: 0.1 },
  { id: "mirror", name: "Mirror (large)", category: "Others", volumeM3: 0.1 },
  { id: "rug", name: "Rug", category: "Others", volumeM3: 0.15 },
  { id: "planter", name: "Planter / pot", category: "Others", volumeM3: 0.15 },
  {
    id: "artwork",
    name: "Artwork (framed)",
    category: "Others",
    volumeM3: 0.05,
  },
  {
    id: "piano_upright",
    name: "Piano (upright)",
    category: "Others",
    volumeM3: 1.5,
    surchargeEUR: 80,
  },
  {
    id: "treadmill",
    name: "Treadmill",
    category: "Others",
    volumeM3: 0.8,
    surchargeEUR: 20,
  },
  { id: "vacuum", name: "Vacuum cleaner", category: "Others", volumeM3: 0.12 },
];

export const CATEGORIES: Category[] = [
  "Living & Dining Room",
  "Kitchen & Appliances",
  "Bedroom(s) & Office",
  "Garage & Cellar",
  "Others",
];

