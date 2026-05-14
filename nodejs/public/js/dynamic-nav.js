// Navegação interna sem alterar o URL visível
// Nota: forms são excluídas da navegação AJAX para permitir comportamento normal

(function initURLMasking() {
    const MASK_STORAGE_KEY = 'mask_lastPath';
    const MASK_STATE_KEY = 'maskedPath';

    function readMaskedPathFromCookie() {
        const match = document.cookie.match(new RegExp('(?:^|; )' + MASK_STORAGE_KEY + '=([^;]*)'));
        if (!match) return '';

        try {
            return decodeURIComponent(match[1]);
        } catch {
            return match[1];
        }
    }

    function writeMaskedPath(path) {
        sessionStorage.setItem(MASK_STORAGE_KEY, path);
    }

    function writeHistoryState(path, replace = false) {
        if (!window.history || !window.history.pushState) return;

        const state = { [MASK_STATE_KEY]: path };
        const url = '/';
        if (replace) {
            window.history.replaceState(state, '', url);
        } else {
            window.history.pushState(state, '', url);
        }
    }

    async function renderMaskedPath(path, { updateHistory = false } = {}) {
        if (!path || path === '/') return;

        if (updateHistory) {
            writeHistoryState(path);
        }

        writeMaskedPath(path);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(path, {
            headers: {
                Accept: 'text/html',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        }).finally(() => clearTimeout(timeout));

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const html = await response.text();

        // Parse fetched HTML and replace only the <main> content
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const newMain = doc.querySelector('main');

        if (!newMain) {
            // If no <main> exists in the response, fall back to full navigation
            window.location.href = path;
            return;
        }

        const currentMain = document.querySelector('main');
        if (!currentMain) {
            // If the current document has no <main>, perform a full replace
            document.open();
            document.write(html);
            document.close();
            return;
        }

        currentMain.innerHTML = newMain.innerHTML;

        // Update document title
        const newTitle = doc.querySelector('title');
        if (newTitle && newTitle.textContent) document.title = newTitle.textContent;

        // Update __REAL_PATH marker for future reloads
        try { window.__REAL_PATH = path; } catch (e) { /* ignore */ }

        // Execute scripts inside the new main fragment
        Array.from(newMain.querySelectorAll('script')).forEach((oldScript) => {
            const script = document.createElement('script');
            if (oldScript.src) {
                script.src = oldScript.src;
                script.async = false;
            } else {
                script.textContent = oldScript.textContent;
            }
            document.body.appendChild(script);
            setTimeout(() => script.remove(), 0);
        });

    window.__renderMaskedPath = renderMaskedPath;

    function clearMaskedPath() {
        sessionStorage.removeItem(MASK_STORAGE_KEY);
        document.cookie = `${MASK_STORAGE_KEY}=; path=/; max-age=0; samesite=lax`;
    }

    // __REAL_PATH is set in the EJS templates
    const realPath = window.__REAL_PATH || window.location.pathname;
    const isRoot = realPath === '/' || realPath === '/index' || realPath === '/frontpage';
    
    const sessionSavedPath = sessionStorage.getItem(MASK_STORAGE_KEY);
    const cookieSavedPath = readMaskedPathFromCookie();
    const historyPath = window.history && window.history.state && window.history.state[MASK_STATE_KEY];

    // If we are at the root URL and have a history state (back/forward), restore that page.
    // Do NOT auto-restore cookie-stored paths across sessions to avoid opening random pages on load.
    const restoreCandidate = historyPath || sessionSavedPath;
    if (window.location.pathname === '/' && isRoot && restoreCandidate && restoreCandidate !== '/') {
        // Attempt to render the most recent navigation state (history preferred)
        renderMaskedPath(restoreCandidate).catch(() => {
            window.location.href = restoreCandidate;
        });
        return;
    }

    // Save the real path for future refreshes (only sessionStorage, avoid cross-session cookie persistence)
    if (!isRoot) {
        sessionStorage.setItem(MASK_STORAGE_KEY, realPath);
        writeHistoryState(realPath, true);
    }

    // Mask the visible URL to '/' while retaining masked path in state
    if (window.history.replaceState) {
        const state = (window.history.state && window.history.state[MASK_STATE_KEY]) ? window.history.state : { [MASK_STATE_KEY]: realPath };
        window.history.replaceState(state, '', '/');
    }
})();

window.addEventListener('popstate', function (event) {
    const path = event.state && event.state.maskedPath;
    if (!path || path === '/') return;

    window.__renderMaskedPath(path).catch(() => {
        window.location.href = path;
    });
});

document.addEventListener('click', async function (event) {
    const link = event.target.closest('a[href]');
    if (!link) return;
    
    // If clicking home/root, clear the saved path so the user can actually go home
    const hrefAttr = link.getAttribute('href');
    if (hrefAttr === '/' || hrefAttr === '/index' || hrefAttr === '/frontpage') {
        clearMaskedPath();
    }

    if (link.target || link.hasAttribute('download') || link.dataset.fullNavigation === 'true') return;
    if (link.target || link.hasAttribute('download') || link.dataset.fullNavigation === 'true') return;

    let url;
    try {
        url = new URL(link.href, window.location.href);
    } catch {
        return;
    }

    if (url.origin !== window.location.origin) return;

    // If link points to same pathname+search (only hash differs), let browser handle it
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
        if (url.hash && url.hash !== window.location.hash) {
            // Allow normal hash navigation (scrolling to anchors)
            return;
        }
        // Exact same URL - nothing to do
        return;
    }

    event.preventDefault();

    try {
        await window.__renderMaskedPath(url.pathname + url.search + url.hash, { updateHistory: true });
    } catch (error) {
        console.error('[dynamic-nav] navigation failed, falling back', error);
        window.location.href = url.href;
    }
});

// Permitir que formulários POST funcionem normalmente (sem AJAX)
// Isto garante que o action do formulário é respeitado
document.addEventListener('submit', function (event) {
    const form = event.target;
    if (form.method.toUpperCase() === 'POST') {
        // Deixar o formulário submeter normalmente
        return true;
    }
}, false);

// Delete a course via AJAX
window.deleteCurso = function(id) {
    fetch(`/api/cursos/${id}`, {
        method: 'DELETE',
        headers: {
            'Accept': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            // Remove the course card from the DOM
            const card = document.getElementById(`curso-${id}`);
            if (card) {
                card.remove();
            } else {
                // Fallback: reload the page
                window.location.reload();
            }
            // Optionally show a success message
            alert('Curso eliminado com sucesso');
        } else {
            alert('Erro ao eliminar curso: ' + (data.error || 'Erro desconhecido'));
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Erro ao eliminar curso: ' + error.message);
    });
};
