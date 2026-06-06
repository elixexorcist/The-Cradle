import { useEffect, useMemo, useState } from "react";
import { emptyForm, labelize, PAGE_TYPES, slugify } from "./lib/form.js";

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

function buildPreview(form) {
  const tags = form.tags
    ? `[${form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .join(", ")}]`
    : "[]";

  const slug = form.slug || slugify(form.title || "untitled");
  const order = form.order !== "" ? form.order : "(auto)";

  switch (form.type) {
    case "lore":
      return `---
title: "${form.title || ""}"
category: ${form.category}
tags: ${tags}
summary: "${form.summary || ""}"
order: ${order}
---

${form.body || "<!-- content -->"}`;

    case "item":
      return `---
title: "${form.title || ""}"
type: ${form.itemType}
rarity: ${form.rarity}
attunement: ${form.attunement}
tags: ${tags}
summary: "${form.summary || ""}"
---

${form.body || "<!-- content -->"}`;

    case "class":
      return `---
title: "${form.title || ""}"
hit_die: ${form.hitDie}
primary_ability: "${form.primaryAbility || ""}"
saving_throws: [${form.savingThrows || ""}]
tags: ${tags}
summary: "${form.summary || ""}"
---

${form.body || "<!-- content -->"}`;

    case "subclass":
      return `---
title: "${form.title || ""}"
class: "${form.className || ""}"
class_slug: ${form.classSlug || ""}
subclass_level: ${form.subclassLevel}
tags: ${tags}
summary: "${form.summary || ""}"
---

${form.body || "<!-- content -->"}`;

    default:
      return "";
  }
}

export default function App() {
  const [config, setConfig] = useState(null);
  const [form, setForm] = useState(emptyForm("lore"));
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then(setConfig)
      .catch(() => setError("Could not load wiki config."));
  }, []);

  useEffect(() => {
    if (form.type !== "lore" || !form.category) return;

    fetch(`/api/suggest-order?type=lore&category=${encodeURIComponent(form.category)}`)
      .then((res) => res.json())
      .then((data) => {
        setForm((current) => ({ ...current, order: String(data.order) }));
      })
      .catch(() => {});
  }, [form.type, form.category]);

  const preview = useMemo(() => buildPreview(form), [form]);
  const slug = form.slug || slugify(form.title || "");
  const activeType = PAGE_TYPES.find((type) => type.id === form.type);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setStatus(null);
  }

  function switchType(type) {
    setForm(emptyForm(type));
    setStatus(null);
    setError("");
  }

  function handleClassChange(slugValue) {
    const match = config?.classes?.find((entry) => entry.slug === slugValue);
    setForm((current) => ({
      ...current,
      classSlug: slugValue,
      className: match?.title || "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setStatus(null);

    try {
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create page.");

      setStatus(data);
      setForm((current) => ({
        ...emptyForm(current.type),
        category: current.category,
        order: current.order,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!config) {
    return (
      <div className="app-shell">
        <div className="loading">{error || "Loading page creator..."}</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">The Cradle Wiki</p>
          <h1>Page Creator</h1>
          <p className="subtitle">
            Create lore, items, classes, and subclasses with correct front matter and sort order.
          </p>
        </div>
      </header>

      <div className="app-layout">
        <aside className="type-nav">
          {PAGE_TYPES.map((type) => (
            <button
              key={type.id}
              type="button"
              className={form.type === type.id ? "type-btn active" : "type-btn"}
              onClick={() => switchType(type.id)}
            >
              <strong>{type.label}</strong>
              <span>{type.folder}</span>
            </button>
          ))}
        </aside>

        <main className="panel">
          <form className="page-form" onSubmit={handleSubmit}>
            <div className="panel-heading">
              <h2>New {activeType?.label} Page</h2>
              <p>
                Saved to <code>{activeType?.folder}/</code>
                {slug ? (
                  <>
                    {" "}
                    as <code>{slug}.md</code>
                  </>
                ) : null}
              </p>
            </div>

            <div className="form-grid">
              <Field label="Title" hint="Required. Used for display and default filename.">
                <input
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="Captain Vex"
                  required
                />
              </Field>

              <Field label="Slug" hint="Optional. Leave blank to generate from the title.">
                <input
                  value={form.slug}
                  onChange={(e) => updateField("slug", e.target.value)}
                  placeholder={slugify(form.title || "page-name")}
                />
              </Field>

              <Field label="Summary" hint="One-line description shown in lists and search.">
                <input
                  value={form.summary}
                  onChange={(e) => updateField("summary", e.target.value)}
                  placeholder="Harbor guard captain of the Westmarch docks"
                />
              </Field>

              <Field label="Tags" hint="Comma-separated. Used by search filters on the wiki.">
                <input
                  value={form.tags}
                  onChange={(e) => updateField("tags", e.target.value)}
                  placeholder="westmarch, harbor, npc"
                />
              </Field>

              {form.type === "lore" ? (
                <>
                  <Field label="Category">
                    <select
                      value={form.category}
                      onChange={(e) => updateField("category", e.target.value)}
                    >
                      {config.lore_categories.map((category) => (
                        <option key={category} value={category}>
                          {labelize(category)}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field
                    label="Sort order"
                    hint="Auto-suggested per category for Manual order sorting on the wiki."
                  >
                    <input
                      value={form.order}
                      onChange={(e) => updateField("order", e.target.value)}
                      type="number"
                      min="0"
                    />
                  </Field>
                </>
              ) : null}

              {form.type === "item" ? (
                <>
                  <Field label="Type">
                    <select
                      value={form.itemType}
                      onChange={(e) => updateField("itemType", e.target.value)}
                    >
                      {config.item_types.map((type) => (
                        <option key={type} value={type}>
                          {labelize(type)}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Rarity">
                    <select
                      value={form.rarity}
                      onChange={(e) => updateField("rarity", e.target.value)}
                    >
                      {config.item_rarities.map((rarity) => (
                        <option key={rarity} value={rarity}>
                          {labelize(rarity)}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      checked={form.attunement}
                      onChange={(e) => updateField("attunement", e.target.checked)}
                    />
                    <span>Requires attunement</span>
                  </label>
                </>
              ) : null}

              {form.type === "class" ? (
                <>
                  <Field label="Hit die">
                    <select
                      value={form.hitDie}
                      onChange={(e) => updateField("hitDie", e.target.value)}
                    >
                      {config.hit_dies.map((die) => (
                        <option key={die} value={die}>
                          {die}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Primary ability">
                    <input
                      value={form.primaryAbility}
                      onChange={(e) => updateField("primaryAbility", e.target.value)}
                      placeholder="Wisdom"
                      required
                    />
                  </Field>

                  <Field label="Saving throws" hint="Comma-separated ability names.">
                    <input
                      value={form.savingThrows}
                      onChange={(e) => updateField("savingThrows", e.target.value)}
                      placeholder="Wisdom, Charisma"
                    />
                  </Field>
                </>
              ) : null}

              {form.type === "subclass" ? (
                <>
                  <Field label="Parent class">
                    <select
                      value={form.classSlug}
                      onChange={(e) => handleClassChange(e.target.value)}
                      required
                    >
                      <option value="">Select a class</option>
                      {config.classes.map((entry) => (
                        <option key={entry.slug} value={entry.slug}>
                          {entry.title}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Granted at level">
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={form.subclassLevel}
                      onChange={(e) => updateField("subclassLevel", Number(e.target.value))}
                    />
                  </Field>
                </>
              ) : null}

              <Field label="Body" hint="Optional starter Markdown. Leave blank for a placeholder comment.">
                <textarea
                  value={form.body}
                  onChange={(e) => updateField("body", e.target.value)}
                  rows={8}
                  placeholder="Write Markdown content here..."
                />
              </Field>
            </div>

            <label className="checkbox-field overwrite-field">
              <input
                type="checkbox"
                checked={form.overwrite}
                onChange={(e) => updateField("overwrite", e.target.checked)}
              />
              <span>Overwrite if slug already exists</span>
            </label>

            {error ? <div className="message error">{error}</div> : null}
            {status ? (
              <div className="message success">
                Created <code>{status.path}</code> with sort order <strong>{status.order ?? "n/a"}</strong>.
                Wiki URL: <code>{status.url}</code>
              </div>
            ) : null}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Creating..." : "Create page"}
            </button>
          </form>
        </main>

        <aside className="panel preview-panel">
          <div className="panel-heading">
            <h2>Preview</h2>
            <p>Front matter and content that will be written to disk.</p>
          </div>
          <pre className="preview-block">{preview}</pre>
        </aside>
      </div>
    </div>
  );
}
