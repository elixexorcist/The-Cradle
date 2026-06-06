(function () {
  var bar = document.querySelector("[data-filter-bar]");
  var list = document.querySelector("[data-filter-list]");
  if (!bar || !list) return;

  var entries = Array.from(list.querySelectorAll(".filter-entry"));
  var total = entries.length;
  var searchInput = bar.querySelector("[data-filter-search]");
  var sortSelect = bar.querySelector("[data-filter-sort]");
  var countEl = bar.querySelector("[data-filter-count]");
  var clearBtn = bar.querySelector("[data-filter-clear]");
  var noResults = document.querySelector("[data-filter-no-results]");

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");
  }

  function getActiveFields() {
    var fields = {};
    bar.querySelectorAll(".filter-pill[aria-pressed='true']").forEach(function (pill) {
      var field = pill.getAttribute("data-filter-field");
      var value = pill.getAttribute("data-filter-value");
      if (!fields[field]) fields[field] = [];
      fields[field].push(value);
    });
    return fields;
  }

  function matchesFilters(entry, fields, query) {
    var fieldKeys = Object.keys(fields);
    for (var i = 0; i < fieldKeys.length; i++) {
      var field = fieldKeys[i];
      var selected = fields[field];
      var entryValue = entry.getAttribute("data-" + field) || "uncategorized";
      if (selected.indexOf(entryValue) === -1) return false;
    }

    if (query) {
      var haystack = entry.getAttribute("data-search-text") || "";
      if (haystack.indexOf(query) === -1) return false;
    }

    return true;
  }

  function compareEntries(a, b, sortKey) {
    switch (sortKey) {
      case "title-desc":
        return b.getAttribute("data-sort-title").localeCompare(a.getAttribute("data-sort-title"));
      case "order-asc":
        return (
          parseInt(a.getAttribute("data-order"), 10) -
          parseInt(b.getAttribute("data-order"), 10)
        );
      case "rarity-asc":
        return (
          parseInt(a.getAttribute("data-rarity-rank"), 10) -
          parseInt(b.getAttribute("data-rarity-rank"), 10)
        );
      case "rarity-desc":
        return (
          parseInt(b.getAttribute("data-rarity-rank"), 10) -
          parseInt(a.getAttribute("data-rarity-rank"), 10)
        );
      case "class-asc":
        return (a.getAttribute("data-class-name") || "").localeCompare(
          b.getAttribute("data-class-name") || ""
        );
      case "title-asc":
      default:
        return a.getAttribute("data-sort-title").localeCompare(b.getAttribute("data-sort-title"));
    }
  }

  function hasActiveState(fields, query) {
    if (query) return true;
    return Object.keys(fields).length > 0;
  }

  function syncUrl(fields, query, sortKey) {
    var params = new URLSearchParams();
    Object.keys(fields).forEach(function (field) {
      params.set(field, fields[field].join(","));
    });
    if (query) params.set("q", query);
    if (sortSelect) {
      var defaultSort = sortSelect.querySelector("option[selected]");
      var defaultValue = defaultSort ? defaultSort.value : sortSelect.value;
      if (sortKey && sortKey !== defaultValue) params.set("sort", sortKey);
    }

    var search = params.toString();
    var newUrl = window.location.pathname + (search ? "?" + search : "");
    window.history.replaceState(null, "", newUrl);
  }

  function applyFromUrl() {
    var params = new URLSearchParams(window.location.search);

    bar.querySelectorAll(".filter-pill").forEach(function (pill) {
      pill.setAttribute("aria-pressed", "false");
    });

    params.forEach(function (value, key) {
      if (key === "q" && searchInput) {
        searchInput.value = value;
        return;
      }
      if (key === "sort" && sortSelect) {
        sortSelect.value = value;
        return;
      }
      value.split(",").forEach(function (v) {
        var pill = bar.querySelector(
          '.filter-pill[data-filter-field="' + key + '"][data-filter-value="' + slugify(v) + '"]'
        );
        if (pill) pill.setAttribute("aria-pressed", "true");
      });
    });
  }

  function apply() {
    var fields = getActiveFields();
    var query = searchInput ? searchInput.value.toLowerCase().trim() : "";
    var sortKey = sortSelect ? sortSelect.value : "title-asc";

    var visible = entries.filter(function (entry) {
      return matchesFilters(entry, fields, query);
    });

    visible.sort(function (a, b) {
      return compareEntries(a, b, sortKey);
    });

    entries.forEach(function (entry) {
      entry.hidden = true;
    });
    visible.forEach(function (entry) {
      entry.hidden = false;
      list.appendChild(entry);
    });

    if (countEl) countEl.textContent = visible.length;
    if (noResults) noResults.hidden = visible.length > 0;
    if (clearBtn) clearBtn.hidden = !hasActiveState(fields, query);

    syncUrl(fields, query, sortKey);
  }

  bar.querySelectorAll(".filter-pill").forEach(function (pill) {
    pill.addEventListener("click", function () {
      var pressed = pill.getAttribute("aria-pressed") === "true";
      pill.setAttribute("aria-pressed", pressed ? "false" : "true");
      apply();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", apply);
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", apply);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      bar.querySelectorAll(".filter-pill").forEach(function (pill) {
        pill.setAttribute("aria-pressed", "false");
      });
      if (searchInput) searchInput.value = "";
      if (sortSelect) {
        var defaultOpt = sortSelect.querySelector("option[selected]");
        sortSelect.value = defaultOpt ? defaultOpt.value : sortSelect.options[0].value;
      }
      apply();
    });
  }

  applyFromUrl();
  apply();
})();
