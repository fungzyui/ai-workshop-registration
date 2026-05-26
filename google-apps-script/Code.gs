const SHEET_NAME = "Registrations";

function doPost(event) {
  try {
    const data = parseRequestBody(event);
    const validated = validateRegistration(data);
    const sheet = getRegistrationSheet();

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
    });
  } catch (error) {
    return jsonResponse(
      {
        ok: false,
        error: error.message || "Unable to save registration.",
      },
      400
    );
  }
}

function doGet() {
  return jsonResponse({
    ok: true,
    message: "Registration endpoint is running.",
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

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
