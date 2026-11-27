/*
 * Front-end sem framework: consome a própria API.
 * - GET /api/categories → fileiras por categoria + destaque
 * - GET /api/podcasts?p=nome → busca
 * - GET /api/podcasts?category=x → filtro por categoria
 * Todo texto vindo da API entra com textContent (nada de innerHTML), para evitar XSS.
 */

const $ = (sel) => document.querySelector(sel);
const PALETTES = [
  ['#ff5a5f', '#7b2ff7'],
  ['#00b4d8', '#1d3557'],
  ['#ffb347', '#e63946'],
  ['#06d6a0', '#118ab2'],
  ['#f72585', '#3a0ca3'],
  ['#8ac926', '#1982c4'],
];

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

function paletteFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTES[hash % PALETTES.length];
}

const STOPWORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'o', 'a']);

function initials(name) {
  return name.split(/[\s&]+/).filter((w) => w && !STOPWORDS.has(w.toLowerCase())).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

const formatDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const formatDuration = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min} min`);

function cover(ep, { withText = true } = {}) {
  const [c1, c2] = paletteFor(ep.podcastName);
  const node = el('div', { className: 'cover' });
  node.style.setProperty('--c1', c1);
  node.style.setProperty('--c2', c2);
  if (ep.cover) node.style.backgroundImage = `url("${encodeURI(ep.cover)}")`;
  else if (withText) node.append(el('span', { className: 'cover-initials', textContent: initials(ep.podcastName) }));
  if (withText) node.append(el('span', { className: 'cover-duration', textContent: formatDuration(ep.durationMinutes) }));
  return node;
}

function card(ep) {
  const button = el('button', { className: 'card', type: 'button' }, [
    cover(ep),
    el('div', { className: 'card-body' }, [
      el('p', { className: 'eyebrow', textContent: ep.podcastName }),
      el('h3', { className: 'card-title', textContent: ep.episode }),
      el('p', { className: 'meta', textContent: formatDate(ep.publishedAt) }),
    ]),
  ]);
  button.setAttribute('aria-label', `${ep.episode}, ${ep.podcastName}`);
  button.addEventListener('click', () => openDetails(ep));
  return button;
}

function renderHero(ep) {
  const hero = $('#hero');
  hero.replaceChildren();
  if (!ep) return;
  const bg = cover(ep, { withText: false });
  bg.classList.add('cover-bg');
  const watch = el('button', { className: 'button primary', type: 'button', textContent: 'ℹ Ver episódio' });
  watch.addEventListener('click', () => openDetails(ep));
  hero.append(
    bg,
    el('p', { className: 'eyebrow', textContent: `Novo · ${ep.podcastName}` }),
    el('h1', { textContent: ep.episode }),
    el('p', { textContent: ep.description }),
    el('div', {}, watch),
  );
}

function renderChips() {
  const chips = $('#chips');
  const all = [{ label: 'Todas', value: null }, ...state.sections.map((s) => ({ label: s.category, value: s.category }))];
  chips.replaceChildren(
    ...all.map(({ label, value }) => {
      const chip = el('button', { className: 'chip', type: 'button', textContent: label });
      chip.setAttribute('aria-pressed', String(state.category === value));
      chip.addEventListener('click', () => selectCategory(value));
      return chip;
    }),
  );
}

function renderRows(sections) {
  $('#rows').replaceChildren(
    ...sections.map((s) =>
      el('section', { className: 'row' }, [
        el('h2', {}, [s.category, el('small', { textContent: `${s.total} episódio${s.total === 1 ? '' : 's'}` })]),
        el('div', { className: 'track' }, s.episodes.map(card)),
      ]),
    ),
  );
}

function renderGrid(title, episodes) {
  $('#rows').replaceChildren(
    el('section', { className: 'row' }, [el('h2', { textContent: title }), el('div', { className: 'grid' }, episodes.map(card))]),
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
  if (!category) {
    setStatus('');
    return renderRows(state.sections);
  }
  const episodes = await api(`/api/podcasts?category=${encodeURIComponent(category)}`);
  setStatus(`${episodes.length} episódio${episodes.length === 1 ? '' : 's'} em ${category}`);
  renderGrid(category, episodes);
}

async function search(query) {
  state.query = query.trim();
  state.category = null;
  renderChips();
  if (!state.query) {
    setStatus('');
    return renderRows(state.sections);
  }
  const episodes = await api(`/api/podcasts?p=${encodeURIComponent(state.query)}`);
  setStatus(episodes.length ? `${episodes.length} resultado${episodes.length === 1 ? '' : 's'} para “${state.query}”` : `Nenhum podcast encontrado para “${state.query}”.`);
  renderGrid('Resultados', episodes);
}

function openDetails(ep) {
  const dialog = $('#details');
  $('#details-cover').replaceWith(Object.assign(cover(ep), { id: 'details-cover' }));
  $('#details-podcast').textContent = ep.podcastName;
  $('#details-title').textContent = ep.episode;
  $('#details-meta').textContent = `${formatDate(ep.publishedAt)} · ${formatDuration(ep.durationMinutes)}`;
  $('#details-description').textContent = ep.description;
  $('#details-tags').replaceChildren(...ep.categories.map((c) => el('li', { textContent: c })));
  const watch = $('#details-watch');
  if (ep.link) {
    watch.href = ep.link;
    watch.removeAttribute('aria-disabled');
    watch.textContent = '▶ Assistir no YouTube';
  } else {
    watch.removeAttribute('href');
    watch.setAttribute('aria-disabled', 'true');
    watch.textContent = 'Vídeo indisponível (dado de exemplo)';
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
  setStatus('Carregando…');
  try {
    state.sections = await api('/api/categories');
    const newest = state.sections.flatMap((s) => s.episodes).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
    renderHero(newest);
    renderChips();
    renderRows(state.sections);
    setStatus('');
  } catch (err) {
    setStatus(`Não foi possível carregar os episódios: ${err.message}`);
  }
}

init();
