const delay = ms => new Promise(res => setTimeout(res, ms));

// ==========================================
// FITUR: DETEKSI PLATFORM & KATEGORI OTOMATIS
// ==========================================
async function inisialisasiPopup() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const containerColor = document.getElementById('container-tiktok-color');
  const containerFollow = document.getElementById('container-tiktok-follow');
  
  if (tab && tab.url) {
    const url = tab.url.toLowerCase();
    const selectPlatform = document.getElementById('select-platform');

    // 1. INSTAGRAM
    if (url.includes('instagram.com')) {
      if (url.includes('/reels/') || url.includes('/reel/')) {
        selectPlatform.value = 'instagram_reels_likes';
      } else if (url.includes('/p/')) {
        selectPlatform.value = 'instagram_likes';
      } else {
        selectPlatform.value = 'instagram_followers';
      }
    
    // 2. TIKTOK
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
          containerColor.style.display = 'block';
          containerFollow.style.display = 'none';
        } else {
          selectPlatform.value = 'tiktok_followers';
          containerColor.style.display = 'none';
          containerFollow.style.display = 'block';
        }
      });

    // 3. FACEBOOK
    } else if (url.includes('facebook.com')) {
      if (url.includes('/posts/') || url.includes('/permalink/') || url.includes('/videos/') || url.includes('set=a.')) {
        selectPlatform.value = 'facebook_likes';
      } else {
        selectPlatform.value = 'facebook_followers';
      }

    // 4. TWITTER / X
    } else if (url.includes('twitter.com') || url.includes('x.com')) {
      if (url.includes('/status/')) {
        selectPlatform.value = 'twitter_likes';
      } else {
        selectPlatform.value = 'twitter_followers';
      }

    // 5. THREADS (BARU)
    } else if (url.includes('threads.net') || url.includes('threads.com')) {
      if (url.includes('/post/')) {
        selectPlatform.value = 'threads_likes';
      } else {
        selectPlatform.value = 'threads_followers';
      }
    }
  }

  document.getElementById('select-platform').addEventListener('change', (e) => {
    containerColor.style.display = e.target.value === 'tiktok_likes' ? 'block' : 'none';
    containerFollow.style.display = e.target.value === 'tiktok_followers' ? 'block' : 'none';
  });

  chrome.storage.local.get(['savedFollowerValue', 'savedLoopValue', 'savedQuickSSValue'], function(result) {
    if (result.savedFollowerValue !== undefined) {
      document.getElementById('input-follower').value = result.savedFollowerValue;
    }
    if (result.savedLoopValue !== undefined) {
      document.getElementById('input-loop').value = result.savedLoopValue;
    }
    if (result.savedQuickSSValue !== undefined) {
      document.getElementById('input-quick-ss').value = result.savedQuickSSValue;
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

document.getElementById('input-quick-ss').addEventListener('input', (e) => {
  chrome.storage.local.set({ savedQuickSSValue: parseInt(e.target.value) || 1 });
});


// ==========================================
// FITUR: SCREENSHOT CEPAT MULTIPLE
// ==========================================
document.getElementById('btn-quick-ss').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const platform = document.getElementById('select-platform').value;
  const jumlahSS = parseInt(document.getElementById('input-quick-ss').value) || 1;
  const storageKey = `cropArea_${platform}`;

  chrome.storage.local.get([storageKey], async function(result) {
    if (!result[storageKey]) {
      alert(`Area untuk ${platform} belum diatur. Silakan tarik kotak area terlebih dahulu!`);
      mulaiPemilihanArea(tab.id, platform);
      return;
    }

    for (let i = 1; i <= jumlahSS; i++) {
      await eksekusiCropScreenshot(result[storageKey], i, `${platform}_QuickSS`);
      await delay(500);
    }
    
    alert(`Berhasil mendownload ${jumlahSS} screenshot cepat untuk ${platform}!`);
  });
});


// ==========================================
// FITUR: UBAH TOMBOL FOLLOW TIKTOK MENJADI FOLLOWING
// ==========================================
document.getElementById('btn-set-following').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const followBtn = document.querySelector('button[data-e2e="follow-button"]');
      if (followBtn) {
        const currentAria = followBtn.getAttribute('aria-label') || '';
        followBtn.setAttribute('aria-label', currentAria.replace(/^Follow\b/i, 'Following'));

        followBtn.style.cssText = `
          background: #252525 !important;
          background-color: #252525 !important;
          background-image: none !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          color: #ffffff !important;
          padding-left: 16px !important;
          padding-right: 16px !important;
          --tux-color-bg-brand: #252525 !important;
          --tux-color-bg-brand-hover: #333333 !important;
        `;

        followBtn.innerHTML = `
          <div class="tux-button__content__naVKgq_v1_8_0" style="color: #ffffff !important;">
            <div class="tux-button__content-box__vweMKF_v1_8_0" style="color: #ffffff !important; display: flex; align-items: center; gap: 4px;">
              <div class="tux-button__text-container__oMVxoQ_v1_8_0 item__ZxfZxl_v1_8_0">
                <div class="tux-web-canary Headline-Semibold text--truncate__Q49nU9_v1_8_0" data-testid="tux-web-text" style="color: #ffffff !important;">Following</div>
              </div>
              <div class="tux-button__icon-container__fmBczR_v1_8_0 item__ZxfZxl_v1_8_0" style="display: flex; align-items: center; color: #ffffff !important;">
                <svg fill="currentColor" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" style="color: #ffffff !important; display: block;">
                  <path d="M35.75 13.5c.47.3.7.45.83.66.1.19.14.4.12.6-.02.25-.18.48-.48.95L24.87 33.03l-.15.23-.72 1.11a2.5 2.5 0 0 1-3.96.3l-.93-1.05-.14-.15-6.77-7.61c-.38-.42-.56-.63-.62-.86a1 1 0 0 1 .03-.62c.09-.22.3-.4.72-.78l1.34-1.2c.42-.37.63-.56.86-.62a1 1 0 0 1 .62.04c.22.09.4.3.78.71l5.67 6.37 10.43-15.93c.3-.47.46-.7.67-.82a1 1 0 0 1 .6-.13c.24.03.48.18.95.49l1.5.98Z"></path>
                </svg>
              </div>
            </div>
          </div>
        `;
      } else {
        alert("Tombol Follow TikTok tidak ditemukan di layar!");
      }
    }
  });
});


// ==========================================
// FITUR: MANIPULASI WARNA SVG LOVE TIKTOK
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
        tombolLike.querySelectorAll('path, svg').forEach(el => {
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
        alert("Ikon love TikTok tidak ditemukan!");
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

      // 1. INSTAGRAM FOLLOWERS
      if (platform === 'instagram_followers') {
        const followerSpan = document.querySelector('span[title]');
        if (followerSpan) targetTextElement = followerSpan.querySelector('span') || followerSpan;

      // 2. INSTAGRAM LIKES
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

      // 3. INSTAGRAM REELS LIKES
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

      // 4. TIKTOK FOLLOWERS
      } else if (platform === 'tiktok_followers') {
        targetTextElement = document.querySelector('strong[data-e2e="followers-count"]');

      // 5. TIKTOK LIKES
      } else if (platform === 'tiktok_likes') {
        targetTextElement = document.querySelector('strong[data-e2e="browse-like-count"]') || 
                            document.querySelector('strong[data-e2e="like-count"]');

      // 6. FACEBOOK LIKES
      } else if (platform === 'facebook_likes') {
        const spans = document.querySelectorAll('span[dir="auto"]');
        for (let span of spans) {
          let text = span.innerText.trim();
          if (text && /^[0-9,.]+$/.test(text)) {
            targetTextElement = span;
            break;
          }
        }

      // 7. FACEBOOK FOLLOWERS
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

      // 8. TWITTER / X FOLLOWERS
      } else if (platform === 'twitter_followers') {
        const linkFollowers = document.querySelector('a[href*="/verified_followers"]') || 
                              document.querySelector('a[href*="/followers"]');
        if (linkFollowers) {
          const spans = linkFollowers.querySelectorAll('span');
          for (let s of spans) {
            let text = s.innerText.trim();
            if (s.children.length === 0 && /^[0-9,.]+$/.test(text)) {
              targetTextElement = s;
              break;
            }
          }
        }

      // 9. TWITTER / X LIKES (UPDATED UNTUK STRUKTUR UI BARU X)
      } else if (platform === 'twitter_likes') {
        // Prioritas 1: Struktur UI baru X (x-engagement-button + icon-heart / aria-label Menyukai)
        const engagementButtons = document.querySelectorAll('button.x-engagement-button, button[aria-label*="Menyukai"], button[aria-label*="Suka"], button[aria-label*="Like"]');
        
        for (let btn of engagementButtons) {
          const aria = (btn.getAttribute('aria-label') || '').toLowerCase();
          const hasHeartIcon = !!btn.querySelector('use[href="#icon-heart"]');
          
          if (hasHeartIcon || aria.includes('menyukai') || aria.includes('suka') || aria.includes('like')) {
            // Cari elemen khusus angka animasi baru X
            const visualCount = btn.querySelector('.x-animated-count-visual');
            if (visualCount && /^[0-9,.]+$/.test(visualCount.innerText.trim())) {
              targetTextElement = visualCount;
              break;
            }
            
            // Cadangan span terdalam di dalam tombol
            const spans = btn.querySelectorAll('span');
            for (let s of spans) {
              let text = s.innerText.trim();
              if (s.children.length === 0 && /^[0-9,.]+$/.test(text)) {
                targetTextElement = s;
                break;
              }
            }
          }
          if (targetTextElement) break;
        }

        // Prioritas 2 (Fallback): Struktur lama Twitter berbasis data-testid
        if (!targetTextElement) {
          const legacyButtons = document.querySelectorAll('[data-testid="like"], [data-testid="unlike"]');
          for (let btn of legacyButtons) {
            const spans = btn.querySelectorAll('span');
            for (let s of spans) {
              let text = s.innerText.trim();
              if (s.children.length === 0 && /^[0-9,.]+$/.test(text)) {
                targetTextElement = s;
                break;
              }
            }
            if (targetTextElement) break;
          }
        }
      

      // 10. THREADS FOLLOWERS (BARU)
      } else if (platform === 'threads_followers') {
        const spans = document.querySelectorAll('span[dir="auto"]');
        for (let s of spans) {
          const textLower = s.innerText.toLowerCase();
          if (textLower.includes('followers') || textLower.includes('pengikut')) {
            const titleSpan = s.querySelector('span[title]');
            if (titleSpan) {
              targetTextElement = titleSpan;
              break;
            }
          }
        }

      // 11. THREADS LIKES (BARU)
      } else if (platform === 'threads_likes') {
        // Prioritas 1: Cari SVG ikon Like/Unlike Threads dan naik ke tombol pembungkusnya
        const likeSvg = document.querySelector('svg[aria-label="Like"], svg[aria-label="Unlike"], svg[aria-label="Suka"], svg[aria-label="Batal suka"]');
        if (likeSvg) {
          const btnContainer = likeSvg.closest('div[role="button"]');
          if (btnContainer) {
            const spans = btnContainer.querySelectorAll('span');
            for (let s of spans) {
              let text = s.innerText.trim();
              if (s.children.length === 0 && /^[0-9,.]+$/.test(text)) {
                targetTextElement = s;
                break;
              }
            }
          }
        }

        // Prioritas 2: Fallback langsung ke class spesifik span angka yang diberikan
        if (!targetTextElement) {
          const targetSpans = document.querySelectorAll('div[style*="--x-width"] span.x1o0tod');
          for (let s of targetSpans) {
            let text = s.innerText.trim();
            if (s.children.length === 0 && /^[0-9,.]+$/.test(text)) {
              targetTextElement = s;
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

        if (/[kmb]|rb|jt/i.test(teksSekarang)) {
          console.log("Increment dilewati karena berformat singkatan: " + teksSekarang);
          return true; 
        }

        let angkaSekarang = parseInt(teksSekarang.replace(/[.,]/g, '')) || 0;
        let totalBaru = angkaSekarang + tambahan;
        
        // Format pemisah ribuan disesuaikan dengan platform (Threads & IG memakai koma/format US, Twitter/FB memakai titik/ID)
        let localeFormat = (platform === 'threads_followers' || platform === 'threads_likes' || platform.startsWith('instagram')) ? 'en-US' : 'id-ID';
        let totalBaruFormat = totalBaru.toLocaleString(localeFormat);
        
        targetTextElement.innerText = totalBaruFormat + suffix;
        
        if (platform === 'instagram_followers') {
          const parentSpan = targetTextElement.closest('span[title]');
          if (parentSpan) parentSpan.setAttribute('title', totalBaruFormat);
        } else if (platform === 'threads_followers') {
          targetTextElement.setAttribute('title', totalBaruFormat);
        }
        return true;
      } else {
        alert(`Elemen angka untuk [${platform}] tidak ditemukan! Pastikan elemen target terlihat di layar.`);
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