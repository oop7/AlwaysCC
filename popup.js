document.addEventListener("DOMContentLoaded", () => {
  const langs = document.getElementById("languages");
  const manual = document.getElementById("prefer-manual");
  const translate = document.getElementById("translate-to");
  const status = document.getElementById("status");

  browser.storage.sync.get(["languages", "preferManual", "translateTo"]).then((r) => {
    langs.value = (r.languages || ["en"]).join(", ");
    manual.checked = r.preferManual !== false;
    translate.value = r.translateTo || "";
  });

  document.getElementById("save-btn").addEventListener("click", () => {
    const languages = langs.value.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (!languages.length) {
      status.textContent = "Enter at least one language code";
      status.style.color = "#c00";
      return;
    }
    browser.storage.sync.set({
      languages,
      preferManual: manual.checked,
      translateTo: translate.value.trim().toLowerCase(),
    }).then(() => {
      status.textContent = "Saved!";
      status.style.color = "#080";
      setTimeout(() => (status.textContent = ""), 1500);
    }).catch((e) => {
      status.textContent = "Error saving.";
      status.style.color = "#c00";
      console.error(e);
    });
  });
});
