/** ===== CONFIG ===== */
const SHEET_ID   = 'PON_AQUI_TU_SHEET_ID'; // lo que va entre /d/ y /edit en la URL
const SHEET_NAME = 'ranking';               // pestaña con los datos
// La primera fila debe tener cabecera: team, division, points, wins, trend, ...

/** ===== ROUTER ===== */
function doGet(e) {
  const fmt = (e && e.parameter && e.parameter.format) || 'html';
  try {
    if (fmt === 'json') {
      const data = getRankingDataFromSheet();
      return ContentService
        .createTextOutput(JSON.stringify(data))
        .setMimeType(ContentService.MimeType.JSON);
    }
    // HTML (client) – permite embed en Sites
    return HtmlService.createTemplateFromFile('index')
      .evaluate()
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    console.error('doGet error:', err);
    const msg = JSON.stringify({ error: true, message: String(err) });
    return ContentService.createTextOutput(msg)
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/** ===== DATA LAYER (Sheets) ===== */
function getRankingDataFromSheet() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  if (!sh) throw new Error(`No existe la hoja "${SHEET_NAME}" en el Sheet ${SHEET_ID}`);
  const values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];
  const [header, ...rows] = values;
  const data = rows
    .filter(r => r.some(v => v !== '' && v !== null)) // evita filas totalmente vacías
    .map(row => Object.fromEntries(header.map((h, i) => [String(h).trim(), row[i]])));
  return data;
}