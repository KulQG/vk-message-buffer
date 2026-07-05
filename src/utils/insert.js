import { findDialogUsername, findMessageInput } from './vk-dom.js';

export async function insertIntoComposer(payload, mode = 'append') {
  const input = findMessageInput();
  if (!input) {
    throw new Error('Поле ввода сообщения не найдено. Откройте диалог VK.');
  }

  input.focus();
  const resolvedPayload = resolveTemplateVariables(payload);

  if (mode === 'replace') {
    await clearComposer(input);
  } else {
    moveCaretToEnd(input);
  }

  const textPayload = { ...resolvedPayload, images: [] };
  const inserted = await tryPaste(input, textPayload);
  if (!inserted) {
    await tryInputEvents(input, textPayload);
  }

  if (resolvedPayload.images?.length) {
    const uploaded = await uploadImages(input, resolvedPayload.images);
    if (!uploaded) {
      const pasted = await tryImagePaste(input, resolvedPayload.images);
      if (!pasted) {
        throw new Error('Текст вставлен, но изображения не удалось прикрепить к сообщению VK.');
      }
    }
  }

  return true;
}

export async function insertImagesIntoComposer(images) {
  const input = findMessageInput();
  if (!input) {
    throw new Error('Поле ввода сообщения не найдено. Откройте диалог VK.');
  }

  input.focus();
  const uploaded = await uploadImages(input, images || []);
  if (uploaded) return true;

  const pasted = await tryImagePaste(input, images || []);
  if (pasted) return true;

  throw new Error('Не удалось прикрепить изображения к сообщению VK.');
}

function resolveTemplateVariables(payload) {
  const username = findDialogUsername();
  if (!username) return payload;

  return {
    ...payload,
    text: replaceUsername(payload.text, username),
    html: replaceUsername(payload.html, escapeHtml(username)),
  };
}

function replaceUsername(value, username) {
  return typeof value === 'string' ? value.replaceAll('{{username}}', username) : value;
}

function moveCaretToEnd(input) {
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(input);
  range.collapse(false);
  selection?.removeAllRanges();
  selection?.addRange(range);
}

async function clearComposer(input) {
  selectAll(input);

  if (document.execCommand('delete', false)) return;

  input.dispatchEvent(
    new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'deleteContentBackward',
    })
  );

  if (input.textContent?.trim()) {
    input.textContent = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

function selectAll(input) {
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(input);
  selection?.removeAllRanges();
  selection?.addRange(range);
}

async function tryPaste(input, payload) {
  const html = buildHtml(payload);
  const text = payload.text || '';

  try {
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    if (html) dt.setData('text/html', html);
    await addImagesToDataTransfer(dt, payload.images || []);

    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });

    input.dispatchEvent(pasteEvent);
    if (!pasteEvent.defaultPrevented) {
      document.execCommand('insertHTML', false, html || escapeHtml(text));
    }

    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  } catch {
    return false;
  }
}

async function addImagesToDataTransfer(dataTransfer, images) {
  for (const [index, image] of images.entries()) {
    if (!image?.url) continue;

    try {
      const file = await fetchImageFile(image, index);
      dataTransfer.items.add(file);
    } catch {
      // VK may still accept the text/html image fallback below.
    }
  }
}

async function uploadImages(input, images) {
  const files = await getImageFiles(images);
  if (!files.length) return false;

  const fileInput = findImageFileInput(input);
  if (!fileInput) return false;

  try {
    const dt = new DataTransfer();
    const canAddMany = fileInput.multiple || files.length === 1;
    for (const file of canAddMany ? files : [files[0]]) {
      dt.items.add(file);
    }

    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('input', { bubbles: true }));
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  } catch (error) {
    console.warn('[VK Message Buffer] image upload failed:', error);
    return false;
  }
}

async function tryImagePaste(input, images) {
  try {
    const dt = new DataTransfer();
    await addImagesToDataTransfer(dt, images);
    if (!dt.files.length) return false;

    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });
    input.dispatchEvent(pasteEvent);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  } catch {
    return false;
  }
}

async function getImageFiles(images) {
  const files = [];
  for (const [index, image] of images.entries()) {
    try {
      files.push(await fetchImageFile(image, index));
    } catch (error) {
      console.warn('[VK Message Buffer] image fetch failed:', image?.url, error);
    }
  }
  return files;
}

async function fetchImageFile(image, index) {
  if (image.url?.startsWith('data:')) {
    const mimeType = normalizeImageMime(image.url.match(/^data:([^;]+)/)?.[1]);
    const blob = dataUrlToBlob(image.url, mimeType);
    return new File([blob], getImageFileName(image.alt || '', mimeType, index), {
      type: mimeType,
    });
  }

  const response = await fetchImageThroughBackground(image.url);
  const mimeType = normalizeImageMime(response.mimeType);
  if (!mimeType.startsWith('image/')) {
    throw new Error(`Unsupported image type: ${mimeType}`);
  }

  const blob = dataUrlToBlob(response.dataUrl, mimeType);
  return new File([blob], getImageFileName(image.url, mimeType, index), {
    type: mimeType,
  });
}

function fetchImageThroughBackground(url) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'vmb_fetch_image', url }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      if (!response?.ok || !response.dataUrl) {
        reject(new Error(response?.error || 'Image fetch failed'));
        return;
      }

      resolve(response);
    });
  });
}

function findImageFileInput(input) {
  const composer = input.closest(
    '[class*="WriteBar"], [class*="Composer"], [class*="ConvoComposer"], .im-chat-input, .mail_box_container'
  );
  const scoped = composer ? [...composer.querySelectorAll('input[type="file"]')] : [];
  const global = [...document.querySelectorAll('input[type="file"]')];
  const candidates = [...scoped, ...global].filter((node, index, all) => {
    if (!(node instanceof HTMLInputElement)) return false;
    if (node.closest('#vmb-ext-host')) return false;
    if (all.indexOf(node) !== index) return false;
    const accept = (node.accept || '').toLowerCase();
    return !accept || accept.includes('image') || accept.includes('jpg') || accept.includes('jpeg') || accept.includes('png');
  });

  return candidates[0] || null;
}

async function tryInputEvents(input, payload) {
  const text = payload.text || '';
  const html = buildHtml(payload);

  if (html && html !== escapeHtml(text)) {
    input.dispatchEvent(
      new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertFromPaste',
        dataTransfer: createDataTransfer(html, text),
      })
    );
  }

  for (const char of text) {
    input.dispatchEvent(
      new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: char,
      })
    );
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: char,
      })
    );
  }

  for (const image of payload.images || []) {
    await insertImageFallback(input, image.url);
  }
}

function createDataTransfer(html, text) {
  const dt = new DataTransfer();
  dt.setData('text/html', html);
  dt.setData('text/plain', text);
  return dt;
}

async function insertImageFallback(input, url) {
  const imgHtml = `<img src="${url}" alt="" />`;
  document.execCommand('insertHTML', false, imgHtml);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function buildHtml(payload) {
  if (payload.html?.trim()) {
    const sanitized = sanitizeHtml(payload.html, payload.images);
    return `${sanitized}${buildMissingImageHtml(payload.images || [], sanitized)}`;
  }

  const parts = [];
  if (payload.text) {
    parts.push(escapeHtml(payload.text).replace(/\n/g, '<br>'));
  }

  parts.push(buildImageHtml(payload.images || []));

  return parts.join('');
}

function buildImageHtml(images) {
  return images
    .filter((image) => image?.url)
    .map((image) => `<img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.alt || '')}" />`)
    .join('');
}

function buildMissingImageHtml(images, html) {
  return buildImageHtml(images.filter((image) => image?.url && !html.includes(image.url)));
}

function getImageFileName(url, mimeType, index) {
  const extension = mimeType.split('/')[1]?.split(';')[0] || 'png';
  if (url && !url.includes('://') && /\.[a-z0-9]{2,5}$/i.test(url)) {
    return url;
  }

  try {
    const pathname = new URL(url).pathname;
    const name = pathname.split('/').pop();
    if (name && /\.[a-z0-9]{2,5}$/i.test(name)) return name;
  } catch {
    // Fall back to a generated filename below.
  }
  return `vk-buffer-image-${index + 1}.${extension}`;
}

function normalizeImageMime(mimeType) {
  const type = (mimeType || '').split(';')[0].trim().toLowerCase();
  if (type === 'image/jpg') return 'image/jpeg';
  return type || 'image/png';
}

function dataUrlToBlob(dataUrl, fallbackMimeType) {
  const [header, base64] = dataUrl.split(',');
  const mimeType = header.match(/^data:([^;]+)/)?.[1] || fallbackMimeType;
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mimeType });
}

function sanitizeHtml(html, images) {
  const template = document.createElement('template');
  template.innerHTML = html;

  template.content.querySelectorAll('script, style, iframe').forEach((node) => node.remove());

  const allowedImages = new Set((images || []).map((item) => item.url));
  template.content.querySelectorAll('img').forEach((img) => {
    const url = img.currentSrc || img.src;
    if (allowedImages.size && !allowedImages.has(url)) {
      img.remove();
    }
  });

  return template.innerHTML;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
