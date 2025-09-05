// =============================
// Configuração Firebase
// =============================
const firebaseConfig = {
  apiKey: "AIzaSyBKqkoknMyRotOac4iUrazKKLF4y6sJ10Y",
  authDomain: "mapa-seguranca-2d15d.firebaseapp.com",
  databaseURL: "https://mapa-seguranca-2d15d-default-rtdb.firebaseio.com",
  projectId: "mapa-seguranca-2d15d",
  storageBucket: "mapa-seguranca-2d15d.appspot.com",
  messagingSenderId: "535194926650",
  appId: "1:535194926650:web:ef89bf1a865e9b949e7f03",
  measurementId: "G-FBC6NX752Z"
};
firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const alertasRef = database.ref("alertas");

// =============================
// Inicializar Leaflet
// =============================
const map = L.map("map").setView([-23.5505, -46.6333], 12);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap contributors",
}).addTo(map);

const markersByType = {
  Assalto: L.layerGroup().addTo(map),
  Acidente: L.layerGroup().addTo(map),
  Violência: L.layerGroup().addTo(map),
  Outro: L.layerGroup().addTo(map)
};

// =============================
// Funções auxiliares
// =============================
function adicionarMarcador(alerta) {
  const marker = L.marker([alerta.latitude, alerta.longitude])
    .bindPopup(
      `<b>${alerta.tipo}</b><br>
       ${alerta.rua || ""}, ${alerta.municipio || ""}, ${alerta.cidade || ""} - ${alerta.estado || ""}<br>
       <small>${alerta.data}</small>`
    );
  if (markersByType[alerta.tipo]) {
    markersByType[alerta.tipo].addLayer(marker);
  }
}

function adicionarLinhaTabela(alerta) {
  const tabela = document.getElementById("alertaTable").getElementsByTagName("tbody")[0];
  const row = tabela.insertRow();

  row.insertCell(0).innerText = alerta.tipo;
  row.insertCell(1).innerText = alerta.descricao;
  row.insertCell(2).innerText = alerta.estado || "";
  row.insertCell(3).innerText = alerta.cidade || "";
  row.insertCell(4).innerText = alerta.municipio || "";
  row.insertCell(5).innerText = alerta.rua || "";
  row.insertCell(6).innerText = alerta.latitude;
  row.insertCell(7).innerText = alerta.longitude;
  row.insertCell(8).innerText = alerta.data;
}

// =============================
// Geocodificação reversa
// =============================
async function obterEndereco(lat, lng) {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`, {
    headers: { "User-Agent": "MapaSeguranca/1.0 (seuemail@exemplo.com)" }
  });
  const data = await res.json();
  const address = data.address || {};
  return {
    estado: address.state || "",
    cidade: address.city || address.town || "",
    municipio: address.suburb || "",
    rua: address.road || ""
  };
}

// =============================
// Captura localização automática
// =============================
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(async (position) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    document.getElementById("latitude").value = lat;
    document.getElementById("longitude").value = lng;

    const endereco = await obterEndereco(lat, lng);
    document.getElementById("estado").value = endereco.estado;
    document.getElementById("cidade").value = endereco.cidade;
    document.getElementById("municipio").value = endereco.municipio;
    document.getElementById("rua").value = endereco.rua;
  });
}

// =============================
// Envio do formulário
// =============================
document.getElementById("alertaForm").addEventListener("submit", async function(e) {
  e.preventDefault();

  const tipo = document.getElementById("tipo").value;
  const descricao = document.getElementById("descricao").value;
  const latitude = parseFloat(document.getElementById("latitude").value);
  const longitude = parseFloat(document.getElementById("longitude").value);
  const estado = document.getElementById("estado").value;
  const cidade = document.getElementById("cidade").value;
  const municipio = document.getElementById("municipio").value;
  const rua = document.getElementById("rua").value;
  const data = new Date().toLocaleString();

  const alerta = { tipo, descricao, latitude, longitude, estado, cidade, municipio, rua, data };

  const novoAlertaRef = alertasRef.push();
  novoAlertaRef.set(alerta)
    .then(() => {
      adicionarMarcador(alerta);
      adicionarLinhaTabela(alerta);
      document.getElementById("descricao").value = "";
      alert("Alerta registrado com sucesso!");
    })
    .catch(err => console.error("Erro ao salvar:", err));
});

// =============================
// Carregar alertas existentes
// =============================
alertasRef.on("child_added", function(snapshot) {
  const alerta = snapshot.val();
  adicionarMarcador(alerta);
  adicionarLinhaTabela(alerta);
});

// =============================
// Selecionar ponto clicando no mapa
// =============================
map.on("click", async function(e) {
  const lat = e.latlng.lat;
  const lng = e.latlng.lng;

  document.getElementById("latitude").value = lat;
  document.getElementById("longitude").value = lng;

  const endereco = await obterEndereco(lat, lng);
  document.getElementById("estado").value = endereco.estado;
  document.getElementById("cidade").value = endereco.cidade;
  document.getElementById("municipio").value = endereco.municipio;
  document.getElementById("rua").value = endereco.rua;
});

// =============================
// Filtrar alertas
// =============================
document.querySelectorAll("#filtros button").forEach(btn => {
  btn.addEventListener("click", () => {
    const tipo = btn.getAttribute("data-tipo");
    for (const key in markersByType) {
      if (tipo === "Todos" || key === tipo) {
        map.addLayer(markersByType[key]);
      } else {
        map.removeLayer(markersByType[key]);
      }
    }
  });
});

// =============================
// Centralizar no usuário
// =============================
document.getElementById("centralizar").addEventListener("click", () => {
  const lat = parseFloat(document.getElementById("latitude").value);
  const lng = parseFloat(document.getElementById("longitude").value);
  if (!isNaN(lat) && !isNaN(lng)) {
    map.setView([lat, lng], 16);
    L.popup()
      .setLatLng([lat, lng])
      .setContent("Você está aqui!")
      .openOn(map);
  } else {
    alert("Localização não disponível.");
  }
});

// =============================
// Limpar alertas do painel
// =============================
document.getElementById("limpar").addEventListener("click", () => {
  // Limpar marcadores
  for (const key in markersByType) {
    markersByType[key].clearLayers();
  }

  // Limpar tabela
  const tabela = document.getElementById("alertaTable").getElementsByTagName("tbody")[0];
  tabela.innerHTML = "";

  alert("Alertas removidos do painel e mapa (não apagados do Firebase).");
});
