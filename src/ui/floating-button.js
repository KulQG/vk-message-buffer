import { toggleModal } from './modal.js';
import { getSharedShadow } from './shadow-host.js';

let button = null;

export function mountFloatingButton() {
  if (button) return button;

  const shadow = getSharedShadow();
  button = document.createElement('button');
  button.type = 'button';
  button.className = 'vmb-floating-btn';
  button.title = 'Открыть буфер сообщений';
  button.innerHTML = `
    <span aria-hidden="true">📋</span>
    <span>Буфер</span>
  `;

  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      toggleModal();
    } catch (error) {
      console.error('[VK Message Buffer]', error);
    }
  });

  shadow.appendChild(button);
  return button;
}

export function showFloatingButton() {
  mountFloatingButton().classList.add('is-visible');
}

export function hideFloatingButton() {
  button?.classList.remove('is-visible');
}
