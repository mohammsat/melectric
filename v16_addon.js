// إضافة أجور العمال وحساب البروفايل بالمتر - M.Electric V16
(function(){
  window.addLaborWages = function(cid, pid) {
    const c = customers.find(x => x.id === cid);
    const p = c && c.projects && c.projects.find(x => x.id === pid);
    if (!p) return;
    let html = '<div style="margin-bottom:10px">';
    html += '<label>اسم العامل</label><input id="lw-name" placeholder="مثال: أبو علي">';
    html += '<div class="row"><div><label>عدد الأيام</label><input id="lw-days" type="number" min="0.5" step="0.5" value="1"></div>';
    html += '<div><label>أجر اليوم</label><input id="lw-rate" type="number" min="0" step="any" value="30000"></div></div>';
    html += '<div class="muted" id="lw-total" style="margin-top:8px">المجموع: 0</div></div>';
    const updateTotal = () => {
      const days = parseFloat(document.getElementById('lw-days').value) || 0;
      const rate = parseFloat(document.getElementById('lw-rate').value) || 0;
      document.getElementById('lw-total').textContent = 'المجموع: ' + (days * rate).toLocaleString('en-US') + ' ' + (p.currency === 'USD' ? '$' : 'د.ع');
    };
    setTimeout(() => {
      ['lw-days','lw-rate'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updateTotal);
      });
      updateTotal();
    }, 50);
    showAppDialog('👷‍♂️ أجور العمال - ' + p.name, html, [
      { label: 'إضافة', className: 'primary', onClick: () => {
        const name = document.getElementById('lw-name').value.trim();
        const days = parseFloat(document.getElementById('lw-days').value);
        const rate = parseFloat(document.getElementById('lw-rate').value);
        if (!name) { toast('أدخل اسم العامل'); return; }
        if (!days || days <= 0) { toast('أدخل عدد الأيام'); return; }
        if (!rate || rate <= 0) { toast('أدخل أجر اليوم'); return; }
        const total = days * rate;
        if (!Array.isArray(p.expenses)) p.expenses = [];
        p.expenses.push({
          id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
          kind: 'أجور عمال',
          note: name + ' (' + days + ' يوم × ' + rate.toLocaleString() + ')',
          amount: total, date: today(), updatedAt: Date.now()
        });
        p.updatedAt = Date.now(); c.updatedAt = Date.now();
        if (!persist()) return;
        closeAppDialog(); render(); toast('تم إضافة أجور العامل');
      }},
      { label: 'إلغاء', className: 'secondary', onClick: closeAppDialog }
    ]);
  };

  const origProjectCard = window.projectCard;
  window.projectCard = function(p) {
    let card = origProjectCard(p);
    if (!p.deleted) {
      const btn = '<button class="secondary" onclick="addLaborWages(\'' + p.customerId + '\',\'' + p.id + '\')">👷‍♂️ أجور عمال</button>';
      card = card.replace('<button class="secondary" data-act="exp">مصروف</button>', '<button class="secondary" data-act="exp">مصروف</button>' + btn);
    }
    return card;
  };

  const origContractSelect = document.getElementById('p-contract-mode');
  if (origContractSelect) {
    const opt = document.createElement('option');
    opt.value = 'profile';
    opt.textContent = 'حسب البروفايل (عدد الأمتار × سعر المتر)';
    origContractSelect.appendChild(opt);
  }

  const meterFields = document.createElement('div');
  meterFields.id = 'profile-fields';
  meterFields.className = 'row hidden';
  meterFields.innerHTML = '<div><label>عدد الأمتار</label><input id="p-meter-count" type="number" min="0.1" step="0.1"></div>' +
    '<div><label>سعر المتر *</label><input id="p-meter-price" type="number" min="0" step="any"></div>';
  const pointsFields = document.getElementById('points-fields');
  if (pointsFields) pointsFields.parentNode.insertBefore(meterFields, pointsFields.nextSibling);

  const origUpdateContractUI = window.updateContractUI;
  window.updateContractUI = function() {
    const mode = document.getElementById('p-contract-mode').value;
    const byProfile = mode === 'profile';
    document.getElementById('profile-fields').classList.toggle('hidden', !byProfile);
    document.getElementById('p-amount').readOnly = byProfile || mode === 'points';
    if (byProfile) {
      const m = parseFloat(document.getElementById('p-meter-count').value) || 0;
      const price = parseFloat(document.getElementById('p-meter-price').value) || 0;
      document.getElementById('p-amount').value = (m > 0 && price > 0) ? (m * price) : '';
    }
    if (origUpdateContractUI) origUpdateContractUI();
  };

  ['p-meter-count','p-meter-price'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', window.updateContractUI);
  });

  const saveProjectBtn = document.getElementById('save-project');
  if (saveProjectBtn) {
    const origClick = saveProjectBtn.onclick;
    saveProjectBtn.onclick = function() {
      const mode = document.getElementById('p-contract-mode').value;
      if (mode === 'profile') {
        const m = parseFloat(document.getElementById('p-meter-count').value) || 0;
        const price = parseFloat(document.getElementById('p-meter-price').value) || 0;
        if (!m || !price) { toast('أدخل عدد الأمتار وسعر المتر'); return; }
        document.getElementById('p-point-count').value = m;
        document.getElementById('p-point-price').value = price;
        document.getElementById('p-amount').value = m * price;
      }
      origClick();
    };
  }

  const origInvoiceHTML = window.invoiceHTML;
  window.invoiceHTML = function(inv) {
    let html = origInvoiceHTML(inv);
    if (inv.project && inv.project.contractMode === 'profile') {
      const p = inv.project;
      const meterInfo = p.pointCount + ' متر × ' + p.pointPrice + ' = ' + p.amount;
      html = html.replace(/<td>سعر ثابت<\/td>/, '<td>' + meterInfo + '</td>');
    }
    return html;
  };
})();
