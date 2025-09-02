/** CONFIG */
const PROJECT_ID = 'tu-proyecto';
const QUERY = `
SELECT team, division, points, wins, trend
FROM \`${PROJECT_ID}.dataset.ranking\`
ORDER BY points DESC
LIMIT 500
`;

// Si prefieres Sheets como fuente (en vez de BigQuery):
const SHEET_ID = 'TU_SHEET_ID';
const SHEET_NAME = 'ranking'; // columnas: team, division, points, wins, trend

/** WEB APP */
function doGet(e) {
  const fmt = (e && e.parameter && e.parameter.format) || 'html';
  if (fmt === 'json') {
    const data = getRankingData(); // elige BQ o Sheets
    return ContentService
      .createTextOutput(JSON.stringify(data))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** DATA LAYER (elige BigQuery o Sheets) */
function getRankingData() {
  // --- BigQuery ---
  const job = BigQuery.Jobs.insert({
    configuration: { query: { query: QUERY, useLegacySql: false } }
  }, PROJECT_ID);

  const jobId = job.jobReference.jobId;
  let results;
  do {
    Utilities.sleep(400);
    results = BigQuery.Jobs.getQueryResults(PROJECT_ID, jobId);
  } while (!results.jobComplete);

  const fields = results.schema.fields.map(f => f.name);
  const rows = (results.rows || []).map(r => {
    const obj = {};
    r.f.forEach((cell, i) => obj[fields[i]] = cell.v);
    return obj;
  });
  return rows;

  // --- Sheets (alternativa) ---
  // const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  // const values = sh.getDataRange().getValues();
  // const [header, ...data] = values;
  // return data.map(row => Object.fromEntries(header.map((h,i)=>[h, row[i]])));
}