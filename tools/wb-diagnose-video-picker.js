/*
 * ============================================================
 * 视频「本地 mp4 选不到」· 一键诊断（只读）
 * ============================================================
 * 用法（重要，顺序不能反）：
 *   1. 打开写作后台 → 进入文章 → 插入/点开「🎬 视频卡片」
 *   2. 点「本地视频」字段那个上传/选择图标，把媒体选择器弹窗打开
 *      —— 保持弹窗开着，能看到那些图片的状态
 *   3. F12 → Console → 粘贴本文件全部内容 → 回车
 *   4. 弹窗点「复制报告」发给我
 *
 * 说明：只读，不改文章、不删文件。复制失败可看 window.__wbVideoDiagReport
 * ============================================================
 */
(async function () {
  'use strict';
  var R = [];
  function p(s) { R.push(s == null ? '' : String(s)); }
  function sec(t) { p(''); p('========== ' + t + ' =========='); }
  function j(v) { try { return JSON.stringify(v); } catch (e) { return String(v); } }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…[共' + s.length + '字符]' : s; }

  sec('0. 环境');
  p('URL: ' + location.href);
  p('时间: ' + new Date().toISOString());
  p('__WB_BLOCK_LAYOUT_V: ' + (window.__WB_BLOCK_LAYOUT_V || '无'));

  /* ---------- 1. 媒体弹窗 ---------- */
  sec('1. 媒体选择器弹窗');
  var DLG_SEL = 'dialog[open],[role=dialog],[class*=modal],[class*=drawer],[class*=dialog]';
  var dlg = document.querySelector(DLG_SEL);
  if (!dlg) {
    p('【没找到打开的媒体弹窗】');
    p('请按用法第 2 步：先点开视频卡片「本地视频」字段的选择图标，保持弹窗开着，再运行本脚本。');
    p('当前页面可见文本(尾部): ' + clip(document.body.innerText.slice(-600), 600));
  } else {
    p('弹窗标签: ' + dlg.tagName + ' class=' + j(dlg.className));
    p('弹窗文本: ' + clip(dlg.innerText, 1200));

    // tabs / 按钮
    var tabs = [].slice.call(dlg.querySelectorAll('[role=tab],button')).map(function (b) {
      return {
        tag: b.tagName,
        txt: (b.innerText || '').trim().slice(0, 40),
        title: (b.title || b.getAttribute('aria-label') || '').trim().slice(0, 40),
        selected: b.getAttribute('aria-selected') || '',
        cls: (b.className || '').toString().slice(0, 50)
      };
    }).filter(function (x) { return x.txt || x.title; }).slice(0, 40);
    p('tabs/按钮: ' + j(tabs));

    // 所有 input（尤其 file 的 accept）
    var inputs = [].slice.call(dlg.querySelectorAll('input')).map(function (i) {
      return { type: i.type, accept: i.getAttribute('accept'), multiple: i.multiple, placeholder: i.getAttribute('placeholder') };
    });
    p('input 列表: ' + j(inputs));

    // 列出的文件项
    var files = [].slice.call(dlg.querySelectorAll('[class*=file],[class*=asset],[class*=tile],li,figure')).map(function (e) {
      var t = (e.innerText || e.title || e.getAttribute('aria-label') || '').trim();
      var img = e.querySelector('img');
      return t ? { t: t.slice(0, 60), tag: e.tagName, cls: (e.className || '').toString().slice(0, 40), hasImg: !!img } : null;
    }).filter(Boolean).slice(0, 60);
    p('文件项: ' + j(files));

    // 上传区文本线索
    var upHints = [].slice.call(dlg.querySelectorAll('*')).filter(function (e) {
      var t = (e.childElementCount === 0 ? (e.textContent || '') : '').trim();
      return /upload|drop|browse|choose|上传|拖|选择|浏览/i.test(t);
    }).map(function (e) { return (e.textContent || '').trim().slice(0, 80); }).slice(0, 20);
    p('上传相关文本: ' + j(upHints));
  }

  /* ---------- 2. 视频卡片 localFile 字段 ---------- */
  sec('2. 视频卡片「本地视频」字段 DOM');
  var labels = [].slice.call(document.querySelectorAll('label,[class*=label],[class*=field-label]')).filter(function (e) {
    return /本地视频|视频文件/.test(e.textContent || '');
  });
  p('找到标签数: ' + labels.length);
  labels.slice(0, 3).forEach(function (l, i) {
    var wrap = l.closest('[class*=field]') || l.parentElement || l;
    var btns = [].slice.call(wrap.querySelectorAll('button')).map(function (b) {
      return { t: (b.title || b.getAttribute('aria-label') || '').trim(), txt: (b.innerText || '').trim().slice(0, 30) };
    });
    var ins = [].slice.call(wrap.querySelectorAll('input')).map(function (x) {
      return { type: x.type, accept: x.getAttribute('accept'), value: (x.value || '').slice(0, 80) };
    });
    p('[' + i + '] label=' + j((l.textContent || '').trim().slice(0, 80)));
    p('    按钮=' + j(btns));
    p('    input=' + j(ins));
  });

  /* ---------- 3. 全局 file input ---------- */
  sec('3. 页面所有 file input 的 accept');
  var allF = [].slice.call(document.querySelectorAll('input[type=file]')).map(function (i) {
    return i.getAttribute('accept');
  });
  p(j(allF));

  var report = R.join('\n');
  window.__wbVideoDiagReport = report;
  try {
    var old = document.getElementById('wb-video-diag-box');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'wb-video-diag-box';
    box.style.cssText = 'position:fixed;inset:12px;z-index:2147483647;background:#fff;color:#111;padding:12px;' +
      'box-shadow:0 4px 24px #0008;display:flex;flex-direction:column;font:13px/1.5 sans-serif';
    var bar = document.createElement('div');
    bar.style.cssText = 'margin-bottom:8px;flex:0 0 auto';
    var btn = document.createElement('button');
    btn.textContent = '复制报告';
    btn.onclick = function () {
      var ta = document.createElement('textarea'); ta.value = report;
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); btn.textContent = '已复制 ✓'; }
      catch (e) { btn.textContent = '复制失败,请手动选'; }
      ta.remove();
    };
    var btn2 = document.createElement('button');
    btn2.textContent = '关闭'; btn2.style.marginLeft = '8px';
    btn2.onclick = function () { box.remove(); };
    bar.appendChild(btn); bar.appendChild(btn2);
    var ta = document.createElement('textarea'); ta.value = report; ta.readOnly = true;
    ta.style.cssText = 'flex:1;width:100%;font:12px/1.5 monospace';
    box.appendChild(bar); box.appendChild(ta); document.body.appendChild(box);
  } catch (e) { console.error('弹窗失败', e); }

  console.log(report);
  return report;
})();
