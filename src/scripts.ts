import { ExtensionItem } from './store';

export function buildInjectedScript(opts: {
  forceDark: boolean;
  bgAudio: boolean;
  extensions: ExtensionItem[];
  trackPasswords?: boolean;
}) {
  const activeExtCode = opts.extensions
    .filter((e) => e.enabled)
    .map((e) => `try { ${e.code} } catch (err) {}`)
    .join('\n');

  return `
    (function() {
      try {
        ${opts.bgAudio ? `
          Object.defineProperty(document, 'hidden', { get: () => false });
          Object.defineProperty(document, 'visibilityState', { get: () => 'visible' });
          window.addEventListener('visibilitychange', function(e) { e.stopImmediatePropagation(); }, true);
        ` : ''}

        ${opts.forceDark ? `
          if (!document.getElementById('gf-forcedark')) {
            const dk = document.createElement('style');
            dk.id = 'gf-forcedark';
            dk.innerHTML = 'html { filter: invert(90%) hue-rotate(180deg) !important; background: #111 !important; } img, video, picture, canvas, [style*="background-image"] { filter: invert(100%) hue-rotate(180deg) !important; }';
            (document.head || document.documentElement).appendChild(dk);
          }
        ` : ''}

        ${opts.trackPasswords ? `
          if (!window.__gfPwHooked) {
            window.__gfPwHooked = true;
            document.addEventListener('submit', function(e) {
              try {
                const form = e.target;
                if (!form || !form.querySelectorAll) return;
                const pwInput = form.querySelector('input[type="password"]');
                if (!pwInput || !pwInput.value) return;
                const inputs = Array.from(form.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input:not([type])'));
                const userInput = inputs.find(i => i.value && i.offsetParent !== null) || inputs[0];
                if (userInput && userInput.value && window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'SAVE_PASSWORD',
                    site: location.hostname,
                    login: userInput.value,
                    pass: pwInput.value
                  }));
                }
              } catch (err) {}
            }, true);
          }
        ` : ''}

        if (!window.__gfContextHooked) {
          window.__gfContextHooked = true;
          let pressTimer = null;
          let startX = 0;
          let startY = 0;
          let selDebounce = null;

          // 1. Отслеживаем выделение любого текста (когда зажали палец на тексте)
          document.addEventListener('selectionchange', function() {
            clearTimeout(selDebounce);
            selDebounce = setTimeout(function() {
              try {
                const sel = window.getSelection ? window.getSelection() : null;
                const txt = sel ? sel.toString().trim() : '';
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'TEXT_SELECTED',
                    text: txt.slice(0, 600)
                  }));
                }
              } catch (err) {}
            }, 220);
          });

          // 2. Отслеживаем долгое нажатие на ссылку или картинку
          function triggerLinkOrImg(target, ev) {
            try {
              const linkEl = target && target.closest ? target.closest('a[href]') : null;
              const imgEl = target && target.tagName === 'IMG' ? target : (target && target.closest ? target.closest('img') : null);
              const linkUrl = linkEl ? linkEl.href : '';
              const imgUrl = imgEl ? (imgEl.currentSrc || imgEl.src) : '';

              if ((linkUrl || imgUrl) && window.ReactNativeWebView) {
                if (ev && ev.preventDefault) ev.preventDefault();
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'CONTEXT_MENU',
                  linkUrl: linkUrl,
                  linkText: linkEl ? (linkEl.innerText || '').trim().slice(0, 80) : '',
                  imgUrl: imgUrl
                }));
              }
            } catch (err) {}
          }

          document.addEventListener('contextmenu', function(e) {
            triggerLinkOrImg(e.target, e);
          }, true);

          document.addEventListener('touchstart', function(e) {
            if (!e.touches || e.touches.length !== 1) return;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            const tgt = e.target;
            clearTimeout(pressTimer);
            pressTimer = setTimeout(function() {
              triggerLinkOrImg(tgt, null);
            }, 480);
          }, { passive: true, capture: true });

          document.addEventListener('touchmove', function(e) {
            if (!e.touches || e.touches.length !== 1) return;
            if (Math.abs(e.touches[0].clientX - startX) > 10 || Math.abs(e.touches[0].clientY - startY) > 10) {
              clearTimeout(pressTimer);
            }
          }, { passive: true, capture: true });

          document.addEventListener('touchend', function() {
            clearTimeout(pressTimer);
          }, { passive: true, capture: true });
        }

        ${activeExtCode}
      } catch (e) {}
      true;
    })();
  `;
}

export function buildAutofillScript(login: string, pass: string) {
  const safeLogin = JSON.stringify(login);
  const safePass = JSON.stringify(pass);
  return `
    (function() {
      try {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const pwInput = document.querySelector('input[type="password"]');
        const inputs = Array.from(document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input:not([type])'));
        const userInput = inputs.find(i => i.offsetParent !== null) || inputs[0];
        if (userInput) {
          setter.call(userInput, ${safeLogin});
          userInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (pwInput) {
          setter.call(pwInput, ${safePass});
          pwInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } catch (e) {}
      true;
    })();
  `;
}
