/**
 * вкат.py — Модальные диалоги (замена браузерных alert() и confirm())
 *
 * Публичный API:
 *   window.VkatModals.alert(message, options?)   -> Promise<void>
 *   window.VkatModals.confirm(message, options?) -> Promise<boolean>
 *
 * Клавиатура: Esc закрывает (false), Enter подтверждает (true),
 * Tab зацикливается внутри диалога, после закрытия фокус возвращается на исходный элемент.
 */
(function (window, document) {
  'use strict';

  const queue = [];
  let active = null;
  let bound = false;
  let pendingEnterTarget = null;

  function getEls() {
    if (!document || typeof document.getElementById !== 'function') return null;
    const backdrop = document.getElementById('modal-dialog');
    if (!backdrop) return null;
    return {
      backdrop,
      title: document.getElementById('modal-dialog-title'),
      message: document.getElementById('modal-dialog-message'),
      closeX: document.getElementById('btn-modal-dialog-x'),
      cancelBtn: document.getElementById('btn-modal-dialog-cancel'),
      okBtn: document.getElementById('btn-modal-dialog-ok')
    };
  }

  function getFocusable(els) {
    const list = [];
    if (els.closeX && els.closeX.style.display !== 'none') list.push(els.closeX);
    if (els.cancelBtn && els.cancelBtn.style.display !== 'none') list.push(els.cancelBtn);
    if (els.okBtn && els.okBtn.style.display !== 'none') list.push(els.okBtn);
    return list;
  }

  function onKeyDown(e) {
    if (!active) return;
    const { els } = active;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeActive(false);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      pendingEnterTarget = document.activeElement || els.okBtn;
      return;
    }

    if (e.key === 'Tab') {
      const focusable = getFocusable(els);
      if (focusable.length === 0) return;
      const idx = focusable.indexOf(/** @type {HTMLElement} */ (document.activeElement));
      e.preventDefault();
      e.stopPropagation();
      let nextIdx;
      if (e.shiftKey) {
        nextIdx = idx <= 0 ? focusable.length - 1 : idx - 1;
      } else {
        nextIdx = idx === -1 || idx >= focusable.length - 1 ? 0 : idx + 1;
      }
      focusable[nextIdx].focus();
    }
  }

  function onKeyUp(e) {
    if (!active || e.key !== 'Enter' || !pendingEnterTarget) return;
    const target = pendingEnterTarget;
    pendingEnterTarget = null;
    const { els } = active;
    e.preventDefault();
    e.stopPropagation();
    if (target === els.cancelBtn || target === els.closeX) {
      closeActive(false);
    } else {
      closeActive(true);
    }
  }

  function bindEventsOnce(els) {
    if (bound) return;
    bound = true;

    if (els.okBtn) {
      els.okBtn.addEventListener('click', () => closeActive(true));
    }
    if (els.cancelBtn) {
      els.cancelBtn.addEventListener('click', () => closeActive(false));
    }
    if (els.closeX) {
      els.closeX.addEventListener('click', () => closeActive(false));
    }
    els.backdrop.addEventListener('click', (e) => {
      if (e.target === els.backdrop) closeActive(false);
    });
  }

  function closeActive(confirmed) {
    if (!active) return;
    const current = active;
    active = null;
    pendingEnterTarget = null;

    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('keyup', onKeyUp, true);
    current.els.backdrop.style.display = 'none';

    if (
      current.returnFocusEl &&
      typeof current.returnFocusEl.focus === 'function' &&
      (!document.contains || document.contains(current.returnFocusEl))
    ) {
      current.returnFocusEl.focus();
    }

    current.resolve(current.mode === 'confirm' ? Boolean(confirmed) : undefined);

    if (queue.length > 0) {
      const next = queue.shift();
      showNext(next);
    }
  }

  function showNext(entry) {
    const els = getEls();
    if (!els) {
      entry.resolve(entry.mode === 'confirm' ? false : undefined);
      return;
    }

    bindEventsOnce(els);

    const returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const isConfirm = entry.mode === 'confirm';

    els.backdrop.setAttribute('role', isConfirm ? 'dialog' : 'alertdialog');
    if (els.title) {
      els.title.textContent = entry.title || (isConfirm ? 'Подтверждение' : 'Сообщение');
    }
    if (els.message) {
      els.message.textContent = String(entry.message == null ? '' : entry.message);
    }
    if (els.cancelBtn) {
      els.cancelBtn.style.display = isConfirm ? 'inline-block' : 'none';
      els.cancelBtn.textContent = entry.cancelText || 'Отмена';
    }
    if (els.okBtn) {
      els.okBtn.textContent = entry.okText || (isConfirm ? 'Подтвердить' : 'Понятно');
    }

    active = {
      mode: entry.mode,
      resolve: entry.resolve,
      returnFocusEl,
      els
    };

    pendingEnterTarget = null;
    els.backdrop.style.display = 'flex';
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);

    if (els.okBtn && typeof els.okBtn.focus === 'function') {
      els.okBtn.focus();
    }
  }

  function enqueue(mode, message, options) {
    const opts = options || {};
    return new Promise((resolve) => {
      const entry = {
        mode,
        message,
        title: opts.title,
        okText: opts.okText,
        cancelText: opts.cancelText,
        resolve
      };
      if (active) {
        queue.push(entry);
      } else {
        showNext(entry);
      }
    });
  }

  /**
   * Модальное сообщение (замена window.alert).
   * @param {string} message
   * @param {{ title?: string, okText?: string }} [options]
   * @returns {Promise<void>}
   */
  function showAlert(message, options) {
    return enqueue('alert', message, options);
  }

  /**
   * Модальное подтверждение (замена window.confirm).
   * @param {string} message
   * @param {{ title?: string, okText?: string, cancelText?: string }} [options]
   * @returns {Promise<boolean>}
   */
  function showConfirm(message, options) {
    return enqueue('confirm', message, options);
  }

  const VkatModals = {
    alert: showAlert,
    confirm: showConfirm
  };

  /** @type {any} */ (window).VkatModals = VkatModals;
  window.Vkat.define('modals', VkatModals);
})(window, document);
