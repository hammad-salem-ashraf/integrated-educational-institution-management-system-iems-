// ============================================================
// IEMS — Motion & Interaction Layer
// GSAP + AOS + Animate.css + AutoAnimate (all optional-safe)
// ============================================================
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Confirm dialogs ----------
  window.confirmDelete = function (msg) {
    return confirm(msg || 'Are you sure you want to delete this record?');
  };
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.dataset && f.dataset.confirm && !confirm(f.dataset.confirm)) e.preventDefault();
  });

  if (reduceMotion) return; // respect accessibility preference

  document.addEventListener('DOMContentLoaded', function () {

    // ---------- AOS scroll animations ----------
    if (window.AOS) {
      AOS.init({ duration: 500, once: true, offset: 40, easing: 'ease-out-cubic' });
    }

    // ---------- GSAP entrance & counters ----------
    if (window.gsap) {
      // Page content fade/slide-in
      gsap.from('#wrapper main', { opacity: 0, y: 14, duration: .45, ease: 'power2.out' });

      // Stat cards: staggered rise + animated counters
      var cards = document.querySelectorAll('.stat-card');
      if (cards.length) {
        gsap.from(cards, { opacity: 0, y: 18, duration: .5, stagger: .06, ease: 'power2.out', clearProps: 'all' });

        cards.forEach(function (card) {
          var el = card.querySelector('h3, h4, h5');
          if (!el) return;
          var raw = (el.textContent || '').trim();
          var num = parseInt(raw.replace(/[^\d-]/g, ''), 10);
          if (isNaN(num) || raw.indexOf(String(num)) === -1 && raw.replace(/\D/g, '') !== String(Math.abs(num))) return;
          var obj = { v: 0 };
          el.textContent = '0';
          gsap.to(obj, {
            v: num, duration: 1.1, ease: 'power2.out',
            onUpdate: function () {
              el.textContent = String(Math.round(obj.v)) + (raw.indexOf('%') > -1 ? '%' : '');
            }
          });
        });
      }

      // Sidebar nav-link hover micro-motion
      document.querySelectorAll('#sidebar .nav-link').forEach(function (link) {
        link.addEventListener('mouseenter', function () {
          gsap.to(link, { x: 4, duration: .18, ease: 'power2.out' });
        });
        link.addEventListener('mouseleave', function () {
          gsap.to(link, { x: 0, duration: .25, ease: 'power2.out' });
        });
      });
    }

    // ---------- AutoAnimate: smooth table/list updates ----------
    if (window.autoAnimate) {
      document.querySelectorAll('.table tbody, .list-group').forEach(function (el) {
        autoAnimate(el, { duration: 220, easing: 'ease-in-out' });
      });
    }

    // ---------- Bootstrap dropdown show animation ----------
    document.querySelectorAll('.dropdown-menu').forEach(function (menu) {
      menu.addEventListener('show.bs.dropdown', function () {
        gsap && gsap.fromTo(menu, { opacity: 0, y: -6, scale: .98 }, { opacity: 1, y: 0, scale: 1, duration: .18, ease: 'power2.out' });
      });
    });

    // ---------- Tabs: fade between panes ----------
    document.querySelectorAll('[data-bs-toggle="tab"], [data-bs-toggle="pill"]').forEach(function (tab) {
      tab.addEventListener('shown.bs.tab', function () {
        var target = document.querySelector(tab.getAttribute('data-bs-target'));
        if (target && window.gsap) {
          gsap.fromTo(target, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out' });
        }
      });
    });

    // ---------- Modals: subtle dialog entrance ----------
    document.querySelectorAll('.modal').forEach(function (modal) {
      modal.addEventListener('show.bs.modal', function () {
        var dlg = modal.querySelector('.modal-dialog');
        if (dlg && window.gsap) {
          gsap.fromTo(dlg, { opacity: 0, y: 16, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .25, ease: 'back.out(1.4)' });
        }
      });
    });

    // ---------- Button loading state on submit ----------
    document.querySelectorAll('form').forEach(function (form) {
      form.addEventListener('submit', function () {
        var btn = form.querySelector('button[type="submit"], .btn[type="submit"]');
        if (!btn || btn.dataset.loading === '1') return;
        btn.dataset.loading = '1';
        var original = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Please wait…';
        // Safety reset in case navigation is blocked
        setTimeout(function () {
          if (btn.isConnected && btn.dataset.loading === '1' && document.activeElement !== btn) {
            btn.disabled = false;
            btn.innerHTML = original;
            btn.dataset.loading = '';
          }
        }, 8000);
      });
    });

    // ---------- Form validation shake on invalid fields ----------
    document.querySelectorAll('.form-control, .form-select').forEach(function (field) {
      field.addEventListener('invalid', function () {
        if (!window.gsap) return;
        gsap.fromTo(field, { x: 0 }, { x: -5, duration: .06, repeat: 5, yoyo: true, clearProps: 'x' });
        field.classList.add('is-invalid');
      }, true);
    });

    // ---------- Live table filter fade ----------
    document.querySelectorAll('input[data-filter-table]').forEach(function (input) {
      input.addEventListener('input', function () {
        var table = document.querySelector(input.dataset.filterTable);
        if (!table || !window.gsap) return;
        var term = input.value.toLowerCase();
        table.querySelectorAll('tbody tr').forEach(function (row) {
          var show = row.textContent.toLowerCase().indexOf(term) > -1;
          row.style.display = show ? '' : 'none';
        });
        gsap.fromTo(table.querySelectorAll('tbody tr:not([style*="none"])'),
          { opacity: 0 }, { opacity: 1, duration: .25, stagger: .015, clearProps: 'opacity' });
      });
    });

    // ---------- Notification badge pulse ----------
    document.querySelectorAll('.badge').forEach(function (b) {
      if (/^\d+$/.test(b.textContent.trim()) && parseInt(b.textContent) > 0) {
        b.classList.add('badge-pulse');
      }
    });
  });
})();
