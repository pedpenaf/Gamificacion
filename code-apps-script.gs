/** ========== CONFIG ========== **/
const SHEET_ID   = 'PON_AQUI_TU_SHEET_ID';   // ID entre /d/ y /edit
const SHEET_NAME = 'ranking';                // nombre de la pestaña

/** ========== ROUTER ========== **/
function doGet(e) {
  try {
    const p = e?.parameter || {};
    const fmt = (p.format || 'html').toLowerCase();

    if (fmt === 'json') {
      return jsonResponse(getRows());
    }
    if (fmt === 'stats') {
      return jsonResponse(getStats());
    }

    // HTML app (permitir embed)
    return HtmlService.createTemplateFromFile('index')
      .evaluate()
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .setTitle('DEVStar – Panel');
  } catch (err) {
    console.error('doGet error:', err);
    return jsonResponse({ error: true, message: String(err) }, 500);
  }
}

/** ========== DATA LAYER ========== **/
function getRows() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  if (!sh) throw new Error(`No existe la hoja "${SHEET_NAME}"`);

  const values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];

  const [header, ...rows] = values;
  const data = rows
    .filter(r => r.some(v => v !== '' && v !== null))
    .map(row => Object.fromEntries(header.map((h, i) => [String(h).trim(), row[i]])));

  // Tipar numéricos (por si en Sheets están como texto)
  const numKeys = ["racha", "Puntos Julio 2025", "Puntos Agosto 2025", "Puntos Totales"];
  for (const obj of data) {
    for (const k of numKeys) {
      const v = obj[k];
      obj[k] = (v === '' || v == null) ? null : Number(v);
    }
  }
  return data;
}

/** Stats agregadas para pestaña "Estadísticas" */
function getStats() {
  const rows = getRows();
  const totalEquipos = rows.length;

  // agregados
  let sumJul = 0, sumAgo = 0, sumTot = 0;
  const porUol1 = {}; // { uol1: { equipos, total } }
  const porSN1  = {}; // { sn1:  { equipos, total } }

  for (const r of rows) {
    sumJul += Number(r["Puntos Julio 2025"])  || 0;
    sumAgo += Number(r["Puntos Agosto 2025"]) || 0;
    sumTot += Number(r["Puntos Totales"])     || 0;

    const u = (r.uol1 ?? '').toString().trim();
    const s = (r.SN1  ?? '').toString().trim();

    if (u) {
      porUol1[u] = porUol1[u] || { uol1: u, equipos: 0, total: 0 };
      porUol1[u].equipos += 1;
      porUol1[u].total   += Number(r["Puntos Totales"]) || 0;
    }
    if (s) {
      porSN1[s] = porSN1[s] || { SN1: s, equipos: 0, total: 0 };
      porSN1[s].equipos += 1;
      porSN1[s].total   += Number(r["Puntos Totales"]) || 0;
    }
  }

  // Top 10 por puntos
  const top10 = [...rows]
    .sort((a,b) => (b["Puntos Totales"]||0) - (a["Puntos Totales"]||0))
    .slice(0, 10)
    .map((r, i) => ({ pos: i+1, SN2: r.SN2, total: r["Puntos Totales"], uol1: r.uol1, SN1: r.SN1 }));

  return {
    totalEquipos,
    sumJul, sumAgo, sumTot,
    porUol1: Object.values(porUol1).sort((a,b)=>b.total-a.total),
    porSN1 : Object.values(porSN1 ).sort((a,b)=>b.total-a.total),
    top10
  };
}

/** ========== HELPERS ========== **/
function jsonResponse(obj, code) {
  const out = ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
  if (code && out.setResponseCode) out.setResponseCode(code);
  return out;
}

// Para incluir plantillas parciales si más adelante añades varios HTML
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}