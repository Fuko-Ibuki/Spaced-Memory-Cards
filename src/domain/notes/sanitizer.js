const HTML_TAGS = new Set('A ABBR B BLOCKQUOTE BR CAPTION CODE DD DEL DIV DL DT EM H1 H2 H3 H4 H5 H6 HR I IMG LI MARK OL P PRE S SMALL SPAN STRONG SUB SUP TABLE TBODY TD TFOOT TH THEAD TIME TR U UL'.split(' '));
const DROP_SUBTREE = new Set('SCRIPT STYLE NOSCRIPT IFRAME OBJECT EMBED FORM INPUT BUTTON TEXTAREA SELECT OPTION LINK META BASE'.split(' '));
const SVG_TAGS = new Set('SVG G PATH RECT CIRCLE ELLIPSE LINE POLYLINE POLYGON TEXT TSPAN DEFS LINEARGRADIENT RADIALGRADIENT STOP CLIPPATH MASK TITLE DESC'.split(' '));
const SVG_ATTRS = new Set('xmlns viewbox width height fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit fill-rule clip-rule d cx cy r rx ry x y x1 x2 y1 y2 points offset stop-color stop-opacity opacity preserveaspectratio role aria-label transform font-size font-family font-style font-weight text-anchor dominant-baseline color vector-effect display visibility'.split(' '));
const IMAGE_DATA = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z\d+/=]+$/i;

/** Apply the notes URL allowlist; image tracking pixels are opt-in and host-bound. */
export function safeNoteUrl(value, kind, { allowRemoteImages = false, allowedHosts = [], baseUrl = 'https://smc.invalid/' } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw || /[\u0000-\u001f\u007f]/.test(raw) || raw.startsWith('//') || raw.startsWith('\\')) return '';
  if (kind === 'img' && IMAGE_DATA.test(raw)) return raw;
  if (/^(?:#|\/|\.\.?\/|\?)/.test(raw) || !/^[a-z][a-z\d+.-]*:/i.test(raw)) return raw;
  let url;
  try { url = new URL(raw, baseUrl); } catch { return ''; }
  if (kind === 'a' && (url.protocol === 'https:' || url.protocol === 'mailto:')) return raw;
  if (kind !== 'img' || url.protocol !== 'https:' || !allowRemoteImages) return '';
  const hosts = new Set((Array.isArray(allowedHosts) ? allowedHosts : [])
    .map((host) => String(host).trim().toLowerCase()).filter(Boolean));
  return hosts.has(url.hostname.toLowerCase()) ? raw : '';
}

/** Recursively copy only allowed note markup into a fresh DOM fragment. */
export function sanitizeNoteFragment(source, { document = globalThis.document, NodeClass = globalThis.Node, allowRemoteImages = false, allowedHosts = [] } = {}) {
  if (!source || !document || !NodeClass) throw new TypeError('A source node and DOM implementation are required');
  const copy = (node, inSvg = false, inTableScroll = false) => {
    if (node.nodeType === NodeClass.TEXT_NODE) return document.createTextNode(node.nodeValue || '');
    if (node.nodeType !== NodeClass.ELEMENT_NODE) return document.createDocumentFragment();
    const tag = String(node.tagName || '').toUpperCase();
    if (DROP_SUBTREE.has(tag)) return document.createDocumentFragment();
    const svgNode = inSvg || tag === 'SVG';
    if (svgNode && !SVG_TAGS.has(tag)) return document.createDocumentFragment();
    const allowed = svgNode ? SVG_TAGS.has(tag) : HTML_TAGS.has(tag);
    if (!allowed) {
      const children = document.createDocumentFragment();
      for (const child of Array.from(node.childNodes || [])) children.appendChild(copy(child, inSvg, inTableScroll));
      return children;
    }
    const target = svgNode
      ? document.createElementNS('http://www.w3.org/2000/svg', tag.toLowerCase())
      : document.createElement(tag.toLowerCase());
    if (!svgNode && tag === 'A') {
      const href = safeNoteUrl(node.getAttribute('href'), 'a', { allowRemoteImages, allowedHosts });
      if (href) target.setAttribute('href', href);
      const title = node.getAttribute('title');
      if (title) target.setAttribute('title', title.slice(0, 200));
      target.setAttribute('rel', 'noopener noreferrer');
    } else if (!svgNode && tag === 'IMG') {
      const src = safeNoteUrl(node.getAttribute('src'), 'img', { allowRemoteImages, allowedHosts });
      if (!src) return document.createTextNode(node.getAttribute('alt') || '');
      target.setAttribute('src', src);
      target.setAttribute('alt', (node.getAttribute('alt') || '图片').slice(0, 200));
      target.setAttribute('loading', 'lazy');
      target.setAttribute('decoding', 'async');
    } else if (svgNode) {
      for (const attribute of Array.from(node.attributes || [])) {
        const name = attribute.name.toLowerCase();
        const value = String(attribute.value || '').slice(0, 4000);
        if (!SVG_ATTRS.has(name) || name.startsWith('on') || /url\s*\(/i.test(value) || /[\u0000-\u001f]/.test(value)) continue;
        target.setAttribute(name === 'viewbox' ? 'viewBox' : attribute.name, value);
      }
    } else if (tag === 'TD' || tag === 'TH') {
      for (const name of ['colspan', 'rowspan', 'scope']) {
        const value = node.getAttribute(name);
        if (value && (name === 'scope' ? /^(row|col|rowgroup|colgroup)$/i.test(value) : /^\d{1,2}$/.test(value))) target.setAttribute(name, value);
      }
    } else if (!svgNode && tag === 'DIV' && node.getAttribute('class') === 'table-scroll') {
      target.setAttribute('class', 'table-scroll');
      target.setAttribute('role', 'region');
      target.setAttribute('tabindex', '0');
    } else if (tag === 'TIME') {
      const datetime = node.getAttribute('datetime');
      if (datetime && /^[\w:+.TZ-]{1,80}$/.test(datetime)) target.setAttribute('datetime', datetime);
    }
    const tableScroll = inTableScroll || (!svgNode && tag === 'DIV' && node.getAttribute('class') === 'table-scroll');
    for (const child of Array.from(node.childNodes || [])) target.appendChild(copy(child, svgNode, tableScroll));
    if (!svgNode && tag === 'TABLE' && !inTableScroll) {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('tabindex', '0');
      wrapper.appendChild(target);
      return wrapper;
    }
    return target;
  };
  const result = document.createDocumentFragment();
  for (const child of Array.from(source.childNodes || [])) result.appendChild(copy(child));
  return result;
}

/** Serialize, reparse and sanitize a second time to reduce mutation-XSS risk. */
export function sanitizeNoteHtml(source, { document = globalThis.document, DOMParserClass = globalThis.DOMParser, NodeClass = globalThis.Node, allowRemoteImages = false, allowedHosts = [] } = {}) {
  if (!DOMParserClass) throw new TypeError('DOMParser is required');
  const options = { document, NodeClass, allowRemoteImages, allowedHosts };
  const first = document.createElement('div');
  first.appendChild(sanitizeNoteFragment(source, options));
  const reparsed = new DOMParserClass().parseFromString(first.innerHTML, 'text/html');
  const final = document.createElement('div');
  final.appendChild(sanitizeNoteFragment(reparsed.body, options));
  return final.innerHTML;
}
