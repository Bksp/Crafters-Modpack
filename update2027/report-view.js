const status = document.querySelector("#data-status");
const coverageBody = document.querySelector("#coverage-body");
const modsBody = document.querySelector("#mods-body");
const jarsBody = document.querySelector("#jars-body");

function cell(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function setSortValue(element, value) {
  element.dataset.sortValue = String(value ?? "");
  return element;
}

function compareValues(left, right) {
  const leftNumber = Number(left);
  const rightNumber = Number(right);
  if (left !== "" && right !== "" && Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
    return leftNumber - rightNumber;
  }
  return String(left).localeCompare(String(right), "es", { numeric: true, sensitivity: "base" });
}

function setupSortable(table) {
  for (const [index, header] of [...table.querySelectorAll("thead th")].entries()) {
    const label = header.textContent.trim();
    const button = cell("button", label, "glass-btn glass-sort-button sort-button");
    button.type = "button";
    button.addEventListener("click", () => {
      const direction = header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
      for (const otherHeader of table.querySelectorAll("thead th")) {
        otherHeader.removeAttribute("aria-sort");
      }
      header.setAttribute("aria-sort", direction);
      const multiplier = direction === "ascending" ? 1 : -1;
      const rows = [...table.tBodies[0].rows];
      rows.sort((left, right) => {
        const leftValue = left.cells[index].dataset.sortValue ?? left.cells[index].textContent.trim();
        const rightValue = right.cells[index].dataset.sortValue ?? right.cells[index].textContent.trim();
        return compareValues(leftValue, rightValue) * multiplier;
      });
      const fragment = document.createDocumentFragment();
      for (const row of rows) fragment.append(row);
      table.tBodies[0].append(fragment);
    });
    header.replaceChildren(button);
  }
}

function minecraftSortValue(version) {
  return version.split(".").map((part) => part.padStart(4, "0")).join(".");
}

function renderCoverage(versions) {
  coverageBody.replaceChildren();
  for (const version of versions) {
    const row = document.createElement("tr");
    row.dataset.search = version.minecraft.toLocaleLowerCase();
    const gameCell = setSortValue(cell("td", ""), minecraftSortValue(version.minecraft));
    gameCell.append(cell("b", version.minecraft));
    row.append(gameCell);
    row.append(setSortValue(cell("td", `${version.forgeFound} / ${version.total}`), version.forgeFound));
    row.append(setSortValue(cell("td", `${version.neoForgeFound} / ${version.total}`), version.neoForgeFound));
    row.append(setSortValue(cell("td", `${version.found} / ${version.total}`), version.found));
    row.append(setSortValue(cell("td", `${version.stableFound} / ${version.total}`), version.stableFound));
    row.append(setSortValue(cell("td", `${version.percent}%`), version.percent));
    coverageBody.append(row);
  }
  applySearchFilter("#coverage-filter", "#coverage-table", "#coverage-count", "versiones");
}

function renderModRow(mod, versions) {
  const row = document.createElement("tr");
  const sources = mod.sources || [];
  const compatibleVersions = versions
    .filter((version) => mod.compatibility[version.minecraft])
    .map((version) => version.minecraft);
  row.dataset.search = [
    mod.name,
    mod.installed,
    sources.map((source) => source.provider).join(" "),
    sources.length ? "rastreado" : "no rastreado",
    mod.notes,
  ].join(" ").toLocaleLowerCase();
  row.dataset.compatibleVersions = `|${compatibleVersions.join("|")}|`;
  row.dataset.trackingStatus = sources.length ? "tracked" : "untracked";

  const nameCell = setSortValue(cell("td", "", mod.notes ? "" : ""), mod.name);
  nameCell.append(document.createTextNode(mod.name));
  const sourceLine = document.createElement("div");
  sourceLine.className = "small";
  for (const [index, source] of sources.entries()) {
    if (index > 0) sourceLine.append(document.createTextNode(" · "));
    const link = cell("a", source.provider, "badge-glass source-badge");
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    sourceLine.append(link);
  }
  if (!sources.length) {
    sourceLine.append(cell("span", "No rastreado", "no"));
  }
  nameCell.append(sourceLine);
  if (mod.notes) nameCell.append(cell("div", mod.notes, "small"));
  row.append(nameCell);

  const installed = cell("td", "");
  installed.append(cell("code", mod.installed));
  row.append(setSortValue(installed, mod.installed));

  for (const version of versions) {
    const release = mod.compatibility[version.minecraft];
    const versionCell = setSortValue(
      cell("td", "", release ? "yes" : "no"),
      release ? `1${release.version}` : "0",
    );
    if (release) {
      if (release.url) {
        const link = cell("a", release.version, "table-file-link");
        link.href = release.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        versionCell.append(link);
      } else {
        versionCell.append(document.createTextNode(release.version));
      }
      const loaders = release.availableLoaders?.join(" / ") || release.loader;
      versionCell.append(cell("div", `${loaders} · ${release.channel}`, "small"));
      if (release.stableVersion && release.channel !== "release") {
        versionCell.append(cell("div", `Release: ${release.stableVersion}`, "small"));
      }
    } else {
      versionCell.textContent = sources.length
        ? "Sin archivo Forge/NeoForge"
        : "Fuente no localizada";
    }
    row.append(versionCell);
  }
  return row;
}

function updateModFilters(table, versions, recommendedMinecraft) {
  const search = document.querySelector("#mod-filter");
  const versionSelect = document.querySelector("#mod-version-filter");
  const availability = document.querySelector("#mod-compat-filter");
  const sourceFilter = document.querySelector("#mod-source-filter");
  const count = document.querySelector("#mod-count");
  versionSelect.replaceChildren(cell("option", "Todas"));
  versionSelect.options[0].value = "";
  for (const version of versions) {
    const option = cell("option", version.minecraft);
    option.value = version.minecraft;
    versionSelect.append(option);
  }
  versionSelect.value = versions.some((version) => version.minecraft === recommendedMinecraft)
    ? recommendedMinecraft
    : "";

  const apply = () => {
    const query = search.value.trim().toLocaleLowerCase();
    const selectedVersion = versionSelect.value;
    const selectedAvailability = availability.value;
    const selectedSource = sourceFilter.value;
    let visible = 0;
    for (const row of table.tBodies[0].rows) {
      const hasFile = selectedVersion
        ? row.dataset.compatibleVersions.includes(`|${selectedVersion}|`)
        : row.dataset.compatibleVersions !== "||";
      const matchesAvailability = selectedAvailability === "all" ||
        (selectedAvailability === "compatible" ? hasFile : !hasFile);
      const matchesSource = selectedSource === "all" ||
        row.dataset.trackingStatus === selectedSource;
      const matchesSearch = !query || row.dataset.search.includes(query);
      row.hidden = !(matchesAvailability && matchesSource && matchesSearch);
      if (!row.hidden) visible += 1;
    }
    count.textContent = `${visible} de ${table.tBodies[0].rows.length} mods`;
  };
  search.addEventListener("input", apply);
  versionSelect.addEventListener("change", apply);
  availability.addEventListener("change", apply);
  sourceFilter.addEventListener("change", apply);
  return apply;
}

function renderModsBatched(mods, versions, recommendedMinecraft) {
  const table = document.querySelector("#mods-table");
  const count = document.querySelector("#mod-count");
  modsBody.replaceChildren();
  const applyFilters = updateModFilters(table, versions, recommendedMinecraft);
  const chunkSize = 28;
  let index = 0;

  function renderChunk() {
    const fragment = document.createDocumentFragment();
    const end = Math.min(index + chunkSize, mods.length);
    for (; index < end; index += 1) {
      fragment.append(renderModRow(mods[index], versions));
    }
    modsBody.append(fragment);
    count.textContent = `Cargando matriz: ${index} de ${mods.length} mods…`;
    if (index < mods.length) {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(renderChunk, { timeout: 120 });
      } else {
        window.setTimeout(renderChunk, 0);
      }
      return;
    }
    applyFilters();
  }
  renderChunk();
}

function renderJars(files) {
  jarsBody.replaceChildren();
  for (const file of files) {
    const row = document.createElement("tr");
    row.dataset.search = file.toLocaleLowerCase();
    const fileCell = cell("td", "");
    fileCell.append(cell("code", file));
    row.append(setSortValue(fileCell, file));
    jarsBody.append(row);
  }
  applySearchFilter("#jar-filter", "#jars-table", "#jar-count", "archivos");
}

function applySearchFilter(inputSelector, tableSelector, countSelector, noun) {
  const input = document.querySelector(inputSelector);
  const table = document.querySelector(tableSelector);
  const count = document.querySelector(countSelector);
  if (!input || !table || !count) return;
  const apply = () => {
    const query = input.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const row of table.tBodies[0].rows) {
      row.hidden = Boolean(query) && !row.dataset.search.includes(query);
      if (!row.hidden) visible += 1;
    }
    count.textContent = `${visible} ${noun}`;
  };
  input.addEventListener("input", apply);
  apply();
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function renderChart(container, versions, series, title) {
  const maximum = Math.max(1, ...versions.map((version) => version.total));
  const labelWidth = 100;
  const barWidth = 520;
  const rowHeight = 48;
  const svg = svgElement("svg", {
    viewBox: `0 0 760 ${versions.length * rowHeight + 8}`,
    class: "chart-svg",
    role: "img",
    "aria-label": title,
  });
  const svgTitle = svgElement("title");
  svgTitle.textContent = title;
  svg.append(svgTitle);

  for (const [rowIndex, version] of versions.entries()) {
    const y = rowIndex * rowHeight + 5;
    const label = svgElement("text", { x: 0, y: y + 13, class: "chart-version" });
    label.textContent = version.minecraft;
    svg.append(label);
    for (const [seriesIndex, item] of series.entries()) {
      const barY = y + seriesIndex * 12;
      const track = svgElement("rect", {
        x: labelWidth,
        y: barY,
        width: barWidth,
        height: 8,
        rx: 4,
        class: "chart-track",
      });
      const value = Number(version[item.key] || 0);
      const bar = svgElement("rect", {
        x: labelWidth,
        y: barY,
        width: Math.max(value ? 1 : 0, (value / maximum) * barWidth),
        height: 8,
        rx: 4,
        fill: item.color,
      });
      const valueLabel = svgElement("text", {
        x: labelWidth + barWidth + 10,
        y: barY + 8,
        class: "chart-value",
      });
      valueLabel.textContent = String(value);
      svg.append(track, bar, valueLabel);
    }
  }

  const legend = document.createElement("div");
  legend.className = "chart-legend";
  for (const item of series) {
    const entry = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.className = "chart-swatch";
    swatch.style.setProperty("--swatch", item.color);
    entry.append(swatch, document.createTextNode(item.label));
    legend.append(entry);
  }
  container.replaceChildren(legend, svg);
}

function observeNearViewport(element, callback) {
  if (!("IntersectionObserver" in window)) {
    callback();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      callback();
    }
  }, { rootMargin: "500px 0px" });
  observer.observe(element);
}

async function loadReport() {
  try {
    const response = await fetch("./report-data.json");
    if (!response.ok) throw new Error(`report-data.json respondió HTTP ${response.status}`);
    const data = await response.json();
    const recommendation = data.recommendation;
    const recommendedVersion = data.versions.find(
      (version) => version.minecraft === recommendation.minecraft,
    );

    document.querySelector("#recommended-version").textContent = recommendation.minecraft;
    document.querySelector("#recommended-loader").textContent = `${recommendation.loader} recomendado`;
    document.querySelector("#compatible-count").textContent =
      `${recommendation.unionCount} / ${recommendedVersion.total}`;
    document.querySelector("#compatible-percent").textContent = `${recommendation.percent}%`;
    const coverageProgress = document.querySelector("#coverage-progress");
    coverageProgress.style.width = `${recommendation.percent}%`;
    coverageProgress.parentElement.setAttribute("aria-valuenow", recommendation.percent);
    document.querySelector("#unresolved-count").textContent = String(data.unresolvedSources);
    document.querySelector("#recommendation-title").textContent =
      `Máxima cobertura verificada: Minecraft ${recommendation.minecraft} + ${recommendation.loader}.`;
    document.querySelector("#recommendation-detail").textContent =
      `${recommendation.unionCount} de ${recommendedVersion.total} mods tienen archivo publicado para Forge o NeoForge; ` +
      `${recommendation.loader} llega a ${recommendation.loaderCount}, con ${recommendation.stableLoaderCount} ` +
      `con release estable. Forge alcanza ${recommendedVersion.forgeFound}; ` +
      `NeoForge alcanza ${recommendedVersion.neoForgeFound}.`;

    const coverageTable = document.querySelector("#coverage-table");
    const modsTable = document.querySelector("#mods-table");
    const jarsTable = document.querySelector("#jars-table");
    for (const table of [coverageTable, modsTable, jarsTable]) setupSortable(table);
    renderCoverage(data.versions);

    observeNearViewport(document.querySelector("#compat-chart").closest("figure"), () => {
      renderChart(document.querySelector("#compat-chart"), data.versions, [
        { key: "forgeFound", label: "Forge", color: "var(--series-forge)" },
        { key: "neoForgeFound", label: "NeoForge", color: "var(--series-neoforge)" },
        { key: "found", label: "Cualquiera", color: "var(--series-any)" },
      ], "Mods con archivo Forge, NeoForge o cualquiera, por versión de Minecraft");
    });
    observeNearViewport(document.querySelector("#stable-chart").closest("figure"), () => {
      renderChart(document.querySelector("#stable-chart"), data.versions, [
        { key: "stableForge", label: "Forge estable", color: "var(--series-forge)" },
        { key: "stableNeoForge", label: "NeoForge estable", color: "var(--series-neoforge)" },
      ], "Mods con archivos Forge y NeoForge estables, por versión de Minecraft");
    });
    observeNearViewport(document.querySelector("#mods-table"), () => {
      renderModsBatched(data.mods, data.versions, recommendation.minecraft);
    });
    observeNearViewport(document.querySelector("#jars-table"), () => renderJars(data.additionalJars));

    status.textContent =
      `Datos listos: ${data.mods.length - data.unresolvedSources} de ${data.mods.length} mods tienen fuente pública localizada.`;
  } catch (error) {
    status.textContent = `No se pudieron cargar los datos: ${error.message}`;
    console.error("Error al cargar el informe de compatibilidad", error);
  }
}

loadReport();
