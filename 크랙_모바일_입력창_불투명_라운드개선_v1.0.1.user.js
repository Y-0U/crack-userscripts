// ==UserScript==
// @name         크랙 모바일 채팅 입력창 불투명하게
// @namespace    local.crack.composer.opaque
// @version      1.0.1
// @description  iPhone 다크모드 채팅 입력창의 배경을 불투명하게 하고 둥근 모서리를 자연스럽게 맞춥니다. 저장 데이터나 메시지는 변경하지 않습니다.
// @match        https://crack.wrtn.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  const FLAG = 'data-crack-opaque-composer';
  const EDITOR = 'textarea, .tiptap[contenteditable="true"], .ProseMirror[contenteditable="true"]';
  const css = document.createElement('style');
  css.textContent = `
    [${FLAG}="shell"] {
      background: var(--crack-opaque-color, #1c1c1e) !important;
      background-color: var(--crack-opaque-color, #1c1c1e) !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      /* Match the rounded outer composer outline and keep its fill inside. */
      border-radius: 18px !important;
      background-clip: padding-box !important;
      overflow: hidden !important;
    }
    [${FLAG}="editor"] {
      /* The outer shell is fully opaque; do not paint a square atop its corners. */
      background: transparent !important;
      background-color: transparent !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
  `;
  (document.head || document.documentElement).append(css);

  function darkMode() {
    const root = document.documentElement;
    const theme = [root.getAttribute('data-theme'), document.body?.getAttribute('data-theme'),
      root.className, document.body?.className].join(' ').toLowerCase();
    if (/\b(light|theme-light)\b/.test(theme) && !/\b(dark|theme-dark)\b/.test(theme)) return false;
    if (/\b(dark|theme-dark)\b/.test(theme)) return true;
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function eligible(node) {
    return node?.isConnected && !node.closest('[role="dialog"],dialog,[role="menu"],aside,[data-cpi-owned]') &&
      (node.getAttribute('placeholder')?.includes('메시지') || node.matches('[contenteditable="true"]'));
  }

  function findShell(editor) {
    const viewportWidth = document.documentElement.clientWidth || innerWidth;
    let node = editor.parentElement;
    for (let depth = 0; node && depth < 7; depth++, node = node.parentElement) {
      if (node.matches('main,body,html,[role="main"],[role="dialog"]') || node.querySelector('[data-message-group-id]')) break;
      const box = node.getBoundingClientRect();
      if (box.height > 0 && box.height < innerHeight * 0.72 && box.width >= Math.min(180, viewportWidth * .55) &&
          box.width <= viewportWidth + 24 && node.querySelectorAll('button').length >= 2) return node;
    }
    // Fallback: at least the immediate editor frame is opaque.
    return editor.parentElement;
  }

  let scheduled = false;
  function repaint() {
    scheduled = false;
    const color = darkMode() ? '#1c1c1e' : '#ffffff';
    for (const editor of document.querySelectorAll(EDITOR)) {
      if (!eligible(editor)) continue;
      const shell = findShell(editor);
      if (!shell) continue;
      shell.setAttribute(FLAG, 'shell');
      shell.style.setProperty('--crack-opaque-color', color);
      editor.setAttribute(FLAG, 'editor');
      editor.style.setProperty('--crack-opaque-color', color);
    }
    for (const node of document.querySelectorAll(`[${FLAG}]`)) {
      if (!node.isConnected) continue;
      const active = node.getAttribute(FLAG) === 'editor' ? eligible(node) :
        !!node.querySelector(`${EDITOR}[${FLAG}="editor"]`);
      if (!active) {
        node.removeAttribute(FLAG);
        node.style.removeProperty('--crack-opaque-color');
      }
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(repaint); }
  }
  const observer = new MutationObserver(records => {
    if (records.some(record => record.type === 'childList' ||
      (record.type === 'attributes' && record.attributeName !== FLAG))) schedule();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', schedule);
  document.addEventListener('focusin', schedule, true);
  schedule();
})();
