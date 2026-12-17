// EduManage — Auth interface interactions
(function () {
  'use strict';

  // ---------- Theme toggle (persisted) ----------
  var root = document.documentElement;
  var saved = localStorage.getItem('iems-theme');
  if (saved) root.setAttribute('data-theme', saved);
  else if (window.matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark');

  var toggle = document.getElementById('themeToggle');
  if (toggle) {
    var syncIcon = function () {
      toggle.innerHTML = root.getAttribute('data-theme') === 'dark'
        ? '<i class="bi bi-sun-fill"></i>'
        : '<i class="bi bi-moon-stars-fill"></i>';
    };
    syncIcon();
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.classList.add('theme-switching');
      root.setAttribute('data-theme', next);
      localStorage.setItem('iems-theme', next);
      syncIcon();
      setTimeout(function () { root.classList.remove('theme-switching'); }, 400);
    });
  }

  // ---------- Password visibility toggles ----------
  document.querySelectorAll('.pw-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = btn.closest('.input-wrap').querySelector('input');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = show ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  // ---------- Password strength meter ----------
  function scorePassword(pw) {
    if (!pw) return 0;
    var score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    return Math.min(score, 4);
  }
  var labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  document.querySelectorAll('input[data-pw-meter]').forEach(function (input) {
    var meter = document.getElementById(input.dataset.pwMeter);
    if (!meter) return;
    input.addEventListener('input', function () {
      var s = scorePassword(input.value);
      meter.dataset.score = s;
      meter.querySelector('.pw-label').textContent = s ? 'Strength: ' + labels[s] : '';
    });
  });

  // ---------- Login / Sign Up tabs ----------
  var tabsWrap = document.getElementById('authTabs');
  if (tabsWrap) {
    var tabs = tabsWrap.querySelectorAll('.auth-tab');
    var panes = document.querySelectorAll('.auth-pane');

    function activate(name) {
      tabs.forEach(function (t) { t.classList.toggle('active', t.dataset.tab === name); });
      tabsWrap.classList.toggle('signup', name === 'signup');
      panes.forEach(function (p) {
        var isTarget = p.dataset.pane === name;
        if (isTarget && !p.classList.contains('active')) {
          p.classList.remove('leaving');
          p.classList.add('active');
        } else if (!isTarget && p.classList.contains('active')) {
          p.classList.add('leaving');
          setTimeout(function () { p.classList.remove('active', 'leaving'); }, 200);
        }
      });
      var url = new URL(location.href);
      if (name === 'signup') url.searchParams.set('tab', 'signup');
      else url.searchParams.delete('tab');
      history.replaceState(null, '', url);
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { activate(t.dataset.tab); });
    });

    // Honor ?tab=signup and #signup deep links
    var params = new URLSearchParams(location.search);
    if (params.get('tab') === 'signup' || location.hash === '#signup') activate('signup');
  }

  // ---------- Client-side validation ----------
  function setError(input, msg) {
    var group = input.closest('.form-group');
    var err = group && group.querySelector('.field-error');
    var wrap = input.closest('.input-wrap');
    if (wrap) wrap.classList.toggle('invalid', !!msg);
    if (err) {
      err.innerHTML = msg ? '<i class="bi bi-exclamation-circle"></i> ' + msg : '';
      err.classList.toggle('show', !!msg);
    }
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  function validateField(input) {
    var v = input.value.trim();
    var name = input.name;
    if (input.required && !v) return setError(input, 'This field is required');
    if (name === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
      return setError(input, 'Enter a valid email address');
    if ((name === 'password' || name === 'confirmPassword' || name === 'newPassword') && v && v.length < 8)
      return setError(input, 'Password must be at least 8 characters');
    if (name === 'confirmPassword' && v) {
      var form = input.closest('form');
      var pw = form && form.querySelector('input[name="password"]');
      if (pw && v !== pw.value) return setError(input, 'Passwords do not match');
    }
    if (name === 'terms' && !input.checked) return setError(input, 'Please accept the Terms and Conditions');
    return setError(input, '');
  }

  document.querySelectorAll('.auth-card form[data-validate]').forEach(function (form) {
    form.querySelectorAll('input, select').forEach(function (input) {
      input.addEventListener('blur', function () { validateField(input); });
      input.addEventListener('input', function () {
        if (input.closest('.input-wrap') && input.closest('.input-wrap').classList.contains('invalid'))
          validateField(input);
      });
    });
    form.addEventListener('submit', function (e) {
      var valid = true;
      form.querySelectorAll('input[required], input[name="confirmPassword"], input[name="terms"]').forEach(function (input) {
        if (!validateField(input)) valid = false;
      });
      if (!valid) {
        e.preventDefault();
        var firstBad = form.querySelector('.input-wrap.invalid input, .field-error.show');
        if (firstBad) firstBad.focus();
        return;
      }
      // Loading state
      var btn = form.querySelector('.btn-auth');
      if (btn && !btn.disabled) {
        btn.disabled = true;
        btn.dataset.original = btn.innerHTML;
        btn.innerHTML = '<span class="spinner-border"></span> Please wait…';
      }
    });
  });

  // ---------- Social buttons: informational only (OAuth not configured) ----------
  document.querySelectorAll('.social-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.auth-card');
      var existing = card.querySelector('.social-note');
      if (existing) existing.remove();
      var note = document.createElement('div');
      note.className = 'auth-alert alert alert-info social-note';
      note.innerHTML = '<i class="bi bi-info-circle me-1"></i> Social sign-in is not configured for this deployment. Please use email and password.';
      var tabs = card.querySelector('.auth-tabs');
      tabs.parentNode.insertBefore(note, tabs.nextSibling);
      note.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });
})();
