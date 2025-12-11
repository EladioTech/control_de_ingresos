/* control_de_ingresos - script.js */
const KEY = 'control_ingresos_v1';
const JSON_NAME = 'control_de_ingresos.json';

const $fecha = document.getElementById('fecha');
const $importe = document.getElementById('importe');
const $tipo = document.getElementById('tipo');
const $cliente = document.getElementById('cliente');
const $localidad = document.getElementById('localidad');
const $metodo = document.getElementById('metodo');
const $descripcion = document.getElementById('descripcion');
const $estado = document.getElementById('estado');

const $btnAdd = document.getElementById('btnAdd');
const $btnPDF = document.getElementById('btnPDF');
const $btnExport = document.getElementById('btnExport');
const $btnImport = document.getElementById('btnImport');
const $fileInput = document.getElementById('fileInput');

const $lista = document.getElementById('lista');
const $totalGeneral = document.getElementById('total-general');
const $totalMes = document.getElementById('total-mes');

// leer/escribir localStorage
function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

function saveLocal(arr) {
  localStorage.setItem(KEY, JSON.stringify(arr));
}

// formato dd/mm/yyyy
function formatDateToDisplay(isoOrDate) {
  if(!isoOrDate) return '';
  // if input is yyyy-mm-dd (from date input) convert to dd/mm/yyyy
  if(typeof isoOrDate === 'string' && isoOrDate.includes('-')) {
    const parts = isoOrDate.split('-');
    if(parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  // try Date object
  const d = new Date(isoOrDate);
  if(isNaN(d)) return String(isoOrDate);
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// añadir ingreso
function agregarIngreso() {
  // validaciones básicas
  const fechaVal = $fecha.value;
  const importeVal = parseFloat($importe.value);
  if(!fechaVal) return alert('Elige una fecha.');
  if(isNaN(importeVal)) return alert('Introduce un importe válido.');

  const registro = {
    fecha: formatDateToDisplay(fechaVal), // guardamos como DD/MM/YYYY
    importe: Number(importeVal.toFixed(2)),
    tipo: $tipo.value,
    cliente: $cliente.value.trim(),
    localidad: $localidad.value.trim(),
    metodo: $metodo.value,
    descripcion: $descripcion.value.trim(),
    estado: $estado.value
  };

  const arr = readLocal();
  arr.push(registro);
  saveLocal(arr);
  limpiarFormulario();
  render();
}

function limpiarFormulario() {
  $fecha.value = '';
  $importe.value = '';
  $tipo.selectedIndex = 0;
  $cliente.value = '';
  $localidad.value = '';
  $metodo.selectedIndex = 0;
  $descripcion.value = '';
  $estado.selectedIndex = 0;
}

// eliminar por índice
function eliminarIngreso(index) {
  const arr = readLocal();
  if(index < 0 || index >= arr.length) return;
  if(!confirm('¿Eliminar este ingreso?')) return;
  arr.splice(index,1);
  saveLocal(arr);
  render();
}

// render tarjetas y totales
function render() {
  const arr = readLocal();
  $lista.innerHTML = '';

  // totales
  const totalGeneral = arr.reduce((s, r) => s + (Number(r.importe)||0), 0);
  $totalGeneral.textContent = totalGeneral.toFixed(2).replace('.',',' ) + ' €';

  // total mes actual (compara mes/año)
  const now = new Date();
  const curMonth = now.getMonth()+1;
  const curYear = now.getFullYear();
  const totalMes = arr.reduce((s, r) => {
    // r.fecha está en dd/mm/yyyy
    const parts = String(r.fecha).split('/');
    if(parts.length === 3) {
      const d = parseInt(parts[0],10);
      const m = parseInt(parts[1],10);
      const y = parseInt(parts[2],10);
      if(m === curMonth && y === curYear) return s + (Number(r.importe)||0);
    }
    return s;
  }, 0);
  $totalMes.textContent = totalMes.toFixed(2).replace('.',',') + ' €';

  // Mostrar de más reciente a más antiguo
  arr.slice().reverse().forEach((r, iReverse) => {
    const index = arr.length -1 - iReverse;
    const t = document.createElement('div');
    t.className = 'tarjeta';

    const estadoClass = (r.estado === 'Pagado') ? 'estado pagado' : 'estado pendiente';

    t.innerHTML = `
      <div class="campo"><span class="icono">📅</span><div><strong>Fecha:</strong> ${r.fecha}</div></div>
      <div class="campo"><span class="icono">🛠️</span><div><strong>Tipo:</strong> ${r.tipo}</div></div>
      <div class="campo"><span class="icono">👤</span><div><strong>Cliente:</strong> ${r.cliente||'-'}</div></div>
      <div class="campo"><span class="icono">🎮</span><div><strong>Localidad:</strong> ${r.localidad||'-'}</div></div>
      <div class="campo"><span class="icono">💳</span><div><strong>Método:</strong> ${r.metodo}</div></div>
      <div class="campo"><span class="icono">📝</span><div><strong>Descripción:</strong><div class="descripcion-texto">${escapeHtml(r.descripcion||'')}</div></div></div>
      <div class="campo"><span class="icono">💡</span><div><strong>Estado:</strong> <span class="${r.estado === 'Pagado' ? 'estado pagado' : 'estado pendiente'}">${r.estado}</span></div></div>
      <div class="acciones-tarjeta">
        <button class="btn" data-idx="${index}" onclick="eliminarIngreso(${index})">🗑️ Eliminar</button>
      </div>
    `;

    $lista.appendChild(t);
  });

}

// escape simple
function escapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// EXPORTAR JSON (descarga mesita_de_noche.json por defecto)
function exportJSON() {
  const arr = readLocal();
  const blob = new Blob([JSON.stringify(arr, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  // nombre con fecha opcional: mesita_de_noche_DD-MM-YYYY.json
  const now = new Date();
  const name = `control_de_ingresos_${String(now.getDate()).padStart(2,'0')}-${String(now.getMonth()+1).padStart(2,'0')}-${now.getFullYear()}.json`;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// IMPORTAR JSON - combina evitando duplicados simples
function importJSON(file) {
  if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try{
      const data = JSON.parse(e.target.result);
      if(!Array.isArray(data)) throw new Error('Formato no válido');
      const existing = readLocal();
      // deduplicación simple: comparar JSON string de cada registro
      const merged = existing.slice();
      const set = new Set(existing.map(x => JSON.stringify(x)));
      let added = 0;
      data.forEach(item => {
        const key = JSON.stringify(item);
        if(!set.has(key)) {
          merged.push(item);
          set.add(key);
          added++;
        }
      });
      saveLocal(merged);
      alert('Importado: ' + added + ' ideas añadidas (posible combinación).');
      render();
    }catch(err){
      alert('Error al leer el JSON: ' + (err.message||err));
    }
  };
  reader.readAsText(file);
}

// EXPORTAR A PDF — ventana imprimible (más fiable que depender de librerías externas)
function exportPDF() {
  const arr = readLocal();
  if(!arr.length){ alert('No hay ingresos para exportar.'); return; }

  // generamos HTML sencillo y lo imprimimos
  const html = `
  <!doctype html>
  <html>
  <head>
    <meta charset="utf-8">
    <title>Ingresos — PDF</title>
    <style>
      body{font-family:Arial,Helvetica,sans-serif;padding:20px;color:#111}
      h1{color:#0097a7}
      .item{border-bottom:1px solid #ddd;padding:8px 0}
      .small{color:#666;font-size:12px}
    </style>
  </head>
  <body>
    <h1>Control de Ingresos — Aerografía79</h1>
    ${arr.map((r,i)=>`
      <div class="item">
        <div><strong>${i+1}. ${r.tipo}</strong> — ${r.importe.toFixed(2).replace('.',',')} € — <span class="${r.estado === 'Pagado' ? 'small' : 'small'}">${r.estado}</span></div>
        <div class="small">${r.fecha} · ${r.cliente || '-'} · ${r.localidad || '-'} · ${r.metodo}</div>
        <div style="margin-top:6px">${escapeHtml(r.descripcion||'')}</div>
      </div>
    `).join('')}
    <script>window.onload = ()=>setTimeout(()=>{window.print();},200)</script>
  </body>
  </html>
  `;
  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
}

// listeners
$btnAdd.addEventListener('click', agregarIngreso);
$btnExport.addEventListener('click', exportJSON);
$btnPDF.addEventListener('click', exportPDF);
$btnImport.addEventListener('click', ()=> $fileInput.click());
$fileInput.addEventListener('change', (e)=> {
  const f = e.target.files[0];
  if(f) importJSON(f);
  e.target.value = '';
});

// inicializar
(function init(){
  // si no existe KEY, deja un ejemplo vacío (no obligatorio)
  if(!localStorage.getItem(KEY)) saveLocal([]);
  render();
})();
