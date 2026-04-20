// AdLinkFly - Main JS

document.addEventListener('DOMContentLoaded', function () {

  // ── Sidebar Toggle ──────────────────────────────
  const toggleBtn = document.getElementById('sidebarToggle');
  const sidebar = document.querySelector('.main-sidebar');
  const wrapper = document.querySelector('.content-wrapper');

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', function () {
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle('open');
      } else {
        sidebar.classList.toggle('collapsed');
        if (wrapper) wrapper.classList.toggle('expanded');
      }
    });
  }

  // ── Submenus ─────────────────────────────────────
  document.querySelectorAll('.sidebar-menu .has-submenu > a').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      const parent = this.parentElement;
      const isOpen = parent.classList.contains('open');

      // Close others
      document.querySelectorAll('.sidebar-menu .has-submenu').forEach(function (li) {
        li.classList.remove('open');
      });

      if (!isOpen) parent.classList.add('open');
    });
  });

  // Auto-open active submenu
  document.querySelectorAll('.sidebar-menu .has-submenu.open').forEach(function (el) {
    // already handled by server-side class
  });

  // ── Copy to Clipboard ────────────────────────────
  const copyFeedback = document.createElement('div');
  copyFeedback.className = 'copy-feedback';
  copyFeedback.textContent = '✓ Copied to clipboard!';
  document.body.appendChild(copyFeedback);

  function showCopyFeedback() {
    copyFeedback.classList.add('show');
    setTimeout(() => copyFeedback.classList.remove('show'), 2000);
  }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const text = this.getAttribute('data-copy');
      const targetSel = this.getAttribute('data-copy-target');

      let toCopy = text;
      if (targetSel) {
        const el = document.querySelector(targetSel);
        if (el) toCopy = el.value || el.textContent;
      }

      if (toCopy) {
        navigator.clipboard.writeText(toCopy).then(() => {
          showCopyFeedback();
          const originalHTML = this.innerHTML;
          this.innerHTML = '<i class="fas fa-check"></i> Copied!';
          setTimeout(() => { this.innerHTML = originalHTML; }, 2000);
        }).catch(() => {
          // fallback
          const ta = document.createElement('textarea');
          ta.value = toCopy;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          showCopyFeedback();
        });
      }
    });
  });

  // ── Auto-dismiss alerts ──────────────────────────
  document.querySelectorAll('.alert').forEach(function (alert) {
    setTimeout(function () {
      const bsAlert = new bootstrap.Alert(alert);
      if (bsAlert) bsAlert.close();
    }, 5000);
  });

  // ── Sidebar overlay close on mobile ─────────────
  document.addEventListener('click', function (e) {
    if (window.innerWidth <= 768 && sidebar && sidebar.classList.contains('open')) {
      if (!sidebar.contains(e.target) && e.target !== toggleBtn) {
        sidebar.classList.remove('open');
      }
    }
  });

});
