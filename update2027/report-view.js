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
    row.append(cell("td", `${version.forgeFound} / ${version.total}`, ""));
    row.append(cell("td", `${version.neoForgeFound} / ${version.total}`, ""));
    row.append(cell("td", `${version.found} / ${version.total}`, ""));
    row.append(cell("td", `${version.stableFound} / ${version.total}`, ""));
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
    const sourceLine = document.createElement("div");
    sourceLine.className = "small";
    for (const [index, source] of (mod.sources || []).entries()) {
      if (index > 0) sourceLine.append(document.createTextNode(" · "));
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.provider;
      sourceLine.append(link);
    }
    if (!mod.sources?.length) {
      sourceLine.append(cell("span", "Fuente no localizada", "no"));
    }
    nameCell.append(sourceLine);
    if (mod.notes) {
      const note = cell("div", mod.notes, "small");
      nameCell.append(note);
    }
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
        const loaders = release.availableLoaders?.join(" / ") || release.loader;
        const detail = cell("div", `${loaders} · ${release.channel}`, "small");
        versionCell.append(detail);
        if (release.stableVersion && release.channel !== "release") {
          versionCell.append(cell("div", `Release: ${release.stableVersion}`, "small"));
        }
      } else {
        versionCell.textContent = mod.sources?.length
          ? "Sin archivo Forge/NeoForge"
          : "Fuente no localizada";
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
    const recommendation = data.recommendation;
    const recommendedVersion = data.versions.find(
      (version) => version.minecraft === recommendation.minecraft,
    );
    const forgeName = recommendation.minecraft === "1.21.1" ? "52.1.21" : "";
    const neoForgeName = recommendation.minecraft === "1.21.1" ? "21.1.268" : "";
    document.querySelector("#recommended-version").textContent = recommendation.minecraft;
    document.querySelector("#recommended-loader").textContent =
      `${recommendation.loader} ${recommendation.loader === "NeoForge" ? neoForgeName : forgeName} recomendado`;
    document.querySelector("#compatible-count").textContent =
      `${recommendation.unionCount} / ${recommendedVersion.total}`;
    document.querySelector("#compatible-percent").textContent = `${recommendation.percent}%`;
    document.querySelector("#unresolved-count").textContent = String(data.unresolvedSources);
    document.querySelector("#recommendation-title").textContent =
      `Máxima cobertura verificada: Minecraft ${recommendation.minecraft} + ${recommendation.loader}.`;
    const forgeCount = recommendedVersion.forgeFound;
    const neoForgeCount = recommendedVersion.neoForgeFound;
    document.querySelector("#recommendation-detail").textContent =
      `${recommendation.unionCount} de ${recommendedVersion.total} mods tienen archivo publicado para Forge o NeoForge; ` +
      `${recommendation.loader} llega a ${recommendation.loaderCount}, con ${recommendation.stableLoaderCount} ` +
      `con release estable. Forge alcanza ${forgeCount}; NeoForge alcanza ${neoForgeCount}.`;
    renderCoverage(data.versions);
    renderMods(data.mods, data.versions);
    renderJars(data.additionalJars);
    status.textContent =
      `Tablas cargadas: ${data.mods.length - data.unresolvedSources} de ${data.mods.length} mods tienen fuente pública localizada.`;
  } catch (error) {
    status.textContent = `No se pudieron cargar las tablas: ${error.message}`;
    throw error;
  }
}

loadReport();
