/* התראות push ל-BAR TUV דרך OneSignal. נטען בדפים index.html ו-admin.html */
(function () {
  var APP_ID = "93cbe324-feb0-4dbb-bef5-2792a813d91d";
  var BASE = location.pathname.replace(/[^\/]*$/, ""); // למשל /bartuv/
  var OS = null, tags = {};

  var sdk = document.createElement("script");
  sdk.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
  sdk.defer = true;
  document.head.appendChild(sdk);

  var css = document.createElement("style");
  css.textContent = "#btpush{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);left:10px;z-index:99;display:flex;align-items:center;gap:6px;" +
    "background:#fff;color:#000;border-radius:999px;padding:7px 8px 7px 14px;font:800 14px Heebo,Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.6);direction:rtl;max-width:75vw}" +
    "#btpush[hidden]{display:none}#btpush button{border:0;background:none;font:inherit;color:inherit;padding:2px 4px;cursor:pointer}#btpush .x{opacity:.5;font-size:16px}";
  document.head.appendChild(css);

  var bar = document.createElement("div"), main = document.createElement("button"), close = document.createElement("button");
  bar.id = "btpush"; bar.hidden = true; close.className = "x"; close.textContent = "✕"; close.setAttribute("aria-label", "סגירה");
  bar.appendChild(main); bar.appendChild(close);
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(bar); });

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);

  function render() {
    if (store("bt_push_hide") === "1") { bar.hidden = true; return; }
    if (isIOS && !standalone) { main.textContent = "📲 להתראות: הוסיפו למסך הבית ופתחו משם"; main.onclick = null; bar.hidden = false; return; }
    if (!OS) { bar.hidden = true; return; }
    var ok = false, granted = false;
    try { ok = OS.Notifications.isPushSupported(); granted = OS.Notifications.permission === true; } catch (e) {}
    if (!ok || granted) { bar.hidden = true; return; }
    main.textContent = "🔔 הפעלת התראות";
    main.onclick = function () {
      OS.Notifications.requestPermission().then(render, render);
    };
    bar.hidden = false;
  }
  close.onclick = function () { store("bt_push_hide", "1"); bar.hidden = true; };

  function applyTags() {
    if (!OS || !Object.keys(tags).length) return;
    try { OS.User.addTags(tags); } catch (e) {}
  }

  // האפליקציה (בתוך המסגרת) מודיעה מי נכנס, ואנחנו מתייגים את המכשיר: emp=שם העובד, admin=1
  window.addEventListener("message", function (e) {
    var host = "";
    try { host = new URL(e.origin).hostname; } catch (x) {}
    if (!/\.googleusercontent\.com$/.test(host)) return;
    // רק הודעות שמגיעות מתוך האפליקציה שבמסגרת שלנו
    var frame = document.getElementById("app"), w = e.source, ok = false;
    for (var i = 0; i < 6 && w; i++) {
      if (frame && w === frame.contentWindow) { ok = true; break; }
      try { if (w === w.parent) break; w = w.parent; } catch (x) { break; }
    }
    if (!ok) return;
    var d = e.data;
    if (d && d.bartuv === "reload") { location.reload(); return; } // גרסה חדשה של האפליקציה
    if (!d || d.bartuv !== "login") return;
    if (d.emp) tags.emp = String(d.emp).slice(0, 60);
    if (d.admin) tags.admin = "1";
    applyTags();
  });

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function (OneSignal) {
    try {
      await OneSignal.init({
        appId: APP_ID,
        serviceWorkerPath: BASE.slice(1) + "OneSignalSDKWorker.js",
        serviceWorkerParam: { scope: BASE }
      });
    } catch (e) { console.log("push init failed", e); render(); return; }
    OS = OneSignal;
    try { OneSignal.Notifications.addEventListener("permissionChange", render); } catch (e) {}
    applyTags();
    render();
  });
  render();
})();
