const MESSAGE_INPUT_SELECTORS = [
  '[data-testid="writebar_input"]',
  '[data-testid="mail_box_field"]',
  '.WriteBar__field [contenteditable="true"]',
  '[class*="WriteBar"] [contenteditable="true"]',
  '[class*="Composer"] [contenteditable="true"]',
  '[class*="ConvoComposer"] [contenteditable="true"]',
  '.im-chat-input--textarea [contenteditable="true"]',
  '.Composer__input [contenteditable="true"]',
  '.vkuiWriteBar__field [contenteditable="true"]',
  '.im_editable[contenteditable="true"]',
  '.reply_field[contenteditable="true"]',
  '.post_field[contenteditable="true"]',
  '[contenteditable="true"][role="textbox"]',
  '[data-lexical-editor="true"]',
  '[contenteditable="true"][aria-label*="Сообщение"]',
  '[contenteditable="true"][aria-label*="Message"]',
  '[contenteditable="true"][aria-placeholder]',
];

const DIALOG_HINT_SELECTORS = [
  '.ConvoHistory',
  '.ConvoMain',
  '[class*="ConvoHistory"]',
  '[class*="ConvoComposer"]',
  '.im-page',
  '.im-page--chat',
  '[class*="Messenger"]',
  '[class*="WriteBar"]',
  '[class*="ChatPanel"]',
  '.mail_box_container',
  '.box_im',
  '.im-chat',
];

const VK_MESSAGE_BLOCK = '.ConvoHistory__messageBlock--selected';
const VK_MESSAGE_TEXT = '.MessageText, .ConvoMessage__text';
const DIALOG_TITLE_SELECTORS = [
  '[data-testid="conversation_header"] a',
  '[data-testid="conversation_header"] [class*="Title"]',
  '[class*="ConvoHeader"] a[href]',
  '[class*="ConvoHeader"] [class*="Title"]',
  '[class*="ChatHeader"] a[href]',
  '[class*="ChatHeader"] [class*="Title"]',
  '[class*="MessengerHeader"] a[href]',
  '[class*="MessengerHeader"] [class*="Title"]',
  '.im-page--title-main',
  '.im-page--title .mem_link',
  '.mail_box_header a',
];

export function findMessageInput() {
  for (const selector of MESSAGE_INPUT_SELECTORS) {
    const nodes = document.querySelectorAll(selector);
    for (const node of nodes) {
      if (!isVisible(node)) continue;
      if (node.closest('#vmb-ext-host')) continue;
      return node;
    }
  }
  return null;
}

export function isDialogContextActive() {
  const path = location.pathname;
  if (/\/im\b|\/write|\/mail|\/gim/.test(path)) return true;
  if (findMessageInput()) return true;
  return DIALOG_HINT_SELECTORS.some((selector) => document.querySelector(selector));
}

export function findDialogUsername() {
  for (const selector of DIALOG_TITLE_SELECTORS) {
    const nodes = document.querySelectorAll(selector);
    for (const node of nodes) {
      if (!isVisible(node)) continue;
      if (node.closest('#vmb-ext-host')) continue;

      const name = cleanDialogName(node.textContent || node.getAttribute('aria-label') || '');
      if (name) return name;
    }
  }

  return getNameFromDocumentTitle();
}

function isVisible(element) {
  if (!(element instanceof HTMLElement)) return false;
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function cleanDialogName(value) {
  const name = value
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b(online|offline)\b/gi, '')
    .replace(/\b(был|была|был\(а\)|печатает|typing)\b.*$/i, '')
    .trim();

  if (!name) return '';
  if (name.length > 80) return '';
  if (/^(сообщения|messenger|vk|вконтакте)$/i.test(name)) return '';
  return name.split(' ')[0] || '';
}

function getNameFromDocumentTitle() {
  const title = document.title
    .replace(/\(\d+\)\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const parts = title
    .split(/\s[-|•]\s|—/)
    .map(cleanDialogName)
    .filter(Boolean);

  return parts.find((part) => !/^(vk|вконтакте|сообщения|messenger)$/i.test(part)) || '';
}

export function getSelectedVkMessageBlocks() {
  return [...document.querySelectorAll(VK_MESSAGE_BLOCK)];
}

export function extractFromVkMessageBlock(article) {
  if (!(article instanceof HTMLElement)) return null;

  const content = article.querySelector('.ConvoMessage__content') || article;
  const clone = content.cloneNode(true);

  clone
    .querySelectorAll(
      'button, svg, .ConvoMessage__actions, .ConvoMessageBottomInfo, .ConvoMessageHeader, .vkuiVisuallyHidden__host, [aria-hidden="true"]'
    )
    .forEach((node) => node.remove());

  const textEl = clone.querySelector(VK_MESSAGE_TEXT);
  const text = (textEl?.textContent || clone.innerText || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const images = [];
  clone.querySelectorAll('img').forEach((img) => {
    const url = img.currentSrc || img.src;
    if (!url || url.includes('check_') || url.includes('Icon')) return;
    images.push({ url, alt: img.alt || '' });
  });

  if (!text && images.length === 0) return null;

  return {
    text,
    html: textEl?.innerHTML || text.replace(/\n/g, '<br>'),
    images,
    title: text.slice(0, 80) || `Изображение (${images.length})`,
  };
}

export function extractFromSelectedVkMessages() {
  const blocks = getSelectedVkMessageBlocks();
  if (!blocks.length) return null;

  const parts = blocks.map(extractFromVkMessageBlock).filter(Boolean);
  if (!parts.length) return null;

  const text = parts.map((part) => part.text).filter(Boolean).join('\n');
  const images = parts.flatMap((part) => part.images || []);

  return {
    text,
    html: parts.map((part) => part.html).join('<br>'),
    images,
    title: text.slice(0, 80) || `Сообщений: ${parts.length}`,
  };
}

export function extractFromSelection() {
  const vkData = extractFromSelectedVkMessages();
  if (vkData) return vkData;

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null;
  }

  const range = selection.getRangeAt(0);
  const fragment = range.cloneContents();
  const container = document.createElement('div');
  container.appendChild(fragment);

  const text = container.innerText.replace(/\u00a0/g, ' ').trim();
  const html = container.innerHTML.trim();
  const images = [];

  container.querySelectorAll('img').forEach((img) => {
    const url = img.currentSrc || img.src;
    if (!url) return;
    images.push({
      url,
      alt: img.alt || '',
      width: img.naturalWidth || null,
      height: img.naturalHeight || null,
    });
  });

  if (!text && images.length === 0) return null;

  return {
    text,
    html,
    images,
    title: text.slice(0, 80) || (images.length ? `Изображение (${images.length})` : 'Сообщение'),
  };
}

export function extractFromElement(element) {
  if (!(element instanceof HTMLElement)) return null;

  const messageBlock = element.closest('.ConvoHistory__messageBlock');
  if (messageBlock) {
    return extractFromVkMessageBlock(messageBlock);
  }

  const clone = element.cloneNode(true);
  clone.querySelectorAll('button, svg, [aria-hidden="true"]').forEach((node) => node.remove());

  const text = clone.innerText.replace(/\u00a0/g, ' ').trim();
  const html = clone.innerHTML.trim();
  const images = [];

  clone.querySelectorAll('img').forEach((img) => {
    const url = img.currentSrc || img.src;
    if (!url) return;
    images.push({ url, alt: img.alt || '' });
  });

  if (!text && images.length === 0) return null;

  return {
    text,
    html,
    images,
    title: text.slice(0, 80) || `Изображение (${images.length})`,
  };
}
