/* ============================================================
   Task Manager — app.js
   Vanilla ES6+ JavaScript. All CRUD wired to the FastAPI backend.
   Base URL: http://localhost:8000/api/items
   ============================================================ */

(() => {
  'use strict';

  const API_BASE_URL = 'http://localhost:8000/api/items';

  /* ---------- DOM references ---------- */
  const statusBanner = document.getElementById('status-banner');
  const statusText = document.createElement('span');
  const bannerDismiss = document.createElement('button');

  const createForm = document.getElementById('create-form');
  const createTitleInput = document.getElementById('create-title');
  const createDescriptionInput = document.getElementById('create-description');
  const createSubmitButton = document.getElementById('create-submit');

  const loadingIndicator = document.getElementById('loading-indicator');
  const emptyState = document.getElementById('empty-state');
  const itemList = document.getElementById('item-list');
  const itemCount = document.getElementById('item-count');

  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');
  const editIdInput = document.getElementById('edit-id');
  const editTitleInput = document.getElementById('edit-title');
  const editDescriptionInput = document.getElementById('edit-description');
  const editCancelButton = document.getElementById('edit-cancel');
  const editSaveButton = document.getElementById('edit-save');

  let statusBannerTimer = null;
  let lastFocusedElement = null;

  /* ---------- Status banner helpers ---------- */

  function buildBannerDismiss() {
    bannerDismiss.type = 'button';
    bannerDismiss.className = 'banner-dismiss';
    bannerDismiss.setAttribute('aria-label', 'Dismiss message');
    bannerDismiss.textContent = '×'; // ×
    bannerDismiss.addEventListener('click', hideStatusBanner);
  }

  function showStatusBanner(message, type = 'info', autoHideMs = 0) {
    statusBanner.classList.remove('error', 'success', 'info');
    statusBanner.classList.add(type);
    statusText.textContent = message;
    statusBanner.replaceChildren(statusText, bannerDismiss);
    statusBanner.hidden = false;

    if (statusBannerTimer) {
      clearTimeout(statusBannerTimer);
      statusBannerTimer = null;
    }
    if (autoHideMs > 0) {
      statusBannerTimer = setTimeout(hideStatusBanner, autoHideMs);
    }
  }

  function hideStatusBanner() {
    statusBanner.hidden = true;
    statusBanner.replaceChildren();
    if (statusBannerTimer) {
      clearTimeout(statusBannerTimer);
      statusBannerTimer = null;
    }
  }

  function showErrorMessage(message) {
    showStatusBanner(message, 'error');
  }

  function showSuccessMessage(message) {
    showStatusBanner(message, 'success', 3000);
  }

  /* ---------- Loading state ---------- */

  function setLoading(visible) {
    loadingIndicator.hidden = !visible;
  }

  /* ---------- Fetch helpers ---------- */

  async function apiRequest(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options
      });
    } catch (networkError) {
      // fetch() itself failed: server unreachable, CORS blocked, offline, etc.
      throw new Error('Could not reach the server at ' + API_BASE_URL + '. Is the backend running?');
    }

    if (!response.ok) {
      let detail = 'Request failed with status ' + response.status + '.';
      try {
        const errorBody = await response.json();
        if (errorBody && typeof errorBody.detail === 'string') {
          detail = errorBody.detail;
        }
      } catch (parseError) {
        // Response body was not JSON; keep the generic message.
      }
      throw new Error(detail);
    }

    // 204-style or empty bodies: return null instead of failing on json().
    const rawText = await response.text();
    if (!rawText) {
      return null;
    }
    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      throw new Error('Server returned an invalid JSON response.');
    }
  }

  /* ---------- Rendering ---------- */

  function formatTimestamp(isoString) {
    if (!isoString) {
      return '';
    }
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
      return isoString;
    }
    return parsed.toLocaleString();
  }

  /**
   * Build a single <li> item card.
   * All user-provided text is set via textContent (never innerHTML) to avoid XSS.
   */
  function renderItem(item) {
    const listItem = document.createElement('li');
    listItem.className = 'item-card';
    listItem.dataset.id = String(item.id);
    if (item.is_completed) {
      listItem.classList.add('completed');
    }

    // Complete toggle
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.className = 'item-toggle';
    toggle.dataset.action = 'toggle';
    toggle.dataset.id = String(item.id);
    toggle.checked = Boolean(item.is_completed);
    toggle.setAttribute('aria-label', 'Mark "' + item.title + '" as ' + (item.is_completed ? 'incomplete' : 'complete'));

    // Body: title, description, meta
    const body = document.createElement('div');
    body.className = 'item-body';

    const title = document.createElement('h3');
    title.className = 'item-title';
    title.textContent = item.title;
    body.appendChild(title);

    if (item.description) {
      const description = document.createElement('p');
      description.className = 'item-description';
      description.textContent = item.description;
      body.appendChild(description);
    }

    const meta = document.createElement('p');
    meta.className = 'item-meta';
    const createdLabel = formatTimestamp(item.created_at);
    meta.textContent = createdLabel ? 'Created: ' + createdLabel : '';
    if (meta.textContent) {
      body.appendChild(meta);
    }

    // Actions: edit + delete
    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'item-action';
    editButton.dataset.action = 'edit';
    editButton.dataset.id = String(item.id);
    editButton.textContent = 'Edit';
    editButton.setAttribute('aria-label', 'Edit task "' + item.title + '"');

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'item-action';
    deleteButton.dataset.action = 'delete';
    deleteButton.dataset.id = String(item.id);
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', 'Delete task "' + item.title + '"');

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    listItem.appendChild(toggle);
    listItem.appendChild(body);
    listItem.appendChild(actions);
    return listItem;
  }

  function renderItems(items) {
    itemList.replaceChildren();

    const count = Array.isArray(items) ? items.length : 0;
    itemCount.textContent = count === 1 ? '1 task' : count + ' tasks';

    if (count === 0) {
      emptyState.hidden = false;
      itemList.hidden = true;
      return;
    }

    emptyState.hidden = true;
    itemList.hidden = false;
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      fragment.appendChild(renderItem(item));
    });
    itemList.appendChild(fragment);
  }

  function setItemBusy(itemId, busy) {
    const card = itemList.querySelector('li[data-id="' + String(itemId) + '"]');
    if (!card) {
      return;
    }
    card.classList.toggle('deleting', busy);
    card.querySelectorAll('button, input').forEach((control) => {
      control.disabled = busy;
    });
  }

  /* ---------- Data loading ---------- */

  async function loadItems() {
    setLoading(true);
    emptyState.hidden = true;
    try {
      const items = await apiRequest(API_BASE_URL, { method: 'GET' });
      renderItems(Array.isArray(items) ? items : []);
      hideStatusBanner();
    } catch (error) {
      renderItems([]);
      showErrorMessage('Failed to load tasks: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Create ---------- */

  async function handleCreateSubmit(event) {
    event.preventDefault();

    const title = createTitleInput.value.trim();
    const description = createDescriptionInput.value.trim();

    if (!title) {
      showErrorMessage('Please enter a title for the task.');
      createTitleInput.focus();
      return;
    }

    createSubmitButton.disabled = true;
    try {
      await apiRequest(API_BASE_URL, {
        method: 'POST',
        body: JSON.stringify({ title: title, description: description || null })
      });
      createForm.reset();
      showSuccessMessage('Task added successfully.');
      await loadItems();
    } catch (error) {
      showErrorMessage('Failed to create task: ' + error.message);
    } finally {
      createSubmitButton.disabled = false;
    }
  }

  /* ---------- Toggle complete ---------- */

  async function handleToggleComplete(checkbox) {
    const itemId = checkbox.dataset.id;
    const card = checkbox.closest('li[data-id]');
    const wasChecked = !checkbox.checked; // value before the change

    setItemBusy(itemId, true);
    try {
      await apiRequest(API_BASE_URL + '/' + encodeURIComponent(itemId), {
        method: 'PUT',
        body: JSON.stringify({ is_completed: checkbox.checked })
      });
      await loadItems();
    } catch (error) {
      // Revert the checkbox to its previous state.
      checkbox.checked = wasChecked;
      if (card) {
        card.classList.toggle('completed', wasChecked);
      }
      showErrorMessage('Failed to update task: ' + error.message);
      setItemBusy(itemId, false);
    }
  }

  /* ---------- Edit (modal) ---------- */

  function openEditModal(item) {
    lastFocusedElement = document.activeElement;
    editIdInput.value = String(item.id);
    editTitleInput.value = item.title || '';
    editDescriptionInput.value = item.description || '';
    editModal.hidden = false;
    document.body.classList.add('modal-open');
    editTitleInput.focus();
  }

  function closeEditModal() {
    editModal.hidden = true;
    document.body.classList.remove('modal-open');
    editForm.reset();
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  async function findItemById(itemId) {
    try {
      return await apiRequest(API_BASE_URL + '/' + encodeURIComponent(itemId), { method: 'GET' });
    } catch (error) {
      showErrorMessage('Failed to open editor: ' + error.message);
      return null;
    }
  }

  async function handleEditSubmit(event) {
    event.preventDefault();

    const itemId = editIdInput.value;
    const title = editTitleInput.value.trim();
    const description = editDescriptionInput.value.trim();

    if (!title) {
      showErrorMessage('Please enter a title for the task.');
      editTitleInput.focus();
      return;
    }

    editSaveButton.disabled = true;
    try {
      await apiRequest(API_BASE_URL + '/' + encodeURIComponent(itemId), {
        method: 'PUT',
        // PLAN.md types PUT description as str (not str|null), so send an
        // empty string rather than null when the field is cleared.
        body: JSON.stringify({ title: title, description: description })
      });
      closeEditModal();
      showSuccessMessage('Task updated successfully.');
      await loadItems();
    } catch (error) {
      showErrorMessage('Failed to update task: ' + error.message);
    } finally {
      editSaveButton.disabled = false;
    }
  }

  /* ---------- Delete ---------- */

  async function handleDelete(itemId) {
    const confirmed = window.confirm('Are you sure you want to delete this task? This cannot be undone.');
    if (!confirmed) {
      return;
    }

    setItemBusy(itemId, true);
    try {
      await apiRequest(API_BASE_URL + '/' + encodeURIComponent(itemId), { method: 'DELETE' });
      const card = itemList.querySelector('li[data-id="' + String(itemId) + '"]');
      if (card) {
        card.remove();
      }
      showSuccessMessage('Task deleted.');
      // Refetch so counts and ordering stay in sync with the server.
      await loadItems();
    } catch (error) {
      setItemBusy(itemId, false);
      showErrorMessage('Failed to delete task: ' + error.message);
      // If the item was already gone (404), refresh to clear stale UI.
      if (error.message.indexOf('404') !== -1) {
        await loadItems();
      }
    }
  }

  /* ---------- Event delegation for the item list ---------- */

  function handleListChange(event) {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.dataset.action === 'toggle') {
      handleToggleComplete(target);
    }
  }

  function handleListClick(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.dataset.action === 'edit') {
      const itemId = target.dataset.id;
      const card = target.closest('li[data-id]');
      if (!itemId || !card) {
        return;
      }
      // Prefer fresh server data; fall back to what is already rendered.
      findItemById(itemId).then((item) => {
        if (item) {
          openEditModal(item);
          return;
        }
        // Build a minimal fallback from the card so the editor can still open.
        const title = card.querySelector('.item-title');
        const description = card.querySelector('.item-description');
        openEditModal({
          id: itemId,
          title: title ? title.textContent : '',
          description: description ? description.textContent : ''
        });
      });
      return;
    }

    if (target.dataset.action === 'delete') {
      const itemId = target.dataset.id;
      if (itemId) {
        handleDelete(itemId);
      }
    }
  }

  /* ---------- Modal keyboard / backdrop handling ---------- */

  function handleKeydown(event) {
    if (event.key === 'Escape' && !editModal.hidden) {
      closeEditModal();
    }
  }

  function handleBackdropClick(event) {
    if (event.target === editModal) {
      closeEditModal();
    }
  }

  /* ---------- Wire up ---------- */

  buildBannerDismiss();

  createForm.addEventListener('submit', handleCreateSubmit);
  editForm.addEventListener('submit', handleEditSubmit);
  editCancelButton.addEventListener('click', closeEditModal);
  editModal.addEventListener('click', handleBackdropClick);
  document.addEventListener('keydown', handleKeydown);

  itemList.addEventListener('change', handleListChange);
  itemList.addEventListener('click', handleListClick);

  loadItems();
})();
