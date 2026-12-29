// Automatic clearance for the iPhone Duo's physical top-right status pill.
// Keep this query in sync with the matching media query in sakina.css.
export const DUO_QUERY = '(orientation: portrait) and (min-aspect-ratio: 3/5) and (max-aspect-ratio: 4/5) and (min-width: 400px) and (max-width: 650px)';

const CONTROL = 'input,select,textarea,button,img,canvas,iframe,.map';
const CARD = '.card,.fcard,.ccard,.ayah,.row,.mrc-row,.datecard,.mushaf,article,fieldset,details,table,a,button,input,select,textarea,img,canvas,iframe,.map';
const SPECIAL = '.ph-hero,.pcard,.htop';
const SKIP = 'script,style,link,template,br,hr';
const PROPS = ['--duo-clear-pr', '--duo-clear-mr', '--duo-clear-max'];
const isMultiColumnGrid = (el, cs) => {
  // Prayer Times rows use a grid for the columns of a single full-width row.
  if (el.closest('.ptimes,.ph-list,.ph-hero,.pcard')) return false;
  if (cs.display !== 'grid' && cs.display !== 'inline-grid') return false;
  const columns = (cs.gridTemplateColumns || '').replace(/\[[^\]]*\]/g, '').trim().split(/\s+/).filter(Boolean);
  if (columns.length > 1) return true;
  return (cs.gridAutoFlow || '').startsWith('column') && el.children.length > 1;
};

const isReader = () => /^#\/(surah|juz|mushaf)(\/|$)/.test(location.hash);

export function startDuoLayout() {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  const mq = window.matchMedia(DUO_QUERY);
  const app = document.getElementById('app');
  if (!app) return;
  const applied = new Map();
  let active = false;
  let observer = null;
  let queued = false;
  let scrollFrame = 0;

  const restore = (el, saved) => {
    el.classList.remove('duo-clear', 'duo-clear-control', 'duo-clear-inline');
    for (const name of PROPS) {
      if (saved.props[name]) el.style.setProperty(name, saved.props[name]);
      else el.style.removeProperty(name);
    }
    applied.delete(el);
  };
  const clearAll = () => { for (const [el, saved] of [...applied]) restore(el, saved); };

  const isWrapper = (el, cs) => {
    if (el.matches(CARD) || el.id === 'mWhere' || !el.children.length) return false;
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
    const transparent = cs.backgroundColor === 'transparent' || cs.backgroundColor === 'rgba(0, 0, 0, 0)';
    return el.matches('.hero,.dsec,.form,#ays,ul,ol') ||
      (transparent && cs.backgroundImage === 'none' && parseFloat(cs.borderTopWidth) === 0 && parseFloat(cs.borderRightWidth) === 0);
  };

  const update = () => {
    queued = false;
    if (!active) return;
    const header = document.querySelector('body > header');
    const pillW = parseFloat(getComputedStyle(header).paddingRight) || 92;
    const pillH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--duo-pill-h')) || 168;
    const limitX = window.innerWidth - pillW;
    const scroll = app.scrollTop || 0;
    const reader = isReader();

    for (const [el, saved] of [...applied]) {
      if (!el.isConnected || saved.dir !== document.documentElement.dir) restore(el, saved);
    }

    const visit = parent => {
      for (const el of parent.children) {
        if (el.matches(SKIP) || el.matches(SPECIAL)) continue;
        // Keep the 99 Names shortcut and every multi-column grid tile as originally laid out.
        if (el.matches('a[href="#/names"],.ib-grid,.ib-tile,.fgrid,.fcard,.cgrid,.ccard,.mlist,.rtiles,.tiles,.hgrid')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const offset = reader ? 0 : scroll;
        const top = r.top + offset;
        const bottom = r.bottom + offset;

        // In the reader, release ayahs that have scrolled well away from the status pill.
        if (reader && applied.has(el) && (r.top > pillH + 80 || r.bottom < 0)) {
          restore(el, applied.get(el));
          continue;
        }
        if (top >= pillH || bottom <= 0) continue;
        if (isWrapper(el, cs)) {
          if (isMultiColumnGrid(el, cs)) continue;
          visit(el);
          continue;
        }
        if (applied.has(el) || r.right <= limitX) continue;

        const props = {};
        for (const name of PROPS) props[name] = el.style.getPropertyValue(name);
        applied.set(el, { props, dir: document.documentElement.dir });
        const overlap = Math.ceil(r.right - limitX);

        if (el.matches(CONTROL)) {
          const parentRect = parent.getBoundingClientRect();
          const ps = getComputedStyle(parent);
          const available = Math.floor(limitX - parentRect.left - (parseFloat(ps.paddingLeft) || 0));
          const rtl = document.documentElement.dir === 'rtl';
          const flex = ps.display.includes('flex') || ps.display.includes('grid');
          let width = Math.max(44, Math.floor(limitX - r.left));
          let margin = parseFloat(cs.marginRight) || 0;
          if (el.matches('button') && r.width <= available) {
            // Move compact buttons left without squeezing their labels.
            width = Math.ceil(r.width);
            if (flex || rtl) margin += overlap;
          } else if (rtl) {
            width = Math.max(44, Math.min(Math.floor(r.width), available));
            margin += overlap;
          }
          el.style.setProperty('--duo-clear-mr', margin + 'px');
          el.style.setProperty('--duo-clear-max', width + 'px');
          el.classList.add('duo-clear-control');
        } else {
          const padding = parseFloat(cs.paddingRight) || 0;
          let right = r.right;
          if (cs.display === 'inline') {
            const ps = getComputedStyle(parent);
            right = parent.getBoundingClientRect().right - (parseFloat(ps.paddingRight) || 0) - (parseFloat(ps.borderRightWidth) || 0);
            el.classList.add('duo-clear-inline');
          }
          el.style.setProperty('--duo-clear-pr', (padding + Math.max(0, Math.ceil(right - limitX))) + 'px');
          el.classList.add('duo-clear');
        }
      }
    };
    visit(app);
  };

  const schedule = () => {
    if (!active || queued) return;
    queued = true;
    // Run before the next paint so newly rendered pages start with the adapted layout.
    queueMicrotask(update);
  };

  // Readers open directly at a saved ayah and may finish scrolling after rendering.
  app.addEventListener('scroll', () => {
    if (!active || scrollFrame || !isReader()) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (active) update();
    });
  }, { passive: true });

  const sync = () => {
    const next = mq.matches;
    if (next === active) {
      if (active) schedule();
      return;
    }
    active = next;
    document.documentElement.classList.toggle('iphone-duo', active);
    if (active) {
      observer = new MutationObserver(schedule);
      observer.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
      update();
    } else {
      observer?.disconnect();
      observer = null;
      clearAll();
    }
  };
  if (mq.addEventListener) mq.addEventListener('change', sync);
  else mq.addListener?.(sync);
  addEventListener('resize', sync);
  addEventListener('pageshow', sync);
  document.fonts?.ready.then(schedule);
  sync();
}
