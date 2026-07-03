/**
 * Survive UOW — Campus module (clubs, gossip, news, cafeteria)
 */
const Campus = (() => {
  const CLUB_CATALOG = [
    { id: 'debate', name: 'UOW Debate Society', category: 'Academic', day: 'Wed', time: '5–7 PM', location: 'Block A, Room 201', desc: 'Public speaking, MUN prep & friendly arguments.', emoji: '🎤' },
    { id: 'coding', name: 'CodeCraft UOW', category: 'Tech', day: 'Fri', time: '3–5 PM', location: 'Computer Lab 2', desc: 'Hackathons, web dev workshops & project nights.', emoji: '💻' },
    { id: 'photo', name: 'Shutter Squad', category: 'Arts', day: 'Sat', time: '10 AM–1 PM', location: 'Campus Garden', desc: 'Photo walks, editing tips & exhibition prep.', emoji: '📷' },
    { id: 'dance', name: 'Rhythm UOW Dance', category: 'Arts', day: 'Tue', time: '6–8 PM', location: 'Multipurpose Hall', desc: 'Hip-hop, contemporary & annual showcase.', emoji: '💃' },
    { id: 'music', name: 'Harmony Music Club', category: 'Arts', day: 'Thu', time: '4–6 PM', location: 'Music Room', desc: 'Jam sessions, open mic & band formation.', emoji: '🎸' },
    { id: 'entrepreneur', name: 'Startup Spark', category: 'Career', day: 'Mon', time: '5–7 PM', location: 'Innovation Hub', desc: 'Pitch nights, founder talks & biz plans.', emoji: '🚀' },
    { id: 'green', name: 'Eco Warriors UOW', category: 'Community', day: 'Wed', time: '12–2 PM', location: 'Green Corner', desc: 'Recycling drives, tree planting & sustainability.', emoji: '🌱' },
    { id: 'football', name: 'UOW FC', category: 'Sports', day: 'Sat', time: '7–9 AM', location: 'Sports Field', desc: 'Weekly matches & inter-uni tournaments.', emoji: '⚽' },
    { id: 'basketball', name: 'Hoops UOW', category: 'Sports', day: 'Sun', time: '8–10 AM', location: 'Indoor Court', desc: 'Pick-up games & varsity training.', emoji: '🏀' },
    { id: 'badminton', name: 'Smash Club', category: 'Sports', day: 'Fri', time: '6–8 PM', location: 'Sports Complex', desc: 'Doubles nights & friendly competitions.', emoji: '🏸' },
    { id: 'anime', name: 'Otaku Society', category: 'Social', day: 'Sat', time: '2–5 PM', location: 'Student Lounge', desc: 'Anime screenings, cosplay & manga swaps.', emoji: '🎌' },
    { id: 'volunteer', name: 'Helping Hands UOW', category: 'Community', day: 'Sun', time: '9 AM–12 PM', location: 'Meet at Main Gate', desc: 'Orphanage visits, food drives & outreach.', emoji: '🤝' },
    { id: 'chess', name: 'Checkmate Club', category: 'Games', day: 'Thu', time: '12–2 PM', location: 'Library Annex', desc: 'Blitz chess, puzzles & tournament prep.', emoji: '♟️' },
    { id: 'film', name: 'Reel UOW Film Society', category: 'Arts', day: 'Fri', time: '7–10 PM', location: 'Lecture Theatre B', desc: 'Movie nights, short film projects & critiques.', emoji: '🎬' },
    { id: 'toastmasters', name: 'UOW Toastmasters', category: 'Career', day: 'Tue', time: '12–1 PM', location: 'Seminar Room 3', desc: 'Leadership speaking & presentation skills.', emoji: '🗣️' },
    { id: 'gaming', name: 'Pixel Arena Esports', category: 'Games', day: 'Sat', time: '6–10 PM', location: 'Gaming Lounge', desc: 'Valorant, MLBB leagues & LAN parties.', emoji: '🎮' },
    { id: 'baking', name: 'Sweet Campus Bakers', category: 'Social', day: 'Wed', time: '3–5 PM', location: 'Culinary Lab', desc: 'Bake sales, recipes & charity fundraisers.', emoji: '🧁' },
    { id: 'journalism', name: 'Campus Chronicle Press', category: 'Academic', day: 'Mon', time: '4–6 PM', location: 'Media Studio', desc: 'Student newspaper, podcasts & interviews.', emoji: '📰' },
    { id: 'yoga', name: 'Zen UOW Wellness', category: 'Wellness', day: 'Daily', time: '7–8 AM', location: 'Rooftop Deck', desc: 'Morning yoga, meditation & stress relief.', emoji: '🧘' },
    { id: 'invest', name: 'Finance & Invest Club', category: 'Career', day: 'Thu', time: '5–7 PM', location: 'Block B, Room 105', desc: 'Stock sim, crypto talks & personal finance.', emoji: '📈' }
  ];

  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-MY', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime(iso) {
    const d = new Date(iso);
    const diff = Date.now() - d;
    if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return formatDate(iso);
  }

  function isClubJoined(data, clubId) {
    return (data.clubEnrollments || []).find((e) => e.clubId === clubId);
  }

  function renderClubs(data, filter) {
    const el = document.getElementById('clubs-list');
    if (!el) return;
    let clubs = CLUB_CATALOG;
    if (filter === 'joined') {
      const ids = new Set((data.clubEnrollments || []).map((e) => e.clubId));
      clubs = clubs.filter((c) => ids.has(c.id));
    } else if (filter === 'available') {
      const ids = new Set((data.clubEnrollments || []).map((e) => e.clubId));
      clubs = clubs.filter((c) => !ids.has(c.id));
    } else if (filter !== 'all') {
      clubs = clubs.filter((c) => c.category.toLowerCase() === filter);
    }

    document.getElementById('clubs-count').textContent = CLUB_CATALOG.length + ' clubs on campus';

    el.innerHTML = clubs.map((c) => {
      const enrollment = isClubJoined(data, c.id);
      const status = enrollment?.status || '';
      return `
        <div class="doodle-card club-card">
          <div class="club-emoji">${c.emoji}</div>
          <div class="club-body">
            <div class="club-name">${esc(c.name)}</div>
            <div class="club-meta">${esc(c.category)} · ${esc(c.day)} ${esc(c.time)} · ${esc(c.location)}</div>
            <p class="club-desc">${esc(c.desc)}</p>
          </div>
          ${enrollment
            ? `<span class="status-pill status-enrolled">${status === 'waitlisted' ? 'Waitlisted' : 'Joined ✓'}</span>
               <button class="btn btn-sm btn-ghost" data-campus="leave-club" data-id="${c.id}">Leave</button>`
            : `<button class="btn btn-sm btn-primary" data-campus="join-club" data-id="${c.id}">Join Club</button>`}
        </div>`;
    }).join('');
  }

  function renderGossip(data) {
    const el = document.getElementById('gossip-feed');
    if (!el) return;
    const posts = [...(data.gossip || [])].sort((a, b) => new Date(b.time) - new Date(a.time));

    if (!posts.length) {
      el.innerHTML = '<div class="doodle-empty">No gossip yet… spill the tea ☕</div>';
      return;
    }

    el.innerHTML = posts.map((p) => `
      <div class="doodle-card gossip-card">
        <div class="gossip-header">
          <span class="gossip-author">${p.anonymous ? '🕵️ Anonymous' : esc(p.author)}</span>
          <span class="gossip-time">${formatTime(p.time)}</span>
        </div>
        <p class="gossip-text">${esc(p.text)}</p>
        <div class="gossip-actions">
          <button class="gossip-like ${p.liked ? 'liked' : ''}" data-campus="like-gossip" data-id="${p.id}">
            ${p.liked ? '❤️' : '🤍'} ${p.likes || 0}
          </button>
          <button class="icon-btn delete" data-campus="delete-gossip" data-id="${p.id}">✕</button>
        </div>
      </div>`).join('');
  }

  function renderNews(data) {
    const el = document.getElementById('news-list');
    if (!el) return;
    const news = [...(data.uowNews || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

    el.innerHTML = news.map((n) => `
      <article class="doodle-card news-card">
        <div class="news-tag">${esc(n.category)}</div>
        <h3 class="news-title">${esc(n.title)}</h3>
        <p class="news-summary">${esc(n.summary)}</p>
        <div class="news-footer">
          <span>${formatDate(n.date)}</span>
          <span class="news-source">${esc(n.source || 'UOW Malaysia')}</span>
        </div>
      </article>`).join('');
  }

  function isStallOpen(stall) {
    if (stall.isOpen === false) return false;
    const h = new Date().getHours();
    return h >= stall.openHour && h < stall.closeHour;
  }

  function renderCafeteria(data) {
    const stallsEl = document.getElementById('cafeteria-stalls');
    const menuEl = document.getElementById('cafeteria-menu');
    const cartEl = document.getElementById('cafeteria-cart');
    if (!stallsEl) return;

    const stalls = data.cafeteriaStalls || [];
    const activeId = data._activeStall || stalls[0]?.id;

    stallsEl.innerHTML = stalls.map((s) => {
      const open = isStallOpen(s);
      return `
        <button class="stall-card ${s.id === activeId ? 'active' : ''} ${open ? 'open' : 'closed'}" data-campus="select-stall" data-id="${s.id}">
          <span class="stall-emoji">${s.emoji}</span>
          <span class="stall-name">${esc(s.name)}</span>
          <span class="stall-status ${open ? 'open' : 'closed'}">${open ? '🟢 Open' : '🔴 Closed'}</span>
          <span class="stall-hours">${s.openHour}:00 – ${s.closeHour}:00</span>
        </button>`;
    }).join('');

    const stall = stalls.find((s) => s.id === activeId);
    if (!stall || !menuEl) return;

    const open = isStallOpen(stall);
    menuEl.innerHTML = `
      <div class="menu-header">
        <h3>${stall.emoji} ${esc(stall.name)}</h3>
        <span class="stall-status ${open ? 'open' : 'closed'}">${open ? 'Open now' : 'Closed — ordering disabled'}</span>
      </div>
      <div class="menu-items">
        ${stall.menu.map((item) => `
          <div class="menu-item">
            <div>
              <div class="menu-item-name">${esc(item.name)}</div>
              <div class="menu-item-desc">${esc(item.desc || '')}</div>
            </div>
            <div class="menu-item-right">
              <span class="menu-price">RM ${item.price.toFixed(2)}</span>
              ${open ? `<button class="btn btn-sm btn-primary" data-campus="add-cart" data-stall="${stall.id}" data-item="${item.id}">+ Add</button>` : ''}
            </div>
          </div>`).join('')}
      </div>`;

    const cart = data.cart || [];
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    if (cartEl) {
      cartEl.innerHTML = cart.length ? `
        <h4>Your order 🛒</h4>
        ${cart.map((i) => `
          <div class="cart-row">
            <span>${esc(i.name)} × ${i.qty}</span>
            <span>RM ${(i.price * i.qty).toFixed(2)}</span>
            <button class="icon-btn delete" data-campus="remove-cart" data-id="${i.id}">✕</button>
          </div>`).join('')}
        <div class="cart-total"><strong>Total: RM ${total.toFixed(2)}</strong></div>
        <button class="btn btn-primary btn-block" id="place-order-btn" ${!open ? 'disabled' : ''}>Place Order</button>
      ` : '<p class="doodle-empty">Cart is empty — pick something yummy!</p>';
    }
  }

  function bind(data, persist, showToast, openModal, closeModal) {
    document.getElementById('post-gossip-btn')?.addEventListener('click', () => {
      openModal('Spill the Tea ☕', `
        <div class="form-group"><label>What's the gossip?</label>
          <textarea id="f-gossip" placeholder="Did you hear about…" maxlength="280"></textarea></div>
        <label class="checkbox-label"><input type="checkbox" id="f-anon"> Post anonymously 🕵️</label>`,
        `<button class="btn btn-ghost" id="modal-cancel">Cancel</button>
         <button class="btn btn-primary" id="modal-save">Post</button>`);
      document.getElementById('modal-cancel').onclick = closeModal;
      document.getElementById('modal-save').onclick = () => {
        const text = document.getElementById('f-gossip').value.trim();
        if (!text) { showToast('Write something first!', 'error'); return; }
        data.gossip.unshift({
          id: Storage.uid(),
          author: data.profile.name,
          text,
          anonymous: document.getElementById('f-anon').checked,
          likes: 0,
          liked: false,
          time: new Date().toISOString()
        });
        persist(); closeModal(); renderGossip(data);
        showToast('Gossip posted! 👀');
      };
    });

    document.addEventListener('click', (e) => {
      if (e.target.id === 'place-order-btn' || e.target.closest('#place-order-btn')) {
        if (!data.cart?.length) return;
        const total = data.cart.reduce((s, i) => s + i.price * i.qty, 0);
        data.orders = data.orders || [];
        data.orders.unshift({ id: Storage.uid(), items: [...data.cart], total, time: new Date().toISOString(), status: 'preparing' });
        data.cart = [];
        persist(); renderCafeteria(data);
        showToast(`Order placed! RM ${total.toFixed(2)} — pick up in ~15 min 🍽️`);
        return;
      }

      const btn = e.target.closest('[data-campus]');
      if (!btn) return;
      const action = btn.dataset.campus;
      const id = btn.dataset.id;

      if (action === 'join-club') {
        if (isClubJoined(data, id)) return;
        data.clubEnrollments.push({ clubId: id, status: 'joined', joinedAt: new Date().toISOString() });
        persist(); renderClubs(data, window.SurviveUOW?.clubFilter || 'all');
        showToast('Welcome to the club! 🎉');
      } else if (action === 'leave-club') {
        data.clubEnrollments = data.clubEnrollments.filter((e) => e.clubId !== id);
        persist(); renderClubs(data, window.SurviveUOW?.clubFilter || 'all');
        showToast('Left the club');
      } else if (action === 'like-gossip') {
        const post = data.gossip.find((p) => p.id === id);
        if (post) {
          post.liked = !post.liked;
          post.likes = (post.likes || 0) + (post.liked ? 1 : -1);
          persist(); renderGossip(data);
        }
      } else if (action === 'delete-gossip') {
        data.gossip = data.gossip.filter((p) => p.id !== id);
        persist(); renderGossip(data);
      } else if (action === 'select-stall') {
        data._activeStall = id;
        renderCafeteria(data);
      } else if (action === 'add-cart') {
        const stall = data.cafeteriaStalls.find((s) => s.id === btn.dataset.stall);
        const item = stall?.menu.find((m) => m.id === btn.dataset.item);
        if (!item) return;
        data.cart = data.cart || [];
        const existing = data.cart.find((c) => c.id === item.id);
        if (existing) existing.qty++;
        else data.cart.push({ id: item.id, name: item.name, price: item.price, qty: 1, stall: stall.name });
        persist(); renderCafeteria(data);
        showToast(`Added ${item.name}!`);
      } else if (action === 'remove-cart') {
        data.cart = data.cart.filter((c) => c.id !== id);
        persist(); renderCafeteria(data);
      }
    });
  }

  return { CLUB_CATALOG, renderClubs, renderGossip, renderNews, renderCafeteria, bind };
})();
