
(() => {
  const script = document.currentScript;
  const companyId = script?.dataset.companyId;
  const turnstileSiteKey = script?.dataset.turnstileSiteKey || "";
  const apiUrl = (script?.dataset.apiUrl || "").replace(/\/+$/, "");

  if (!companyId || !apiUrl) {
    console.error("Lory AI: Missing configuration");
    return;
  }

  if (document.getElementById("lory-ai-widget")) return;

  const host = document.createElement("div");
  host.id = "lory-ai-widget";
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        --brand: #2563EB;
        font-family: Arial, sans-serif;
        direction: rtl;
      }

      * { box-sizing: border-box; }

      .launcher {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 2147483647;
        background: var(--brand);
        color: white;
        border: none;
        border-radius: 50px;
        padding: 15px 22px;
        font-size: 16px;
        cursor: pointer;
        box-shadow: 0 5px 20px #0003;
      }

      .panel {
        display: none;
        position: fixed;
        right: 20px;
        bottom: 85px;
        width: 360px;
        max-width: calc(100vw - 24px);
        height: 490px;
        max-height: calc(100dvh - 110px);
        background: white;
        color: #172033;
        border-radius: 16px;
        overflow: hidden;
        z-index: 2147483647;
        box-shadow: 0 8px 35px #0003;
        flex-direction: column;
      }

      .panel.open { display: flex; }

      .header {
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--brand);
        color: white;
        padding: 15px;
      }

      .logo {
        display: none;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        object-fit: contain;
        background: white;
      }

      .title {
        flex: 1;
        font-weight: bold;
      }

      .close {
        background: transparent;
        color: white;
        border: none;
        font-size: 25px;
        cursor: pointer;
      }

      .messages {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
        overflow-y: auto;
        padding: 15px;
        background: #f7f9fc;
      }

      .bubble {
        max-width: 88%;
        padding: 10px 13px;
        border-radius: 12px;
        font-size: 14px;
        line-height: 1.7;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .bot {
        align-self: flex-start;
        background: white;
        border: 1px solid #e5e7eb;
      }

      .user {
        align-self: flex-end;
        background: var(--brand);
        color: white;
      }

      .form {
        display: flex;
        gap: 8px;
        padding: 10px;
        border-top: 1px solid #eee;
      }

      .input {
        flex: 1;
        min-width: 0;
        padding: 11px;
        border: 1px solid #ddd;
        border-radius: 9px;
        font-size: 14px;
      }

      .send {
        background: var(--brand);
        color: white;
        border: none;
        border-radius: 9px;
        padding: 10px 16px;
        cursor: pointer;
      }

      .send:disabled {
        opacity: .5;
        cursor: wait;
      }

      @media (max-width: 480px) {
        .panel {
          right: 12px;
          bottom: 80px;
          width: calc(100vw - 24px);
        }

        .launcher {
          right: 12px;
          bottom: 12px;
        }
      }
    </style>

    <button class="launcher" type="button">
      تحدث معنا 💬
    </button>

    <section class="panel" role="dialog"
      aria-label="محادثة خدمة العملاء">

      <div class="header">
        <img class="logo" alt="شعار الشركة">
        <span class="title">Lory AI</span>
        <button class="close" type="button"
          aria-label="إغلاق">×</button>
      </div>

      <div class="messages" role="log"
        aria-live="polite"></div>

      <div class="lory-turnstile-slot"></div>
      <form class="form">
        <input class="input" type="text"
          maxlength="500"
          placeholder="اكتب سؤالك هنا..."
          aria-label="سؤالك" required>

        <button class="send" type="submit">
          إرسال
        </button>
      </form>
    </section>
  `;

  const $ = selector => shadow.querySelector(selector);
  const panel = $(".panel");
  const messages = $(".messages");
  const input = $(".input");
  const send = $(".send");

  // LORY_TURNSTILE_RENDER
  const turnstileSlot = $(".lory-turnstile-slot");
  let loryTurnstileId = null;
  let lastSubmittedTurnstileToken = "";

  function showLoryTurnstile() {
    if (!turnstileSiteKey || !turnstileSlot || loryTurnstileId !== null) return;

    const render = () => {
      if (!window.turnstile || loryTurnstileId !== null) return;
      try {
        loryTurnstileId = window.turnstile.render(turnstileSlot, {
          sitekey: turnstileSiteKey,
          theme: "auto",
          size: "flexible"
        });
      } catch (error) {
        console.error("Lory Turnstile error:", error);
      }
    };

    if (window.turnstile) {
      render();
      return;
    }

    let loader = document.querySelector("script[data-lory-turnstile]");
    if (!loader) {
      loader = document.createElement("script");
      loader.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      loader.async = true;
      loader.dataset.loryTurnstile = "1";
      document.head.appendChild(loader);
    }

    loader.addEventListener("load", render, { once: true });
  }


  
const conversationHistory = [];

  function addMessage(text, type = "bot") {
    const bubble = document.createElement("div");
    bubble.className = "bubble " + type;
    bubble.textContent = String(text);
    messages.appendChild(bubble);

if (type === "user" || type === "bot") {
  conversationHistory.push({
    role: type === "user" ? "user" : "assistant",
    content: String(text).slice(0, 500)
  });

  if (conversationHistory.length > 10) {
    conversationHistory.shift();
  }
}

    messages.scrollTop = messages.scrollHeight;
  }

  $(".launcher").addEventListener("click", () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) {
      showLoryTurnstile();
      input.focus();
    }
  });

  $(".close").addEventListener("click", () => {
    panel.classList.remove("open");
  });

  async function loadBranding() {
    try {
      const url = apiUrl + "/widget-config?company_id=" +
        encodeURIComponent(companyId);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Company configuration unavailable");
      }

      const config = await response.json();

      const color = /^#[0-9a-fA-F]{6}$/.test(config.brand_color)
        ? config.brand_color
        : "#2563EB";

      host.style.setProperty("--brand", color);

      $(".title").textContent = config.bot_name || "Lory AI";

      if (
        config.logo_url &&
        /^https:\/\//i.test(config.logo_url)
      ) {
        const logo = $(".logo");
        logo.src = config.logo_url;
        logo.style.display = "block";
        logo.onerror = () => {
          logo.style.display = "none";
        };
      }

      addMessage(
        config.welcome_message ||
        "أهلًا بك! كيف أقدر أساعدك؟"
      );

    } catch {
      addMessage("تعذر الاتصال بالمساعد حاليًا.");
      input.disabled = true;
      send.disabled = true;
    }
  }

const cartStorageKey = `lory_cart_session_${companyId}`;
let cartSessionId = "";

try {
  cartSessionId = sessionStorage.getItem(cartStorageKey) || "";
} catch {
  cartSessionId = "";
}

  $(".form").addEventListener("submit", async event => {
    event.preventDefault();

    const question = input.value.trim();

    if (!question || send.disabled) return;
    // LORY_TURNSTILE_TOKEN
    const turnstileToken =
      loryTurnstileId !== null &&
      typeof window.turnstile?.getResponse === "function"
        ? window.turnstile.getResponse(loryTurnstileId)
        : "";

   if (!turnstileToken) {
  addMessage("يرجى إكمال التحقق الأمني أولاً.", "bot");
  return;
}

if (turnstileToken === lastSubmittedTurnstileToken) {
  window.turnstile?.reset?.(loryTurnstileId);
  addMessage("انتظري تجديد التحقق الأمني ثم أعيدي الإرسال.", "bot");
  return;
}

lastSubmittedTurnstileToken = turnstileToken;


    addMessage(question, "user");
    input.value = "";
    send.disabled = true;

    try {
      const response = await fetch(apiUrl + "/?company_id=" + encodeURIComponent(companyId), {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          company_id: companyId,
          question: question,

session_id: cartSessionId,

history: conversationHistory.slice(0, -1),

          turnstile_token: turnstileToken
        })
      });

      const data = await response.json();
      if (response.ok && typeof data.session_id === "string") {
  cartSessionId = data.session_id;

try {
  sessionStorage.setItem(cartStorageKey, cartSessionId);
} catch {
  // يستمر الويدجت حتى لو تعذر التخزين
}

}
      if (loryTurnstileId !== null && typeof window.turnstile?.reset === "function") {
  window.turnstile.reset(loryTurnstileId);
}

      if (!response.ok) {
        addMessage(data.error || "تعذر إرسال السؤال.");
      } else {
        addMessage(
          data.answer ||
          data.response ||
          data.reply ||
          "تعذر إنشاء الرد."
        );
      }

    } catch {
      addMessage("تعذر الاتصال بالخدمة. حاول مرة أخرى.");

    } finally {
      send.disabled = false;
      input.focus();
    }
  });

  loadBranding();
})();
