/**
 * Survive UOW — Local storage
 */
const Storage = (() => {
  const KEY = 'survive_uow_data';
  const LEGACY_KEY = 'camurenew_data';

  const defaultData = () => ({
    profile: null,
    assignments: [],
    timetable: [],
    friends: [],
    conversations: {},
    groups: [],
    clubEnrollments: [],
    attendance: [],
    transcript: [],
    expenses: [],
    budgetLimit: 800,
    gossip: [],
    uowNews: [],
    cafeteriaStalls: [],
    cart: [],
    orders: [],
    gameScores: { math: 0, vocab: 0, memory: 999 },
    settings: { notificationsEnabled: false, remindedAssignments: [] }
  });

  function load() {
    try {
      let raw = localStorage.getItem(KEY);
      if (!raw) raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      const defaults = defaultData();
      return {
        ...defaults,
        ...parsed,
        expenses: parsed.expenses || parsed.billing || [],
        clubEnrollments: parsed.clubEnrollments || [],
        gossip: parsed.gossip || [],
        uowNews: parsed.uowNews || [],
        cafeteriaStalls: parsed.cafeteriaStalls?.length ? parsed.cafeteriaStalls : defaults.cafeteriaStalls,
        gameScores: { ...defaults.gameScores, ...(parsed.gameScores || {}) },
        settings: { ...defaults.settings, ...(parsed.settings || {}) }
      };
    } catch {
      return defaultData();
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function cafeteriaStalls() {
    return [
      {
        id: 'nasi', name: 'Nasi Lemak Corner', emoji: '🍚', openHour: 7, closeHour: 15, isOpen: true,
        menu: [
          { id: 'nl1', name: 'Nasi Lemak Special', price: 8.50, desc: 'Sambal, egg, peanuts, anchovies' },
          { id: 'nl2', name: 'Nasi Lemak Ayam', price: 10.00, desc: 'Crispy fried chicken' },
          { id: 'nl3', name: 'Teh Tarik', price: 2.50, desc: 'Pulled milk tea' },
          { id: 'nl4', name: 'Milo Ais', price: 3.00, desc: 'Iced chocolate malt' }
        ]
      },
      {
        id: 'western', name: 'Grill & Toast', emoji: '🍔', openHour: 10, closeHour: 20, isOpen: true,
        menu: [
          { id: 'w1', name: 'Chicken Chop', price: 14.90, desc: 'Black pepper sauce + fries' },
          { id: 'w2', name: 'Fish & Chips', price: 13.50, desc: 'Beer-battered fish' },
          { id: 'w3', name: 'Club Sandwich', price: 9.90, desc: 'Triple decker classic' },
          { id: 'w4', name: 'Mushroom Soup', price: 5.50, desc: 'With garlic bread' }
        ]
      },
      {
        id: 'mamak', name: 'Mamak Stall 24', emoji: '🫓', openHour: 11, closeHour: 23, isOpen: true,
        menu: [
          { id: 'm1', name: 'Roti Canai', price: 2.50, desc: 'Plain or egg' },
          { id: 'm2', name: 'Mee Goreng', price: 7.00, desc: 'Spicy fried noodles' },
          { id: 'm3', name: 'Maggi Goreng', price: 6.50, desc: 'Student classic' },
          { id: 'm4', name: 'Teh O Ais Limau', price: 3.50, desc: 'Iced tea with lime' }
        ]
      },
      {
        id: 'korean', name: 'K-Street Bowl', emoji: '🍜', openHour: 11, closeHour: 19, isOpen: true,
        menu: [
          { id: 'k1', name: 'Bibimbap', price: 12.00, desc: 'Mixed rice bowl' },
          { id: 'k2', name: 'Kimchi Fried Rice', price: 10.50, desc: 'With fried egg' },
          { id: 'k3', name: 'Tteokbokki', price: 8.00, desc: 'Spicy rice cakes' },
          { id: 'k4', name: 'Korean Fried Chicken', price: 11.00, desc: '6 pcs, yangnyeom' }
        ]
      },
      {
        id: 'healthy', name: 'Green Bowl Café', emoji: '🥗', openHour: 8, closeHour: 16, isOpen: true,
        menu: [
          { id: 'h1', name: 'Caesar Salad', price: 11.00, desc: 'Grilled chicken option' },
          { id: 'h2', name: 'Acai Bowl', price: 13.00, desc: 'Granola & fruits' },
          { id: 'h3', name: 'Smoothie Blend', price: 9.00, desc: 'Berry or mango' },
          { id: 'h4', name: 'Wrap of the Day', price: 10.00, desc: 'Wholemeal wrap' }
        ]
      },
      {
        id: 'dessert', name: 'Sweet Treats', emoji: '🧋', openHour: 12, closeHour: 18, isOpen: false,
        menu: [
          { id: 'd1', name: 'Brown Sugar Boba', price: 8.50, desc: 'Fresh milk pearls' },
          { id: 'd2', name: 'Waffle Ice Cream', price: 9.00, desc: 'Belgian waffle' },
          { id: 'd3', name: 'Croissant', price: 5.00, desc: 'Butter or chocolate' },
          { id: 'd4', name: 'Matcha Latte', price: 7.50, desc: 'Oat milk option' }
        ]
      }
    ];
  }

  function seedDemoData(name) {
    const now = new Date();
    const addDays = (d) => { const dt = new Date(now); dt.setDate(dt.getDate() + d); return dt.toISOString(); };
    const dateOnly = (d) => { const dt = new Date(now); dt.setDate(dt.getDate() + d); return dt.toISOString().slice(0, 10); };

    return {
      profile: { name, email: '', studentId: 'UOW' + Math.floor(100000 + Math.random() * 900000), campus: 'UOW Malaysia', createdAt: now.toISOString() },
      assignments: [
        { id: uid(), title: 'Programming Assignment 2', subject: 'CSIT321', dueDate: addDays(2), priority: 'high', notes: 'Submit on Moodle', done: false, createdAt: now.toISOString() },
        { id: uid(), title: 'Business Report Draft', subject: 'COMM202', dueDate: addDays(5), priority: 'medium', notes: '2000 words min', done: false, createdAt: now.toISOString() },
        { id: uid(), title: 'Lab Report — Networking', subject: 'ITNET301', dueDate: addDays(1), priority: 'high', notes: 'Include topology diagram', done: false, createdAt: now.toISOString() },
        { id: uid(), title: 'Read Week 8 Slides', subject: 'MATH102', dueDate: addDays(-1), priority: 'low', notes: '', done: false, createdAt: now.toISOString() }
      ],
      timetable: [
        { id: uid(), name: 'CSIT321 Lecture', type: 'class', day: 0, startHour: 9, endHour: 11, location: 'Block C, LT1' },
        { id: uid(), name: 'COMM202 Tutorial', type: 'class', day: 0, startHour: 14, endHour: 15, location: 'Block A, 203' },
        { id: uid(), name: 'ITNET301 Lab', type: 'class', day: 1, startHour: 10, endHour: 12, location: 'Network Lab' },
        { id: uid(), name: 'MATH102 Lecture', type: 'class', day: 2, startHour: 11, endHour: 12, location: 'Block B, 105' },
        { id: uid(), name: 'CodeCraft UOW', type: 'club', day: 4, startHour: 15, endHour: 17, location: 'Computer Lab 2' },
        { id: uid(), name: 'UOW Debate Society', type: 'club', day: 2, startHour: 17, endHour: 19, location: 'Block A, 201' }
      ],
      clubEnrollments: [
        { clubId: 'coding', status: 'joined', joinedAt: addDays(-30) },
        { clubId: 'debate', status: 'joined', joinedAt: addDays(-14) },
        { clubId: 'gaming', status: 'joined', joinedAt: addDays(-7) }
      ],
      attendance: [
        { id: uid(), courseName: 'CSIT321', date: dateOnly(-4), status: 'present' },
        { id: uid(), courseName: 'CSIT321', date: dateOnly(-2), status: 'present' },
        { id: uid(), courseName: 'ITNET301', date: dateOnly(-3), status: 'late' },
        { id: uid(), courseName: 'COMM202', date: dateOnly(-1), status: 'present' },
        { id: uid(), courseName: 'MATH102', date: dateOnly(-5), status: 'absent' }
      ],
      transcript: [
        { id: uid(), courseCode: 'CSIT121', courseName: 'Intro to Programming', credits: 4, grade: 'A', semester: 'Trimester 1', year: 2026 },
        { id: uid(), courseCode: 'MATH101', courseName: 'Calculus', credits: 3, grade: 'B+', semester: 'Trimester 1', year: 2026 },
        { id: uid(), courseCode: 'COMM101', courseName: 'Communication Skills', credits: 3, grade: 'A-', semester: 'Trimester 2', year: 2025 },
        { id: uid(), courseCode: 'STAT102', courseName: 'Statistics', credits: 3, grade: 'B', semester: 'Trimester 2', year: 2025 }
      ],
      expenses: [
        { id: uid(), description: 'Monthly allowance', amount: 600, date: dateOnly(-5), category: 'income', type: 'income' },
        { id: uid(), description: 'Cafeteria lunch', amount: 12.50, date: dateOnly(-1), category: 'food', type: 'expense' },
        { id: uid(), description: 'Grab to campus', amount: 8.00, date: dateOnly(-2), category: 'transport', type: 'expense' },
        { id: uid(), description: 'Printing notes', amount: 5.00, date: dateOnly(-3), category: 'study', type: 'expense' },
        { id: uid(), description: 'Club membership fee', amount: 20.00, date: dateOnly(-7), category: 'clubs', type: 'expense' },
        { id: uid(), description: 'Bubble tea', amount: 9.50, date: dateOnly(0), category: 'food', type: 'expense' }
      ],
      budgetLimit: 800,
      gossip: [
        { id: uid(), author: 'Anonymous', text: 'Someone said the aircond in Block C LT1 is broken AGAIN… bring a fan 🥵', anonymous: true, likes: 24, liked: false, time: addDays(-1) },
        { id: uid(), author: 'Farah K.', text: 'The mamak stall roti telur at 11pm hits different after late-night study', anonymous: false, likes: 18, liked: false, time: addDays(-2) },
        { id: uid(), author: 'Anonymous', text: 'Rumour: free pizza at the entrepreneurship talk tomorrow?? 👀', anonymous: true, likes: 42, liked: false, time: addDays(0) }
      ],
      uowNews: [
        { id: uid(), title: 'Trimester 2 Exam Timetable Released', summary: 'Check SOLS for your exam schedule. Supplementary exams run 14–21 August.', category: 'Academic', date: addDays(-2), source: 'UOW Malaysia Registry' },
        { id: uid(), title: 'Career Fair 2026 — Register Now', summary: '50+ employers on campus 15 July. Bring your resume and dress smart!', category: 'Career', date: addDays(-4), source: 'Career Services' },
        { id: uid(), title: 'New Study Pods on Level 3 Library', summary: 'Bookable 2-hour slots via the library portal. First come, first served after that.', category: 'Campus', date: addDays(-6), source: 'UOW Library' },
        { id: uid(), title: 'Intra-Uni Esports Tournament', summary: 'Pixel Arena Club hosting MLBB & Valorant brackets. Prize pool RM 2,000.', category: 'Events', date: addDays(-1), source: 'Student Life' },
        { id: uid(), title: 'Parking Rate Update from July', summary: 'Semester pass now RM 120. Daily rate remains RM 3 for motorcycles.', category: 'Campus', date: addDays(-8), source: 'Facilities Management' }
      ],
      cafeteriaStalls: cafeteriaStalls(),
      cart: [],
      orders: [],
      friends: [
        { id: uid(), name: 'Aina Rahman', status: 'At cafeteria 🍜' },
        { id: uid(), name: 'Wei Jie Lim', status: 'In library 📚' },
        { id: uid(), name: 'Priya Nair', status: 'Online' }
      ],
      conversations: {},
      groups: [
        {
          id: uid(), name: 'CSIT321 Study Crew', description: 'Assignment help & lab prep',
          members: ['Aina Rahman', 'Wei Jie Lim'],
          messages: [
            { id: uid(), sender: 'Aina Rahman', text: 'Anyone done Q3 on the assignment?', time: addDays(-1) },
            { id: uid(), sender: name, text: 'Still stuck on the recursion part lol', time: addDays(-1) }
          ],
          tasks: [
            { id: uid(), title: 'Finish pseudocode', assignee: 'Wei Jie Lim', done: true },
            { id: uid(), title: 'Test cases doc', assignee: name, done: false }
          ],
          resources: [{ id: uid(), title: 'Lecture slides W8', url: 'https://example.com/slides', addedBy: 'Aina Rahman' }]
        }
      ],
      gameScores: { math: 0, vocab: 0, memory: 999 },
      settings: { notificationsEnabled: false, remindedAssignments: [] }
    };
  }

  return { load, save, uid, seedDemoData, defaultData, cafeteriaStalls };
})();
