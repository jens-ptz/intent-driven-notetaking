import { SaxesParser } from 'saxes';
import type { SvgRejectionReason } from '@notes/shared';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Drawing elements only. Anything else, animation included, is refused. */
const ALLOWED_ELEMENTS = new Set([
  'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc', 'style',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'textPath', 'image',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'clipPath', 'mask', 'marker',
  'filter',
]);

const ALLOWED_ATTRIBUTES = new Set([
  // core
  'id', 'class', 'style', 'lang', 'tabindex', 'role', 'version', 'baseProfile',
  // geometry and structure
  'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'dx', 'dy', 'fx', 'fy', 'fr',
  'width', 'height', 'points', 'viewBox', 'preserveAspectRatio', 'transform', 'rotate',
  'pathLength', 'textLength', 'lengthAdjust', 'startOffset', 'method', 'spacing', 'side',
  'href',
  // paint and presentation
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray',
  'stroke-dashoffset', 'opacity', 'color', 'display', 'visibility', 'overflow',
  'clip-path', 'clip-rule', 'clipPathUnits', 'mask', 'maskUnits', 'maskContentUnits',
  'filter', 'filterUnits', 'primitiveUnits', 'color-interpolation',
  'color-interpolation-filters', 'paint-order', 'vector-effect', 'shape-rendering',
  'text-rendering', 'image-rendering', 'mix-blend-mode', 'isolation', 'transform-origin',
  'transform-box', 'marker-start', 'marker-mid', 'marker-end', 'markerWidth', 'markerHeight',
  'markerUnits', 'refX', 'refY', 'orient',
  // text
  'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'font-stretch',
  'text-anchor', 'text-decoration', 'dominant-baseline', 'alignment-baseline',
  'baseline-shift', 'letter-spacing', 'word-spacing', 'writing-mode', 'direction',
  'unicode-bidi',
  // gradients and patterns
  'gradientUnits', 'gradientTransform', 'spreadMethod', 'offset', 'stop-color',
  'stop-opacity', 'patternUnits', 'patternContentUnits', 'patternTransform',
  // filter primitives
  'in', 'in2', 'result', 'mode', 'type', 'values', 'stdDeviation', 'edgeMode', 'operator',
  'k1', 'k2', 'k3', 'k4', 'radius', 'scale', 'xChannelSelector', 'yChannelSelector',
  'flood-color', 'flood-opacity', 'lighting-color', 'surfaceScale', 'diffuseConstant',
  'specularConstant', 'specularExponent', 'kernelUnitLength', 'kernelMatrix', 'order',
  'divisor', 'bias', 'targetX', 'targetY', 'preserveAlpha', 'baseFrequency', 'numOctaves',
  'seed', 'stitchTiles', 'azimuth', 'elevation', 'z', 'pointsAtX', 'pointsAtY', 'pointsAtZ',
  'limitingConeAngle', 'tableValues', 'slope', 'intercept', 'amplitude', 'exponent',
]);

const RASTER_DATA_URI = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]*$/i;

/** Thrown to stop parsing at the first violation. */
class Rejected extends Error {
  constructor(readonly reason: SvgRejectionReason) {
    super(reason);
  }
}

/** Whitespace and control characters are ignored by browsers when reading a URL scheme. */
function compact(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0020\u007f-\u009f]/g, '').toLowerCase();
}

/**
 * CSS in a `style` attribute, a `<style>` element or a presentation attribute:
 * it may reference only parts of the same file.
 */
function checkCss(css: string): void {
  // CSS escapes could spell a keyword this check would miss; a drawing never needs them.
  if (css.includes('\\')) {
    throw new Rejected('external reference');
  }
  const flat = compact(css);
  if (flat.includes('javascript:') || flat.includes('expression(')) {
    throw new Rejected('link');
  }
  if (flat.includes('@import')) {
    throw new Rejected('external reference');
  }
  for (const match of flat.matchAll(/url\(([^)]*)\)/g)) {
    const target = match[1]!.replace(/^['"]|['"]$/g, '');
    if (!target.startsWith('#')) {
      throw new Rejected('external reference');
    }
  }
}

function checkHref(element: string, value: string): void {
  const flat = compact(value);
  if (flat.startsWith('#')) {
    return;
  }
  if (element === 'image' && RASTER_DATA_URI.test(value.trim())) {
    return;
  }
  if (/^(?:javascript|vbscript|data):/.test(flat)) {
    throw new Rejected('link');
  }
  throw new Rejected('external reference');
}

/**
 * Checks that an SVG is a plain drawing and returns why it is not, or null
 * when it is. The file is never altered: it is accepted as given or refused.
 *
 * It is an allow-list, so it fails closed on anything it does not know. It is
 * also only the second line of defence: Assets are shown as images and served
 * with headers that forbid script execution, which holds whatever gets past
 * this check.
 */
export function validateSvg(source: string): SvgRejectionReason | null {
  const parser = new SaxesParser({ xmlns: true });
  let depth = 0;
  let styleDepth = 0;
  let styleText = '';

  parser.on('error', () => {
    throw new Rejected('malformed');
  });
  // Any DOCTYPE is refused: it is where entities are declared, and a drawing needs none.
  parser.on('doctype', () => {
    throw new Rejected('entity');
  });
  // e.g. <?xml-stylesheet href="..."?>, which pulls in another resource.
  parser.on('processinginstruction', () => {
    throw new Rejected('external reference');
  });
  parser.on('opentag', (tag) => {
    const local = tag.local;
    if (local === 'script') throw new Rejected('script');
    if (local === 'foreignObject') throw new Rejected('foreignObject');
    const isFilterPrimitive = /^fe[A-Z][A-Za-z]*$/.test(local);
    if (tag.uri !== SVG_NS || tag.prefix !== '' || !(ALLOWED_ELEMENTS.has(local) || isFilterPrimitive)) {
      throw new Rejected('unsupported element');
    }
    if (depth === 0 && local !== 'svg') {
      throw new Rejected('unsupported element');
    }
    depth += 1;
    if (local === 'style') styleDepth += 1;

    for (const attribute of Object.values(tag.attributes)) {
      const name = attribute.local;
      // Namespace declarations themselves are inert.
      if (attribute.prefix === 'xmlns' || (attribute.prefix === '' && name === 'xmlns')) {
        continue;
      }
      if (/^on/i.test(name)) throw new Rejected('event attribute');
      if (name === 'href') {
        // Plain or xlink:href; any other prefix is not a link this check understands.
        if (attribute.prefix !== '' && attribute.prefix !== 'xlink') {
          throw new Rejected('unsupported attribute');
        }
        checkHref(local, attribute.value);
        continue;
      }
      if (attribute.prefix === 'xml' && (name === 'space' || name === 'lang')) {
        continue;
      }
      const known =
        attribute.prefix === '' &&
        (ALLOWED_ATTRIBUTES.has(name) || name.startsWith('data-') || name.startsWith('aria-'));
      if (!known) throw new Rejected('unsupported attribute');
      checkCss(attribute.value);
    }
  });
  parser.on('closetag', (tag) => {
    depth -= 1;
    if (tag.local === 'style') {
      styleDepth -= 1;
      checkCss(styleText);
      styleText = '';
    }
  });
  const collectStyle = (text: string): void => {
    if (styleDepth > 0) styleText += text;
  };
  parser.on('text', collectStyle);
  parser.on('cdata', collectStyle);

  try {
    parser.write(source).close();
  } catch (error) {
    if (error instanceof Rejected) {
      return error.reason;
    }
    return 'malformed';
  }
  return null;
}
