import {
  extractFromSelection,
  extractFromSelectedVkMessages,
  getSelectedVkMessageBlocks,
} from '../utils/vk-dom.js';
import { addCapturedMessage } from './modal.js';
import { getSharedShadow } from './shadow-host.js';

let captureBar = null;
let textToolbar = null;
let hideTimer = null;
let observer = null;

export function mountSelectionToolbar() {
  mountVkCaptureBar();
  mountTextSelectionToolbar();
  startVkSelectionWatcher();
}

function mountVkCaptureBar() {
  if (captureBar) return;

  const shadow = getSharedShadow();
  captureBar = document.createElement('div');
  captureBar.className = 'vmb-capture-bar';
  captureBar.hidden = true;
  captureBar.innerHTML = `
    <span class="vmb-capture-label">Выбрано: <strong data-field="count">0</strong></span>
    <button type="button" class="vmb-capture-btn" data-action="capture-vk">
      <span aria-hidden="true">📋</span>
      <span>В буфер</span>
    </button>
  `;

  captureBar.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-action="capture-vk"]');
    if (!btn) return;

    event.preventDefault();
    event.stopPropagation();

    const data = extractFromSelectedVkMessages();
    if (!data) return;

    await addCapturedMessage(data);
    updateVkCaptureBar();
  });

  shadow.appendChild(captureBar);
}

function mountTextSelectionToolbar() {
  if (textToolbar) return;

  const shadow = getSharedShadow();
  textToolbar = document.createElement('div');
  textToolbar.className = 'vmb-selection-toolbar';
  textToolbar.hidden = true;
  textToolbar.innerHTML = `
    <button type="button" class="vmb-selection-btn" title="Добавить выделение в буфер">
      <span aria-hidden="true">📋</span>
      <span>В буфер</span>
    </button>
  `;

  textToolbar.addEventListener('mousedown', (event) => {
    event.preventDefault();
  });

  textToolbar.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const data = extractFromSelection();
    hideTextToolbar();

    if (!data) return;
    await addCapturedMessage(data);
  });

  shadow.appendChild(textToolbar);

  document.addEventListener('mouseup', handleTextSelectionChange);
  document.addEventListener('keyup', handleTextSelectionChange);
  document.addEventListener('selectionchange', handleTextSelectionChange);
  document.addEventListener('scroll', hideTextToolbar, true);
  window.addEventListener('resize', hideTextToolbar);
}

function startVkSelectionWatcher() {
  if (observer) return;

  observer = new MutationObserver(() => {
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(updateVkCaptureBar, 80);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });

  updateVkCaptureBar();
}

function updateVkCaptureBar() {
  if (!captureBar) return;

  const blocks = getSelectedVkMessageBlocks();
  const count = blocks.length;

  if (count === 0) {
    captureBar.hidden = true;
    return;
  }

  captureBar.hidden = false;
  captureBar.querySelector('[data-field="count"]').textContent = String(count);
}

function handleTextSelectionChange() {
  window.clearTimeout(hideTimer);

  hideTimer = window.setTimeout(() => {
    if (getSelectedVkMessageBlocks().length) {
      hideTextToolbar();
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      hideTextToolbar();
      return;
    }

    const data = extractFromSelection();
    if (!data) {
      hideTextToolbar();
      return;
    }

    positionTextToolbar(selection);
    textToolbar.hidden = false;
  }, 120);
}

function positionTextToolbar(selection) {
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  textToolbar.style.top = `${Math.max(12, rect.top - 44)}px`;
  textToolbar.style.left = `${Math.min(
    window.innerWidth - 160,
    Math.max(12, rect.left + rect.width / 2 - 60)
  )}px`;
}

function hideTextToolbar() {
  if (!textToolbar) return;
  textToolbar.hidden = true;
}
