/**
 * Survive UOW — Academics (attendance, transcript, budgeting)
 */
const Academics = (() => {
  const GRADE_POINTS = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'D-': 0.7,
    'F': 0.0
  };

  const GRADES = Object.keys(GRADE_POINTS);
  const EXPENSE_CATS = ['food', 'transport', 'study', 'clubs', 'entertainment', 'other'];

  function calculateGPA(transcript) {
    if (!transcript.length) return { gpa: 0, credits: 0, courses: 0 };
    let totalPoints = 0, totalCredits = 0;
    transcript.forEach((c) => {
      const pts = GRADE_POINTS[c.grade];
      if (pts !== undefined) { totalPoints += pts * c.credits; totalCredits += c.credits; }
    });
    return { gpa: totalCredits ? totalPoints / totalCredits : 0, credits: totalCredits, courses: transcript.length };
  }

  function gradeClass(grade) {
    const g = grade.charAt(0).toUpperCase();
    if (g === 'A') return 'grade-a';
    if (g === 'B') return 'grade-b';
    if (g === 'C') return 'grade-c';
    if (g === 'D') return 'grade-d';
    return 'grade-f';
  }

  function formatMoney(n) {
    return 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-MY', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  function getBudgetSummary(data) {
    const items = data.expenses || [];
    const income = items.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const spent = items.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const limit = data.budgetLimit || 800;
    return { income, spent, remaining: income - spent, limit, overBudget: spent > limit };
  }

  function renderAttendance(data, filter) {
    const summaryEl = document.getElementById('attendance-summary');
    const listEl = document.getElementById('attendance-list');
    const records = data.attendance || [];
    const counts = { present: 0, absent: 0, late: 0, excused: 0 };
    records.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });
    const total = records.length;
    const rate = total ? Math.round(((counts.present + counts.late) / total) * 100) : 100;

    summaryEl.innerHTML = `
      <div class="attend-stat present"><span class="attend-stat-value">${counts.present}</span><span class="attend-stat-label">Present</span></div>
      <div class="attend-stat absent"><span class="attend-stat-value">${counts.absent}</span><span class="attend-stat-label">Absent</span></div>
      <div class="attend-stat late"><span class="attend-stat-value">${counts.late}</span><span class="attend-stat-label">Late</span></div>
      <div class="attend-stat rate"><span class="attend-stat-value">${rate}%</span><span class="attend-stat-label">Rate</span></div>`;

    let items = filter === 'all' ? records : records.filter((r) => r.status === filter);
    items = [...items].sort((a, b) => new Date(b.date) - new Date(a.date));

    listEl.innerHTML = items.length ? items.map((r) => `
      <div class="doodle-card academic-card-row">
        <span class="doodle-emoji">✓</span>
        <div class="academic-body">
          <div class="academic-title">${esc(r.courseName)}</div>
          <div class="academic-meta">${formatDate(r.date)}</div>
        </div>
        <span class="status-pill status-${r.status}">${r.status}</span>
        <button class="icon-btn delete" data-academic="delete-attendance" data-id="${r.id}">✕</button>
      </div>`).join('') : '<div class="doodle-empty">No records yet</div>';
  }

  function renderTranscript(data) {
    const { gpa, credits, courses } = calculateGPA(data.transcript || []);
    document.getElementById('gpa-value').textContent = gpa.toFixed(2);
    document.getElementById('gpa-credits').textContent = credits;
    document.getElementById('gpa-courses').textContent = courses;

    const el = document.getElementById('transcript-list');
    const items = data.transcript || [];
    el.innerHTML = items.length ? `
      <table class="transcript-table">
        <thead><tr><th>Code</th><th>Course</th><th>Credits</th><th>Grade</th><th>Term</th><th></th></tr></thead>
        <tbody>${items.map((c) => `
          <tr>
            <td><strong>${esc(c.courseCode)}</strong></td>
            <td>${esc(c.courseName)}</td>
            <td>${c.credits}</td>
            <td><span class="grade-badge ${gradeClass(c.grade)}">${esc(c.grade)}</span></td>
            <td>${esc(c.semester)} ${c.year}</td>
            <td>
              <button class="icon-btn" data-academic="edit-transcript" data-id="${c.id}">✎</button>
              <button class="icon-btn delete" data-academic="delete-transcript" data-id="${c.id}">✕</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<div class="doodle-empty">No grades yet — add your courses!</div>';
  }

  function renderBudget(data, filter) {
    const { income, spent, remaining, limit } = getBudgetSummary(data);
    const pct = limit ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

    document.getElementById('budget-summary').innerHTML = `
      <div class="bill-stat total"><span class="bill-stat-value">${formatMoney(income)}</span><span class="bill-stat-label">Income</span></div>
      <div class="bill-stat due"><span class="bill-stat-value">${formatMoney(spent)}</span><span class="bill-stat-label">Spent</span></div>
      <div class="bill-stat paid"><span class="bill-stat-value">${formatMoney(remaining)}</span><span class="bill-stat-label">Left over</span></div>`;

    document.getElementById('budget-bar').innerHTML = `
      <div class="budget-bar-label"><span>Monthly budget: ${formatMoney(limit)}</span><span>${pct}% used</span></div>
      <div class="budget-bar-track"><div class="budget-bar-fill ${pct > 90 ? 'danger' : ''}" style="width:${pct}%"></div></div>`;

    let items = data.expenses || [];
    if (filter === 'expense') items = items.filter((e) => e.type === 'expense');
    else if (filter === 'income') items = items.filter((e) => e.type === 'income');
    else if (filter !== 'all') items = items.filter((e) => e.category === filter);
    items = [...items].sort((a, b) => new Date(b.date) - new Date(a.date));

    document.getElementById('budget-list').innerHTML = items.length ? items.map((e) => `
      <div class="doodle-card academic-card-row">
        <span class="doodle-emoji">${e.type === 'income' ? '💰' : '🧾'}</span>
        <div class="academic-body">
          <div class="academic-title">${esc(e.description)}</div>
          <div class="academic-meta">${esc(e.category)} · ${formatDate(e.date)}</div>
        </div>
        <span class="amount ${e.type === 'income' ? 'income' : 'expense'}">${e.type === 'income' ? '+' : '-'}${formatMoney(e.amount)}</span>
        <button class="icon-btn delete" data-academic="delete-expense" data-id="${e.id}">✕</button>
      </div>`).join('') : '<div class="doodle-empty">No expenses logged</div>';
  }

  function bindModals(data, persist, showToast, openModal, closeModal) {
    const courses = () => [...new Set((data.timetable || []).filter((t) => t.type === 'class').map((t) => t.name))];

    document.getElementById('add-attendance-btn')?.addEventListener('click', () => openAttendanceModal(null));
    document.getElementById('add-transcript-btn')?.addEventListener('click', () => openTranscriptModal(null));
    document.getElementById('add-expense-btn')?.addEventListener('click', () => openExpenseModal(null));

    function openAttendanceModal(existing) {
      const r = existing || { courseName: '', date: new Date().toISOString().slice(0, 10), status: 'present' };
      const opts = courses().map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
      openModal('Log Attendance', `
        <div class="form-group"><label>Class</label>
          <select id="f-acourse">${opts}<option value="__custom">Other…</option></select>
          <input type="text" id="f-acourse-custom" placeholder="Class name" style="margin-top:8px;display:none">
        </div>
        <div class="form-row">
          <div class="form-group"><label>Date</label><input type="date" id="f-adate" value="${r.date}"></div>
          <div class="form-group"><label>Status</label>
            <select id="f-astatus">
              <option value="present">Present</option><option value="absent">Absent</option>
              <option value="late">Late</option><option value="excused">Excused</option>
            </select>
          </div>
        </div>`,
        `<button class="btn btn-ghost" id="modal-cancel">Cancel</button><button class="btn btn-primary" id="modal-save">Log</button>`);

      document.getElementById('f-astatus').value = r.status;
      document.getElementById('f-acourse').onchange = (e) => {
        document.getElementById('f-acourse-custom').style.display = e.target.value === '__custom' ? 'block' : 'none';
      };
      document.getElementById('modal-cancel').onclick = closeModal;
      document.getElementById('modal-save').onclick = () => {
        const sel = document.getElementById('f-acourse');
        const course = sel.value === '__custom' ? document.getElementById('f-acourse-custom').value.trim() : sel.value;
        if (!course) { showToast('Pick a class', 'error'); return; }
        const entry = { courseName: course, date: document.getElementById('f-adate').value, status: document.getElementById('f-astatus').value };
        if (existing) Object.assign(existing, entry);
        else data.attendance.push({ id: Storage.uid(), ...entry });
        persist(); closeModal(); showToast('Logged!'); window.SurviveUOW?.renderAll();
      };
    }

    function openTranscriptModal(existing) {
      const c = existing || { courseCode: '', courseName: '', credits: 3, grade: 'B', semester: 'Trimester 1', year: new Date().getFullYear() };
      openModal(existing ? 'Edit Grade' : 'Add Grade', `
        <div class="form-row">
          <div class="form-group"><label>Code</label><input type="text" id="f-tcode" value="${esc(c.courseCode)}" required></div>
          <div class="form-group"><label>Credits</label><input type="number" id="f-tcredits" value="${c.credits}" min="1" max="6"></div>
        </div>
        <div class="form-group"><label>Course</label><input type="text" id="f-tname" value="${esc(c.courseName)}" required></div>
        <div class="form-row">
          <div class="form-group"><label>Grade</label><select id="f-grade">${GRADES.map((g) => `<option ${c.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
          <div class="form-group"><label>Year</label><input type="number" id="f-year" value="${c.year}"></div>
        </div>
        <div class="form-group"><label>Trimester</label><input type="text" id="f-tsem" value="${esc(c.semester)}"></div>`,
        `<button class="btn btn-ghost" id="modal-cancel">Cancel</button><button class="btn btn-primary" id="modal-save">Save</button>`);
      document.getElementById('modal-cancel').onclick = closeModal;
      document.getElementById('modal-save').onclick = () => {
        const entry = {
          courseCode: document.getElementById('f-tcode').value.trim(),
          courseName: document.getElementById('f-tname').value.trim(),
          credits: parseInt(document.getElementById('f-tcredits').value) || 3,
          grade: document.getElementById('f-grade').value,
          semester: document.getElementById('f-tsem').value.trim(),
          year: parseInt(document.getElementById('f-year').value)
        };
        if (!entry.courseCode || !entry.courseName) { showToast('Fill in course details', 'error'); return; }
        if (existing) Object.assign(existing, entry);
        else data.transcript.push({ id: Storage.uid(), ...entry });
        persist(); closeModal(); showToast('Transcript updated'); window.SurviveUOW?.renderAll();
      };
    }

    function openExpenseModal(existing) {
      const e = existing || { description: '', amount: 0, date: new Date().toISOString().slice(0, 10), category: 'food', type: 'expense' };
      openModal('Log Expense / Income', `
        <div class="form-group"><label>Type</label>
          <select id="f-etype"><option value="expense">Expense</option><option value="income">Income</option></select>
        </div>
        <div class="form-group"><label>Description</label><input type="text" id="f-edesc" value="${esc(e.description)}" required></div>
        <div class="form-row">
          <div class="form-group"><label>Amount (RM)</label><input type="number" id="f-eamount" value="${e.amount}" min="0" step="0.01"></div>
          <div class="form-group"><label>Category</label>
            <select id="f-ecat">${EXPENSE_CATS.map((c) => `<option value="${c}">${c}</option>`).join('')}<option value="income">income</option></select>
          </div>
        </div>
        <div class="form-group"><label>Date</label><input type="date" id="f-edate" value="${e.date}"></div>`,
        `<button class="btn btn-ghost" id="modal-cancel">Cancel</button><button class="btn btn-primary" id="modal-save">Save</button>`);
      document.getElementById('f-etype').value = e.type;
      document.getElementById('f-ecat').value = e.category;
      document.getElementById('modal-cancel').onclick = closeModal;
      document.getElementById('modal-save').onclick = () => {
        const type = document.getElementById('f-etype').value;
        const entry = {
          description: document.getElementById('f-edesc').value.trim(),
          amount: parseFloat(document.getElementById('f-eamount').value) || 0,
          category: type === 'income' ? 'income' : document.getElementById('f-ecat').value,
          date: document.getElementById('f-edate').value,
          type
        };
        if (!entry.description) { showToast('Add a description', 'error'); return; }
        if (existing) Object.assign(existing, entry);
        else data.expenses.push({ id: Storage.uid(), ...entry });
        persist(); closeModal(); showToast('Saved!'); window.SurviveUOW?.renderAll();
      };
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-academic]');
      if (!btn) return;
      const { academic: action, id } = btn.dataset;
      if (action === 'delete-attendance') {
        data.attendance = data.attendance.filter((x) => x.id !== id);
        persist(); showToast('Removed'); window.SurviveUOW?.renderAll();
      } else if (action === 'delete-transcript') {
        data.transcript = data.transcript.filter((x) => x.id !== id);
        persist(); showToast('Removed'); window.SurviveUOW?.renderAll();
      } else if (action === 'edit-transcript') {
        openTranscriptModal(data.transcript.find((x) => x.id === id));
      } else if (action === 'delete-expense') {
        data.expenses = data.expenses.filter((x) => x.id !== id);
        persist(); showToast('Removed'); window.SurviveUOW?.renderAll();
      }
    });
  }

  return { GRADES, calculateGPA, getBudgetSummary, formatMoney, renderAttendance, renderTranscript, renderBudget, bindModals };
})();
