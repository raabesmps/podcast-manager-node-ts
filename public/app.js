/*
 * Front-end sem framework: consome a própria API.
 * - GET /api/categories → fileiras por categoria, destaque e lista de podcasts
 * - GET /api/podcasts?p=nome → busca (também usada ao escolher um podcast)
 * - GET /api/podcasts?category=x → filtro por categoria
 * Todo texto vindo da API entra com textContent (nada de innerHTML), para evitar XSS.
 */

const $ = (sel) => document.querySelector(sel);

/** Cor sólida de cada podcast. Podcasts novos recebem uma cor da reserva. */
const SHOW_COLORS = {
  'papo de quintal': '#ff7a1a',
  'corpo em movimento': '#14a26b',
  'mente aberta': '#7c5cff',
  'codigo & cafe': '#e8336b',
};
const SPARE_COLORS = ['#0e8fd8', '#c2410c', '#0f766e', '#a21caf', '#4d7c0f'];

const state = { sections: [], category: null, query: '' };

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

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

function colorFor(showName) {
  return SHOW_COLORS[normalize(showName)] ?? SPARE_COLORS[hash(showName) % SPARE_COLORS.length];
}

const STOPWORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'o', 'a']);
function initials(name) {
  return name.split(/[\s&]+/).filter((w) => w && !STOPWORDS.has(w.toLowerCase())).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

const formatDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const formatDuration = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min} min`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Onda sonora única por episódio: as alturas saem de um gerador com semente no id. */
function wave(seed, bars) {
  let s = hash(seed) || 1;
  const rand = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
  const node = el('div', { className: 'wave' });
  node.setAttribute('aria-hidden', 'true');
  let prev = 0.5;
  for (let i = 0; i < bars; i++) {
    const h = Math.min(1, Math.max(0.12, prev * 0.45 + rand() * 0.75));
    prev = h;
    const bar = el('i');
    bar.style.setProperty('--h', `${Math.round(h * 100)}%`);
    bar.style.setProperty('--i', i);
    node.append(bar);
  }
  return node;
}

function cover(ep) {
  const node = el('div', { className: 'cover' });
  node.style.setProperty('--show', colorFor(ep.podcastName));
  if (ep.cover) {
    node.classList.add('has-image');
    node.style.backgroundImage = `url("${encodeURI(ep.cover)}")`;
  }
  node.append(
    el('span', { className: 'cover-name', textContent: ep.podcastName }),
    wave(ep.id, 30),
    el('span', { className: 'cover-duration', textContent: formatDuration(ep.durationMinutes) }),
  );
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function card(ep) {
  const button = el('button', { className: 'card', type: 'button' }, [
    cover(ep),
    el('div', {}, [
      el('h3', { className: 'card-title', textContent: ep.episode }),
      el('p', { className: 'card-show', textContent: `${ep.podcastName}, ${formatDate(ep.publishedAt)}` }),
    ]),
  ]);
  button.style.setProperty('--show', colorFor(ep.podcastName));
  button.addEventListener('click', () => openDetails(ep));
  return button;
}

function renderFeature(ep) {
  const feature = $('#feature');
  feature.replaceChildren();
  if (!ep) return;
  feature.style.setProperty('--show', colorFor(ep.podcastName));
  const open = el('button', { className: 'button light', type: 'button', textContent: 'Ver episódio' });
  open.addEventListener('click', () => openDetails(ep));
  const name = el('p', { className: 'feature-name', textContent: ep.podcastName });
  name.setAttribute('aria-hidden', 'true');
  feature.append(
    name,
    wave(ep.id, 64),
    el('p', { className: 'feature-kicker', textContent: `Episódio mais recente de ${ep.podcastName}` }),
    el('h1', { textContent: ep.episode }),
    el('p', { className: 'feature-desc', textContent: ep.description }),
    el('div', { className: 'feature-actions' }, [open, el('span', { className: 'feature-meta', textContent: formatDuration(ep.durationMinutes) })]),
  );
}

function renderShows() {
  const counts = new Map();
  const seen = new Set();
  for (const ep of state.sections.flatMap((s) => s.episodes)) {
    if (seen.has(ep.id)) continue;
    seen.add(ep.id);
    counts.set(ep.podcastName, (counts.get(ep.podcastName) ?? 0) + 1);
  }
  $('#shows').replaceChildren(
    ...[...counts].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([name, total]) => {
      const button = el('button', { className: 'show-button', type: 'button' }, [
        el('span', { className: 'show-mark', textContent: initials(name) }),
        el('span', {}, [el('span', { className: 'show-name', textContent: name }), el('span', { className: 'show-count', textContent: plural(total, 'episódio', 'episódios') })]),
      ]);
      button.style.setProperty('--show', colorFor(name));
      const query = normalize(state.query);
      button.setAttribute('aria-pressed', String(Boolean(query) && normalize(name).includes(query)));
      button.addEventListener('click', () => {
        $('#search').value = name;
        search(name).catch((err) => setStatus(err.message));
      });
      return el('li', {}, button);
    }),
  );
}

function renderChips() {
  const all = [{ label: 'Todas', value: null }, ...state.sections.map((s) => ({ label: s.category, value: s.category }))];
  $('#chips').replaceChildren(
    ...all.map(({ label, value }) => {
      const chip = el('button', { className: 'chip', type: 'button', textContent: label });
      chip.setAttribute('aria-pressed', String(state.category === value && !state.query));
      chip.addEventListener('click', () => selectCategory(value).catch((err) => setStatus(err.message)));
      return chip;
    }),
  );
}

function rowHead(title, count) {
  return el('div', { className: 'row-head' }, [el('h2', { textContent: title }), el('span', { textContent: plural(count, 'episódio', 'episódios') })]);
}

function renderRows(sections) {
  $('#rows').replaceChildren(
    ...sections.map((s) => el('section', { className: 'row' }, [rowHead(s.category, s.total), el('div', { className: 'track' }, s.episodes.map(card))])),
  );
}

function renderGrid(title, episodes) {
  $('#rows').replaceChildren(
    el('section', { className: 'row' }, [rowHead(title, episodes.length), el('div', { className: 'grid' }, episodes.map(card))]),
  );
}

function setStatus(text) {
  $('#status').textContent = text;
}

async function selectCategory(category) {
  state.category = category;
  state.query = '';
  $('#search').value = '';
  renderChips();
  renderShows();
  setStatus('');
  if (!category) return renderRows(state.sections);
  renderGrid(category, await api(`/api/podcasts?category=${encodeURIComponent(category)}`));
}

async function search(query) {
  state.query = query.trim();
  state.category = null;
  renderChips();
  renderShows();
  if (!state.query) {
    setStatus('');
    return renderRows(state.sections);
  }
  const episodes = await api(`/api/podcasts?p=${encodeURIComponent(state.query)}`);
  setStatus(episodes.length ? '' : `Nenhum podcast com “${state.query}” no nome. Tente outro termo ou escolha uma categoria.`);
  renderGrid(`Resultados para “${state.query}”`, episodes);
}

function openDetails(ep) {
  const dialog = $('#details');
  dialog.style.setProperty('--show', colorFor(ep.podcastName));
  $('#details-cover').replaceChildren(cover(ep));
  $('#details-podcast').textContent = ep.podcastName;
  $('#details-title').textContent = ep.episode;
  $('#details-date').textContent = formatDate(ep.publishedAt);
  $('#details-duration').textContent = formatDuration(ep.durationMinutes);
  $('#details-description').textContent = ep.description;
  $('#details-tags').replaceChildren(...ep.categories.map((c) => el('li', { textContent: c })));
  const watch = $('#details-watch');
  if (ep.link) {
    watch.href = ep.link;
    watch.removeAttribute('aria-disabled');
    watch.textContent = 'Assistir no YouTube';
  } else {
    watch.removeAttribute('href');
    watch.setAttribute('aria-disabled', 'true');
    watch.textContent = 'Sem vídeo: episódio de exemplo';
  }
  dialog.showModal();
}

$('#details-close').addEventListener('click', () => $('#details').close());
$('#details').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close(); // clique fora fecha
});

let debounce;
$('#search').addEventListener('input', (e) => {
  clearTimeout(debounce);
  debounce = setTimeout(() => search(e.target.value).catch((err) => setStatus(err.message)), 250);
});
$('#search-form').addEventListener('submit', (e) => e.preventDefault());

async function init() {
  setStatus('Carregando episódios…');
  try {
    state.sections = await api('/api/categories');
    const newest = state.sections.flatMap((s) => s.episodes).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
    renderFeature(newest);
    renderShows();
    renderChips();
    renderRows(state.sections);
    setStatus('');
  } catch (err) {
    setStatus(`Não foi possível carregar os episódios (${err.message}). Confira se o servidor está rodando e recarregue a página.`);
  }
}

init();
