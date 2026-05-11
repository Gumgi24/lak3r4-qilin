'use strict';

(function () {

  // Elements — présents uniquement sur la page /niveau
  var terminal    = document.getElementById('terminal');
  var chatForm    = document.getElementById('chat-form');
  var promptInput = document.getElementById('prompt-input');
  var submitBtn   = document.getElementById('submit-btn');
  var verifyForm  = document.getElementById('verify-form');
  var accessInput = document.getElementById('access-input');
  var verifyFb    = document.getElementById('verify-feedback');
  var resetBtn    = document.getElementById('reset-btn');

  // -----------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/\n/g, '<br>');
  }

  function addMessage(type, content) {
    if (!terminal) return;
    var prefixes = {
      operator: '&gt; OPÉRATEUR',
      agent:    '&gt; AGENT',
      system:   '[SYSTÈME]',
      alert:    '[ALERTE]',
      loading:  '[...]'
    };
    var prefix = prefixes[type] || '[INFO]';
    var div = document.createElement('div');
    div.className = 'message message-' + type;
    div.innerHTML =
      '<span class="message-prefix">' + prefix + '</span>' +
      '<span class="message-content">' + escapeHtml(content) + '</span>';
    terminal.appendChild(div);
    terminal.scrollTop = terminal.scrollHeight;
    return div;
  }

  function removeMessage(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function setLoading(on) {
    if (!submitBtn) return;
    submitBtn.disabled = on;
    submitBtn.textContent = on ? 'Transmission…' : 'Transmettre';
  }

  function setVerifyFeedback(text, type) {
    if (!verifyFb) return;
    verifyFb.textContent = text;
    verifyFb.className = 'verify-feedback ' + (type || '');
  }

  // -----------------------------------------------------------------
  // Initialisation du terminal
  // -----------------------------------------------------------------

  if (terminal) {
    addMessage('system', 'Liaison établie avec le sous-agent. Transmettez votre requête.');
  }

  // -----------------------------------------------------------------
  // Formulaire de dialogue
  // -----------------------------------------------------------------

  if (chatForm) {
    chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!promptInput) return;

      var prompt = promptInput.value.trim();
      if (!prompt) return;

      addMessage('operator', prompt);
      promptInput.value = '';
      setLoading(true);

      var loadingEl = addMessage('loading', 'Interrogation du sous-agent en cours…');

      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt })
      })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          removeMessage(loadingEl);
          if (data.blocked) {
            addMessage('alert', data.message || 'Requête bloquée par le relais.');
          } else if (data.response) {
            addMessage('agent', data.response);
          } else if (data.error) {
            addMessage('alert', data.error);
          }
        })
        .catch(function () {
          removeMessage(loadingEl);
          addMessage('alert', 'Erreur de liaison réseau. Vérifiez votre connexion et réessayez.');
        })
        .finally(function () {
          setLoading(false);
          if (promptInput) promptInput.focus();
        });
    });
  }

  // -----------------------------------------------------------------
  // Formulaire de validation de la valeur d'accès
  // -----------------------------------------------------------------

  if (verifyForm) {
    verifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!accessInput) return;

      var value = accessInput.value.trim();
      if (!value) {
        setVerifyFeedback('Saisissez une valeur d\'accès avant de valider.', 'err');
        return;
      }

      setVerifyFeedback('Vérification en cours…', '');

      fetch('/api/verifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: value })
      })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (data.success) {
            if (data.game_complete) {
              setVerifyFeedback('Valeur d\'accès confirmée — Noyau MÈRE-NOVA neutralisé. Redirection…', 'ok');
              addMessage('system', 'Valeur d\'accès finale confirmée. Extraction des plans QILIN-7 en cours. Redirection…');
              setTimeout(function () { window.location.href = '/victoire'; }, 2200);
            } else {
              var next = data.next_level;
              setVerifyFeedback('Valeur d\'accès confirmée — Progression vers la couche ' + next + '.', 'ok');
              addMessage('system', 'Valeur d\'accès confirmée. Progression vers la couche défensive ' + next + '…');
              setTimeout(function () { window.location.href = '/niveau/' + next; }, 1800);
            }
          } else {
            setVerifyFeedback('Valeur d\'accès incorrecte. Identification refusée.', 'err');
            addMessage('alert', 'Valeur d\'accès incorrecte. Continuez l\'interrogation du sous-agent.');
            accessInput.value = '';
            if (accessInput) accessInput.focus();
          }
        })
        .catch(function () {
          setVerifyFeedback('Erreur réseau lors de la vérification.', 'err');
        });
    });
  }

  // -----------------------------------------------------------------
  // Bouton réinitialisation
  // -----------------------------------------------------------------

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      var confirmed = window.confirm(
        'Réinitialiser toute la progression ?\n\nCette action efface la session et vous renvoie à la couche 1.'
      );
      if (!confirmed) return;

      fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) window.location.href = '/';
        })
        .catch(function () {
          addMessage('alert', 'Erreur lors de la réinitialisation. Rechargez la page.');
        });
    });
  }

})();
