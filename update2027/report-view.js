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

function pieSectorPath(center, radius, startAngle, endAngle) {
  const radians = (angle) => ((angle - 90) * Math.PI) / 180;
  const start = {
    x: center + radius * Math.cos(radians(startAngle)),
    y: center + radius * Math.sin(radians(startAngle)),
  };
  const end = {
    x: center + radius * Math.cos(radians(endAngle)),
    y: center + radius * Math.sin(radians(endAngle)),
  };
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${center} ${center} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function renderPieChart(container, segments, title) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const center = 110;
  const radius = 96;
  const svg = svgElement("svg", {
    viewBox: "0 0 220 220",
    class: "chart-svg",
    role: "img",
    "aria-label": title,
  });
  const svgTitle = svgElement("title");
  svgTitle.textContent = title;
  svg.append(svgTitle);
  const svgDescription = svgElement("desc");
  svgDescription.textContent = segments
    .map((segment) => `${segment.label}: ${segment.value} de ${total}`)
    .join(". ");
  svg.append(svgDescription);

  if (total > 0) {
    if (segments.filter((segment) => segment.value > 0).length === 1) {
      const segment = segments.find((item) => item.value > 0);
      svg.append(svgElement("circle", {
        cx: center,
        cy: center,
        r: radius,
        fill: segment.color,
      }));
    } else {
      let angle = 0;
      for (const segment of segments) {
        if (segment.value <= 0) continue;
        const nextAngle = angle + (segment.value / total) * 360;
        const slice = svgElement("path", {
          d: pieSectorPath(center, radius, angle, nextAngle),
          fill: segment.color,
          stroke: "var(--gk-bg)",
          "stroke-width": 2,
        });
        const sliceTitle = svgElement("title");
        sliceTitle.textContent = `${segment.label}: ${segment.value} (${((segment.value / total) * 100).toFixed(1)}%)`;
        slice.append(sliceTitle);
        svg.append(slice);
        angle = nextAngle;
      }
    }
  }

  const legend = document.createElement("div");
  legend.className = "pie-legend";
  for (const segment of segments) {
    const entry = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.className = "pie-swatch";
    swatch.style.setProperty("--swatch", segment.color);
    const percent = total ? ((segment.value / total) * 100).toFixed(1) : "0.0";
    entry.append(swatch, document.createTextNode(`${segment.label}: ${segment.value} (${percent}%)`));
    legend.append(entry);
  }
  container.replaceChildren(svg, legend);
}

function compatibilitySegments(version) {
  const both = Math.max(0, version.forgeFound + version.neoForgeFound - version.found);
  return [
    { label: "Forge solo", value: version.forgeFound - both, color: "var(--series-forge)" },
    { label: "NeoForge solo", value: version.neoForgeFound - both, color: "var(--series-neoforge)" },
    { label: "Ambos loaders", value: both, color: "var(--series-any)" },
    { label: "Sin archivo", value: version.total - version.found, color: "var(--mc-dirt)" },
  ];
}

function releaseSegments(version) {
  return [
    { label: "Release estable", value: version.stableFound, color: "var(--series-forge)" },
    { label: "Solo vista previa", value: version.previewOnly, color: "var(--gk-warning)" },
    { label: "Sin archivo", value: version.total - version.found, color: "var(--mc-stone)" },
  ];
}

function renderVersionCharts(version) {
  const card = document.createElement("article");
  card.className = "version-chart-card";
  card.append(cell("h3", `Minecraft ${version.minecraft}`, "version-chart-title"));

  const charts = document.createElement("div");
  charts.className = "version-pies";
  const definitions = [
    {
      label: "Cobertura por loader",
      segments: compatibilitySegments(version),
      title: `Cobertura por loader para Minecraft ${version.minecraft}`,
    },
    {
      label: "Estado de los archivos",
      segments: releaseSegments(version),
      title: `Estado de archivos para Minecraft ${version.minecraft}`,
    },
  ];

  for (const definition of definitions) {
    const figure = document.createElement("figure");
    figure.className = "pie-mini";
    figure.append(cell("figcaption", definition.label));
    const chart = document.createElement("div");
    chart.className = "pie-chart";
    renderPieChart(chart, definition.segments, definition.title);
    figure.append(chart);
    charts.append(figure);
  }

  card.append(charts);
  return card;
}

function renderAllCharts(versions) {
  const dashboard = document.querySelector("#pie-dashboard");
  const fragment = document.createDocumentFragment();
  for (const version of versions) {
    fragment.append(renderVersionCharts(version));
  }
  dashboard.replaceChildren(fragment);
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

    observeNearViewport(document.querySelector("#charts-section"), () => {
      renderAllCharts(data.versions);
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
