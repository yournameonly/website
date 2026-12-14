import { SITE } from './config.js';
import { WORKS } from './works.js';
import { paint, fromPhoto, stageFit } from './paint.js';

{
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const kindName = { leinwand: 'Acryl auf Leinwand', schild: 'Acryl auf Holz' };
  const meta = w => `${kindName[w.kind]}, ${w.w} × ${w.h} cm`;

  // Name und Kontakt aus der Konfiguration
  document.querySelectorAll('[data-brand]').forEach(e => { e.textContent = SITE.brand; });
  document.title = document.title.replace('Atelier Oskar', SITE.brand);
  if (SITE.email) $('#c-mail').innerHTML = `<a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>`;
  if (SITE.instagram) $('#c-insta').innerHTML = `<a href="https://www.instagram.com/${esc(SITE.instagram)}/">@${esc(SITE.instagram)}</a>`;

  // Kopfzeile bekommt beim Scrollen einen ruhigen Hintergrund
  const top = $('.top');
  const onScroll = () => top.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Hängung
  const wall = $('#wall');
  wall.innerHTML = WORKS.map(w => `
    <figure class="work" data-kind="${w.kind}" style="--w:${w.w};--h:${w.h}">
      <button class="hang" type="button" data-id="${esc(w.id)}" aria-label="${esc(w.title)} ansehen">
        <img alt="${esc(w.title)}, ${esc(meta(w))}" width="${w.w * 10}" height="${w.h * 10}">
      </button>
      <figcaption class="label"><b>${esc(w.title)}</b>${esc(meta(w))}${w.img ? '' : '<br><i>Platzhalter</i>'}</figcaption>
    </figure>`).join('');

  // Bilder erzeugen: Foto, falls vorhanden, sonst gemalter Platzhalter
  const thumbs = new Map();
  const big = new Map();
  async function thumb(w) {
    if (!thumbs.has(w.id)) {
      thumbs.set(w.id, (async () => {
        const src = w.img ? (await fromPhoto(w, 900)) : paint(w, 900, false);
        return src.color.toDataURL('image/jpeg', 0.9);
      })());
    }
    return thumbs.get(w.id);
  }
  async function full(w) {
    if (!big.has(w.id)) big.set(w.id, w.img ? fromPhoto(w, 2048) : Promise.resolve(paint(w, 1600, true)));
    return big.get(w.id);
  }
  const imgsFor = id => document.querySelectorAll(`.hang[data-id="${id}"] img`);

  document.fonts.ready.then(async () => {
    for (const w of WORKS) {
      const url = await thumb(w);
      imgsFor(w.id).forEach(i => { i.src = url; });
      await new Promise(r => setTimeout(r, 0));
    }
  });

  // Filter
  document.querySelectorAll('.filter button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    document.querySelectorAll('.work').forEach(el => el.classList.toggle('off', f !== 'alle' && el.dataset.kind !== f));
  }));

  // Kabinett
  const dlg = $('#viewer'), poster = $('#poster'), stage = $('#stage'), hint = $('#v-hint');
  let viewer = null, viewerReady = null, current = -1, source = null;
  const loadViewer = () => viewerReady ||= import('./viewer.js').then(m => { viewer = m.createViewer(stage); return viewer; }).catch(() => null);
  ('requestIdleCallback' in window ? requestIdleCallback : setTimeout)(loadViewer);

  function placePoster(w) {
    const { rect } = stageFit(w, innerWidth, innerHeight);
    Object.assign(poster.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
  }
  function fill(i) {
    const w = WORKS[i];
    current = i;
    $('#v-title').textContent = w.title;
    $('#v-meta').textContent = meta(w);
    dlg.querySelector('.v-tag').hidden = !!w.img;
    const subject = encodeURIComponent(`Anfrage: ${w.title}`);
    $('#v-ask').href = SITE.email ? `mailto:${SITE.email}?subject=${subject}` : '#anfrage';
    placePoster(w);
    poster.alt = w.title;
    return thumb(w).then(url => { poster.src = url; });
  }
  async function to3d(w) {
    const v = await loadViewer();
    if (!v || WORKS[current] !== w) return;
    const src = await full(w);
    if (WORKS[current] !== w) return;
    v.show(w, src);
    v.start();
    dlg.classList.add('live');
  }
  const vt = fn => (document.startViewTransition && !still.matches) ? document.startViewTransition(fn).finished : Promise.resolve(fn());

  async function open(id, from) {
    const i = WORKS.findIndex(w => w.id === id);
    if (i < 0) return;
    await fill(i);
    source = from || imgsFor(id)[0];
    if (source) source.style.viewTransitionName = 'art';
    await vt(() => {
      if (source) source.style.viewTransitionName = '';
      poster.style.viewTransitionName = 'art';
      dlg.showModal();
      stage.focus({ preventScroll: true });
      document.documentElement.style.overflow = 'hidden';
    });
    poster.style.viewTransitionName = '';
    history.replaceState(null, '', '#' + id);
    to3d(WORKS[i]);
  }
  async function close(andGo) {
    if (!dlg.open) return;
    if (viewer) await viewer.settle();
    const w = WORKS[current];
    const target = (source && source.isConnected && source.offsetParent) ? source : imgsFor(w.id)[0];
    dlg.classList.remove('live');
    poster.style.viewTransitionName = 'art';
    await vt(() => {
      poster.style.viewTransitionName = '';
      if (target && target.offsetParent) target.style.viewTransitionName = 'art';
      dlg.close();
      document.documentElement.style.overflow = '';
    });
    if (target) target.style.viewTransitionName = '';
    if (viewer) viewer.stop();
    history.replaceState(null, '', andGo || location.pathname);
    if (andGo) document.querySelector(andGo).scrollIntoView();
  }
  async function step(d) {
    const i = (current + d + WORKS.length) % WORKS.length;
    dlg.classList.remove('live');
    await fill(i);
    source = imgsFor(WORKS[i].id)[0];
    history.replaceState(null, '', '#' + WORKS[i].id);
    to3d(WORKS[i]);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('.hang');
    if (b) open(b.dataset.id, b.querySelector('img'));
  });
  $('#v-close').addEventListener('click', () => close());
  $('#v-prev').addEventListener('click', () => step(-1));
  $('#v-next').addEventListener('click', () => step(1));
  $('#v-rake').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', on);
    if (viewer) viewer.rake(on);
  });
  $('#v-ask').addEventListener('click', e => { if (!SITE.email) { e.preventDefault(); close('#anfrage'); } });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  stage.addEventListener('turn', () => hint.classList.add('gone'), { once: true });
  addEventListener('resize', () => { if (dlg.open) placePoster(WORKS[current]); });

  // Direktlink auf ein Werk, z. B. /#ufer
  const start = location.hash.slice(1);
  if (WORKS.some(w => w.id === start)) document.fonts.ready.then(() => open(start));
}
