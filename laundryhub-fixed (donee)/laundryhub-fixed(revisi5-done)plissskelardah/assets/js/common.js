(function () {
  const STORAGE_KEY = 'laundryhub_db_v1';
  const SESSION_KEY = 'laundryhub_session_v1';
  const RESET_TOKEN_HOURS = 2;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function uid(prefix) {
    const stamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `${prefix}-${stamp}-${random}`;
  }

  function currency(value) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  function formatDateTime(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  function formatDate(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
    }).format(date);
  }

  function normalizeText(value) {
    return String(value || '').trim().toLowerCase();
  }

  function titleCaseRole(role) {
    const map = {
      admin: 'Admin',
      pemilik: 'Pemilik Laundry',
      pelanggan: 'Pelanggan',
    };
    return map[role] || role || '-';
  }

  function getInitials(name) {
    return String(name || 'User')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  function addHours(date, hours) {
    const value = new Date(date);
    value.setHours(value.getHours() + hours);
    return value.toISOString();
  }

  function createDefaultServicesForLaundry(laundryId, createdAt) {
    const timestamp = createdAt || new Date().toISOString();
    const serviceTemplates = [
      {
        suffix: 'REG-CK',
        name: 'Cuci Kering',
        pricePerKg: 7000,
        durationText: '2 hari',
        description: 'Layanan cuci dan kering reguler untuk pakaian harian.',
      },
      {
        suffix: 'REG-CS',
        name: 'Cuci + Setrika',
        pricePerKg: 9000,
        durationText: '2 - 3 hari',
        description: 'Paket laundry paling umum untuk cuci, kering, dan setrika.',
      },
      {
        suffix: 'REG-SS',
        name: 'Setrika Saja',
        pricePerKg: 6000,
        durationText: '1 hari',
        description: 'Layanan setrika untuk pakaian yang sudah dicuci.',
      },
      {
        suffix: 'EXP-24',
        name: 'Express 1 Hari',
        pricePerKg: 12000,
        durationText: '1 hari',
        description: 'Pengerjaan lebih cepat dengan estimasi selesai dalam 24 jam.',
      },
      {
        suffix: 'EXP-6',
        name: 'Express 6 Jam',
        pricePerKg: 15000,
        durationText: '6 jam',
        description: 'Layanan prioritas untuk kebutuhan laundry yang sangat cepat.',
      },
    ];

    return serviceTemplates.map(function (service) {
      return {
        id: 'SRV-' + String(laundryId || 'GEN').replace(/[^A-Za-z0-9]/g, '') + '-' + service.suffix,
        laundryId: laundryId,
        name: service.name,
        pricePerKg: service.pricePerKg,
        description: service.description,
        durationText: service.durationText,
        createdAt: timestamp,
      };
    });
  }

  function ensureDefaultServices(dataset) {
    const db = dataset || {};
    db.services = Array.isArray(db.services) ? db.services : [];
    const laundries = Array.isArray(db.laundries) ? db.laundries : [];

    laundries.forEach(function (laundry) {
      const hasServices = db.services.some(function (service) {
        return service.laundryId === laundry.id;
      });

      if (!hasServices) {
        db.services = db.services.concat(
          createDefaultServicesForLaundry(laundry.id, laundry.createdAt || new Date().toISOString())
        );
      }
    });

    return db;
  }

  function createSeed() {
    const now = new Date('2026-04-13T09:49:00').toISOString();

    const users = [
      {
        id: 'USR-ADMIN-001',
        name: 'Admin Laundry',
        email: 'LaundryHarum@gmail.com',
        phone: '081234567890',
        password: 'admin123',
        role: 'admin',
        status: 'active',
        laundryId: null,
        createdAt: now,
      },
      {
        id: 'USR-OWNER-001',
        name: 'Kelompok 3',
        email: 'kelompok3@laundryhub.id',
        phone: '081298761234',
        password: 'Owner123!',
        role: 'pemilik',
        status: 'active',
        laundryId: 'LDY-001',
        createdAt: now,
      },
      {
        id: 'USR-OWNER-002',
        name: 'zefanya tarigan',
        email: 'zefanyabrana@gmail.com',
        phone: '081273470810',
        password: 'Owner123!',
        role: 'pemilik',
        status: 'pending',
        laundryId: 'LDY-002',
        createdAt: now,
      },
    ];

    const laundries = [
      {
        id: 'LDY-001',
        name: 'Harumnya Laundry',
        address: 'PURWOKERTO',
        phone: '081273918922',
        ownerId: 'USR-OWNER-001',
        status: 'approved',
        description: 'Laundry harian dan express untuk area purwokerto.',
        createdAt: now,
      },

    ];

    const services = [];
    const transactions = [];
    const addresses = [];

    return ensureDefaultServices({
      meta: {
        appName: 'LaundryHub',
        initializedAt: now,
        version: 1,
      },
      users,
      laundries,
      services,
      transactions,
      addresses,
      passwordResets: [],
    });
  }

  function sanitizeDB(db) {
    const dataset = clone(db || {});
    const removedCustomers = Array.isArray(dataset.users)
      ? dataset.users.filter((item) => item.role === 'pelanggan')
      : [];
    const customerMap = removedCustomers.reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {});

    dataset.users = Array.isArray(dataset.users)
      ? dataset.users
          .filter((item) => item.role !== 'pelanggan')
          .map((item) => {
            if (item.role === 'admin' && item.status === 'pending') {
              return { ...item, status: 'active' };
            }
            return item;
          })
      : [];

    dataset.transactions = Array.isArray(dataset.transactions)
      ? dataset.transactions.map((item) => {
          const customer = item.customerId ? customerMap[item.customerId] : null;
          return {
            ...item,
            customerId: customer ? null : item.customerId,
            customerName: customer ? (item.customerName || customer.name) : item.customerName,
            customerPhone: customer ? (item.customerPhone || customer.phone) : item.customerPhone,
            customerType: 'non-member',
          };
        })
      : [];

    dataset.addresses = [];
    ensureDefaultServices(dataset);
    return dataset;
  }

  function ensureDB() {
    const db = readJSON(STORAGE_KEY, null);
    if (!db || !Array.isArray(db.users) || !Array.isArray(db.laundries)) {
      const seed = createSeed();
      writeJSON(STORAGE_KEY, seed);
      return seed;
    }
    const sanitized = sanitizeDB(db);
    writeJSON(STORAGE_KEY, sanitized);
    return sanitized;
  }

  function getDB() {
    return clone(ensureDB());
  }

  function saveDB(db) {
    const sanitized = sanitizeDB(db);
    writeJSON(STORAGE_KEY, sanitized);
    return clone(sanitized);
  }

  function resetDB() {
    const seed = createSeed();
    const saved = saveDB(seed);
    return clone(saved);
  }

  function getSession() {
    return readJSON(SESSION_KEY, null);
  }

  function setSession(userId) {
    const db = ensureDB();
    const user = db.users.find((item) => item.id === userId);
    if (!user) return null;
    const session = {
      userId: user.id,
      role: user.role,
      loggedInAt: new Date().toISOString(),
    };
    writeJSON(SESSION_KEY, session);
    return session;
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session || !session.userId) return null;
    const db = ensureDB();
    const user = db.users.find((item) => item.id === session.userId) || null;

    if (!user || user.status !== 'active' || user.role === 'pelanggan') {
      clearSession();
      return null;
    }

    return user;
  }

  function requireAuth(redirectUrl) {
    const user = getCurrentUser();
    if (!user) {
      if (redirectUrl) {
        window.location.href = redirectUrl;
      }
      return null;
    }
    return user;
  }

function getRoleViews(role) {
  const all = {
    overview: { id: 'overview', icon: '<i data-lucide="home"></i>', label: 'Dashboard' },
    owners: { id: 'owners', icon: '<i data-lucide="users"></i>', label: 'Laundry Owners' },
    transactions: { id: 'transactions', icon: '<i data-lucide="clipboard-list"></i>', label: 'Transactions' },
    services: { id: 'services', icon: '<i data-lucide="settings"></i>', label: 'Services' },
    users: { id: 'users', icon: '<i data-lucide="user-cog"></i>', label: 'Users' },
  };

  const viewsByRole = {
    admin: ['overview', 'owners', 'transactions', 'services', 'users'],
    pemilik: ['overview', 'services', 'transactions'],
  };

  return (viewsByRole[role] || ['overview']).map((key) => all[key]);
}

  function getUserById(db, id) {
    return (db || ensureDB()).users.find((item) => item.id === id) || null;
  }

  function getLaundryById(db, id) {
    return (db || ensureDB()).laundries.find((item) => item.id === id) || null;
  }

  function getServiceById(db, id) {
    return (db || ensureDB()).services.find((item) => item.id === id) || null;
  }

  function getOwnerLaundry(db, ownerId) {
    return (db || ensureDB()).laundries.find((item) => item.ownerId === ownerId) || null;
  }

  function login(email, password) {
    const db = getDB();
    const user = db.users.find((item) => normalizeText(item.email) === normalizeText(email));

    if (!user) {
      return { ok: false, message: 'Email belum terdaftar di sistem.' };
    }

    if (String(user.password) !== String(password)) {
      return { ok: false, message: 'Password yang Anda masukkan tidak sesuai.' };
    }

    if (user.status === 'pending' && user.role !== 'admin') {
      return {
        ok: false,
        message: 'Akun masih menunggu persetujuan admin. Silakan login menggunakan akun admin untuk approve data.',
      };
    }

    if (user.status === 'suspended' || user.status === 'rejected') {
      return { ok: false, message: 'Akun Anda ditolak atau dinonaktifkan oleh admin.' };
    }

    if (user.role === 'pelanggan') {
      return { ok: false, message: 'Akun pelanggan sudah tidak didukung. Sistem ini hanya untuk admin dan pemilik laundry.' };
    }

    setSession(user.id);
    return { ok: true, user };
  }

  function registerUser(payload) {
    const db = getDB();
    if (db.users.some((item) => normalizeText(item.email) === normalizeText(payload.email))) {
      return { ok: false, message: 'Email sudah digunakan. Silakan pakai email lain.' };
    }

    const role = 'admin';
    const userId = uid('USR');
    const laundryId = null;

    const user = {
      id: userId,
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      password: String(payload.password || ''),
      role,
      status: 'active',
      laundryId,
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);

    saveDB(db);

    return {
      ok: true,
      user,
      message: 'Registrasi berhasil. Akun admin laundry sudah aktif dan dapat langsung login.',
    };
  }

  function createResetRequest(email) {
    const db = getDB();
    const user = db.users.find((item) => normalizeText(item.email) === normalizeText(email));

    if (!user) {
      return { ok: false, message: 'Email tidak ditemukan pada data pengguna.' };
    }

    const token = uid('RST');
    db.passwordResets.unshift({
      id: uid('REQ'),
      token,
      email: user.email,
      userId: user.id,
      used: false,
      createdAt: new Date().toISOString(),
      expiresAt: addHours(new Date(), RESET_TOKEN_HOURS),
    });

    saveDB(db);

    return {
      ok: true,
      token,
      email: user.email,
      resetUrl: `reset-password.html?token=${encodeURIComponent(token)}`,
      message: 'Permintaan reset password berhasil dibuat.',
    };
  }

  function validateResetToken(token) {
    const db = getDB();
    const request = db.passwordResets.find((item) => item.token === token);

    if (!request) {
      return { ok: false, message: 'Token reset password tidak ditemukan.' };
    }

    if (request.used) {
      return { ok: false, message: 'Token reset password sudah digunakan.' };
    }

    if (new Date(request.expiresAt).getTime() < Date.now()) {
      return { ok: false, message: 'Token reset password sudah kedaluwarsa.' };
    }

    const user = getUserById(db, request.userId);
    if (!user) {
      return { ok: false, message: 'Pengguna untuk token tersebut tidak ditemukan.' };
    }

    return { ok: true, request, user };
  }

  function completePasswordReset(token, newPassword) {
    const db = getDB();
    const request = db.passwordResets.find((item) => item.token === token);

    if (!request) {
      return { ok: false, message: 'Token reset password tidak valid.' };
    }

    if (request.used) {
      return { ok: false, message: 'Token reset password sudah digunakan.' };
    }

    if (new Date(request.expiresAt).getTime() < Date.now()) {
      return { ok: false, message: 'Token reset password sudah kedaluwarsa.' };
    }

    const user = db.users.find((item) => item.id === request.userId);
    if (!user) {
      return { ok: false, message: 'Pengguna terkait token tidak ditemukan.' };
    }

    user.password = String(newPassword || '');
    request.used = true;
    request.usedAt = new Date().toISOString();
    saveDB(db);
    return { ok: true, message: 'Password berhasil diperbarui. Silakan login kembali.' };
  }

  function updateUser(db, payload) {
    const dataset = db || getDB();
    const user = dataset.users.find((item) => item.id === payload.id);
    if (!user) {
      return { ok: false, message: 'Data pengguna tidak ditemukan.' };
    }

    if (
      dataset.users.some(
        (item) =>
          item.id !== payload.id &&
          normalizeText(item.email) === normalizeText(payload.email)
      )
    ) {
      return { ok: false, message: 'Email sudah dipakai oleh pengguna lain.' };
    }

    user.name = String(payload.name || '').trim();
    user.email = String(payload.email || '').trim();
    user.phone = String(payload.phone || '').trim();
    user.role = payload.role;
    user.status = payload.status;
    if (payload.password) {
      user.password = String(payload.password);
    }

    saveDB(dataset);
    return { ok: true, message: 'Data pengguna berhasil diperbarui.', user };
  }

  function calculateTransactionTotal(input, dbInput) {
    const db = dbInput || ensureDB();
    const weight = Number(input.weight || 0);
    const serviceIds = Array.isArray(input.serviceIds) ? input.serviceIds : [];
    const selectedServices = db.services.filter((item) => serviceIds.includes(item.id));
    const perKgTotal = selectedServices.reduce((sum, item) => sum + Number(item.pricePerKg || 0), 0);
    return Math.round(weight * perKgTotal);
  }

  function getTransactionServices(db, transaction) {
    return (transaction.serviceIds || [])
      .map((id) => getServiceById(db, id))
      .filter(Boolean);
  }

  function getVisibleTransactions(db, user) {
    if (!user) return [];
    if (user.role === 'admin') return db.transactions;
    if (user.role === 'pemilik') {
      return db.transactions.filter((item) => item.laundryId === user.laundryId);
    }
    return [];
  }



  function getVisibleServices(db, user) {
    if (!user) return [];
    if (user.role === 'admin') return db.services;
    if (user.role === 'pemilik') {
      return db.services.filter((item) => item.laundryId === user.laundryId);
    }
    return [];
  }

  function getStatusVariant(value, kind) {
    const normalized = normalizeText(value);
    if (kind === 'approval') {
      if (normalized === 'approved' || normalized === 'active') return 'success';
      if (normalized === 'pending') return 'warning';
      return 'danger';
    }

    if (kind === 'pickup') {
      if (normalized === 'selesai') return 'success';
      if (normalized === 'diproses' || normalized === 'dijadwalkan') return 'info';
      if (normalized === 'dibatalkan') return 'danger';
      return 'warning';
    }

    if (kind === 'payment') {
      if (normalized === 'lunas') return 'success';
      if (normalized === 'menunggu konfirmasi') return 'warning';
      return 'danger';
    }

    if (kind === 'laundry') {
      if (normalized === 'selesai / siap diambil') return 'success';
      if (normalized === 'dicuci' || normalized === 'disetrika' || normalized === 'dikeringkan') return 'info';
      if (normalized === 'dibatalkan') return 'danger';
      return 'warning';
    }

    return 'neutral';
  }

  function getStatusFlow() {
    return [
      'Menunggu Proses',
      'Dicuci',
      'Dikeringkan',
      'Disetrika',
      'Selesai / Siap Diambil',
    ];
  }

  window.LaundryStore = {
    STORAGE_KEY,
    SESSION_KEY,
    RESET_TOKEN_HOURS,
    clone,
    readJSON,
    writeJSON,
    uid,
    currency,
    formatDateTime,
    formatDate,
    normalizeText,
    titleCaseRole,
    getInitials,
    addHours,
    createSeed,
    sanitizeDB,
    ensureDB,
    getDB,
    saveDB,
    resetDB,
    getSession,
    setSession,
    clearSession,
    getCurrentUser,
    requireAuth,
    getRoleViews,
    getUserById,
    getLaundryById,
    getServiceById,
    getOwnerLaundry,
    login,
    registerUser,
    createResetRequest,
    validateResetToken,
    completePasswordReset,
    updateUser,
    calculateTransactionTotal,
    getTransactionServices,
    getVisibleTransactions,
    getVisibleServices,
    getStatusVariant,
    getStatusFlow,
  };
})();