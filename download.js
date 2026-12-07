// Fills the download buttons from each edition's manifest (latest-arm64.json, latest-x86_64.json: version, url, size, sha256, released).

const EDITIONS = {
  arm64: { name: "Apple Silicon", label: "Download for Apple Silicon", manifest: "latest-arm64.json" },
  x86_64: { name: "Intel Mac", label: "Download for Intel Mac", manifest: "latest-x86_64.json" },
};
const ARCHS = Object.keys(EDITIONS);

export function formatSize(bytes) {
  return bytes > 0 ? `${(bytes / 1_000_000).toFixed(1)} MB` : "";
}

const APPLE_RENDERER = /Apple (M|GPU)/;
const OTHER_RENDERER = /Intel|AMD|Radeon|NVIDIA/i;

/** Chrome/Edge's architecture hint ("arm", "x86"); "" when absent or refused. */
async function architectureHint(userAgentData) {
  try {
    return (await userAgentData?.getHighEntropyValues(["architecture"]))?.architecture ?? "";
  } catch {
    return "";
  }
}

function rendererOf(webglRenderer) {
  try {
    return webglRenderer?.() ?? "";
  } catch {
    return "";
  }
}

/**
 * "arm64", "x86_64" or "unknown". Safari and Firefox claim Intel on every Mac, so an Apple GPU
 * renderer outranks the architecture hint.
 */
export async function detectArch({ userAgentData, webglRenderer } = {}) {
  const hint = await architectureHint(userAgentData);
  const renderer = rendererOf(webglRenderer);
  if (APPLE_RENDERER.test(renderer) || hint === "arm") return "arm64";
  if (hint === "x86" || OTHER_RENDERER.test(renderer)) return "x86_64";
  return "unknown";
}

function browserRenderer() {
  const gl = document.createElement("canvas").getContext("webgl");
  const debug = gl?.getExtension("WEBGL_debug_renderer_info");
  return gl ? String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : "";
}

/** Before the first release of an edition: no manifest on the site. */
export function noReleaseView(arch) {
  return { label: `${EDITIONS[arch]?.name ?? "This"} build: no release yet`, meta: "", href: null, disabled: true };
}

/** A manifest could not be read (offline, server error). */
export function unavailableView() {
  return { label: "Download unavailable", meta: "Try again later or open the releases page.", href: null, disabled: true };
}

/** The button for an edition's manifest; a manifest without a version or an https url counts as no release. */
export function viewFor(manifest, arch) {
  if (!manifest || !manifest.version || typeof manifest.url !== "string" || !manifest.url.startsWith("https://")) {
    return noReleaseView(arch);
  }
  const meta = [`Version ${manifest.version}`, formatSize(manifest.size), manifest.released && `released ${manifest.released}`];
  return { label: EDITIONS[arch].label, meta: meta.filter(Boolean).join(" · "), href: manifest.url, disabled: false };
}

async function loadView(fetchFn, arch) {
  try {
    const response = await fetchFn(EDITIONS[arch].manifest, { cache: "no-cache" });
    if (response.status === 404) return noReleaseView(arch);
    if (!response.ok) return unavailableView();
    return viewFor(await response.json(), arch);
  } catch {
    return unavailableView();
  }
}

/** One view per edition; a failure on one never touches the other. */
export async function loadViews(fetchFn) {
  const views = await Promise.all(ARCHS.map((arch) => loadView(fetchFn, arch)));
  return Object.fromEntries(ARCHS.map((arch, i) => [arch, views[i]]));
}

/** getById is document.getElementById; the button is an anchor, so "disabled" is aria-disabled plus the design's is-disabled. */
export function applyView(getById, view, id) {
  const button = getById(id);
  getById(`${id}-label`).textContent = view.label;
  getById(`${id}-meta`).textContent = view.meta;
  if (view.disabled) {
    button.removeAttribute("href");
    button.setAttribute("aria-disabled", "true");
    button.setAttribute("tabindex", "-1");
    button.classList.add("is-disabled");
  } else {
    button.setAttribute("href", view.href);
    button.removeAttribute("aria-disabled");
    button.removeAttribute("tabindex");
    button.classList.remove("is-disabled");
  }
}

/** The visitor's edition is the main button (Apple Silicon when unknown); the other is the secondary link. */
export function applyViews(getById, arch, views) {
  const main = arch === "x86_64" ? "x86_64" : "arm64";
  applyView(getById, views[main], "download");
  applyView(getById, views[main === "arm64" ? "x86_64" : "arm64"], "download-other");
}

if (typeof document !== "undefined") {
  const byId = (id) => document.getElementById(id);
  Promise.all([
    detectArch({ userAgentData: navigator.userAgentData, webglRenderer: browserRenderer }),
    loadViews(fetch),
  ]).then(([arch, views]) => applyViews(byId, arch, views));
}
