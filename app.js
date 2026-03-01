const views = document.querySelectorAll('.view');
const tabs = document.querySelectorAll('.tab');
const searchBtn = document.getElementById('searchBtn');
const queryInput = document.getElementById('query');
const resultsEl = document.getElementById('results');
const likesEl = document.getElementById('likes');
const localSongsEl = document.getElementById('localSongs');
const localInput = document.getElementById('localInput');
const audio = document.getElementById('audio');
const miniPlayer = document.getElementById('miniPlayer');
const cover = document.getElementById('cover');
const titleEl = document.getElementById('title');
const artistEl = document.getElementById('artist');
const playPause = document.getElementById('playPause');

const STORAGE_KEYS = {
  likes: 'metrobeat.likes.v1',
  localSongs: 'metrobeat.localSongs.v1'
};

let likes = loadStore(STORAGE_KEYS.likes, []);
let localSongs = loadStore(STORAGE_KEYS.localSongs, []);

searchBtn.addEventListener('click', handleSearch);
queryInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    handleSearch();
  }
});

localInput.addEventListener('change', onUploadLocalSongs);
playPause.addEventListener('click', togglePlay);

tabs.forEach((tab) => {
  tab.addEventListener('click', () => showView(tab.dataset.view));
});

renderLikes();
renderLocalSongs();

async function handleSearch() {
  const query = queryInput.value.trim();
  if (!query) {
    resultsEl.innerHTML = '<p class="hint">Escribe algo para buscar.</p>';
    return;
  }

  resultsEl.innerHTML = '<p class="hint">Buscando...</p>';

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=20`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('No se pudo consultar el catálogo.');
    }

    const data = await response.json();
    if (!Array.isArray(data.results) || data.results.length === 0) {
      resultsEl.innerHTML = '<p class="hint">No encontramos resultados para esa búsqueda.</p>';
      return;
    }

    const songs = data.results
      .filter((song) => song.previewUrl)
      .map((song) => ({
        id: `it-${song.trackId}`,
        title: song.trackName,
        artist: song.artistName,
        cover: song.artworkUrl100 || '',
        src: song.previewUrl,
        origin: 'catalog'
      }));

    renderSongList(resultsEl, songs, { allowLike: true });
  } catch (error) {
    resultsEl.innerHTML = `<p class="hint">${error.message}</p>`;
  }
}

function showView(viewId) {
  views.forEach((view) => {
    view.classList.toggle('hidden', view.id !== viewId);
  });

  tabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === viewId);
  });
}

function renderSongList(container, songs, options = {}) {
  if (songs.length === 0) {
    container.innerHTML = '<p class="hint">Sin canciones todavía.</p>';
    return;
  }

  container.innerHTML = songs
    .map((song) => {
      const isLiked = likes.some((fav) => fav.id === song.id);
      const likeBtn = options.allowLike
        ? `<button data-action="like" data-id="${song.id}">${isLiked ? '💚' : '🤍'}</button>`
        : '';
      const deleteBtn = options.allowDelete
        ? '<button class="danger" data-action="delete">🗑</button>'
        : '';

      return `
        <article class="song" data-id="${song.id}">
          <img src="${escapeHtml(song.cover || '')}" alt="Portada de ${escapeHtml(song.title)}">
          <div class="meta">
            <strong>${escapeHtml(song.title)}</strong>
            <small>${escapeHtml(song.artist)}</small>
          </div>
          <div class="actions">
            <button data-action="play">▶</button>
            ${likeBtn}
            ${deleteBtn}
          </div>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.song').forEach((card) => {
    const songId = card.dataset.id;
    const song = songs.find((track) => track.id === songId);
    if (!song) {
      return;
    }

    card.addEventListener('click', (event) => {
      const action = event.target.dataset.action;
      if (!action) {
        return;
      }

      if (action === 'play') {
        playSong(song);
      } else if (action === 'like') {
        toggleLike(song);
        renderLikes();
        renderSongList(container, songs, options);
      } else if (action === 'delete') {
        localSongs = localSongs.filter((localSong) => localSong.id !== song.id);
        saveStore(STORAGE_KEYS.localSongs, localSongs);
        renderLocalSongs();
      }
    });
  });
}

function toggleLike(song) {
  const exists = likes.some((fav) => fav.id === song.id);
  if (exists) {
    likes = likes.filter((fav) => fav.id !== song.id);
  } else {
    likes.unshift(song);
  }
  saveStore(STORAGE_KEYS.likes, likes);
}

function renderLikes() {
  renderSongList(likesEl, likes, { allowLike: true });
}

function renderLocalSongs() {
  renderSongList(localSongsEl, localSongs, { allowLike: true, allowDelete: true });
}

function onUploadLocalSongs(event) {
  const files = [...event.target.files];
  if (files.length === 0) {
    return;
  }

  const uploadedSongs = files.map((file) => ({
    id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    title: file.name.replace(/\.[^/.]+$/, ''),
    artist: 'Archivo local',
    cover: '',
    src: URL.createObjectURL(file),
    origin: 'local'
  }));

  localSongs = [...uploadedSongs, ...localSongs];
  saveStore(STORAGE_KEYS.localSongs, localSongs);
  renderLocalSongs();
  event.target.value = '';
}

function playSong(song) {
  audio.src = song.src;
  audio.play().catch(() => {
    // El navegador puede bloquear reproducción sin interacción directa.
  });

  cover.src = song.cover || defaultCover(song.title);
  titleEl.textContent = song.title;
  artistEl.textContent = song.artist;
  miniPlayer.classList.remove('hidden-player');
}

function togglePlay() {
  if (!audio.src) {
    return;
  }

  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
}

function loadStore(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function defaultCover(seed) {
  const bg = '1f2230';
  const label = encodeURIComponent(seed.slice(0, 16));
  return `https://dummyimage.com/96x96/${bg}/ffffff&text=${label}`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
