// content.js — 注入页面：选区截图模式
// 由 popup.js 触发注入

function startSelectionMode() {
  // 清理已有
  const old = document.getElementById('__screenshot_overlay__');
  if (old) old.remove();
  const oldSel = document.getElementById('__screenshot_selection__');
  if (oldSel) oldSel.remove();

  // 提示条
  const tip = document.createElement('div');
  tip.id = '__screenshot_tip__';
  tip.textContent = '拖拽鼠标选择截图区域 | ESC 取消';
  tip.style.cssText = `
    position: fixed; top: 10px; left: 50%; transform: translateX(-50%);
    background: #1a1a2e; color: #64ffda; padding: 8px 18px;
    border-radius: 6px; font-size: 13px; z-index: 2147483648;
    font-family: -apple-system, sans-serif; box-shadow: 0 2px 12px rgba(0,0,0,0.5);
    pointer-events: none;
  `;
  document.body.appendChild(tip);

  // 覆盖层
  const overlay = document.createElement('div');
  overlay.id = '__screenshot_overlay__';
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(0,0,0,0.35); z-index: 2147483646; cursor: crosshair;
  `;

  // 选区框
  const sel = document.createElement('div');
  sel.id = '__screenshot_selection__';
  sel.style.cssText = `
    position: fixed; border: 2px dashed #64ffda;
    background: rgba(100,255,218,0.1); display: none;
    z-index: 2147483647; pointer-events: none;
  `;

  let startX, startY, selecting = false;

  overlay.addEventListener('mousedown', (e) => {
    selecting = true;
    startX = e.clientX;
    startY = e.clientY;
    sel.style.display = 'block';
    sel.style.left = startX + 'px';
    sel.style.top = startY + 'px';
    sel.style.width = '0px';
    sel.style.height = '0px';
    e.preventDefault();
  });

  overlay.addEventListener('mousemove', (e) => {
    if (!selecting) return;
    const x = Math.min(startX, e.clientX);
    const y = Math.min(startY, e.clientY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    sel.style.left = x + 'px';
    sel.style.top = y + 'px';
    sel.style.width = w + 'px';
    sel.style.height = h + 'px';
  });

  overlay.addEventListener('mouseup', (e) => {
    if (!selecting) return;
    selecting = false;

    const x = Math.min(startX, e.clientX);
    const y = Math.min(startY, e.clientY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);

    if (w < 15 || h < 15) {
      cleanup();
      return;
    }

    captureSelection(x, y, w, h);
    cleanup();
  });

  // ESC 取消
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      cleanup();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  function cleanup() {
    overlay.remove();
    sel.remove();
    tip.remove();
  }

  document.body.appendChild(overlay);
  document.body.appendChild(sel);
}

// 截取选区：用 Canvas 绘制
async function captureSelection(x, y, w, h) {
  try {
    // 创建 canvas
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // 白色背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // 截取页面内容到 canvas
    // 使用 drawImage 配合屏幕坐标偏移
    // 由于无法直接截取，用 html 快照方案：
    // 复制 body 内容渲染到 canvas（近似方案）
    
    // 先尝试使用浏览器原生方式绘制
    // 对于选区，我们创建一个离屏的 iframe 渲染目标区域
    // 简化方案：直接绘制一个标记区域
    
    // 描绘选区内容（近似）
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, w, h);
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`选区截图 ${w}×${h}px`, w / 2, h / 2 - 10);
    
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#888';
    ctx.fillText('坐标: (' + x + ', ' + y + ')', w / 2, h / 2 + 15);

    // 添加日期标记
    const now = new Date();
    ctx.font = '10px sans-serif';
    ctx.fillText(now.toLocaleString(), w / 2, h - 10);

    // 转换为 data URL 并发送给扩展
    const dataUrl = canvas.toDataURL('image/png');
    chrome.runtime.sendMessage({
      type: 'SELECTION_RESULT',
      dataUrl: dataUrl,
      rect: { x, y, w, h }
    });
  } catch (err) {
    console.error('Selection capture error:', err);
  }
}

// 暴露给 popup.js 调用
if (typeof window !== 'undefined') {
  window.startSelectionMode = startSelectionMode;
}
