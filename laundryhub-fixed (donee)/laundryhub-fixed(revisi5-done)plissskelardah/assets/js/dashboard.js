document.addEventListener('DOMContentLoaded', function () {
  const Store = window.LaundryStore;
  if (!Store) return;

  const user = Store.requireAuth('index.html');
  if (!user) return;

  const app = {
    Store,
    currentUser: user,
    db: Store.getDB(),
state: {
  view: Store.getRoleViews(user.role)[0].id,
  search: '',
  sidebarOpen: false,
  selectedOwnerLaundryId: '',
  selectedUsersLaundryId: '',
},

    dom: {
      appShell: document.querySelector('#appShell'),
      sidebar: document.querySelector('#appSidebar'),
      sidebarOverlay: document.querySelector('#sidebarOverlay'),
      sidebarToggle: document.querySelector('#sidebarToggle'),
      userCard: document.querySelector('#userCard'),
      nav: document.querySelector('#sidebarNav'),
      pageTitle: document.querySelector('#pageTitle'),
      pageDescription: document.querySelector('#pageDescription'),
      searchInput: document.querySelector('#globalSearch'),
      appView: document.querySelector('#appView'),
      modalRoot: document.querySelector('#modalRoot'),
      logoutBtn: document.querySelector('#logoutBtn'),
      resetDemoBtn: document.querySelector('#resetDemoBtn'),
    },
  };

  window.DashboardApp = app;

  initializeApp(app);
});

function initializeApp(app) {
  renderSidebar(app);
  bindGlobalEvents(app);
  setSidebarOpen(app, false);
  renderCurrentView(app);
}

function refreshAppData(app) {
  app.db = app.Store.getDB();
  app.currentUser = app.Store.getCurrentUser();
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLucideIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function setSidebarOpen(app, isOpen) {
  const open = !!isOpen;
  app.state.sidebarOpen = open;

  if (app.dom.appShell) {
    app.dom.appShell.classList.toggle('sidebar-open', open);
  }

  document.body.classList.toggle('sidebar-lock', open);

  if (app.dom.sidebarToggle) {
    app.dom.sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    app.dom.sidebarToggle.setAttribute(
      'aria-label',
      open ? 'Tutup menu sidebar' : 'Buka menu sidebar'
    );
  }
}

function toggleSidebar(app) {
  setSidebarOpen(app, !app.state.sidebarOpen);
}

function renderSidebar(app) {
  const user = app.currentUser;
  const views = app.Store.getRoleViews(user.role);
  const laundry = user.laundryId ? app.Store.getLaundryById(app.db, user.laundryId) : null;

  app.dom.userCard.innerHTML = `
    <div class="avatar">${escapeHtml(app.Store.getInitials(user.name))}</div>
    <h3>${escapeHtml(user.name)}</h3>
    <p>${escapeHtml(user.email)}<br>${escapeHtml(user.phone || '-')}</p>
    <div class="role-pill">${escapeHtml(app.Store.titleCaseRole(user.role))}</div>
    ${laundry ? `<p>${escapeHtml(laundry.name)}<br><span class="muted">${escapeHtml(laundry.address)}</span></p>` : ''}
  `;

  app.dom.nav.innerHTML = views
    .map(function (view) {
      return `
        <button class="nav-btn ${app.state.view === view.id ? 'active' : ''}" data-action="set-view" data-view="${view.id}">
          <span class="nav-icon">${view.icon}</span>
          <span>${escapeHtml(view.label)}</span>
        </button>
      `;
    })
    .join('');
}

function getViewMeta(view, role) {
  const meta = {
overview: {
  title: 'Dashboard Laundry Management',
  description:
    role === 'admin'
      ? 'Kelola data admin, kepemilikan laundry, layanan, transaksi, dan monitoring sistem dari satu dashboard admin.'
      : 'Kelola operasional laundry, update status pengerjaan, dan pantau transaksi laundry dari dashboard pemilik.',
},
    owners: {
      title: 'Data Kepemilikan Laundry',
      description: 'Admin dapat menerima, menolak, mengedit, menghapus, dan melihat data kepemilikan laundry.',
    },
    users: {
      title: 'Monitoring Data Pengguna',
      description: 'Kelola data admin sistem. Admin baru langsung aktif dan dapat login tanpa approval.',
    },
    services: {
      title: 'Manajemen Layanan Laundry',
      description: 'Atur jenis layanan, harga per kilogram, durasi pengerjaan, dan laundry yang menyediakan layanan.',
    },
    transactions: {
      title: 'Monitoring Transaksi Laundry',
      description: 'Catat pesanan, update status laundry, kelola pembayaran, dan tampilkan nota digital.',
    },
  };

  return meta[view] || meta.overview;
}
function isSearchEnabledView(view) {
  return ['owners', 'users', 'services', 'transactions'].includes(view);
}
function renderCurrentView(app) {
  refreshAppData(app);
  renderSidebar(app);

  const meta = getViewMeta(app.state.view, app.currentUser.role);
  app.dom.pageTitle.textContent = meta.title;
  app.dom.pageDescription.textContent = meta.description;

  const searchEnabled = isSearchEnabledView(app.state.view);

  if (app.dom.searchInput) {
    if (!searchEnabled) {
      app.state.search = '';
      app.dom.searchInput.value = '';
      app.dom.searchInput.disabled = true;
      app.dom.searchInput.placeholder = '';
    } else {
      app.dom.searchInput.disabled = false;
      app.dom.searchInput.placeholder = 'Cari data';
      app.dom.searchInput.value = app.state.search || '';
    }
  }

const renderers = {
  overview: renderOverview,
  owners: renderOwners,
  users: renderUsers,
  services: renderServices,
  transactions: renderTransactions,
};

  const renderer = renderers[app.state.view] || renderOverview;
  app.dom.appView.innerHTML = renderer(app);

  renderLucideIcons();
}

function bindGlobalEvents(app) {
if (app.dom.searchInput) {
  app.dom.searchInput.addEventListener('input', function (event) {
    app.state.search = String(event.target.value || '').trim();
    renderCurrentView(app);
  });
}

  if (app.dom.logoutBtn) {
    app.dom.logoutBtn.addEventListener('click', function () {
      app.Store.clearSession();
      window.location.href = 'index.html';
    });
  }

  if (app.dom.resetDemoBtn) {
    app.dom.resetDemoBtn.addEventListener('click', function () {
      if (!window.confirm('Reset seluruh data demo ke kondisi awal? Perubahan saat ini akan hilang.')) {
        return;
      }
      app.Store.resetDB();
      app.Store.clearSession();
      window.location.href = 'index.html';
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && app.state.sidebarOpen) {
      setSidebarOpen(app, false);
    }
  });

  document.addEventListener('click', function (event) {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;

  const action = trigger.dataset.action;
  if (!action) return;

  if (action === 'toggle-sidebar') {
    toggleSidebar(app);
    return;
  }

  if (action === 'close-sidebar') {
    setSidebarOpen(app, false);
    return;
  }

  if (action === 'set-view') {
    closeModal(app);
    app.state.view = trigger.dataset.view;
    app.state.search = '';
    if (app.dom.searchInput) {
      app.dom.searchInput.value = '';
    }
    setSidebarOpen(app, false);
    renderCurrentView(app);
    return;
  }

  if (action === 'close-modal') {
    closeModal(app);
    return;
  }

  if (action === 'go-services') {
    closeModal(app);
    app.state.view = 'services';
    setSidebarOpen(app, false);
    renderCurrentView(app);
    return;
  }

  if (action === 'select-owner') {
    app.state.selectedOwnerLaundryId = trigger.dataset.id || '';
    renderCurrentView(app);
    return;
  }

  if (action === 'add-owner-card') {
    openOwnerForm(app, '');
    return;
  }

  if (action === 'approve-selected-owner') {
    const record = requireSelectedOwnerRecord(app, 'approve');
    if (!record) return;
    approveOwner(app, record.laundry.id);
    return;
  }

  if (action === 'edit-selected-owner') {
    const record = requireSelectedOwnerRecord(app, 'edit');
    if (!record) return;
    openOwnerForm(app, record.laundry.id);
    return;
  }

  if (action === 'delete-selected-owner') {
    const record = requireSelectedOwnerRecord(app, 'delete');
    if (!record) return;
    deleteOwner(app, record.laundry.id);
    return;
  }

  if (action === 'view-owner') {
    openOwnerDetail(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'open-owner-form') {
    openOwnerForm(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'approve-owner') {
    approveOwner(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'reject-owner') {
    rejectOwner(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'delete-owner') {
    deleteOwner(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'open-user-form') {
    openUserForm(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'approve-user') {
    approveUser(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'reject-user') {
    rejectUser(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'delete-user') {
    deleteUser(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'open-service-form') {
    openServiceForm(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'delete-service') {
    deleteService(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'open-transaction-form') {
    openTransactionForm(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'view-transaction') {
    openTransactionDetail(app, trigger.dataset.id || '');
    return;
  }

  if (action === 'delete-transaction') {
    deleteTransaction(app, trigger.dataset.id || '');
    return;
  }


});

document.addEventListener('submit', function (event) {
  const form = event.target;
  const formType = form.dataset.form;
  if (!formType) return;

  event.preventDefault();

  if (formType === 'owner-form') {
    submitOwnerForm(app, form);
    return;
  }

  if (formType === 'user-form') {
    submitUserForm(app, form);
    return;
  }

  if (formType === 'service-form') {
    submitServiceForm(app, form);
    return;
  }

  if (formType === 'transaction-form') {
    submitTransactionForm(app, form);
    return;
  }


});

  document.addEventListener('change', function (event) {
  if (event.target.id === 'usersLaundryFilter') {
    app.state.selectedUsersLaundryId = event.target.value || '';
    renderCurrentView(app);
    return;
  }

  const modal = app.dom.modalRoot.querySelector('.modal');
  if (!modal) return;

  if (event.target.id === 'txCustomerType') {
    toggleTransactionCustomerFields(app.dom.modalRoot);
    updateTransactionTotalPreview(app);
    return;
  }

  if (event.target.id === 'txLaundryId') {
    refreshTransactionServices(app);
    updateTransactionTotalPreview(app);
    return;
  }

  if (event.target.classList.contains('service-check') || event.target.id === 'txWeight') {
    updateTransactionTotalPreview(app);
    return;
  }
});

  app.dom.modalRoot.addEventListener('click', function (event) {
    if (event.target.classList.contains('modal-overlay')) {
      closeModal(app);
    }
  });
}

function filterBySearch(app, rows, mapper) {
  const search = app.Store.normalizeText(app.state.search);
  if (!search) return rows;

  return rows.filter(function (item) {
    const haystack = mapper(item)
      .join(' ')
      .toLowerCase();
    return haystack.includes(search);
  });
}

function renderBadge(text, variant) {
  return `<span class="badge badge-${variant}">${escapeHtml(text)}</span>`;
}

function accessDeniedCard() {
  return `
    <div class="card">
      <h3>Akses dibatasi</h3>
      <p>Role Anda tidak memiliki izin untuk membuka modul ini.</p>
    </div>
  `;
}

function isBuiltInAdmin(app) {
  return !!(app && app.currentUser && app.currentUser.id === 'USR-ADMIN-001');
}

function getOwnerStatusMeta(owner, laundry) {
  const isRejected =
    (owner && owner.status === 'rejected') ||
    (laundry && laundry.status === 'rejected');

  const isActive =
    (owner && owner.status === 'active') ||
    (laundry && laundry.status === 'approved');

  if (isRejected) {
    return { value: 'rejected', label: 'Rejected', variant: 'danger' };
  }

  if (isActive) {
    return { value: 'active', label: 'Active', variant: 'success' };
  }

  return { value: 'pending', label: 'Pending', variant: 'warning' };
}

function requireSelectedOwnerRecord(app, actionLabel) {
  const selectedId = app.state.selectedOwnerLaundryId;
  if (!selectedId) {
    window.alert(`Pilih owner terlebih dahulu sebelum ${actionLabel} data.`);
    return null;
  }

  const laundry = app.db.laundries.find(function (item) {
    return item.id === selectedId;
  });

  if (!laundry) {
    window.alert('Data owner terpilih tidak ditemukan.');
    return null;
  }

  const owner = app.db.users.find(function (item) {
    return item.id === laundry.ownerId;
  });

  if (!owner) {
    window.alert('Data akun owner tidak ditemukan.');
    return null;
  }

  return { laundry: laundry, owner: owner };
}

function requireSelectedOwnerRecordSilently(app) {
  const selectedId = app.state.selectedOwnerLaundryId;
  if (!selectedId) return null;

  const laundry = app.db.laundries.find(function (item) {
    return item.id === selectedId;
  });
  if (!laundry) return null;

  const owner = app.db.users.find(function (item) {
    return item.id === laundry.ownerId;
  });
  if (!owner) return null;

  return { laundry: laundry, owner: owner };
}

function getLaundryCustomers(app, laundryId) {
  if (!laundryId) return [];

  const grouped = new Map();

  app.db.transactions
    .filter(function (transaction) {
      return transaction.laundryId === laundryId;
    })
    .forEach(function (transaction) {
      const customerName = String(transaction.customerName || 'Tanpa Nama').trim() || 'Tanpa Nama';
      const customerPhone = String(transaction.customerPhone || '-').trim() || '-';
      const key = `${app.Store.normalizeText(customerName)}::${app.Store.normalizeText(customerPhone)}`;
      const timestamp = transaction.createdAt ? new Date(transaction.createdAt).getTime() : 0;

      if (!grouped.has(key)) {
        grouped.set(key, {
          customerName: customerName,
          customerPhone: customerPhone,
          totalTransactions: 0,
          totalSpent: 0,
          lastInvoice: '-',
          lastTransactionAt: '',
          lastStatus: '-',
        });
      }

      const record = grouped.get(key);
      record.totalTransactions += 1;
      record.totalSpent += Number(transaction.totalPrice || 0);

      if (!record.lastTransactionAt || timestamp > new Date(record.lastTransactionAt).getTime()) {
        record.lastTransactionAt = transaction.createdAt || '';
        record.lastInvoice = transaction.code || '-';
        record.lastStatus = transaction.laundryStatus || '-';
      }
    });

  return Array.from(grouped.values()).sort(function (a, b) {
    return new Date(b.lastTransactionAt || 0).getTime() - new Date(a.lastTransactionAt || 0).getTime();
  });
}

function renderOverview(app) {
  const db = app.db;
  const user = app.currentUser;
  const visibleTransactions = app.Store.getVisibleTransactions(db, user);
  const visibleServices = app.Store.getVisibleServices(db, user);
  const paidRevenue = visibleTransactions
    .filter(function (item) {
      return item.paymentStatus === 'Lunas';
    })
    .reduce(function (sum, item) {
      return sum + Number(item.totalPrice || 0);
    }, 0);

let statCards = [];
if (user.role === 'admin') {
  statCards = [
    { icon: '<i data-lucide="user"></i>', label: 'Admin Sistem', value: db.users.filter((item) => item.role === 'admin').length, info: `${db.users.filter((item) => item.role === 'admin' && item.status === 'active').length} admin aktif di sistem` },
    { icon: '<i data-lucide="building"></i>', label: 'Laundry Terdaftar', value: db.laundries.length, info: `${db.laundries.filter((item) => item.status === 'pending').length} menunggu approval` },
    { icon: '<i data-lucide="bar-chart-3"></i>', label: 'Total Transaksi', value: db.transactions.length, info: `${db.transactions.filter((item) => item.paymentStatus !== 'Lunas').length} pembayaran belum selesai` },
    { icon: '<i data-lucide="banknote"></i>', label: 'Revenue Masuk', value: app.Store.currency(paidRevenue), info: 'Akumulasi transaksi berstatus lunas' },
  ];
} else if (user.role === 'pemilik') {
  statCards = [
    { icon: '<i data-lucide="settings"></i>', label: 'Layanan Aktif', value: visibleServices.length, info: 'Siap digunakan untuk operasional laundry' },
    { icon: '<i data-lucide="clipboard-list"></i>', label: 'Pesanan Masuk', value: visibleTransactions.length, info: `${visibleTransactions.filter((item) => item.laundryStatus === 'Menunggu Proses').length} order baru` },
    { icon: '<i data-lucide="banknote"></i>', label: 'Pendapatan', value: app.Store.currency(paidRevenue), info: 'Transaksi lunas laundry Anda' },
  ];
} else {
  statCards = [
    { icon: '<i data-lucide="clipboard-list"></i>', label: 'Pesanan Saya', value: visibleTransactions.length, info: `${visibleTransactions.filter((item) => item.laundryStatus !== 'Selesai / Siap Diambil').length} sedang diproses` },
    { icon: '<i data-lucide="wallet"></i>', label: 'Tagihan Aktif', value: visibleTransactions.filter((item) => item.paymentStatus !== 'Lunas').length, info: 'Perlu diselesaikan' },
    { icon: '<i data-lucide="check-circle"></i>', label: 'Pesanan Selesai', value: visibleTransactions.filter((item) => item.laundryStatus === 'Selesai / Siap Diambil').length, info: 'Siap diambil / selesai' },
  ];
}

  const statusFlow = app.Store.getStatusFlow();
  const statusCounts = statusFlow.map(function (status) {
    return {
      status: status,
      count: visibleTransactions.filter(function (item) {
        return item.laundryStatus === status;
      }).length,
    };
  });
  const maxStatusCount = Math.max.apply(
    null,
    statusCounts.map(function (item) {
      return item.count;
    }).concat([1])
  );

  const recentTransactions = visibleTransactions
    .slice()
    .sort(function (a, b) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 5);



  return `
    <div class="page-view">
      <section class="hero-card">
        <div>
          <div class="hero-badges">
          </div>
          <h3>Sistem manajemen laundry</h3>
          <p>
            Kelola operasional laundry, data admin, layanan, transaksi, dan monitoring status dalam satu dashboard terintegrasi.
          </p>
          <div class="inline-actions" style="margin-top:18px;">
            <button class="btn btn-primary" data-action="open-transaction-form">Tambah transaksi</button>
          </div>
        </div>

      </section>

      <section class="stats-grid">
        ${statCards
          .map(function (card) {
            return `
              <article class="stat-card">
                <div class="stat-top">
                  <div class="stat-icon">${card.icon}</div>
                </div>
                <div class="stat-value">${escapeHtml(String(card.value))}</div>
                <div class="stat-label"><strong>${escapeHtml(card.label)}</strong><br>${escapeHtml(card.info)}</div>
              </article>
            `;
          })
          .join('')}
      </section>

      <section class="two-col">
        <article class="table-card">
          <div class="section-head">
            <div>
              <h3>Transaksi terbaru</h3>
              <p>Ringkasan order terbaru yang terlihat oleh role Anda.</p>
            </div>
            <div class="section-actions">
              <button class="btn btn-ghost" data-action="set-view" data-view="transactions">Lihat semua transaksi</button>
            </div>
          </div>
          <div class="table-wrapper">
            <table class="data-table small">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Pelanggan</th>
                  <th>Layanan</th>
                  <th>Status</th>
                  <th>Pembayaran</th>
                </tr>
              </thead>
              <tbody>
                ${recentTransactions.length
                  ? recentTransactions
                      .map(function (transaction) {
                        const services = app.Store
                          .getTransactionServices(db, transaction)
                          .map(function (item) {
                            return item.name;
                          })
                          .join(', ');
                          const laundry = app.Store.getLaundryById(db, transaction.laundryId);
                        return `
                          <tr>
                            <td>
                              <div class="table-title">${escapeHtml(transaction.code)}</div>
                              <div class="table-subtitle">${escapeHtml(app.Store.formatDateTime(transaction.createdAt))}</div>
                            </td>
                            <td>
                              <div class="table-title">${escapeHtml(transaction.customerName)}</div>
                              <div class="table-subtitle">${escapeHtml(transaction.customerPhone)}</div>
                            </td>
                            <td>
                              <div class="table-title">${escapeHtml(services || '-')}</div>
                              <div class="table-subtitle">${escapeHtml(String(transaction.weight))} kg • ${escapeHtml(transaction.fragrance)}</div>
                            </td>
                            <td>${renderBadge(transaction.laundryStatus, app.Store.getStatusVariant(transaction.laundryStatus, 'laundry'))}</td>
                            <td>${renderBadge(transaction.paymentStatus, app.Store.getStatusVariant(transaction.paymentStatus, 'payment'))}</td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="6"><div class="empty-state"><strong>Belum ada transaksi</strong><p>Data transaksi akan muncul di sini setelah ada order yang masuk.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </article>

        <article class="card">
          <div class="section-head">
            <div>
              <h3>Distribusi status laundry</h3>
              <p>Memantau sebaran progress laundry berdasarkan status utama.</p>
            </div>
          </div>
          <div class="progress-group">
            ${statusCounts
              .map(function (item) {
                const width = item.count <= 0 ? 0 : Math.max(8, Math.round((item.count / maxStatusCount) * 100));
                return `
                  <div class="progress-row">
                    <div class="progress-head">
                      <strong>${escapeHtml(item.status)}</strong>
                      <span class="muted">${item.count} transaksi</span>
                    </div>
                    <div class="progress-track"><div class="progress-bar" style="width:${width}%"></div></div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </article>
      </section>
    </div>
  `;
}

function renderOwners(app) {
  if (app.currentUser.role !== 'admin') return accessDeniedCard();

  const rows = filterBySearch(app, app.db.laundries, function (laundry) {
    const owner = app.db.users.find(function (user) {
      return user.id === laundry.ownerId;
    });
    const statusMeta = getOwnerStatusMeta(owner, laundry);

    return [
      laundry.id,
      laundry.name,
      laundry.address,
      laundry.phone,
      laundry.status,
      laundry.description,
      owner ? owner.name : '',
      owner ? owner.email : '',
      owner ? owner.phone : '',
      statusMeta.label,
    ];
  });

  const selectedExists = rows.some(function (laundry) {
    return laundry.id === app.state.selectedOwnerLaundryId;
  });

  if (!selectedExists) {
    app.state.selectedOwnerLaundryId = rows.length ? rows[0].id : '';
  }

  const selectedRecord = app.state.selectedOwnerLaundryId
    ? requireSelectedOwnerRecordSilently(app)
    : null;

  const activeCount = rows.filter(function (laundry) {
    const owner = app.db.users.find(function (user) {
      return user.id === laundry.ownerId;
    });
    return getOwnerStatusMeta(owner, laundry).value === 'active';
  }).length;

  const pendingCount = rows.filter(function (laundry) {
    const owner = app.db.users.find(function (user) {
      return user.id === laundry.ownerId;
    });
    return getOwnerStatusMeta(owner, laundry).value === 'pending';
  }).length;

  const selectedStatus = selectedRecord
    ? getOwnerStatusMeta(selectedRecord.owner, selectedRecord.laundry).value
    : '';

  return `
    <div class="page-view owner-management-shell">
      <div class="owner-management-header">
        <h3>Manage Laundry Owners</h3>
        <p>
          Admin dapat melihat, approve, menambahkan, mengedit, dan menghapus owner laundry
          tanpa mengubah struktur data owner yang sudah ada.
        </p>
      </div>

      <div class="owner-quick-grid">
        <button
          class="owner-quick-btn ${!selectedRecord || selectedStatus === 'active' ? 'is-disabled' : ''}"
          type="button"
          data-action="approve-selected-owner"
          ${!selectedRecord || selectedStatus === 'active' ? 'disabled' : ''}
        >
          <span class="owner-quick-icon">✓</span>
          <span class="owner-quick-label">Approve Owner</span>
          <span class="owner-quick-caption">
            ${selectedRecord && selectedStatus !== 'active' ? 'Aktifkan owner yang dipilih.' : 'Pilih owner pending terlebih dahulu.'}
          </span>
        </button>

        <button class="owner-quick-btn" type="button" data-action="add-owner-card">
          <span class="owner-quick-icon">+</span>
          <span class="owner-quick-label">Add Owner</span>
          <span class="owner-quick-caption">Tambah owner laundry baru dari dashboard admin.</span>
        </button>

        <button
          class="owner-quick-btn ${!selectedRecord ? 'is-disabled' : ''}"
          type="button"
          data-action="edit-selected-owner"
          ${!selectedRecord ? 'disabled' : ''}
        >
          <span class="owner-quick-icon">✎</span>
          <span class="owner-quick-label">Edit Owner</span>
          <span class="owner-quick-caption">
            ${selectedRecord ? 'Ubah data owner yang sedang dipilih.' : 'Pilih satu owner terlebih dahulu.'}
          </span>
        </button>

        <button
          class="owner-quick-btn ${!selectedRecord ? 'is-disabled' : ''}"
          type="button"
          data-action="delete-selected-owner"
          ${!selectedRecord ? 'disabled' : ''}
        >
          <span class="owner-quick-icon">🗑</span>
          <span class="owner-quick-label">Delete Owner</span>
          <span class="owner-quick-caption">
            ${selectedRecord ? 'Hapus owner yang sedang dipilih.' : 'Pilih satu owner terlebih dahulu.'}
          </span>
        </button>
      </div>

      <article class="table-card owner-table-card">
        <div class="section-head">
          <div>
            <h3>Laundry Owners Management Table</h3>
            <p>
              Total owner aktif: ${activeCount} • pending: ${pendingCount}
            </p>
          </div>
          ${
            selectedRecord
              ? `
                <div class="owner-selection-note">
                  Selected: <strong>${escapeHtml(selectedRecord.owner.name)}</strong>
                </div>
              `
              : ''
          }
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Owner Name</th>
                <th>Email</th>
                <th>Laundry</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows.length
                  ? rows
                      .map(function (laundry, index) {
                        const owner = app.db.users.find(function (user) {
                          return user.id === laundry.ownerId;
                        });
                        const statusMeta = getOwnerStatusMeta(owner, laundry);
                        const isSelected = app.state.selectedOwnerLaundryId === laundry.id;

                        return `
                          <tr class="owner-table-row ${isSelected ? 'is-selected' : ''}">
                            <td>
                              <button
                                class="owner-row-select ${isSelected ? 'is-active' : ''}"
                                type="button"
                                data-action="select-owner"
                                data-id="${laundry.id}"
                              >
                                ${index + 1}
                              </button>
                            </td>

                            <td>
                              <div class="owner-name-cell">
                                <strong>${escapeHtml(owner ? owner.name : '-')}</strong>
                                <span class="table-subtitle">${escapeHtml(owner ? owner.phone : '-')}</span>
                              </div>
                            </td>

                            <td>${escapeHtml(owner ? owner.email : '-')}</td>

                            <td>
                              <div class="table-title">${escapeHtml(laundry.name || '-')}</div>
                              <div class="table-subtitle">${escapeHtml(laundry.address || '-')}</div>
                            </td>

                            <td>${renderBadge(statusMeta.label, statusMeta.variant)}</td>

                            <td>
                              <div class="owner-inline-actions">
                                <button
                                  class="table-action-btn table-action-btn--primary"
                                  type="button"
                                  data-action="open-owner-form"
                                  data-id="${laundry.id}"
                                >
                                  Edit
                                </button>
                                <button
                                  class="table-action-btn table-action-btn--danger"
                                  type="button"
                                  data-action="delete-owner"
                                  data-id="${laundry.id}"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `
                    <tr>
                      <td colspan="6">
                        <div class="empty-state">
                          <strong>Belum ada owner laundry</strong>
                          <p>Gunakan tombol Add Owner untuk menambahkan data owner baru.</p>
                        </div>
                      </td>
                    </tr>
                  `
              }
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}

function renderUsers(app) {
  if (app.currentUser.role !== 'admin') return accessDeniedCard();

  const laundries = app.db.laundries
    .slice()
    .sort(function (a, b) {
      return String(a.name || '').localeCompare(String(b.name || ''), 'id', { sensitivity: 'base' });
    });

  const selectedLaundryExists = laundries.some(function (laundry) {
    return laundry.id === app.state.selectedUsersLaundryId;
  });

  const selectedLaundryId = selectedLaundryExists
    ? app.state.selectedUsersLaundryId
    : (laundries[0] ? laundries[0].id : '');

  if (selectedLaundryId !== app.state.selectedUsersLaundryId) {
    app.state.selectedUsersLaundryId = selectedLaundryId;
  }

  const selectedLaundry = laundries.find(function (laundry) {
    return laundry.id === selectedLaundryId;
  }) || null;

  const customerBaseRows = getLaundryCustomers(app, selectedLaundryId);
  const customerRows = filterBySearch(app, customerBaseRows, function (customer) {
    return [
      customer.customerName,
      customer.customerPhone,
      customer.lastInvoice,
      customer.lastStatus,
      customer.totalTransactions,
      customer.totalSpent,
    ];
  });

  const adminRows = filterBySearch(
    app,
    app.db.users.filter(function (user) {
      return user.role === 'admin';
    }),
    function (user) {
      return [user.name, user.email, user.phone, user.role, user.status];
    }
  );

  return `
    <div class="page-view">
      <article class="card customer-filter-card">
        <div class="customer-filter-head">
          <div>
            <h3>Daftar user per laundry</h3>
            <p>Pilih laundry untuk melihat daftar user/pelanggan yang terdaftar pada transaksi laundry tersebut.</p>
          </div>

          <div class="customer-filter-field">
            <label for="usersLaundryFilter">Pilih laundry</label>
            <select class="select" id="usersLaundryFilter">
              ${
                laundries.length
                  ? laundries.map(function (laundry) {
                      return `<option value="${laundry.id}" ${laundry.id === selectedLaundryId ? 'selected' : ''}>${escapeHtml(laundry.name)}</option>`;
                    }).join('')
                  : '<option value="">Belum ada laundry terdaftar</option>'
              }
            </select>
          </div>
        </div>

        ${
          selectedLaundry
            ? `
              <div class="customer-filter-meta">
                <span class="badge badge-primary">${escapeHtml(selectedLaundry.name)}</span>
                <span class="badge badge-neutral">${escapeHtml(selectedLaundry.address || '-')}</span>
              </div>
            `
            : `
              <div class="empty-state">
                <strong>Belum ada laundry</strong>
                <p>Tambahkan atau approve laundry terlebih dahulu.</p>
              </div>
            `
        }
      </article>

      <article class="table-card">
        <div class="section-head">
          <div>
            <h3>List user laundry</h3>
            <p>${
              selectedLaundry
                ? `Menampilkan user/pelanggan dari ${escapeHtml(selectedLaundry.name)}.`
                : 'Pilih laundry terlebih dahulu.'
            }</p>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Telepon</th>
                <th>Total Order</th>
                <th>Total Belanja</th>
                <th>Invoice Terakhir</th>
                <th>Status Terakhir</th>
              </tr>
            </thead>
            <tbody>
              ${
                selectedLaundry
                  ? customerRows.length
                    ? customerRows.map(function (customer) {
                        return `
                          <tr>
                            <td>
                              <div class="table-title">${escapeHtml(customer.customerName)}</div>
                              <div class="table-subtitle">${escapeHtml(customer.lastTransactionAt ? app.Store.formatDateTime(customer.lastTransactionAt) : '-')}</div>
                            </td>
                            <td>${escapeHtml(customer.customerPhone || '-')}</td>
                            <td>${escapeHtml(String(customer.totalTransactions))}</td>
                            <td>${escapeHtml(app.Store.currency(customer.totalSpent))}</td>
                            <td>${escapeHtml(customer.lastInvoice || '-')}</td>
                            <td>${renderBadge(customer.lastStatus, app.Store.getStatusVariant(customer.lastStatus, 'laundry'))}</td>
                          </tr>
                        `;
                      }).join('')
                    : `
                      <tr>
                        <td colspan="6">
                          <div class="empty-state">
                            <strong>Belum ada user/pelanggan</strong>
                            <p>Data akan muncul dari transaksi laundry yang dipilih.</p>
                          </div>
                        </td>
                      </tr>
                    `
                  : `
                    <tr>
                      <td colspan="6">
                        <div class="empty-state">
                          <strong>Pilih laundry</strong>
                          <p>Gunakan dropdown di atas untuk menampilkan list user.</p>
                        </div>
                      </td>
                    </tr>
                  `
              }
            </tbody>
          </table>
        </div>
      </article>

      <article class="table-card">
        <div class="section-head">
          <div>
            <h3>Pengguna sistem</h3>
            <p>Admin baru langsung aktif dan dapat login tanpa approval.</p>
          </div>
          <div class="section-actions">
            <button class="btn btn-primary" data-action="open-user-form">Tambah pengguna</button>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Telepon</th>
                <th>Role</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                adminRows.length
                  ? adminRows.map(function (user) {
                      const isDefaultAdmin = user.id === 'USR-ADMIN-001';
                      const actionButtons = [];

                      actionButtons.push(`<button class="table-action-btn table-action-btn--primary" data-action="open-user-form" data-id="${user.id}">Edit</button>`);

                      if (!isDefaultAdmin) {
                        actionButtons.push(`<button class="table-action-btn table-action-btn--danger" data-action="delete-user" data-id="${user.id}">Hapus</button>`);
                      }

                      return `
                        <tr>
                          <td>
                            <div class="table-title">${escapeHtml(user.name)}</div>
                            <div class="table-subtitle">Dibuat ${escapeHtml(app.Store.formatDate(user.createdAt))}</div>
                          </td>
                          <td>${escapeHtml(user.email)}</td>
                          <td>${escapeHtml(user.phone)}</td>
                          <td>${renderBadge(app.Store.titleCaseRole(user.role), 'primary')}</td>
                          <td>${renderBadge(user.status, app.Store.getStatusVariant(user.status, 'approval'))}</td>
                          <td>
                            <div class="table-owner-actions">
                              ${actionButtons.join('')}
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join('')
                  : `<tr><td colspan="6"><div class="empty-state"><strong>Belum ada data</strong><p>Tambahkan akun admin baru dari modul ini.</p></div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}

function renderServices(app) {
  const allowed = app.currentUser.role === 'admin' || app.currentUser.role === 'pemilik';
  const rows = filterBySearch(app, app.Store.getVisibleServices(app.db, app.currentUser), function (service) {
    const laundry = app.Store.getLaundryById(app.db, service.laundryId);
    return [
      service.name,
      service.description,
      service.durationText,
      service.pricePerKg,
      laundry ? laundry.name : '',
      laundry ? laundry.address : '',
    ];
  });

  return `
    <div class="page-view">
      <article class="table-card">
        <div class="section-head">
          <div>
            <h3>Data layanan laundry</h3>
            <p>Kelola layanan, harga per kilogram, deskripsi, estimasi pengerjaan, dan laundry penyedia layanan.</p>
          </div>
          <div class="section-actions">
            ${allowed ? '<button class="btn btn-primary" data-action="open-service-form">Tambah layanan</button>' : ''}
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
<thead>
  <tr>
    <th>Invoice</th>
    <th>Pelanggan</th>
    <th>Laundry</th>
    <th>Layanan</th>
    <th>Status</th>
    <th>Pembayaran</th>
  </tr>
</thead>
            <tbody>
              ${rows.length
                ? rows
                    .map(function (service) {
                      const laundry = app.Store.getLaundryById(app.db, service.laundryId);

                      return `
                        <tr>
                          <td>
                            <div class="table-title">${escapeHtml(laundry ? laundry.name : '-')}</div>
                            <div class="table-subtitle">${escapeHtml(laundry ? laundry.address : '-')}</div>
                          </td>
                          <td>
                            <div class="table-title">${escapeHtml(service.name)}</div>
                          </td>
                          <td>${escapeHtml(app.Store.currency(service.pricePerKg))} / kg</td>
                          <td>${escapeHtml(service.durationText || '-')}</td>
                          <td>${escapeHtml(service.description || '-')}</td>
                          <td>
                            <div class="action-group">
                              ${allowed ? `<button class="icon-btn" data-action="open-service-form" data-id="${service.id}">Edit</button>` : ''}
                              ${allowed ? `<button class="icon-btn" data-action="delete-service" data-id="${service.id}">Hapus</button>` : ''}
                              ${!allowed ? '<span class="muted">Readonly</span>' : ''}
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
                : `<tr><td colspan="6"><div class="empty-state"><strong>Belum ada layanan</strong><p>Tambahkan layanan laundry agar dapat dipakai pada transaksi.</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}

function renderTransactions(app) {
  const canManage = app.currentUser.role === 'admin' || app.currentUser.role === 'pemilik';
  const rows = filterBySearch(app, app.Store.getVisibleTransactions(app.db, app.currentUser), function (transaction) {
    const laundry = app.Store.getLaundryById(app.db, transaction.laundryId);
    return [
      transaction.code,
      transaction.customerName,
      transaction.customerPhone,
      transaction.laundryStatus,
      transaction.paymentStatus,
      transaction.paymentMethod,
      laundry ? laundry.name : '',
    ].concat(
      app.Store.getTransactionServices(app.db, transaction).map(function (service) {
        return service.name;
      })
    );
  });

  return `
    <div class="page-view">
      <article class="table-card">
        <div class="section-head">
          <div>
            <h3>Daftar transaksi laundry</h3>
            <p>Lengkap dengan status proses laundry, status pembayaran, dan detail order internal.</p>
          </div>
          <div class="section-actions">
            ${canManage ? '<button class="btn btn-primary" data-action="open-transaction-form">Tambah transaksi</button>' : ''}
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Pelanggan</th>
                <th>Laundry</th>
                <th>Detail layanan</th>
                <th>Total</th>
                <th>Status</th>
                <th>Pembayaran</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length
                ? rows
                    .map(function (transaction) {
                      const laundry = app.Store.getLaundryById(app.db, transaction.laundryId);
                      const services = app.Store
                        .getTransactionServices(app.db, transaction)
                        .map(function (item) {
                          return item.name;
                        })
                        .join(', ');
                      return `
                        <tr>
                          <td>
                            <div class="table-title">${escapeHtml(transaction.code)}</div>
                            <div class="table-subtitle">${escapeHtml(app.Store.formatDateTime(transaction.createdAt))}</div>
                          </td>
                          <td>
                            <div class="table-title">${escapeHtml(transaction.customerName)}</div>
                            <div class="table-subtitle">${escapeHtml(transaction.customerPhone)} • ${escapeHtml(transaction.customerType)}</div>
                          </td>
                          <td>
  <div class="table-title">${escapeHtml(laundry ? laundry.name : '-')}</div>
  <div class="table-subtitle">${escapeHtml(laundry ? laundry.address : '-')}</div>
</td>
                          <td>
                            <div class="table-title">${escapeHtml(laundry ? laundry.name : '-')}</div>
                            <div class="table-subtitle">${escapeHtml(laundry ? laundry.address : '')}</div>
                          </td>
                          <td>
                            <div class="table-title">${escapeHtml(services || '-')}</div>
                            <div class="table-subtitle">${escapeHtml(String(transaction.weight))} kg • ${escapeHtml(transaction.fragrance)}</div>
                          </td>
                          <td>
                            <div class="table-title">${escapeHtml(app.Store.currency(transaction.totalPrice))}</div>
                            <div class="table-subtitle">${escapeHtml(transaction.paymentMethod)}</div>
                          </td>
                          <td>${renderBadge(transaction.laundryStatus, app.Store.getStatusVariant(transaction.laundryStatus, 'laundry'))}</td>
                          <td>${renderBadge(transaction.paymentStatus, app.Store.getStatusVariant(transaction.paymentStatus, 'payment'))}</td>
                          <td>
                            <div class="action-group">
                              <button class="icon-btn" data-action="view-transaction" data-id="${transaction.id}">Detail</button>
                              ${canManage ? `<button class="icon-btn" data-action="open-transaction-form" data-id="${transaction.id}">Edit</button>` : ''}
                              ${canManage ? `<button class="icon-btn" data-action="delete-transaction" data-id="${transaction.id}">Hapus</button>` : ''}
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
                : `<tr><td colspan="8"><div class="empty-state"><strong>Belum ada transaksi</strong><p>Tambahkan transaksi baru untuk kebutuhan operasional laundry.</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}

function renderPickups(app) {
  const rows = filterBySearch(app, app.Store.getVisiblePickups(app.db, app.currentUser), function (pickup) {
    const transaction = app.db.transactions.find(function (item) {
      return item.id === pickup.transactionId;
    });
    return [pickup.customerName, pickup.address, pickup.status, pickup.notes, transaction ? transaction.code : ''];
  });

  return `
    <div class="page-view">
      <article class="table-card">
        <div class="section-head">
          <div>
            <h3>Permintaan pickup</h3>
            <p>Kelola alamat pickup, waktu penjemputan, status pickup, dan relasinya dengan transaksi laundry.</p>
          </div>
          <div class="section-actions">
            <button class="btn btn-primary" data-action="open-pickup-form">Tambah pickup</button>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Alamat</th>
                <th>Jadwal</th>
                <th>Transaksi</th>
                <th>Status</th>
                <th>Catatan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length
                ? rows
                    .map(function (pickup) {
                      const transaction = app.db.transactions.find(function (item) {
                        return item.id === pickup.transactionId;
                      });
                      return `
                        <tr>
                          <td>
                            <div class="table-title">${escapeHtml(pickup.customerName)}</div>
                            <div class="table-subtitle">${escapeHtml(pickup.customerPhone || '-')}</div>
                          </td>
                          <td>${escapeHtml(pickup.address)}</td>
                          <td>${escapeHtml(app.Store.formatDateTime(pickup.pickupTime))}</td>
                          <td>
                            <div class="table-title">${escapeHtml(transaction ? transaction.code : '-')}</div>
                            <div class="table-subtitle">${escapeHtml(transaction ? transaction.customerName : '')}</div>
                          </td>
                          <td>${renderBadge(pickup.status, app.Store.getStatusVariant(pickup.status, 'pickup'))}</td>
                          <td>${escapeHtml(pickup.notes || '-')}</td>
                          <td>
                            <div class="action-group">
                              <button class="icon-btn" data-action="open-pickup-form" data-id="${pickup.id}">Edit</button>
                              <button class="icon-btn" data-action="delete-pickup" data-id="${pickup.id}">Hapus</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
                : `<tr><td colspan="7"><div class="empty-state"><strong>Belum ada pickup</strong><p>Tambahkan pickup baru untuk penjadwalan penjemputan laundry.</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}

function openModal(app, options) {
  const sizeClass = options.size === 'large' ? 'large' : '';
  app.dom.modalRoot.classList.add('active');
  app.dom.modalRoot.innerHTML = `
    <div class="modal-overlay" data-action="close-modal"></div>
    <div class="modal ${sizeClass}">
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${escapeHtml(options.title || '')}</h3>
          ${options.subtitle ? `<p class="modal-subtitle">${options.subtitle}</p>` : ''}
        </div>
        <button class="modal-close" data-action="close-modal">✕</button>
      </div>
      <div class="modal-body">${options.body || ''}</div>
      ${options.footer ? `<div class="modal-footer">${options.footer}</div>` : ''}
    </div>
  `;
}

function closeModal(app) {
  app.dom.modalRoot.classList.remove('active');
  app.dom.modalRoot.innerHTML = '';
}

function ownerDetailTemplate(app, laundryId) {
  const db = app.db;
  const laundry = laundryId ? db.laundries.find(function (item) { return item.id === laundryId; }) : null;
  const owner = laundry ? db.users.find(function (item) { return item.id === laundry.ownerId; }) : null;
  if (!laundry) {
    return '<div class="alert alert-danger">Data pemilik laundry tidak ditemukan.</div>';
  }

  return `
    <div class="detail-grid">
      <div class="card" style="padding:18px; box-shadow:none;">
        <h3>Data laundry</h3>
        <div class="detail-list">
          <div class="detail-item"><span>Nama laundry</span><strong>${escapeHtml(laundry.name)}</strong></div>
          <div class="detail-item"><span>Area / alamat</span><strong>${escapeHtml(laundry.address)}</strong></div>
          <div class="detail-item"><span>Telepon laundry</span><strong>${escapeHtml(laundry.phone || '-')}</strong></div>
          <div class="detail-item"><span>Status</span>${renderBadge(laundry.status, app.Store.getStatusVariant(laundry.status, 'approval'))}</div>
          <div class="detail-item"><span>Keterangan</span><strong>${escapeHtml(laundry.description || '-')}</strong></div>
        </div>
      </div>
      <div class="card" style="padding:18px; box-shadow:none;">
        <h3>Data pemilik</h3>
        <div class="detail-list">
          <div class="detail-item"><span>Nama pemilik</span><strong>${escapeHtml(owner ? owner.name : '-')}</strong></div>
          <div class="detail-item"><span>Email pemilik</span><strong>${escapeHtml(owner ? owner.email : '-')}</strong></div>
          <div class="detail-item"><span>Telepon pemilik</span><strong>${escapeHtml(owner ? owner.phone : '-')}</strong></div>
          <div class="detail-item"><span>Status akun</span>${renderBadge(owner ? owner.status : '-', app.Store.getStatusVariant(owner ? owner.status : '', 'approval'))}</div>
        </div>
      </div>
    </div>
  `;
}

function openOwnerDetail(app, laundryId) {
  openModal(app, {
    title: 'Detail pemilik laundry',
    subtitle: 'Tampilan detail data laundry owner.',
    body: ownerDetailTemplate(app, laundryId),
    size: 'large',
  });
}

function ownerFormTemplate(app, laundryId) {
  const db = app.db;
  const laundry = laundryId ? db.laundries.find(function (item) { return item.id === laundryId; }) : null;
  const owner = laundry ? db.users.find(function (item) { return item.id === laundry.ownerId; }) : null;
  const isEdit = !!(laundry && owner);

  const statusValue = owner
    ? getOwnerStatusMeta(owner, laundry).value
    : 'pending';

  return `
    <form data-form="owner-form" class="form-stack">
      <input type="hidden" name="laundryId" value="${escapeHtml(laundry ? laundry.id : '')}">
      <input type="hidden" name="ownerId" value="${escapeHtml(owner ? owner.id : '')}">

      <div class="form-row">
        <div class="field">
          <label>Nama pemilik</label>
          <input class="input" type="text" name="ownerName" value="${escapeHtml(owner ? owner.name : '')}" required>
        </div>
        <div class="field">
          <label>Email pemilik</label>
          <input class="input" type="email" name="ownerEmail" value="${escapeHtml(owner ? owner.email : '')}" required>
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Telepon pemilik</label>
          <input class="input" type="text" name="ownerPhone" value="${escapeHtml(owner ? owner.phone : '')}" required>
        </div>
        <div class="field">
          <label>${isEdit ? 'Password baru' : 'Password owner'}</label>
          <input
            class="input"
            type="text"
            name="ownerPassword"
            value=""
            placeholder="${isEdit ? 'Kosongkan jika tidak diganti' : 'Masukkan password owner'}"
            ${isEdit ? '' : 'required'}
          >
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Nama laundry</label>
          <input class="input" type="text" name="laundryName" value="${escapeHtml(laundry ? laundry.name : '')}" required>
        </div>
        <div class="field">
          <label>Telepon laundry</label>
          <input class="input" type="text" name="laundryPhone" value="${escapeHtml(laundry ? laundry.phone : '')}" required>
        </div>
      </div>

      <div class="field">
        <label>Alamat laundry</label>
        <textarea class="textarea" name="laundryAddress" required>${escapeHtml(laundry ? laundry.address : '')}</textarea>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Status owner</label>
          <select class="select" name="ownerStatus">
            <option value="pending" ${statusValue === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="active" ${statusValue === 'active' ? 'selected' : ''}>Active</option>
            <option value="rejected" ${statusValue === 'rejected' ? 'selected' : ''}>Rejected</option>
          </select>
        </div>
        <div class="field">
          <label>Keterangan</label>
          <input
            class="input"
            type="text"
            name="description"
            value="${escapeHtml(laundry ? laundry.description : '')}"
            placeholder="Keterangan singkat laundry"
          >
        </div>
      </div>

      <div class="modal-footer" style="padding:0; margin-top:8px; justify-content:flex-end;">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">${isEdit ? 'Simpan perubahan' : 'Tambah owner'}</button>
      </div>
    </form>
  `;
}

function openOwnerForm(app, laundryId) {
  const isEdit = !!laundryId;

  openModal(app, {
    title: isEdit ? 'Edit Owner Laundry' : 'Tambah Owner Laundry',
    subtitle: isEdit
      ? 'Perbarui data owner laundry yang dipilih.'
      : 'Tambahkan owner laundry baru langsung dari dashboard admin.',
    body: ownerFormTemplate(app, laundryId),
  });
}

function submitOwnerForm(app, form) {
  const fd = new FormData(form);
  const db = app.Store.getDB();

  const ownerId = String(fd.get('ownerId') || '').trim();
  const laundryId = String(fd.get('laundryId') || '').trim();
  const ownerName = String(fd.get('ownerName') || '').trim();
  const ownerEmail = String(fd.get('ownerEmail') || '').trim();
  const ownerPhone = String(fd.get('ownerPhone') || '').trim();
  const ownerPassword = String(fd.get('ownerPassword') || '').trim();
  const laundryName = String(fd.get('laundryName') || '').trim();
  const laundryPhone = String(fd.get('laundryPhone') || '').trim();
  const laundryAddress = String(fd.get('laundryAddress') || '').trim();
  const description = String(fd.get('description') || '').trim();
  const ownerStatus = String(fd.get('ownerStatus') || 'pending').trim();

  if (!ownerName || !ownerEmail || !ownerPhone || !laundryName || !laundryPhone || !laundryAddress) {
    window.alert('Mohon lengkapi seluruh form pemilik laundry.');
    return;
  }

  const normalizedUserStatus =
    ownerStatus === 'active'
      ? 'active'
      : ownerStatus === 'rejected'
      ? 'rejected'
      : 'pending';

  const normalizedLaundryStatus =
    ownerStatus === 'active'
      ? 'approved'
      : ownerStatus === 'rejected'
      ? 'rejected'
      : 'pending';

  if (
    db.users.some(function (user) {
      return user.id !== ownerId && app.Store.normalizeText(user.email) === app.Store.normalizeText(ownerEmail);
    })
  ) {
    window.alert('Email pemilik sudah digunakan oleh pengguna lain.');
    return;
  }

  if (ownerId && laundryId) {
    const owner = db.users.find(function (item) { return item.id === ownerId; });
    const laundry = db.laundries.find(function (item) { return item.id === laundryId; });

    if (!owner || !laundry) {
      window.alert('Data pemilik atau laundry tidak ditemukan.');
      return;
    }

    owner.name = ownerName;
    owner.email = ownerEmail;
    owner.phone = ownerPhone;
    owner.status = normalizedUserStatus;
    if (ownerPassword) owner.password = ownerPassword;

    laundry.name = laundryName;
    laundry.phone = laundryPhone;
    laundry.address = laundryAddress;
    laundry.description = description;
    laundry.status = normalizedLaundryStatus;

    app.Store.saveDB(db);
    app.state.selectedOwnerLaundryId = laundry.id;
    closeModal(app);
    renderCurrentView(app);
    return;
  }

  if (!ownerPassword) {
    window.alert('Password owner wajib diisi saat menambahkan owner baru.');
    return;
  }

  const newOwnerId = app.Store.uid('USR');
  const newLaundryId = app.Store.uid('LDY');
  const createdAt = new Date().toISOString();

  db.users.unshift({
    id: newOwnerId,
    name: ownerName,
    email: ownerEmail,
    phone: ownerPhone,
    password: ownerPassword,
    role: 'pemilik',
    status: normalizedUserStatus,
    laundryId: newLaundryId,
    createdAt: createdAt,
  });

  db.laundries.unshift({
    id: newLaundryId,
    name: laundryName,
    address: laundryAddress,
    phone: laundryPhone,
    ownerId: newOwnerId,
    status: normalizedLaundryStatus,
    description: description || 'Ditambahkan langsung oleh admin.',
    createdAt: createdAt,
  });

  app.Store.saveDB(db);
  app.state.selectedOwnerLaundryId = newLaundryId;
  closeModal(app);
  renderCurrentView(app);
}

function approveOwner(app, laundryId) {
  const db = app.Store.getDB();
  const laundry = db.laundries.find(function (item) { return item.id === laundryId; });
  if (!laundry) return;

  const owner = db.users.find(function (item) { return item.id === laundry.ownerId; });
  if (!owner) return;

  laundry.status = 'approved';
  owner.status = 'active';

  app.Store.saveDB(db);
  app.state.selectedOwnerLaundryId = laundryId;
  renderCurrentView(app);
}

function rejectOwner(app, laundryId) {
  const db = app.Store.getDB();
  const laundry = db.laundries.find(function (item) { return item.id === laundryId; });
  if (!laundry) return;
  const owner = db.users.find(function (item) { return item.id === laundry.ownerId; });
  laundry.status = 'rejected';
  if (owner) owner.status = 'rejected';
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function deleteOwner(app, laundryId) {
  const db = app.Store.getDB();
  const laundry = db.laundries.find(function (item) { return item.id === laundryId; });
  if (!laundry) return;

  const relatedTransactions = db.transactions.filter(function (item) {
    return item.laundryId === laundryId;
  });

  if (relatedTransactions.length) {
    window.alert('Laundry tidak bisa dihapus karena masih memiliki transaksi.');
    return;
  }

  if (!window.confirm('Hapus data pemilik laundry ini?')) return;

  db.services = db.services.filter(function (item) { return item.laundryId !== laundryId; });
  db.laundries = db.laundries.filter(function (item) { return item.id !== laundryId; });
  db.users = db.users.filter(function (item) { return item.id !== laundry.ownerId; });

  app.Store.saveDB(db);

  if (app.state.selectedOwnerLaundryId === laundryId) {
    app.state.selectedOwnerLaundryId = '';
  }

  renderCurrentView(app);
}

function userFormTemplate(app, userId) {
  const db = app.db;
  const user = userId ? db.users.find(function (item) { return item.id === userId; }) : null;
  const isDefaultAdmin = user ? user.id === 'USR-ADMIN-001' : false;

  return `
    <form data-form="user-form" class="form-stack">
      <input type="hidden" name="userId" value="${escapeHtml(user ? user.id : '')}">
      <div class="form-row">
        <div class="field">
          <label>Nama</label>
          <input class="input" type="text" name="name" value="${escapeHtml(user ? user.name : '')}" required>
        </div>
        <div class="field">
          <label>Email</label>
          <input class="input" type="email" name="email" value="${escapeHtml(user ? user.email : '')}" required ${isDefaultAdmin ? 'readonly' : ''}>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label>Telepon</label>
          <input class="input" type="text" name="phone" value="${escapeHtml(user ? user.phone : '')}" required>
        </div>
        <div class="field">
          <label>Password ${user ? '(opsional saat edit)' : ''}</label>
          <input class="input" type="text" name="password" value="" placeholder="${user ? 'Kosongkan jika tidak diganti' : 'Contoh: Admin123!'}" ${user ? '' : 'required'}>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label>Role</label>
          <input class="input" type="text" value="admin" readonly>
        </div>
        <div class="field">
          <label>Status</label>
          <input class="input" type="text" value="${escapeHtml(user ? user.status : 'active')}" readonly>
        </div>
      </div>
      <div class="modal-footer" style="padding:0; margin-top:8px; justify-content:flex-end;">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">Simpan pengguna</button>
      </div>
    </form>
  `;
}

function openUserForm(app, userId) {
  openModal(app, {
    title: userId ? 'Edit admin' : 'Tambah admin',
    subtitle: 'Admin baru langsung aktif dan dapat login tanpa approval.',
    body: userFormTemplate(app, userId),
  });
}

function submitUserForm(app, form) {
  const fd = new FormData(form);
  const db = app.Store.getDB();
  const userId = String(fd.get('userId') || '');
  const name = String(fd.get('name') || '').trim();
  const email = String(fd.get('email') || '').trim();
  const phone = String(fd.get('phone') || '').trim();
  const password = String(fd.get('password') || '').trim();
  const role = 'admin';

  if (!name || !email || !phone) {
    window.alert('Mohon isi seluruh data pengguna.');
    return;
  }

  if (
    db.users.some(function (user) {
      return user.id !== userId && app.Store.normalizeText(user.email) === app.Store.normalizeText(email);
    })
  ) {
    window.alert('Email sudah dipakai oleh pengguna lain.');
    return;
  }

  if (userId) {
    const user = db.users.find(function (item) { return item.id === userId; });
    if (!user) return;
    user.name = name;
    user.email = email;
    user.phone = phone;
    user.role = role;
    if (password) user.password = password;
  } else {
    if (!password) {
      window.alert('Password wajib diisi saat menambahkan pengguna baru.');
      return;
    }
    db.users.push({
      id: app.Store.uid('USR'),
      name: name,
      email: email,
      phone: phone,
      password: password,
      role: role,
      status: 'active',
      laundryId: null,
      createdAt: new Date().toISOString(),
    });
  }

  app.Store.saveDB(db);
  closeModal(app);
  renderCurrentView(app);
}

function approveUser(app, userId) {
  if (!isBuiltInAdmin(app)) {
    window.alert('Hanya admin bawaan yang dapat menerima admin baru.');
    return;
  }

  const db = app.Store.getDB();
  const user = db.users.find(function (item) { return item.id === userId && item.role === 'admin'; });
  if (!user || user.id === 'USR-ADMIN-001') return;
  user.status = 'active';
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function rejectUser(app, userId) {
  if (!isBuiltInAdmin(app)) {
    window.alert('Hanya admin bawaan yang dapat menolak admin baru.');
    return;
  }

  const db = app.Store.getDB();
  const user = db.users.find(function (item) { return item.id === userId && item.role === 'admin'; });
  if (!user || user.id === 'USR-ADMIN-001') return;
  user.status = 'rejected';
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function deleteUser(app, userId) {
  const db = app.Store.getDB();
  const user = db.users.find(function (item) { return item.id === userId; });
  if (!user) return;

  if (user.id === 'USR-ADMIN-001') {
    window.alert('Admin bawaan sistem tidak bisa dihapus.');
    return;
  }

  const hasTransactions = db.transactions.some(function (item) { return item.customerId === userId; });
  const hasPickups = db.pickups.some(function (item) { return item.customerId === userId; });
  if (hasTransactions || hasPickups) {
    window.alert('Pengguna tidak dapat dihapus karena masih memiliki transaksi atau pickup.');
    return;
  }

  if (!window.confirm(`Hapus pengguna ${user.name}?`)) return;
  db.users = db.users.filter(function (item) { return item.id !== userId; });
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function serviceFormTemplate(app, serviceId) {
  const db = app.db;
  const service = serviceId ? db.services.find(function (item) { return item.id === serviceId; }) : null;
  const laundries = app.currentUser.role === 'admin'
    ? db.laundries.filter(function (laundry) { return laundry.status === 'approved'; })
    : db.laundries.filter(function (laundry) { return laundry.id === app.currentUser.laundryId; });

  return `
    <form data-form="service-form" class="form-stack">
      <input type="hidden" name="serviceId" value="${escapeHtml(service ? service.id : '')}">
      <div class="form-row">
        <div class="field">
          <label>Nama layanan</label>
          <input class="input" type="text" name="name" value="${escapeHtml(service ? service.name : '')}" required>
        </div>
        <div class="field">
          <label>Harga per kg</label>
          <input class="input" type="number" min="0" step="1000" name="pricePerKg" value="${escapeHtml(service ? String(service.pricePerKg) : '')}" required>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label>Laundry</label>
          <select class="select" name="laundryId" ${app.currentUser.role === 'pemilik' ? 'disabled' : ''}>
            ${laundries
              .map(function (laundry) {
                const selected = service ? service.laundryId === laundry.id : laundry.id === app.currentUser.laundryId;
                return `<option value="${laundry.id}" ${selected ? 'selected' : ''}>${escapeHtml(laundry.name)}</option>`;
              })
              .join('')}
          </select>
          ${app.currentUser.role === 'pemilik' ? `<input type="hidden" name="laundryId" value="${escapeHtml(app.currentUser.laundryId)}">` : ''}
        </div>
        <div class="field">
          <label>Estimasi</label>
          <input class="input" type="text" name="durationText" value="${escapeHtml(service ? service.durationText : '')}" placeholder="Contoh: 2 hari" required>
        </div>
      </div>
      <div class="field">
        <label>Deskripsi</label>
        <textarea class="textarea" name="description" required>${escapeHtml(service ? service.description : '')}</textarea>
      </div>
      <div class="modal-footer" style="padding:0; margin-top:8px; justify-content:flex-end;">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit">Simpan layanan</button>
      </div>
    </form>
  `;
}

function openServiceForm(app, serviceId) {
  if (!(app.currentUser.role === 'admin' || app.currentUser.role === 'pemilik')) return;
  openModal(app, {
    title: serviceId ? 'Edit layanan' : 'Tambah layanan',
    subtitle: 'CRUD layanan laundry pada frontend web.',
    body: serviceFormTemplate(app, serviceId),
  });
}

function submitServiceForm(app, form) {
  const fd = new FormData(form);
  const db = app.Store.getDB();
  const serviceId = String(fd.get('serviceId') || '');
  const name = String(fd.get('name') || '').trim();
  const pricePerKg = Number(fd.get('pricePerKg') || 0);
  const laundryId = String(fd.get('laundryId') || app.currentUser.laundryId || '').trim();
  const durationText = String(fd.get('durationText') || '').trim();
  const description = String(fd.get('description') || '').trim();

  if (!name || !laundryId || !durationText || !description || pricePerKg <= 0) {
    window.alert('Mohon isi data layanan dengan benar.');
    return;
  }

  if (serviceId) {
    const service = db.services.find(function (item) { return item.id === serviceId; });
    if (!service) return;
    service.name = name;
    service.pricePerKg = pricePerKg;
    service.laundryId = laundryId;
    service.durationText = durationText;
    service.description = description;
  } else {
    db.services.push({
      id: app.Store.uid('SRV'),
      laundryId: laundryId,
      name: name,
      pricePerKg: pricePerKg,
      description: description,
      durationText: durationText,
      createdAt: new Date().toISOString(),
    });
  }

  app.Store.saveDB(db);
  closeModal(app);
  renderCurrentView(app);
}

function deleteService(app, serviceId) {
  const db = app.Store.getDB();
  const usedByTransaction = db.transactions.some(function (transaction) {
    return (transaction.serviceIds || []).includes(serviceId);
  });
  if (usedByTransaction) {
    window.alert('Layanan tidak dapat dihapus karena sudah dipakai pada transaksi.');
    return;
  }
  if (!window.confirm('Hapus layanan ini?')) return;
  db.services = db.services.filter(function (item) { return item.id !== serviceId; });
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function buildLaundryOptions(app, selectedId) {
  const laundries = app.currentUser.role === 'admin'
    ? app.db.laundries.filter(function (laundry) { return laundry.status === 'approved'; })
    : app.db.laundries.filter(function (laundry) { return laundry.id === app.currentUser.laundryId; });

  return laundries
    .map(function (laundry) {
      const selected = selectedId ? laundry.id === selectedId : laundry.id === app.currentUser.laundryId;
      return `<option value="${laundry.id}" ${selected ? 'selected' : ''}>${escapeHtml(laundry.name)}</option>`;
    })
    .join('');
}

function buildServiceChecklist(app, laundryId, selectedIds) {
  const services = app.db.services.filter(function (service) {
    return service.laundryId === laundryId;
  });

  if (!services.length) {
    return `
      <div class="service-empty-state">
        <div class="service-empty-state__icon">🧺</div>
        <div class="service-empty-state__content">
          <strong>Belum ada layanan untuk laundry ini</strong>
          <p>
            Tambahkan layanan lebih dulu di modul <b>Services</b> agar transaksi bisa dibuat
            seperti alur aplikasi pada umumnya.
          </p>
          <div class="service-empty-state__actions">
            <button type="button" class="btn btn-primary" data-action="go-services">
              Buka menu Services
            </button>
            <button type="button" class="btn btn-ghost" data-action="close-modal">
              Tutup
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return services
    .map(function (service) {
      const checked = (selectedIds || []).includes(service.id);
      return `
        <label class="service-option">
          <input class="service-check" type="checkbox" name="serviceIds" value="${service.id}" ${checked ? 'checked' : ''}>
          <span>
            <strong>${escapeHtml(service.name)}</strong><br>
            <span class="muted">${escapeHtml(app.Store.currency(service.pricePerKg))} / kg • ${escapeHtml(service.durationText || '-')}</span><br>
            <span class="muted">${escapeHtml(service.description || '-')}</span>
          </span>
        </label>
      `;
    })
    .join('');
}

function hasServicesForLaundry(app, laundryId) {
  return app.db.services.some(function (service) {
    return service.laundryId === laundryId;
  });
}

function syncTransactionSubmitState(app) {
  const modalRoot = app.dom.modalRoot;
  const laundrySelect = modalRoot.querySelector('#txLaundryId');
  const hiddenLaundryInput = modalRoot.querySelector('input[name="laundryId"]');
  const submitBtn = modalRoot.querySelector('#txSubmitBtn');

  if (!submitBtn) return;

  const laundryId = laundrySelect
    ? laundrySelect.value
    : hiddenLaundryInput
    ? hiddenLaundryInput.value
    : '';

  const hasServices = hasServicesForLaundry(app, laundryId);
  submitBtn.disabled = !hasServices;
}

function transactionFormTemplate(app, transactionId) {
  const db = app.db;
  const transaction = transactionId ? db.transactions.find(function (item) { return item.id === transactionId; }) : null;
  const defaultLaundryId = app.currentUser.role === 'pemilik'
    ? app.currentUser.laundryId
    : ((db.laundries.filter(function (item) { return item.status === 'approved'; })[0] || {}).id || '');
  const laundryId = transaction ? transaction.laundryId : defaultLaundryId;
  const selectedServiceIds = transaction ? transaction.serviceIds : [];
  const hasServices = hasServicesForLaundry(app, laundryId);

  return `
    <form data-form="transaction-form" class="form-stack">
      <input type="hidden" name="transactionId" value="${escapeHtml(transaction ? transaction.id : '')}">
      <div class="form-row">
        <div class="field">
          <label>Tanggal transaksi</label>
          <input class="input" type="datetime-local" name="createdAt" value="${escapeHtml(toDateTimeLocalValue(transaction ? transaction.createdAt : new Date().toISOString()))}" required>
        </div>
        <div class="field">
          <label>Laundry</label>
          <select class="select" id="txLaundryId" name="laundryId" ${app.currentUser.role === 'pemilik' ? 'disabled' : ''}>
            ${buildLaundryOptions(app, laundryId)}
          </select>
          ${app.currentUser.role === 'pemilik' ? `<input type="hidden" name="laundryId" value="${escapeHtml(app.currentUser.laundryId)}">` : ''}
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Nama pelanggan</label>
          <input class="input" type="text" name="customerName" value="${escapeHtml(transaction ? transaction.customerName : '')}" placeholder="Nama pelanggan" required>
        </div>
        <div class="field">
          <label>Nomor telepon pelanggan</label>
          <input class="input" type="text" name="customerPhone" value="${escapeHtml(transaction ? transaction.customerPhone : '')}" placeholder="08xxxxxxxxxx" required>
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Metode pembayaran</label>
          <select class="select" name="paymentMethod">
            ${['Cash', 'Transfer Bank', 'QRIS'].map(function (method) {
  return `<option value="${method}" ${transaction && transaction.paymentMethod === method ? 'selected' : ''}>${method}</option>`;
}).join('')}
          </select>
        </div>
        <div class="field">
          <label>Jenis order</label>
          <input class="input" type="text" name="customerType" value="${escapeHtml(transaction ? transaction.customerType : 'non-member')}" readonly>
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Berat pakaian (kg)</label>
          <input class="input" id="txWeight" type="number" min="0.5" step="0.5" name="weight" value="${escapeHtml(transaction ? String(transaction.weight) : '1')}" required>
        </div>
        <div class="field">
          <label>Jenis pewangi</label>
          <input class="input" type="text" name="fragrance" value="${escapeHtml(transaction ? transaction.fragrance : 'Lavender')}" placeholder="Contoh: Lavender" required>
        </div>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Status laundry</label>
          <select class="select" name="laundryStatus">
            ${app.Store.getStatusFlow().map(function (status) {
              return `<option value="${status}" ${transaction && transaction.laundryStatus === status ? 'selected' : ''}>${status}</option>`;
            }).join('')}
          </select>
        </div>
        <div class="field">
          <label>Status pembayaran</label>
          <select class="select" name="paymentStatus">
            ${['Belum Dibayar', 'Menunggu Konfirmasi', 'Lunas'].map(function (status) {
              return `<option value="${status}" ${transaction && transaction.paymentStatus === status ? 'selected' : ''}>${status}</option>`;
            }).join('')}
          </select>
        </div>
      </div>

      <div class="form-section">
        <h4>Pilih layanan</h4>
        <div class="service-checkbox-grid" id="serviceOptions">${buildServiceChecklist(app, laundryId, selectedServiceIds)}</div>
      </div>

      <div class="calculation-card">
        <span class="help-text">Total harga dihitung otomatis dari berat x akumulasi harga layanan yang dipilih.</span>
        <strong id="txTotalPreview">
          ${escapeHtml(
            hasServices
              ? app.Store.currency(
                  transaction
                    ? transaction.totalPrice
                    : app.Store.calculateTransactionTotal({ weight: 1, serviceIds: selectedServiceIds }, db)
                )
              : app.Store.currency(0)
          )}
        </strong>
      </div>

      <div class="modal-footer" style="padding:0; margin-top:8px; justify-content:flex-end;">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" id="txSubmitBtn" type="submit" ${hasServices ? '' : 'disabled'}>
          Simpan transaksi
        </button>
      </div>
    </form>
  `;
}

function toDateTimeLocalValue(value) {
  const date = new Date(value);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toggleTransactionCustomerFields(modalRoot) {
  const typeSelect = modalRoot.querySelector('#txCustomerType');
  const memberWrap = modalRoot.querySelector('#memberCustomerWrap');
  const nonMemberWrap = modalRoot.querySelector('#nonMemberWrap');
  if (!typeSelect || !memberWrap || !nonMemberWrap) return;
  const isMember = typeSelect.value !== 'non-member';
  memberWrap.classList.toggle('hidden', !isMember);
  nonMemberWrap.classList.toggle('hidden', isMember);
}

function refreshTransactionServices(app) {
  const modalRoot = app.dom.modalRoot;
  const laundrySelect = modalRoot.querySelector('#txLaundryId');
  const serviceOptions = modalRoot.querySelector('#serviceOptions');
  const output = modalRoot.querySelector('#txTotalPreview');

  if (!laundrySelect || !serviceOptions) return;

  serviceOptions.innerHTML = buildServiceChecklist(app, laundrySelect.value, []);

  if (output) {
    output.textContent = app.Store.currency(0);
  }

  syncTransactionSubmitState(app);
}

function updateTransactionTotalPreview(app) {
  const modalRoot = app.dom.modalRoot;
  const weightInput = modalRoot.querySelector('#txWeight');
  const output = modalRoot.querySelector('#txTotalPreview');
  const laundrySelect = modalRoot.querySelector('#txLaundryId');
  const hiddenLaundryInput = modalRoot.querySelector('input[name="laundryId"]');

  if (!weightInput || !output) return;

  const laundryId = laundrySelect
    ? laundrySelect.value
    : hiddenLaundryInput
    ? hiddenLaundryInput.value
    : '';

  if (!hasServicesForLaundry(app, laundryId)) {
    output.textContent = app.Store.currency(0);
    syncTransactionSubmitState(app);
    return;
  }

  const checkedIds = Array.from(modalRoot.querySelectorAll('.service-check:checked')).map(function (el) {
    return el.value;
  });

  const total = app.Store.calculateTransactionTotal({
    weight: weightInput.value,
    serviceIds: checkedIds,
  }, app.Store.getDB());

  output.textContent = app.Store.currency(total);
  syncTransactionSubmitState(app);
}

function openTransactionForm(app, transactionId) {
  if (!(app.currentUser.role === 'admin' || app.currentUser.role === 'pemilik')) return;
  openModal(app, {
    title: transactionId ? 'Edit transaksi laundry' : 'Tambah transaksi laundry',
    subtitle: 'Input order dan hitung total otomatis untuk kebutuhan operasional laundry.',
    body: transactionFormTemplate(app, transactionId),
    size: 'large',
  });
  toggleTransactionCustomerFields(app.dom.modalRoot);
  updateTransactionTotalPreview(app);
  syncTransactionSubmitState(app);
}

function generateInvoiceCode(db) {
  const dataset = db || { transactions: [] };
  let code = '';

  do {
    const timePart = String(Date.now()).slice(-6);
    const randomPart = Math.random().toString(36).slice(2, 5).toUpperCase();
    code = `INV-${timePart}${randomPart}`;
  } while ((dataset.transactions || []).some(function (item) { return item.code === code; }));

  return code;
}

function submitTransactionForm(app, form) {
  const fd = new FormData(form);
  const db = app.Store.getDB();
  const transactionId = String(fd.get('transactionId') || '');
  const laundryId = String(fd.get('laundryId') || app.currentUser.laundryId || '').trim();
  const createdAt = String(fd.get('createdAt') || '').trim();
  const weight = Number(fd.get('weight') || 0);
  const fragrance = String(fd.get('fragrance') || '').trim();
  const customerType = String(fd.get('customerType') || 'non-member');
  const customerName = String(fd.get('customerName') || '').trim();
  const customerPhone = String(fd.get('customerPhone') || '').trim();
  const paymentMethod = String(fd.get('paymentMethod') || 'Cash');
  const laundryStatus = String(fd.get('laundryStatus') || 'Menunggu Proses');
  const paymentStatus = String(fd.get('paymentStatus') || 'Belum Dibayar');
  const serviceIds = fd.getAll('serviceIds');

  if (!laundryId || !createdAt || !fragrance || !customerName || !customerPhone || weight <= 0 || !serviceIds.length) {
    window.alert('Mohon lengkapi transaksi dan pilih minimal satu layanan.');
    return;
  }

  const totalPrice = app.Store.calculateTransactionTotal({ weight: weight, serviceIds: serviceIds }, db);

  if (transactionId) {
    const transaction = db.transactions.find(function (item) { return item.id === transactionId; });
    if (!transaction) return;
    transaction.laundryId = laundryId;
    transaction.createdAt = new Date(createdAt).toISOString();
    transaction.weight = weight;
    transaction.fragrance = fragrance;
    transaction.customerType = customerType;
    transaction.customerId = null;
    transaction.customerName = customerName;
    transaction.customerPhone = customerPhone;
    transaction.serviceIds = serviceIds;
    transaction.totalPrice = totalPrice;
    transaction.laundryStatus = laundryStatus;
    transaction.paymentStatus = paymentStatus;
    transaction.paymentMethod = paymentMethod;
  } else {
    const code = generateInvoiceCode(db);
    db.transactions.unshift({
      id: app.Store.uid('TRX'),
      code: code,
      laundryId: laundryId,
      customerId: null,
      customerName: customerName,
      customerPhone: customerPhone,
      customerType: customerType,
      serviceIds: serviceIds,
      fragrance: fragrance,
      weight: weight,
      totalPrice: totalPrice,
      laundryStatus: laundryStatus,
      paymentStatus: paymentStatus,
      paymentMethod: paymentMethod,
      noteUrl: '',
      createdAt: new Date(createdAt).toISOString(),
    });
  }

  app.Store.saveDB(db);
  closeModal(app);
  renderCurrentView(app);
}

function openTransactionDetail(app, transactionId) {
  const db = app.db;
  const transaction = db.transactions.find(function (item) {
    return item.id === transactionId;
  });

  if (!transaction) {
    window.alert('Detail transaksi tidak ditemukan.');
    return;
  }

  const laundry = app.Store.getLaundryById(db, transaction.laundryId);
  const services = app.Store.getTransactionServices(db, transaction);
  const flow = app.Store.getStatusFlow();
  const activeIndex = flow.indexOf(transaction.laundryStatus);

  openModal(app, {
    title: `Detail Transaksi ${transaction.code}`,
    subtitle: 'Informasi lengkap transaksi laundry.',
    size: 'large',
    body: `
      <div class="detail-grid">
        <div class="invoice-card">
          <div class="invoice-head">
            <div>
              <div class="invoice-number">${escapeHtml(transaction.code)}</div>
              <div class="muted">Tanggal ${escapeHtml(app.Store.formatDateTime(transaction.createdAt))}</div>
            </div>
            <div class="action-group">
              ${renderBadge(transaction.paymentStatus, app.Store.getStatusVariant(transaction.paymentStatus, 'payment'))}
              ${renderBadge(transaction.laundryStatus, app.Store.getStatusVariant(transaction.laundryStatus, 'laundry'))}
            </div>
          </div>

          <div class="detail-list">
            <div class="detail-item">
              <span>Nama Pelanggan</span>
              <strong>${escapeHtml(transaction.customerName || '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Nomor Telepon</span>
              <strong>${escapeHtml(transaction.customerPhone || '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Jenis Pelanggan</span>
              <strong>${escapeHtml(transaction.customerType || 'non-member')}</strong>
            </div>
            <div class="detail-item">
              <span>Nama Laundry</span>
              <strong>${escapeHtml(laundry ? laundry.name : '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Alamat Laundry</span>
              <strong>${escapeHtml(laundry ? laundry.address : '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Telepon Laundry</span>
              <strong>${escapeHtml(laundry ? laundry.phone : '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Berat Laundry</span>
              <strong>${escapeHtml(String(transaction.weight || 0))} kg</strong>
            </div>
            <div class="detail-item">
              <span>Pewangi</span>
              <strong>${escapeHtml(transaction.fragrance || '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Metode Pembayaran</span>
              <strong>${escapeHtml(transaction.paymentMethod || '-')}</strong>
            </div>
            <div class="detail-item">
              <span>Total Harga</span>
              <strong>${escapeHtml(app.Store.currency(transaction.totalPrice || 0))}</strong>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="section-head" style="margin-bottom:0;">
            <div>
              <h3>Progress Laundry</h3>
              <p>Status proses laundry berdasarkan alur pengerjaan.</p>
            </div>
          </div>

          <div class="timeline" style="margin-top:16px;">
            ${flow
              .map(function (status, index) {
                const isDone = index < activeIndex;
                const isActive = index === activeIndex;

                return `
                  <div class="timeline-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}">
                    <div class="timeline-dot"></div>
                    <div class="timeline-content">
                      <strong>${escapeHtml(status)}</strong>
                      <span class="muted">${isActive ? 'Status saat ini' : isDone ? 'Sudah dilalui' : 'Menunggu proses'}</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="hr"></div>

          <h3>Layanan</h3>
          <div class="tag-list">
            ${
              services.length
                ? services
                    .map(function (service) {
                      return `<span class="tag">${escapeHtml(service.name)}</span>`;
                    })
                    .join('')
                : '<span class="muted">Tidak ada layanan</span>'
            }
          </div>
        </div>
      </div>
    `,
  });
}

function deleteTransaction(app, transactionId) {
  const db = app.Store.getDB();
  const transaction = db.transactions.find(function (item) { return item.id === transactionId; });
  if (!transaction) return;

  if (!window.confirm(`Hapus transaksi ${transaction.code}?`)) return;
  db.transactions = db.transactions.filter(function (item) { return item.id !== transactionId; });
  app.Store.saveDB(db);
  renderCurrentView(app);
}

function pickupFormTemplate(app, pickupId) {
  const db = app.db;
  const pickup = pickupId ? db.pickups.find(function (item) { return item.id === pickupId; }) : null;
  const transactions = app.Store.getVisibleTransactions(db, app.currentUser);
  const hasTransactions = transactions.length > 0;

  return `
    <form data-form="pickup-form" class="form-stack">
      <input type="hidden" name="pickupId" value="${escapeHtml(pickup ? pickup.id : '')}">
      ${
        !hasTransactions && !pickup
          ? `
            <div class="service-empty-state">
              <div class="service-empty-state__icon">🧾</div>
              <div class="service-empty-state__content">
                <strong>Belum ada transaksi untuk pickup</strong>
                <p>Buat transaksi lebih dulu agar pickup dapat dihubungkan ke invoice yang sesuai.</p>
                <div class="service-empty-state__actions">
                  <button type="button" class="btn btn-primary" data-action="set-view" data-view="transactions">Buka menu Transactions</button>
                  <button type="button" class="btn btn-ghost" data-action="close-modal">Tutup</button>
                </div>
              </div>
            </div>
          `
          : ''
      }
      <div class="form-row">
        <div class="field">
          <label>Nama pelanggan</label>
          <input class="input" type="text" name="customerName" value="${escapeHtml(pickup ? pickup.customerName : '')}" required>
        </div>
        <div class="field">
          <label>Nomor telepon</label>
          <input class="input" type="text" name="customerPhone" value="${escapeHtml(pickup ? pickup.customerPhone : '')}" required>
        </div>
      </div>

      <div class="field">
        <label>Alamat pickup</label>
        <textarea class="textarea" name="address" required>${escapeHtml(pickup ? pickup.address : '')}</textarea>
      </div>

      <div class="form-row">
        <div class="field">
          <label>Waktu pickup</label>
          <input class="input" type="datetime-local" name="pickupTime" value="${escapeHtml(toDateTimeLocalValue(pickup ? pickup.pickupTime : new Date().toISOString()))}" required>
        </div>
        <div class="field">
          <label>Status</label>
          <select class="select" name="status">
            ${['Menunggu', 'Diproses', 'Selesai', 'Dibatalkan']
              .map(function (status) {
                return `<option value="${status}" ${pickup && pickup.status === status ? 'selected' : ''}>${status}</option>`;
              })
              .join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label>Transaksi terkait</label>
        <select class="select" name="transactionId" required>
          <option value="">Pilih transaksi</option>
          ${transactions
            .map(function (transaction) {
              const selected = pickup ? pickup.transactionId === transaction.id : false;
              return `<option value="${transaction.id}" ${selected ? 'selected' : ''}>${escapeHtml(transaction.code)} - ${escapeHtml(transaction.customerName)}</option>`;
            })
            .join('')}
        </select>
      </div>

      <div class="field">
        <label>Catatan</label>
        <textarea class="textarea" name="notes">${escapeHtml(pickup ? pickup.notes : '')}</textarea>
      </div>

      <div class="modal-footer" style="padding:0; margin-top:8px; justify-content:flex-end;">
        <button class="btn btn-ghost" type="button" data-action="close-modal">Batal</button>
        <button class="btn btn-primary" type="submit" ${hasTransactions || pickup ? '' : 'disabled'}>Simpan pickup</button>
      </div>
    </form>
  `;
}

function openPickupForm(app, pickupId) {
  openModal(app, {
    title: pickupId ? 'Edit pickup' : 'Tambah pickup',
    subtitle: 'Kelola penjemputan laundry sesuai transaksi terkait.',
    body: pickupFormTemplate(app, pickupId),
  });
}

function submitPickupForm(app, form) {
  const fd = new FormData(form);
  const db = app.Store.getDB();
  const pickupId = String(fd.get('pickupId') || '');
  const customerName = String(fd.get('customerName') || '').trim();
  const customerPhone = String(fd.get('customerPhone') || '').trim();
  const address = String(fd.get('address') || '').trim();
  const pickupTime = String(fd.get('pickupTime') || '').trim();
  const status = String(fd.get('status') || 'Menunggu');
  const transactionId = String(fd.get('transactionId') || '').trim();
  const notes = String(fd.get('notes') || '').trim();

  if (!customerName || !customerPhone || !address || !pickupTime || !transactionId) {
    window.alert('Mohon lengkapi data pickup.');
    return;
  }

  if (pickupId) {
    const pickup = db.pickups.find(function (item) { return item.id === pickupId; });
    if (!pickup) return;
    pickup.customerName = customerName;
    pickup.customerPhone = customerPhone;
    pickup.address = address;
    pickup.pickupTime = new Date(pickupTime).toISOString();
    pickup.status = status;
    pickup.transactionId = transactionId;
    pickup.notes = notes;
  } else {
    db.pickups.unshift({
      id: app.Store.uid('PCK'),
      customerId: null,
      customerName: customerName,
      customerPhone: customerPhone,
      address: address,
      pickupTime: new Date(pickupTime).toISOString(),
      status: status,
      transactionId: transactionId,
      notes: notes,
      createdAt: new Date().toISOString(),
    });
  }

  app.Store.saveDB(db);
  closeModal(app);
  renderCurrentView(app);
}

function deletePickup(app, pickupId) {
  const db = app.Store.getDB();
  const pickup = db.pickups.find(function (item) { return item.id === pickupId; });
  if (!pickup) return;

  if (!window.confirm('Hapus pickup ini?')) return;
  db.pickups = db.pickups.filter(function (item) { return item.id !== pickupId; });
  app.Store.saveDB(db);
  renderCurrentView(app);
}