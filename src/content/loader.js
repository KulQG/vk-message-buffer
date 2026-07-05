import(chrome.runtime.getURL('src/content/main.js')).catch((error) => {
  console.error('[VK Message Buffer] module load failed:', error);
});
