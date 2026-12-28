/**
 * 「熱能養生找阿銘」LINE 官方網頁 / LIFF 主互動邏輯
 */

(function () {
  const state = {
    activeTab: "home",
    quizStep: 0,
    quizAnswers: [],
    selectedServiceId: "consult",
    shopCategory: "all"
  };

  // DOM 參考
  const sections = document.querySelectorAll(".page-section");
  const navItems = document.querySelectorAll(".bottom-nav .nav-item");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modalBackdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 切換主分頁（支援 LINE 圖文選單 URL 參數 ?tab=quiz 等）
  function switchTab(tabName) {
    const validTabs = ["home", "quiz", "booking", "shop", "articles"];
    const target = validTabs.includes(tabName) ? tabName : "home";
    state.activeTab = target;

    sections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === `page-${target}`);
    });
    navItems.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === target);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 共用：送出訊息至 LINE（或開啟預覽複製確認視窗）
  async function handleLineDispatch(title, messageText) {
    const res = await window.LiffBridge.sendToLine(messageText);
    if (res.method === "liff_send") {
      showToast("已傳送給阿銘！即將返回 LINE 聊天室...");
      setTimeout(() => {
        window.LiffBridge.closeWindow();
      }, 1200);
      return;
    }

    openModal(
      title,
      `
        <p style="margin:0 0 8px; font-size:14px; color:var(--ink-secondary);">
          正式串接 LIFF 後會直接自動送入 LINE 聊天室；在預覽模式下，你可以一鍵複製下方整理好的內容，或直接開啟 LINE 傳給阿銘：
        </p>
        <div class="line-preview-box">${escapeHtml(messageText)}</div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button type="button" class="btn-line" id="modal-open-line-btn">💬 開啟 LINE 傳送給阿銘</button>
          <button type="button" class="btn-outline" id="modal-copy-msg-btn">📋 一鍵複製這段內容</button>
        </div>
      `
    );

    document.getElementById("modal-copy-msg-btn").addEventListener("click", async () => {
      await window.LiffBridge.copyText(messageText);
      showToast("已複製！貼到阿銘的 LINE 聊天室即可");
    });

    document.getElementById("modal-open-line-btn").addEventListener("click", () => {
      window.open(res.oaUrl, "_blank", "noopener");
      showToast("正在開啟 LINE 官方帳號...");
    });
  }

  // ==================== 1. 首頁渲染 ====================
  function renderHomeTestimonials() {
    const wrap = document.getElementById("home-testimonials");
    wrap.innerHTML = window.TESTIMONIALS.map(
      (item) => `
        <article class="testimonial-card">
          <div class="testimonial-meta">
            <span class="testimonial-name">${escapeHtml(item.name)}</span>
            <span class="testimonial-tag">${escapeHtml(item.tag)}</span>
          </div>
          <p class="testimonial-quote">「${escapeHtml(item.quote)}」</p>
        </article>
      `
    ).join("");
  }

  // ==================== 2. 1 分鐘溫熱保養快篩 ====================
  function renderQuiz() {
    const container = document.getElementById("quiz-container");
    const questions = window.QUIZ_QUESTIONS;

    if (state.quizStep < questions.length) {
      const q = questions[state.quizStep];
      const progressPct = Math.round(((state.quizStep + 1) / questions.length) * 100);

      container.innerHTML = `
        <div class="quiz-progress-wrap">
          <div class="quiz-progress-meta">
            <span>第 ${state.quizStep + 1} 題／共 ${questions.length} 題</span>
            <span>${progressPct}%</span>
          </div>
          <div class="quiz-progress-track">
            <div class="quiz-progress-fill" style="width:${progressPct}%"></div>
          </div>
        </div>
        <h2 class="quiz-question-title">${escapeHtml(q.title)}</h2>
        <p class="quiz-question-sub">${escapeHtml(q.subtitle)}</p>
        <div class="quiz-options">
          ${q.options
            .map(
              (opt, idx) => `
                <button type="button" class="quiz-option-btn" data-opt-idx="${idx}">
                  ${escapeHtml(opt.label)}
                </button>
              `
            )
            .join("")}
        </div>
        ${
          state.quizStep > 0
            ? `<button type="button" class="section-link" id="quiz-prev-btn" style="margin-top:14px;">← 返回上一題</button>`
            : ""
        }
      `;

      container.querySelectorAll(".quiz-option-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosen = q.options[Number(btn.dataset.optIdx)];
          state.quizAnswers[state.quizStep] = chosen;
          state.quizStep += 1;
          renderQuiz();
        });
      });

      const prevBtn = document.getElementById("quiz-prev-btn");
      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          state.quizStep = Math.max(0, state.quizStep - 1);
          renderQuiz();
        });
      }
      return;
    }

    // 計算測驗結果（以第 1 題核心痛點加權 + 整體高頻類型）
    const score = { cold: 0, stiff: 0, sleep: 0, elder: 0 };
    state.quizAnswers.forEach((ans, index) => {
      const weight = index === 0 ? 2 : 1;
      score[ans.type] = (score[ans.type] || 0) + weight;
    });

    const winnerKey = Object.keys(score).sort((a, b) => score[b] - score[a])[0] || "cold";
    const result = window.QUIZ_RESULTS[winnerKey];
    const collectedTags = Array.from(
      new Set(["stage_已測驗", result.primaryTag, ...state.quizAnswers.map((a) => a.tag)])
    );

    container.innerHTML = `
      <span class="quiz-result-badge">✨ 你的溫熱保養類型：${escapeHtml(result.badge)}</span>
      <h2 style="margin:0 0 8px; font-size:20px; line-height:1.35;">${escapeHtml(result.title)}</h2>
      <p style="margin:0 0 12px; font-size:14.5px; color:var(--ink-secondary);">${escapeHtml(result.summary)}</p>

      <div style="font-size:13.5px; font-weight:700; margin-bottom:4px;">🔥 阿銘建議優先照顧的 3 個部位：</div>
      <div class="chip-row">
        ${result.focusAreas.map((area) => `<span class="chip">${escapeHtml(area)}</span>`).join("")}
      </div>

      <div style="font-size:13.5px; font-weight:700; margin-bottom:8px;">📋 今晚就能開始的 3 步驟日常儀式：</div>
      <ol class="step-list">
        ${result.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
      </ol>

      <div class="tag-preview-box">
        <strong>🏷️ LINE 分眾標籤自動記錄預覽（供阿銘後台精準服務）：</strong>
        <div class="chip-row" style="margin:8px 0 0;">
          ${collectedTags.map((t) => `<span class="chip chip-sage">#${escapeHtml(t)}</span>`).join("")}
        </div>
      </div>

      <p style="margin:0 0 14px; font-size:14px; color:var(--amber-deep); font-weight:600;">
        💡 ${escapeHtml(result.recommendService)}
      </p>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <button type="button" class="btn-line" id="quiz-send-line-btn">💬 把測驗結果傳給阿銘，領免費建議</button>
        <button type="button" class="btn-primary" id="quiz-go-booking-btn">📅 直接預約 15 分鐘免費保養評估</button>
        <button type="button" class="btn-outline" id="quiz-retry-btn">↻ 重新測驗一次</button>
      </div>
    `;

    document.getElementById("quiz-send-line-btn").addEventListener("click", () => {
      const msg = [
        "【溫熱保養快篩結果】",
        `類型：${result.badge}（${result.title}）`,
        `重點部位：${result.focusAreas.join("、")}`,
        `我的需求標籤：${collectedTags.join(" / ")}`,
        "阿銘你好！剛做完快篩，想再請教你適合我的居家保養建議 😊"
      ].join("\n");
      handleLineDispatch("傳送快篩結果給阿銘", msg);
    });

    document.getElementById("quiz-go-booking-btn").addEventListener("click", () => {
      const noteField = document.getElementById("bk-note");
      if (noteField && !noteField.value.trim()) {
        noteField.value = `快篩結果為「${result.badge}」，想了解適合自己的居家保養順序。`;
      }
      switchTab("booking");
    });

    document.getElementById("quiz-retry-btn").addEventListener("click", () => {
      state.quizStep = 0;
      state.quizAnswers = [];
      renderQuiz();
    });
  }

  // ==================== 3. 預約中心 ====================
  function renderServices() {
    const tabWrap = document.getElementById("service-tabs");
    const detailCard = document.getElementById("service-detail-card");
    const selectEl = document.getElementById("bk-service");

    tabWrap.innerHTML = window.SERVICES.map(
      (srv) => `
        <button type="button" class="service-tab-btn ${srv.id === state.selectedServiceId ? "active" : ""}" data-srv-id="${srv.id}">
          ${srv.id === "consult" ? "線上諮詢" : srv.id === "homevisit" ? "到府體驗" : "小班實作課"}
        </button>
      `
    ).join("");

    const activeSrv = window.SERVICES.find((s) => s.id === state.selectedServiceId) || window.SERVICES[0];

    detailCard.innerHTML = `
      <span class="quiz-result-badge">${escapeHtml(activeSrv.badge)}</span>
      <h2 style="margin:0 0 4px; font-size:19px;">${escapeHtml(activeSrv.name)}</h2>
      <div style="font-size:13px; color:var(--ink-muted);">⏱️ ${escapeHtml(activeSrv.duration)}</div>
      <div class="service-price">${escapeHtml(activeSrv.price)}</div>
      <p style="margin:0; font-size:14.5px; color:var(--ink-secondary);">${escapeHtml(activeSrv.description)}</p>
      <ul class="check-list">
        ${activeSrv.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
      </ul>
    `;

    // 同步下方表單預設選中項目
    if (activeSrv.id === "consult") selectEl.selectedIndex = 0;
    if (activeSrv.id === "homevisit") selectEl.selectedIndex = 1;
    if (activeSrv.id === "course") selectEl.selectedIndex = 2;

    tabWrap.querySelectorAll(".service-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedServiceId = btn.dataset.srvId;
        renderServices();
      });
    });
  }

  function setupBookingForm() {
    const form = document.getElementById("booking-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("bk-name").value.trim();
      const service = document.getElementById("bk-service").value;
      const city = document.getElementById("bk-city").value.trim();
      const time = document.getElementById("bk-time").value;
      const note = document.getElementById("bk-note").value.trim() || "（無特別備註）";

      if (!name || !city) {
        showToast("請填寫稱呼與所在縣市喔！");
        return;
      }

      const bookingMsg = [
        "【熱能養生找阿銘｜線上預約單】",
        `稱呼：${name}`,
        `預約項目：${service}`,
        `所在地區：${city}`,
        `方便時段：${time}`,
        `日常狀況備註：${note}`,
        "再麻煩阿銘確認檔期，謝謝！"
      ].join("\n");

      handleLineDispatch("預約單已產生！", bookingMsg);
    });
  }

  // ==================== 4. 熱能好物館 ====================
  function renderProducts() {
    const listEl = document.getElementById("product-list");
    const items =
      state.shopCategory === "all"
        ? window.PRODUCTS
        : window.PRODUCTS.filter((p) => p.category === state.shopCategory);

    listEl.innerHTML = items
      .map(
        (p) => `
          <article class="product-card">
            <div class="product-img-wrap">
              <img src="${p.image}" alt="${escapeHtml(p.name)}" />
              <span class="product-badge">${escapeHtml(p.badge)}</span>
            </div>
            <div class="product-body">
              <div class="product-cat">${escapeHtml(p.categoryLabel)}</div>
              <h3 class="product-title">${escapeHtml(p.name)}</h3>
              <p class="product-desc">${escapeHtml(p.shortDesc)}</p>
              <div class="product-footer">
                <span class="product-price">${escapeHtml(p.price)}</span>
                <button type="button" class="btn-primary" style="width:auto; padding:10px 16px; font-size:14px;" data-product-id="${p.id}">
                  查看特色與詢問
                </button>
              </div>
            </div>
          </article>
        `
      )
      .join("");

    listEl.querySelectorAll("[data-product-id]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.dataset.productId));
    });
  }

  function openProductModal(productId) {
    const p = window.PRODUCTS.find((item) => item.id === productId);
    if (!p) return;

    openModal(
      p.name,
      `
        <img src="${p.image}" alt="${escapeHtml(p.name)}" style="width:100%; height:180px; object-fit:cover; border-radius:14px; margin-bottom:12px;" />
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="quiz-result-badge" style="margin:0;">${escapeHtml(p.badge)}</span>
          <span class="product-price">${escapeHtml(p.price)}</span>
        </div>
        <p style="margin:0 0 10px; font-size:14.5px; color:var(--ink-secondary);">${escapeHtml(p.shortDesc)}</p>
        <div style="background:var(--bg-soft); padding:10px 12px; border-radius:10px; font-size:13.5px; margin-bottom:12px;">
          <strong>👥 適合對象：</strong>${escapeHtml(p.suitableFor)}
        </div>
        <strong style="font-size:14px;">✨ 產品與售後亮點：</strong>
        <ul class="check-list" style="margin-bottom:12px;">
          ${p.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
        </ul>
        <p style="font-size:12px; color:var(--ink-muted); margin:0 0 16px;">${escapeHtml(p.complianceNote)}</p>
        <button type="button" class="btn-line" id="modal-inquire-product">💬 私訊阿銘詢問這款（免費幫你評估）</button>
      `
    );

    document.getElementById("modal-inquire-product").addEventListener("click", () => {
      const msg = `阿銘你好！我想了解「${p.name}」（${p.price}），想請你幫我看看適不適合我們家使用 😊`;
      handleLineDispatch("私訊阿銘詢問好物", msg);
    });
  }

  function setupShopFilters() {
    document.querySelectorAll("#shop-filters .filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.shopCategory = pill.dataset.cat;
        document.querySelectorAll("#shop-filters .filter-pill").forEach((b) => b.classList.remove("active"));
        pill.classList.add("active");
        renderProducts();
      });
    });

    document.getElementById("shop-ask-aming-btn").addEventListener("click", () => {
      handleLineDispatch(
        "請阿銘幫你挑好物",
        "阿銘你好！我想找適合家裡的熱能保養好物，主要給［自己／長輩］用，最在意［肩頸／腰腹／腳部］，預算大約［填寫預算］，想請你幫我推薦！"
      );
    });
  }

  // ==================== 5. 養生知識庫 ====================
  function renderArticles() {
    const listEl = document.getElementById("article-list");
    listEl.innerHTML = window.ARTICLES.map(
      (a) => `
        <article class="article-card" data-article-id="${a.id}" role="button" tabindex="0">
          <div class="article-meta">
            <span class="article-tag">${escapeHtml(a.tag)}</span>
            <span>${escapeHtml(a.readTime)}</span>
          </div>
          <h3>${escapeHtml(a.title)}</h3>
          <p>${escapeHtml(a.excerpt)}</p>
        </article>
      `
    ).join("");

    listEl.querySelectorAll(".article-card").forEach((card) => {
      card.addEventListener("click", () => openArticleModal(card.dataset.articleId));
    });
  }

  function openArticleModal(articleId) {
    const a = window.ARTICLES.find((item) => item.id === articleId);
    if (!a) return;

    openModal(
      a.tag + "｜阿銘專欄",
      `
        <h2 style="margin:0 0 12px; font-size:19px; line-height:1.4;">${escapeHtml(a.title)}</h2>
        <div style="font-size:15px; color:var(--ink-secondary); line-height:1.8;">
          ${a.body.map((p) => `<p style="margin:0 0 12px;">${escapeHtml(p)}</p>`).join("")}
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; margin-top:16px;">
          <button type="button" class="btn-line" id="modal-share-article">📤 複製重點分享給親友／家族群組</button>
          <button type="button" class="btn-outline" id="modal-article-quiz">✨ 順便做 1 分鐘溫熱保養快篩</button>
        </div>
      `
    );

    document.getElementById("modal-share-article").addEventListener("click", async () => {
      const shareText = `【熱能養生找阿銘分享】${a.title}\n\n${a.excerpt}\n\n想看更多居家溫熱保養法，可以加阿銘官方 LINE：${window.BRAND_CONFIG.lineOfficialId}`;
      await window.LiffBridge.copyText(shareText);
      showToast("已複製文章精華！可直接貼到家族 LINE 群組");
    });

    document.getElementById("modal-article-quiz").addEventListener("click", () => {
      closeModal();
      switchTab("quiz");
    });
  }

  // ==================== 初始化 ====================
  async function initApp() {
    // 1. 綁定導覽列與跳轉按鈕
    navItems.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("brand-home-trigger").addEventListener("click", () => switchTab("home"));
    document.getElementById("hero-quiz-cta").addEventListener("click", () => switchTab("quiz"));

    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => switchTab(el.dataset.jump));
    });

    // 2. 綁定私訊阿銘按鈕
    const directChatMsg = "阿銘你好！我從官方網站點過來的，想請教你居家溫熱保養相關的問題 😊";
    document.getElementById("top-line-btn").addEventListener("click", () => {
      handleLineDispatch("一對一私訊阿銘", directChatMsg);
    });
    document.getElementById("home-direct-line-btn").addEventListener("click", () => {
      handleLineDispatch("一對一私訊阿銘", directChatMsg);
    });

    // 3. 彈窗與提示條控制
    document.getElementById("modal-close").addEventListener("click", closeModal);
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
    document.getElementById("liff-bar-close").addEventListener("click", () => {
      document.getElementById("liff-status-bar").style.display = "none";
    });

    // 4. 渲染各分頁內容
    renderHomeTestimonials();
    renderQuiz();
    renderServices();
    setupBookingForm();
    renderProducts();
    setupShopFilters();
    renderArticles();

    // 5. 解析網址參數與 LIFF liff.state，確保圖文選單深層連結 (?tab=quiz 等) 在 LINE 內外皆正常跳轉
    function getRequestedTab() {
      const params = new URLSearchParams(window.location.search);
      const directTab = params.get("tab");
      if (directTab) return directTab;
      const liffStateParam = params.get("liff.state");
      if (liffStateParam) {
        const cleanQuery = liffStateParam.includes("?")
          ? liffStateParam.split("?")[1]
          : liffStateParam.replace(/^\?/, "");
        const nestedParams = new URLSearchParams(cleanQuery);
        return nestedParams.get("tab");
      }
      return null;
    }

    const initialTab = getRequestedTab();
    if (initialTab) {
      switchTab(initialTab);
    }

    // 6. 初始化 LINE LIFF
    const liffState = await window.LiffBridge.init();
    const afterInitTab = getRequestedTab();
    if (afterInitTab && afterInitTab !== state.activeTab) {
      switchTab(afterInitTab);
    }

    const statusBar = document.getElementById("liff-status-bar");
    if (liffState.inLineClient) {
      // 在真實 LINE App 內開啟時隱藏系統提示列，呈現乾淨原生體驗
      if (statusBar) statusBar.style.display = "none";
    } else {
      document.getElementById("liff-mode-text").textContent = liffState.modeLabel;
    }
    if (liffState.profileName) {
      document.getElementById("greeting-sub").textContent = `哈囉 ${liffState.profileName}，歡迎回來！`;
    }
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();
