var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const checkmark = '<svg width="28" height="28" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor"><path vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/></svg>';
function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop().split(";").shift();
  }
}
__name(getCookie, "getCookie");
const cp = window.clientVars?.cookiePrefix || "";
const transferNowSelector = '[data-l10n-id="index.transferSessionNow"]';
const setSessionTransferErrorVisible = /* @__PURE__ */ __name((id, visible) => {
  const element = document.getElementById(id);
  if (element) element.style.display = visible ? "block" : "none";
}, "setSessionTransferErrorVisible");
const safeJson = /* @__PURE__ */ __name(async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
}, "safeJson");
const isValidTransferId = /* @__PURE__ */ __name((id) => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id), "isValidTransferId");
const createTransferId = /* @__PURE__ */ __name(async () => {
  try {
    const response = await fetch("./tokenTransfer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prefsHttp: getCookie(`${cp}prefsHttp`) || getCookie("prefsHttp")
      })
    });
    const data = await safeJson(response);
    if (!response.ok || data == null || typeof data !== "object") return null;
    return isValidTransferId(data.id) ? data.id : null;
  } catch {
    return null;
  }
}, "createTransferId");
function handleTransferOfSession() {
  const transferNowButton = document.querySelector(transferNowSelector);
  transferNowButton.addEventListener("click", async () => {
    const originalButtonContent = transferNowButton.innerHTML;
    setSessionTransferErrorVisible("transfer-session-error", false);
    const copyLinkSectionBefore = document.getElementById("copy-link-section");
    if (copyLinkSectionBefore) copyLinkSectionBefore.style.display = "none";
    transferNowButton.style.display = "inline-flex";
    transferNowButton.style.alignItems = "center";
    transferNowButton.style.justifyContent = "center";
    transferNowButton.disabled = true;
    const transferId = await createTransferId();
    const currentButton = document.querySelector(transferNowSelector);
    const copyLinkSection = document.getElementById("copy-link-section");
    const copyButton = document.querySelector("#copy-link-section .btn-secondary");
    if (transferId == null || !copyLinkSection || !copyButton) {
      if (copyLinkSection) copyLinkSection.style.display = "none";
      transferNowButton.innerHTML = originalButtonContent;
      transferNowButton.disabled = false;
      setSessionTransferErrorVisible("transfer-session-error", true);
      return;
    }
    copyLinkSection.style.display = "block";
    copyButton.disabled = false;
    copyButton.onclick = async () => {
      await navigator.clipboard.writeText(transferId);
      copyButton.style.display = "inline-flex";
      copyButton.style.alignItems = "center";
      copyButton.style.justifyContent = "center";
      copyButton.innerHTML = `${checkmark}`;
      copyButton.disabled = true;
    };
    const button = currentButton ?? transferNowButton;
    button.style.display = "inline-flex";
    button.style.alignItems = "center";
    button.style.justifyContent = "center";
    button.innerHTML = `${checkmark}`;
    button.disabled = true;
  });
}
__name(handleTransferOfSession, "handleTransferOfSession");
let redeemPending = false;
const updateRedeemButtonState = /* @__PURE__ */ __name(() => {
  const button = document.getElementById("transferSessionButton");
  const input = document.getElementById("codeInput");
  if (!button) return;
  button.disabled = redeemPending || !isValidTransferId(input?.value);
}, "updateRedeemButtonState");
async function redeemTransferCode(code) {
  if (redeemPending || !isValidTransferId(code)) return;
  redeemPending = true;
  setSessionTransferErrorVisible("receive-session-error", false);
  updateRedeemButtonState();
  let redeemed = false;
  try {
    const response = await fetch(`./tokenTransfer/${encodeURIComponent(code)}`, {
      method: "GET"
    });
    const data = await safeJson(response);
    redeemed = response.ok && data != null && typeof data === "object" && data.ok === true;
  } catch {
    redeemed = false;
  }
  if (redeemed) {
    window.location.reload();
    return;
  }
  redeemPending = false;
  updateRedeemButtonState();
  setSessionTransferErrorVisible("receive-session-error", true);
}
__name(redeemTransferCode, "redeemTransferCode");
const handleSettingsButtonClick = /* @__PURE__ */ __name(() => {
  const settingsButton = document.querySelector(".settings-button");
  const settingsDialog = document.getElementById("settings-dialog");
  let initialSettingsHtml;
  settingsDialog.addEventListener("click", (e) => {
    if (e.target === settingsDialog) {
      settingsDialog.close();
      settingsDialog.innerHTML = initialSettingsHtml;
      handleMenuBarClicked();
      handleTransferOfSession();
    }
  });
  settingsButton.addEventListener("click", () => {
    initialSettingsHtml = settingsDialog.innerHTML;
    settingsDialog.showModal();
  });
}, "handleSettingsButtonClick");
const handleMenuBarClicked = /* @__PURE__ */ __name(() => {
  const menuBar = document.getElementById("button-bar");
  menuBar.querySelectorAll("button").forEach((button, index) => {
    button.addEventListener("click", () => {
      menuBar.querySelectorAll("button").forEach((btn) => btn.classList.remove("active-btn"));
      button.classList.add("active-btn");
      const sections = document.querySelectorAll("#settings-dialog > div");
      sections.forEach((section, index2) => index2 >= 1 && (section.style.display = "none"));
      sections[index + 1].style.display = "block";
    });
  });
  const transferSessionButton = document.getElementById("transferSessionButton");
  const codeInputField = document.getElementById("codeInput");
  if (transferSessionButton && codeInputField) {
    transferSessionButton.addEventListener("click", () => {
      redeemTransferCode(codeInputField.value);
    });
  }
  if (codeInputField) {
    codeInputField.addEventListener("input", () => {
      setSessionTransferErrorVisible("receive-session-error", false);
      updateRedeemButtonState();
    });
  }
  updateRedeemButtonState();
}, "handleMenuBarClicked");
window.addEventListener("load", () => {
  handleSettingsButtonClick();
  handleMenuBarClicked();
  handleTransferOfSession();
});
