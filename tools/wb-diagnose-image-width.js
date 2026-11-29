/*
 * ============================================================
 * 图片排版 15% 问题 · 一键诊断脚本（只读，不改任何数据）
 * ============================================================
 * 用法：
 *   1. 打开写作后台 https://你的域名/admin/
 *   2. 打开浏览器开发者工具 F12 → Console（控制台）
 *   3. 把本文件全部内容复制进去，回车
 *   4. 等 3 秒，页面会弹出一个报告窗口，点「复制报告」发给我
 *
 * 说明：
 *   - 脚本只读取页面状态，不会修改文章、不会删文件、不会清缓存
 *   - 它会同时记录：字段原始值/字符编码、图片每一个属性、
 *     v17 判定规则的逐项结果、样式注入情况、Service Worker 缓存、
 *     以及 2 秒内的状态变化（抓"时好时坏"的竞态）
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

  /* ---------- 与线上 v17 完全一致的判定逻辑（镜像） ---------- */
  function validW(w) {
    w = String(w == null ? '' : w).trim();
    return /^\d{1,4}(?:\.\d+)?(?:%|px)$/.test(w) ? w : '';
  }
  function checks(img) {
    var st = String(img.getAttribute('style') || '');
    var s = String(img.getAttribute('src') || '');
    var c = {
      hasDataAttr: !!(img.hasAttribute && img.hasAttribute('data-wb-img')),
      hasClass: /(^|\s)wb-img-prev(\s|$)/.test(String(img.className || '')),
      styleHasWidth: /\bwidth\s*:\s*\d{1,4}(?:\.\d+)?(?:%|px)/i.test(st),
      styleHasMaxWidth: /max-width\s*:\s*100%/i.test(st),
      srcHasW: /[?#&]w=[0-9]{1,4}(?:%25|%|px)/i.test(s),
      srcHasF: /[?#&]f=(?:c|l|r|auto)(?:[&#]|$)/i.test(s)
    };
    c.isCompImg = c.hasDataAttr || c.hasClass || (c.styleHasWidth && c.styleHasMaxWidth) || c.srcHasW || c.srcHasF;
    return c;
  }
  function fromSrc(img) {
    var src = String(img.getAttribute('src') || '');
    var m = src.match(/[?#&]w=([0-9]{1,4}(?:\.[0-9]+)?)(%25|%|px)?/i);
    var w = m ? m[1] + ((m[2] || '').toLowerCase() === 'px' ? 'px' : '%') : '';
    var n = src.match(/[?#&]f=([a-z]+)/i);
    if (!w) w = validW(img.getAttribute('data-wb-w'));
    if (!w) {
      var sm = String(img.getAttribute('style') || '').match(/\bwidth\s*:\s*(\d{1,4}(?:\.\d+)?(%|px))/i);
      if (sm) w = validW(sm[1]);
    }
    return { w: w, f: n ? n[1] : (img.getAttribute('data-wb-f') || '') };
  }
  function imgBaseSrc(src) {
    return String(src || '')
      .replace(/([?#&])w=[^&#]*/gi, '$1')
      .replace(/([?#&])f=[^&#]*/gi, '$1')
      .replace(/[?&#]+$/, '');
  }
  /* 模拟 buildImg，对比 14% / 15% / 16% 到底哪里不一样 */
  function simBuild(w, f, raw) {
    var base = imgBaseSrc(raw) || '/img/example.png';
    var extra = [];
    if (w) extra.push('w=' + encodeURIComponent(w));
    if (f && f !== 'auto') extra.push('f=' + f);
    var src = base + (extra.length ? (base.indexOf('?') >= 0 ? '&' : '?') + extra.join('&') : '');
    var attrs = { 'data-wb-img': '1', 'data-wb-w': w, 'data-wb-f': f, 'src': src, 'alt': '' };
    var st = [];
    if (w) st.push('width:' + w, 'max-width:100%', 'height:auto');
    if (st.length) attrs.style = st.join(';');
    attrs['class'] = 'wb-img-prev wb-img-prev-' + (f === 'l' ? 'l' : f === 'r' ? 'r' : f === 'c' ? 'c' : 'auto');
    var fake = {
      getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : ''; },
      hasAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k); },
      className: attrs['class']
    };
    var decoded = '';
    try { decoded = new URL(src, location.href).searchParams.get('w') || ''; } catch (e) {}
    return { src: src, style: attrs.style, class: attrs['class'], decodedW: decoded, checks: checks(fake), from: fromSrc(fake) };
  }

  /* ---------- 开始收集 ---------- */
  p('===== 图片排版 15% 问题诊断报告 =====');
  p('时间：' + new Date().toISOString());
  p('页面：' + location.href);
  p('UA：' + navigator.userAgent);
  p('文档状态：' + document.readyState);

  sec('0. 左下角徽标 & 全局状态');
  var badge = document.getElementById('wb-img-preview-badge');
  p('徽标文字：' + (badge ? badge.textContent : '【未找到徽标】'));
  p('window.__wbImgPreview：' + j(window.__wbImgPreview));
  var vstyle = document.getElementById('wb-img-force-style-v18') || document.getElementById('wb-img-force-style-v17');
  p('注入样式节点：' + (vstyle ? '存在，id=' + vstyle.id + '，内容=' + clip(vstyle.textContent, 600) : '【不存在】'));
  p('记住的宽度(v18)：' + j((function () {
    var o = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('wb-img-last-w:') === 0) o[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return o;
  })()));

  sec('1. 宽度输入框（原始值 / 字符编码）');
  var widthInputs = [];
  [].slice.call(document.querySelectorAll('input, select, textarea')).forEach(function (inp) {
    if (inp.type === 'file') return;
    var box = inp.closest('[data-field-type], label, .field') || inp.parentElement || inp;
    var txt = (box.textContent || '') + ' ' + (inp.getAttribute('aria-label') || '') + ' ' + (inp.name || '');
    if (/显示宽度/.test(txt)) {
      var v = String(inp.value == null ? '' : inp.value);
      widthInputs.push({
        tag: inp.tagName, type: inp.type, name: inp.name,
        value: v, length: v.length,
        charCodes: [].slice.call(v).map(function (ch) { return ch.charCodeAt(0).toString(16); }).join(' '),
        validW: validW(v),
        html: clip(inp.outerHTML, 500)
      });
    }
  });
  p('找到宽度输入框数量：' + widthInputs.length);
  widthInputs.forEach(function (x, i) { p('[' + i + '] ' + j(x)); });

  sec('2. 图片排版组件卡片');
  var cards = [].slice.call(document.querySelectorAll('[data-component-name]'))
    .filter(function (c) { return /显示宽度/.test(c.textContent || ''); });
  p('卡片数量：' + cards.length);
  cards.forEach(function (c, i) {
    p('[' + i + '] name=' + c.getAttribute('data-component-name') + ' text=' + clip(c.textContent, 160));
    p('    html=' + clip(c.outerHTML, 800));
  });

  sec('3. 所有 iframe（预览可能在 iframe 内）');
  var docs = [{ label: '主文档', win: window, doc: document }];
  [].slice.call(document.querySelectorAll('iframe')).forEach(function (fr, i) {
    var d = null;
    try { d = fr.contentDocument; } catch (e) {}
    if (d && d.body) {
      docs.push({ label: 'iframe[' + i + '] src=' + fr.getAttribute('src'), win: fr.contentWindow, doc: d });
      p('iframe[' + i + '] 同源，可读取，src=' + fr.getAttribute('src'));
    } else {
      p('iframe[' + i + '] 跨域/不可读，src=' + fr.getAttribute('src'));
    }
  });

  sec('4. 逐张图片的属性与 v17 判定明细');
  docs.forEach(function (entry) {
    var d = entry.doc, win = entry.win;
    var imgs = [].slice.call(d.querySelectorAll('img'));
    p('--- ' + entry.label + '：img 总数 ' + imgs.length + ' ---');
    imgs.slice(0, 12).forEach(function (im, i) {
      var c = checks(im);
      var cs = null, rect = null;
      try { cs = win.getComputedStyle(im); } catch (e) {}
      try { rect = im.getBoundingClientRect(); } catch (e) {}
      p('[' + i + '] isCompImg=' + c.isCompImg + '  判定项=' + j({
        data: c.hasDataAttr, class: c.hasClass,
        styleWidth: c.styleHasWidth, styleMaxWidth: c.styleHasMaxWidth,
        srcW: c.srcHasW, srcF: c.srcHasF
      }));
      p('    fromSrc=' + j(fromSrc(im)));
      p('    src属性=' + clip(im.getAttribute('src'), 300));
      p('    style属性=' + clip(im.getAttribute('style'), 300));
      p('    className=' + j(String(im.className)) + '  id=' + j(im.id));
      p('    所有属性=' + clip(j(attrsOf(im)), 600));
      p('    计算样式 width=' + (cs ? cs.width : '?') + ' maxWidth=' + (cs ? cs.maxWidth : '?') + ' display=' + (cs ? cs.display : '?') + ' float=' + (cs ? cs.cssFloat : '?'));
      p('    naturalWidth=' + im.naturalWidth + ' complete=' + im.complete + ' rectWidth=' + (rect ? Math.round(rect.width) : '?'));
      p('    祖先链=' + (function () {
        var a = [], n = im.parentElement, k = 0;
        while (n && k++ < 6) { a.push(n.tagName + (n.className ? '.' + String(n.className).replace(/\s+/g, '.') : '')); n = n.parentElement; }
        return a.join(' < ');
      })());
      p('    在组件卡片内=' + !!(im.closest && im.closest('[data-component-name]')) +
        '  在字段区域内=' + !!(im.closest && im.closest('[data-field-type], label')));
      p('    outerHTML=' + clip(im.outerHTML, 700));
    });
    if (imgs.length > 12) p('（只列出前 12 张，共 ' + imgs.length + ' 张）');
  });

  sec('5. 模拟 buildImg：14% / 15% / 16% / 50% 的生成结果对比');
  var raw = (widthInputs.length && widthInputs[0].value) || '';
  if (!raw) {
    for (var di = 0; di < docs.length && !raw; di++) {
      var xs = [].slice.call(docs[di].doc.querySelectorAll('img'));
      for (var xi = 0; xi < xs.length; xi++) {
        var s0 = String(xs[xi].getAttribute('src') || '');
        if (/\.(png|jpe?g|gif|webp|avif|svg)/i.test(s0)) { raw = imgBaseSrc(s0); break; }
      }
    }
  }
  p('用于模拟的原图地址 raw=' + clip(raw, 300));
  ['14%', '15%', '16%', '50%', '25%', '400px'].forEach(function (w) {
    p(w + ' → ' + j(simBuild(w, 'c', raw)));
  });

  sec('6. 2 秒内的状态采样（抓时好时坏的竞态）');
  for (var si = 0; si < 8; si++) {
    var b = document.getElementById('wb-img-preview-badge');
    var sig = [].slice.call(document.querySelectorAll('img')).map(function (im) {
      var c = checks(im);
      return (c.isCompImg ? 'Y' : 'n') + ':' + (im.getAttribute('data-wb-w') || '-') + ':' +
        clip(String(im.style && im.style.width || ''), 12) + ':' + clip(im.getAttribute('src') || '', 60);
    }).join(' | ');
    p(si + ' badge=' + (b ? b.textContent : '-'));
    p('   live=' + j(window.__wbImgPreview) + ' imgs=' + clip(sig, 700));
    await new Promise(function (r) { setTimeout(r, 250); });
  }

  sec('7. 网络资源记录（图片请求）');
  try {
    var res = performance.getEntriesByType('resource')
      .filter(function (e) { return /1111y|w=15|w=14|w=50|w=25/.test(e.name); })
      .slice(-20)
      .map(function (e) {
        return { name: clip(e.name, 240), duration: Math.round(e.duration), transferSize: e.transferSize, encodedBodySize: e.encodedBodySize, decodedBodySize: e.decodedBodySize };
      });
    p('匹配到 ' + res.length + ' 条');
    res.forEach(function (x, i) { p('[' + i + '] ' + j(x)); });
  } catch (e) { p('读取失败：' + e.message); }

  sec('8. Service Worker / 缓存');
  try {
    if (navigator.serviceWorker) {
      var regs = await navigator.serviceWorker.getRegistrations();
      p('注册数：' + regs.length);
      regs.forEach(function (r, i) {
        p('[' + i + '] scope=' + r.scope + ' active=' + (r.active && r.active.state) + ' waiting=' + (r.waiting && r.waiting.state));
      });
      p('controller=' + (navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : '无'));
    }
  } catch (e) { p('SW 读取失败：' + e.message); }
  try {
    if (window.caches) {
      var keys = await caches.keys();
      p('缓存名：' + j(keys));
      for (var ci = 0; ci < keys.length; ci++) {
        var cache = await caches.open(keys[ci]);
        var reqs = await cache.keys();
        var hits = reqs.filter(function (r) { return /1111y|w=15|w=14/.test(r.url); }).slice(0, 12).map(function (r) { return clip(r.url, 240); });
        p('  ' + keys[ci] + '：条目 ' + reqs.length + '，命中 ' + hits.length + ' ' + j(hits));
      }
    }
  } catch (e) { p('缓存读取失败：' + e.message); }

  sec('9. 相关 CSS 规则');
  [].slice.call(document.styleSheets).forEach(function (ss, i) {
    try {
      var rules = [].slice.call(ss.cssRules || []).filter(function (r) { return /wb-img|data-wb-img/.test(r.cssText || ''); });
      if (rules.length) p('样式表[' + i + '] ' + clip(ss.href || 'inline', 120) + ' → ' + j(rules.slice(0, 8).map(function (r) { return clip(r.cssText, 260); })));
    } catch (e) {}
  });

  var report = R.join('\n');
  window.__wbDiagReport = report;
  console.log(report);

  /* 弹窗展示 + 复制按钮 */
  try {
    var old = document.getElementById('wb-diag-modal');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'wb-diag-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    var box = document.createElement('div');
    box.style.cssText = 'width:min(960px,96vw);max-height:92vh;background:#fff;border-radius:14px;box-shadow:0 20px 60px #0006;display:flex;flex-direction:column;overflow:hidden;font:14px sans-serif;color:#1f2430';
    var head = document.createElement('div');
    head.style.cssText = 'padding:12px 16px;border-bottom:1px solid #e5e7eb;font-weight:700;display:flex;align-items:center;gap:10px';
    head.textContent = '图片排版诊断报告（复制发给我）';
    var hint = document.createElement('span');
    hint.id = 'wb-diag-hint';
    hint.style.cssText = 'font-weight:400;color:#64748b;font-size:12px';
    head.appendChild(hint);
    var ta = document.createElement('textarea');
    ta.value = report;
    ta.readOnly = true;
    ta.style.cssText = 'flex:1;min-height:60vh;margin:0;padding:12px;border:0;outline:0;resize:none;font:12px/1.5 Consolas,Monaco,monospace;color:#0f172a;background:#f8fafc';
    var bar = document.createElement('div');
    bar.style.cssText = 'padding:10px 16px;border-top:1px solid #e5e7eb;display:flex;gap:8px;justify-content:flex-end';
    var b1 = document.createElement('button');
    b1.textContent = '复制报告';
    b1.style.cssText = 'padding:8px 18px;border:0;border-radius:8px;background:#2563eb;color:#fff;cursor:pointer;font-weight:600';
    b1.onclick = function () {
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      if (navigator.clipboard) navigator.clipboard.writeText(report).then(function () {
        hint.textContent = ' 已复制到剪贴板';
      }, function () {
        hint.textContent = ok ? ' 已复制（若失败请手动 Ctrl+C）' : ' 请手动 Ctrl+C 复制';
      });
      else hint.textContent = ok ? ' 已复制' : ' 请手动 Ctrl+C 复制';
    };
    var b2 = document.createElement('button');
    b2.textContent = '关闭';
    b2.style.cssText = 'padding:8px 18px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;cursor:pointer';
    b2.onclick = function () { ov.remove(); };
    bar.appendChild(b1); bar.appendChild(b2);
    box.appendChild(head); box.appendChild(ta); box.appendChild(bar);
    ov.appendChild(box);
    document.body.appendChild(ov);
    ta.focus(); ta.select();
  } catch (e) { console.warn('弹窗失败，请直接读取 window.__wbDiagReport', e); }

  /* 也尝试直接写剪贴板 */
  try { if (navigator.clipboard) navigator.clipboard.writeText(report).catch(function () {}); } catch (e) {}
  p('');
  console.log('%c诊断完成：报告已存入 window.__wbDiagReport', 'color:#2563eb;font-weight:bold');
})();
