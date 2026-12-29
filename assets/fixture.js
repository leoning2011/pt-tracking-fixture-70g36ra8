(() => {
  'use strict';
  const sid = '70g36ra8';
  const page = document.body.dataset.consent;
  const key = 'pte-fixture-' + sid + '-' + page;
  const output = document.querySelector('#fixture-status');
  const display = text => { if (output) output.textContent = text; };
  const rawRun = new URLSearchParams(location.search).get('run') || '';
  const run = /^[a-zA-Z0-9_-]{1,40}$/.test(rawRun) ? rawRun : '';
  let choice = page ? 'unset' : 'granted';
  if (page) {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved === 'granted' || saved === 'denied') choice = saved;
    } catch { /* 页面内仍可选择，刷新后默认未选。 */ }
  }

  function updateLinks() {
    document.querySelectorAll('a[data-run]').forEach(link => {
      const target = new URL(link.href);
      if (run) target.searchParams.set('run', run);
      if (link.hasAttribute('data-cross-consent')) target.searchParams.set('fixture_consent', choice);
      link.href = target.href;
    });
  }

  function showConsent() {
    updateLinks();
    if (choice !== 'granted') {
      display(choice === 'denied' ? '已拒绝。本页不加载统计代码。' : '未选择。本页尚未加载统计代码。');
      return;
    }
    if (document.querySelector('script[data-fixture-sdk]')) return;
    display('已接受，正在加载统计代码。');
    const script = document.createElement('script');
    script.src = 'https://devjs.ptengine.com/70g36ra8.js';
    script.dataset.fixtureSdk = '';
    script.addEventListener('error', () => display('统计代码加载失败，请检查网络。'));
    script.addEventListener('load', () => {
      if (!window.ptengine?.__sids?.includes(sid)) display('脚本已加载，尚未确认初始化。');
      else display('当前档案 SDK 已就绪。');
    });
    document.head.append(script);
  }

  function choose(next) {
    const reset = choice === 'granted' && next !== 'granted';
    choice = next;
    try {
      if (next === 'unset') sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, next);
    } catch { /* 未开放存储时不保持选择。 */ }
    if (reset) location.reload();
    else showConsent();
  }

  function manualEvent() {
    if (choice !== 'granted') return display('未同意统计，未调用 SDK。');
    const sdk = window.ptengine;
    if (!sdk?.__sids?.includes(sid) || typeof sdk.track !== 'function') {
      return display('当前档案 SDK 尚未就绪，未调用。');
    }
    const marker = run || 'manual';
    sdk.track('pte_fixture_manual_click_70g36ra8', { fixture_run: marker, fixture_control: 'manual-event' }, { sid });
    display('已调用一次手动事件。请在报表核对本次标记 ' + marker + '。');
  }

  const actions = {
    grant: () => choose('granted'),
    deny: () => choose('denied'),
    unset: () => choose('unset'),
    auto: () => display('样品已加入测试购物袋。此按钮仅用于可视化规则。'),
    control: () => display('已点击对照按钮，未调用手动事件。'),
    manual: manualEvent
  };
  document.querySelectorAll('button[data-action]').forEach(button => {
    button.addEventListener('click', actions[button.dataset.action]);
  });
  if (page) {
    document.addEventListener('ptReady', () => {
      if (choice === 'granted' && window.ptengine?.__sids?.includes(sid)) display('当前档案 SDK 已就绪。');
    });
    showConsent();
  } else updateLinks();
})();
