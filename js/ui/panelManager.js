/**
 * Panel Manager
 * Manages info panels, modals, and slide-out panels
 */

import { $, trapFocus } from './helpers.js';

let activePanel = null;
let previousFocus = null;
let focusTrapCleanup = null;

/**
 * Open a panel
 * @param {string} panelId - Panel element ID
 * @param {Object} options - { modal, focusFirst, onClose }
 */
export function openPanel(panelId, options = {}) {
    const panel = $(panelId);
    if (!panel) return;

    const { modal = false, focusFirst = true, onClose = null } = options;

    // Close any existing panel
    if (activePanel && activePanel !== panelId) {
        closePanel(activePanel);
    }

    // Store current focus for restoration
    previousFocus = document.activeElement;

    // Add open state
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');

    // Add modal overlay if needed
    if (modal) {
        panel.classList.add('modal');
        document.body.classList.add('panel-open');

        // Create overlay if it doesn't exist
        let overlay = $('panel-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'panel-overlay';
            overlay.className = 'panel-overlay';
            document.body.appendChild(overlay);
        }
        overlay.classList.add('visible');
        overlay.onclick = () => closePanel(panelId);
    }

    // Set up focus trap
    focusTrapCleanup = trapFocus(panel);

    // Focus first focusable element
    if (focusFirst) {
        const focusable = panel.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusable) {
            setTimeout(() => focusable.focus(), 50);
        }
    }

    // Store panel state
    activePanel = panelId;
    panel._onClose = onClose;

    // Handle Escape key
    panel._escHandler = (e) => {
        if (e.key === 'Escape') {
            closePanel(panelId);
        }
    };
    document.addEventListener('keydown', panel._escHandler);
}

/**
 * Close a panel
 * @param {string} panelId - Panel element ID
 */
export function closePanel(panelId) {
    const panel = $(panelId || activePanel);
    if (!panel) return;

    // Remove open state
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');

    // Remove modal state
    if (panel.classList.contains('modal')) {
        panel.classList.remove('modal');
        document.body.classList.remove('panel-open');

        const overlay = $('panel-overlay');
        if (overlay) {
            overlay.classList.remove('visible');
        }
    }

    // Clean up focus trap
    if (focusTrapCleanup) {
        focusTrapCleanup();
        focusTrapCleanup = null;
    }

    // Remove escape handler
    if (panel._escHandler) {
        document.removeEventListener('keydown', panel._escHandler);
        panel._escHandler = null;
    }

    // Call onClose callback
    if (panel._onClose) {
        panel._onClose();
        panel._onClose = null;
    }

    // Restore focus
    if (previousFocus && previousFocus.focus) {
        previousFocus.focus();
        previousFocus = null;
    }

    activePanel = null;
}

/**
 * Toggle a panel
 * @param {string} panelId - Panel element ID
 * @param {Object} options - Panel options
 */
export function togglePanel(panelId, options = {}) {
    const panel = $(panelId);
    if (!panel) return;

    if (panel.classList.contains('open')) {
        closePanel(panelId);
    } else {
        openPanel(panelId, options);
    }
}

/**
 * Check if a panel is open
 * @param {string} panelId - Panel element ID
 * @returns {boolean}
 */
export function isPanelOpen(panelId) {
    const panel = $(panelId);
    return panel?.classList.contains('open') || false;
}

/**
 * Get the currently active panel ID
 * @returns {string|null}
 */
export function getActivePanel() {
    return activePanel;
}

/**
 * Update panel content
 * @param {string} panelId - Panel element ID
 * @param {string} contentId - Content container ID within panel
 * @param {string|HTMLElement} content - Content to set
 */
export function updatePanelContent(panelId, contentId, content) {
    const panel = $(panelId);
    if (!panel) return;

    const container = panel.querySelector(`#${contentId}`) || panel.querySelector('.panel-content');
    if (!container) return;

    if (typeof content === 'string') {
        container.innerHTML = content;
    } else if (content instanceof HTMLElement) {
        container.innerHTML = '';
        container.appendChild(content);
    }
}

/**
 * Show a quick info panel with material/glossary details
 * @param {Object} data - { title, description, details, references }
 * @param {HTMLElement} anchor - Element to position near (optional)
 */
export function showInfoPanel(data, anchor = null) {
    let panel = $('info-panel');

    // Create panel if it doesn't exist
    if (!panel) {
        panel = document.createElement('aside');
        panel.id = 'info-panel';
        panel.className = 'info-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-hidden', 'true');

        panel.innerHTML = `
            <header class="info-panel-header">
                <h3 id="info-panel-title"></h3>
                <button type="button" class="info-panel-close" aria-label="Close">&times;</button>
            </header>
            <div class="info-panel-content">
                <p id="info-panel-description"></p>
                <div id="info-panel-details"></div>
                <div id="info-panel-references"></div>
            </div>
        `;

        document.body.appendChild(panel);

        // Close button handler
        panel.querySelector('.info-panel-close').addEventListener('click', () => {
            closePanel('info-panel');
        });
    }

    // Populate content
    const titleEl = panel.querySelector('#info-panel-title');
    const descEl = panel.querySelector('#info-panel-description');
    const detailsEl = panel.querySelector('#info-panel-details');
    const refsEl = panel.querySelector('#info-panel-references');

    titleEl.textContent = data.title || '';
    descEl.textContent = data.description || '';

    if (data.details) {
        detailsEl.innerHTML = data.details;
        detailsEl.style.display = 'block';
    } else {
        detailsEl.style.display = 'none';
    }

    if (data.references?.length > 0) {
        refsEl.innerHTML = '<h4>References</h4><ul>' +
            data.references.map(ref => `<li>${ref.source}: ${ref.section}</li>`).join('') +
            '</ul>';
        refsEl.style.display = 'block';
    } else {
        refsEl.style.display = 'none';
    }

    openPanel('info-panel', { modal: false });
}
