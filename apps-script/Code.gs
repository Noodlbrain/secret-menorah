// Secret Menorah sign-up API. Paste into Extensions > Apps Script of a Google Sheet.
// Change this to your own secret phrase before deploying. Only the organizer should know it.
const ORGANIZER_KEY = "change-me";

const SHEET_NAME = "Signups";
const MAX_LEN = 40;
const MAX_SIGNUPS = 100;

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(["Name", "Joined"]);
  }
  return sh;
}

// Names in join order, one per data row (row 2 onward). Blank cells stay as "" so row numbers line up.
function rows_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).replace(/^'(?=[=+\-@])/, ""));
}

function clean_(s) {
  return String(s == null ? "" : s).trim().replace(/\s+/g, " ");
}

function same_(a, b) {
  return clean_(a).toLowerCase() === clean_(b).toLowerCase();
}

function isOpen_() {
  return PropertiesService.getScriptProperties().getProperty("open") !== "false";
}

function out_(x) {
  return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return out_({ ok: true, open: isOpen_(), names: rows_(sheet_()).filter(String) });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return out_({ ok: false, error: "invalid" });
  }
  if (!req || typeof req !== "object") return out_({ ok: false, error: "invalid" });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ ok: false, error: "busy" });
  try {
    return out_(handle_(req));
  } finally {
    lock.releaseLock();
  }
}

function handle_(req) {
  const sh = sheet_();
  if (req.action === "join") {
    const name = clean_(req.name);
    if (!name || name.length > MAX_LEN) return { ok: false, error: "invalid" };
    if (!isOpen_()) return { ok: false, error: "closed" };
    const list = rows_(sh);
    if (list.some(n => same_(n, name))) return { ok: false, error: "duplicate" };
    if (list.filter(String).length >= MAX_SIGNUPS) return { ok: false, error: "full" };
    // A leading apostrophe keeps the sheet from turning the name into a formula, number or date.
    sh.appendRow(["'" + name, new Date()]);
    return { ok: true };
  }
  if (ORGANIZER_KEY === "change-me" || req.key !== ORGANIZER_KEY) return { ok: false, error: "badkey" };
  if (req.action === "setOpen") {
    PropertiesService.getScriptProperties().setProperty("open", req.open ? "true" : "false");
    return { ok: true };
  }
  if (req.action === "remove") {
    const i = rows_(sh).findIndex(n => n && same_(n, req.name));
    if (i < 0) return { ok: false, error: "notfound" };
    sh.deleteRow(i + 2);
    return { ok: true };
  }
  return { ok: false, error: "invalid" };
}
