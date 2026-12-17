// M.Electric V16 - قسم البروفايل المستقل + أجور العمال
document.addEventListener('DOMContentLoaded', function() {

  // 1. إزالة خيار البروفايل من القائمة إذا كان موجوداً من نسخة سابقة
  const contractSelect = document.getElementById('p-contract-mode');
  if (contractSelect) {
    const profileOpt = contractSelect.querySelector('option[value="profile"]');
    if (profileOpt) profileOpt.remove();
  }

  // 2. إضافة قسم البروفايل المستقل بعد قسم النقاط
  const pointsFields = document.getElementById('points-fields');
  if (pointsFields && !document.getElementById('profile-section')) {
    const profileSection = document.createElement('div');
    profileSection.id = 'profile-section';
    profileSection.style.cssText = 'margin-top:10px; padding:12px; border:1px solid var(--line); border-radius:12px; background:var(--field)';
    profileSection.innerHTML = `
      <div style="font-weight:bold;margin-bottom:8px;color:var(--h3-color)">📏 حساب البروفايل (اختياري)</div>
      <div class="row">
        <div><label>عدد الأمتار</label><input id="p-meter-count" type="number" min="0" step="0.1" placeholder="اختياري"></div>
        <div><label>سعر المتر</label><input id="p-meter-price" type="number" min="0" step="any" placeholder="سعر المتر"></div>
      </div>
      <div class="muted" id="p-meter-total" style="margin-top:6px">مجموع البروفايل: 0</div>
    `;
    pointsFields.parentNode.insertBefore(profileSection, pointsFields.nextSibling);
  }

  // 3. حساب المجموع تلقائياً (نقاط + بروفايل)
  function calculateTotal() {
    const mode = document.getElementById('p-contract-mode')?.value || 'points';
    const amountInput = document.getElementById('p-amount');
    
    const mCount = parseFloat(document.getElementById('p-meter-count')?.value) || 0;
    const mPrice = parseFloat(document.getElementById('p-meter-price')?.value) || 0;
    const profileTotal = mCount * mPrice;

    const totalEl = document.getElementById('p-meter-total');
    if (totalEl) {
      totalEl.textContent = 'مجموع البروفايل: ' + profileTotal.toLocaleString('en-US') + ' د.ع';
    }

    if (mode === 'points') {
      const count = parseFloat(document.getElementById('p-point-count')?.value) || 0;
      const price = parseFloat(document.getElementById('p-point-price')?.value) || 0;
      const pointsTotal = count * price;
      const total = pointsTotal + profileTotal;
      if (amountInput) {
        amountInput.readOnly = true;
        amountInput.value = total > 0 ? total : '';
      }
      if (totalEl && pointsTotal > 0) {
        totalEl.textContent += ' | مجموع النقاط: ' + pointsTotal.toLocaleString('en-US') + ' د.ع';
      }
    } else if (mode === 'fixed') {
      if (amountInput) {
        amountInput.readOnly = false;
        if (profileTotal > 0 && amountInput.value) {
          const base = parseFloat(amountInput.value) - profileTotal;
          if (!isNaN(base) && base > 0) amountInput.value = base + profileTotal;
        }
      }
    }
  }

  document.addEventListener('input', function(e) {
    const ids = ['p-point-count','p-point-price','p-meter-count','p-meter-price'];
    if (ids.includes(e.target.id)) calculateTotal();
  });
  if (contractSelect) contractSelect.addEventListener('change', calculateTotal);

  // 4. زر أجور عمال لكل مشروع
  const observer = new MutationObserver(function() {
    document.querySelectorAll('.project .actions').forEach(function(actionsDiv) {
      if (!actionsDiv.querySelector('[data-act="labor"]')) {
        const cid = actionsDiv.getAttribute('data-cid');
        const pid = actionsDiv.getAttribute('data-pid');
        if (cid && pid) {
          const laborBtn = document.createElement('button');
          laborBtn.className = 'secondary';
          laborBtn.setAttribute('data-act', 'labor');
          laborBtn.textContent = '👷‍♂️ أجور عمال';
          laborBtn.onclick = function() { openLaborDialog(cid, pid); };
          const stmtBtn = actionsDiv.querySelector('[data-act="stmt"]');
          if (stmtBtn) actionsDiv.insertBefore(laborBtn, stmtBtn);
          else actionsDiv.appendChild(laborBtn);
        }
      }
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // دالة أجور العمال
  function openLaborDialog(cid, pid) {
    const c = customers.find(x => x.id === cid);
    const p = c && c.projects && c.projects.find(x => x.id === pid);
    if (!p) return;

    const html = `
      <div class="dialog-field"><label>اسم العامل *</label><input id="lw-name" placeholder="مثال: أبو علي"></div>
      <div class="row">
        <div class="dialog-field"><label>عدد الأيام *</label><input id="lw-days" type="number" min="0.5" step="0.5" value="1"></div>
        <div class="dialog-field"><label>أجر اليوم *</label><input id="lw-rate" type="number" min="0" step="any" value="30000"></div>
      </div>
      <div class="muted" id="lw-total" style="margin-top:8px;font-weight:bold"></div>
    `;
    showAppDialog('👷‍♂️ أجور العمال - ' + p.name, html, [
      { label: 'حفظ', className: 'primary', onClick: function() {
        const name = document.getElementById('lw-name').value.trim();
        const days = parseFloat(document.getElementById('lw-days').value) || 0;
        const rate = parseFloat(document.getElementById('lw-rate').value) || 0;
        if (!name) { toast('أدخل اسم العامل'); return; }
        if (days <= 0) { toast('أدخل عدد الأيام'); return; }
        if (rate <= 0) { toast('أدخل أجر اليوم'); return; }
        const total = days * rate;
        if (!Array.isArray(p.expenses)) p.expenses = [];
        p.expenses.push({
          id: 'exp_' + Date.now(),
          kind: 'أجور عمال',
          amount: total,
          note: name + ' (' + days + ' يوم × ' + rate.toLocaleString() + ')',
          date: new Date().toISOString().slice(0, 10),
          updatedAt: Date.now()
        });
        p.updatedAt = Date.now();
        c.updatedAt = Date.now();
        localStorage.setItem('melectric_projects_finance_v3', JSON.stringify(customers));
        closeAppDialog();
        if (typeof render === 'function') render();
        toast('تم تسجيل أجور العامل');
      }},
      { label: 'إلغاء', className: 'secondary', onClick: function() { closeAppDialog(); } }
    ]);

    setTimeout(function() {
      const updateTotal = function() {
        const d = parseFloat(document.getElementById('lw-days').value) || 0;
        const r = parseFloat(document.getElementById('lw-rate').value) || 0;
        document.getElementById('lw-total').textContent = 'المجموع: ' + (d * r).toLocaleString() + ' ' + (p.currency === 'USD' ? '$' : 'د.ع');
      };
      document.getElementById('lw-days').addEventListener('input', updateTotal);
      document.getElementById('lw-rate').addEventListener('input', updateTotal);
      updateTotal();
    }, 100);
  }
});
