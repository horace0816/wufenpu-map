const WUFENPU_CENTER = [25.0469, 121.5801];
const csvUrl = "merchants.csv";
const fallbackMerchants = [
  {
    id: "1",
    name: "五分埔商圈中心",
    category: "地標",
    address: "台北市信義區永吉路443巷一帶",
    lat: "25.04690",
    lng: "121.58010",
    phone: "",
    note: "示範中心點；請依實際商家補上精準座標"
  },
  {
    id: "2",
    name: "五分埔服飾街入口",
    category: "服飾",
    address: "台北市信義區永吉路443巷9弄",
    lat: "25.04735",
    lng: "121.57955",
    phone: "",
    note: "示範資料；可替換為實際店家"
  },
  {
    id: "3",
    name: "85度C台北永吉",
    category: "餐飲",
    address: "台北市信義區永吉路269號",
    lat: "25.04535",
    lng: "121.57510",
    phone: "",
    note: "示範資料；座標請發布前再次核對"
  },
  {
    id: "4",
    name: "松山車站",
    category: "交通",
    address: "台北市信義區松山路11號",
    lat: "25.04920",
    lng: "121.57762",
    phone: "",
    note: "鄰近五分埔與饒河街夜市"
  },
  {
    id: "5",
    name: "捷運後山埤站",
    category: "交通",
    address: "台北市信義區忠孝東路五段",
    lat: "25.04506",
    lng: "121.58255",
    phone: "",
    note: "可步行前往五分埔商圈"
  }
];

const map = L.map("map", {
  zoomControl: true,
  scrollWheelZoom: true
}).setView(WUFENPU_CENTER, 17);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 20,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

const markersLayer = L.layerGroup().addTo(map);
const searchInput = document.querySelector("#searchInput");
const merchantList = document.querySelector("#merchantList");
const resultCount = document.querySelector("#resultCount");
const locateBtn = document.querySelector("#locateBtn");
const chips = [...document.querySelectorAll(".chip")];

let merchants = [];
let activeCategory = "全部";
let activeMarkers = new Map();

loadMerchants();

searchInput.addEventListener("input", render);

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((item) => item.classList.remove("active"));
    chip.classList.add("active");
    activeCategory = chip.dataset.category;
    render();
  });
});

locateBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("這台裝置不支援定位功能。");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const coords = [position.coords.latitude, position.coords.longitude];
      L.circleMarker(coords, {
        radius: 8,
        color: "#0f766e",
        fillColor: "#0f766e",
        fillOpacity: 0.85
      }).addTo(map).bindPopup("你目前的位置").openPopup();
      map.setView(coords, 18);
    },
    () => alert("無法取得定位。請確認瀏覽器已允許位置權限。"),
    { enableHighAccuracy: true, timeout: 8000 }
  );
});

async function loadMerchants() {
  try {
    const response = await fetch(csvUrl);
    if (!response.ok) throw new Error("CSV not found");
    const text = await response.text();
    merchants = parseCsv(text).filter((row) => row.name && row.lat && row.lng);
    render();
  } catch (error) {
    merchants = fallbackMerchants;
    resultCount.textContent = "無法讀取 merchants.csv，已改用內建示範資料。";
    render();
    console.error(error);
  }
}

function parseCsv(text) {
  const rows = text.trim().split(/\r?\n/).map(parseCsvLine);
  const headers = rows.shift();
  return rows.map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] || ""])));
}

function parseCsvLine(line) {
  const values = [];
  let current = "";
  let insideQuote = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      insideQuote = !insideQuote;
    } else if (char === "," && !insideQuote) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

function render() {
  const keyword = normalize(searchInput.value);
  const filtered = merchants.filter((merchant) => {
    const matchesCategory = activeCategory === "全部" || merchant.category === activeCategory;
    const haystack = normalize(`${merchant.name} ${merchant.category} ${merchant.address} ${merchant.note}`);
    return matchesCategory && haystack.includes(keyword);
  });

  resultCount.textContent = keyword
    ? `找到 ${filtered.length} 筆符合「${searchInput.value}」的資料`
    : `目前顯示 ${filtered.length} 筆資料`;

  renderList(filtered);
  renderMarkers(filtered);
}

function renderList(items) {
  merchantList.innerHTML = "";

  if (!items.length) {
    merchantList.innerHTML = '<p class="merchant-meta">沒有符合的結果。請換個關鍵字，或在 merchants.csv 新增這間商家。</p>';
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((merchant) => {
    const button = document.createElement("button");
    button.className = "merchant-card";
    button.type = "button";
    button.innerHTML = `
      <span class="badge">${escapeHtml(merchant.category)}</span>
      <strong>${escapeHtml(merchant.name)}</strong>
      <span class="merchant-meta">${escapeHtml(merchant.address)}</span>
      <span class="merchant-meta">${escapeHtml(merchant.note || "")}</span>
    `;
    button.addEventListener("click", () => focusMerchant(merchant.id));
    fragment.appendChild(button);
  });

  merchantList.appendChild(fragment);
}

function renderMarkers(items) {
  markersLayer.clearLayers();
  activeMarkers = new Map();

  items.forEach((merchant) => {
    const marker = L.marker([Number(merchant.lat), Number(merchant.lng)])
      .bindPopup(popupHtml(merchant));
    marker.addTo(markersLayer);
    activeMarkers.set(merchant.id, marker);
  });

  if (items.length > 1) {
    const bounds = L.latLngBounds(items.map((merchant) => [Number(merchant.lat), Number(merchant.lng)]));
    map.fitBounds(bounds, { padding: [34, 34], maxZoom: 18 });
  } else if (items.length === 1) {
    map.setView([Number(items[0].lat), Number(items[0].lng)], 18);
  }
}

function focusMerchant(id) {
  const marker = activeMarkers.get(id);
  if (!marker) return;
  map.setView(marker.getLatLng(), 19);
  marker.openPopup();
}

function popupHtml(merchant) {
  const query = encodeURIComponent(`${merchant.name} ${merchant.address}`);
  return `
    <p class="popup-title">${escapeHtml(merchant.name)}</p>
    <p class="popup-text">${escapeHtml(merchant.category)}</p>
    <p class="popup-text">${escapeHtml(merchant.address)}</p>
    ${merchant.phone ? `<p class="popup-text">${escapeHtml(merchant.phone)}</p>` : ""}
    ${merchant.note ? `<p class="popup-text">${escapeHtml(merchant.note)}</p>` : ""}
    <a class="popup-link" href="https://www.google.com/maps/search/?api=1&query=${query}" target="_blank" rel="noreferrer">用 Google 地圖導航</a>
  `;
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
