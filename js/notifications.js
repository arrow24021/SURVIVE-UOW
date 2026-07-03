/**
 * Survive UOW — Deadline reminder notifications
 */
const Notifications = (() => {
  let checkInterval = null;

  function isSupported() {
    return 'Notification' in window;
  }

  async function requestPermission() {
    if (!isSupported()) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }

  function getPermissionStatus() {
    if (!isSupported()) return 'unsupported';
    return Notification.permission;
  }

  function show(title, body) {
    if (!isSupported() || Notification.permission !== 'granted') return;
    try {
      new Notification(title, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%230d9488" rx="20" width="100" height="100"/><text x="50" y="62" text-anchor="middle" fill="white" font-size="36" font-family="sans-serif" font-weight="bold">CR</text></svg>'
      });
    } catch {
      /* ignore */
    }
  }

  function daysUntil(dueDate) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  }

  function checkDeadlines(data, onToast) {
    if (!data.settings.notificationsEnabled) return;

    const reminded = new Set(data.settings.remindedAssignments || []);
    let changed = false;

    data.assignments.forEach((a) => {
      if (a.done) return;
      const days = daysUntil(a.dueDate);
      const reminderKey = `${a.id}_${days <= 0 ? 'overdue' : days <= 1 ? '1day' : '3day'}`;

      if (days <= 0 && !reminded.has(`${a.id}_overdue`)) {
        show('Survive UOW — Overdue!', `"${a.title}" was due ${Math.abs(days) === 0 ? 'today' : Math.abs(days) + ' day(s) ago'}`);
        reminded.add(`${a.id}_overdue`);
        changed = true;
        onToast?.(`Overdue: ${a.title}`, 'warning');
      } else if (days === 1 && !reminded.has(`${a.id}_1day`)) {
        show('Survive UOW — Due Tomorrow!', `"${a.title}" is due tomorrow.`);
        reminded.add(`${a.id}_1day`);
        changed = true;
        onToast?.(`Due tomorrow: ${a.title}`, 'warning');
      } else if (days > 1 && days <= 3 && !reminded.has(`${a.id}_3day`)) {
        show('Survive UOW — Deadline Approaching', `"${a.title}" is due in ${days} days.`);
        reminded.add(`${a.id}_3day`);
        changed = true;
        onToast?.(`Due in ${days} days: ${a.title}`, 'success');
      }
    });

    if (changed) {
      data.settings.remindedAssignments = [...reminded];
    }
  }

  function startChecking(getData, saveData, onToast) {
    stopChecking();
    const run = () => {
      const data = getData();
      checkDeadlines(data, onToast);
      saveData(data);
    };
    run();
    checkInterval = setInterval(run, 60000);
  }

  function stopChecking() {
    if (checkInterval) {
      clearInterval(checkInterval);
      checkInterval = null;
    }
  }

  return {
    isSupported,
    requestPermission,
    getPermissionStatus,
    show,
    daysUntil,
    checkDeadlines,
    startChecking,
    stopChecking
  };
})();
