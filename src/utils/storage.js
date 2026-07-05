export const STORE_MESSAGES = 'messages';
export const STORE_REFERENCE = 'reference';

const STORAGE_KEYS = {
  [STORE_MESSAGES]: 'vmb_messages',
  [STORE_REFERENCE]: 'vmb_personal_reference',
};

export function generateId() {
  return `vmb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function loadItems(store = STORE_MESSAGES) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'vmb_get_items', store }, (response) => {
      if (chrome.runtime.lastError) {
        resolve([]);
        return;
      }
      resolve(normalizeItems(response?.items || response?.messages || []));
    });
  });
}

export async function saveItems(items, store = STORE_MESSAGES) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'vmb_save_items', store, items: normalizeItems(items) },
      (response) => {
        resolve(Boolean(response?.ok));
      }
    );
  });
}

export async function addMessage(entry, parentId = null, store = STORE_MESSAGES) {
  const items = await loadItems(store);
  const item = {
    id: generateId(),
    type: 'message',
    parentId,
    createdAt: Date.now(),
    ...entry,
  };
  items.unshift(item);
  await saveItems(items, store);
  return items;
}

export async function addGroup(title, parentId = null, store = STORE_MESSAGES) {
  const items = await loadItems(store);
  const item = {
    id: generateId(),
    type: 'group',
    parentId,
    title: title?.trim() || 'Новая группа',
    createdAt: Date.now(),
  };
  items.unshift(item);
  await saveItems(items, store);
  return items;
}

export async function updateItem(id, patch, store = STORE_MESSAGES) {
  const items = await loadItems(store);
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return items;

  items[index] = { ...items[index], ...patch, updatedAt: Date.now() };
  await saveItems(items, store);
  return items;
}

export async function deleteItem(id, store = STORE_MESSAGES) {
  const items = await loadItems(store);
  const removeIds = collectDescendantIds(items, id);
  removeIds.add(id);
  const next = items.filter((item) => !removeIds.has(item.id));
  await saveItems(next, store);
  return next;
}

export function getChildren(items, parentId = null) {
  return normalizeItems(items)
    .filter((item) => (item.parentId || null) === (parentId || null))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'group' ? -1 : 1;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });
}

export function getItem(items, id) {
  return normalizeItems(items).find((item) => item.id === id) || null;
}

export function getBreadcrumb(items, groupId) {
  const normalized = normalizeItems(items);
  const path = [];
  let current = getItem(normalized, groupId);
  const seen = new Set();

  while (current?.type === 'group' && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = getItem(normalized, current.parentId);
  }

  return path;
}

export function isDescendant(items, maybeDescendantId, groupId) {
  let current = getItem(items, maybeDescendantId);
  const seen = new Set();

  while (current && !seen.has(current.id)) {
    if ((current.parentId || null) === (groupId || null)) return true;
    seen.add(current.id);
    current = getItem(items, current.parentId);
  }

  return false;
}

export function normalizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    const type = item.type === 'group' ? 'group' : 'message';
    return {
      ...item,
      type,
      parentId: item.parentId || null,
      images: type === 'group' ? undefined : item.images || [],
    };
  });
}

function collectDescendantIds(items, parentId) {
  const ids = new Set();
  const queue = [parentId];

  while (queue.length) {
    const id = queue.shift();
    for (const item of items) {
      if ((item.parentId || null) === id && !ids.has(item.id)) {
        ids.add(item.id);
        queue.push(item.id);
      }
    }
  }

  return ids;
}

export const loadMessages = loadItems;
export const saveMessages = saveItems;
export const updateMessage = updateItem;
export const deleteMessage = deleteItem;

export function getStorageKey(store) {
  return STORAGE_KEYS[store] || STORAGE_KEYS[STORE_MESSAGES];
}
