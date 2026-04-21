const {JSDOM, VirtualConsole} = require('/tmp/node_modules/jsdom');
const path = require('path');

async function wait(ms=50){return new Promise(r=>setTimeout(r,ms));}
function patchForms(doc) {
  doc.querySelectorAll('form').forEach((form)=>{
    form.querySelectorAll('input, select, textarea, button').forEach((el)=>{
      const name = el.getAttribute('name');
      const id = el.getAttribute('id');
      if (name && !(name in form)) {
        Object.defineProperty(form, name, { configurable:true, writable:true, value: el });
      }
      if (id && !(id in form)) {
        Object.defineProperty(form, id, { configurable:true, writable:true, value: el });
      }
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

async function run() {
  const sharedStorage = {};
  const results = [];

  let page = await loadPage('index.html', sharedStorage);
  const loginDoc = page.dom.window.document;
  results.push({step:'load login', errors: page.errors.slice(), href: page.dom.window.location.href});
  setInput(loginDoc, '#email', 'LaundryHarum@gmail.com');
  setInput(loginDoc, '#password', 'admin123');
  loginDoc.querySelector('#loginForm').dispatchEvent(new page.dom.window.Event('submit', {bubbles:true, cancelable:true}));
  await wait(700);
  results.push({step:'login admin', sessionExists: !!sharedStorage['laundryhub_session_v1'], dbExists: !!sharedStorage['laundryhub_db_v1'], feedback: loginDoc.querySelector('#loginFeedback').textContent.trim(), href: page.dom.window.location.href, errors: page.errors.slice(), consoleMsgs: page.consoleMsgs});

  page = await loadPage('dashboard.html', sharedStorage);
  const dashDoc = page.dom.window.document;
  await wait(50);
  results.push({step:'load dashboard', errors: page.errors.slice(), title: dashDoc.querySelector('#pageTitle')?.textContent, navCount: dashDoc.querySelectorAll('.nav-btn').length, appViewLen: dashDoc.querySelector('#appView')?.textContent.length});

  const addTxBtn = [...dashDoc.querySelectorAll('[data-action="open-transaction-form"]')][0];
  addTxBtn.click();
  await wait(20);
  patchForms(dashDoc);
  const txForm = dashDoc.querySelector('form[data-form="transaction-form"]');
  results.push({step:'open tx modal', hasForm: !!txForm, errors: page.errors.slice(), serviceCount: dashDoc.querySelectorAll('.service-check').length});
  if (txForm) {
    setInput(dashDoc, 'input[name="customerName"]', 'Budi');
    setInput(dashDoc, 'input[name="customerPhone"]', '0812345678');
    setInput(dashDoc, '#txWeight', '2');
    const checks = dashDoc.querySelectorAll('.service-check');
    if (checks[0]) {
      checks[0].checked = true;
      checks[0].dispatchEvent(new page.dom.window.Event('change',{bubbles:true}));
    }
    txForm.dispatchEvent(new page.dom.window.Event('submit',{bubbles:true,cancelable:true}));
    await wait(20);
    results.push({step:'submit tx', txCount: JSON.parse(sharedStorage['laundryhub_db_v1']).transactions.length, errors: page.errors.slice(), consoleMsgs: page.consoleMsgs.slice()});
  }

  const txRowBtn = [...dashDoc.querySelectorAll('[data-action="view-transaction"]')][0];
  if (txRowBtn) {
    txRowBtn.click();
    await wait(20);
    results.push({step:'open tx detail', hasInvoice: !!dashDoc.querySelector('.invoice-card'), errors: page.errors.slice()});
    const closeBtn = dashDoc.querySelector('.modal [data-action="close-modal"]');
    if (closeBtn) closeBtn.click();
    await wait(20);
  }

  const pickupNav = [...dashDoc.querySelectorAll('[data-action="set-view"]')].find(el=>el.dataset.view==='pickups');
  if (pickupNav) pickupNav.click();
  await wait(20);
  const addPickupBtn = [...dashDoc.querySelectorAll('[data-action="open-pickup-form"]')][0];
  if (addPickupBtn) {
    addPickupBtn.click();
    await wait(20);
    patchForms(dashDoc);
    const pickupForm = dashDoc.querySelector('form[data-form="pickup-form"]');
    results.push({step:'open pickup', hasForm: !!pickupForm, txOptions: dashDoc.querySelectorAll('select[name="transactionId"] option').length, errors: page.errors.slice()});
    if (pickupForm) {
      setInput(dashDoc, 'input[name="customerName"]', 'Budi');
      setInput(dashDoc, 'input[name="customerPhone"]', '0812345678');
      setInput(dashDoc, 'textarea[name="address"]', 'Jl. Mawar');
      const txSelect = pickupForm.querySelector('select[name="transactionId"]');
      if (txSelect.options[1]) {
        txSelect.value = txSelect.options[1].value;
        txSelect.dispatchEvent(new page.dom.window.Event('change',{bubbles:true}));
      }
      pickupForm.dispatchEvent(new page.dom.window.Event('submit',{bubbles:true,cancelable:true}));
      await wait(20);
      results.push({step:'submit pickup', pickupCount: JSON.parse(sharedStorage['laundryhub_db_v1']).pickups.length, errors: page.errors.slice(), consoleMsgs: page.consoleMsgs.slice()});
    }
  }

  console.log(JSON.stringify(results, null, 2));
}
run().catch(err=>{console.error(err); process.exit(1);});
