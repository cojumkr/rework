(() => {
let pending = null;
const button = document.getElementById('pwaInstall');
if (!button) return;
const standalone = matchMedia('(display-mode: standalone)');
const installed = () => standalone.matches || navigator.standalone === true;
const hide = () => { button.hidden = true; button.style.display = 'none'; };
if (installed()) hide();
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); pending = event;
  if (!installed()) { button.hidden = false; button.style.display = ''; button.textContent = '앱 설치'; }
});
window.addEventListener('appinstalled', () => { pending = null; hide(); });
standalone.addEventListener?.('change', () => { if (installed()) hide(); });
button.addEventListener('click', async () => {
  if (installed()) { hide(); return; }
  if (pending) {
    const event = pending; pending = null; button.disabled = true;
    try { await event.prompt(); const choice = await event.userChoice; if (choice.outcome === 'accepted') hide(); }
    catch (err) { console.warn(err); }
    finally { button.disabled = false; }
    return;
  }
  const ua = navigator.userAgent;
  if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV/i.test(ua)) {
    if (/Android/i.test(ua)) {
      const url = new URL(location.href);
      if (confirm('크롬에서 열어 앱을 설치하시겠습니까? 크롬이 설치되어 있어야 합니다.')) location.href = 'intent://' + url.host + url.pathname + url.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url.href) + ';end';
    } else alert('외부 브라우저로 열기 → Safari → 공유 → 홈 화면에 추가');
  } else if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) alert('Safari 공유 버튼 → 홈 화면에 추가를 선택하세요.');
  else alert('설치 팝업이 아직 준비되지 않았거나 이미 설치되어 있을 수 있습니다. 잠시 후 다시 시도하거나 Chrome/Edge 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택하세요.');
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', {scope:'./'}).catch(console.warn);
})();
