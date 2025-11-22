// Note App - Vanilla JS implementation
// Requirements covered: CRUD, localStorage with error handling, responsive UI, modal, search with debounce,
// subjects and priorities, dark/light mode, validations, console logging for debugging.

(function () {
  'use strict';

  const STORAGE_KEY = 'note_app_notes_v1';
  const THEME_KEY = 'note_app_theme';
  const DEFAULT_SUBJECTS = ['Math', 'Science', 'History', 'Language', 'Art', 'Other'];
  const DEFAULT_PRIORITIES = ['High', 'Medium', 'Low'];

  // In-memory fallback if localStorage is unavailable or fails
  let memoryStore = [];

  function isLocalStorageAvailable() {
    try {
      const testKey = '__ls_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (err) {
      console.warn('[NoteApp] localStorage not available:', err);
      return false;
    }
  }

  function safeJSONParse(str, fallback) {
    try { return JSON.parse(str); } catch (e) { return fallback; }
  }

  const storage = {
    get() {
      if (!isLocalStorageAvailable()) return memoryStore.slice();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? safeJSONParse(raw, []) : [];
      } catch (err) {
        console.error('[NoteApp] Error reading localStorage:', err);
        return memoryStore.slice();
      }
    },
    set(notes) {
      if (!Array.isArray(notes)) return;
      memoryStore = notes.slice();
      if (!isLocalStorageAvailable()) return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      } catch (err) {
        console.error('[NoteApp] Error writing localStorage:', err);
      }
    }
  };

  // State
  let notes = [];
  let searchQuery = '';
  let selectedSubject = 'all';
  let activeNoteId = null;

  // DOM
  const $container = document.getElementById('notesContainer');
  const $search = document.getElementById('searchInput');
  const $subjectFilter = document.getElementById('subjectFilter');
  const $modeToggle = document.getElementById('modeToggle');
  const $fab = document.getElementById('addNoteBtn');
  const $modal = document.getElementById('noteModal');
  const $modalBackdrop = $modal.querySelector('.modal-backdrop');
  const $modalClose = document.getElementById('modalClose');
  const $noteForm = document.getElementById('noteForm');
  const $titleInput = document.getElementById('noteTitle');
  const $contentInput = document.getElementById('noteContent');
  const $subjectInput = document.getElementById('noteSubject');
  const $priorityInput = document.getElementById('notePriority');
  const $titleCounter = document.getElementById('titleCounter');
  const $contentCounter = document.getElementById('contentCounter');
  const $modalTitle = document.getElementById('modalTitle');

  // Detail View DOM
  const $detail = document.getElementById('noteDetail');
  const $detailTitle = document.getElementById('detailTitle');
  const $detailSubject = document.getElementById('detailSubject');
  const $detailPriority = document.getElementById('detailPriority');
  const $detailContent = document.getElementById('detailContent');
  const $detailTime = document.getElementById('detailTime');
  const $detailBackBtn = document.getElementById('detailBackBtn');
  const $detailEditBtn = document.getElementById('detailEditBtn');
  const $detailDeleteBtn = document.getElementById('detailDeleteBtn');

  // Utils
  function debounce(fn, delay = 200) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleString();
    } catch {
      return '';
    }
  }

  function validateNote({ title, content, subject, priority }) {
    const errors = [];
    if (!title || !title.trim()) errors.push('Title is required');
    if (!content || !content.trim()) errors.push('Content is required');
    if (title && title.length > 50) errors.push('Title must be ≤ 50 characters');
    if (content && content.length > 1000) errors.push('Content must be ≤ 1000 characters');
    if (!DEFAULT_SUBJECTS.includes(subject)) errors.push('Invalid subject');
    if (!DEFAULT_PRIORITIES.includes(priority)) errors.push('Invalid priority');
    return errors;
  }

  function resetForm() {
    $noteForm.reset();
    $titleCounter.textContent = '0/50';
    $contentCounter.textContent = '0/1000';
  }

  function openModal(note) {
    if (note) {
      $modalTitle.textContent = 'Edit Note';
      $titleInput.value = note.title;
      $contentInput.value = note.content;
      $subjectInput.value = note.subject;
      $priorityInput.value = note.priority;
      $titleCounter.textContent = `${note.title.length}/50`;
      $contentCounter.textContent = `${note.content.length}/1000`;
      $noteForm.dataset.editingId = String(note.id);
    } else {
      $modalTitle.textContent = 'New Note';
      delete $noteForm.dataset.editingId;
      resetForm();
    }
    $modal.classList.add('open');
    $modal.setAttribute('aria-hidden', 'false');
    $titleInput.focus();
  }

  function closeModal() {
    $modal.classList.remove('open');
    $modal.setAttribute('aria-hidden', 'true');
    resetForm();
  }

  function openDetail(note) {
    if (!note) return;
    activeNoteId = note.id;
    $detailTitle.textContent = note.title;
    $detailSubject.textContent = note.subject;
    $detailPriority.textContent = note.priority;
    $detailContent.textContent = note.content;
    $detailTime.textContent = formatTime(note.createdAt);
    $detailTime.dateTime = new Date(note.createdAt).toISOString();
    $detail.classList.add('open');
    $detail.setAttribute('aria-hidden', 'false');
  }

  function closeDetail() {
    $detail.classList.remove('open');
    $detail.setAttribute('aria-hidden', 'true');
  }

  // CRUD
  function createNote({ title, content, subject, priority }) {
    const id = Date.now();
    const createdAt = Date.now();
    const note = { id, title: title.trim(), content: content.trim(), subject, priority, createdAt };
    notes.unshift(note);
    storage.set(notes);
    console.log('[NoteApp] Created note', note);
    return note;
  }

  function updateNote(id, updates) {
    const idx = notes.findIndex(n => n.id === id);
    if (idx === -1) return false;
    notes[idx] = { ...notes[idx], ...updates };
    storage.set(notes);
    console.log('[NoteApp] Updated note', notes[idx]);
    return true;
  }

  function deleteNote(id) {
    notes = notes.filter(n => n.id !== id);
    storage.set(notes);
    console.log('[NoteApp] Deleted note', id);
  }

  // Render
  function renderNotes() {
    $container.setAttribute('aria-busy', 'true');
    $container.innerHTML = '';

    const tpl = document.getElementById('noteCardTemplate');
    const fragment = document.createDocumentFragment();

    const lowerQ = searchQuery.trim().toLowerCase();
    const filtered = notes.filter(n => {
      const matchesSubject = selectedSubject === 'all' ? true : n.subject === selectedSubject;
      const text = `${n.title} ${n.content} ${n.subject} ${n.priority}`.toLowerCase();
      const matchesSearch = !lowerQ || text.includes(lowerQ);
      return matchesSubject && matchesSearch;
    });

    filtered.forEach(note => {
      const node = tpl.content.cloneNode(true);
      const $card = node.querySelector('.note-card');
      $card.dataset.id = String(note.id);
      $card.setAttribute('aria-selected', String(note.id === activeNoteId));
      node.querySelector('.note-title').textContent = note.title;
      node.querySelector('.note-content').textContent = note.content;
      const $subject = node.querySelector('.badge.subject');
      const $priority = node.querySelector('.badge.priority');
      $subject.textContent = note.subject;
      $priority.textContent = note.priority;
      const $time = node.querySelector('.note-time');
      $time.textContent = formatTime(note.createdAt);
      $time.dateTime = new Date(note.createdAt).toISOString();

      // Actions
      node.querySelector('.icon-btn.edit').addEventListener('click', () => {
        activeNoteId = note.id;
        renderNotes();
        openModal(note);
      });
      node.querySelector('.icon-btn.delete').addEventListener('click', () => {
        const ok = confirm('Delete this note?');
        if (ok) {
          deleteNote(note.id);
          if (activeNoteId === note.id) activeNoteId = null;
          renderNotes();
        }
      });

      $card.addEventListener('click', () => {
        activeNoteId = note.id;
        renderNotes();
        openDetail(note);
      });

      fragment.appendChild(node);
    });

    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'No notes yet. Click + to add one!';
      empty.setAttribute('role', 'status');
      empty.style.color = 'var(--muted)';
      $container.appendChild(empty);
    } else {
      $container.appendChild(fragment);
    }
    $container.setAttribute('aria-busy', 'false');
  }

  // Events
  const onSearch = debounce((e) => {
    searchQuery = e.target.value || '';
    renderNotes();
  }, 250);

  function bindEvents() {
    $search.addEventListener('input', onSearch);
    $subjectFilter.addEventListener('change', (e) => {
      selectedSubject = e.target.value || 'all';
      renderNotes();
    });
    $modeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      $modeToggle.setAttribute('aria-pressed', String(next === 'dark'));
      $modeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
      try { localStorage.setItem(THEME_KEY, next); } catch {}
    });

    $fab.addEventListener('click', () => openModal());
    [$modalBackdrop, document.getElementById('cancelBtn'), $modalClose].forEach(el => {
      el.addEventListener('click', () => closeModal());
    });

    $titleInput.addEventListener('input', () => {
      $titleCounter.textContent = `${$titleInput.value.length}/50`;
    });
    $contentInput.addEventListener('input', () => {
      $contentCounter.textContent = `${$contentInput.value.length}/1000`;
    });

    $noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        title: $titleInput.value,
        content: $contentInput.value,
        subject: $subjectInput.value,
        priority: $priorityInput.value,
      };
      const errors = validateNote(data);
      if (errors.length) {
        alert(errors.join('\n'));
        return;
      }

      const editingId = $noteForm.dataset.editingId ? Number($noteForm.dataset.editingId) : null;
      if (editingId) {
        updateNote(editingId, data);
      } else {
        createNote(data);
      }
      closeModal();
      renderNotes();
    });

    // Detail actions
    $detailBackBtn.addEventListener('click', () => {
      closeDetail();
    });
    $detailEditBtn.addEventListener('click', () => {
      const note = notes.find(n => n.id === activeNoteId);
      if (note) {
        openModal(note);
      }
    });
    $detailDeleteBtn.addEventListener('click', () => {
      if (activeNoteId == null) return;
      const ok = confirm('Delete this note?');
      if (ok) {
        deleteNote(activeNoteId);
        activeNoteId = null;
        closeDetail();
        renderNotes();
      }
    });
  }

  function loadTheme() {
    const saved = isLocalStorageAvailable() ? localStorage.getItem(THEME_KEY) : null;
    const theme = saved === 'dark' || saved === 'light' ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    $modeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    $modeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function init() {
    console.log('[NoteApp] Initializing');
    notes = storage.get();
    loadTheme();
    bindEvents();
    renderNotes();
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();