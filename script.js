(function createNotes() {
  const container = document.getElementById('notes-container');
  const notes = ['♪', '♫', '♬', '🎵', '🎶'];
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('div');
    el.className = 'note';
    el.textContent = notes[Math.floor(Math.random() * notes.length)];
    el.style.left = Math.random() * 100 + '%';
    el.style.fontSize = (1 + Math.random() * 1.5) + 'rem';
    el.style.animationDuration = (12 + Math.random() * 18) + 's';
    el.style.animationDelay = (Math.random() * 12) + 's';
    container.appendChild(el);
  }
})();

const state = {
  allSongs: [],
  currentIndex: 0,
  favorites: JSON.parse(localStorage.getItem('favSongs')) || [],
  recent: JSON.parse(localStorage.getItem('recentSongs')) || [],
  isPlaying: false,
  audio: new Audio(),
};

const input = document.getElementById('searchInput');
const resultsDiv = document.getElementById('results');
const trendingScroll = document.getElementById('trendingScroll');
const recentScroll = document.getElementById('recentScroll');
const playerImg = document.getElementById('playerImg');
const playerSong = document.getElementById('playerSong');
const playerArtist = document.getElementById('playerArtist');
const playBtn = document.getElementById('playBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const progressBar = document.getElementById('progressBar');
const currentTimeLabel = document.getElementById('currentTime');
const totalTimeLabel = document.getElementById('totalTime');
const volumeControl = document.getElementById('volumeControl');
const volumeIcon = document.getElementById('volumeIcon');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const totalSongsSpan = document.getElementById('totalSongs');
const totalFavsSpan = document.getElementById('totalFavs');
const recentCountSpan = document.getElementById('recentCount');
const trendingCountSpan = document.getElementById('trendingCount');

function showToast(msg) {
  toastMsg.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

function formatTime(sec) {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function isFav(trackId) {
  return state.favorites.some(s => s.trackId === trackId);
}

function updateStats() {
  totalSongsSpan.textContent = state.allSongs.length;
  totalFavsSpan.textContent = state.favorites.length;
  recentCountSpan.textContent = state.recent.length;
  trendingCountSpan.textContent = state.allSongs.length > 10 ? 10 : state.allSongs.length;
}

function toggleFav(song) {
  const idx = state.favorites.findIndex(s => s.trackId === song.trackId);
  if (idx > -1) {
    state.favorites.splice(idx, 1);
    showToast('Removed from favorites');
  } else {
    state.favorites.push(song);
    showToast('Added to favorites ❤️');
  }
  localStorage.setItem('favSongs', JSON.stringify(state.favorites));
  updateStats();
  renderResults(state.allSongs);
  renderTrending(state.allSongs);
  renderRecent();
}

function addRecent(song) {
  state.recent = state.recent.filter(s => s.trackId !== song.trackId);
  state.recent.unshift(song);
  if (state.recent.length > 20) state.recent.pop();
  localStorage.setItem('recentSongs', JSON.stringify(state.recent));
  updateStats();
  renderRecent();
}

function renderTrending(songs) {
  const list = songs.slice(0, 10);
  if (!list.length) {
    trendingScroll.innerHTML = '<div style="color:var(--text-faint);padding:8px 0;font-size:0.7rem;">No trending songs</div>';
    return;
  }
  trendingScroll.innerHTML = list.map(s => `
    <div class="scroll-item" data-id="${s.trackId}">
      <img src="${s.artworkUrl100 ? s.artworkUrl100.replace('100x100','200x200') : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22140%22 height=%22140%22%3E%3Crect width=%22140%22 height=%22140%22 fill=%22%230a0a0a%22/%3E%3Ctext x=%2270%22 y=%2280%22 text-anchor=%22middle%22 font-size=%2228%22 fill=%22%23555%22%3E🎵%3C/text%3E%3C/svg%3E'}" alt="cover" loading="lazy">
      <div class="s-title">${s.trackName || 'Untitled'}</div>
      <div class="s-artist">${s.artistName || ''}</div>
      <div class="s-dur">${s.trackTimeMillis ? formatTime(s.trackTimeMillis/1000) : '--:--'}</div>
    </div>
  `).join('');
  trendingScroll.querySelectorAll('.scroll-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = parseInt(el.dataset.id);
      const song = state.allSongs.find(s => s.trackId === id);
      if (song) playSong(song, state.allSongs.indexOf(song));
    });
  });
}

function renderRecent() {
  if (!state.recent.length) {
    recentScroll.innerHTML = '<div style="color:var(--text-faint);padding:8px 0;font-size:0.7rem;">No recently played songs</div>';
    return;
  }
  recentScroll.innerHTML = state.recent.slice(0, 12).map(s => `
    <div class="scroll-item" data-id="${s.trackId}">
      <img src="${s.artworkUrl100 ? s.artworkUrl100.replace('100x100','200x200') : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22140%22 height=%22140%22%3E%3Crect width=%22140%22 height=%22140%22 fill=%22%230a0a0a%22/%3E%3Ctext x=%2270%22 y=%2280%22 text-anchor=%22middle%22 font-size=%2228%22 fill=%22%23555%22%3E🎵%3C/text%3E%3C/svg%3E'}" alt="cover" loading="lazy">
      <div class="s-title">${s.trackName || 'Untitled'}</div>
      <div class="s-artist">${s.artistName || ''}</div>
      <div class="s-dur">${s.trackTimeMillis ? formatTime(s.trackTimeMillis/1000) : '--:--'}</div>
    </div>
  `).join('');
  recentScroll.querySelectorAll('.scroll-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = parseInt(el.dataset.id);
      const song = state.recent.find(s => s.trackId === id);
      if (song) playSong(song, state.allSongs.indexOf(song));
    });
  });
}

function renderResults(songs) {
  if (!songs || songs.length === 0) {
    resultsDiv.innerHTML = `<div class="empty"><i class="fas fa-music"></i><h3>No songs found</h3><p>Try a different search</p></div>`;
    return;
  }
  let html = '';
  songs.forEach((song, idx) => {
    const img = song.artworkUrl100 ? song.artworkUrl100.replace('100x100','300x300') : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect width=%22300%22 height=%22300%22 fill=%22%230a0a0a%22/%3E%3Ctext x=%22150%22 y=%22170%22 text-anchor=%22middle%22 font-size=%2260%22 fill=%22%23555%22%3E🎵%3C/text%3E%3C/svg%3E';
    const liked = isFav(song.trackId);
    const dur = song.trackTimeMillis ? formatTime(song.trackTimeMillis/1000) : '--:--';
    html += `
      <div class="card" data-index="${idx}">
        <div class="card-img" data-idx="${idx}">
          <img src="${img}" alt="cover" loading="lazy">
          <div class="card-play" data-idx="${idx}"><i class="fas fa-play"></i></div>
          <button class="card-fav ${liked ? 'liked' : ''}" data-id="${song.trackId}"><i class="fas fa-heart"></i></button>
        </div>
        <div class="card-title">${song.trackName || 'Untitled'}</div>
        <div class="card-artist">${song.artistName || 'Unknown'}</div>
        <div class="card-album">${song.collectionName || ''}</div>
        <div class="card-dur"><i class="far fa-clock"></i> ${dur}</div>
        <div class="spacer"></div>
      </div>
    `;
  });
  resultsDiv.innerHTML = html;

  // Card Image click - plays song (only image hover)
  document.querySelectorAll('.card-img').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.card-play')) return;
      if (e.target.closest('.card-fav')) return;
      const idx = parseInt(el.dataset.idx);
      const song = songs[idx];
      if (song) playSong(song, idx);
    });
  });

  // Play button click
  document.querySelectorAll('.card-play').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(el.dataset.idx);
      const song = songs[idx];
      if (song) playSong(song, idx);
    });
  });

  // Favorite button click
  document.querySelectorAll('.card-fav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tid = parseInt(btn.dataset.id);
      const song = songs.find(s => s.trackId === tid);
      if (song) { toggleFav(song); }
    });
  });

  updateStats();
}

function playSong(song, index) {
  if (!song.previewUrl) { showToast('No preview available'); return; }
  state.currentIndex = index;
  state.audio.src = song.previewUrl;
  state.audio.load();
  state.audio.play().then(() => {
    state.isPlaying = true;
    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    playerSong.textContent = song.trackName || 'Untitled';
    playerArtist.textContent = song.artistName || 'Unknown';
    playerImg.src = song.artworkUrl100 ? song.artworkUrl100.replace('100x100','200x200') : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%23141414%22/%3E%3Ctext x=%2220%22 y=%2226%22 text-anchor=%22middle%22 font-size=%2218%22 fill=%22%23555%22%3E🎵%3C/text%3E%3C/svg%3E';
    addRecent(song);
  }).catch(() => { showToast('Playback error'); });
}

function togglePlay() {
  if (state.audio.paused) {
    state.audio.play();
    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    state.isPlaying = true;
  } else {
    state.audio.pause();
    playBtn.innerHTML = '<i class="fas fa-play"></i>';
    state.isPlaying = false;
  }
}

function nextSong() {
  if (state.allSongs.length === 0) return;
  const next = (state.currentIndex + 1) % state.allSongs.length;
  playSong(state.allSongs[next], next);
}

function prevSong() {
  if (state.allSongs.length === 0) return;
  const prev = (state.currentIndex - 1 + state.allSongs.length) % state.allSongs.length;
  playSong(state.allSongs[prev], prev);
}

state.audio.addEventListener('timeupdate', () => {
  if (state.audio.duration) {
    const progress = (state.audio.currentTime / state.audio.duration) * 100;
    progressBar.value = progress;
    currentTimeLabel.textContent = formatTime(state.audio.currentTime);
    totalTimeLabel.textContent = formatTime(state.audio.duration);
  }
});
state.audio.addEventListener('ended', nextSong);
state.audio.addEventListener('error', () => showToast('Playback error'));

progressBar.addEventListener('input', (e) => {
  if (state.audio.duration) {
    const pos = (e.target.value / 100) * state.audio.duration;
    state.audio.currentTime = pos;
  }
});

volumeControl.addEventListener('input', (e) => {
  state.audio.volume = e.target.value;
  volumeIcon.className = state.audio.volume > 0 ? 'fas fa-volume-up' : 'fas fa-volume-off';
});

playBtn.addEventListener('click', togglePlay);
prevBtn.addEventListener('click', prevSong);
nextBtn.addEventListener('click', nextSong);

async function fetchSongs(query) {
  if (!query.trim()) { state.allSongs = []; renderResults([]); renderTrending([]); renderRecent(); updateStats(); return; }
  try {
    const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=30`);
    const data = await response.json();
    state.allSongs = data.results || [];
    renderResults(state.allSongs);
    renderTrending(state.allSongs);
    renderRecent();
    updateStats();
  } catch (e) {
    showToast('Error fetching songs');
  }
}

input.addEventListener('input', (e) => {
  const val = e.target.value;
  if (val.length > 1) {
    fetchSongs(val);
  } else {
    state.allSongs = [];
    renderResults([]);
    renderTrending([]);
    renderRecent();
    updateStats();
  }
});

document.getElementById('clearBtn').addEventListener('click', () => {
  input.value = '';
  state.allSongs = [];
  renderResults([]);
  renderTrending([]);
  renderRecent();
  updateStats();
});

document.getElementById('voiceBtn').addEventListener('click', () => {
  if ('webkitSpeechRecognition' in window) {
    const recognition = new webkitSpeechRecognition();
    recognition.lang = 'ta-IN';
    recognition.onresult = (e) => {
      const q = e.results[0][0].transcript;
      input.value = q;
      fetchSongs(q);
    };
    recognition.start();
  } else {
    showToast('Voice search not supported');
  }
});

document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    const filter = chip.dataset.filter;
    if (filter === 'all') fetchSongs(input.value || 'tamil');
    else fetchSongs(filter);
  });
});

fetchSongs('tamil');