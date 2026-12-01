/**
 * Floating accessibility button + side drawer.
 * Self-contained: injects its own markup, applies settings as classes / a CSS
 * variable on <html>, and remembers them per browser (localStorage).
 * Only visual (CSS-level) adjustments: it never rewrites page semantics/ARIA,
 * so it does not interfere with screen readers. Styles: css/style.css,
 * section "Accessibility widget".
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'a11y-settings-v1';
    const TEXT_MIN = 100;
    const TEXT_MAX = 150;
    const TEXT_STEP = 10;

    const SECTIONS = [
        {
            title: 'Text',
            items: [
                { key: 'readable', icon: 'font_download', label: 'Readable font' },
                { key: 'spacing', icon: 'format_line_spacing', label: 'Text spacing' },
            ],
        },
        {
            title: 'Colors & highlighting',
            items: [
                { key: 'contrast', icon: 'contrast', label: 'High contrast' },
                { key: 'grayscale', icon: 'filter_b_and_w', label: 'Grayscale' },
                { key: 'links', icon: 'link', label: 'Highlight links' },
                { key: 'headings', icon: 'title', label: 'Highlight headings' },
            ],
        },
        {
            title: 'Reading & navigation',
            items: [
                { key: 'guide', icon: 'horizontal_rule', label: 'Reading guide' },
                { key: 'big-cursor', icon: 'arrow_selector_tool', label: 'Big cursor' },
                { key: 'focus', icon: 'center_focus_strong', label: 'Focus outline' },
                { key: 'no-motion', icon: 'motion_photos_off', label: 'Stop animations' },
            ],
        },
    ];
    const TOGGLE_KEYS = SECTIONS.flatMap(s => s.items.map(i => i.key));

    const root = document.documentElement;
    const ui = { toggles: [] };
    const pausedVideos = new Set();
    let settings = load();

    function load() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            return { text: 100, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
        } catch (e) {
            return { text: 100 };
        }
    }

    function save() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch (e) { /* storage unavailable: settings last for this page only */ }
    }

    function syncVideos() {
        // Pause autoplay videos while "Stop animations" is on; resume only the ones we paused.
        document.querySelectorAll('video[autoplay]').forEach(video => {
            if (settings['no-motion']) {
                if (!video.paused) {
                    video.pause();
                    pausedVideos.add(video);
                }
            } else if (pausedVideos.has(video)) {
                pausedVideos.delete(video);
                const p = video.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        });
    }

    function apply() {
        const text = Math.min(TEXT_MAX, Math.max(TEXT_MIN, Number(settings.text) || 100));
        settings.text = text;
        root.style.setProperty('--a11y-zoom', String(text / 100));
        root.classList.toggle('a11y-text-scaled', text !== 100);
        TOGGLE_KEYS.forEach(key => root.classList.toggle('a11y-' + key, !!settings[key]));
        syncVideos();

        if (!ui.wrap) return;
        ui.textValue.textContent = text + '%';
        ui.textDown.setAttribute('aria-disabled', text <= TEXT_MIN ? 'true' : 'false');
        ui.textUp.setAttribute('aria-disabled', text >= TEXT_MAX ? 'true' : 'false');
        ui.toggles.forEach(btn => btn.setAttribute('aria-pressed', settings[btn.dataset.key] ? 'true' : 'false'));
        ui.fab.classList.toggle('is-active', text !== 100 || TOGGLE_KEYS.some(k => settings[k]));
        ui.guide.hidden = !settings.guide;
    }

    // Partner logos shown on the button and in the drawer header (same order as the home page).
    const LOGOS_HTML = [
        ['assets/המכון להנדסה.png', 'eng'],
        ['assets/volcani_logo.png', 'volcani'],
        ['assets/Logo HAFEL v20230611_0942.png', 'hafel'],
    ].map(([src, key]) => `<img class="a11y-logo-${key}" src="${encodeURI(src)}" alt="">`).join('');

    function build() {
        const wrap = document.createElement('div');
        wrap.className = 'a11y-root';
        wrap.innerHTML = `
            <button type="button" class="a11y-fab" aria-label="Accessibility options"
                aria-expanded="false" aria-controls="a11y-drawer" title="Accessibility">
                <span class="material-symbols-outlined" aria-hidden="true">accessibility_new</span>
                <span class="a11y-logos a11y-fab-logos" aria-hidden="true">${LOGOS_HTML}</span>
            </button>
            <div id="a11y-drawer" class="a11y-drawer" role="dialog" aria-modal="false" aria-labelledby="a11y-title">
                <div class="a11y-drawer-head">
                    <span class="material-symbols-outlined a11y-drawer-icon" aria-hidden="true">accessibility_new</span>
                    <h2 id="a11y-title">Accessibility</h2>
                    <span class="a11y-logos a11y-head-logos" aria-hidden="true">${LOGOS_HTML}</span>
                    <button type="button" class="a11y-close" aria-label="Close accessibility options">
                        <span class="material-symbols-outlined" aria-hidden="true">close</span>
                    </button>
                </div>
                <div class="a11y-drawer-body">
                    <section class="a11y-section" aria-labelledby="a11y-sec-size">
                        <h3 id="a11y-sec-size">Text size</h3>
                        <div class="a11y-stepper" role="group" aria-labelledby="a11y-sec-size">
                            <button type="button" class="a11y-step" data-step="-1" aria-label="Decrease text size">A−</button>
                            <span class="a11y-text-value" aria-live="polite">100%</span>
                            <button type="button" class="a11y-step" data-step="1" aria-label="Increase text size">A+</button>
                        </div>
                    </section>
                    ${SECTIONS.map((s, i) => `
                    <section class="a11y-section" aria-labelledby="a11y-sec-${i}">
                        <h3 id="a11y-sec-${i}">${s.title}</h3>
                        <div class="a11y-grid">
                            ${s.items.map(t => `
                            <button type="button" class="a11y-toggle" data-key="${t.key}" aria-pressed="false">
                                <span class="material-symbols-outlined" aria-hidden="true">${t.icon}</span>
                                <span>${t.label}</span>
                            </button>`).join('')}
                        </div>
                    </section>`).join('')}
                </div>
                <div class="a11y-drawer-foot">
                    <button type="button" class="a11y-reset">
                        <span class="material-symbols-outlined" aria-hidden="true">restart_alt</span>Reset all settings
                    </button>
                    <span class="a11y-status" aria-live="polite"></span>
                </div>
            </div>
            <div class="a11y-reading-guide" aria-hidden="true" hidden></div>
        `;
        document.body.appendChild(wrap);

        ui.wrap = wrap;
        ui.fab = wrap.querySelector('.a11y-fab');
        ui.drawer = wrap.querySelector('.a11y-drawer');
        ui.textValue = wrap.querySelector('.a11y-text-value');
        ui.textDown = wrap.querySelector('.a11y-step[data-step="-1"]');
        ui.textUp = wrap.querySelector('.a11y-step[data-step="1"]');
        ui.toggles = Array.from(wrap.querySelectorAll('.a11y-toggle'));
        ui.status = wrap.querySelector('.a11y-status');
        ui.guide = wrap.querySelector('.a11y-reading-guide');

        ui.fab.addEventListener('click', () => setOpen(!isOpen()));
        wrap.querySelector('.a11y-close').addEventListener('click', () => setOpen(false, true));

        wrap.querySelectorAll('.a11y-step').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.getAttribute('aria-disabled') === 'true') return;
                settings.text = (Number(settings.text) || 100) + Number(btn.dataset.step) * TEXT_STEP;
                apply();
                save();
            });
        });

        ui.toggles.forEach(btn => {
            btn.addEventListener('click', () => {
                settings[btn.dataset.key] = !settings[btn.dataset.key];
                apply();
                save();
            });
        });

        wrap.querySelector('.a11y-reset').addEventListener('click', () => {
            settings = { text: 100 };
            apply();
            save();
            ui.status.textContent = 'All settings were reset.';
            setTimeout(() => { ui.status.textContent = ''; }, 2500);
        });

        wrap.addEventListener('keydown', e => {
            if (e.key === 'Escape' && isOpen()) {
                e.stopPropagation();
                setOpen(false, true);
            }
        });

        document.addEventListener('click', e => {
            if (isOpen() && !wrap.contains(e.target)) setOpen(false);
        });

        document.addEventListener('mousemove', e => {
            if (settings.guide) ui.guide.style.top = e.clientY + 'px';
        }, { passive: true });

        // Keep tabs in sync.
        window.addEventListener('storage', e => {
            if (e.key === STORAGE_KEY) {
                settings = load();
                apply();
            }
        });
    }

    function isOpen() {
        return ui.drawer.classList.contains('is-open');
    }

    function setOpen(open, returnFocus = false) {
        ui.drawer.classList.toggle('is-open', open);
        ui.fab.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
            ui.drawer.querySelector('.a11y-close').focus();
        } else if (returnFocus) {
            ui.fab.focus();
        }
    }

    // Apply saved settings as early as possible to avoid a flash.
    apply();

    function init() {
        build();
        apply();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
