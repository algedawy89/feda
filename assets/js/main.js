// ==================== DATA FETCHING ====================
async function fetchData(spes = null, parent = "") {
    try {
        if (spes) {
            if (parent) parent += "/";
            const response = await fetch(`data/${parent}${spes}.json`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } else {
            const [photographerResponse, packagesResponse] = await Promise.all([
                fetch('data/photographer_info.json'),
                fetch('data/packages.json')
            ]);
            const photographerData = await photographerResponse.json();
            const packagesData = await packagesResponse.json();
            return { photographerData, packagesData };
        }
    } catch (error) {
        console.error("حدث خطأ أثناء جلب البيانات:", error);
        return null;
    }
}

// ==================== THEME SETTINGS (localStorage) ====================
const THEME_STORAGE_KEY = 'site_theme';

function getStoredTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return 'dark';
}

function applyTheme(theme) {
    const isDark = theme === 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);

    if (document.body) {
        document.body.classList.toggle('dark', isDark);
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#090807' : '#FAF7F2');
    }

    document.querySelectorAll('[data-theme-icon]').forEach(icon => {
        icon.className = isDark ? 'fas fa-sun text-lg' : 'fas fa-moon text-lg';
    });

    document.querySelectorAll('[data-theme-label]').forEach(label => {
        label.textContent = isDark ? 'الوضع الفاتح' : 'الوضع الداكن';
    });

    document.querySelectorAll('[data-theme-badge]').forEach(badge => {
        badge.textContent = isDark ? 'داكن' : 'فاتح';
    });
}

function toggleTheme() {
    const current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (e) {}
    applyTheme(next);
    showToast(next === 'dark' ? 'تم تفعيل الوضع الداكن الفاخر' : 'تم تفعيل الوضع الفاتح الأنيق', next === 'dark' ? 'fa-moon' : 'fa-sun');
}

// Apply immediately before DOMContentLoaded to avoid flicker
applyTheme(getStoredTheme());

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, icon = 'fa-check-circle') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.innerHTML = `<i class="fas ${icon} text-[#DABE7F]"></i><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

function copyText(text, customMessage = 'تم نسخ رقم الحساب بنجاح') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast(customMessage, 'fa-copy');
        }).catch(() => {
            fallbackCopy(text, customMessage);
        });
    } else {
        fallbackCopy(text, customMessage);
    }
}

function fallbackCopy(text, customMessage) {
    const input = document.createElement('textarea');
    input.value = text;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try {
        document.execCommand('copy');
        showToast(customMessage, 'fa-copy');
    } catch (e) {
        showToast('تعذر النسخ، يرجى النسخ يدوياً', 'fa-exclamation-circle');
    }
    input.remove();
}

// Keep global copy() alias for existing inline onclick handlers
function copy(text) {
    copyText(text);
}

// ==================== SCROLL REVEAL ENGINE ====================
let revealObserver = null;

function ensureRevealObserver() {
    if (revealObserver) return revealObserver;
    revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const delay = entry.target.dataset.delay || '0';
                entry.target.style.transitionDelay = `${delay}ms`;
                entry.target.classList.add('revealed');
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08,
        rootMargin: '0px 0px -30px 0px'
    });
    return revealObserver;
}

function observeReveals(root = document) {
    const observer = ensureRevealObserver();
    const elements = root.querySelectorAll('.reveal:not(.revealed)');
    elements.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
            const delay = el.dataset.delay || '0';
            el.style.transitionDelay = `${delay}ms`;
            el.classList.add('revealed');
        } else {
            observer.observe(el);
        }
    });
}

// ==================== SCROLL CHROME (Progress, Header, BackToTop) ====================
function initScrollChrome() {
    if (!document.getElementById('scroll-progress')) {
        const bar = document.createElement('div');
        bar.id = 'scroll-progress';
        document.body.prepend(bar);
    }

    if (!document.getElementById('back-to-top')) {
        const btn = document.createElement('button');
        btn.id = 'back-to-top';
        btn.setAttribute('aria-label', 'العودة للأعلى');
        btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        document.body.appendChild(btn);
    }

    const header = document.getElementById('header');
    const progressBar = document.getElementById('scroll-progress');
    const backToTop = document.getElementById('back-to-top');

    const onScroll = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

        if (progressBar) progressBar.style.width = `${progress}%`;
        if (header) header.classList.toggle('header-scrolled', scrollTop > 40);
        if (backToTop) backToTop.classList.toggle('visible', scrollTop > 360);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

// ==================== MOBILE MENU ====================
function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const closeMobileMenu = document.getElementById('close-mobile-menu');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileOverlay = document.getElementById('mobile-overlay');

    if (!mobileMenuBtn || !mobileMenu) return;

    const openMenu = () => {
        mobileMenu.classList.add('active');
        if (mobileOverlay) mobileOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
        mobileMenu.classList.remove('active');
        if (mobileOverlay) mobileOverlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    mobileMenuBtn.addEventListener('click', openMenu);
    if (closeMobileMenu) closeMobileMenu.addEventListener('click', closeMenu);
    if (mobileOverlay) mobileOverlay.addEventListener('click', closeMenu);

    document.querySelectorAll('.mobile-nav-link').forEach(link => {
        link.addEventListener('click', closeMenu);
    });
}

// ==================== LOADER HELPER ====================
function hideLoader() {
    const loader = document.getElementById('loader');
    if (loader && !loader.classList.contains('fade-out')) {
        loader.classList.add('fade-out');
        setTimeout(() => loader.classList.add('hidden'), 450);
    }
}

// ==================== SHARED INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getStoredTheme());
    initScrollChrome();
    initMobileMenu();

    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
        btn.addEventListener('click', toggleTheme);
    });

    observeReveals(document);
});
