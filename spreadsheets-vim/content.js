(() => {
  let mode = 'NORMAL'; // 'NORMAL' or 'INSERT'

  const indicator = document.createElement('div');
  Object.assign(indicator.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    padding: '6px 12px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: '14px',
    color: '#fff',
    backgroundColor: '#2e7d32',
    zIndex: '999999',
    pointerEvents: 'none',
    boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
  });
  document.body.appendChild(indicator);

  function setMode(newMode) {
    mode = newMode;
    indicator.textContent = `-- ${mode} --`;
    indicator.style.backgroundColor = mode === 'NORMAL' ? '#2e7d32' : '#1565c0';
  }
  setMode('NORMAL');

  function sendKey(key, code, keyCode, opts = {}) {
    const target = document.activeElement || document.body;
    const eventInit = {
      key,
      code,
      keyCode,
      which: keyCode,
      bubbles: true,
      cancelable: true,
      ...opts
    };
    target.dispatchEvent(new KeyboardEvent('keydown', eventInit));
    target.dispatchEvent(new KeyboardEvent('keyup', eventInit));
  }

  window.addEventListener('keydown', (e) => {
    if (!e.isTrusted) return;

    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.code === 'Escape') setMode('NORMAL');
      return;
    }

    // --- INSERT モード ---
    if (mode === 'INSERT') {
      if (e.code === 'Escape' || (e.ctrlKey && e.code === 'BracketLeft')) {
        setMode('NORMAL');
      } else if (e.code === 'Enter' && !e.isComposing) {
        // IME変換確定のEnterではノーマルモードに戻らないようにする
        setMode('NORMAL');
      }
      return;
    }

    // --- NORMAL モード ---
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    // e.key ではなく物理キーの e.code で判定する
    switch (e.code) {
      case 'KeyH':
        e.preventDefault();
        e.stopPropagation();
        sendKey('ArrowLeft', 'ArrowLeft', 37);
        break;
      case 'KeyJ':
        e.preventDefault();
        e.stopPropagation();
        sendKey('ArrowDown', 'ArrowDown', 40);
        break;
      case 'KeyK':
        e.preventDefault();
        e.stopPropagation();
        sendKey('ArrowUp', 'ArrowUp', 38);
        break;
      case 'KeyL':
        e.preventDefault();
        e.stopPropagation();
        sendKey('ArrowRight', 'ArrowRight', 39);
        break;

      case 'KeyI':
        e.preventDefault();
        e.stopPropagation();
        setMode('INSERT');
        sendKey('F2', 'F2', 113);
        break;

      case 'KeyD':
      case 'KeyX':
        e.preventDefault();
        e.stopPropagation();
        sendKey('Delete', 'Delete', 46);
        break;

      case 'KeyU':
        e.preventDefault();
        e.stopPropagation();
        sendKey('z', 'KeyZ', 90, { ctrlKey: true });
        break;

      case 'KeyG':
        if (e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          sendKey('ArrowDown', 'ArrowDown', 40, { ctrlKey: true });
        }
        break;
    }
  }, true);
})();
