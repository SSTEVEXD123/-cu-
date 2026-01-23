const API = "https://api.jamendo.com/v3.0/tracks";
const CLIENT_ID = "9713c7de";

const audio = document.getElementById("audio");
const mini = document.getElementById("miniPlayer");
const cover = document.getElementById("cover");
const title = document.getElementById("title");
const artist = document.getElementById("artist");

let likes = JSON.parse(localStorage.getItem("likes") || "[]");

function showView(v) {
  document.querySelectorAll(".view").forEach(s => s.classList.add("hidden"));
  document.getElementById(v).classList.remove("hidden");
}

function playSong(src, img, t, a) {
  audio.src = src;
  audio.play();
  cover.src = img;
  title.textContent = t;
  artist.textContent = a;
  mini.style.display = "flex";
}

function togglePlay() {
  audio.paused ? audio.play() : audio.pause();
}

function searchJamendo() {
  const q = document.getElementById("query").value;
  fetch(`${API}?client_id=${CLIENT_ID}&format=json&limit=10&search=${q}`)
    .then(r => r.json())
    .then(d => {
      const res = document.getElementById("results");
      res.innerHTML = "";
      d.results.forEach(s => {
        res.innerHTML += `
          <div class="song">
            <img src="${s.album_image}">
            <div onclick="playSong('${s.audio}','${s.album_image}','${s.name}','${s.artist_name}')">
              ${s.name}<br><small>${s.artist_name}</small>
            </div>
            <button onclick='like(${JSON.stringify(s)})'>❤️</button>
          </div>`;
      });
    });
}

function like(song) {
  likes.push(song);
  localStorage.setItem("likes", JSON.stringify(likes));
  loadLikes();
}

function loadLikes() {
  const l = document.getElementById("likes");
  l.innerHTML = "";
  likes.forEach(s => {
    l.innerHTML += `
      <div class="song">
        <img src="${s.album_image}">
        <div onclick="playSong('${s.audio}','${s.album_image}','${s.name}','${s.artist_name}')">
          ${s.name}
        </div>
      </div>`;
  });
}

function uploadMP3(e) {
  const file = e.target.files[0];
  const url = URL.createObjectURL(file);
  document.getElementById("localSongs").innerHTML += `
    <div class="song" onclick="playSong('${url}','icon-192.webp','${file.name}','Local')">
      🎵 ${file.name}
    </div>`;
}

loadLikes();