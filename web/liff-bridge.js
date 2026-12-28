/**
 * LINE LIFF 安全橋接模組
 * - 若設定了 BRAND_CONFIG.liffId 且在 LINE App 內開啟：自動抓取用戶暱稱並使用 liff.sendMessages() 直接回傳聊天室。
 * - 若在本機或一般瀏覽器預覽：優雅降級為「一鍵複製訊息」與「LINE 官方帳號跳轉連結」，方便展示與測試。
 */

window.LiffBridge = (function () {
  const state = {
    initialized: false,
    inLineClient: false,
    profileName: "",
    modeLabel: "預覽模式（已內建 LINE LIFF 串接介面）"
  };

  async function init() {
    const cfg = window.BRAND_CONFIG || {};
    if (typeof window.liff !== "undefined" && cfg.liffId) {
      try {
        await window.liff.init({ liffId: cfg.liffId });
        state.initialized = true;
        state.inLineClient = window.liff.isInClient();
        if (window.liff.isLoggedIn()) {
          const profile = await window.liff.getProfile();
          state.profileName = profile.displayName || "";
        }
        state.modeLabel = state.inLineClient
          ? "LINE LIFF 已連線"
          : "💡 建議於 LINE App 內開啟，可直接自動回傳結果給阿銘";
      } catch (err) {
        console.warn("LIFF init fallback:", err);
        state.modeLabel = "💡 網頁瀏覽模式（點下方按鈕可開啟 LINE 找阿銘）";
      }
    }
    return state;
  }

  function closeWindow() {
    if (state.initialized && state.inLineClient && typeof window.liff !== "undefined") {
      try {
        window.liff.closeWindow();
      } catch (_) {}
    }
  }

  function normalizeLineId(rawId) {
    const clean = String(rawId || "@424znlyf").trim().replace(/^@+/, "");
    return `@${clean}`;
  }

  function buildOaMessageUrl(messageText) {
    // LINE 官方規格：oaMessage 網址中的 @ 必須保持原字元，不可編碼成 %40，否則會顯示「無法找到該用戶」
    const id = normalizeLineId(window.BRAND_CONFIG && window.BRAND_CONFIG.lineOfficialId);
    const text = encodeURIComponent(messageText || "");
    return `https://line.me/R/oaMessage/${id}/?${text}`;
  }

  function buildAddFriendUrl() {
    const id = normalizeLineId(window.BRAND_CONFIG && window.BRAND_CONFIG.lineOfficialId);
    return `https://line.me/R/ti/p/${id}`;
  }

  async function sendToLine(messageText) {
    // 情境 1：正式在 LINE 內開啟 LIFF，直接把訊息送進聊天室
    if (state.initialized && state.inLineClient && typeof window.liff !== "undefined") {
      try {
        await window.liff.sendMessages([{ type: "text", text: messageText }]);
        return { ok: true, method: "liff_send" };
      } catch (err) {
        console.warn("liff.sendMessages failed, fallback:", err);
      }
    }
    // 情境 2：一般瀏覽器或未設定 liffId，回傳預覽／複製／外開連結選項
    return {
      ok: true,
      method: "fallback",
      oaUrl: buildOaMessageUrl(messageText),
      messageText
    };
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  return {
    init,
    getState: () => ({ ...state }),
    sendToLine,
    closeWindow,
    copyText,
    buildOaMessageUrl,
    buildAddFriendUrl
  };
})();
