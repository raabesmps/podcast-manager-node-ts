/*
 * Front-end sem framework: consome a própria API.
 * - GET /api/categories → destaque, fileira de lançamentos e uma fileira por categoria
 * - GET /api/podcasts?p=nome → busca e "todos os episódios deste podcast"
 * Todo texto vindo da API entra com textContent (nada de innerHTML), para evitar XSS.
 */

const $ = (sel) => document.querySelector(sel);

/** Cor de cada podcast. Podcasts novos recebem uma cor da reserva. */
const SHOW_COLORS = {
  'papo de quintal': '#ff7a1a',
  'corpo em movimento': '#14a26b',
  'mente aberta': '#7c5cff',
  'codigo & cafe': '#e8336b',
};
const SPARE_COLORS = ['#0e8fd8', '#c2410c', '#0f766e', '#a21caf', '#4d7c0f'];
const NEW_DAYS = 14;

const state = { sections: [], episodes: [], query: '' };

/* ---------- utilidades ---------- */
function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

function svg(path, viewBox = '0 0 24 24') {
  const ns = 'http://www.w3.org/2000/svg';
  const node = document.createElementNS(ns, 'svg');
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', path);
  node.append(p);
  return node;
}
const ICON_PLAY = 'M7 4.5v15a.5.5 0 0 0 .77.42l11.5-7.5a.5.5 0 0 0 0-.84L7.77 4.08A.5.5 0 0 0 7 4.5Z';
const ICON_INFO = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm-1 6v8h2v-8h-2Zm0-4v2h2V6h-2Z';

async function api(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Erro ${res.status}`);
  return res.json();
}

const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

const colorFor = (show) => SHOW_COLORS[normalize(show)] ?? SPARE_COLORS[hash(show) % SPARE_COLORS.length];
const formatDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const formatDuration = (min) => (min >= 60 ? `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}min` : `${min}min`);
const isNew = (ep) => (Date.now() - new Date(`${ep.publishedAt}T12:00:00`).getTime()) / 86400000 <= NEW_DAYS;
const byNewest = (a, b) => b.publishedAt.localeCompare(a.publishedAt);

/* ---------- arte gerada ---------- */
function logoMark() {
  const node = el('span', { className: 'logo-mark' }, [el('i'), el('i'), el('i'), el('i')]);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/** Onda sonora única por episódio: as alturas saem de um gerador com semente no id. */
function wave(seed, bars) {
  let s = hash(seed) || 1;
  const rand = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
  const node = el('div', { className: 'wave' });
  let prev = 0.5;
  for (let i = 0; i < bars; i++) {
    const h = Math.min(1, Math.max(0.1, prev * 0.5 + rand() * 0.7));
    prev = h;
    const bar = el('i');
    bar.style.setProperty('--h', `${Math.round(h * 100)}%`);
    node.append(bar);
  }
  return node;
}

function art(ep, bars, className = '') {
  const node = el('div', { className: `art ${className}`.trim() }, wave(ep.id, bars));
  node.style.setProperty('--show', colorFor(ep.podcastName));
  if (ep.cover) node.style.background = `center / cover no-repeat url("${encodeURI(ep.cover)}")`;
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/* ---------- destaque ---------- */
function renderBillboard(ep) {
  const billboard = $('#billboard');
  billboard.replaceChildren();
  if (!ep) return;
  const play = el('button', { className: 'button play', type: 'button' }, [svg(ICON_PLAY), 'Ver episódio']);
  play.addEventListener('click', () => openModal(ep));
  const more = el('button', { className: 'button more', type: 'button' }, [svg(ICON_INFO), `Todos de ${ep.podcastName}`]);
  more.addEventListener('click', () => showPodcast(ep.podcastName));

  billboard.append(
    art(ep, 72, 'billboard-art'),
    el('p', { className: 'billboard-show' }, [logoMark(), ep.podcastName.toUpperCase()]),
    el('h1', { textContent: ep.episode }),
    el('p', { className: 'billboard-tagline' }, [isNew(ep) && el('span', { className: 'badge-new', textContent: 'Novo episódio' }), formatDuration(ep.durationMinutes)]),
    el('p', { className: 'billboard-description', textContent: ep.description }),
    el('div', { className: 'billboard-actions' }, [play, more]),
  );
}

/* ---------- miniaturas e fileiras ---------- */
function tile(ep) {
  const button = el('button', { className: 'tile', type: 'button' }, [
    art(ep, 40, 'tile-art'),
    Object.assign(logoMark(), { className: 'logo-mark tile-mark' }),
    el('span', { className: 'tile-title', textContent: ep.episode }),
    isNew(ep) && el('span', { className: 'tile-new', textContent: 'Novo episódio' }),
    el('span', { className: 'tile-info' }, [
      el('span', { className: 'tile-info-show', textContent: ep.podcastName }),
      el('span', { className: 'tile-info-title', textContent: ep.episode, style: 'display:block' }),
      el('span', { className: 'tile-info-meta' }, [
        isNew(ep) && el('strong', { textContent: 'Novo' }),
        el('span', { textContent: formatDuration(ep.durationMinutes) }),
        el('span', { textContent: ep.categories.join(', ') }),
      ]),
    ]),
  ]);
  button.style.setProperty('--show', colorFor(ep.podcastName));
  button.setAttribute('aria-label', `${ep.episode}, ${ep.podcastName}, ${formatDuration(ep.durationMinutes)}`);
  button.addEventListener('click', () => openModal(ep));
  return button;
}

function row(title, episodes, id) {
  const slider = el('div', { className: 'slider' }, episodes.map(tile));
  const prev = el('button', { className: 'arrow prev', type: 'button', textContent: '‹', hidden: true });
  const next = el('button', { className: 'arrow next', type: 'button', textContent: '›' });
  prev.setAttribute('aria-label', `Voltar em ${title}`);
  next.setAttribute('aria-label', `Avançar em ${title}`);
  const page = (dir) => slider.scrollBy({ left: dir * (slider.clientWidth * 0.85) });
  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  const update = () => {
    prev.hidden = slider.scrollLeft < 8;
    next.hidden = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 8;
  };
  slider.addEventListener('scroll', update, { passive: true });
  requestAnimationFrame(update);
  return el('section', { className: 'row', id }, [el('h2', { className: 'row-title', textContent: title }), prev, slider, next]);
}

const rowId = (category) => `fileira-${normalize(category).replace(/[^a-z0-9]+/g, '-')}`;

function renderHome() {
  state.query = '';
  $('#search').value = '';
  $('#billboard').hidden = false;
  $('#rows').classList.remove('flat');
  setStatus('');
  $('#rows').replaceChildren(
    row('Lançamentos', state.episodes.slice(0, 10), 'fileira-lancamentos'),
    ...state.sections.map((s) => row(s.category, s.episodes, rowId(s.category))),
  );
  renderNav();
}

function renderGrid(title, episodes) {
  $('#billboard').hidden = true;
  $('#rows').classList.add('flat');
  $('#rows').replaceChildren(
    el('section', { className: 'row' }, [el('h2', { className: 'row-title', textContent: title }), el('div', { className: 'grid' }, episodes.map(tile))]),
  );
  window.scrollTo({ top: 0 });
}

function renderNav(active = 'inicio') {
  const link = (label, id, onClick) => {
    const a = el('a', { href: `#${id}`, textContent: label });
    a.setAttribute('aria-current', String(active === id));
    a.addEventListener('click', (e) => {
      e.preventDefault();
      onClick();
    });
    return el('li', {}, a);
  };
  $('#nav').replaceChildren(
    link('Início', 'inicio', () => {
      renderHome();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }),
    ...state.sections.map((s) =>
      link(s.category, rowId(s.category), () => {
        if (state.query) renderHome();
        renderNav(rowId(s.category));
        document.getElementById(rowId(s.category))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }),
    ),
  );
}

function setStatus(text) {
  $('#status').textContent = text;
}

/* ---------- busca ---------- */
async function search(query) {
  state.query = query.trim();
  if (!state.query) return renderHome();
  const episodes = await api(`/api/podcasts?p=${encodeURIComponent(state.query)}`);
  renderNav('');
  renderGrid(episodes.length ? `Resultados para “${state.query}”` : '', episodes);
  setStatus(episodes.length ? '' : `Nenhum podcast com “${state.query}” no nome. Tente outro termo ou volte para o início.`);
}

async function showPodcast(name) {
  openSearch();
  $('#search').value = name;
  await search(name);
}

function openSearch() {
  $('#search-form').classList.add('open');
  $('#search-toggle').setAttribute('aria-expanded', 'true');
  $('#search').focus();
}

$('#search-toggle').addEventListener('click', () => {
  if ($('#search-form').classList.contains('open') && !$('#search').value) {
    $('#search-form').classList.remove('open');
    $('#search-toggle').setAttribute('aria-expanded', 'false');
  } else openSearch();
});
let debounce;
$('#search').addEventListener('input', (e) => {
  clearTimeout(debounce);
  debounce = setTimeout(() => search(e.target.value).catch((err) => setStatus(err.message)), 250);
});
$('#search').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    renderHome();
    $('#search-form').classList.remove('open');
    $('#search-toggle').focus();
  }
});
$('#search').addEventListener('blur', () => {
  if (!$('#search').value) $('#search-form').classList.remove('open');
});
$('#search-form').addEventListener('submit', (e) => e.preventDefault());

/* ---------- janela de detalhes ---------- */
function openModal(ep) {
  const watch = ep.link
    ? el('a', { className: 'button play', href: ep.link, target: '_blank', rel: 'noopener' }, [svg(ICON_PLAY), 'Assistir no YouTube'])
    : el('span', { className: 'button play', textContent: 'Sem vídeo: episódio de exemplo' });
  if (!ep.link) watch.setAttribute('aria-disabled', 'true');

  $('#modal-art').replaceChildren(
    art(ep, 72),
    el('div', { className: 'modal-hero' }, [
      el('p', { className: 'billboard-show' }, [logoMark(), ep.podcastName.toUpperCase()]),
      el('h2', { id: 'modal-title', textContent: ep.episode }),
      watch,
    ]),
  );
  $('#modal-meta').replaceChildren(
    ...[isNew(ep) && el('strong', { textContent: 'Novo' }), el('span', { textContent: formatDate(ep.publishedAt) }), el('span', { textContent: formatDuration(ep.durationMinutes) })].filter(Boolean),
  );
  $('#modal-description').textContent = ep.description;
  $('#modal-show').textContent = ep.podcastName;
  $('#modal-categories').textContent = ep.categories.join(', ');

  const siblings = state.episodes.filter((e) => e.podcastName === ep.podcastName).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  $('#modal-more-title').textContent = `Episódios de ${ep.podcastName}`;
  $('#modal-episodes').replaceChildren(
    ...siblings.map((s, i) => {
      const item = el('button', { className: 'episode', type: 'button' }, [
        el('span', { className: 'episode-index', textContent: String(i + 1) }),
        art(s, 24),
        el('span', {}, [el('span', { className: 'episode-title', textContent: s.episode, style: 'display:block' }), el('span', { className: 'episode-desc', textContent: s.description, style: 'display:block' })]),
        el('span', { className: 'episode-duration', textContent: formatDuration(s.durationMinutes) }),
      ]);
      item.setAttribute('aria-current', String(s.id === ep.id));
      item.addEventListener('click', () => openModal(s));
      return el('li', {}, item);
    }),
  );

  const modal = $('#modal');
  if (!modal.open) modal.showModal();
  modal.scrollTo({ top: 0 });
}

$('#modal-close').addEventListener('click', () => $('#modal').close());
$('#modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close(); // clique fora fecha
});

/* ---------- cabeçalho sólido ao rolar ---------- */
const onScroll = () => $('#header').classList.toggle('solid', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- início ---------- */
async function init() {
  setStatus('Carregando episódios…');
  try {
    state.sections = await api('/api/categories');
    const unique = new Map(state.sections.flatMap((s) => s.episodes).map((e) => [e.id, e]));
    state.episodes = [...unique.values()].sort(byNewest);
    renderBillboard(state.episodes[0]);
    renderHome();
    onScroll();
  } catch (err) {
    setStatus(`Não foi possível carregar os episódios (${err.message}). Confira se o servidor está rodando e recarregue a página.`);
  }
}

init();
