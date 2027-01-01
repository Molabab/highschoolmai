document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // GOOGLE APPS SCRIPT URL
    // ==========================================
    const NOTICE_SCRIPT_URL =
        "https://script.google.com/macros/s/AKfycbzOQs2zxBOTutj1Hm0ojFBAkT28O8Ye5_tzq8jRBqmx4Av_cNOz6MnADTEcxUlR5mqMXQ/exec";

    // ==========================================
    // MOBILE MENU TOGGLE
    // ==========================================
    const menuBtn = document.getElementById("menuBtn");
    const navbar = document.getElementById("navbar");

    if (menuBtn && navbar) {
        menuBtn.addEventListener("click", () => {
            navbar.classList.toggle("open");
        });

        navbar.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navbar.classList.remove("open");
            });
        });
    }

    // ==========================================
    // HERO BACKGROUND SLIDER
    // ==========================================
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

    // ==========================================
    // STICKY HEADER & BACK TO TOP
    // ==========================================
    const header = document.getElementById("siteHeader");
    const topBtn = document.getElementById("topBtn");

    window.addEventListener("scroll", () => {
        if (header) {
            header.classList.toggle("scrolled", window.scrollY > 40);
        }

        if (topBtn) {
            topBtn.style.display = window.scrollY > 400 ? "block" : "none";
        }
    });

    if (topBtn) {
        topBtn.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }

    // ==========================================
    // SCROLL REVEAL ANIMATION
    // ==========================================
    const reveals = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                }
            });
        }, { threshold: 0.15 });

        reveals.forEach(el => observer.observe(el));
    } else {
        reveals.forEach(el => el.classList.add("active"));
    }

    // ==========================================
    // COUNTER ANIMATION
    // ==========================================
    const counters = document.querySelectorAll(".counter-item h3");
    let counterDone = false;
    const counterSection = document.querySelector(".counter-section");

    if (counterSection && "IntersectionObserver" in window) {
        const counterObserver = new IntersectionObserver(entries => {
            if (counterDone || !entries[0].isIntersecting) return;
            counterDone = true;

            counters.forEach(el => {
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

        counterObserver.observe(counterSection);
    }

    // ==========================================
    // HTML SECURITY
    // ==========================================
    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // ==========================================
    // OFFICIAL LIVE NOTICE BOARD
    // ==========================================

async function loadSchoolNotices() {
    const loadingEl = document.getElementById("noticeLoading");
    const listEl = document.getElementById("noticeList");

    if (!loadingEl || !listEl) return;

    try {
        const response = await fetch(
            NOTICE_SCRIPT_URL + "?action=getNotifications&t=" + Date.now(),
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Server Error: " + response.status);
        }

        const responseText = await response.text();
        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            throw new Error("Google Sheet returned invalid JSON");
        }

        if (!result.success) {
            throw new Error(result.message || "Unable to load notifications");
        }

        const notices = result.notifications || [];

        if (!notices.length) {
            listEl.innerHTML = `
                <div class="notice-item" style="padding:15px;text-align:center;color:#666;">
                    अभी कोई नया नोटिफिकेशन उपलब्ध नहीं है।
                </div>
            `;

            loadingEl.style.display = "none";
            listEl.style.display = "block";
            return;
        }

        listEl.innerHTML = notices.map(notice => {
            const title = escapeHtml(notice.title);
            const message = escapeHtml(notice.message);
            const date = escapeHtml(notice.date || "");

            // Har notification ka apna URL check hoga
            let safeLink = "";

            if (notice.link) {
                try {
                    const parsedUrl = new URL(notice.link);

                    if (
                        parsedUrl.protocol === "https:" ||
                        parsedUrl.protocol === "http:"
                    ) {
                        safeLink = escapeHtml(parsedUrl.href);
                    }
                } catch (error) {
                    safeLink = "";
                }
            }

            const content = `
                <div class="notice-item-content">
                    <div class="notice-heading">
                        <strong>
                            <i class="fa-solid fa-bell" style="color:#e63946;margin-right:6px;"></i>
                            ${title}
                        </strong>
                        <span class="notice-date">${date}</span>
                    </div>
                    <p class="notice-message">${message}</p>
                </div>
            `;

            // URL hai to poora notification clickable hoga
            if (safeLink) {
                return `
                    <a class="notice-item"
                       href="${safeLink}"
                       target="_blank"
                       rel="noopener noreferrer"
                       style="display:block;color:inherit;text-decoration:none;cursor:pointer;">
                        ${content}
                    </a>
                `;
            }

            // URL nahi hai to normal notification
            return `
                <div class="notice-item">
                    ${content}
                </div>
            `;

        }).join("");

        loadingEl.style.display = "none";
        listEl.style.display = "flex";

    } catch (error) {
        console.error("Notice Board Error:", error);

        loadingEl.textContent =
            "नोटिफिकेशन लोड नहीं हो सका। कृपया कुछ समय बाद पुनः प्रयास करें।";

        loadingEl.style.display = "block";
    }
}


    loadSchoolNotices();

    setInterval(() => {
        loadSchoolNotices();
    }, 60000);

});
