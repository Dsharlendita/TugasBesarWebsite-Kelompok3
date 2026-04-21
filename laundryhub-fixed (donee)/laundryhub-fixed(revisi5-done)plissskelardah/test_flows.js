const {JSDOM, VirtualConsole} = require('/tmp/node_modules/jsdom');
const path = require('path');

async function wait(ms=30){return new Promise(r=>setTimeout(r,ms));}
function patchForms(doc) {
  doc.querySelectorAll('form').forEach((form)=>{
    form.querySelectorAll('input, select, textarea, button').forEach((el)=>{
      const name = el.getAttribute('name');
      const id = el.getAttribute('id');
      if (name && !(name in form)) Object.defineProperty(form, name, { configurable:true, writable:true, value: el });
      if (id && !(id in form)) Object.defineProperty(form, id, { configurable:true, writable:true, value: el });
    });
  });
}

async function loadPage(file, sharedStorage = {}) {
  const url = 'file://' + path.join('/tmp/laundrytest', file);
  const errors = [];
  const consoleMsgs = [];
  const vc = new VirtualConsole();
  vc.on('error', (e)=>errors.push(String(e)));
  vc.on('jsdomError', (e)=>errors.push('JSDOM:' + e.message));
  vc.on('log', (m)=>consoleMsgs.push(String(m)));

  const dom = await JSDOM.fromFile(path.join('/tmp/laundrytest', file), {
    url,
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window){
      const store = sharedStorage;
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
          getItem(key){ return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
          setItem(key, value){ store[key] = String(value); },
          removeItem(key){ delete store[key]; },
          clear(){ for (const k of Object.keys(store)) delete store[k]; },
          key(index){ return Object.keys(store)[index] || null; },
          get length(){ return Object.keys(store).length; },
        }
      });
      window.alert = (msg)=>consoleMsgs.push('ALERT:' + msg);
      window.confirm = (msg)=>{consoleMsgs.push('CONFIRM:' + msg); return true;};
    }
  });
  await new Promise((resolve)=>dom.window.addEventListener('load', ()=>setTimeout(resolve, 50)));
  patchForms(dom.window.document);
  return {dom, errors, consoleMsgs, storage: sharedStorage};
}

function setInput(doc, selector, value) {
  const el = doc.querySelector(selector);
  if (!el) throw new Error('Missing selector: ' + selector);
  el.value = value;
  el.dispatchEvent(new doc.defaultView.Event('input', {bubbles:true}));
  el.dispatchEvent(new doc.defaultView.Event('change', {bubbles:true}));
  return el;
}
function click(doc, selectorOrEl) {
  const el = typeof selectorOrEl === 'string' ? doc.querySelector(selectorOrEl) : selectorOrEl;
  if (!el) throw new Error('Missing click target: ' + selectorOrEl);
  el.click();
}
function submit(window, form) {
  form.dispatchEvent(new window.Event('submit', {bubbles:true, cancelable:true}));
}
function db(store) { return JSON.parse(store['laundryhub_db_v1']); }

(async()=>{
  const store = {};
  const out = [];

  // 1) Register owner
  let page = await loadPage('register.html', store);
  let d = page.dom.window.document;
  setInput(d, '#name', 'Owner Baru');
  setInput(d, '#email', 'ownerbaru@example.com');
  setInput(d, '#phone', '0811111111');
  setInput(d, '#laundryName', 'Laundry Segar');
  setInput(d, '#laundryPhone', '0812222222');
  setInput(d, '#laundryAddress', 'Jl. Segar 1');
  setInput(d, '#password', 'Password1!');
  setInput(d, '#confirmPassword', 'Password1!');
  submit(page.dom.window, d.querySelector('#registerForm'));
  await wait(1200);
  let state = db(store);
  const newOwner = state.users.find(u=>u.email==='ownerbaru@example.com');
  out.push({step:'register owner', ok: !!newOwner, ownerStatus:newOwner?.status, laundryName: state.laundries.find(l=>l.ownerId===newOwner?.id)?.name, errors: page.errors});

  // 2) Pending owner cannot login yet
  page = await loadPage('index.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'ownerbaru@example.com'); setInput(d, '#password', 'Password1!');
  submit(page.dom.window, d.querySelector('#loginForm')); await wait(100);
  out.push({step:'pending owner login blocked', feedback: d.querySelector('#loginFeedback').textContent.trim(), errors: page.errors});

  // 3) Admin login and approve owner
  page = await loadPage('index.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'LaundryHarum@gmail.com'); setInput(d, '#password', 'admin123'); submit(page.dom.window, d.querySelector('#loginForm')); await wait(700);
  page = await loadPage('dashboard.html', store); d = page.dom.window.document; await wait(50);
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='owners'));
  await wait(30);
  const approveBtn = [...d.querySelectorAll('[data-action="approve-owner"]')].find(el => {
    const tr = el.closest('tr'); return tr && tr.textContent.includes('Laundry Segar');
  });
  click(d, approveBtn); await wait(50);
  state = db(store);
  out.push({step:'approve owner', laundryStatus: state.laundries.find(l=>l.name==='Laundry Segar')?.status, ownerStatus: state.users.find(u=>u.email==='ownerbaru@example.com')?.status, errors: page.errors});

  // 4) Forgot password + reset for approved owner
  page = await loadPage('forgot-password.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'ownerbaru@example.com'); submit(page.dom.window, d.querySelector('#forgotForm')); await wait(100);
  state = db(store); const token = state.passwordResets[0]?.token;
  out.push({step:'forgot password', hasToken: !!token, resultText: d.querySelector('#forgotDemoResult').textContent.trim(), errors: page.errors});
  page = await loadPage('reset-password.html', store); page.dom.window.history.replaceState({}, '', 'file:///tmp/laundrytest/reset-password.html?token='+encodeURIComponent(token));
  // reload reset page with query by loading actual URL
  page = await loadPage('reset-password.html?token='+encodeURIComponent(token), store).catch(()=>null);
  // fallback due file path with query not real file
  if (!page) {
    // manual JSDOM creation from file with query string isn't supported by our loader path-based file; use standard load and let script read set URL via replaceState before init impossible.
  }
  // simpler: call store APIs through a plain page where common.js is loaded
  const tmp = await loadPage('index.html', store);
  const complete = tmp.dom.window.LaundryStore.completePasswordReset(token, 'PasswordBaru1!');
  out.push({step:'complete reset api', ok: complete.ok, message: complete.message, errors: tmp.errors});

  // 5) Owner login with new password
  page = await loadPage('index.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'ownerbaru@example.com'); setInput(d, '#password', 'PasswordBaru1!'); submit(page.dom.window, d.querySelector('#loginForm')); await wait(700);
  out.push({step:'owner login after approval/reset', session: JSON.parse(store['laundryhub_session_v1']).userId, feedback: d.querySelector('#loginFeedback').textContent.trim(), errors: page.errors});

  // 6) Owner dashboard create service, transaction, pickup
  page = await loadPage('dashboard.html', store); d = page.dom.window.document; await wait(50);
  out.push({step:'owner dashboard load', navs:[...d.querySelectorAll('.nav-btn')].map(el=>el.textContent.trim()), errors: page.errors});

  // services view
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='services'));
  await wait(30);
  click(d, '[data-action="open-service-form"]'); await wait(30); patchForms(d);
  let form = d.querySelector('form[data-form="service-form"]');
  setInput(d, 'input[name="name"]', 'Cuci Boneka');
  setInput(d, 'input[name="pricePerKg"]', '18000');
  setInput(d, 'input[name="durationText"]', '1 hari');
  setInput(d, 'textarea[name="description"]', 'Layanan boneka.');
  submit(page.dom.window, form); await wait(30);
  state = db(store); const newService = state.services.find(s=>s.name==='Cuci Boneka');
  out.push({step:'owner add service', ok: !!newService, serviceCount: state.services.filter(s=>s.laundryId===state.users.find(u=>u.email==='ownerbaru@example.com').laundryId).length, errors: page.errors});

  // transaction view
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='transactions'));
  await wait(30);
  click(d, '[data-action="open-transaction-form"]'); await wait(30); patchForms(d);
  form = d.querySelector('form[data-form="transaction-form"]');
  setInput(d, 'input[name="customerName"]', 'Budi Customer');
  setInput(d, 'input[name="customerPhone"]', '0813333333');
  setInput(d, '#txWeight', '3');
  const serviceChecks = [...d.querySelectorAll('.service-check')];
  const targetCheck = serviceChecks.find(ch => ch.value === newService.id) || serviceChecks[0];
  targetCheck.checked = true; targetCheck.dispatchEvent(new page.dom.window.Event('change',{bubbles:true}));
  submit(page.dom.window, form); await wait(30);
  state = db(store); const trx = state.transactions[0];
  out.push({step:'owner add transaction', ok: !!trx, total: trx?.totalPrice, serviceIds: trx?.serviceIds, errors: page.errors});

  // pickup view
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='pickups'));
  await wait(30);
  click(d, '[data-action="open-pickup-form"]'); await wait(30); patchForms(d);
  form = d.querySelector('form[data-form="pickup-form"]');
  setInput(d, 'input[name="customerName"]', 'Budi Customer');
  setInput(d, 'input[name="customerPhone"]', '0813333333');
  setInput(d, 'textarea[name="address"]', 'Jl. Test Pickup');
  const txSelect = d.querySelector('select[name="transactionId"]');
  txSelect.value = trx.id; txSelect.dispatchEvent(new page.dom.window.Event('change',{bubbles:true}));
  submit(page.dom.window, form); await wait(30);
  state = db(store); const pickup = state.pickups[0];
  out.push({step:'owner add pickup', ok: !!pickup, linkedTx: pickup?.transactionId, errors: page.errors});

  // delete transaction should be blocked while pickup exists
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='transactions'));
  await wait(30);
  const delTxBtn = [...d.querySelectorAll('[data-action="delete-transaction"]')][0];
  click(d, delTxBtn); await wait(30);
  out.push({step:'delete tx blocked by pickup', alerts: page.consoleMsgs.filter(m=>m.startsWith('ALERT:')).slice(-1), txStillExists: db(store).transactions.some(t=>t.id===trx.id), errors: page.errors});

  // delete pickup then delete transaction
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='pickups'));
  await wait(30);
  const delPickupBtn = [...d.querySelectorAll('[data-action="delete-pickup"]')][0];
  click(d, delPickupBtn); await wait(30);
  const pickupDeleted = !db(store).pickups.some(p=>p.id===pickup.id);
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='transactions'));
  await wait(30);
  click(d, [...d.querySelectorAll('[data-action="delete-transaction"]')][0]); await wait(30);
  out.push({step:'delete pickup and tx', pickupDeleted, txDeleted: !db(store).transactions.some(t=>t.id===trx.id), errors: page.errors});

  // 7) Add and approve admin user
  // login built-in admin again
  const sessionClearPage = await loadPage('index.html', store); sessionClearPage.dom.window.LaundryStore.clearSession();
  page = await loadPage('index.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'LaundryHarum@gmail.com'); setInput(d, '#password', 'admin123'); submit(page.dom.window, d.querySelector('#loginForm')); await wait(700);
  page = await loadPage('dashboard.html', store); d = page.dom.window.document; await wait(50);
  click(d, [...d.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='users'));
  await wait(30);
  click(d, '[data-action="open-user-form"]'); await wait(30); patchForms(d);
  form = d.querySelector('form[data-form="user-form"]');
  setInput(d, 'input[name="name"]', 'Admin Baru');
  setInput(d, 'input[name="email"]', 'adminbaru@example.com');
  setInput(d, 'input[name="phone"]', '0814444444');
  setInput(d, 'input[name="password"]', 'AdminBaru1!');
  submit(page.dom.window, form); await wait(30);
  state = db(store); const newAdmin = state.users.find(u=>u.email==='adminbaru@example.com');
  out.push({step:'add admin user', ok: !!newAdmin, status:newAdmin?.status, errors: page.errors});
  const approveAdminBtn = [...d.querySelectorAll('[data-action="approve-user"]')].find(el => el.closest('tr')?.textContent.includes('adminbaru@example.com'));
  click(d, approveAdminBtn); await wait(30);
  state = db(store);
  out.push({step:'approve admin user', status: state.users.find(u=>u.email==='adminbaru@example.com')?.status, errors: page.errors});

  // 8) New admin login works
  const clearSessionPage = await loadPage('index.html', store); clearSessionPage.dom.window.LaundryStore.clearSession();
  page = await loadPage('index.html', store); d = page.dom.window.document;
  setInput(d, '#email', 'adminbaru@example.com'); setInput(d, '#password', 'AdminBaru1!'); submit(page.dom.window, d.querySelector('#loginForm')); await wait(700);
  out.push({step:'new admin login', feedback: d.querySelector('#loginFeedback').textContent.trim(), session: JSON.parse(store['laundryhub_session_v1']).userId, errors: page.errors});

  // 9) Tracking page loads
  page = await loadPage('tracking.html', store);
  out.push({step:'tracking page', text: page.dom.window.document.body.textContent.replace(/\s+/g,' ').trim().slice(0,120), errors: page.errors});

  console.log(JSON.stringify(out, null, 2));
})();
