// Secret Menorah sign-up API. Paste into Extensions > Apps Script of a Google Sheet.
// Change this to your own secret phrase before deploying. Only the organizer should know it.
const ORGANIZER_KEY = "change-me";

const SHEET_NAME = "Signups";
const DRAW_SHEET = "Draw";
const MAX_LEN = 40;
const MAX_SIGNUPS = 100;

function tab_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
  }
  return sh;
}

function sheet_() { return tab_(SHEET_NAME, ["Name", "Joined"]); }
function drawSheet_() { return tab_(DRAW_SHEET, ["Giver", "Link code"]); }

function unquote_(v) {
  return String(v).replace(/^'(?=[=+\-@])/, "");
}

function okPair_(p) {
  return Array.isArray(p) && p.length === 2 &&
    typeof p[0] === "string" && p[0].trim() !== "" && p[0].length <= MAX_LEN &&
    typeof p[1] === "string" && p[1].length <= 600 && /^m-[0-9a-f]+$/i.test(p[1]);
}

// Names in join order, one per data row (row 2 onward). Blank cells stay as "" so row numbers line up.
function rows_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 1).getValues().map(r => unquote_(r[0]));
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
  if (req.action === "getDraw") {
    const ds = drawSheet_(), n = ds.getLastRow() - 1;
    if (n < 1) return { ok: true, draw: null };
    return { ok: true, draw: ds.getRange(2, 1, n, 2).getValues().map(r => [unquote_(r[0]), String(r[1])]) };
  }
  if (req.action === "saveDraw") {
    const d = req.draw;
    if (!Array.isArray(d) || d.length < 1 || d.length > MAX_SIGNUPS || !d.every(okPair_)) return { ok: false, error: "invalid" };
    const ds = drawSheet_();
    ds.clearContents();
    ds.appendRow(["Giver", "Link code"]);
    ds.getRange(2, 1, d.length, 2).setValues(d.map(p => ["'" + p[0], p[1]]));
    return { ok: true };
  }
  return { ok: false, error: "invalid" };
}
