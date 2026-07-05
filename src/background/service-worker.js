const STORAGE_KEYS = {
  messages: 'vmb_messages',
  reference: 'vmb_personal_reference',
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(Object.values(STORAGE_KEYS), (data) => {
    const patch = {};
    for (const key of Object.values(STORAGE_KEYS)) {
      if (!Array.isArray(data[key])) {
        patch[key] = [];
      }
    }

    if (Object.keys(patch).length) {
      chrome.storage.local.set(patch);
    }
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'vmb_get_items') {
    const key = getStorageKey(message.store);
    chrome.storage.local.get(key, (data) => {
      sendResponse({ items: data[key] || [], messages: data[key] || [] });
    });
    return true;
  }

  if (message.type === 'vmb_save_items') {
    const key = getStorageKey(message.store);
    chrome.storage.local.set({ [key]: message.items || [] }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === 'vmb_get_messages') {
    chrome.storage.local.get(STORAGE_KEYS.messages, (data) => {
      sendResponse({ messages: data[STORAGE_KEYS.messages] || [] });
    });
    return true;
  }

  if (message.type === 'vmb_save_messages') {
    chrome.storage.local.set({ [STORAGE_KEYS.messages]: message.messages || [] }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === 'vmb_fetch_image') {
    fetch(message.url, { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const blob = await response.blob();
        const mimeType = blob.type || response.headers.get('content-type') || 'image/png';
        const buffer = await blob.arrayBuffer();
        sendResponse({
          ok: true,
          dataUrl: `data:${mimeType};base64,${arrayBufferToBase64(buffer)}`,
          mimeType,
        });
      })
      .catch((error) => {
        sendResponse({ ok: false, error: error.message || 'Image fetch failed' });
      });
    return true;
  }

  return false;
});

function getStorageKey(store) {
  return STORAGE_KEYS[store] || STORAGE_KEYS.messages;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}
