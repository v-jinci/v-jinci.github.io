/*
 * ============================================================
 * 跳转目录「面板读不到标题」· 一键诊断（只读，不改任何东西）
 * ============================================================
 * 用法：
 *   1. 打开写作后台 → 进入那篇文章（正文里能看到「定风波·莫听穿林打叶声」那行）
 *   2. F12 → Console → 粘贴本文件全部内容 → 回车
 *   3. 点弹窗里的「复制报告」发给我
 *
 * 它只读取 DOM：正文里到底有没有 h1-h6、那行字是什么标签、
 * 每个 h 被哪条过滤规则挡掉。复制失败可看 window.__wbJumpTitleDiag
 * ============================================================
 */
(function () {
  'use strict';
  var R = [];
  function p(s) { R.push(s == null ? '' : String(s)); }
  function sec(t) { p(''); p('========== ' + t + ' =========='); }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…[共' + s.length + '字]' : s; }
  function desc(el) {
    if (!el) return '(null)';
    var s = el.tagName ? el.tagName.toLowerCase() : '(node)';
    if (el.className) s += '.' + String(el.className).trim().replace(/\s+/g, '.');
    var a = [];
    ['data-component-name', 'data-lexical-editor', 'contenteditable', 'data-wb-jump', 'data-wb-img', 'id'].forEach(function (k) {
      if (el.hasAttribute && el.hasAttribute(k)) a.push(k + '=' + el.getAttribute(k));
    });
    if (a.length) s += '[' + a.join(' ') + ']';
    return s;
  }
  function chain(el) {
    var out = [], n = el, i = 0;
    while (n && i++ < 9) { out.push(desc(n)); n = n.parentElement; }
    return out.join(' < ');
  }

  p('URL: ' + location.href);
  p('时间: ' + new Date().toISOString());
  p('__WB_JUMP_PICKER_V: ' + (window.__WB_JUMP_PICKER_V || '无'));

  sec('1. 正文编辑器');
  var eds = document.querySelectorAll('[data-lexical-editor]');
  p('[data-lexical-editor] 数量: ' + eds.length);
  for (var e = 0; e < eds.length; e++) {
    p('  #' + e + ' ' + desc(eds[e]) + ' 文本前80: ' + clip(eds[e].innerText, 80));
  }
  var ed = eds[0];
  if (!ed) { p('【找不到正文编辑器，下面全部跳过】'); finish(); return; }

  sec('2. 正文里所有 h1-h6（真标题候选）');
  var hs = ed.querySelectorAll('h1,h2,h3,h4,h5,h6');
  p('数量: ' + hs.length);
  for (var i = 0; i < hs.length; i++) {
    var h = hs[i];
    p('  [' + i + '] ' + h.tagName + ' 文本=' + clip(h.textContent, 60));
    p('      祖先链: ' + chain(h));
    var why = [];
    if (h.closest('.wb-pick-ov,.wb-pick-card,.sui.modal,[role="dialog"],[data-wb-panel],.wb-jump-picker,[data-lexical-editor] label')) why.push('浮层/面板');
    if (h.closest('[data-component-name],[contenteditable="false"],[data-lexical-decorator],[data-wb-img],[data-wb-video],[data-wb-jump],[data-wb-2col],[data-wb-tl],[data-wb-quote2],[data-wb-prog],[data-wb-table],[data-wb-combo],[class*="wb-field"],.wb-pick')) why.push('组件节点v29');
    var t = (h.textContent || '').trim();
    if (/设置文字颜色|设置文字大小|强调这段文字|这是写作后台|写作后台正在加载/.test(t)) why.push('工具文案');
    p('      过滤判定: ' + (why.length ? '被排除(' + why.join('+') + ')' : '✅ 保留为正文标题'));
  }

  sec('3. 那行大字「定风波」到底是什么标签');
  var all = ed.querySelectorAll('*');
  var hit = 0;
  for (var j = 0; j < all.length; j++) {
    var el = all[j];
    var txt = (el.textContent || '').trim();
    if (txt.indexOf('定风波') < 0 || txt.length > 60) continue;
    // 只报最贴近的节点（子节点没有同样文本的）
    var childHas = false;
    for (var c = 0; c < el.children.length; c++) if ((el.children[c].textContent || '').trim().indexOf('定风波') >= 0) childHas = true;
    if (childHas) continue;
    p('  [' + (hit++) + '] ' + desc(el) + ' 文本=' + clip(txt, 60));
    p('      style=' + clip(el.getAttribute && el.getAttribute('style'), 120));
    p('      祖先链: ' + chain(el));
  }
  if (!hit) p('  【没找到含「定风波」的节点 —— 可能没打开那篇文章，或正文内容不同】');

  sec('4. 所有「看起来像标题」的块（h 或 居中/加粗/大字号）');
  var shown = 0;
  for (var k = 0; k < all.length && shown < 30; k++) {
    var b = all[k];
    var tx = (b.textContent || '').trim();
    if (!tx || tx.length > 40) continue;
    var st = (b.getAttribute && b.getAttribute('style')) || '';
    var likeH = /^H[1-6]$/i.test(b.tagName || '');
    var likeVisual = /text-align\s*:\s*center|font-weight\s*:\s*(bold|[6-9]00)|font-size\s*:\s*(1[6-9]|[2-9]\d)px/i.test(st);
    if (!likeH && !likeVisual) continue;
    var kid = false;
    for (var d = 0; d < b.children.length; d++) if ((b.children[d].textContent || '').trim() === tx) kid = true;
    if (kid) continue;
    p('  [' + (shown++) + '] ' + desc(b) + ' ' + (likeH ? 'H标签 ' : '视觉样式 ') + '文本=' + clip(tx, 40) + ' style=' + clip(st, 80));
  }
  if (!shown) p('  【没有】');

  sec('5. 结论');
  var valid = 0;
  for (var q = 0; q < hs.length; q++) {
    var h2 = hs[q];
    if (h2.closest('.wb-pick-ov,.wb-pick-card,.sui.modal,[role="dialog"],[data-wb-panel],.wb-jump-picker,[data-lexical-editor] label')) continue;
    if (h2.closest('[data-component-name],[contenteditable="false"],[data-lexical-decorator],[data-wb-img],[data-wb-video],[data-wb-jump],[data-wb-2col],[data-wb-tl],[data-wb-quote2],[data-wb-prog],[data-wb-table],[data-wb-combo],[class*="wb-field"],.wb-pick')) continue;
    var t2 = (h2.textContent || '').trim();
    if (/设置文字颜色|设置文字大小|强调这段文字|这是写作后台|写作后台正在加载/.test(t2)) continue;
    if (t2) valid++;
  }
  p('严格过滤后可用正文标题数: ' + valid);
  if (valid === 0 && hs.length > 0) p('→ 正文有 h 标签但全被排除：多半是 v29 过滤过严，或这些 h 都在组件里。');
  else if (valid === 0 && hs.length === 0) p('→ 正文根本没有 h1-h6：那行大字不是「标题」样式，面板读不到是正常的。');
  else p('→ 有 ' + valid + ' 个可用标题。若面板仍说读不到，可能是面板脚本没刷新或扫的是另一个编辑器。');

  finish();

  function finish() {
    p('');
    p('（以上为只读诊断，未改动任何内容）');
    window.__wbJumpTitleDiag = R.join('\n');
    var ta = document.createElement('textarea');
    ta.value = window.__wbJumpTitleDiag;
    ta.style.cssText = 'position:fixed;left:8px;top:8px;width:420px;height:300px;z-index:2147483647;font:12px monospace';
    document.body.appendChild(ta);
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:8px;top:316px;z-index:2147483647;background:#fff;border:1px solid #ccc;padding:6px';
    var b1 = document.createElement('button');
    b1.textContent = '复制报告';
    b1.onclick = function () { ta.select(); try { document.execCommand('copy'); b1.textContent = '已复制 ✓'; } catch (e) { b1.textContent = '复制失败，请手动选中'; } };
    var b2 = document.createElement('button');
    b2.textContent = '关闭';
    b2.onclick = function () { ta.remove(); bar.remove(); };
    bar.appendChild(b1); bar.appendChild(b2);
    document.body.appendChild(bar);
    console.log(window.__wbJumpTitleDiag);
  }
})();
