import { SHADOW_STYLES } from '../content/shadow-styles.js';

const HOST_ID = 'vmb-ext-host';

let sharedShadow = null;

export function getSharedShadow() {
  if (sharedShadow) return sharedShadow;

  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('data-vmb-extension', '1');
    document.documentElement.appendChild(host);
    sharedShadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = SHADOW_STYLES;
    sharedShadow.appendChild(style);
  } else {
    sharedShadow = host.shadowRoot;
  }

  return sharedShadow;
}
