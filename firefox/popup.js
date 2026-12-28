chrome.storage.sync.get(CF_DEFAULTS).then(s => {
  for (const key of Object.keys(CF_DEFAULTS)) {
    const box = document.getElementById(key);
    box.checked = s[key];
    box.addEventListener('change', () => chrome.storage.sync.set({ [key]: box.checked }));
  }
});
