const SHEET_NAME = "Registrations";
const MAX_ENROLLMENTS = 55;
const QUOTA_FULL_CODE = "QUOTA_FULL";

function doPost(event) {
  let lock;
  let lockAcquired = false;

  try {
    const data = parseRequestBody(event);
    const validated = validateRegistration(data);

    lock = LockService.getScriptLock();
    lock.waitLock(30000);
    lockAcquired = true;

    const sheet = getRegistrationSheet();
    const currentEnrollments = getEnrollmentCount(sheet);

    if (currentEnrollments >= MAX_ENROLLMENTS) {
      return jsonResponse({
        ok: false,
        code: QUOTA_FULL_CODE,
        error: "Enrollment quota is full.",
        maxEnrollments: MAX_ENROLLMENTS,
        currentEnrollments,
        remaining: 0,
      });
    }

    sheet.appendRow([
      new Date(),
      validated.name,
      validated.phone,
      validated.email,
      validated.isMember,
    ]);

    return jsonResponse({
      ok: true,
      message: "Registration saved.",
      maxEnrollments: MAX_ENROLLMENTS,
      currentEnrollments: currentEnrollments + 1,
      remaining: Math.max(MAX_ENROLLMENTS - currentEnrollments - 1, 0),
    });
  } catch (error) {
    return jsonResponse(
      {
        ok: false,
        error: error.message || "Unable to save registration.",
      },
      400
    );
  } finally {
    if (lockAcquired) {
      lock.releaseLock();
    }
  }
}

function doGet() {
  const sheet = getRegistrationSheet();
  const currentEnrollments = getEnrollmentCount(sheet);

  return jsonResponse({
    ok: true,
    message: "Registration endpoint is running.",
    maxEnrollments: MAX_ENROLLMENTS,
    currentEnrollments,
    remaining: Math.max(MAX_ENROLLMENTS - currentEnrollments, 0),
    isFull: currentEnrollments >= MAX_ENROLLMENTS,
  });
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

function validateRegistration(data) {
  const name = String(data.name || "").trim();
  const phone = String(data.phone || "").trim();
  const email = String(data.email || "").trim();
  const isMember = String(data.isMember || "").trim();

  if (!name) throw new Error("Name is required.");
  if (!phone) throw new Error("Phone is required.");
  if (!isValidEmail(email)) throw new Error("Valid email is required.");
  if (isMember !== "是" && isMember !== "否") {
    throw new Error("Member status must be yes or no.");
  }

  return {
    name,
    phone,
    email,
    isMember,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getRegistrationSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  ensureHeaderRow(sheet);
  return sheet;
}

function ensureHeaderRow(sheet) {
  const headers = ["Timestamp", "Name", "Phone", "Email", "Is Member"];
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const hasHeaders = headers.every(function (header, index) {
    return firstRow[index] === header;
  });

  if (!hasHeaders) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
}

function getEnrollmentCount(sheet) {
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return 0;
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();

  return rows.filter(function (row) {
    const name = String(row[1] || "").trim();
    const phone = String(row[2] || "").trim();
    const email = String(row[3] || "").trim();
    const isMember = String(row[4] || "").trim();

    return name && phone && email && isMember;
  }).length;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
