function createProfiles(onSwitch, warn) {
  const STORAGE_KEY = 'arabic.profiles.v1';
  const ANIMALS = ['🐱', '🐶', '🦊', '🐻', '🐼', '🐨', '🦁', '🐯'];

  function generateId() {
    if (typeof crypto !== 'undefined') {
      if (typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
      if (typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
      }
    }
    return 'p_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  function getDefaultData() {
    return {
      active: 'first',
      items: [{ id: 'first', name: 'Ученик', icon: 0 }]
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultData();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed?.items)) return getDefaultData();
      const items = [];
      for (const item of parsed.items) {
        if (!item || typeof item.id !== 'string' || !/^[a-z0-9_-]+$/i.test(item.id) ||
            items.some(p => p.id === item.id) || typeof item.name !== 'string' || !item.name.trim()) continue;
        items.push({id:item.id, name:item.name.trim().slice(0,18),
          icon: ANIMALS[item.icon] && Number.isInteger(item.icon) ? item.icon : 0});
      }
      if (!items.length) return getDefaultData();
      const active = items.some(i => i.id === parsed.active) ? parsed.active : items[0].id;
      return { active, items };
    } catch {
      return getDefaultData();
    }
  }

  function commit(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      profileError.textContent = 'Не удалось сохранить. Проверьте доступ к памяти браузера.';
      warn();
      return false;
    }
    const changed = next.active !== tabActiveId;
    data = next;
    tabActiveId = data.active;
    updateHeaderUI();
    renderList();
    dialog.close();
    if (changed) onSwitch();
    return true;
  }

  let data = loadData();
  let tabActiveId = data.active;
  let editingId = null;
  let selectedIconIndex = 0;

  const panel = document.getElementById('profilePanel');
  const profileBtn = document.getElementById('profileBtn');
  const dialog = document.getElementById('profilesDialog');
  const profileList = document.getElementById('profileList');
  const addProfileBtn = document.getElementById('addProfile');
  const profileForm = document.getElementById('profileForm');
  const profileNameInput = document.getElementById('profileName');
  const iconsContainer = document.getElementById('icons');
  const profileError = document.getElementById('profileError');
  const formTitle = document.getElementById('formTitle');
  const cancelEditBtn = document.getElementById('cancelEdit');
  const deleteBtn = document.getElementById('deleteProfile');
  const title = document.getElementById('profileTitle');
  const deletePanel = document.getElementById('deletePanel');
  const deleteName = document.getElementById('deleteName');
  const cancelDelete = document.getElementById('cancelDelete');
  const confirmDelete = document.getElementById('confirmDelete');
  const closeProfilesBtn = document.getElementById('closeProfiles');
  const avatarEl = document.getElementById('avatar');
  const childNameEl = document.getElementById('childName');

  function getActiveItem() {
    return data.items.find(i => i.id === tabActiveId) || data.items[0];
  }

  function updateHeaderUI() {
    const active = getActiveItem();
    if (avatarEl) avatarEl.textContent = ANIMALS[active.icon] || ANIMALS[0];
    if (childNameEl) childNameEl.textContent = active.name;
  }

  function renderList() {
    if (!profileList) return;
    profileList.textContent = '';

    data.items.forEach(item => {
      const personDiv = document.createElement('div');
      personDiv.className = 'person';

      const pickBtn = document.createElement('button');
      pickBtn.type = 'button';
      pickBtn.className = 'pick';
      if (item.id === tabActiveId) {
        pickBtn.setAttribute('aria-current', 'true');
      }

      const iconSpan = document.createElement('span');
      iconSpan.textContent = ANIMALS[item.icon] || ANIMALS[0];

      const nameB = document.createElement('b');
      nameB.textContent = item.name;
      nameB.dir = 'auto';

      pickBtn.appendChild(iconSpan);
      pickBtn.appendChild(nameB);

      pickBtn.addEventListener('click', () => {
        commit({items:data.items, active:item.id});
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'edit';
      editBtn.textContent = '✎';
      editBtn.setAttribute('aria-label','Изменить профиль ' + item.name);
      editBtn.addEventListener('click', () => {
        openForm(item.id);
      });

      personDiv.appendChild(pickBtn);
      personDiv.appendChild(editBtn);
      profileList.appendChild(personDiv);
    });
  }

  function renderIcons() {
    if (!iconsContainer) return;
    iconsContainer.textContent = '';
    ANIMALS.forEach((emoji, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = emoji;
      btn.setAttribute('aria-pressed', idx === selectedIconIndex ? 'true' : 'false');
      btn.addEventListener('click', () => {
        selectedIconIndex = idx;
        renderIcons();
      });
      iconsContainer.appendChild(btn);
    });
  }

  function openForm(idToEdit = null) {
    panel.hidden = true;
    editingId = idToEdit;
    deleteBtn.hidden = !editingId || data.items.length < 2;
    if (profileError) profileError.textContent = '';

    if (editingId) {
      const item = data.items.find(i => i.id === editingId);
      if (formTitle) formTitle.textContent = 'Редактировать профиль';
      if (profileNameInput) profileNameInput.value = item ? item.name : '';
      selectedIconIndex = item ? item.icon : 0;
    } else {
      if (formTitle) formTitle.textContent = 'Новый профиль';
      if (profileNameInput) profileNameInput.value = '';
      selectedIconIndex = data.items.length % ANIMALS.length;
    }

    renderIcons();
    if (profileForm) profileForm.hidden = false;
    if (!editingId) profileNameInput.select();
    else cancelEditBtn.focus({preventScroll:true});
  }

  function closeForm() {
    title.textContent = 'Кто занимается?';
    deletePanel.hidden = true;
    deleteName.textContent = '';
    panel.hidden = false;
    if (profileForm) profileForm.hidden = true;
    if (profileError) profileError.textContent = '';
    editingId = null;
  }

  deleteBtn.onclick = () => {
    const item = data.items.find(p => p.id === editingId);
    if (!item || data.items.length < 2) return;
    deleteName.textContent = item.name;
    title.textContent = 'Удаление профиля';
    profileForm.hidden = true;
    deletePanel.hidden = false;
    cancelDelete.focus();
  };
  cancelDelete.onclick = () => {
    title.textContent = 'Кто занимается?';
    deletePanel.hidden = true;
    profileForm.hidden = false;
    deleteBtn.focus();
  };
  confirmDelete.onclick = () => {
    if (!dialog.open || deletePanel.hidden || !editingId) return;
    // Recheck the saved profile in case another tab edited the list.
    const latest = loadData();
    const item = latest.items.find(p => p.id === editingId);
    if (!item || item.name !== deleteName.textContent || latest.items.length < 2) {
      closeForm();
      return;
    }
    const items = latest.items.filter(p => p.id !== item.id);
    const active = items.some(p => p.id === tabActiveId) ? tabActiveId : items[0].id;
    // Keep progress intact if saving the new list fails.
    if (!commit({items, active})) {
      cancelDelete.click();
      return;
    }
    const suffix = item.id === 'first' ? '' : '.' + item.id;
    try {
      localStorage.removeItem('arabic.course.v1' + suffix);
      localStorage.removeItem('arabic_alphabet_card_index' + suffix);
    } catch { warn(); }
    closeForm();
  };

  if (profileBtn && dialog) {
    profileBtn.addEventListener('click', () => {
      closeForm();
      dialog.showModal();
    });
  }

  if (closeProfilesBtn && dialog) {
    closeProfilesBtn.addEventListener('click', () => {
      dialog.close();
    });
  }

  if (addProfileBtn) {
    addProfileBtn.addEventListener('click', () => {
      openForm(null);
    });
  }

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      closeForm();
    });
  }

  if (profileForm) {
    profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = profileNameInput ? profileNameInput.value.normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,'').trim().replace(/\s+/g,' ') : '';

      if (!val) {
        if (profileError) profileError.textContent = 'Введите имя';
        return;
      }

      const duplicate = data.items.some(
        i => i.name.toLowerCase() === val.toLowerCase() && i.id !== editingId
      );

      if (duplicate) {
        if (profileError) profileError.textContent = 'Имя уже используется';
        return;
      }

      const items = data.items.slice();
      const id = editingId || generateId();
      const item = {id, name:val, icon:selectedIconIndex};
      if (editingId) {
        const index = items.findIndex(p => p.id === editingId);
        if (index < 0) return closeForm();
        items[index] = item;
      } else {
        items.push(item);
      }
      commit({items, active:editingId ? tabActiveId : id});
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY && e.key !== null) return;
    data = loadData();
    if (editingId) {
      const item = data.items.find(p => p.id === editingId);
      if (!item || (!deletePanel.hidden && (item.name !== deleteName.textContent || data.items.length < 2))) closeForm();
      deleteBtn.hidden = !editingId || data.items.length < 2;
    }
    if (!data.items.some(i => i.id === tabActiveId)) {
      tabActiveId = data.items[0].id;
      onSwitch();
    }
    updateHeaderUI();
    renderList();
  });

  updateHeaderUI();
  renderList();
  return {get current() { return getActiveItem(); }};
}
