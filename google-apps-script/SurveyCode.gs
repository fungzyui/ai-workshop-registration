const SHEET_NAME = "Survey";

const HEADERS = [
  "Timestamp",
  "整體滿意度",
  "幫助程度",
  "內容深淺",
  "有興趣主題",
  "其他主題",
  "偏好深度",
  "上課形式",
  "偏好時段",
  "付費意願",
  "意見",
  "Email",
];

function doPost(event) {
  let lock;
  let lockAcquired = false;

  try {
    const data = parseRequestBody(event);
    const validated = validateSurvey(data);

    lock = LockService.getScriptLock();
    lock.waitLock(30000);
    lockAcquired = true;

    const sheet = getSurveySheet();
    sheet.appendRow([
      new Date(),
      validated.overall,
      validated.helpfulness,
      validated.difficulty,
      validated.interests,
      validated.interestsOther,
      validated.depth,
      validated.format,
      validated.timeslot,
      validated.pay,
      validated.comments,
      validated.email,
    ]);

    return jsonResponse({ ok: true, message: "Survey saved." });
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: error.message || "Unable to save survey.",
    });
  } finally {
    if (lockAcquired) {
      lock.releaseLock();
    }
  }
}

function doGet() {
  return jsonResponse({ ok: true, message: "Survey endpoint is running." });
}

function parseRequestBody(event) {
  if (!event || !event.postData || !event.postData.contents) {
    throw new Error("Missing request body.");
  }

  try {
    return JSON.parse(event.postData.contents);
  } catch (error) {
    throw new Error("Invalid JSON body.");
  }
}

function validateSurvey(data) {
  const overall = String(data.overall || "").trim();
  const helpfulness = String(data.helpfulness || "").trim();
  const difficulty = String(data.difficulty || "").trim();
  const interests = String(data.interests || "").trim();
  const interestsOther = String(data.interestsOther || "").trim();
  const depth = String(data.depth || "").trim();
  const format = String(data.format || "").trim();
  const timeslot = String(data.timeslot || "").trim();
  const pay = String(data.pay || "").trim();
  const comments = String(data.comments || "").trim();
  const email = String(data.email || "").trim();

  if (!overall) throw new Error("Overall rating is required.");
  if (!helpfulness) throw new Error("Helpfulness rating is required.");
  if (!difficulty) throw new Error("Difficulty is required.");
  if (!interests && !interestsOther) throw new Error("At least one interest is required.");
  if (!depth) throw new Error("Preferred depth is required.");
  if (!format) throw new Error("Format is required.");
  if (!timeslot) throw new Error("Timeslot is required.");
  if (!pay) throw new Error("Pay preference is required.");
  if (email && !isValidEmail(email)) throw new Error("Valid email is required.");

  return {
    overall,
    helpfulness,
    difficulty,
    interests,
    interestsOther,
    depth,
    format,
    timeslot,
    pay,
    comments,
    email,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getSurveySheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  ensureHeaderRow(sheet);
  return sheet;
}

function ensureHeaderRow(sheet) {
  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const hasHeaders = HEADERS.every(function (header, index) {
    return firstRow[index] === header;
  });

  if (!hasHeaders) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
