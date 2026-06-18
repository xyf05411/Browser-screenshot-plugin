// popup.js — 弹出窗口交互逻辑
document.addEventListener('DOMContentLoaded', () => {
  const statusText = document.getElementById('status-text');
  const progressBar = document.getElementById('progress-bar');
  const progressFill = progressBar.querySelector('.progress-fill');

  function setStatus(msg, cls) {
    statusText.textContent = msg;
    statusText.className = cls || '';
  }

  function showProgress() {
    progressBar.classList.remove('hidden');
    let w = 0;
    const t = setInterval(() => { w = Math.min(w + 3, 90); progressFill.style.width = w + '%'; }, 100);
    return t;
  }

  function hideProgress(timer) {
    clearInterval(timer);
    progressFill.style.width = '100%';
    setTimeout(() => { progressBar.classList.add('hidden'); progressFill.style.width = '0%'; }, 300);
  }

  async function getTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  function fmt() {
    return document.getElementById('format-select').value;
  }

  function filename(prefix) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return `screenshot-${prefix}-${ts}.${fmt()}`;
  }

  // ===== 可见区域截图 =====
  document.getElementById('capture-visible').addEventListener('click', async () => {
    const tab = await getTab();
    const t = showProgress();
    setStatus('截取中...');
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: fmt() === 'jpeg' ? 'jpeg' : 'png',
        quality: fmt() === 'jpeg' ? 90 : undefined
      });
      await chrome.runtime.sendMessage({ type: 'DOWNLOAD', dataUrl, filename: filename('visible') });
      hideProgress(t);
      setStatus('✅ 截图已保存', 'success');
    } catch (e) {
      hideProgress(t);
      setStatus('❌ ' + e.message, 'error');
    }
  });

  // ===== 完整页面截图（委托 background） =====
  document.getElementById('capture-full').addEventListener('click', async () => {
    const tab = await getTab();
    const t = showProgress();
    setStatus('整页截图中，请勿滚动...');
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'CAPTURE_FULL_PAGE', tabId: tab.id, format: fmt() });
      if (resp?.dataUrl) {
        await chrome.runtime.sendMessage({ type: 'DOWNLOAD', dataUrl: resp.dataUrl, filename: filename('fullpage') });
      } else {
        throw new Error(resp?.error || '未知错误');
      }
      hideProgress(t);
      setStatus('✅ 完整页面已保存', 'success');
    } catch (e) {
      hideProgress(t);
      setStatus('❌ ' + e.message, 'error');
    }
  });

  // ===== 选区截图 =====
  document.getElementById('capture-selection').addEventListener('click', async () => {
    const tab = await getTab();
    setStatus('在页面上拖拽选择区域');
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => { if (typeof startSelectionMode === 'function') startSelectionMode(); }
    });
    window.close();
  });
});

// 监听 content script 发来的选区结果
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'SELECTION_RESULT' && msg.dataUrl) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    chrome.runtime.sendMessage({ type: 'DOWNLOAD', dataUrl: msg.dataUrl, filename: `screenshot-selection-${ts}.png` });
  }
});
