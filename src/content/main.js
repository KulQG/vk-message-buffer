import { isDialogContextActive } from '../utils/vk-dom.js';
import { showFloatingButton, hideFloatingButton, mountFloatingButton } from '../ui/floating-button.js';
import { mountSelectionToolbar } from '../ui/selection-toolbar.js';
import { openModal } from '../ui/modal.js';

const ROOT_FLAG = '__vmbExtensionBooted';

function shouldActivateInFrame() {
  if (document.querySelector('.ConvoHistory, .ConvoMain, [class*="ConvoHistory"]')) {
    return true;
  }

  if (window !== window.top) {
    return false;
  }

  return /\/im\b|\/write|\/mail|\/gim/.test(location.pathname);
}

function boot() {
  if (window[ROOT_FLAG] || !shouldActivateInFrame()) return;
  window[ROOT_FLAG] = true;

  try {
    mountFloatingButton();
    mountSelectionToolbar();
    startDialogWatcher();
    console.info('[VK Message Buffer] активирован');
  } catch (error) {
    console.error('[VK Message Buffer] ошибка запуска:', error);
  }
}

function startDialogWatcher() {
  let visible = false;

  const update = () => {
    const shouldShow = isDialogContextActive();
    if (shouldShow === visible) return;
    visible = shouldShow;
    if (shouldShow) {
      showFloatingButton();
    } else {
      hideFloatingButton();
    }
  };

  update();

  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'],
  });

  window.addEventListener('popstate', update);
  window.addEventListener('hashchange', update);

  const originalPushState = history.pushState.bind(history);
  const originalReplaceState = history.replaceState.bind(history);

  history.pushState = (...args) => {
    originalPushState(...args);
    update();
  };

  history.replaceState = (...args) => {
    originalReplaceState(...args);
    update();
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'vmb_open_modal') {
    openModal();
    sendResponse({ ok: true });
  }
  return true;
});

function tryBoot() {
  if (window[ROOT_FLAG] || !shouldActivateInFrame()) return;
  boot();
}

function watchForMessengerMount() {
  tryBoot();

  const bootObserver = new MutationObserver(tryBoot);
  bootObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', watchForMessengerMount);
} else {
  watchForMessengerMount();
}
