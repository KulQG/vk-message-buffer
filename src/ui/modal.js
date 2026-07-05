import {
  STORE_MESSAGES,
  STORE_REFERENCE,
  addGroup,
  addMessage,
  deleteItem,
  getBreadcrumb,
  getChildren,
  getItem,
  isDescendant,
  loadItems,
  updateItem,
} from '../utils/storage.js';
import { insertImagesIntoComposer, insertIntoComposer } from '../utils/insert.js';
import { getSharedShadow } from './shadow-host.js';

const SECTION_CONFIG = {
  [STORE_MESSAGES]: {
    title: 'Буфер сообщений',
    description: 'Группируйте шаблоны, редактируйте их и вставляйте в текущий диалог',
    itemName: 'Сообщение',
    newItemTitle: 'Новое сообщение',
    groupNotice: 'Это группа. Откройте её в списке слева, чтобы добавить внутрь сообщения или вложенные группы.',
    empty: 'Здесь пока пусто. Создайте сообщение или группу, либо выделите сообщение в VK и нажмите «В буфер».',
  },
  [STORE_REFERENCE]: {
    title: 'Личная справка',
    description: 'Храните записи, текст и фото для быстрых ответов',
    itemName: 'Запись',
    newItemTitle: 'Новая запись',
    groupNotice: 'Это группа справки. Откройте её в списке слева, чтобы добавить внутрь записи или вложенные группы.',
    empty: 'Личная справка пока пуста. Создайте группу или запись.',
  },
};

let host = null;
let headingEl = null;
let descriptionEl = null;
let newItemButtonEl = null;
let breadcrumbEl = null;
let listEl = null;
let titleEl = null;
let editorEl = null;
let previewImagesEl = null;
let statusEl = null;
let insertModeEl = null;
let parentSelectEl = null;
let groupNoticeEl = null;
let insertButtonEl = null;
let copyButtonEl = null;
let insertImagesButtonEl = null;
let addPhotosButtonEl = null;
let photoInputEl = null;
let imageViewerEl = null;
let selectedId = null;
let activeSection = STORE_MESSAGES;
let itemsBySection = {
  [STORE_MESSAGES]: [],
  [STORE_REFERENCE]: [],
};
let currentGroupBySection = {
  [STORE_MESSAGES]: null,
  [STORE_REFERENCE]: null,
};
let onClose = null;

export function isPanelOpen() {
  return Boolean(host?.classList.contains('is-open'));
}

export function openModal({ onClosed } = {}) {
  onClose = onClosed || null;
  ensureRoot();
  host.classList.add('is-open');
  refresh();
}

export function closeModal() {
  if (!host) return;
  closeImageViewer();
  host.classList.remove('is-open');
  selectedId = null;
  onClose?.();
}

export function toggleModal() {
  if (!host || !host.classList.contains('is-open')) {
    openModal();
  } else {
    closeModal();
  }
}

function ensureRoot() {
  if (host) return;

  const shadow = getSharedShadow();
  host = document.createElement('div');
  host.className = 'vmb-panel-host';
  host.innerHTML = `
    <div class="vmb-overlay" data-action="close"></div>
    <div class="vmb-panel" role="dialog" aria-label="VK Message Buffer">
      <header class="vmb-panel-header">
        <div>
          <h2 data-field="heading"></h2>
          <p data-field="description"></p>
        </div>
        <button type="button" class="vmb-icon-btn" data-action="close" title="Закрыть">×</button>
      </header>

      <div class="vmb-tabs" role="tablist" aria-label="Разделы">
        <button type="button" class="vmb-tab is-active" data-action="switch-section" data-section="messages">Буфер</button>
        <button type="button" class="vmb-tab" data-action="switch-section" data-section="reference">Личная справка</button>
      </div>

      <div class="vmb-panel-body">
        <aside class="vmb-sidebar">
          <div class="vmb-sidebar-toolbar">
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="new-group">+ Группа</button>
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="new" data-role="new-item"></button>
          </div>
          <nav class="vmb-breadcrumb" aria-label="Путь группы"></nav>
          <div class="vmb-message-list"></div>
        </aside>

        <section class="vmb-editor-pane">
          <div class="vmb-editor-toolbar">
            <label class="vmb-mode">
              <span>Режим вставки</span>
              <select data-field="insert-mode">
                <option value="append">Добавить в конец</option>
                <option value="replace">Заменить текст</option>
              </select>
            </label>
          </div>

          <label class="vmb-field">
            <span>Название</span>
            <input class="vmb-title-input" data-field="title" type="text" placeholder="Название элемента" />
          </label>

          <label class="vmb-field vmb-parent-field">
            <span>Расположение</span>
            <select data-field="parent"></select>
          </label>

          <p class="vmb-group-notice"></p>

          <textarea class="vmb-editor" placeholder="Текст..." rows="8"></textarea>
          <div class="vmb-preview-images"></div>

          <div class="vmb-editor-actions">
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="save">Сохранить</button>
            <button type="button" class="vmb-btn vmb-btn-danger" data-action="delete">Удалить</button>
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="add-photos">Добавить фото</button>
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="copy-text">Скопировать текст</button>
            <button type="button" class="vmb-btn vmb-btn-secondary" data-action="insert-images">Вставить фото</button>
            <button type="button" class="vmb-btn vmb-btn-primary" data-action="insert">Вставить в диалог</button>
          </div>
          <input type="file" data-field="photo-files" accept="image/*" multiple hidden />

          <p class="vmb-status" aria-live="polite"></p>
        </section>
      </div>

      <div class="vmb-image-viewer" hidden>
        <button type="button" class="vmb-image-viewer-backdrop" data-action="close-image" aria-label="Закрыть"></button>
        <div class="vmb-image-viewer-body">
          <button type="button" class="vmb-icon-btn" data-action="close-image" title="Закрыть">×</button>
          <img alt="" />
        </div>
      </div>
    </div>
  `;

  shadow.appendChild(host);

  headingEl = host.querySelector('[data-field="heading"]');
  descriptionEl = host.querySelector('[data-field="description"]');
  newItemButtonEl = host.querySelector('[data-role="new-item"]');
  breadcrumbEl = host.querySelector('.vmb-breadcrumb');
  listEl = host.querySelector('.vmb-message-list');
  titleEl = host.querySelector('[data-field="title"]');
  editorEl = host.querySelector('.vmb-editor');
  previewImagesEl = host.querySelector('.vmb-preview-images');
  statusEl = host.querySelector('.vmb-status');
  insertModeEl = host.querySelector('[data-field="insert-mode"]');
  parentSelectEl = host.querySelector('[data-field="parent"]');
  groupNoticeEl = host.querySelector('.vmb-group-notice');
  insertButtonEl = host.querySelector('[data-action="insert"]');
  copyButtonEl = host.querySelector('[data-action="copy-text"]');
  insertImagesButtonEl = host.querySelector('[data-action="insert-images"]');
  addPhotosButtonEl = host.querySelector('[data-action="add-photos"]');
  photoInputEl = host.querySelector('[data-field="photo-files"]');
  imageViewerEl = host.querySelector('.vmb-image-viewer');

  host.addEventListener('click', handleClick);
  editorEl.addEventListener('input', () => setStatus(''));
  titleEl.addEventListener('input', () => setStatus(''));
  photoInputEl.addEventListener('change', addSelectedPhotos);
  document.addEventListener('keydown', handleKeydown);
}

async function refresh() {
  try {
    itemsBySection[activeSection] = await loadItems(activeSection);
  } catch {
    itemsBySection[activeSection] = [];
    setStatus('Не удалось загрузить данные');
  }

  if (currentGroupId() && !getItem(currentItems(), currentGroupId())) {
    setCurrentGroupId(null);
  }

  renderAll();

  const currentChildren = getChildren(currentItems(), currentGroupId());
  if (!selectedId && currentChildren.length) {
    selectItem(currentChildren[0].id);
  } else if (selectedId) {
    selectItem(selectedId);
  } else {
    clearEditor();
  }
}

function renderAll() {
  const config = currentConfig();
  headingEl.textContent = config.title;
  descriptionEl.textContent = config.description;
  newItemButtonEl.textContent = `+ ${config.itemName}`;
  groupNoticeEl.textContent = config.groupNotice;

  host.querySelectorAll('.vmb-tab').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.section === activeSection);
  });

  renderBreadcrumb();
  renderList();
  renderParentSelect();
}

function renderBreadcrumb() {
  breadcrumbEl.innerHTML = '';

  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'vmb-breadcrumb-item';
  root.dataset.action = 'go-root';
  root.textContent = 'Все';
  breadcrumbEl.appendChild(root);

  for (const group of getBreadcrumb(currentItems(), currentGroupId())) {
    const separator = document.createElement('span');
    separator.className = 'vmb-breadcrumb-separator';
    separator.textContent = '/';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vmb-breadcrumb-item';
    button.dataset.action = 'go-group';
    button.dataset.id = group.id;
    button.textContent = group.title || 'Группа';

    breadcrumbEl.append(separator, button);
  }
}

function renderList() {
  listEl.innerHTML = '';
  const children = getChildren(currentItems(), currentGroupId());

  if (!children.length) {
    listEl.innerHTML = `<p class="vmb-empty">${currentConfig().empty}</p>`;
    return;
  }

  for (const item of children) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `vmb-message-card vmb-${item.type}${item.id === selectedId ? ' is-active' : ''}`;
    card.dataset.id = item.id;

    const preview = document.createElement('div');
    preview.className = 'vmb-message-card-preview';
    preview.textContent = getItemTitle(item);

    const meta = document.createElement('div');
    meta.className = 'vmb-message-card-meta';

    if (item.type === 'group') {
      const count = getChildren(currentItems(), item.id).length;
      meta.textContent = `Группа · ${count} элем.`;

      const open = document.createElement('span');
      open.className = 'vmb-open-group';
      open.dataset.action = 'open-group';
      open.dataset.id = item.id;
      open.textContent = 'Открыть';
      card.append(preview, meta, open);
    } else {
      const imageCount = item.images?.length || 0;
      meta.textContent = imageCount ? `${imageCount} изображ.` : 'Только текст';
      card.append(preview, meta);
    }

    listEl.appendChild(card);
  }
}

function renderParentSelect() {
  const selected = getItem(currentItems(), selectedId);
  parentSelectEl.innerHTML = '';

  const rootOption = document.createElement('option');
  rootOption.value = '';
  rootOption.textContent = 'Все';
  parentSelectEl.appendChild(rootOption);

  appendGroupOptions(null, 0, selected);
  parentSelectEl.value = selected?.parentId || currentGroupId() || '';
}

function appendGroupOptions(parentId, depth, selected) {
  for (const group of getChildren(currentItems(), parentId).filter((item) => item.type === 'group')) {
    if (selected?.type === 'group') {
      if (group.id === selected.id || isDescendant(currentItems(), group.id, selected.id)) continue;
    }

    const option = document.createElement('option');
    option.value = group.id;
    option.textContent = `${'  '.repeat(depth)}${group.title || 'Группа'}`;
    parentSelectEl.appendChild(option);
    appendGroupOptions(group.id, depth + 1, selected);
  }
}

function selectItem(id) {
  selectedId = id;
  const item = getItem(currentItems(), id);
  if (!item) {
    clearEditor();
    renderAll();
    return;
  }

  titleEl.value = getItemTitle(item);
  parentSelectEl.value = item.parentId || '';

  if (item.type === 'group') {
    editorEl.value = '';
    editorEl.hidden = true;
    previewImagesEl.innerHTML = '';
    groupNoticeEl.hidden = false;
    insertButtonEl.hidden = true;
    copyButtonEl.hidden = true;
    insertImagesButtonEl.hidden = true;
    addPhotosButtonEl.hidden = true;
  } else {
    editorEl.hidden = false;
    editorEl.value = item.text || '';
    renderImages(item.images || []);
    groupNoticeEl.hidden = true;
    insertButtonEl.hidden = activeSection !== STORE_MESSAGES;
    copyButtonEl.hidden = activeSection !== STORE_REFERENCE;
    insertImagesButtonEl.hidden = activeSection !== STORE_REFERENCE || !(item.images?.length);
    addPhotosButtonEl.hidden = false;
  }

  renderAll();
  setStatus('');
}

function clearEditor() {
  titleEl.value = '';
  editorEl.value = '';
  editorEl.hidden = false;
  previewImagesEl.innerHTML = '';
  groupNoticeEl.hidden = true;
  insertButtonEl.hidden = true;
  copyButtonEl.hidden = true;
  insertImagesButtonEl.hidden = true;
  addPhotosButtonEl.hidden = true;
  selectedId = null;
  renderParentSelect();
}

function renderImages(images) {
  previewImagesEl.innerHTML = '';
  if (!images.length) return;

  const title = document.createElement('div');
  title.className = 'vmb-preview-title';
  title.textContent = 'Изображения';
  previewImagesEl.appendChild(title);

  const grid = document.createElement('div');
  grid.className = 'vmb-preview-grid';

  images.forEach((image, index) => {
    const wrap = document.createElement('div');
    wrap.className = 'vmb-preview-item';

    const img = document.createElement('img');
    img.src = image.url;
    img.alt = image.alt || '';
    img.dataset.action = 'view-image';
    img.dataset.index = String(index);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'vmb-preview-remove';
    removeBtn.title = 'Убрать изображение';
    removeBtn.textContent = '×';
    removeBtn.dataset.index = String(index);

    wrap.append(img, removeBtn);
    grid.appendChild(wrap);
  });

  previewImagesEl.appendChild(grid);
}

function handleClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const removeBtn = target.closest('.vmb-preview-remove');
  if (removeBtn?.dataset.index != null && selectedId) {
    event.preventDefault();
    event.stopPropagation();
    removeImage(Number(removeBtn.dataset.index));
    return;
  }

  const actionTarget = target.closest('[data-action]');
  const action = actionTarget?.getAttribute('data-action');
  if (action) {
    event.preventDefault();
    event.stopPropagation();

    if (action === 'close') closeModal();
    if (action === 'close-image') closeImageViewer();
    if (action === 'switch-section') switchSection(actionTarget.dataset.section);
    if (action === 'new') createBlankMessage();
    if (action === 'new-group') createBlankGroup();
    if (action === 'save') saveCurrent();
    if (action === 'delete') removeCurrent();
    if (action === 'insert') insertCurrent();
    if (action === 'add-photos') photoInputEl.click();
    if (action === 'copy-text') copyCurrentText();
    if (action === 'insert-images') insertCurrentImages();
    if (action === 'view-image') openImageViewer(Number(actionTarget.dataset.index));
    if (action === 'go-root') openGroup(null);
    if (action === 'go-group' || action === 'open-group') openGroup(actionTarget.dataset.id);
    return;
  }

  const card = target.closest('.vmb-message-card');
  if (card?.dataset.id) {
    selectItem(card.dataset.id);
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape' || !isPanelOpen()) return;
  event.preventDefault();
  if (!imageViewerEl?.hidden) {
    closeImageViewer();
  } else {
    closeModal();
  }
}

async function switchSection(section) {
  if (![STORE_MESSAGES, STORE_REFERENCE].includes(section) || activeSection === section) return;
  activeSection = section;
  selectedId = null;
  setStatus('');
  await refresh();
}

async function createBlankMessage() {
  itemsBySection[activeSection] = await addMessage(
    {
      title: currentConfig().newItemTitle,
      text: '',
      html: '',
      images: [],
    },
    currentGroupId(),
    activeSection
  );
  selectItem(currentItems()[0].id);
  editorEl.focus();
}

async function createBlankGroup() {
  itemsBySection[activeSection] = await addGroup('Новая группа', currentGroupId(), activeSection);
  selectItem(currentItems()[0].id);
  titleEl.focus();
  titleEl.select();
}

async function saveCurrent() {
  if (!selectedId) {
    await createBlankMessage();
  }

  const item = getItem(currentItems(), selectedId);
  if (!item) return;

  const parentId = parentSelectEl.value || null;
  const title = titleEl.value.trim() || (item.type === 'group' ? 'Новая группа' : currentConfig().itemName);

  if (item.type === 'group') {
    itemsBySection[activeSection] = await updateItem(selectedId, { title, parentId }, activeSection);
    setCurrentGroupId(parentId);
    renderAll();
    selectItem(selectedId);
    setStatus('Группа сохранена');
    return;
  }

  const text = editorEl.value.trim();
  itemsBySection[activeSection] = await updateItem(
    selectedId,
    {
      title,
      parentId,
      text,
      html: text.replace(/\n/g, '<br>'),
      images: item.images || [],
    },
    activeSection
  );
  setCurrentGroupId(parentId);
  renderAll();
  selectItem(selectedId);
  setStatus(`${currentConfig().itemName} сохранено`);
}

async function removeCurrent() {
  if (!selectedId) return;

  const item = getItem(currentItems(), selectedId);
  const ok = window.confirm(
    item?.type === 'group'
      ? 'Удалить группу вместе со всеми вложенными элементами?'
      : `Удалить ${currentConfig().itemName.toLowerCase()}?`
  );
  if (!ok) return;

  itemsBySection[activeSection] = await deleteItem(selectedId, activeSection);
  selectedId = null;
  renderAll();

  const next = getChildren(currentItems(), currentGroupId())[0];
  if (next) {
    selectItem(next.id);
  } else {
    clearEditor();
  }

  setStatus('Удалено');
}

async function removeImage(index) {
  const item = getItem(currentItems(), selectedId);
  if (!item || item.type !== 'message') return;

  const images = [...(item.images || [])];
  images.splice(index, 1);
  itemsBySection[activeSection] = await updateItem(selectedId, { images }, activeSection);
  selectItem(selectedId);
}

async function addSelectedPhotos() {
  const item = getItem(currentItems(), selectedId);
  const files = [...(photoInputEl.files || [])].filter((file) => file.type.startsWith('image/'));
  photoInputEl.value = '';
  if (!item || item.type !== 'message' || !files.length) return;

  const images = [...(item.images || [])];
  for (const file of files) {
    images.push({
      url: await readFileAsDataUrl(file),
      alt: file.name,
    });
  }

  itemsBySection[activeSection] = await updateItem(selectedId, { images }, activeSection);
  selectItem(selectedId);
  setStatus('Фото добавлены');
}

async function insertCurrent() {
  const item = getItem(currentItems(), selectedId);
  if (!item || item.type !== 'message') return;

  const text = editorEl.value;
  const payload = {
    text,
    html: item.html || text.replace(/\n/g, '<br>'),
    images: item.images || [],
  };
  const mode = insertModeEl.value === 'replace' ? 'replace' : 'append';

  try {
    await insertIntoComposer(payload, mode);
    setStatus('Вставлено в поле сообщения');
    closeModal();
  } catch (error) {
    setStatus(error.message || 'Не удалось вставить сообщение');
  }
}

async function copyCurrentText() {
  const item = getItem(currentItems(), selectedId);
  if (!item || item.type !== 'message') return;

  try {
    await navigator.clipboard.writeText(editorEl.value || item.text || '');
    setStatus('Текст скопирован');
  } catch {
    setStatus('Не удалось скопировать текст');
  }
}

async function insertCurrentImages() {
  const item = getItem(currentItems(), selectedId);
  if (!item || item.type !== 'message' || !item.images?.length) return;

  try {
    await insertImagesIntoComposer(item.images);
    setStatus('Фото добавлены в поле сообщения');
    closeModal();
  } catch (error) {
    setStatus(error.message || 'Не удалось вставить фото');
  }
}

function openGroup(groupId) {
  setCurrentGroupId(groupId || null);
  selectedId = null;
  renderAll();

  const firstChild = getChildren(currentItems(), currentGroupId())[0];
  if (firstChild) {
    selectItem(firstChild.id);
  } else {
    clearEditor();
  }
}

function openImageViewer(index) {
  const item = getItem(currentItems(), selectedId);
  const image = item?.images?.[index];
  if (!imageViewerEl || !image?.url) return;

  imageViewerEl.querySelector('img').src = image.url;
  imageViewerEl.hidden = false;
}

function closeImageViewer() {
  if (!imageViewerEl) return;
  imageViewerEl.hidden = true;
  imageViewerEl.querySelector('img').removeAttribute('src');
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function currentItems() {
  return itemsBySection[activeSection] || [];
}

function currentGroupId() {
  return currentGroupBySection[activeSection] || null;
}

function setCurrentGroupId(groupId) {
  currentGroupBySection[activeSection] = groupId || null;
}

function currentConfig() {
  return SECTION_CONFIG[activeSection];
}

function getItemTitle(item) {
  return item?.title || item?.text?.slice(0, 80) || (item?.type === 'group' ? 'Группа' : 'Без текста');
}

function setStatus(text) {
  statusEl.textContent = text;
}

export async function addCapturedMessage(data) {
  activeSection = STORE_MESSAGES;
  itemsBySection[STORE_MESSAGES] = await addMessage(data, currentGroupBySection[STORE_MESSAGES], STORE_MESSAGES);
  openModal();
  selectItem(itemsBySection[STORE_MESSAGES][0].id);
  setStatus('Добавлено в буфер');
}
