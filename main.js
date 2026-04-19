// ===== APIs (Open-Meteo — gratuita, sem token, dados Copernicus CAMS) =====
const GEO_API  = 'https://geocoding-api.open-meteo.com/v1/search';
const AQ_API   = 'https://air-quality-api.open-meteo.com/v1/air-quality';

// ===== DOM =====
const $ = (id) => document.getElementById(id);
const welcome     = $('welcome');
const aqiCard     = $('aqi-card');
const loadingEl   = $('loading');
const errorBox    = $('error-box');
const errorMsg    = $('error-msg');
const legendEl    = $('legend');
const suggestionsEl = $('suggestions');
const searchInput = $('search-input');
const prShortcuts = $('pr-shortcuts');

// ===== AQI LEVELS =====
const AQI_LEVELS = [
  { max: 50,       color: '#00e400', label: 'Boa',                             advice: 'A qualidade do ar é satisfatória e não apresenta risco à saúde.' },
  { max: 100,      color: '#ffff00', label: 'Moderada',                        advice: 'Qualidade aceitável. Pode haver preocupação para pessoas muito sensíveis.' },
  { max: 150,      color: '#ff7e00', label: 'Insalubre p/ grupos sensíveis',   advice: 'Pessoas sensíveis podem sofrer efeitos. O público geral não é afetado.' },
  { max: 200,      color: '#ff0000', label: 'Insalubre',                       advice: 'Todos podem começar a sentir efeitos. Reduza atividades ao ar livre.' },
  { max: 300,      color: '#8f3f97', label: 'Muito insalubre',                 advice: 'Alerta de saúde: todos podem sofrer efeitos graves. Evite sair.' },
  { max: Infinity, color: '#7e0023', label: 'Perigosa',                        advice: 'Emergência de saúde. Toda a população será afetada. Fique em casa.' },
];

function getLevel(aqi) {
  return AQI_LEVELS.find(l => aqi <= l.max) || AQI_LEVELS.at(-1);
}

// ===== AQI CALCULATION (US EPA) from raw µg/m³ =====
// Breakpoints: https://www.airnow.gov/sites/default/files/2020-05/aqi-technical-assistance-document-sept2018.pdf

function linearScale(Cp, BPlo, BPhi, Ilo, Ihi) {
  return Math.round(((Ihi - Ilo) / (BPhi - BPlo)) * (Cp - BPlo) + Ilo);
}

function pm25toAQI(pm) {
  const table = [
    [0,    12,    0,   50],
    [12.1, 35.4,  51,  100],
    [35.5, 55.4,  101, 150],
    [55.5, 150.4, 151, 200],
    [150.5,250.4, 201, 300],
    [250.5,350.4, 301, 400],
    [350.5,500.4, 401, 500],
  ];
  const cp = Math.round(pm * 10) / 10;
  for (const [lo, hi, ilo, ihi] of table) {
    if (cp <= hi) return linearScale(cp, lo, hi, ilo, ihi);
  }
  return 500;
}

function pm10toAQI(pm) {
  const table = [
    [0,    54,   0,   50],
    [55,   154,  51,  100],
    [155,  254,  101, 150],
    [255,  354,  151, 200],
    [355,  424,  201, 300],
    [425,  504,  301, 400],
    [505,  604,  401, 500],
  ];
  const cp = Math.floor(pm);
  for (const [lo, hi, ilo, ihi] of table) {
    if (cp <= hi) return linearScale(cp, lo, hi, ilo, ihi);
  }
  return 500;
}

function o3toAQI(ppb) {
  // Ozônio em ppb (1h avg)
  const table = [
    [0,   54,  0,   50],
    [55,  70,  51,  100],
    [71,  85,  101, 150],
    [86,  105, 151, 200],
    [106, 200, 201, 300],
  ];
  const cp = Math.floor(ppb);
  for (const [lo, hi, ilo, ihi] of table) {
    if (cp <= hi) return linearScale(cp, lo, hi, ilo, ihi);
  }
  return 301;
}

function no2toAQI(ppb) {
  const table = [
    [0,    53,   0,   50],
    [54,   100,  51,  100],
    [101,  360,  101, 150],
    [361,  649,  151, 200],
    [650,  1249, 201, 300],
    [1250, 1649, 301, 400],
    [1650, 2049, 401, 500],
  ];
  const cp = Math.floor(ppb);
  for (const [lo, hi, ilo, ihi] of table) {
    if (cp <= hi) return linearScale(cp, lo, hi, ilo, ihi);
  }
  return 500;
}

// Open-Meteo retorna µg/m³ para a maioria; converte O3 e NO2 de µg/m³ → ppb
const O3_MOL  = 48;   // g/mol
const NO2_MOL = 46;

function ugm3_to_ppb(ugm3, mol) {
  return (ugm3 * 24.45) / mol;
}

function calcAQI(data) {
  const candidates = [];
  if (data.pm2_5  != null) candidates.push(pm25toAQI(data.pm2_5));
  if (data.pm10   != null) candidates.push(pm10toAQI(data.pm10));
  if (data.ozone  != null) candidates.push(o3toAQI(ugm3_to_ppb(data.ozone, O3_MOL)));
  if (data.nitrogen_dioxide != null) candidates.push(no2toAQI(ugm3_to_ppb(data.nitrogen_dioxide, NO2_MOL)));
  if (candidates.length === 0) return null;
  return Math.max(...candidates);
}

// ===== GEOCODING =====
async function geocode(city) {
  const url = `${GEO_API}?name=${encodeURIComponent(city)}&count=6&language=pt&format=json`;
  const res  = await fetch(url);
  const json = await res.json();
  return json.results || [];
}

// ===== AIR QUALITY FETCH =====
async function fetchAirQuality(lat, lng) {
  const params = new URLSearchParams({
    latitude:  lat,
    longitude: lng,
    current: [
      'pm10', 'pm2_5', 'carbon_monoxide', 'nitrogen_dioxide',
      'sulphur_dioxide', 'ozone', 'uv_index', 'dust',
    ].join(','),
    hourly: 'pm2_5',
    forecast_days: 1,
    timezone: 'America/Sao_Paulo',
  });
  const res  = await fetch(`${AQ_API}?${params}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ===== RENDER =====
function renderCard(cityName, region, json) {
  const cur = json.current;
  const aqi = calcAQI(cur);

  if (aqi === null) {
    showError('Dados insuficientes para calcular o AQI desta localização.');
    return;
  }

  const level = getLevel(aqi);

  $('city-name').textContent    = cityName;
  $('station-name').textContent = region || '';
  $('updated-at').textContent   = `Atualizado: ${new Date(cur.time).toLocaleString('pt-BR')}`;

  const badge = $('aqi-badge');
  badge.style.setProperty('--aqi-color', level.color);
  $('aqi-value').textContent = aqi;

  $('aqi-marker').style.left = `${Math.min((Math.min(aqi, 500) / 500) * 100, 98)}%`;

  const tag = $('aqi-category');
  tag.style.setProperty('--aqi-color', level.color);
  tag.textContent = level.label;

  $('aqi-advice').textContent = level.advice;

  // Pollutants
  const grid = $('pollutants-grid');
  grid.innerHTML = '';

  const pollutants = [
    { key: 'pm2_5',            label: 'PM2.5',      unit: 'µg/m³' },
    { key: 'pm10',             label: 'PM10',       unit: 'µg/m³' },
    { key: 'ozone',            label: 'Ozônio O₃',  unit: 'µg/m³' },
    { key: 'nitrogen_dioxide', label: 'NO₂',        unit: 'µg/m³' },
    { key: 'sulphur_dioxide',  label: 'SO₂',        unit: 'µg/m³' },
    { key: 'carbon_monoxide',  label: 'CO',         unit: 'µg/m³' },
    { key: 'dust',             label: 'Poeira',     unit: 'µg/m³' },
    { key: 'uv_index',         label: 'Índice UV',  unit: ''      },
  ];

  pollutants.forEach(({ key, label, unit }) => {
    const v = cur[key];
    if (v == null) return;
    const card = document.createElement('div');
    card.className = 'pollutant-card';
    const display = typeof v === 'number' ? v.toFixed(v < 10 ? 1 : 0) : v;
    card.innerHTML = `
      <div class="pollutant-name">${label}</div>
      <div class="pollutant-value">${display}</div>
      <div class="pollutant-unit">${unit}</div>
    `;
    grid.appendChild(card);
  });

  hide($('weather-section'));

  hide(welcome);
  hide(errorBox);
  show(prShortcuts);
  show(aqiCard);
  show(legendEl);
}

// ===== SEARCH FLOW =====
async function searchCity(cityName) {
  showLoading();
  try {
    const results = await geocode(cityName);
    if (results.length === 0) {
      showError(`Cidade "${cityName}" não encontrada. Tente outro nome.`);
      return;
    }
    const place = results[0];
    const json  = await fetchAirQuality(place.latitude, place.longitude);
    const region = [place.admin1, place.country].filter(Boolean).join(', ');
    renderCard(place.name, region, json);
    setActiveChip(cityName);
  } catch (e) {
    showError('Falha ao obter dados. Verifique sua conexão e tente novamente.');
    console.error(e);
  } finally {
    hideLoading();
  }
}

async function searchByGeo(lat, lng) {
  showLoading();
  try {
    // Reverse geocode com Open-Meteo geocoding (busca cidade mais próxima)
    const json = await fetchAirQuality(lat, lng);
    // Tenta buscar nome via Open-Meteo reverse (não tem endpoint, usa fetch coords)
    const revUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=pt`;
    let cityName = 'Sua localização';
    let region   = '';
    try {
      const revRes  = await fetch(revUrl, { headers: { 'Accept-Language': 'pt' } });
      const revJson = await revRes.json();
      cityName = revJson.address?.city || revJson.address?.town || revJson.address?.village || revJson.address?.county || 'Sua localização';
      region   = revJson.address?.state || '';
    } catch { /* usa nome padrão */ }

    renderCard(cityName, region, json);
  } catch (e) {
    showError('Falha ao obter dados. Verifique sua conexão e tente novamente.');
    console.error(e);
  } finally {
    hideLoading();
  }
}

// ===== SUGGESTIONS =====
let suggestDebounce;

async function updateSuggestions(query) {
  if (query.length < 2) { hideSuggestions(); return; }
  try {
    const results = await geocode(query);
    if (results.length === 0) { hideSuggestions(); return; }
    suggestionsEl.innerHTML = '';
    results.slice(0, 6).forEach(place => {
      const el = document.createElement('div');
      el.className = 'suggestion-item';
      const sub = [place.admin1, place.country].filter(Boolean).join(', ');
      el.innerHTML = `<span class="sug-icon">📍</span><span style="flex:1"><strong>${place.name}</strong><br><small>${sub}</small></span>`;
      el.addEventListener('click', () => {
        searchInput.value = place.name;
        hideSuggestions();
        searchCity(place.name);
      });
      suggestionsEl.appendChild(el);
    });
    suggestionsEl.classList.remove('hidden');
  } catch {
    hideSuggestions();
  }
}

function hideSuggestions() { suggestionsEl.classList.add('hidden'); }

// ===== CITY CHIPS =====
function initCityChips() {
  document.querySelectorAll('.city-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      searchInput.value = btn.dataset.city;
      hideSuggestions();
      setActiveChip(btn.dataset.city);
      searchCity(btn.dataset.city);
    });
  });
}

function setActiveChip(label) {
  document.querySelectorAll('.city-chip').forEach(c => {
    c.classList.toggle('active', c.dataset.city === label);
  });
}

// ===== GEOLOCATION =====
function getLocation() {
  if (!navigator.geolocation) {
    showError('Geolocalização não suportada pelo navegador.');
    return;
  }
  showLoading();
  navigator.geolocation.getCurrentPosition(
    pos => searchByGeo(pos.coords.latitude, pos.coords.longitude),
    err => {
      hideLoading();
      const msgs = {
        1: 'Permissão de localização negada. Selecione uma cidade abaixo.',
        2: 'Posição indisponível. Tente novamente.',
        3: 'Tempo esgotado ao obter localização.',
      };
      showError(msgs[err.code] || 'Erro ao obter localização.');
      show(welcome);
    },
    { timeout: 10000 }
  );
}

// ===== UI HELPERS =====
function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }

function showLoading() {
  hide(aqiCard); hide(errorBox); hide(welcome); hide(legendEl); hide(prShortcuts);
  show(loadingEl);
}

function hideLoading() { hide(loadingEl); }

function showError(msg) {
  hideLoading();
  hide(aqiCard); hide(welcome); hide(prShortcuts);
  errorMsg.textContent = msg;
  show(errorBox);
}

// ===== INIT =====
function init() {
  initCityChips();

  $('btn-location').addEventListener('click', getLocation);
  $('btn-welcome-location').addEventListener('click', getLocation);

  $('btn-search').addEventListener('click', () => {
    const q = searchInput.value.trim();
    if (q) { hideSuggestions(); searchCity(q); }
  });

  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = searchInput.value.trim();
      if (q) { hideSuggestions(); searchCity(q); }
    }
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(suggestDebounce);
    suggestDebounce = setTimeout(() => updateSuggestions(searchInput.value.trim()), 350);
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.search-section')) hideSuggestions();
  });

  setActiveChip('Pato Branco');
  searchCity('Pato Branco');
}

init();
