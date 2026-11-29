/*
 * ============================================================
 * 块组件「排版对齐 / 块宽度」预览不生效 · 一键诊断脚本（只读）
 * ============================================================
 * 用法：
 *   1. 打开写作后台，进入那篇有提示卡片/按钮的文章
 *   2. 保持"选了靠左但预览没变"的状态
 *   3. F12 → Console → 粘贴本文件全部内容 → 回车
 *   4. 页面弹出报告窗口 → 点「复制报告」发给我
 *
 * 说明：本脚本只读页面状态，不改文章、不删文件、不清缓存。
 *       报告存在 window.__wbBlockDiagReport，复制失败可在控制台直接看。
 * ============================================================
 */
(async function () {
  'use strict';

  var R = [];
  function p(s) { R.push(s == null ? '' : String(s)); }
  function sec(t) { p(''); p('========== ' + t + ' =========='); }
  function j(v) { try { return JSON.stringify(v); } catch (e) { return String(v); } }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…[共' + s.length + '字符]' : s; }
  function attrsOf(el) {
    var o = {};
    if (!el || !el.attributes) return o;
    for (var i = 0; i < el.attributes.length; i++) o[el.attributes[i].name] = el.attributes[i].value;
    return o;
  }
  function cs(el) { try { return getComputedStyle(el); } catch (e) { return null; } }

  sec('0. 环境');
  p('URL: ' + location.href);
  p('时间: ' + new Date().toISOString());
  p('文档状态: ' + document.readyState);
  p('__WB_BLOCK_LAYOUT_V: ' + (window.__WB_BLOCK_LAYOUT_V || '【无】'));
  p('__wbHtmlErrors: ' + j(window.__wbHtmlErrors || []));

  /* ---------- 1. 字段面板里的「排版对齐/块宽度」控件 ---------- */
  sec('1. 字段面板里「排版对齐 / 块宽度」控件');
  var all = [].slice.call(document.querySelectorAll('select,input,textarea,[role=combobox],[role=radio],button,[role=button]'));
  var hit = 0;
  all.forEach(function (el) {
    var box = el.closest('[class*=field],label,section,div') || el;
    var txt = ((box && box.textContent) || '').slice(0, 140) + ' ' +
      (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('name') || '');
    if (/排版对齐|块宽度/.test(txt)) {
      hit++;
      p('[' + hit + '] <' + el.tagName + '> value=' + j(el.value) +
        ' checked=' + j(el.checked) + ' aria-checked=' + j(el.getAttribute('aria-checked')));
      p('    name=' + j(el.getAttribute('name')) + ' text=' + j((el.textContent || '').trim().slice(0, 60)));
      p('    outerHTML=' + clip(el.outerHTML, 500));
    }
  });
  if (!hit) p('【没找到任何「排版对齐/块宽度」控件 —— 可能字段面板没展开】');

  /* ---------- 2. 正文里各块组件的真实 DOM ---------- */
  sec('2. 正文里各块组件 DOM（关键证据）');
  var SEL = '[data-wb-callout],[data-wb-button],[data-wb-tag],[data-wb-2col],[data-wb-fold],' +
    '[data-wb-jump],[data-wb-tl],[data-wb-video],[data-wb-quote2],[data-wb-prog],' +
    '[data-wb-table],[data-wb-postlink],[data-wb-combo],[data-wb-align]';
  var nodes = [].slice.call(document.querySelectorAll(SEL));
  p('块节点数: ' + nodes.length);
  nodes.forEach(function (n, i) {
    var c = cs(n);
    p('--- [' + i + '] ' + n.tagName + ' class=' + j(n.className));
    p('    attrs=' + j(attrsOf(n)));
    p('    style属性=' + j(n.getAttribute('style')));
    p('    data-wb-bw=' + j(n.getAttribute('data-wb-bw')) + '  data-wb-bf=' + j(n.getAttribute('data-wb-bf')));
    if (c) p('    computed: float=' + c.float + ' width=' + c.width + ' display=' + c.display +
      ' margin=' + c.margin + ' clear=' + c.clear);
    p('    outerHTML=' + clip(n.outerHTML, 600));
  });

  /* ---------- 2b. 临时对照实验：手动写 float 能否生效 ---------- */
  sec('2b. 临时对照实验（手动给块写 float:left，刷新即还原）');
  (function () {
    var t = document.querySelector('[data-wb-callout]') || document.querySelector('[data-wb-button]');
    if (!t) { p('【无块元素可测】'); return; }
    var before = cs(t);
    p('目标: ' + t.tagName + ' class=' + j(t.className));
    p('写入前 computed float=' + (before && before.float) + ' width=' + (before && before.width));
    var savedStyle = t.getAttribute('style') || '';
    try {
      t.style.setProperty('float', 'left', 'important');
      t.style.setProperty('width', '50%', 'important');
    } catch (e) { p('setProperty 失败: ' + e.message); }
    var after = cs(t);
    p('写入后 computed float=' + (after && after.float) + ' width=' + (after && after.width));
    p('写入后 style属性=' + j(t.getAttribute('style')));
    p('结论提示: 若"写入后"仍是 none/原宽 → 有 CSS !important 覆盖；若变成 left/50% 但截图没变 → 看错元素或另有渲染层');
    // 300ms 后再读一次，抓 Svelte 是否把我们的 style 冲掉
    setTimeout(function () {
      var later = cs(t);
      try { console.log('[WB诊断-延迟300ms] float=' + (later && later.float) + ' width=' + (later && later.width) + ' style=' + j(t.getAttribute('style'))); } catch (e) {}
    }, 300);
    // 还原（不影响持久化数据，仅是本次运行的 DOM）
    try { t.setAttribute('style', savedStyle); } catch (e) {}
  })();

  /* ---------- 3. 尝试读取已注册组件定义 ---------- */
  sec('3. 已注册组件定义探索');
  try {
    var cms = window.CMS || {};
    p('CMS 顶层键: ' + j(Object.keys(cms).slice(0, 60)));
    p('__WB_BLOCK_DEFS: ' + (window.__WB_BLOCK_DEFS ? j(Object.keys(window.__WB_BLOCK_DEFS)) : '【无 —— 线上未暴露】'));
  } catch (e) { p('ERR ' + e.message); }

  /* ---------- 4. 关键类 computed 样式 ---------- */
  sec('4. 关键类的 computed 样式');
  ['.wb-callout-hl', '.wb-btn-hl', '.wb-cap-hl'].forEach(function (sel) {
    var el = document.querySelector(sel);
    if (!el) { p(sel + ' 【无元素】'); return; }
    var c = cs(el);
    p(sel + ': float=' + (c && c.float) + ' width=' + (c && c.width) +
      ' display=' + (c && c.display) + ' margin=' + (c && c.margin) + ' clear=' + (c && c.clear));
  });

  /* ---------- 5. iframe ---------- */
  sec('5. iframe（预览可能在 iframe 内）');
  var ifr = [].slice.call(document.querySelectorAll('iframe'));
  p('iframe 数: ' + ifr.length);
  ifr.forEach(function (f, i) { p('[' + i + '] ' + clip(f.src, 160)); });

  var report = R.join('\n');
  window.__wbBlockDiagReport = report;

  /* 弹窗 + 复制按钮 */
  try {
    var old = document.getElementById('wb-block-diag-box');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'wb-block-diag-box';
    box.style.cssText = 'position:fixed;inset:12px;z-index:2147483647;background:#fff;color:#111;padding:12px;' +
      'box-shadow:0 4px 24px #0008;display:flex;flex-direction:column;font:13px/1.5 sans-serif';
    var bar = document.createElement('div');
    bar.style.cssText = 'margin-bottom:8px;flex:0 0 auto';
    var btn = document.createElement('button');
    btn.textContent = '复制报告';
    btn.onclick = function () {
      var ta = document.createElement('textarea');
      ta.value = report;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); btn.textContent = '已复制 ✓'; }
      catch (e) { btn.textContent = '复制失败，请手动选中下方文本'; }
      ta.remove();
    };
    var btn2 = document.createElement('button');
    btn2.textContent = '关闭';
    btn2.style.marginLeft = '8px';
    btn2.onclick = function () { box.remove(); };
    bar.appendChild(btn); bar.appendChild(btn2);
    var ta = document.createElement('textarea');
    ta.value = report;
    ta.readOnly = true;
    ta.style.cssText = 'flex:1;width:100%;font:12px/1.5 monospace';
    box.appendChild(bar); box.appendChild(ta);
    document.body.appendChild(box);
  } catch (e) { console.error('弹窗失败', e); }

  console.log(report);
  return report;
})();
