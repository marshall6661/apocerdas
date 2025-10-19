let db = {};
let keys = [];

async function loadDb() {
  try {
    const resp = await fetch("dbObat.json");
    if (!resp.ok) throw new Error("Gagal memuat dbObat.json");
    db = await resp.json();
    keys = Object.keys(db);
  } catch (e) {
    document.getElementById(
      "hasil"
    ).innerHTML = `<p class="error">Gagal memuat data: ${e.message}</p>`;
  }
}

function normalize(s) {
  return s.toLowerCase().trim();
}

function searchName(q) {
  q = normalize(q);
  if (!q) return null;
  if (db[q]) return { key: q, data: db[q] };

  for (let k of keys) {
    const nama = normalize(db[k].nama || "");
    if (nama === q) return { key: k, data: db[k] };
  }

  const matches = [];
  for (let k of keys) {
    const nama = (db[k].nama || "").toLowerCase();
    if (k.includes(q) || nama.includes(q))
      matches.push({ key: k, data: db[k] });
  }

  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return matches;
  return null;
}

function renderResult(result) {
  const cont = document.getElementById("hasil");
  if (!result) {
    cont.innerHTML = `<p class="error">Data tidak ditemukan.</p>`;
    return;
  }
  if (Array.isArray(result)) {
    let html = '<h3>Beberapa hasil cocok:</h3><ul class="poin">';
    for (let r of result.slice(0, 20)) {
      html += `<li><strong>${escapeHtml(
        r.data.nama
      )}</strong> — klik <a href="#" data-key="${r.key}">detail</a></li>`;
    }
    html += "</ul>";
    cont.innerHTML = html;
    cont.querySelectorAll("a[data-key]").forEach((a) => {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        renderEntry(a.getAttribute("data-key"), db[a.getAttribute("data-key")]);
      });
    });
    return;
  }
  renderEntry(result.key, result.data);
}

function renderEntry(key, entry) {
  const cont = document.getElementById("hasil");
  let html = `<h3>${escapeHtml(entry.nama)}</h3><ul class="poin">`;
  for (let p of entry.poin) html += `<li>${p}</li>`;
  html += "</ul>";
  cont.innerHTML = html;
}

function escapeHtml(s) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c])
  );
}

// ===================== AUTOCOMPLETE PRO ===================== //
const input = document.getElementById("inputObat");
const suggestionBox = document.getElementById("suggestions");
let currentIndex = -1;

input.addEventListener("input", () => {
  const val = normalize(input.value);
  suggestionBox.innerHTML = "";
  currentIndex = -1;

  if (!val) {
    suggestionBox.style.display = "none";
    return;
  }

  const results = keys
    .map((k) => db[k].nama)
    .filter((n) => n.toLowerCase().includes(val))
    .slice(0, 10);

  if (results.length === 0) {
    suggestionBox.style.display = "none";
    return;
  }

  results.forEach((nama) => {
    const li = document.createElement("li");
    li.innerHTML = highlightMatch(nama, val);
    li.addEventListener("click", () => selectSuggestion(nama));
    suggestionBox.appendChild(li);
  });

  suggestionBox.style.display = "block";
});

function highlightMatch(text, query) {
  const regex = new RegExp(`(${query})`, "gi");
  return text.replace(regex, "<b>$1</b>");
}

function selectSuggestion(nama) {
  input.value = nama;
  suggestionBox.style.display = "none";
  const result = searchName(nama);
  renderResult(result);
}

document.addEventListener("click", (e) => {
  if (!suggestionBox.contains(e.target) && e.target !== input) {
    suggestionBox.style.display = "none";
  }
});

// Navigasi keyboard: ↑ ↓ Enter
input.addEventListener("keydown", (e) => {
  const items = suggestionBox.querySelectorAll("li");
  if (suggestionBox.style.display === "none" || items.length === 0) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    currentIndex = (currentIndex + 1) % items.length;
    updateActive(items);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    currentIndex = (currentIndex - 1 + items.length) % items.length;
    updateActive(items);
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (currentIndex >= 0 && items[currentIndex]) {
      items[currentIndex].click();
    } else {
      document.getElementById("btnCari").click();
    }
    suggestionBox.style.display = "none";
  }
});

function updateActive(items) {
  items.forEach((item, i) => {
    item.style.backgroundColor = i === currentIndex ? "#00b39f" : "";
    item.style.color = i === currentIndex ? "#000" : "#fff";
  });
}

// ===================== BUTTON CARI ===================== //
document.getElementById("btnCari").addEventListener("click", () => {
  const result = searchName(input.value);
  renderResult(result);
});

loadDb();
