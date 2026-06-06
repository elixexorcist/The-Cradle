export function slugify(title) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "untitled"
  );
}

export const PAGE_TYPES = [
  { id: "lore", label: "Lore", folder: "_lore" },
  { id: "item", label: "Item", folder: "_items" },
  { id: "class", label: "Class", folder: "_classes" },
  { id: "subclass", label: "Subclass", folder: "_subclasses" },
];

export function emptyForm(type) {
  return {
    type,
    title: "",
    slug: "",
    summary: "",
    tags: "",
    body: "",
    category: "npc",
    order: "",
    itemType: "wondrous",
    rarity: "uncommon",
    attunement: false,
    hitDie: "d8",
    primaryAbility: "",
    savingThrows: "",
    classSlug: "",
    className: "",
    subclassLevel: 3,
    overwrite: false,
  };
}

export function labelize(value) {
  return String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
