const delay = ms => new Promise(res => setTimeout(res, ms));

// ==========================================
// FITUR: DETEKSI PLATFORM & KATEGORI OTOMATIS
// ==========================================
async function inisialisasiPopup() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const containerColor = document.getElementById('container-tiktok-color');
  
  if (tab && tab.url) {
    const url = tab.url.toLowerCase();
    const selectPlatform = document.getElementById('select-platform');

    if (url.includes('instagram.com')) {
      if (url.includes('/reels/') || url.includes('/reel/')) {
        selectPlatform.value = 'instagram_reels_likes';
      } else if (url.includes('/p/')) {
        selectPlatform.value = 'instagram_likes';
      } else {
        selectPlatform.value = 'instagram_followers';
      }
    } else if (url.includes('tiktok.com')) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const adaTombolLikeVideo = document.querySelector('strong[data-e2e="browse-like-count"]') || 
                                     document.querySelector('strong[data-e2e="like-count"]');
          return !!adaTombolLikeVideo;
        }
      }, (results) => {
        if (results && results[0] && results[0].result === true) {
          selectPlatform.value = 'tiktok_likes';
          containerColor.style.display = 'block'; // Munculkan tombol warna khusus TikTok Likes
        } else {
          selectPlatform.value = 'tiktok_followers';
          containerColor.style.display = 'none';
        }
      });
    } else if (url.includes('facebook.com')) {
      if (url.includes('/posts/') || url.includes('/permalink/') || url.includes('/videos/') || url.includes('set=a.')) {
        selectPlatform.value = 'facebook_likes';
      } else {
        selectPlatform.value = 'facebook_followers';
      }
    }
  }

  document.getElementById('select-platform').addEventListener('change', (e) => {
    containerColor.style.display = e.target.value === 'tiktok_likes' ? 'block' : 'none';
  });

  chrome.storage.local.get(['savedFollowerValue', 'savedLoopValue'], function(result) {
    if (result.savedFollowerValue !== undefined) {
      document.getElementById('input-follower').value = result.savedFollowerValue;
    }
    if (result.savedLoopValue !== undefined) {
      document.getElementById('input-loop').value = result.savedLoopValue;
    }
  });
}

document.addEventListener('DOMContentLoaded', inisialisasiPopup);

document.getElementById('input-follower').addEventListener('input', (e) => {
  chrome.storage.local.set({ savedFollowerValue: parseInt(e.target.value) || 0 });
});

document.getElementById('input-loop').addEventListener('input', (e) => {
  chrome.storage.local.set({ savedLoopValue: parseInt(e.target.value) || 1 });
});


// ==========================================
// FITUR: MANIPULASI WARNA SVG LOVE TIKTOK (SEKALI KLIK)
// ==========================================
document.getElementById('btn-set-color').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      let berhasil = false;

      const tombolLike = document.querySelector('[data-e2e="browse-like-icon"]') || 
                         document.querySelector('[data-e2e="like-icon"]');
      
      if (tombolLike) {
        const elemenWarna = tombolLike.querySelectorAll('path, svg');
        elemenWarna.forEach(el => {
          el.setAttribute('fill', '#FE2C55');
          el.style.fill = '#FE2C55';
        });
        berhasil = true;
      }

      if (!berhasil) {
        const paths = document.querySelectorAll('path');
        for (let path of paths) {
          const dAttribute = path.getAttribute('d');
          if (dAttribute && (dAttribute.startsWith('M15') || dAttribute.includes('43C22'))) {
            path.setAttribute('fill', '#FE2C55');
            path.style.fill = '#FE2C55';
            const svgInduk = path.closest('svg');
            if (svgInduk) svgInduk.style.fill = '#FE2C55';
            berhasil = true;
          }
        }
      }

      if (berhasil) {
        console.log("Warna ikon love TikTok berhasil dipaksa menjadi merah!");
      } else {
        alert("Ikon love TikTok tidak ditemukan! Pastikan video sedang tampil di layar.");
      }
    }
  });
});


// ==========================================
// FUNGSI 1: MANIPULASI DOM INTI
// ==========================================
document.getElementById('btn-follower').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  
  const platform = document.getElementById('select-platform').value;
  const angkaTambahan = parseInt(document.getElementById('input-follower').value) || 0;
  
  manipulasiAngkaDOM(tab.id, angkaTambahan, platform);
});

function manipulasiAngkaDOM(tabId, tambahan, platform) {
  return chrome.scripting.executeScript({
    target: { tabId: tabId },
    args: [tambahan, platform], 
    func: (tambahan, platform) => {
      let targetTextElement = null;
      let suffix = ""; 

      if (platform === 'instagram_followers') {
        const followerSpan = document.querySelector('span[title]');
        if (followerSpan) targetTextElement = followerSpan.querySelector('span') || followerSpan;
      } else if (platform === 'instagram_likes') {
        targetTextElement = document.querySelector('span[role="button"][tabindex="0"]');
        if (!targetTextElement) {
          const spans = document.querySelectorAll('span, a');
          for (let el of spans) {
            if (el.innerText && el.innerText.toLowerCase().includes('likes') && !el.innerText.toLowerCase().includes('view')) {
              targetTextElement = el;
              suffix = " likes";
              break;
            }
          }
        }
      } else if (platform === 'instagram_reels_likes') {
        const parentSpans = document.querySelectorAll('span[dir="auto"].x1lliihq');
        for (let parent of parentSpans) {
          const childSpan = parent.querySelector('span.html-span');
          if (childSpan) {
            let text = childSpan.innerText.trim();
            if (text && /^[0-9,.]+$/.test(text)) {
              targetTextElement = childSpan;
              break;
            }
          }
        }
      } else if (platform === 'tiktok_followers') {
        targetTextElement = document.querySelector('strong[data-e2e="followers-count"]');
      } else if (platform === 'tiktok_likes') {
        targetTextElement = document.querySelector('strong[data-e2e="browse-like-count"]') || 
                            document.querySelector('strong[data-e2e="like-count"]');
      } else if (platform === 'facebook_likes') {
        const spans = document.querySelectorAll('span[dir="auto"]');
        for (let span of spans) {
          let text = span.innerText.trim();
          if (text && /^[0-9,.]+$/.test(text)) {
            targetTextElement = span;
            break;
          }
        }
      } else if (platform === 'facebook_followers') {
        const targetLink = document.querySelector('a[href*="/friends_all/"]') || 
                           document.querySelector('a[href*="/followers/"]');
        if (targetLink) {
          targetTextElement = targetLink.querySelector('strong') || targetLink.querySelector('span') || targetLink;
        }
        if (!targetTextElement) {
          const spans = document.querySelectorAll('span');
          for (let span of spans) {
            if (span.innerText && span.innerText.toLowerCase().includes('followers') && span.children.length === 0) {
              targetTextElement = span;
              suffix = " followers";
              break;
            }
          }
        }
      }

      if (targetTextElement) {
        let teksSekarang = targetTextElement.innerText.trim();

        if (platform === 'instagram_likes' && suffix !== "") {
          teksSekarang = teksSekarang.replace(/likes|,/gi, '').trim();
        } else if (platform === 'facebook_followers' && suffix !== "") {
          teksSekarang = teksSekarang.replace(/followers/i, '').trim();
        }

        if (/[kmb]/i.test(teksSekarang)) {
          console.log("Increment dilewati karena berformat K/M/B: " + teksSekarang);
          return true; 
        }

        let angkaSekarang = parseInt(teksSekarang.replace(/,/g, '')) || 0;
        let totalBaru = angkaSekarang + tambahan;
        let totalBaruFormat = totalBaru.toLocaleString('en-US');
        
        targetTextElement.innerText = totalBaruFormat + suffix;
        
        if (platform === 'instagram_followers') {
          const parentSpan = targetTextElement.closest('span[title]');
          if (parentSpan) parentSpan.setAttribute('title', totalBaruFormat);
        }
        return true;
      } else {
        alert(`Elemen angka untuk [${platform}] tidak ditemukan!`);
        return false;
      }
    }
  });
}

// ==========================================
// FUNGSI 2: AUTOMATED CROP SCREENSHOT
// ==========================================
document.getElementById('btn-auto-process').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const platform = document.getElementById('select-platform').value;
  const angkaTambahan = parseInt(document.getElementById('input-follower').value) || 0;
  const jumlahLoop = parseInt(document.getElementById('input-loop').value) || 1;

  const storageKey = `cropArea_${platform}`;

  chrome.storage.local.get([storageKey], async function(result) {
    if (!result[storageKey]) {
      alert(`Area untuk ${platform} belum diatur. Silakan tarik kotak pada layar terlebih dahulu!`);
      mulaiPemilihanArea(tab.id, platform);
      return;
    }

    // Eksekusi berantai murni (Sangat Cepat & Ringan)
    for (let i = 1; i <= jumlahLoop; i++) {
      await manipulasiAngkaDOM(tab.id, angkaTambahan, platform);
      await delay(300);
      await eksekusiCropScreenshot(result[storageKey], i, platform);
      await delay(800);
    }
    
    alert(`Selesai otomatisasi untuk ${platform}!`);
  });
});

document.getElementById('btn-reset-area').addEventListener('click', () => {
  const platform = document.getElementById('select-platform').value;
  const storageKey = `cropArea_${platform}`;

  chrome.storage.local.remove(storageKey, () => {
    alert(`Area screenshot untuk ${platform} berhasil dihapus!`);
  });
});

function mulaiPemilihanArea(tabId, platform) {
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    args: [platform], 
    func: (platform) => {
      if (document.getElementById('ext-screenshot-overlay')) return;
      
      const overlay = document.createElement('div');
      overlay.id = 'ext-screenshot-overlay';
      overlay.style.position = 'fixed'; overlay.style.top = '0'; overlay.style.left = '0'; overlay.style.width = '100vw'; overlay.style.height = '100vh'; overlay.style.backgroundColor = 'rgba(0,0,0,0.4)'; overlay.style.zIndex = '999999'; overlay.style.cursor = 'crosshair';
      
      const box = document.createElement('div');
      box.style.border = '2px dashed #0095f6'; box.style.backgroundColor = 'rgba(0, 149, 246, 0.1)'; box.style.position = 'fixed'; box.style.display = 'none';
      overlay.appendChild(box); document.body.appendChild(overlay);
      
      let startX, startY, isDrawing = false;
      
      overlay.addEventListener('mousedown', (e) => { 
        isDrawing = true; startX = e.clientX; startY = e.clientY; 
        box.style.left = `${startX}px`; box.style.top = `${startY}px`; box.style.width = '0px'; box.style.height = '0px'; box.style.display = 'block'; 
      });
      
      overlay.addEventListener('mousemove', (e) => { 
        if (!isDrawing) return; 
        const currentX = e.clientX; const currentY = e.clientY; 
        const x = Math.min(currentX, startX); const y = Math.min(currentY, startY);
        const width = Math.abs(currentX - startX); const height = Math.abs(currentY - startY); 
        box.style.left = `${x}px`; box.style.top = `${y}px`; box.style.width = `${width}px`; box.style.height = `${height}px`; 
      });
      
      overlay.addEventListener('mouseup', (e) => {
        isDrawing = false; 
        const xVal = parseInt(box.style.left); const yVal = parseInt(box.style.top);
        const wVal = parseInt(box.style.width); const hVal = parseInt(box.style.height);
        
        if (wVal > 5 && hVal > 5) {
          const areaCoordinates = { x: xVal, y: yVal, width: wVal, height: hVal, dpr: window.devicePixelRatio || 1 };
          const storageKey = `cropArea_${platform}`;
          chrome.storage.local.set({ [storageKey]: areaCoordinates }, () => { 
            alert(`Area untuk ${platform} sukses disimpan! Buka kembali ekstensi untuk memulai.`); 
          });
        }
        overlay.remove();
      });
    }
  });
}

function eksekusiCropScreenshot(area, index, platform) {
  return new Promise((resolve) => {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (!dataUrl) { resolve(); return; }
      
      const image = new Image();
      image.onload = function() {
        const canvas = document.createElement('canvas');
        const dpr = area.dpr || window.devicePixelRatio || 1;
        
        canvas.width = area.width * dpr; canvas.height = area.height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        
        ctx.drawImage(image, Math.round(area.x * dpr), Math.round(area.y * dpr), Math.round(area.width * dpr), Math.round(area.height * dpr), 0, 0, Math.round(area.width * dpr), Math.round(area.height * dpr));
        
        const croppedDataUrl = canvas.toDataURL('image/png');
        const date = new Date().toISOString().slice(0,10);
        
        const link = document.createElement('a');
        link.href = croppedDataUrl;
        link.download = `${platform}_screenshot_${date}_Bagian_${index}.png`;
        link.click();
        resolve();
      };
      image.src = dataUrl;
    });
  });
}