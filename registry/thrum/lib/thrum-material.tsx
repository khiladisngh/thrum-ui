"use client";

/**
 * The glass materials. The look itself is CSS that this item adds to the project's stylesheet:
 * it acts on every element marked `data-surface`, inside any element that carries
 * `data-material="frosted"` or `data-material="liquid"` (usually `<html>`).
 *
 * Root CSS variables tune the glass live without rebuilding optical maps:
 * - `--thrum-glass-transparency` (0% solid to 100% clear)
 * - `--thrum-glass-fog` (interior blur radius in px)
 * - `--thrum-glass-refraction` (0% to 100%, scales bezel displacement)
 * - `--thrum-glass-glare` (0% to 100%, scales specular rim light and caustic bloom)
 *
 * This file adds the one thing CSS cannot: the refracting bezel lens of liquid glass. For every
 * visible surface it builds a compact 2-primitive SVG displacement filter (`feImage` +
 * `feDisplacementMap`), while CSS handles native GPU blur, tint, Fresnel sheen, and pointer-reactive
 * caustic bloom. The optics are in `thrum-lens`.
 */

import { useEffect, useRef } from "react";

import { lensMap } from "@/registry/thrum/lib/thrum-lens";

export type Material = "solid" | "frosted" | "liquid";

/** The order a material switch cycles through. */
export const MATERIALS: readonly Material[] = ["solid", "frosted", "liquid"];

/**
 * Only Chromium can use an SVG filter as a backdrop. The other engines accept the CSS and draw nothing,
 * so this asks for the engine, not the feature. Without it liquid glass is a clear glass with a lit edge.
 */
export function canRefract(): boolean {
  return typeof navigator !== "undefined" && /Chrome\/\d/.test(navigator.userAgent);
}

const SVG = "http://www.w3.org/2000/svg";
const SURFACES = "[data-surface]";
const LIQUID_SELECTOR = '[data-material="liquid"]';
/** Visitors who ask for less get solid surfaces from the stylesheet, so they get no lens either. */
const PLAIN = "(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)";
/** Surfaces larger than this area cap (full-viewport overlays) fall back to CSS glass without a lens pass. */
const MAX_AREA = 800_000;
/** Cap on distinct cached SVG lens filters active at once on a page. */
const MAX_LENSES = 24;
/** Default refraction percentage when the root stylesheet sets no override. */
const DEFAULT_REFRACTION_PCT = 65;
/** Debounce delay (ms) before rebuilding optical PNGs while dragging `--radius`. */
const RADIUS_DEBOUNCE_MS = 150;
/** Viewport margin for pre-mounting lenses just before surfaces scroll into view. */
const VIEWPORT_MARGIN = "120px 0px";
/** Frame delta threshold (ms) and settle window (ms) for low-GPU scroll-suspend fallback. */
const SLOW_FRAME_MS = 28;
const SCROLL_SETTLE_MS = 120;

function readRefraction(): number {
  const raw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--thrum-glass-refraction").trim());
  const pct = Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : DEFAULT_REFRACTION_PCT;
  return (pct / 100) * 1.5;
}

function node(name: string, attributes: Record<string, string | number>, parent: SVGElement): SVGElement {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  parent.appendChild(element);
  return element;
}

/**
 * Builds a minimal 2-primitive SVG displacement filter (`feImage` + `feDisplacementMap`) for one
 * surface shape. Native GPU blur, saturation, tint, and specular lighting run in CSS so compositing
 * stays locked at 60fps.
 */
function buildLens(
  host: SVGSVGElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  id: string,
  width: number,
  height: number,
  radius: number,
  refraction: number,
): { filter: SVGElement; disp: SVGElement; scale: number } {
  const map = lensMap(width, height, radius, undefined, { light: false });
  canvas.width = map.dataWidth;
  canvas.height = map.dataHeight;
  ctx.putImageData(new ImageData(map.data as Uint8ClampedArray<ArrayBuffer>, map.dataWidth, map.dataHeight), 0, 0);
  const href = canvas.toDataURL("image/png");

  const box = { x: 0, y: 0, width, height };
  const filter = node("filter", { id, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...box }, host);
  node("feImage", { href, preserveAspectRatio: "none", result: "map", ...box }, filter);
  const disp = node(
    "feDisplacementMap",
    {
      in: "SourceGraphic",
      in2: "map",
      scale: map.scale * refraction,
      xChannelSelector: "R",
      yChannelSelector: "G",
      "data-role": "disp",
      "data-share": 1,
    },
    filter,
  );

  return { filter, disp, scale: map.scale };
}

/** Resolves the owning liquid glass sheet for pointer caustic tracking (respecting glass-on-glass nesting). */
function resolveCausticSurface(target: Element): HTMLElement | null {
  const initial = target.closest<HTMLElement>(SURFACES);
  if (!initial || initial.dataset.surface === "accent") return null;
  if (initial.closest(LIQUID_SELECTOR) === null) return null;
  let surface: HTMLElement = initial;
  while (surface.dataset.surface !== "floating") {
    const parent: HTMLElement | null = surface.parentElement?.closest<HTMLElement>(SURFACES) ?? null;
    if (!parent || parent.closest(LIQUID_SELECTOR) === null) break;
    surface = parent;
  }
  return surface.dataset.surface === "accent" ? null : surface;
}

/** Keeps every visible surface under liquid glass fitted with a lens of its own shape. Returns the undo. */
function watchLenses(host: SVGSVGElement): () => void {
  const lenses = new Map<string, { filter: SVGElement; disp: SVGElement; scale: number; users: number }>();
  const fitted = new Map<Element, string>();
  const watched = new Set<Element>();
  const visible = new Set<Element>();

  const plain = window.matchMedia(PLAIN);
  const hoverCapable = window.matchMedia("(hover: hover)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  let active = false;
  let causticsBound = false;
  let refraction = readRefraction();
  let paramFrame = 0;
  let radiusTimer = 0;
  let lastMaterial = document.documentElement.dataset.material;
  let lastRadius = document.documentElement.style.getPropertyValue("--radius");

  // Adaptive low-GPU scroll-suspend state.
  let scrollEndTimer = 0;
  let scrollProbeRaf = 0;
  let scrolling = false;
  let lastFrameTime = 0;
  let slowFrames = 0;

  // Pointer-reactive caustic bloom state.
  let causticEl: HTMLElement | null = null;
  let pointerRaf = 0;
  let pendingPointer: { target: EventTarget | null; x: number; y: number } | null = null;

  const hasLiquid = (): boolean =>
    document.documentElement.dataset.material === "liquid" || document.body.querySelector(LIQUID_SELECTOR) !== null;

  const clearCaustic = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.removeProperty("--thrum-mx");
    el.style.removeProperty("--thrum-my");
  };

  const resetScrollSuspend = () => {
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = 0;
    if (scrollProbeRaf) {
      cancelAnimationFrame(scrollProbeRaf);
      scrollProbeRaf = 0;
    }
    scrolling = false;
    lastFrameTime = 0;
    slowFrames = 0;
    delete document.documentElement.dataset.lensScroll;
  };

  const probeScroll = (now: number) => {
    scrollProbeRaf = 0;
    if (!scrolling || !active) return;
    if (lastFrameTime > 0) {
      if (now - lastFrameTime > SLOW_FRAME_MS) {
        slowFrames++;
        if (slowFrames >= 2) {
          document.documentElement.dataset.lensScroll = "";
          return;
        }
      } else {
        slowFrames = 0;
      }
    }
    lastFrameTime = now;
    scrollProbeRaf = requestAnimationFrame(probeScroll);
  };

  const onScroll = () => {
    if (!active) return;
    if (lenses.size === 0 && document.documentElement.dataset.lensScroll === undefined) return;
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = window.setTimeout(resetScrollSuspend, SCROLL_SETTLE_MS);
    if (!scrolling) {
      scrolling = true;
      slowFrames = 0;
      lastFrameTime = 0;
      scrollProbeRaf = requestAnimationFrame(probeScroll);
    }
  };

  const flushPointer = () => {
    pointerRaf = 0;
    const nextEvent = pendingPointer;
    pendingPointer = null;
    if (!nextEvent || !(nextEvent.target instanceof Element)) {
      clearCaustic(causticEl);
      causticEl = null;
      return;
    }

    const next = resolveCausticSurface(nextEvent.target);
    if (causticEl && causticEl !== next) clearCaustic(causticEl);
    causticEl = next;
    if (!next) return;

    const rect = next.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const mx = Math.min(100, Math.max(0, ((nextEvent.x - rect.left) / rect.width) * 100));
    const my = Math.min(100, Math.max(0, ((nextEvent.y - rect.top) / rect.height) * 100));
    next.style.setProperty("--thrum-mx", `${mx.toFixed(1)}%`);
    next.style.setProperty("--thrum-my", `${my.toFixed(1)}%`);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    pendingPointer = { target: event.target, x: event.clientX, y: event.clientY };
    if (!pointerRaf) pointerRaf = requestAnimationFrame(flushPointer);
  };

  const onPointerOut = (event: PointerEvent) => {
    if (!causticEl) return;
    const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (!related || !causticEl.contains(related)) {
      clearCaustic(causticEl);
      causticEl = null;
    }
  };

  const syncCaustics = () => {
    const shouldBind =
      active &&
      hoverCapable.matches &&
      !reducedMotion.matches &&
      document.documentElement.dataset.motion !== "reduced";
    if (shouldBind === causticsBound) return;
    causticsBound = shouldBind;
    if (shouldBind) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerout", onPointerOut, { passive: true });
    } else {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      if (pointerRaf) {
        cancelAnimationFrame(pointerRaf);
        pointerRaf = 0;
      }
      pendingPointer = null;
      clearCaustic(causticEl);
      causticEl = null;
    }
  };

  const syncParams = () => {
    paramFrame = 0;
    const nextRefraction = readRefraction();
    if (nextRefraction === refraction) return;
    refraction = nextRefraction;
    if (lenses.size === 0) return;
    lenses.forEach((lens) => {
      lens.disp.setAttribute("scale", String(lens.scale * refraction));
    });
  };

  const scheduleSync = () => {
    if (!active || paramFrame) return;
    paramFrame = requestAnimationFrame(syncParams);
  };

  const release = (surface: Element) => {
    const key = fitted.get(surface);
    if (!key) return;
    fitted.delete(surface);
    if (surface instanceof HTMLElement) {
      surface.style.removeProperty("--thrum-lens");
      delete surface.dataset.lens;
    }
    const lens = lenses.get(key);
    if (lens && --lens.users === 0) {
      lens.filter.remove();
      lenses.delete(key);
    }
  };

  const fit = (surface: Element) => {
    if (!(surface instanceof HTMLElement) || !ctx) return;
    // Cheap connectivity, attribute, and viewport gates before reading layout geometry.
    if (
      !active ||
      !surface.isConnected ||
      plain.matches ||
      !visible.has(surface) ||
      surface.dataset.surface === "accent" ||
      (surface.dataset.surface !== "floating" && surface.parentElement?.closest(SURFACES) != null) ||
      surface.closest('[data-thrum-lens="off"]') !== null ||
      surface.closest(LIQUID_SELECTOR) === null
    ) {
      return release(surface);
    }

    const width = surface.offsetWidth;
    const height = surface.offsetHeight;
    if (Math.min(width, height) < 24 || width * height > MAX_AREA) {
      return release(surface);
    }

    const corner = getComputedStyle(surface).borderTopLeftRadius;
    const size = parseFloat(corner) || 0;
    const radius = Math.round(Math.min(corner.endsWith("%") ? (Math.min(width, height) * size) / 100 : size, width / 2, height / 2));
    const key = `${width}x${height}r${radius}`;
    if (fitted.get(surface) === key) return;
    release(surface);

    if (!lenses.has(key) && lenses.size >= MAX_LENSES) return;
    const id = `thrum-lens-${key}`;
    let lens = lenses.get(key);
    if (!lens) {
      const built = buildLens(host, canvas, ctx, id, width, height, radius, refraction);
      lens = { ...built, users: 0 };
      lenses.set(key, lens);
    }
    lens.users++;
    fitted.set(surface, key);
    surface.style.setProperty("--thrum-lens", `url(#${id})`);
    surface.dataset.lens = "";
  };

  const sizes = new ResizeObserver((entries) => {
    for (const entry of entries) fit(entry.target);
  });

  const visibility =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            const entering: Element[] = [];
            // Release off-screen lenses first so freed MAX_LENSES slots are immediately available.
            for (const entry of entries) {
              if (entry.isIntersecting) {
                visible.add(entry.target);
                entering.push(entry.target);
              } else {
                visible.delete(entry.target);
                release(entry.target);
              }
            }
            for (const target of entering) fit(target);
          },
          { rootMargin: VIEWPORT_MARGIN },
        )
      : null;

  const scan = (records?: MutationRecord[]) => {
    if (!active) return;
    if (records && records.every((r) => host.contains(r.target))) return;

    let attrChanged = false;
    let materialMutated = false;
    if (records) {
      for (const r of records) {
        if (r.type === "attributes") {
          attrChanged = true;
          if (r.attributeName === "data-material") materialMutated = true;
        }
      }
    }

    if (materialMutated && !hasLiquid()) {
      deactivate();
      return;
    }

    for (const surface of watched) {
      if (surface.isConnected && surface.matches(SURFACES)) continue;
      watched.delete(surface);
      visible.delete(surface);
      sizes.unobserve(surface);
      visibility?.unobserve(surface);
      release(surface);
    }

    for (const surface of document.querySelectorAll(SURFACES)) {
      if (watched.has(surface)) continue;
      watched.add(surface);
      if (visibility) visibility.observe(surface);
      else visible.add(surface);
      sizes.observe(surface);
    }

    if (attrChanged) watched.forEach(fit);
  };

  const page = new MutationObserver(scan);

  const activate = () => {
    if (active) return;
    active = true;
    refraction = readRefraction();
    page.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-surface", "data-thrum-lens", "data-material"],
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    syncCaustics();
    scan();
  };

  const deactivate = () => {
    if (!active) return;
    active = false;
    if (paramFrame) {
      cancelAnimationFrame(paramFrame);
      paramFrame = 0;
    }
    window.clearTimeout(radiusTimer);
    radiusTimer = 0;
    page.disconnect();
    sizes.disconnect();
    visibility?.disconnect();
    window.removeEventListener("scroll", onScroll);
    resetScrollSuspend();
    syncCaustics();
    watched.clear();
    visible.clear();
    [...fitted.keys()].forEach(release);
  };

  const refit = () => {
    if (!active) return;
    refraction = readRefraction();
    watched.forEach(fit);
  };

  const onRootMutation = (records: MutationRecord[]) => {
    const curMaterial = document.documentElement.dataset.material;
    const curRadius = document.documentElement.style.getPropertyValue("--radius");
    const classChanged = records.some((r) => r.attributeName === "class");
    const motionChanged = records.some((r) => r.attributeName === "data-motion");
    const materialChanged = curMaterial !== lastMaterial;
    const radiusChanged = curRadius !== lastRadius;
    lastMaterial = curMaterial;
    lastRadius = curRadius;

    if (motionChanged) syncCaustics();

    if (materialChanged) {
      if (hasLiquid()) {
        if (!active) activate();
        else {
          window.clearTimeout(radiusTimer);
          refit();
        }
      } else {
        deactivate();
      }
      return;
    }

    if (!active) return;

    // Diff refraction in the next frame; Transparency, Fog, and Glare changes perform zero SVG writes.
    scheduleSync();

    if (classChanged) {
      window.clearTimeout(radiusTimer);
      refit();
    } else if (radiusChanged) {
      window.clearTimeout(radiusTimer);
      radiusTimer = window.setTimeout(refit, RADIUS_DEBOUNCE_MS);
    }
  };

  const root = new MutationObserver(onRootMutation);
  root.observe(document.documentElement, { attributes: true, attributeFilter: ["data-material", "style", "class", "data-motion"] });
  plain.addEventListener("change", refit);
  hoverCapable.addEventListener("change", syncCaustics);
  reducedMotion.addEventListener("change", syncCaustics);

  if (hasLiquid()) activate();

  return () => {
    deactivate();
    root.disconnect();
    plain.removeEventListener("change", refit);
    hoverCapable.removeEventListener("change", syncCaustics);
    reducedMotion.removeEventListener("change", syncCaustics);
  };
}

/**
 * Render once, anywhere in the page. It draws nothing itself: it holds the lenses that liquid surfaces look through,
 * and marks the page with `data-refraction` where the browser can use them.
 */
export function MaterialFilter() {
  const host = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!canRefract() || !host.current) return;
    document.documentElement.dataset.refraction = "";
    return watchLenses(host.current);
  }, []);
  return <svg ref={host} width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }} />;
}
