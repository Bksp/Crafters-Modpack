const status = document.querySelector("#data-status");
const coverageBody = document.querySelector("#coverage-body");
const modsBody = document.querySelector("#mods-body");
const jarsBody = document.querySelector("#jars-body");

function cell(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderCoverage(versions) {
  coverageBody.replaceChildren();
  for (const version of versions) {
    const row = document.createElement("tr");
    const gameCell = cell("td", "", "");
    gameCell.append(cell("b", version.minecraft, ""));
    row.append(gameCell);
    row.append(cell("td", `${version.found} / ${version.total}`, ""));
    row.append(cell("td", `${version.percent}%`, ""));
    coverageBody.append(row);
  }
}

function renderMods(mods, versions) {
  modsBody.replaceChildren();
  for (const mod of mods) {
    const row = document.createElement("tr");
    const nameCell = cell("td", "", "");
    nameCell.append(document.createTextNode(mod.name));
    const source = mod.modrinthSlug
      ? document.createElement("a")
      : cell("span", "No localizada", "no");
    if (mod.modrinthSlug) {
      source.href = `https://modrinth.com/mod/${encodeURIComponent(mod.modrinthSlug)}`;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = "Modrinth";
    }
    const sourceLine = document.createElement("div");
    sourceLine.className = "small";
    sourceLine.append(source);
    nameCell.append(sourceLine);
    row.append(nameCell);

    const installed = cell("td", "", "");
    installed.append(cell("code", mod.installed, ""));
    row.append(installed);

    for (const version of versions) {
      const release = mod.compatibility[version.minecraft];
      const versionCell = cell("td", "", release ? "yes" : "no");
      if (release) {
        if (release.url) {
          const link = document.createElement("a");
          link.href = release.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = release.version;
          versionCell.append(link);
        } else {
          versionCell.append(document.createTextNode(release.version));
        }
        const detail = cell("div", `${release.loader} · ${release.channel}`, "small");
        versionCell.append(detail);
      } else {
        versionCell.textContent = "No verificada";
      }
      row.append(versionCell);
    }
    modsBody.append(row);
  }
}

function renderJars(files) {
  jarsBody.replaceChildren();
  for (const file of files) {
    const row = document.createElement("tr");
    const fileCell = cell("td", "", "");
    fileCell.append(cell("code", file, ""));
    row.append(fileCell);
    jarsBody.append(row);
  }
}

async function loadReport() {
  try {
    const response = await fetch("./report-data.json");
    if (!response.ok) {
      throw new Error(`report-data.json respondió HTTP ${response.status}`);
    }
    const data = await response.json();
    renderCoverage(data.versions);
    renderMods(data.mods, data.versions);
    renderJars(data.additionalJars);
    status.textContent = "Tablas cargadas.";
  } catch (error) {
    status.textContent = `No se pudieron cargar las tablas: ${error.message}`;
    throw error;
  }
}

loadReport();
