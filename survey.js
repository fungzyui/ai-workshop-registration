const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwcMO6D6iH1cV5yzaxjHN_G1qjoItK51lrzu07dPiX7r1Gu5XU42vjcRiUTLKsFpxoPYQ/exec";

const form = document.querySelector("#surveyForm");
const submitButton = form.querySelector(".submit-button");
const formStatus = document.querySelector("#formStatus");
const thankYou = document.querySelector("#thankYou");

const errorMessages = {
  overall: "請選擇整體滿意度。",
  helpfulness: "請選擇幫助程度。",
  difficulty: "請選擇內容深淺程度。",
  interests: "請至少選擇一個有興趣嘅主題。",
  depth: "請選擇偏好嘅課程深度。",
  format: "請選擇上課形式。",
  timeslot: "請選擇偏好時段。",
  pay: "請選擇付費意願。",
  email: "請填寫有效 Email，或者留空。",
};

function setError(field, message) {
  const element = document.querySelector(`[data-error-for="${field}"]`);
  if (element) element.textContent = message || "";
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitButton.classList.toggle("is-loading", isLoading);
  submitButton.querySelector(".button-text").textContent = isLoading ? "提交中..." : "提交問卷";
}

function setStatus(message, type = "") {
  formStatus.textContent = message;
  formStatus.className = `form-status${type ? ` is-${type}` : ""}`;
}

function getFormData() {
  const data = new FormData(form);
  const interests = data.getAll("interests").map((value) => String(value).trim());

  return {
    overall: String(data.get("overall") || "").trim(),
    helpfulness: String(data.get("helpfulness") || "").trim(),
    difficulty: String(data.get("difficulty") || "").trim(),
    interests,
    interestsOther: String(data.get("interestsOther") || "").trim(),
    depth: String(data.get("depth") || "").trim(),
    format: String(data.get("format") || "").trim(),
    timeslot: String(data.get("timeslot") || "").trim(),
    pay: String(data.get("pay") || "").trim(),
    comments: String(data.get("comments") || "").trim(),
    email: String(data.get("email") || "").trim(),
  };
}

function validate(data) {
  const errors = {};
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!data.overall) errors.overall = errorMessages.overall;
  if (!data.helpfulness) errors.helpfulness = errorMessages.helpfulness;
  if (!data.difficulty) errors.difficulty = errorMessages.difficulty;
  if (data.interests.length === 0 && !data.interestsOther) errors.interests = errorMessages.interests;
  if (!data.depth) errors.depth = errorMessages.depth;
  if (!data.format) errors.format = errorMessages.format;
  if (!data.timeslot) errors.timeslot = errorMessages.timeslot;
  if (!data.pay) errors.pay = errorMessages.pay;
  if (data.email && !emailPattern.test(data.email)) errors.email = errorMessages.email;

  return errors;
}

async function submitSurvey(data) {
  if (GOOGLE_SCRIPT_URL.includes("PASTE_YOUR")) {
    throw new Error("Google Apps Script URL is not configured.");
  }

  const payload = {
    ...data,
    interests: data.interests.join("; "),
  };

  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    mode: "cors",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.error || "Submission failed.");
  }

  return result;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");
  clearErrors();

  const data = getFormData();
  const errors = validate(data);

  if (Object.keys(errors).length > 0) {
    Object.entries(errors).forEach(([field, message]) => setError(field, message));
    setStatus("請先填寫所有必答題（標示 *）。", "error");
    form.querySelector(`[data-error-for="${Object.keys(errors)[0]}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  try {
    setLoading(true);
    await submitSurvey(data);
    form.hidden = true;
    thankYou.hidden = false;
    thankYou.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    setStatus("暫時未能提交，請稍後再試或聯絡主辦方。", "error");
    console.error(error);
  } finally {
    setLoading(false);
  }
});
