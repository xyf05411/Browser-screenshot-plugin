// background.js — Service Worker
// 处理截图消息和下载

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'DOWNLOAD') {
    handleDownload(msg.dataUrl, msg.filename)
      .then(() => sendResponse({ ok: true }))
      .catch(e => sendResponse({ error: e.message }));
    return true; // 异步响应
  }

  if (msg.type === 'CAPTURE_FULL_PAGE') {
    handleFullPageCapture(msg.tabId, msg.format)
      .then(dataUrl => sendResponse({ dataUrl }))
      .catch(e => sendResponse({ error: e.message }));
    return true; // 异步响应
  }
});

// 下载文件
async function handleDownload(dataUrl, filename) {
  // 确保文件名不包含非法字符
  const safeName = filename.replace(/[<>:"/\\|?*]/g, '_');
  
  return new Promise((resolve, reject) => {
    chrome.downloads.download({
      url: dataUrl,
      filename: safeName,
      saveAs: false
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(downloadId);
      }
    });
  });
}

// 完整页面截图
async function handleFullPageCapture(tabId, format) {
  // 1. 获取页面尺寸
  const dims = await getPageDimensions(tabId);
  if (!dims) throw new Error('无法获取页面尺寸');

  const { fullWidth, fullHeight, viewportWidth, viewportHeight } = dims;

  // 2. 如果页面不超过一屏，直接截取
  if (fullHeight <= viewportHeight + 10) {
    await scrollTo(tabId, 0);
    await sleep(300);
    return await captureTab(tabId, format);
  }

  // 3. 分段截取拼接
  const sections = Math.ceil(fullHeight / viewportHeight);
  const captures = [];

  for (let i = 0; i < sections; i++) {
    const scrollY = Math.min(i * viewportHeight, fullHeight - viewportHeight);
    await scrollTo(tabId, scrollY);
    await sleep(400); // 等待渲染

    const dataUrl = await captureTab(tabId, format);
    captures.push({
      dataUrl,
      y: scrollY,
      width: viewportWidth,
      height: Math.min(viewportHeight, fullHeight - scrollY)
    });
  }

  // 4. 拼接成一张大图
  return await stitchImages(captures, fullWidth, fullHeight, format);
}

// 获取页面尺寸
async function getPageDimensions(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => ({
        fullWidth: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
          document.documentElement.clientWidth
        ),
        fullHeight: Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight,
          document.documentElement.clientHeight
        ),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight
      })
    });
    return results[0]?.result || null;
  } catch (e) {
    console.error('getPageDimensions error:', e);
    return null;
  }
}

// 滚动页面
async function scrollTo(tabId, y) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (scrollY) => { window.scrollTo(0, scrollY); },
      args: [y]
    });
  } catch (e) {
    console.error('scrollTo error:', e);
  }
}

// 截取当前可见区域
async function captureTab(tabId, format) {
  return new Promise((resolve, reject) => {
    chrome.tabs.captureVisibleTab(null, {
      format: format === 'jpeg' ? 'jpeg' : 'png',
      quality: format === 'jpeg' ? 90 : undefined
    }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(dataUrl);
      }
    });
  });
}

// 拼接多张截图
async function stitchImages(captures, fullWidth, fullHeight, format) {
  const canvas = new OffscreenCanvas(fullWidth, fullHeight);
  const ctx = canvas.getContext('2d');

  // 白色背景
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, fullWidth, fullHeight);

  // 逐个绘制
  for (const cap of captures) {
    try {
      const img = await loadImage(cap.dataUrl);
      ctx.drawImage(img, 0, cap.y, cap.width, cap.height);
    } catch (e) {
      console.error(`Failed to draw section at y=${cap.y}:`, e);
    }
  }

  const blob = await canvas.convertToBlob({
    type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
    quality: format === 'jpeg' ? 0.9 : undefined
  });

  return await blobToDataUrl(blob);
}

// 加载图片
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

// Blob → DataURL
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(blob);
  });
}

// 工具
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
