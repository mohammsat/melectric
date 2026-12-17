// M.Electric V16 Features Injector
document.addEventListener('DOMContentLoaded', function() {
  // 1. Add Profile meter option
  const contractSelect = document.getElementById('p-contract-mode');
  if (contractSelect && !contractSelect.querySelector('option[value="profile"]')) {
    const opt = document.createElement('option');
    opt.value = 'profile';
    opt.textContent = 'حسب البروفايل (عدد الأمتار × سعر المتر)';
    contractSelect.appendChild(opt);
  }

  // 2. Add profile fields in project form
  const pointsFields = document.getElementById('points-fields');
  if (pointsFields && !document.getElementById('profile-fields')) {
    const profileDiv = document.createElement('div');
    profileDiv.id = 'profile-fields';
    profileDiv.className = 'row hidden';
    profileDiv.innerHTML = '<div><label>عدد الأمتار</label><input id="p-meter-count" type="number" min="0.1" step="0.1"></div><div><label>سعر المتر *</label><input id="p-meter-price" type="number" min="0" step="any"></div>';
    pointsFields.parentNode.insertBefore(profileDiv, pointsFields.nextSibling);
  }

  // 3. Add labor wages button to projects
  const observer = new MutationObserver(function(mutations) {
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
          actionsDiv.insertBefore(laborBtn, actionsDiv.querySelector('[data-act="stmt"]'));
        }
      }
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });

  function openLaborDialog(cid, pid) {
    if (typeof customers === 'undefined') return;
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
