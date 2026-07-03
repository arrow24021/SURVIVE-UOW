/**
 * Survive UOW — Main Application
 */
(() => {
  let data = Storage.load();
  let currentView = 'dashboard';
  let assignmentFilter = 'all';
  let timetableFilter = 'all';
  let activeFriendId = null;
  let activeGroupId = null;
  let activeGroupTab = 'chat';
  let attendanceFilter = 'all';
  let clubFilter = 'all';
  let budgetFilter = 'all';

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ── Init ──────────────────────────────────────────────
  function init() {
    if (data.profile) {
      showApp();
    } else {
      showOnboarding();
    }
    bindEvents();
    Academics.bindModals(data, persist, showToast, openModal, closeModal);
    Campus.bind(data, persist, showToast, openModal, closeModal);
    Games.init(data, persist, showToast);
  }

  function showOnboarding() {
    $('#onboarding').classList.remove('hidden');
    $('#app').classList.add('hidden');
  }

  function showApp() {
    $('#onboarding').classList.add('hidden');
    $('#app').classList.remove('hidden');
    updateUserDisplay();
    renderAll();
    updateNotificationStatus();
    if (data.settings.notificationsEnabled) {
      Notifications.startChecking(() => data, persist, showToast);
    }
  }

  function persist() {
    Storage.save(data);
  }

  // ── Toasts ────────────────────────────────────────────
  function showToast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    $('#toast-container').appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  // ── Modal ─────────────────────────────────────────────
  function openModal(title, bodyHTML, footerHTML) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = bodyHTML;
    $('#modal-footer').innerHTML = footerHTML || '';
    $('#modal-overlay').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal-overlay').classList.add('hidden');
  }

  // ── Navigation ────────────────────────────────────────
  function switchView(view) {
    currentView = view;
    $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.view === view));
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));

    const titles = {
      dashboard: ['Dashboard', 'surviving another day at UOW 🎓'],
      assignments: ['Assignments', 'don\'t let Moodle win'],
      timetable: ['Timetable', 'classes & club sessions'],
      attendance: ['Attendance', 'show up or ship out'],
      transcript: ['Transcript & GPA', 'your academic flex'],
      clubs: ['Club Enrolments', '20+ clubs — join the fun!'],
      cafeteria: ['Cafeteria', 'order food from campus stalls'],
      budget: ['Budget', 'track your ringgit like a boss'],
      news: ['UOW News', 'what\'s happening on campus'],
      gossip: ['Gossip', 'campus tea ☕ keep it spicy'],
      messages: ['Messages', 'chat with your mates'],
      groups: ['Groups', 'study squads & project crews'],
      games: ['Games', 'procrastinate productively']
    };
    const [title, subtitle] = titles[view] || ['Survive UOW', ''];
    $('#page-title').textContent = title;
    $('#page-subtitle').textContent = subtitle;
    if (view === 'games') Games.showHub();
    if (view === 'cafeteria' && !data.cafeteriaStalls?.length) {
      data.cafeteriaStalls = Storage.cafeteriaStalls();
      persist();
    }
  }

  // ── User ──────────────────────────────────────────────
  function updateUserDisplay() {
    const name = data.profile?.name || 'Student';
    $('#user-name-display').textContent = name;
    $('#user-avatar').textContent = name.charAt(0).toUpperCase();
  }

  // ── Date helpers ──────────────────────────────────────
  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function isOverdue(dueDate) {
    return Notifications.daysUntil(dueDate) < 0;
  }

  function isDueSoon(dueDate) {
    const days = Notifications.daysUntil(dueDate);
    return days >= 0 && days <= 2;
  }

  function todayIndex() {
    const day = new Date().getDay();
    if (day === 0 || day === 6) return -1;
    return day - 1;
  }

  // ── Dashboard ─────────────────────────────────────────
  function renderDashboard() {
    const pending = data.assignments.filter((a) => !a.done);
    const overdue = pending.filter((a) => isOverdue(a.dueDate));
    const dueWeek = pending.filter((a) => {
      const days = Notifications.daysUntil(a.dueDate);
      return days >= 0 && days <= 7;
    });

    const today = todayIndex();

    let unread = 0;
    Object.values(data.conversations).forEach((msgs) => {
      msgs.forEach((m) => { if (!m.read && m.sender !== data.profile.name) unread++; });
    });

    $('#stat-due-week').textContent = dueWeek.length;
    $('#stat-overdue').textContent = overdue.length;

    const { gpa } = Academics.calculateGPA(data.transcript || []);
    $('#stat-gpa').textContent = (data.transcript || []).length ? gpa.toFixed(2) : '—';
    const { remaining } = Academics.getBudgetSummary(data);
    $('#stat-budget').textContent = Academics.formatMoney(Math.max(0, remaining));

    renderDashboardDeadlines(pending);
    renderDashboardSchedule(today);
    renderDashboardNews();
    updateBadges(overdue.length, unread);
  }

  function renderDashboardNews() {
    const el = $('#dashboard-news');
    const news = [...(data.uowNews || [])].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
    if (!news.length) {
      el.className = 'list-empty-state';
      el.textContent = 'no news';
      return;
    }
    el.className = '';
    el.innerHTML = news.map((n) => `
      <div class="activity-item">
        <div class="schedule-info">
          <div class="schedule-title">${esc(n.title)}</div>
          <div class="schedule-meta">${esc(n.category)} · ${formatDate(n.date)}</div>
        </div>
      </div>`).join('');
  }

  function renderDashboardDeadlines(pending) {
    const el = $('#dashboard-deadlines');
    const upcoming = pending
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    if (!upcoming.length) {
      el.className = 'list-empty-state';
      el.textContent = 'No upcoming deadlines';
      return;
    }

    el.className = '';
    el.innerHTML = upcoming.map((a) => {
      const days = Notifications.daysUntil(a.dueDate);
      const urgency = days < 0 ? 'urgent' : days <= 2 ? 'soon' : 'normal';
      const label = days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
      return `
        <div class="deadline-item">
          <span class="deadline-dot ${urgency}"></span>
          <div class="deadline-info">
            <div class="deadline-title">${esc(a.title)}</div>
            <div class="deadline-meta">${esc(a.subject)} · ${label}</div>
          </div>
        </div>`;
    }).join('');
  }

  function renderDashboardSchedule(today) {
    const el = $('#dashboard-schedule');
    if (today < 0) {
      el.className = 'list-empty-state';
      el.textContent = 'Enjoy your weekend!';
      return;
    }

    const slots = data.timetable
      .filter((s) => s.day === today)
      .sort((a, b) => a.startHour - b.startHour);

    if (!slots.length) {
      el.className = 'list-empty-state';
      el.textContent = 'Nothing scheduled today';
      return;
    }

    el.className = '';
    el.innerHTML = slots.map((s) => `
      <div class="schedule-item">
        <div class="schedule-info">
          <div class="schedule-title">${esc(s.name)}</div>
          <div class="schedule-meta">${s.startHour}:00 – ${s.endHour}:00 · ${esc(s.location)} · ${s.type}</div>
        </div>
      </div>`).join('');
  }

  function renderDashboardGroups() {
    const el = $('#dashboard-groups');
    const activities = [];

    data.groups.forEach((g) => {
      const lastMsg = g.messages[g.messages.length - 1];
      if (lastMsg) {
        activities.push({ group: g.name, text: `${lastMsg.sender}: ${lastMsg.text}`, time: lastMsg.time });
      }
      g.tasks.filter((t) => !t.done).slice(0, 1).forEach((t) => {
        activities.push({ group: g.name, text: `Task pending: ${t.title}`, time: null });
      });
    });

    if (!activities.length) {
      el.className = 'list-empty-state';
      el.textContent = 'No group activity yet';
      return;
    }

    el.className = '';
    el.innerHTML = activities.slice(0, 5).map((a) => `
      <div class="activity-item">
        <div class="schedule-info">
          <div class="schedule-title">${esc(a.group)}</div>
          <div class="schedule-meta">${esc(a.text)}</div>
        </div>
      </div>`).join('');
  }

  function updateBadges(overdueCount, unreadCount) {
    const ab = $('#assignments-badge');
    ab.textContent = overdueCount > 0 ? overdueCount : '';
    const mb = $('#messages-badge');
    mb.textContent = unreadCount > 0 ? unreadCount : '';
  }

  // ── Assignments ───────────────────────────────────────
  function renderAssignments() {
    const el = $('#assignments-list');
    let items = [...data.assignments];

    if (assignmentFilter === 'pending') items = items.filter((a) => !a.done);
    else if (assignmentFilter === 'done') items = items.filter((a) => a.done);
    else if (assignmentFilter === 'overdue') items = items.filter((a) => !a.done && isOverdue(a.dueDate));

    items.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    if (!items.length) {
      el.innerHTML = `<div class="list-empty-state" style="padding:40px;text-align:center">No assignments found. Click "+ New Assignment" to add one.</div>`;
      return;
    }

    el.innerHTML = items.map((a) => {
      const overdue = !a.done && isOverdue(a.dueDate);
      const soon = !a.done && isDueSoon(a.dueDate);
      const days = Notifications.daysUntil(a.dueDate);
      let dueLabel = formatDate(a.dueDate);
      if (!a.done) {
        if (days < 0) dueLabel = `Overdue by ${Math.abs(days)} day(s)`;
        else if (days === 0) dueLabel = 'Due today';
        else if (days === 1) dueLabel = 'Due tomorrow';
      }

      return `
        <div class="assignment-card ${a.done ? 'done' : ''} ${overdue ? 'overdue' : soon ? 'due-soon' : ''}" data-id="${a.id}">
          <div class="assignment-check ${a.done ? 'checked' : ''}" data-action="toggle" data-id="${a.id}"></div>
          <div class="assignment-body">
            <div class="assignment-title">${esc(a.title)}</div>
            <div class="assignment-meta">
              <span class="tag tag-subject">${esc(a.subject)}</span>
              <span class="tag tag-priority-${a.priority}">${a.priority}</span>
              ${overdue ? '<span class="tag tag-overdue">Overdue</span>' : ''}
              ${soon && !overdue ? '<span class="tag tag-due-soon">Due soon</span>' : ''}
              <span style="font-size:0.8rem;color:var(--text-muted)">${dueLabel}</span>
            </div>
            ${a.notes ? `<p style="font-size:0.85rem;color:var(--text-muted);margin-top:6px">${esc(a.notes)}</p>` : ''}
          </div>
          <div class="assignment-actions">
            <button class="icon-btn" data-action="edit" data-id="${a.id}" title="Edit">✎</button>
            <button class="icon-btn delete" data-action="delete" data-id="${a.id}" title="Delete">✕</button>
          </div>
        </div>`;
    }).join('');
  }

  function openAssignmentModal(existing) {
    const a = existing || { title: '', subject: '', dueDate: '', priority: 'medium', notes: '' };
    const dueVal = a.dueDate ? new Date(a.dueDate).toISOString().slice(0, 10) : '';

    openModal(
      existing ? 'Edit Assignment' : 'New Assignment',
      `
        <div class="form-group">
          <label>Title</label>
          <input type="text" id="f-title" value="${esc(a.title)}" placeholder="Assignment title" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Subject</label>
            <input type="text" id="f-subject" value="${esc(a.subject)}" placeholder="e.g. Mathematics">
          </div>
          <div class="form-group">
            <label>Priority</label>
            <select id="f-priority">
              <option value="low" ${a.priority === 'low' ? 'selected' : ''}>Low</option>
              <option value="medium" ${a.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${a.priority === 'high' ? 'selected' : ''}>High</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Due date</label>
          <input type="date" id="f-due" value="${dueVal}" required>
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea id="f-notes" placeholder="Optional notes">${esc(a.notes || '')}</textarea>
        </div>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">${existing ? 'Save' : 'Add Assignment'}</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const title = $('#f-title').value.trim();
      const subject = $('#f-subject').value.trim();
      const dueDate = $('#f-due').value;
      const priority = $('#f-priority').value;
      const notes = $('#f-notes').value.trim();

      if (!title || !dueDate) {
        showToast('Title and due date are required', 'error');
        return;
      }

      if (existing) {
        Object.assign(existing, { title, subject, dueDate: new Date(dueDate).toISOString(), priority, notes });
      } else {
        data.assignments.push({
          id: Storage.uid(),
          title, subject,
          dueDate: new Date(dueDate).toISOString(),
          priority, notes,
          done: false,
          createdAt: new Date().toISOString()
        });
      }

      persist();
      closeModal();
      renderAll();
      showToast(existing ? 'Assignment updated' : 'Assignment added');
    };
  }

  // ── Timetable ─────────────────────────────────────────
  function renderTimetable() {
    const grid = $('#timetable-grid');
    let slots = data.timetable;
    if (timetableFilter !== 'all') slots = slots.filter((s) => s.type === timetableFilter);

    let html = '<div class="timetable-header corner"></div>';
    DAYS.forEach((d) => { html += `<div class="timetable-header">${d}</div>`; });

    HOURS.forEach((hour) => {
      html += `<div class="timetable-time">${hour}:00</div>`;
      for (let day = 0; day < 5; day++) {
        const cellSlots = slots.filter((s) => s.day === day && s.startHour <= hour && s.endHour > hour);
        html += `<div class="timetable-cell">`;
        cellSlots.forEach((s) => {
          if (s.startHour === hour) {
            html += `
              <div class="timetable-slot ${s.type}" data-id="${s.id}" title="Click to edit">
                <span class="slot-name">${esc(s.name)}</span>
                <span class="slot-location">${esc(s.location)}</span>
              </div>`;
          }
        });
        html += `</div>`;
      }
    });

    grid.innerHTML = html;
  }

  function openSlotModal(existing) {
    const s = existing || { name: '', type: 'class', day: 0, startHour: 9, endHour: 10, location: '' };

    openModal(
      existing ? 'Edit Timetable Slot' : 'Add Timetable Slot',
      `
        <div class="form-group">
          <label>Name</label>
          <input type="text" id="f-slot-name" value="${esc(s.name)}" placeholder="Class or club name" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Type</label>
            <select id="f-slot-type">
              <option value="class" ${s.type === 'class' ? 'selected' : ''}>Class</option>
              <option value="club" ${s.type === 'club' ? 'selected' : ''}>Club</option>
            </select>
          </div>
          <div class="form-group">
            <label>Day</label>
            <select id="f-slot-day">
              ${DAYS.map((d, i) => `<option value="${i}" ${s.day === i ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Start hour</label>
            <select id="f-slot-start">
              ${HOURS.map((h) => `<option value="${h}" ${s.startHour === h ? 'selected' : ''}>${h}:00</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>End hour</label>
            <select id="f-slot-end">
              ${HOURS.map((h) => `<option value="${h + 1}" ${s.endHour === h + 1 ? 'selected' : ''}>${h + 1}:00</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Location</label>
          <input type="text" id="f-slot-location" value="${esc(s.location)}" placeholder="Room or venue">
        </div>`,
      `
        ${existing ? '<button class="btn btn-danger" id="modal-delete-slot">Delete</button>' : '<span></span>'}
        <div style="display:flex;gap:8px">
          <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="modal-save">${existing ? 'Save' : 'Add Slot'}</button>
        </div>`
    );

    $('#modal-cancel').onclick = closeModal;

    if (existing) {
      $('#modal-delete-slot').onclick = () => {
        data.timetable = data.timetable.filter((t) => t.id !== existing.id);
        persist();
        closeModal();
        renderAll();
        showToast('Slot removed');
      };
    }

    $('#modal-save').onclick = () => {
      const name = $('#f-slot-name').value.trim();
      const type = $('#f-slot-type').value;
      const day = parseInt($('#f-slot-day').value);
      const startHour = parseInt($('#f-slot-start').value);
      const endHour = parseInt($('#f-slot-end').value);
      const location = $('#f-slot-location').value.trim();

      if (!name) { showToast('Name is required', 'error'); return; }
      if (endHour <= startHour) { showToast('End time must be after start time', 'error'); return; }

      if (existing) {
        Object.assign(existing, { name, type, day, startHour, endHour, location });
      } else {
        data.timetable.push({ id: Storage.uid(), name, type, day, startHour, endHour, location });
      }

      persist();
      closeModal();
      renderAll();
      showToast(existing ? 'Slot updated' : 'Slot added');
    };
  }

  // ── Messages ──────────────────────────────────────────
  function renderFriends() {
    const el = $('#friends-list');
    if (!data.friends.length) {
      el.innerHTML = `<div class="list-empty-state" style="padding:20px">No friends yet. Click + to add.</div>`;
      return;
    }

    el.innerHTML = data.friends.map((f) => {
      const msgs = data.conversations[f.id] || [];
      const unread = msgs.filter((m) => !m.read && m.sender !== data.profile.name).length;
      const last = msgs[msgs.length - 1];
      return `
        <div class="friend-item ${f.id === activeFriendId ? 'active' : ''}" data-id="${f.id}">
          <div class="avatar">${f.name.charAt(0)}</div>
          <div class="friend-info">
            <div class="friend-name">${esc(f.name)}</div>
            <div class="friend-status">${last ? esc(last.text.slice(0, 30)) + (last.text.length > 30 ? '…' : '') : esc(f.status)}</div>
          </div>
          ${unread ? '<span class="unread-dot"></span>' : ''}
        </div>`;
    }).join('');
  }

  function renderChat() {
    if (!activeFriendId) {
      $('#chat-empty').classList.remove('hidden');
      $('#chat-active').classList.add('hidden');
      return;
    }

    const friend = data.friends.find((f) => f.id === activeFriendId);
    if (!friend) return;

    $('#chat-empty').classList.add('hidden');
    $('#chat-active').classList.remove('hidden');
    $('#chat-friend-name').textContent = friend.name;
    $('#chat-friend-avatar').textContent = friend.name.charAt(0);

    if (!data.conversations[activeFriendId]) data.conversations[activeFriendId] = [];
    const msgs = data.conversations[activeFriendId];

    msgs.forEach((m) => {
      if (m.sender !== data.profile.name) m.read = true;
    });
    persist();

    const container = $('#chat-messages');
    container.innerHTML = msgs.map((m) => {
      const isSent = m.sender === data.profile.name;
      return `
        <div class="message ${isSent ? 'sent' : 'received'}">
          ${esc(m.text)}
          <div class="message-time">${formatTime(m.time)}</div>
        </div>`;
    }).join('');

    container.scrollTop = container.scrollHeight;
  }

  function sendMessage(text) {
    if (!activeFriendId || !text.trim()) return;
    if (!data.conversations[activeFriendId]) data.conversations[activeFriendId] = [];

    data.conversations[activeFriendId].push({
      id: Storage.uid(),
      sender: data.profile.name,
      text: text.trim(),
      time: new Date().toISOString(),
      read: true
    });

    persist();
    renderChat();
    renderFriends();
    renderDashboard();
  }

  function openAddFriendModal() {
    openModal(
      'Add Friend',
      `
        <div class="form-group">
          <label>Friend's name</label>
          <input type="text" id="f-friend-name" placeholder="e.g. Taylor Kim" required>
        </div>
        <div class="form-group">
          <label>Status (optional)</label>
          <input type="text" id="f-friend-status" placeholder="e.g. Online">
        </div>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">Add Friend</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const name = $('#f-friend-name').value.trim();
      if (!name) { showToast('Name is required', 'error'); return; }
      data.friends.push({ id: Storage.uid(), name, status: $('#f-friend-status').value.trim() || 'Online' });
      persist();
      closeModal();
      renderFriends();
      showToast(`${name} added as friend`);
    };
  }

  // ── Groups ────────────────────────────────────────────
  function renderGroupsList() {
    const el = $('#groups-list');
    if (!data.groups.length) {
      el.innerHTML = `<div class="list-empty-state" style="padding:20px">No groups yet. Create one to start collaborating.</div>`;
      return;
    }

    el.innerHTML = data.groups.map((g) => {
      const pendingTasks = g.tasks.filter((t) => !t.done).length;
      return `
        <div class="group-item ${g.id === activeGroupId ? 'active' : ''}" data-id="${g.id}">
          <div class="avatar">${g.name.charAt(0)}</div>
          <div class="group-item-info">
            <div class="group-item-name">${esc(g.name)}</div>
            <div class="friend-status">${g.members.length + 1} members${pendingTasks ? ` · ${pendingTasks} tasks pending` : ''}</div>
          </div>
        </div>`;
    }).join('');
  }

  function renderGroupPanel() {
    if (!activeGroupId) {
      $('#group-empty').classList.remove('hidden');
      $('#group-active').classList.add('hidden');
      return;
    }

    const group = data.groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    $('#group-empty').classList.add('hidden');
    $('#group-active').classList.remove('hidden');
    $('#group-name-display').textContent = group.name;
    $('#group-desc-display').textContent = group.description || '';

    $$('.group-tab').forEach((t) => t.classList.toggle('active', t.dataset.groupTab === activeGroupTab));
    $$('.group-tab-content').forEach((c) => c.classList.toggle('active', c.id === `group-tab-${activeGroupTab}`));

    if (activeGroupTab === 'chat') renderGroupChat(group);
    else if (activeGroupTab === 'tasks') renderGroupTasks(group);
    else if (activeGroupTab === 'resources') renderGroupResources(group);
  }

  function renderGroupChat(group) {
    const container = $('#group-chat-messages');
    container.innerHTML = group.messages.map((m) => {
      const isSent = m.sender === data.profile.name;
      return `
        <div class="message ${isSent ? 'sent' : 'received'}">
          ${!isSent ? `<strong style="font-size:0.75rem;display:block;margin-bottom:2px">${esc(m.sender)}</strong>` : ''}
          ${esc(m.text)}
          <div class="message-time">${formatTime(m.time)}</div>
        </div>`;
    }).join('') || '<div class="list-empty-state">No messages yet. Say hello!</div>';
    container.scrollTop = container.scrollHeight;
  }

  function renderGroupTasks(group) {
    const el = $('#group-tasks-list');
    if (!group.tasks.length) {
      el.innerHTML = '<div class="list-empty-state">No tasks yet. Add one to organise your group work.</div>';
      return;
    }

    el.innerHTML = group.tasks.map((t) => `
      <div class="group-task-item ${t.done ? 'done' : ''}">
        <div class="assignment-check ${t.done ? 'checked' : ''}" data-action="toggle-task" data-id="${t.id}"></div>
        <span class="task-title">${esc(t.title)}</span>
        <span class="task-assignee">${esc(t.assignee)}</span>
        <button class="icon-btn delete" data-action="delete-task" data-id="${t.id}" title="Remove">✕</button>
      </div>`).join('');
  }

  function renderGroupResources(group) {
    const el = $('#group-resources-list');
    if (!group.resources.length) {
      el.innerHTML = '<div class="list-empty-state">No resources shared yet.</div>';
      return;
    }

    el.innerHTML = group.resources.map((r) => `
      <div class="resource-item">
        <div class="resource-icon">📎</div>
        <div class="resource-info">
          <div class="resource-title">${esc(r.title)}</div>
          <a class="resource-link" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px">Added by ${esc(r.addedBy)}</div>
        </div>
        <button class="icon-btn delete" data-action="delete-resource" data-id="${r.id}" title="Remove">✕</button>
      </div>`).join('');
  }

  function openCreateGroupModal() {
    openModal(
      'Create Group',
      `
        <div class="form-group">
          <label>Group name</label>
          <input type="text" id="f-group-name" placeholder="e.g. Physics Study Group" required>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="f-group-desc" placeholder="What is this group for?"></textarea>
        </div>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">Create Group</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const name = $('#f-group-name').value.trim();
      if (!name) { showToast('Group name is required', 'error'); return; }
      const group = {
        id: Storage.uid(),
        name,
        description: $('#f-group-desc').value.trim(),
        members: [],
        messages: [],
        tasks: [],
        resources: []
      };
      data.groups.push(group);
      activeGroupId = group.id;
      persist();
      closeModal();
      renderAll();
      showToast(`Group "${name}" created`);
    };
  }

  function openAddGroupTaskModal() {
    const group = data.groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    const memberOptions = [data.profile.name, ...group.members]
      .map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('');

    openModal(
      'Add Group Task',
      `
        <div class="form-group">
          <label>Task</label>
          <input type="text" id="f-task-title" placeholder="What needs to be done?" required>
        </div>
        <div class="form-group">
          <label>Assign to</label>
          <select id="f-task-assignee">${memberOptions}</select>
        </div>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">Add Task</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const title = $('#f-task-title').value.trim();
      if (!title) { showToast('Task title is required', 'error'); return; }
      group.tasks.push({
        id: Storage.uid(),
        title,
        assignee: $('#f-task-assignee').value,
        done: false
      });
      persist();
      closeModal();
      renderGroupPanel();
      renderGroupsList();
      renderDashboard();
      showToast('Task added');
    };
  }

  function openAddResourceModal() {
    const group = data.groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    openModal(
      'Share Resource',
      `
        <div class="form-group">
          <label>Title</label>
          <input type="text" id="f-res-title" placeholder="e.g. Lecture slides" required>
        </div>
        <div class="form-group">
          <label>URL</label>
          <input type="url" id="f-res-url" placeholder="https://..." required>
        </div>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">Share</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const title = $('#f-res-title').value.trim();
      const url = $('#f-res-url').value.trim();
      if (!title || !url) { showToast('Title and URL are required', 'error'); return; }
      group.resources.push({
        id: Storage.uid(),
        title,
        url,
        addedBy: data.profile.name
      });
      persist();
      closeModal();
      renderGroupPanel();
      showToast('Resource shared');
    };
  }

  function openAddGroupMemberModal() {
    const group = data.groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    openModal(
      'Add Member',
      `
        <div class="form-group">
          <label>Member name</label>
          <input type="text" id="f-member-name" placeholder="Friend's name" required>
        </div>
        <p style="font-size:0.82rem;color:var(--text-muted)">Tip: add friends in Messages first, then invite them here by name.</p>`,
      `
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">Add Member</button>`
    );

    $('#modal-cancel').onclick = closeModal;
    $('#modal-save').onclick = () => {
      const name = $('#f-member-name').value.trim();
      if (!name) { showToast('Name is required', 'error'); return; }
      if (group.members.includes(name)) { showToast('Already a member', 'error'); return; }
      group.members.push(name);
      persist();
      closeModal();
      renderGroupPanel();
      renderGroupsList();
      showToast(`${name} added to group`);
    };
  }

  // ── Notifications toggle ──────────────────────────────
  async function toggleNotifications() {
    if (!Notifications.isSupported()) {
      showToast('Notifications not supported in this browser', 'error');
      return;
    }

    const granted = await Notifications.requestPermission();
    if (granted) {
      data.settings.notificationsEnabled = true;
      persist();
      Notifications.startChecking(() => data, persist, showToast);
      showToast('Deadline reminders enabled!');
    } else {
      showToast('Notification permission denied', 'error');
    }
    updateNotificationStatus();
  }

  function updateNotificationStatus() {
    const status = Notifications.getPermissionStatus();
    const el = $('#notif-status');
    if (status === 'granted' && data.settings.notificationsEnabled) {
      el.textContent = 'Notifications on';
    } else if (status === 'denied') {
      el.textContent = 'Notifications blocked';
    } else {
      el.textContent = 'Enable reminders';
    }
  }

  // ── Render all ────────────────────────────────────────
  function renderAll() {
    renderDashboard();
    renderAssignments();
    renderTimetable();
    renderFriends();
    renderChat();
    renderGroupsList();
    renderGroupPanel();
    Academics.renderAttendance(data, attendanceFilter);
    Academics.renderTranscript(data);
    Academics.renderBudget(data, budgetFilter);
    Campus.renderClubs(data, clubFilter);
    Campus.renderGossip(data);
    Campus.renderNews(data);
    if (!data.cafeteriaStalls?.length) data.cafeteriaStalls = Storage.cafeteriaStalls();
    Campus.renderCafeteria(data);
    Games.updateBestScores(data.gameScores || {});
  }

  window.SurviveUOW = { renderAll, getData: () => data, persist, clubFilter: clubFilter };

  // ── Escape HTML ───────────────────────────────────────
  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  // ── Event bindings ────────────────────────────────────
  function bindEvents() {
    $('#onboarding-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#student-name').value.trim();
      const email = $('#student-email').value.trim();
      if (!name) return;

      data = Storage.seedDemoData(name);
      if (email) data.profile.email = email;
      persist();
      showApp();
      showToast(`Welcome, ${name}! Demo data loaded — selamat datang to UOW! 🎓`);
    });

    $$('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    $$('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.goto));
    });

    $$('.filter-tab[data-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        assignmentFilter = tab.dataset.filter;
        $$('.filter-tab[data-filter]').forEach((t) => t.classList.toggle('active', t === tab));
        renderAssignments();
      });
    });

    $$('.filter-tab[data-timetable-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        timetableFilter = tab.dataset.timetableFilter;
        $$('.filter-tab[data-timetable-filter]').forEach((t) => t.classList.toggle('active', t === tab));
        renderTimetable();
      });
    });

    $$('.filter-tab[data-attendance-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        attendanceFilter = tab.dataset.attendanceFilter;
        $$('.filter-tab[data-attendance-filter]').forEach((t) => t.classList.toggle('active', t === tab));
        Academics.renderAttendance(data, attendanceFilter);
      });
    });

    $$('.filter-tab[data-club-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        clubFilter = tab.dataset.clubFilter;
        window.SurviveUOW.clubFilter = clubFilter;
        $$('.filter-tab[data-club-filter]').forEach((t) => t.classList.toggle('active', t === tab));
        Campus.renderClubs(data, clubFilter);
      });
    });

    $$('.filter-tab[data-budget-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        budgetFilter = tab.dataset.budgetFilter;
        $$('.filter-tab[data-budget-filter]').forEach((t) => t.classList.toggle('active', t === tab));
        Academics.renderBudget(data, budgetFilter);
      });
    });

    $('#add-assignment-btn').addEventListener('click', () => openAssignmentModal());
    $('#add-slot-btn').addEventListener('click', () => openSlotModal());
    $('#add-friend-btn').addEventListener('click', openAddFriendModal);
    $('#create-group-btn').addEventListener('click', openCreateGroupModal);
    $('#add-group-task-btn').addEventListener('click', openAddGroupTaskModal);
    $('#add-resource-btn').addEventListener('click', openAddResourceModal);
    $('#add-group-member-btn').addEventListener('click', openAddGroupMemberModal);
    $('#notif-toggle').addEventListener('click', toggleNotifications);

    $('#assignments-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const assignment = data.assignments.find((a) => a.id === id);

      if (action === 'toggle' && assignment) {
        assignment.done = !assignment.done;
        persist();
        renderAll();
      } else if (action === 'edit' && assignment) {
        openAssignmentModal(assignment);
      } else if (action === 'delete' && assignment) {
        data.assignments = data.assignments.filter((a) => a.id !== id);
        persist();
        renderAll();
        showToast('Assignment deleted');
      }
    });

    $('#timetable-grid').addEventListener('click', (e) => {
      const slot = e.target.closest('.timetable-slot');
      if (!slot) return;
      const existing = data.timetable.find((s) => s.id === slot.dataset.id);
      if (existing) openSlotModal(existing);
    });

    $('#friends-list').addEventListener('click', (e) => {
      const item = e.target.closest('.friend-item');
      if (!item) return;
      activeFriendId = item.dataset.id;
      renderFriends();
      renderChat();
    });

    $('#chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#chat-input');
      sendMessage(input.value);
      input.value = '';
    });

    $('#groups-list').addEventListener('click', (e) => {
      const item = e.target.closest('.group-item');
      if (!item) return;
      activeGroupId = item.dataset.id;
      renderGroupsList();
      renderGroupPanel();
    });

    $$('.group-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeGroupTab = tab.dataset.groupTab;
        renderGroupPanel();
      });
    });

    $('#group-chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const group = data.groups.find((g) => g.id === activeGroupId);
      if (!group) return;
      const input = $('#group-chat-input');
      const text = input.value.trim();
      if (!text) return;
      group.messages.push({
        id: Storage.uid(),
        sender: data.profile.name,
        text,
        time: new Date().toISOString()
      });
      input.value = '';
      persist();
      renderGroupPanel();
      renderDashboard();
    });

    $('#group-tasks-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const group = data.groups.find((g) => g.id === activeGroupId);
      if (!group) return;
      const id = btn.dataset.id;

      if (btn.dataset.action === 'toggle-task') {
        const task = group.tasks.find((t) => t.id === id);
        if (task) task.done = !task.done;
        persist();
        renderGroupPanel();
        renderGroupsList();
        renderDashboard();
      } else if (btn.dataset.action === 'delete-task') {
        group.tasks = group.tasks.filter((t) => t.id !== id);
        persist();
        renderGroupPanel();
        showToast('Task removed');
      }
    });

    $('#group-resources-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete-resource"]');
      if (!btn) return;
      const group = data.groups.find((g) => g.id === activeGroupId);
      if (!group) return;
      group.resources = group.resources.filter((r) => r.id !== btn.dataset.id);
      persist();
      renderGroupPanel();
      showToast('Resource removed');
    });

    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-overlay').addEventListener('click', (e) => {
      if (e.target === $('#modal-overlay')) closeModal();
    });

    $('#reset-data-btn').addEventListener('click', () => {
      if (confirm('Reset all data? This cannot be undone.')) {
        Notifications.stopChecking();
        localStorage.removeItem('survive_uow_data');
        localStorage.removeItem('camurenew_data');
        data = Storage.defaultData();
        activeFriendId = null;
        activeGroupId = null;
        showOnboarding();
        showToast('Data reset. Welcome back!', 'warning');
      }
    });
  }

  init();
})();
