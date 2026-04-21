document.addEventListener('DOMContentLoaded', function () {
  const Store = window.LaundryStore;
  if (!Store) return;

  const page = document.body.dataset.page;
  const currentUser = Store.getCurrentUser();

  if (currentUser && (page === 'login' || page === 'register')) {
    window.location.href = 'dashboard.html';
    return;
  }

  initLoginPage(page, Store);
  initRegisterPage(page, Store);
  initForgotPage(page, Store);
  initResetPage(page, Store);
});

function setFeedback(target, type, message) {
  if (!target) return;
  target.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
}

function clearFeedback(target) {
  if (!target) return;
  target.innerHTML = '';
}

function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password minimal 8 karakter.';
  }
  return '';
}

function initLoginPage(page, Store) {
  if (page !== 'login') return;

  const form = document.querySelector('#loginForm');
  const feedback = document.querySelector('#loginFeedback');
  if (!form) return;

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFeedback(feedback);

    const fd = new FormData(form);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');

    if (!email || !password) {
      setFeedback(feedback, 'warning', 'Silakan isi email dan password terlebih dahulu.');
      return;
    }

    const result = Store.login(email, password);
    if (!result.ok) {
      setFeedback(feedback, 'danger', result.message);
      return;
    }

    setFeedback(feedback, 'success', 'Login berhasil. Anda akan diarahkan ke dashboard.');
    setTimeout(function () {
      window.location.href = 'dashboard.html';
    }, 650);
  });

  const resetBtn = document.querySelector('#resetDemoData');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      Store.resetDB();
      Store.clearSession();
      setFeedback(feedback, 'info', 'Data berhasil direset ke kondisi awal.');
      form.reset();
    });
  }
}

function initRegisterPage(page, Store) {
  if (page !== 'register') return;

  const form = document.querySelector('#registerForm');
  const feedback = document.querySelector('#registerFeedback');
  if (!form) return;

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFeedback(feedback);

    const fd = new FormData(form);
    const data = {
      name: String(fd.get('name') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      role: 'admin',
      password: String(fd.get('password') || ''),
      confirmPassword: String(fd.get('confirmPassword') || ''),
    };

    if (!data.name || !data.email || !data.phone || !data.password || !data.confirmPassword) {
      setFeedback(feedback, 'warning', 'Mohon lengkapi seluruh data wajib pada formulir registrasi.');
      return;
    }

    const passwordError = validatePassword(data.password);
    if (passwordError) {
      setFeedback(feedback, 'warning', passwordError);
      return;
    }

    if (data.password !== data.confirmPassword) {
      setFeedback(feedback, 'warning', 'Konfirmasi password tidak sama dengan password baru.');
      return;
    }

    const result = Store.registerUser(data);
    if (!result.ok) {
      setFeedback(feedback, 'danger', result.message);
      return;
    }

    setFeedback(feedback, 'success', result.message + ' Anda akan diarahkan ke halaman login.');
    form.reset();

    setTimeout(function () {
      window.location.href = 'index.html';
    }, 1100);
  });
}

function initForgotPage(page, Store) {
  if (page !== 'forgot') return;

  const form = document.querySelector('#forgotForm');
  const feedback = document.querySelector('#forgotFeedback');
  const demoResult = document.querySelector('#forgotDemoResult');
  if (!form || !demoResult) return;

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFeedback(feedback);
    demoResult.innerHTML = '';

    const fd = new FormData(form);
    const email = String(fd.get('email') || '').trim();
    if (!email) {
      setFeedback(feedback, 'warning', 'Masukkan email akun yang ingin direset.');
      return;
    }

    const result = Store.createResetRequest(email);
    if (!result.ok) {
      setFeedback(feedback, 'danger', result.message);
      return;
    }

    setFeedback(
      feedback,
      'success',
      'Permintaan reset berhasil dibuat. Link reset ditampilkan langsung di bawah.'
    );

    demoResult.innerHTML = `
      <div class="auth-meta">
        <strong>Reset Password</strong>
        <div class="demo-list">
          <div><strong>Email:</strong> ${result.email}</div>
          <div><strong>Token:</strong> ${result.token}</div>
          <div><strong>Link Reset:</strong> <a href="${result.resetUrl}">Buka halaman reset password</a></div>
        </div>
      </div>
    `;
  });
}

function initResetPage(page, Store) {
  if (page !== 'reset') return;

  const form = document.querySelector('#resetForm');
  const feedback = document.querySelector('#resetFeedback');
  const tokenField = document.querySelector('#resetToken');
  const emailField = document.querySelector('#resetEmail');
  const stateBox = document.querySelector('#resetState');
  if (!form || !tokenField || !emailField || !stateBox) return;

  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  tokenField.value = token;

  if (token) {
    const validation = Store.validateResetToken(token);
    if (validation.ok) {
      emailField.value = validation.user.email;
      stateBox.innerHTML = '<div class="alert alert-info">Token valid. Silakan buat password baru untuk akun ini.</div>';
    } else {
      stateBox.innerHTML = `<div class="alert alert-danger">${validation.message}</div>`;
    }
  } else {
    stateBox.innerHTML = '<div class="alert alert-warning">Token reset belum tersedia. Silakan buat permintaan reset dari halaman forgot password.</div>';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFeedback(feedback);

    const fd = new FormData(form);
    const password = String(fd.get('password') || '');
    const confirmPassword = String(fd.get('confirmPassword') || '');
    const tokenValue = tokenField.value.trim();

    if (!tokenValue) {
      setFeedback(feedback, 'warning', 'Token reset wajib ada agar password dapat diperbarui.');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setFeedback(feedback, 'warning', passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setFeedback(feedback, 'warning', 'Konfirmasi password tidak sama.');
      return;
    }

    const result = Store.completePasswordReset(tokenValue, password);
    if (!result.ok) {
      setFeedback(feedback, 'danger', result.message);
      return;
    }

    setFeedback(
      feedback,
      'success',
      result.message + ' <a href="index.html">Kembali ke halaman login</a>'
    );

    form.reset();
    tokenField.value = '';
    emailField.value = '';
    stateBox.innerHTML = '<div class="alert alert-success">Token sudah dipakai. Buat permintaan reset baru jika diperlukan.</div>';
  });
}

document.addEventListener('click', function (event) {
  const toggle = event.target.closest('.password-toggle');
  if (!toggle) return;

  const targetId = toggle.getAttribute('data-target');
  const input = document.getElementById(targetId);
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    toggle.textContent = '👁';
    toggle.setAttribute('aria-label', 'Sembunyikan password');
  } else {
    input.type = 'password';
    toggle.textContent = '👁';
    toggle.setAttribute('aria-label', 'Tampilkan password');
  }
});