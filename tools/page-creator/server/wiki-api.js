import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "../../..");

const COLLECTIONS = {
  lore: "_lore",
  item: "_items",
  class: "_classes",
  subclass: "_subclasses",
};

const DEFAULTS = {
  lore_categories: ["npc", "character", "event", "location", "object", "faction"],
  item_types: ["weapon", "armor", "wondrous", "consumable", "tool", "other"],
  item_rarities: ["common", "uncommon", "rare", "very rare", "legendary", "artifact"],
  hit_dies: ["d6", "d8", "d10", "d12"],
};

const FILTERS_FILE = path.join(ROOT, "_data", "filters.yml");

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

function readFrontMatter(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  return yaml.load(match[1]) || {};
}

function loadFilterOptions() {
  const options = {
    lore_categories: [...DEFAULTS.lore_categories],
    item_types: [...DEFAULTS.item_types],
    item_rarities: [...DEFAULTS.item_rarities],
  };

  if (!fs.existsSync(FILTERS_FILE)) return options;

  const filters = yaml.load(fs.readFileSync(FILTERS_FILE, "utf8"));
  const loreOptions = filters?.lore?.filters?.find((f) => f.field === "category")?.options || [];
  const typeOptions = filters?.items?.filters?.find((f) => f.field === "type")?.options || [];
  const rarityOptions = filters?.items?.filters?.find((f) => f.field === "rarity")?.options || [];

  if (loreOptions.length) {
    options.lore_categories = loreOptions.map((o) => o.value);
  }
  if (typeOptions.length) {
    options.item_types = typeOptions.map((o) => o.value);
  }
  if (rarityOptions.length) {
    options.item_rarities = rarityOptions.map((o) =>
      o.value === "very-rare" ? "very rare" : o.value
    );
  }

  return options;
}

export function listClasses() {
  const dir = path.join(ROOT, COLLECTIONS.class);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const slug = name.replace(/\.md$/, "");
      const meta = readFrontMatter(path.join(dir, name));
      return {
        slug,
        title: meta.title || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

function listCollectionEntries(type) {
  const dir = path.join(ROOT, COLLECTIONS[type]);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const slug = name.replace(/\.md$/, "");
      const meta = readFrontMatter(path.join(dir, name));
      return { slug, ...meta };
    });
}

export function suggestOrder(type, category) {
  const entries = listCollectionEntries(type);
  const relevant =
    type === "lore" && category
      ? entries.filter((entry) => entry.category === category)
      : entries;

  const orders = relevant
    .map((entry) => Number.parseInt(entry.order, 10))
    .filter((value) => Number.isFinite(value));

  if (!orders.length) return 10;
  return Math.max(...orders) + 10;
}

export function getConfig() {
  const filters = loadFilterOptions();
  return {
    collections: Object.keys(COLLECTIONS),
    ...filters,
    hit_dies: DEFAULTS.hit_dies,
    classes: listClasses(),
  };
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ""));
}

function yamlList(values) {
  if (!values?.length) return "[]";
  return `[${values.join(", ")}]`;
}

function buildPageContent(type, data) {
  const tags = yamlList(data.tags);
  const summary = yamlString(data.summary || "");
  const body = data.body?.trim() ? `${data.body.trim()}\n` : defaultBody(type);

  switch (type) {
    case "lore":
      return `---
title: ${yamlString(data.title)}
category: ${data.category}
tags: ${tags}
summary: ${summary}
order: ${data.order}
---

${body}`;

    case "item":
      return `---
title: ${yamlString(data.title)}
type: ${data.itemType}
rarity: ${data.rarity}
attunement: ${data.attunement ? "true" : "false"}
tags: ${tags}
summary: ${summary}
---

${body}`;

    case "class":
      return `---
title: ${yamlString(data.title)}
hit_die: ${data.hitDie}
primary_ability: ${yamlString(data.primaryAbility)}
saving_throws: ${yamlList(data.savingThrows)}
tags: ${tags}
summary: ${summary}
---

${body}`;

    case "subclass":
      return `---
title: ${yamlString(data.title)}
class: ${yamlString(data.className)}
class_slug: ${data.classSlug}
subclass_level: ${data.subclassLevel}
tags: ${tags}
summary: ${summary}
---

${body}`;

    default:
      throw new Error(`Unknown page type: ${type}`);
  }
}

function defaultBody(type) {
  switch (type) {
    case "lore":
      return "<!-- Write lore content in Markdown below -->\n";
    case "item":
      return "<!-- Item description in Markdown below -->\n";
    case "class":
      return [
        "<!-- Class write-up in Markdown below -->",
        "",
        "<!-- ## Class Features -->",
        "<!-- ## Proficiencies -->",
        "<!-- ## Equipment -->",
        "",
      ].join("\n");
    case "subclass":
      return [
        "<!-- Subclass write-up in Markdown below -->",
        "",
        "<!-- ## Subclass Features -->",
        "",
      ].join("\n");
    default:
      return "";
  }
}

export function createPage(payload) {
  const type = payload.type;
  if (!COLLECTIONS[type]) {
    throw new Error("Invalid page type.");
  }

  const title = String(payload.title || "").trim();
  if (!title) {
    throw new Error("Title is required.");
  }

  const slug = slugify(payload.slug || title);
  const folder = path.join(ROOT, COLLECTIONS[type]);
  const filePath = path.join(folder, `${slug}.md`);

  if (fs.existsSync(filePath) && !payload.overwrite) {
    throw new Error(`A page with slug "${slug}" already exists.`);
  }

  const data = {
    ...payload,
    title,
    slug,
    tags: normalizeTags(payload.tags),
    order:
      payload.order !== "" && payload.order !== undefined && payload.order !== null
        ? Number(payload.order)
        : type === "lore"
          ? suggestOrder("lore", payload.category)
          : undefined,
    subclassLevel: payload.subclassLevel || 3,
    hitDie: payload.hitDie || "d8",
    itemType: payload.itemType || "wondrous",
    rarity: payload.rarity || "uncommon",
    attunement: Boolean(payload.attunement),
    savingThrows: normalizeTags(payload.savingThrows),
  };

  if (type === "lore" && !data.category) {
    throw new Error("Category is required for lore pages.");
  }
  if (type === "class" && !String(data.primaryAbility || "").trim()) {
    throw new Error("Primary ability is required for classes.");
  }
  if (type === "subclass") {
    if (!String(data.classSlug || "").trim()) {
      throw new Error("Parent class is required for subclasses.");
    }
    if (!String(data.className || "").trim()) {
      const match = listClasses().find((c) => c.slug === data.classSlug);
      data.className = match?.title || data.classSlug.replace(/-/g, " ");
    }
  }

  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(filePath, buildPageContent(type, data), "utf8");

  return {
    path: path.relative(ROOT, filePath).replace(/\\/g, "/"),
    slug,
    url: `/${COLLECTIONS[type].replace(/^_/, "")}/${slug}/`,
    order: data.order,
  };
}

function normalizeTags(value) {
  if (Array.isArray(value)) {
    return value.map((tag) => String(tag).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

export function wikiApiPlugin() {
  return {
    name: "cradle-wiki-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) {
          next();
          return;
        }

        res.setHeader("Content-Type", "application/json");

        try {
          if (req.method === "GET" && req.url === "/api/config") {
            res.end(JSON.stringify(getConfig()));
            return;
          }

          if (req.method === "GET" && req.url.startsWith("/api/suggest-order")) {
            const params = new URL(req.url, "http://localhost").searchParams;
            const type = params.get("type") || "lore";
            const category = params.get("category") || "";
            res.end(JSON.stringify({ order: suggestOrder(type, category) }));
            return;
          }

          if (req.method === "POST" && req.url === "/api/pages") {
            const body = await readJsonBody(req);
            const result = createPage(body);
            res.end(JSON.stringify(result));
            return;
          }

          res.statusCode = 404;
          res.end(JSON.stringify({ error: "Not found." }));
        } catch (error) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: error.message || "Request failed." }));
        }
      });
    },
  };
}
