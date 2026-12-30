import { LOGO_MAX_EDGE, type ImageSize } from './logo';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

/** SVG code ready to be drawn at `size`. */
export interface SvgImage {
  readonly markup: string;
  readonly size: ImageSize;
}

/**
 * Checks SVG code typed or pasted by the user and gives it an explicit size,
 * because browsers draw an SVG without one at an arbitrary size or not at all.
 * Returns null when the code is not a single SVG element with known proportions.
 *
 * The code is parsed into a separate, inert document. The result is meant only
 * for an <img>, where scripts and external resources do not load; never insert
 * it into the page.
 */
export function readSvg(code: string): SvgImage | null {
  const parsed = new DOMParser().parseFromString(
    withNamespaces(code.trim()),
    'image/svg+xml'
  );

  const root = parsed.documentElement;

  if (
    root.localName !== 'svg' ||
    root.namespaceURI !== SVG_NAMESPACE ||
    parsed.querySelector('parsererror')
  ) {
    return null;
  }

  const viewBox = readViewBox(root);

  const proportions = viewBox ?? {
    width: readLength(root.getAttribute('width')),
    height: readLength(root.getAttribute('height')),
  };

  if (!(proportions.width > 0 && proportions.height > 0)) return null;

  if (!viewBox) {
    root.setAttribute(
      'viewBox',
      `0 0 ${proportions.width} ${proportions.height}`
    );
  }

  const size = scaleToEdge(proportions, LOGO_MAX_EDGE);
  root.setAttribute('width', String(size.width));
  root.setAttribute('height', String(size.height));

  return { markup: new XMLSerializer().serializeToString(root), size };
}

/**
 * SVG copied out of an HTML page usually has no namespace declarations, which
 * HTML does not need but a standalone image does.
 */
function withNamespaces(code: string): string {
  return code.replace(/<svg(?=[\s/>])[^>]*/, (tag) => {
    const svg = /\sxmlns\s*=/.test(tag) ? '' : ` xmlns="${SVG_NAMESPACE}"`;

    const xlink =
      code.includes('xlink:') && !/\sxmlns:xlink\s*=/.test(tag)
        ? ` xmlns:xlink="${XLINK_NAMESPACE}"`
        : '';

    return tag.replace('<svg', `<svg${svg}${xlink}`);
  });
}

function readViewBox(root: Element): ImageSize | null {
  const values = (root.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);

  if (values.length !== 4 || !values.every(Number.isFinite)) return null;

  const [, , width, height] = values;

  return width > 0 && height > 0 ? { width, height } : null;
}

/** A length in pixels; relative and other units give no usable size. */
function readLength(value: string | null): number {
  const match = /^\s*(\d*\.?\d+)(?:px)?\s*$/.exec(value ?? '');

  return match ? Number(match[1]) : 0;
}

/** Vector images scale up as well as down without losing quality. */
function scaleToEdge(size: ImageSize, edge: number): ImageSize {
  const scale = edge / Math.max(size.width, size.height);

  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}
