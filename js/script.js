document.addEventListener("DOMContentLoaded", function () {
    const NOTICE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzOQs2zxBOTutj1Hm0ojFBAkT28O8Ye5_tzq8jRBqmx4Av_cNOz6MnADTEcxUlR5mqMXQ/exec";

    // Mobile Menu Toggle
    const menuBtn = document.getElementById("menuBtn");
    const navbar = document.getElementById("navbar");
    if (menuBtn && navbar) {
        menuBtn.addEventListener("click", () => {
            navbar.classList.toggle("open");
        });
        navbar.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => navbar.classList.remove("open"));
        });
    }

    // Hero Background Slider
    const hero = document.querySelector(".hero");
    const heroImages = [
        "images/slider1.jpg",
        "images/slider2.jpg",
        "images/slider3.jpg"
    ];
    let imgIdx = 0;
    if (hero) {
        setInterval(() => {
            imgIdx = (imgIdx + 1) % heroImages.length;
            hero.style.backgroundImage = `url('${heroImages[imgIdx]}')`;
        }, 5000);
    }

    // Sticky Header Shadow & Back To Top Button
    const header = document.getElementById("siteHeader");
    const topBtn = document.getElementById("topBtn");
    window.addEventListener("scroll", () => {
        if (header) header.classList.toggle("scrolled", window.scrollY > 40);
        if (topBtn) topBtn.style.display = window.scrollY > 400 ? "block" : "none";
    });
    if (topBtn) {
        topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    }

    // Scroll Reveal Animation
    const reveals = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add("active");
        });
    }, { threshold: 0.15 });
    reveals.forEach((el) => observer.observe(el));

    // Counter Animation
    const counters = document.querySelectorAll(".counter-item h3");
    let counterDone = false;
    const counterObserver = new IntersectionObserver((entries) => {
        if (counterDone || !entries[0].isIntersecting) return;
        counterDone = true;
        counters.forEach((el) => {
            const target = Number(el.dataset.target || 0);
            const suffix = el.dataset.suffix || "";
            let current = 0;
            const step = Math.max(1, Math.ceil(target / 60));
            const timer = setInterval(() => {
                current += step;
                if (current >= target) {
                    el.textContent = target + suffix;
                    clearInterval(timer);
                } else {
                    el.textContent = current + suffix;
                }
            }, 25);
        });
    }, { threshold: 0.3 });
    const counterSection = document.querySelector(".counter-section");
    if (counterSection) counterObserver.observe(counterSection);

    // Dynamic Notice Board from Google Sheet
    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    async function loadPublicNotifications() {
        const loadingEl = document.getElementById("noticeLoading");
        const listEl = document.getElementById("noticeList");
        if (!loadingEl || !listEl) return;

        if (!NOTICE_SCRIPT_URL || NOTICE_SCRIPT_URL.includes("APNA_SCRIPT_URL")) {
            loadingEl.textContent = "Notice Board ready! script.js mein Google Apps Script URL add karein.";
            return;
        }

        try {
            const res = await fetch(`${NOTICE_SCRIPT_URL}?action=getNotifications&mode=public`);
            const json = await res.json();

            if (!json.success || !json.data || json.data.length === 0) {
                loadingEl.textContent = "Abhi koi naya notification nahi hai.";
                return;
            }

            listEl.innerHTML = json.data.map((item) => {
                const title = escapeHtml(item.title);
                const date = escapeHtml(item.date);
                const hasLink = item.link && item.link.trim() !== "";
                const content = hasLink
                    ? `<a href="${escapeHtml(item.link.trim())}" target="_blank" rel="noopener noreferrer">${title}</a><span class="pdf-badge">PDF</span>`
                    : `<span>${title}</span>`;

                return `
                    <div class="notice-item">
                        <i class="fa-solid fa-circle-chevron-right notice-icon"></i>
                        <div>
                            <span class="notice-date">${date}</span>
                            ${content}
                        </div>
                    </div>
                `;
            }).join("");

            const duration = Math.max(12, json.data.length * 4);
            listEl.style.animationDuration = `${duration}s`;
            loadingEl.style.display = "none";
            listEl.style.display = "flex";
        } catch (err) {
            loadingEl.textContent = "Notifications load karne mein samasya aayi.";
            console.error("Notice error:", err);
        }

        // ==========================================
// LIVE NOTICE BOARD LOADER (Google Sheet)
// ==========================================
const NOTICE_SCRIPT_URL = "यहाँ_अपना_GOOGLE_APPS_SCRIPT_URL_डालें";

async function loadSchoolNotices() {
  const loadingEl = document.getElementById("noticeLoading");
  const listEl = document.getElementById("noticeList");
  if (!loadingEl || !listEl) return;

  try {
    const res = await fetch(NOTICE_SCRIPT_URL + "?action=getNotifications");
    const data = await res.json();

    loadingEl.style.display = "none";
    listEl.style.display = "block";

    if (!data.notifications || data.notifications.length === 0) {
      listEl.innerHTML = `
        <div class="notice-item" style="padding: 15px; text-align: center; color: #666;">
          अभी कोई नया नोटिफिकेशन उपलब्ध नहीं है।
        </div>`;
      return;
    }

    listEl.innerHTML = data.notifications.map(n => `
      <div class="notice-item" style="padding: 12px 15px; border-bottom: 1px solid #eee;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <strong style="color: #0b3d91; font-size: 14px;">
            <i class="fa-solid fa-bell" style="color: #e63946; margin-right: 6px;"></i>${n.title}
          </strong>
          <span style="font-size: 11px; background: #eef2ff; color: #1e40af; padding: 2px 8px; border-radius: 12px;">
            ${n.date || ''}
          </span>
        </div>
        <p style="margin: 0; font-size: 13px; color: #333; line-height: 1.5;">${n.message}</p>
      </div>
    `).join("");

  } catch (err) {
    loadingEl.innerHTML = `<span style="color: #d9534f;">नोटिफिकेशन लोड नहीं हो सका।</span>`;
  }
}

document.addEventListener("DOMContentLoaded", loadSchoolNotices);

    }

    loadPublicNotifications();
});
