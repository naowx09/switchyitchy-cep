(function () {
    "use strict";

    var VERSION = "3.4.17";
    var BUILD_ID = "3.4.17_cep_46";
    var UPDATE_API = "https://api.github.com/repos/naowx09/switchyitchy-cep/releases/latest";
    var UPDATE_RELEASES = "https://github.com/naowx09/switchyitchy-cep/releases";
    var UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000;
    var UPDATE_MISSING_MESSAGE = "The downloaded update file is missing. It may have been moved or deleted.";
    var IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || "");
    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    var ICONS = {
        grip: '<circle cx="9" cy="5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="5" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="19" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="19" r="1.3" fill="currentColor" stroke="none"/>',
        sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>',
        palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2-1.5 3-3 3h-2a2 2 0 0 0-1 3.7c.3.4.3.9 0 1.3-.6 1-2 2-4 2Z"/><circle cx="7.5" cy="10.5" r=".8"/><circle cx="12" cy="7.5" r=".8"/><circle cx="16.5" cy="10.5" r=".8"/>',
        upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
        plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
        minus: '<path d="M5 12h14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
        settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
        more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
        'chevron-left': '<path d="m15 18-6-6 6-6"/>',
        'chevron-right': '<path d="m9 18 6-6-6-6"/>',
        'chevron-down': '<path d="m6 9 6 6 6-6"/>',
        'corner-down-right': '<polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
        'joystick': '<path d="M21 17a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M6 15v-2"/><path d="M12 15V9"/><circle cx="12" cy="6" r="3"/>',
        'settings-2': '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
        'list': '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
        'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
        'chevron-up': '<path d="m18 15-6-6-6 6"/>',
        cursor: '<path d="m3 3 7.1 18 2.4-7.4L20 11.1Z"/>',
        panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/>',
        pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>',
        check: '<path d="m20 6-11 11-5-5"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
        unlink: '<path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="m5.17 11.75-1.72 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><path d="m8 2 4 4"/><path d="m2 8 4 4"/><path d="m16 22-4-4"/><path d="m22 16-4-4"/>',
        layers: '<path d="m12 2 9 5-9 5-9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
        merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
        droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12.5 4 12 2c-.5 2-2 4-4 5.5S5 13 5 15a7 7 0 0 0 7 7Z"/>',
        alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
        folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7l-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z"/>',
        monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
        copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
        'arrow-up': '<path d="m18 15-6-6-6 6"/>',
        'arrow-down': '<path d="m6 9 6 6 6-6"/>',
        lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
        external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
        target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
        sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="m5 3 .8 2.2L8 6l-2.2.8L5 9l-.8-2.2L2 6l2.2-.8Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>',
        eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        reorder: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
        keyframe: '<path d="M12 3 21 12l-9 9-9-9Z"/>'
    };
    function icon(name, cls) {
        return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
    }

    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    function escapeAttr(value) { return escapeHtml(value); }
    function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
    function pad2(n) { return (n < 16 ? "0" : "") + n.toString(16); }
    function rgbToHex(rgb) {
        return "#" + pad2(clamp(Math.round(rgb[0] * 255), 0, 255)) +
            pad2(clamp(Math.round(rgb[1] * 255), 0, 255)) +
            pad2(clamp(Math.round(rgb[2] * 255), 0, 255));
    }
    function hexToRgb(hex) {
        var m = String(hex || "").replace(/^#/, "");
        if (!/^[0-9a-fA-F]{6}$/.test(m)) return null;
        return [parseInt(m.substr(0, 2), 16) / 255, parseInt(m.substr(2, 2), 16) / 255, parseInt(m.substr(4, 2), 16) / 255];
    }
    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
        if (d) {
            if (max === r) h = ((g - b) / d) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
            if (h < 0) h += 360;
        }
        return { h: h, s: max ? d / max : 0, v: max };
    }
    function hsvToRgb(h, s, v) {
        var c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c, r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
    }
    function plural(n, one, many) { return n + " " + (n === 1 ? one : (many || one + "s")); }
    function buildNumberText() {
        var m = String(BUILD_ID || "").match(/_cep_(\d+)$/i);
        return m ? m[1] : String(BUILD_ID || "");
    }
    function versionLabelText() { return "v" + VERSION + " · build " + buildNumberText(); }
    function safeText(v) { return String(v === null || v === undefined ? "" : v); }
    function versionParts(value) {
        var m = String(value || "").replace(/^v/i, "").match(/(\d+)\.(\d+)\.(\d+)/);
        return m ? [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)] : [0, 0, 0];
    }
    function isNewerVersion(candidate, current) {
        var a = versionParts(candidate), b = versionParts(current), i;
        for (i = 0; i < 3; i++) {
            if (a[i] > b[i]) return true;
            if (a[i] < b[i]) return false;
        }
        return false;
    }

    /* ---------------- Wordmark ---------------- */
    // Flat two-tone outlines of “SWITCHY ITCHY” generated by tools/make-wordmark.py
    // from Grape Soda by jeti (fontenddev.com), CC BY 4.0. No font file ships.
    // Attribution must remain in the project docs (README) while this asset is used.
    function wordmarkImg(cls) {
        return '<img class="wordmark ' + (cls || "") + '" src="assets/wordmark.svg" alt="" draggable="false">';
    }

    /* ---------------- Bridge ---------------- */
    var CS = null;
    try { if (typeof CSInterface !== "undefined") CS = new CSInterface(); } catch (e) { CS = null; }
    var HAS_PREVIEW = !!(window.SI_PREVIEW && window.SI_PREVIEW.enabled);
    function evalHost(code, timeout) {
        timeout = timeout || 20000;
        if (HAS_PREVIEW) return window.SI_PREVIEW.evalScript(code);
        if (!CS) return Promise.reject(new Error("The CEP bridge is unavailable. Reopen the panel."));
        return new Promise(function (resolve, reject) {
            var done = false;
            var timer = setTimeout(function () {
                if (done) return;
                done = true;
                reject(new Error("After Effects did not respond. Try reopening the panel."));
            }, timeout);
            try {
                CS.evalScript(code, function (result) {
                    if (done) return;
                    done = true;
                    clearTimeout(timer);
                    resolve(result);
                });
            } catch (e) {
                done = true;
                clearTimeout(timer);
                reject(e);
            }
        });
    }
    function parseHost(raw, label) {
        if (!raw || raw === "EvalScript error." || raw === "undefined") {
            throw new Error("After Effects returned no data" + (label ? " for " + label : "") + ".");
        }
        try { return JSON.parse(raw); }
        catch (e) {
            if (String(raw).indexOf("Error") === 0) throw new Error(String(raw));
            throw new Error("Unexpected response from After Effects.");
        }
    }
    function hostCall(script, timeout, label) {
        return evalHost(script, timeout).then(function (raw) { return parseHost(raw, label); });
    }
    function hostDispatch(action, payload) {
        var encoded = encodeURIComponent(JSON.stringify(payload || {}));
        return hostCall("SI_dispatch(" + JSON.stringify(action) + ", " + JSON.stringify(encoded) + ")", 45000, action);
    }

    /* ---------------- App ---------------- */
    var App = {
        state: null,
        page: "workspace",
        detail: null,
        search: "",
        expanded: {},
        busy: 0,
        modal: null,
        menu: null,
        tooltipTimer: null,
        pollTimer: null,
        lastSig: null,
        lastHtml: null,
        autoLoadTried: null,
        autoEssentialTried: null,
        autoCompTried: null,
        lock: null,
        lastControllerId: null,
        updateInfo: null,
        updateDownload: null,
        updateDownloading: false,
        updateDismissed: null,
        updateTimer: null,
        busyTimer: null,
        inlineEditing: false,
        colorDrag: null,
        colorDragEndedAt: 0,
        essentialColor: null,
        colorLive: null,
        thumbs: {},
        liveKey: false,
        thumbBusy: null,
        thumbScale: 100,
        flipTimers: {},
        hoverCardKey: null,
        poll: null,
        targetId: null,
        dirtyColor: false,
        addContext: null,
        booted: false,
        fatal: null,
        connection: "connecting",
        pendingFocus: null,
        loadComps: [],
        loadFilter: "all",
        loadPickerActiveId: null,
        loadPickerMode: null
    };

    try {
        App.targetId = localStorage.getItem("si.targetComp") || null;
        App.liveKey = localStorage.getItem("si.liveKey") === "1";
        App.updateDismissed = localStorage.getItem("si.updateDismissed") || null;
        var storedThumbScale = parseInt(localStorage.getItem("si.thumbScale"), 10);
        if (!isNaN(storedThumbScale)) App.thumbScale = clamp(storedThumbScale, 60, 140);
    } catch (e) {}

    function setConnection(kind, text, tip) {
        App.connection = kind;
        var pill = $("#statusPill");
        if (!pill) return;
        pill.className = "status-pill " + (kind === "ok" ? "ok" : kind === "warn" ? "warn" : kind === "bad" ? "bad" : "");
        pill.setAttribute("data-tip", tip || text || "");
        var label = $("#statusText");
        if (label) label.textContent = text || "";
    }
    function updateConnectionFromState() {
        if (App.fatal) { setConnection("bad", "Offline", App.fatal); return; }
        if (!App.state || !App.state.comp) {
            setConnection("warn", "No comp", "Open a composition in After Effects.");
        } else if (App.state.essential) {
            setConnection("ok", "Essential", "Connected to Essential Properties on “" + App.state.essential.layerName + "”.");
        } else if (!App.state.controller && !App.state.essential) {
            var loadables = App.state.loadables || { controllers: 0, essentials: 0 };
            if ((loadables.controllers || 0) + (loadables.essentials || 0) > 0) {
                setConnection("warn", "Choose control", "This composition has controls to choose from.");
            } else {
                setConnection("warn", "No controls", "This composition has no SwitchyItchy Master Control or Essential Properties yet.");
            }
        } else {
            setConnection("ok", "Live", "Connected to “" + App.state.controller.name + "”.");
        }
    }
    function setBusy(delta) {
        if (delta === undefined) delta = 1;
        App.busy = Math.max(0, App.busy + delta);
        var progress = $("#progress");
        if (!progress) return;
        document.body.classList.toggle("busy", App.busy > 0);
        if (App.busy > 0) {
            if (App.busyTimer) return;
            App.busyTimer = setTimeout(function () {
                App.busyTimer = null;
                if (App.busy > 0) progress.hidden = false;
            }, 220);
        } else {
            clearTimeout(App.busyTimer);
            App.busyTimer = null;
            progress.hidden = true;
        }
    }
    function toast(kind, message, timeout) {
        if (!message) return;
        var host = $("#toastHost");
        if (!host) return;
        var el = document.createElement("div");
        el.className = "toast " + kind;
        el.innerHTML = icon(kind === "error" ? "alert" : kind === "success" ? "check" : "info") +
            '<span class="toast-message">' + escapeHtml(message) + "</span>";
        host.appendChild(el);
        while (host.children.length > 3) host.removeChild(host.firstChild);
        var remove = function () {
            if (!el.parentNode) return;
            el.classList.add("out");
            setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 170);
        };
        el.addEventListener("click", remove);
        setTimeout(remove, timeout || (kind === "error" ? 6200 : 3600));
    }

    function applyState(state, opts) {
        opts = opts || {};
        if (!state || state.ok === false) {
            throw new Error((state && state.error) || "After Effects returned no state.");
        }
        if (state.buildId && state.buildId !== BUILD_ID) {
            toast("error", "Panel and host versions do not match. Reinstall SwitchyItchy.", 9000);
        }
        App.state = state;
        if (App.lock && !lockMatchesTarget(App.lock, activeLockTarget())) App.lock = null;
        if (state.controller && state.controller.id) {
            try { localStorage.setItem("si.controller", state.controller.id); } catch (e) {}
        }
        if (state.targets && App.targetId) {
            var found = false;
            for (var i = 0; i < state.targets.length; i++) if (String(state.targets[i].id) === String(App.targetId)) found = true;
            if (!found) App.targetId = null;
        }
        if (!App.targetId && state.comp) App.targetId = String(state.comp.id);
        if (state.essential) {
            App.publish = null;
            App.search = "";
            if (App.page === "color" || App.page === "publish") { App.page = "workspace"; App.detail = null; }
            if (App.page === "switch") {
                var eMatch = null;
                for (var ec = 0; ec < state.essential.controls.length; ec++) if (state.essential.controls[ec].name === App.detail) eMatch = state.essential.controls[ec];
                if (!eMatch) { App.page = "workspace"; App.detail = null; }
            }
        } else if (state.controller) {
            if (App.page === "switch") {
                var match = null;
                for (var s = 0; s < state.switches.length; s++) if (state.switches[s].name === App.detail) match = state.switches[s];
                if (!match) { App.page = "workspace"; App.detail = null; }
            } else if (App.page === "color") {
                var cm = null;
                for (var c = 0; c < state.colors.length; c++) if (state.colors[c].name === App.detail) cm = state.colors[c];
                if (!cm) { App.page = "workspace"; App.detail = null; }
            }
        } else {
            App.page = "workspace";
            App.detail = null;
        }
        updateConnectionFromState();
    }

    async function boot() {
        App.fatal = null;
        setConnection("connecting", "Connecting", "Connecting to After Effects…");
        try {
            var prefer = "";
            try { prefer = localStorage.getItem("si.controller") || ""; } catch (e) {}
            var raw = await evalHost("SI_boot(" + JSON.stringify(prefer) + ")", 20000);
            applyState(parseHost(raw, "startup"));
            App.booted = true;
            render();
            maybeAutoLoadForComp();
            startPolling();
            setTimeout(pollOnce, 600);
            setTimeout(checkForUpdates, 1800);
            if (!App.updateTimer) App.updateTimer = setInterval(checkForUpdates, UPDATE_INTERVAL_MS);
        } catch (e) {
            App.fatal = e.message || String(e);
            App.booted = true;
            setConnection("bad", "Error", App.fatal);
            render();
        }
    }

    async function refreshState(opts) {
        opts = opts || {};
        if (!App.booted) return;
        try {
            var raw = await hostCall("SI_state()", 30000, "state");
            applyState(raw, opts);
            App.fatal = null;
            if (opts.silent !== true) render({ preserveScroll: opts.preserveScroll !== false });
            else updateConnectionFromState();
            maybeAutoLoadForComp();
        } catch (e) {
            App.fatal = e.message || String(e);
            updateConnectionFromState();
            if (!opts.quiet) toast("error", App.fatal);
            render();
        }
    }

    // Follow an unlocked composition: show its Master Control (host state),
    // auto-load its only Essential Properties precomp, or open the picker for
    // a composition with several Essential Properties precomps.
    async function maybeAutoLoadForComp() {
        if (!App.booted || App.fatal || !App.state || !App.state.comp) return;
        if (App.lock || App.state.locked) return;
        if (App.state.controller || App.state.essential) return;
        if (App.modal || App.menu || App.inlineEditing) return;
        var token = String(App.state.comp.id);
        if (App.autoCompTried === token) return;
        App.autoCompTried = token;
        var res = await perform("autoLoadForComp", {}, { silent: true, quiet: true });
        if (!res.ok) return;
        var info = res.res || {};
        if (info.action === "loaded") {
            App.page = "workspace";
            App.detail = null;
            App.expanded = {};
            render({ preserveScroll: false });
        } else if (info.action === "picker") {
            var pick = await perform("loadPick", {}, { silent: true, quiet: true });
            if (!pick.ok) return;
            App.loadFilter = "all";
            App.loadComps = (pick.res && pick.res.comps) || [];
            openLoadControlPicker(pick.res || {}, {});
        }
    }

    function render(opts) {
        opts = opts || {};
        hideTip();
        if (App.colorLive && App.page !== "color") cancelColorPageEdit();
        var splashMode = !App.booted || !!App.fatal || !App.state || !App.state.comp || (!App.state.controller && !App.state.essential);
        document.body.classList.toggle("publish-focus", App.page === "publish" && !App.fatal && App.booted && !splashMode);
        document.body.classList.toggle("splash-mode", splashMode);
        renderChrome();
        var view = $("#view");
        if (!view) return;
        var previousScroll = view.scrollTop;
        if (!App.booted) {
            view.innerHTML = '<div class="splash"><div class="splash-center">' + wordmarkImg("splash-word") + '<p>Loading SwitchyItchy…</p></div></div>';
            App.lastHtml = null;
            return;
        }
        if (App.fatal) {
            view.innerHTML = renderFatal();
            App.lastHtml = null;
            return;
        }
        if (!App.state || !App.state.comp || (!App.state.controller && !App.state.essential)) {
            view.innerHTML = renderSplash();
            App.lastHtml = null;
            return;
        }
        var html;
        if (App.state.essential) {
            if (App.page === "switch") {
                var esw = findEssentialControl(App.detail);
                if (!esw) { App.page = "workspace"; App.detail = null; html = renderEssentialWorkspace(); }
                else html = renderEssentialSwitchPage(esw);
            } else {
                html = renderEssentialWorkspace();
            }
        } else if (App.page === "switch") {
            var sw = findSwitch(App.detail);
            if (!sw) { App.page = "workspace"; App.detail = null; html = renderWorkspace(); }
            else html = renderSwitchPage(sw);
        } else if (App.page === "color") {
            var co = findColor(App.detail);
            if (!co) { App.page = "workspace"; App.detail = null; html = renderWorkspace(); }
            else html = renderColorPage(co);
        } else if (App.page === "publish") {
            html = renderPublishPage();
        } else {
            html = renderWorkspace();
        }
        if (App.lastHtml !== html) {
            view.innerHTML = html;
            App.lastHtml = html;
        }
        if (opts.scrollTop !== undefined && opts.scrollTop !== null) view.scrollTop = opts.scrollTop;
        else if (opts.preserveScroll) view.scrollTop = previousScroll;
        else view.scrollTop = 0;
        applySearchFilter();
        var activeControllerId = App.state && App.state.controller ? String(App.state.controller.id) : null;
        if (activeControllerId !== App.lastControllerId) {
            App.lastControllerId = activeControllerId;
            if (activeControllerId && !(App.state && App.state.essential)) setTimeout(flashControllerLoaded, 0);
        }
        if (App.pendingFocus) {
            var focusEl = $(App.pendingFocus);
            App.pendingFocus = null;
            if (focusEl) try { focusEl.focus(); } catch (e) {}
        }
    }

    function renderChrome() {
        var brand = $("#brand");
        if (brand && !brand.getAttribute("data-built")) {
            brand.innerHTML = '<span class="brand-mark">' + wordmarkImg("") + "</span>";
            brand.setAttribute("data-built", "1");
        }
        var buildBadge = $("#buildBadge");
        if (buildBadge) {
            var buildText = versionLabelText();
            if (buildBadge.textContent !== buildText) buildBadge.textContent = buildText;
            buildBadge.setAttribute("data-tip", "Build " + BUILD_ID);
            buildBadge.setAttribute("aria-label", "SwitchyItchy version " + VERSION + ", build " + BUILD_ID);
        }
        var updateBar = $("#updateBar"), updateMessage = $("#updateMessage");
        if (updateBar) {
            var update = App.updateInfo;
            var dl = update && App.updateDownload && App.updateDownload.tag === update.tag ? App.updateDownload : null;
            if (dl && dl.status === "ready" && !updateFileExists(dl.path)) {
                App.updateDownload = null;
                dl = null;
            }
            var dlBusy = !!(dl && (dl.status === "downloading" || dl.status === "verifying"));
            var dlReady = !!(dl && dl.status === "ready" && dl.path);
            var updateLabel = update ? String(update.tag).replace(/^v/i, "") : "";
            updateBar.hidden = !update;
            if (updateMessage) {
                if (!update) updateMessage.textContent = "";
                else if (dlBusy) updateMessage.textContent = dl.status === "verifying"
                    ? "Verifying SwitchyItchy " + updateLabel + " update…"
                    : "Downloading SwitchyItchy " + updateLabel + " update…";
                else if (dlReady) updateMessage.textContent = "SwitchyItchy " + updateLabel + " is ready to install.";
                else updateMessage.textContent = "SwitchyItchy " + updateLabel + " is available.";
            }
            var updateAction = $("#updateAction");
            if (updateAction) {
                updateAction.disabled = dlBusy;
                updateAction.textContent = dlBusy
                    ? (dl.status === "verifying" ? "Verifying…" : "Downloading…")
                    : (dlReady ? "Install update" : "Download update");
            }
            var updateDismiss = $("#updateDismiss");
            if (updateDismiss) updateDismiss.disabled = dlBusy;
        }
        updateConnectionFromState();
    }
    function fetchLatestRelease() {
        if (typeof fetch !== "function") return Promise.reject(new Error("Updates need network access."));
        return fetch(UPDATE_API, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" })
            .then(function (response) {
                if (!response.ok) throw new Error("Update check failed.");
                return response.json();
            });
    }
    function checkForUpdates() {
        return fetchLatestRelease()
            .then(function (release) {
                if (!release || !release.tag_name || release.draft || release.prerelease) return;
                var tag = String(release.tag_name);
                var pruned = pruneMissingReadyDownload();
                if (App.updateDismissed === tag || !isNewerVersion(tag, VERSION)) {
                    if (pruned) renderChrome();
                    return;
                }
                if (App.updateDownload && App.updateDownload.tag !== tag) App.updateDownload = null;
                App.updateInfo = { tag: tag, url: release.html_url || UPDATE_RELEASES };
                renderChrome();
            })
            .catch(function () {});
    }

    /* ---------------- Updates ---------------- */
    function openExternalUrl(url) {
        if (!url) return;
        try {
            if (window.cep && window.cep.util && typeof window.cep.util.openURLInDefaultBrowser === "function") {
                window.cep.util.openURLInDefaultBrowser(url);
                return;
            }
        } catch (ignoreCepBrowser) {}
        try {
            if (window.__adobe_cep__ && typeof window.__adobe_cep__.openURLInDefaultBrowser === "function") {
                window.__adobe_cep__.openURLInDefaultBrowser(url);
                return;
            }
        } catch (ignoreAdobeBrowser) {}
        try {
            var bridge = updateBridge();
            if (bridge && typeof bridge.openUrl === "function") {
                var pending = bridge.openUrl(url);
                if (pending && pending.catch) pending.catch(function () {});
                return;
            }
        } catch (ignoreBridgeOpen) {}
        try { window.open(url, "_blank"); } catch (ignoreWindow) {}
    }
    function nodeModule(name) {
        try {
            if (window.cep_node && typeof window.cep_node.require === "function") return window.cep_node.require(name);
        } catch (ignoreCepNode) {}
        try {
            if (typeof require === "function") return require(name);
        } catch (ignoreRequire) {}
        return null;
    }
    function launchNodeCommand(cp, command, args, hideWindow) {
        return new Promise(function (resolve, reject) {
            var child;
            try {
                child = cp.spawn(command, args, {
                    detached: true,
                    stdio: "ignore",
                    windowsHide: hideWindow !== false
                });
            } catch (err) { reject(err); return; }
            var settled = false;
            child.once("error", function (err) {
                if (settled) return;
                settled = true;
                reject(new Error("Could not open the file: " + (err && err.message ? err.message : "unknown error")));
            });
            child.once("spawn", function () {
                if (settled) return;
                settled = true;
                try { child.unref(); } catch (ignoreUnref) {}
                resolve();
            });
        });
    }
    var realUpdateBridge = null;
    function createNodeUpdateBridge() {
        var https = nodeModule("https");
        var crypto = nodeModule("crypto");
        var fs = nodeModule("fs");
        var os = nodeModule("os");
        var path = nodeModule("path");
        var cp = nodeModule("child_process");
        var nodeUrl = nodeModule("url");
        var buffer = nodeModule("buffer");
        if (!https || !crypto || !fs || !os || !path || !cp || !nodeUrl || !buffer || !buffer.Buffer) {
            throw new Error("The update runtime is unavailable. Fully quit and reopen After Effects, then try again.");
        }
        var NodeBuffer = buffer.Buffer;
        function fetchBuffer(url, maxBytes, redirects) {
            return new Promise(function (resolve, reject) {
                var request;
                try {
                    request = https.get(url, {
                        headers: { "User-Agent": "SwitchyItchy/" + VERSION + " (CEP)", "Accept": "*/*" }
                    }, function (res) {
                        var status = res.statusCode || 0;
                        var location = res.headers ? res.headers.location : "";
                        if (status >= 300 && status < 400 && location) {
                            res.resume();
                            if (redirects >= 5) { reject(new Error("Too many update download redirects.")); return; }
                            var next = "";
                            try { next = nodeUrl.resolve(url, Array.isArray(location) ? location[0] : location); }
                            catch (ignoreResolve) { reject(new Error("Invalid update download redirect.")); return; }
                            if (!/^https:\/\//i.test(next)) { reject(new Error("The update download must use HTTPS.")); return; }
                            fetchBuffer(next, maxBytes, redirects + 1).then(resolve, reject);
                            return;
                        }
                        if (status < 200 || status >= 300) {
                            res.resume();
                            reject(new Error("The update download failed (HTTP " + status + ")."));
                            return;
                        }
                        var total = 0, chunks = [], failed = false;
                        res.on("data", function (chunk) {
                            if (failed) return;
                            total += chunk.length;
                            if (total > maxBytes) {
                                failed = true;
                                res.destroy();
                                reject(new Error("The update download is too large."));
                                return;
                            }
                            chunks.push(chunk);
                        });
                        res.on("end", function () { if (!failed) resolve(NodeBuffer.concat(chunks)); });
                        res.on("error", function (err) { if (!failed) { failed = true; reject(err); } });
                    });
                } catch (err) { reject(err); return; }
                request.setTimeout(30000, function () { request.destroy(new Error("The update download timed out.")); });
                request.on("error", function (err) { reject(err); });
            });
        }
        return {
            fetchText: function (url) {
                return fetchBuffer(url, 64 * 1024, 0).then(function (bytes) { return bytes.toString("utf8"); });
            },
            fetchBytes: function (url) { return fetchBuffer(url, 40 * 1024 * 1024, 0); },
            sha256Hex: function (bytes) { return crypto.createHash("sha256").update(bytes).digest("hex"); },
            fileExists: function (filePath) {
                try { return !!filePath && fs.existsSync(filePath); }
                catch (ignoreExists) { return false; }
            },
            saveDownload: function (fileName, bytes) {
                var safeName = String(fileName || "SwitchyItchy-update.zxp").replace(/[^A-Za-z0-9._-]/g, "_");
                if (!/\.zxp$/i.test(safeName)) safeName += ".zxp";
                var dirs = [];
                try { var home = os.homedir(); if (home) dirs.push(path.join(home, "Downloads")); } catch (ignoreHome) {}
                dirs.push(os.tmpdir());
                var lastError = null;
                for (var i = 0; i < dirs.length; i++) {
                    try {
                        var dir = dirs[i];
                        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
                        var target = path.join(dir, safeName);
                        fs.writeFileSync(target, bytes);
                        return Promise.resolve({ path: target, fileName: safeName });
                    } catch (err) { lastError = err; }
                }
                return Promise.reject(lastError || new Error("Could not save the update file."));
            },
            openFile: function (filePath) {
                if (IS_MAC) return launchNodeCommand(cp, "open", [filePath]);
                return launchNodeCommand(cp, "cmd.exe", ["/c", "start", "", filePath]);
            },
            openUrl: function (url) {
                if (IS_MAC) return launchNodeCommand(cp, "open", [url]);
                return launchNodeCommand(cp, "cmd.exe", ["/c", "start", "", url]);
            },
            revealFile: function (filePath) {
                if (IS_MAC) return launchNodeCommand(cp, "open", ["-R", filePath]);
                return launchNodeCommand(cp, "explorer.exe", [path.dirname(filePath)], false);
            }
        };
    }
    function updateBridge() {
        if (HAS_PREVIEW && window.SI_PREVIEW && window.SI_PREVIEW.updateBridge) return window.SI_PREVIEW.updateBridge;
        if (realUpdateBridge) return realUpdateBridge;
        realUpdateBridge = createNodeUpdateBridge();
        return realUpdateBridge;
    }
    function updateErrorText(err) {
        return err && err.message ? err.message : String(err || "The update could not be completed.");
    }
    function updateFileExists(filePath) {
        if (!filePath) return false;
        try {
            var bridge = updateBridge();
            if (!bridge || typeof bridge.fileExists !== "function") return true;
            return !!bridge.fileExists(filePath);
        } catch (ignoreExists) {
            return true;
        }
    }
    function pruneMissingReadyDownload() {
        if (App.updateDownload && App.updateDownload.status === "ready" && !updateFileExists(App.updateDownload.path)) {
            App.updateDownload = null;
            return true;
        }
        return false;
    }
    function failMissingReadyDownload() {
        App.updateDownload = null;
        if (App.modal) closeModal();
        renderChrome();
        openUpdateFailedModal(UPDATE_MISSING_MESSAGE);
    }
    function openUpdateReadyModal(ready) {
        if (!ready || !ready.path) return;
        if (!updateFileExists(ready.path)) {
            failMissingReadyDownload();
            return;
        }
        var version = String(ready.tag || "").replace(/^v/i, "");
        openModal({
            title: "Update Ready",
            body: '<p class="modal-message">SwitchyItchy ' + esc(version) + ' is downloaded and verified.</p>' +
                '<p class="modal-hint">Open the installer to update the panel, then fully quit and reopen After Effects. Your current version keeps working until you install.</p>' +
                '<div class="update-file"><span>Saved to</span><code>' + esc(ready.path) + '</code></div>',
            footer: '<button class="btn ghost foot-left" data-mact="release-page">Release Page</button>' +
                '<button class="btn ghost" data-mact="reveal-file">Show in Folder</button>' +
                '<button class="btn primary" data-mact="open-file">Open Installer</button>',
            actions: {
                "release-page": function () {
                    openExternalUrl((App.updateInfo && App.updateInfo.url) || UPDATE_RELEASES);
                    closeModal();
                },
                "reveal-file": function () {
                    if (!updateFileExists(ready.path)) {
                        failMissingReadyDownload();
                        return;
                    }
                    try {
                        var pending = updateBridge().revealFile(ready.path);
                        if (pending && pending.catch) pending.catch(function (err) { toast("error", updateErrorText(err)); });
                    } catch (err) { toast("error", updateErrorText(err)); }
                },
                "open-file": async function () {
                    if (!updateFileExists(ready.path)) {
                        failMissingReadyDownload();
                        return;
                    }
                    try {
                        await updateBridge().openFile(ready.path);
                        closeModal();
                        toast("success", "Installer opened. Fully quit and reopen After Effects after updating.");
                    } catch (err) { toast("error", updateErrorText(err)); }
                }
            }
        });
    }
    function openUpdateFailedModal(message) {
        openModal({
            title: "Update Failed",
            body: '<p class="modal-message">' + esc(message) + '</p>' +
                '<p class="modal-hint">You can try again, or download the update from the release page.</p>',
            footer: '<button class="btn ghost foot-left" data-mact="release-page">Release Page</button>' +
                '<button class="btn ghost" data-mact="close">Close</button>' +
                '<button class="btn primary" data-mact="retry">Try Again</button>',
            actions: {
                "release-page": function () {
                    openExternalUrl((App.updateInfo && App.updateInfo.url) || UPDATE_RELEASES);
                    closeModal();
                },
                "retry": function () {
                    closeModal();
                    startUpdateDownload();
                }
            }
        });
    }
    async function startUpdateDownload() {
        if (App.updateDownloading) return;
        if (App.updateDownload && App.updateDownload.status === "ready" && App.updateDownload.path) {
            if (!updateFileExists(App.updateDownload.path)) {
                failMissingReadyDownload();
                return;
            }
            openUpdateReadyModal(App.updateDownload);
            return;
        }
        var info = App.updateInfo;
        if (!info || !info.tag) return;
        App.updateDownloading = true;
        App.updateDownload = { tag: info.tag, status: "downloading" };
        renderChrome();
        try {
            var release = await fetchLatestRelease();
            if (!release || !release.tag_name || release.draft || release.prerelease) throw new Error("No published update is available.");
            var tag = String(release.tag_name);
            if (!isNewerVersion(tag, VERSION)) {
                App.updateInfo = null;
                App.updateDownload = null;
                toast("info", "SwitchyItchy is up to date.");
                return;
            }
            App.updateInfo = { tag: tag, url: release.html_url || UPDATE_RELEASES };
            var version = tag.replace(/^v/i, "");
            var assets = release.assets || [];
            var zxpAsset = null, shaAsset = null, i;
            for (i = 0; i < assets.length; i++) {
                var asset = assets[i] || {};
                var name = String(asset.name || "");
                var url = String(asset.browser_download_url || "");
                if (!url) continue;
                if (/\.zxp$/i.test(name)) {
                    if (!zxpAsset || name === "SwitchyItchy-" + version + ".zxp") zxpAsset = { name: name, url: url };
                } else if (/\.sha256$/i.test(name)) {
                    if (!shaAsset || name === "SwitchyItchy-" + version + ".sha256") shaAsset = { name: name, url: url };
                }
            }
            if (!zxpAsset || !shaAsset) throw new Error("The latest release is missing the update package or checksum.");
            if (!/^https:\/\//i.test(zxpAsset.url) || !/^https:\/\//i.test(shaAsset.url)) throw new Error("The update download links are not secure.");
            App.updateDownload = { tag: tag, status: "downloading", fileName: zxpAsset.name };
            renderChrome();
            var bridge = updateBridge();
            var downloads = await Promise.all([bridge.fetchText(shaAsset.url), bridge.fetchBytes(zxpAsset.url)]);
            var shaText = String(downloads[0] === null || downloads[0] === undefined ? "" : downloads[0]);
            var bytes = downloads[1];
            App.updateDownload.status = "verifying";
            renderChrome();
            var match = shaText.match(/\b([a-fA-F0-9]{64})\b/);
            if (!match) throw new Error("The update checksum file is invalid.");
            var expected = match[1].toLowerCase();
            var actual = String(bridge.sha256Hex(bytes) || "").toLowerCase();
            if (actual !== expected) throw new Error("The update download failed checksum verification. Please try again.");
            var saved = await bridge.saveDownload(zxpAsset.name, bytes);
            if (!saved || !saved.path) throw new Error("The update file could not be saved.");
            if (!updateFileExists(saved.path)) throw new Error("The update file could not be saved.");
            var ready = {
                tag: tag,
                status: "ready",
                fileName: saved.fileName || zxpAsset.name,
                path: saved.path,
                sha256: actual
            };
            App.updateDownload = ready;
            renderChrome();
            if (!App.modal) openUpdateReadyModal(ready);
            else toast("success", "Update downloaded and verified. Click Install update to continue.");
        } catch (err) {
            App.updateDownload = null;
            renderChrome();
            var message = updateErrorText(err);
            if (App.modal) toast("error", message);
            else openUpdateFailedModal(message);
        } finally {
            App.updateDownloading = false;
            renderChrome();
        }
    }

    function renderFatal() {
        return '<div class="splash"><div class="splash-center">' + wordmarkImg("splash-word") +
            "<h2>Could not connect to After Effects</h2><p>" + escapeHtml(App.fatal) + "</p>" +
            '<div class="splash-actions"><button class="btn primary block" data-action="retry-boot">' + icon("refresh") + "Try again</button></div></div></div>";
    }

    function renderSplash() {
        var comp = App.state && App.state.comp;
        var wm = wordmarkImg("splash-word");
        if (!comp) {
            return '<div class="splash"><div class="splash-center">' + wm +
                "<h2>No active composition</h2>" +
                "<p>Open or select a composition in After Effects, or choose one from this project.</p>" +
                '<div class="splash-actions">' +
                '<button class="btn primary block" data-action="load-control">' + icon("layers") + "Choose a Composition…</button>" +
                '<button class="btn block" data-action="refresh-state">' + icon("refresh") + "Refresh</button>" +
                "</div>" +
                "</div>" +
                '<div class="splash-foot">After Effects ' + (HAS_PREVIEW ? "preview" : "connected") + " · " + versionLabelText() + "</div></div>";
        }
        var loadables = App.state.loadables || { controllers: 0, essentials: 0 };
        var nCtl = loadables.controllers || 0, nEss = loadables.essentials || 0;
        if (nCtl + nEss > 0) {
            var bits = [];
            if (nCtl) bits.push(plural(nCtl, "Master Control"));
            if (nEss) bits.push(nEss + (nEss === 1 ? " Essential Properties precomp" : " Essential Properties precomps"));
            return '<div class="splash"><div class="splash-center">' + wm +
                "<h2>Choose a control in “" + escapeHtml(comp.name) + "”</h2>" +
                "<p>This composition has " + escapeHtml(bits.join(" and ")) + ". Use Load Control to choose one.</p>" +
                '<div class="splash-actions">' +
                '<button class="btn primary block" data-action="load-control">' + icon("corner-down-right") + "Load Control…</button>" +
                '<button class="btn block" data-action="new-controller">' + icon("plus") + "New Master Control</button>" +
                "</div></div>" +
                '<div class="splash-foot">' + versionLabelText() + " · 2.9.1 compatible</div></div>";
        }
        return '<div class="splash"><div class="splash-center">' + wm +
            '<div class="splash-emblem">' + icon("layers") + "</div>" +
            "<h2>No controls in “" + escapeHtml(comp.name) + "”</h2>" +
            "<p>No Master Control or Essential Properties precomp yet.</p>" +
            '<div class="splash-actions">' +
            '<button class="btn primary block" data-action="new-controller">' + icon("plus") + "New Master Control</button>" +
            '<button class="btn block" data-action="load-control">' + icon("layers") + "Choose another composition…</button>" +
            "</div></div>" +
            '<div class="splash-foot">' + versionLabelText() + " · 2.9.1 compatible</div></div>";
    }

    /* ---------------- Workspace ---------------- */
    function findSwitch(name) {
        if (!App.state) return null;
        for (var i = 0; i < App.state.switches.length; i++) if (App.state.switches[i].name === name) return App.state.switches[i];
        return null;
    }
    function findColor(name) {
        if (!App.state) return null;
        for (var i = 0; i < App.state.colors.length; i++) if (App.state.colors[i].name === name) return App.state.colors[i];
        return null;
    }
    function findControl(name) {
        if (!App.state) return null;
        for (var i = 0; i < App.state.controls.length; i++) if (App.state.controls[i].name === name) return App.state.controls[i];
        return null;
    }

    function renderWorkspace() {
        var s = App.state, ctl = s.controller;
        var controls = s.controls || [];
        var html = '<div class="page">';
        html += renderControllerCard(ctl);
        html += '<div class="section-head"><span class="section-title">Controls</span><span class="count-pill">' + controls.length + "</span>" +
            '<div class="section-tools">' +
            '<div class="search-wrap">' + icon("search") +
            '<input id="controlSearch" class="search-input" type="search" placeholder="Search controls" aria-label="Search controls" value="' + escapeAttr(App.search) + '">' +
            '<button class="icon-btn search-clear" data-action="clear-search" aria-label="Clear search"' + (App.search ? "" : " hidden") + ">" + icon("x") + "</button>" +
            "</div>" +
            "</div></div>";
        if (!controls.length) {
            html += '<div class="empty-inline">' + icon("joystick") +
                "<strong>No controls yet</strong><span>Add a Switch to group artwork, or a Color to link fills and strokes.</span>" +
                '<div class="empty-actions"><button class="btn small" data-action="add-switch" data-index="0">' + icon("joystick") + "Add Switch</button>" +
                '<button class="btn small" data-action="add-color" data-index="0">' + icon("palette") + "Add Color</button></div></div>";
        } else {
            html += '<div class="card-list' + (App.search ? " searching" : "") + '" id="controlList">';
            for (var i = 0; i < controls.length; i++) {
                html += renderInsertZone("control", i);
                html += renderControlCard(controls[i], i);
            }
            html += renderInsertZone("control", controls.length);
            html += "</div>";
            if (App.search) html += '<div class="search-empty" id="searchEmpty" hidden>No controls match “' + escapeHtml(App.search) + "”.</div>";
            html += '<div class="add-foot"><button class="add-circle" data-action="add-control" data-index="' + controls.length + '" aria-label="Add another control" data-tip="Add another control">' + icon("plus") + "</button></div>";
        }
        html += "</div>";
        return html;
    }

    function activeLockTarget() {
        var s = App.state;
        if (!s) return null;
        if (s.essential) return { kind: "essential", compId: s.comp ? s.comp.id : null, layerId: s.essential.layerId, name: s.essential.layerName };
        if (s.controller) return { kind: "controller", compId: s.comp ? s.comp.id : null, id: s.controller.id, name: s.controller.name };
        return null;
    }
    function lockMatchesTarget(lock, target) {
        if (!lock || !target || lock.kind !== target.kind) return false;
        if (String(lock.compId) !== String(target.compId)) return false;
        if (lock.kind === "essential") return String(lock.layerId) === String(target.layerId);
        return String(lock.id) === String(target.id);
    }
    function headerLockButton() {
        var target = activeLockTarget();
        if (!target) return "";
        var locked = lockMatchesTarget(App.lock, target);
        var tip = locked ? "Locked to " + target.name : (target.kind === "essential" ? "Lock panel to this Essential Properties precomp" : "Lock panel to this Master Control");
        return '<button class="menu-trigger' + (locked ? " locked" : "") + '" type="button" data-action="toggle-controller-lock" aria-label="' + (locked ? "Unlock panel from " : "Lock panel to ") + escapeAttr(target.name) + '" data-tip="' + escapeAttr(tip) + '">' + icon(locked ? "lock" : "unlock") + "</button>";
    }
    function backButton() {
        return '<button class="back-ic" type="button" data-action="back" aria-label="Back to Workspace" data-tip="Back to Workspace">' + icon("chevron-left") + "</button>";
    }
    function renderControllerCard(ctl) {
        var meta = [
            plural(ctl.switchCount, "switch", "switches"),
            plural(ctl.colorCount, "color"),
            plural(ctl.linkedLayerCount, "linked layer")
        ];
        return '<div class="controller-row">' +
            '<section class="controller-card">' +
            '<div class="controller-main">' +
            '<div class="app-tile">' + icon("sliders") + "</div>" +
            '<div class="controller-copy">' +
            '<div class="controller-name-row">' +
            '<button class="controller-name" data-action="inline-rename" data-rename-kind="controller" data-value="' + escapeAttr(ctl.name) + '" title="Click to rename">' +
            '<span class="name-text">' + escapeHtml(ctl.name) + "</span></button>" +
            "</div>" +
            '<div class="controller-meta">' + meta.map(function (m) { return "<span>" + escapeHtml(m) + "</span>"; }).join('<span class="meta-sep"></span>') + "</div>" +
            "</div>" +
            '<div class="controller-header-actions">' +
            headerLockButton() +
            '<button class="menu-trigger" type="button" data-action="controller-header-menu" data-kind="local" aria-haspopup="menu" aria-label="Master Control actions" data-tip="Master Control actions">' + icon("more") + "</button>" +
            "</div>" +
            "</div></section></div>";
    }

    function renderControlCard(c, index) {
        var isColor = c.kind === "color";
        var typeClass = isColor ? "color" : (c.type === "slider" ? "slider" : "dropdown");
        var typeLabel = isColor ? "Color" : (c.type === "slider" ? "Slider" : "Dropdown");
        var tile = isColor
            ? '<div class="type-tile swatch" style="background:' + escapeAttr(c.hex || "#808080") + '" data-tip="' + escapeAttr(c.hex || "") + '"></div>'
            : '<div class="type-tile ' + typeClass + '">' + icon(c.type === "slider" ? "settings-2" : "joystick") + "</div>";
        var meta = [];
        if (isColor) {
            meta.push('<span>' + escapeHtml(c.hex || "") + "</span>");
            meta.push(plural(c.linkedLinks || 0, "linked property", "linked properties"));
        } else {
            meta.push(plural(c.itemCount, "item"));
            meta.push(plural(c.linkedCount, "linked layer"));
        }
        var pushed = c.pushed ? '<span class="pushed-mark">' + icon("check") + "Pushed</span>" : "";
        var metaHtml = meta.map(function (m) { return "<span>" + m + "</span>"; }).join('<span class="meta-sep"></span>');
        if (pushed) metaHtml += '<span class="meta-sep"></span>' + pushed;
        var actions = isColor ? [
            ["color-merge-start", "merge", "Drag onto another Color to combine", ""],
            ["color-select-layers", "cursor", "Select linked layers", ""],
            ["color-remove", "trash", "Remove Color", " danger"]
        ] : [
            ["switch-select-artwork", "cursor", "Select linked artwork", ""],
            ["switch-remove", "trash", "Remove Switch", " danger"]
        ];
        var actionsHtml = "";
        for (var a = 0; a < actions.length; a++) {
            actionsHtml += '<button class="icon-btn' + actions[a][3] + '" data-action="' + actions[a][0] + '" data-name="' + escapeAttr(c.name) + '" data-kind="' + escapeAttr(c.kind) + '" aria-label="' + escapeAttr(actions[a][2]) + '" data-tip="' + escapeAttr(actions[a][2]) + '">' + icon(actions[a][1]) + "</button>";
        }
        return '<div class="control-card" data-action="open-control" data-name="' + escapeAttr(c.name) + '" data-kind="' + escapeAttr(c.kind) + '" data-index="' + index + '" tabindex="0" role="button" aria-label="Open ' + escapeAttr(c.name) + '">' +
            tile +
            '<div class="control-copy"><div class="control-title-row"><button class="control-name" data-action="inline-rename" data-rename-kind="' + (isColor ? "color" : "switch") + '" data-name="' + escapeAttr(c.name) + '" data-value="' + escapeAttr(c.name) + '" title="Click to rename">' + escapeHtml(c.name) + "</button>" +
            '<span class="type-chip ' + typeClass + '">' + typeLabel + "</span></div>" +
            '<div class="control-meta">' + metaHtml + "</div></div>" +
            '<div class="control-trailing">' + actionsHtml + "</div>" +
            "</div>";
    }

    function renderInsertZone(kind, index, switchName) {
        var extra = kind === "item" ? ' data-switch="' + escapeAttr(switchName || "") + '"' : "";
        var action = kind === "control" ? "add-control" : "add-items";
        var nameAttr = kind === "item" ? ' data-name="' + escapeAttr(switchName || "") + '"' : "";
        return '<div class="drop-slot insert-zone" data-slot-kind="' + kind + '" data-slot-index="' + index + '"' + extra + '>' +
            '<span class="drop-line"></span><span class="drop-plus">' + icon("plus") + "</span>" +
            '<span class="insert-hit"><button class="insert-btn" type="button" data-action="' + action + '" data-index="' + index + '"' + nameAttr + ' tabindex="-1" aria-label="Insert here" data-tip="Insert here">' + icon("plus") + "</button></span></div>";
    }

    function applySearchFilter() {
        if (App.page !== "workspace" || !App.search) return;
        var cards = $$("#controlList .control-card");
        var matches = 0;
        for (var i = 0; i < cards.length; i++) {
            var name = cards[i].getAttribute("data-name") || "";
            var hit = name.toLowerCase().indexOf(App.search.toLowerCase()) >= 0;
            cards[i].hidden = !hit;
            if (hit) matches++;
        }
        var empty = $("#searchEmpty");
        if (empty) {
            empty.textContent = "No controls match “" + App.search + "”.";
            empty.hidden = matches > 0;
        }
    }

    /* ---------------- Shared helpers ---------------- */
    var esc = escapeHtml, escAttr = escapeAttr;

    function withBusy(fn) {
        setBusy(1);
        return Promise.resolve().then(fn).then(function (value) {
            setBusy(-1);
            return value;
        }, function (err) {
            setBusy(-1);
            throw err;
        });
    }
    async function loadSelection() {
        try {
            var res = await withBusy(function () { return hostDispatch("selection", {}); });
            if (res && res.ok !== false && res.selection) return res.selection;
        } catch (e) {}
        return null;
    }
    function colorPropsFromSel(sel) {
        return sel ? (sel.colorTargets && sel.colorTargets.length ? sel.colorTargets : (sel.colorProps || [])) : [];
    }
    function colorShapesFromSel(sel) { return sel && sel.shapeLayers ? sel.shapeLayers : []; }
    function layersSelectedCount(sel) { return sel && sel.layers ? sel.layers.length : 0; }
    function selectionRefreshButton() {
        return '<button type="button" class="selection-refresh" data-mact="refresh-selection" aria-label="Refresh selection" data-tip="Refresh Timeline selection">' + icon("refresh") + "</button>";
    }
    function selectedLayerRows(sel) {
        if (!layersSelectedCount(sel)) return '<div class="selection-empty">Nothing selected in the Timeline.</div>';
        var rows = "";
        for (var i = 0; i < sel.layers.length; i++) {
            rows += '<div class="selection-item">' + icon(sel.layers[i].shape ? "grid" : "layers") +
                "<span>" + esc(sel.layers[i].name) + "</span></div>";
        }
        return '<div class="selection-list">' + rows + "</div>";
    }
    function selectedLayersBody(sel) { return selectedLayerRows(sel); }
    function selectionLayersBox(sel, title) {
        var n = layersSelectedCount(sel);
        return '<div class="selection-box" id="modalSelection">' +
            '<div class="selection-head">' + icon("cursor") + '<span class="selection-title">' + esc(title || "Selection") + "</span>" +
            '<span class="selection-count">' + plural(n, "layer") + "</span>" + selectionRefreshButton() + "</div>" +
            '<div class="selection-body">' + selectedLayersBody(sel) + "</div></div>";
    }
    function selectedColorRows(sel, mode) {
        var props = colorPropsFromSel(sel), shapes = colorShapesFromSel(sel), unique = sel && sel.uniqueColors ? sel.uniqueColors : [];
        var html = "", i;
        if (mode === "layers") {
            if (!shapes.length) return '<div class="selection-empty">Nothing selected in the Timeline.</div>';
            html += '<div class="selection-list">';
            for (i = 0; i < shapes.length && i < 8; i++) {
                html += '<div class="selection-item">' + icon("grid") + "<span>" + esc(shapes[i].name) + "</span></div>";
            }
            if (shapes.length > 8) html += '<div class="selection-item muted"><span>+' + (shapes.length - 8) + " more layers</span></div>";
            html += "</div>";
            if (unique.length) {
                html += '<div class="swatch-row" style="padding-top:6px">';
                for (i = 0; i < unique.length; i++) {
                    html += '<span class="swatch-chip"><i style="background:' + escAttr(unique[i].hex) + '"></i>' + esc(unique[i].hex) + "</span>";
                }
                html += "</div>";
            }
            if (unique.length > 5) html += '<div class="warn-note" style="margin-top:6px">Too many unique colors (' + unique.length + "). Max 5.</div>";
            return html;
        }
        var list = mode === "both" ? props.concat(shapes) : props;
        if (!list.length) return '<div class="selection-empty">Nothing selected in the Timeline.</div>';
        html += '<div class="selection-list">';
        if (mode === "both") {
            var total = 0;
            for (i = 0; i < props.length && total < 10; i++, total++) {
                html += '<div class="selection-item">' + icon("droplet") + "<span>" + esc(props[i].label) + "</span>" +
                    (props[i].expressioned ? '<span class="badge">Linked</span>' : "") + "</div>";
            }
            for (i = 0; i < shapes.length && total < 10; i++, total++) {
                html += '<div class="selection-item">' + icon("grid") + "<span>" + esc(shapes[i].name) + "</span></div>";
            }
            if (props.length + shapes.length > 10) html += '<div class="selection-item muted"><span>+' + (props.length + shapes.length - 10) + " more</span></div>";
        } else {
            for (i = 0; i < props.length && i < 10; i++) {
                html += '<div class="selection-item">' + icon("droplet") + "<span>" + esc(props[i].label) + "</span>" +
                    (props[i].expressioned ? '<span class="badge">Linked</span>' : "") + "</div>";
            }
            if (props.length > 10) html += '<div class="selection-item muted"><span>+' + (props.length - 10) + " more properties</span></div>";
        }
        html += "</div>";
        return html;
    }
    function selectionColorsCount(sel, mode) {
        if (mode === "layers") return colorShapesFromSel(sel).length;
        if (mode === "both") return colorPropsFromSel(sel).length + colorShapesFromSel(sel).length;
        return colorPropsFromSel(sel).length;
    }
    function selectionColorsBox(sel, mode, title) {
        return '<div class="selection-box" id="modalSelection">' +
            '<div class="selection-head">' + icon("cursor") + '<span class="selection-title">' + esc(title || "Selection") + "</span>" +
            '<span class="selection-count">' + selectionColorsCount(sel, mode) + " selected</span>" + selectionRefreshButton() + "</div>" +
            '<div class="selection-body">' + selectedColorRows(sel, mode) + "</div></div>";
    }

    /* ---------------- Switch detail ---------------- */
    function detailIconFor(type) {
        if (type === "color") return icon("palette");
        return icon(type === "slider" ? "settings-2" : "joystick");
    }
    function thumbKey(name) {
        return (App.state && App.state.comp ? App.state.comp.id : "0") + "\u0000" + name;
    }
    // Thumbnails belong to the artwork set inside an Item, not to its slot.
    // Keying by content keeps previews attached through reorders and renames.
    function itemThumbKey(item) {
        var linked = item && item.linked ? item.linked : [], ids = [], j;
        for (j = 0; j < linked.length; j++) ids.push(String(linked[j].layerId));
        ids.sort();
        return ids.join(",");
    }
    function thumbCache(sw) {
        var key = thumbKey(sw.name);
        if (!App.thumbs[key]) App.thumbs[key] = { files: {} };
        return App.thumbs[key];
    }
    function thumbEntry(sw, item) {
        return thumbCache(sw).files[itemThumbKey(item)] || null;
    }
    function currentThumbScale() {
        var n = parseInt(App.thumbScale, 10);
        return isNaN(n) ? 100 : clamp(n, 60, 140);
    }
    function thumbScaleMode(scale) {
        if (scale < 80) return "list";
        if (scale < 90) return "compact";
        if (scale < 125) return "normal";
        return "large";
    }
    function thumbScaleCardHeight(scale) {
        if (scale < 90) return Math.round(172 + (scale - 80) * 1.3);
        if (scale < 125) return Math.round(220 + (scale - 90) * 1.6);
        return Math.round(278 + (scale - 125) * 2.4);
    }
    function thumbScaleLabel(scale) {
        var mode = thumbScaleMode(scale);
        return mode === "list" ? "List" : scale + "%";
    }
    function applyThumbScaleLive(scale) {
        var page = document.querySelector(".thumb-page");
        if (!page) return;
        var mode = thumbScaleMode(scale), pageClasses = page.classList;
        pageClasses.remove("thumb-mode-list", "thumb-mode-compact", "thumb-mode-normal", "thumb-mode-large");
        pageClasses.add("thumb-mode-" + mode);
        page.style.setProperty("--thumb-h", thumbScaleCardHeight(scale) + "px");
        var grid = page.querySelector(".thumb-grid-view");
        if (grid) {
            grid.classList.remove("thumb-mode-list", "thumb-mode-compact", "thumb-mode-normal", "thumb-mode-large");
            grid.classList.add("thumb-mode-" + mode);
        }
        var label = $("#thumbScaleValue");
        if (label) label.textContent = thumbScaleLabel(scale);
    }
    function renderThumbScale() {
        var scale = currentThumbScale(), mode = thumbScaleMode(scale), label = thumbScaleLabel(scale);
        return '<div class="thumb-scale">' +
            '<span class="scale-end" aria-hidden="true">' + icon("list") + "</span>" +
            '<input id="thumbScale" class="thumb-scale-input" type="range" min="60" max="140" step="1" value="' + scale + '" aria-label="Thumbnail scale">' +
            '<span class="scale-end" aria-hidden="true">' + icon("grid") + "</span>" +
            '<span class="scale-value" id="thumbScaleValue">' + label + "</span>" +
            "</div>";
    }
    function thumbFootHtml() {
        var mode = thumbScaleMode(currentThumbScale()), hint = keyHintText();
        if (mode === "list") hint = hint.replace("tile", "row");
        return '<div class="thumb-board-foot">' + renderThumbScale() +
            '<span class="thumb-hint">' + esc(hint) + "</span></div>";
    }
    function renderListArtworkRows(sw, item, index) {
        var linked = item.linked || [], html = '<div class="thumb-list-art">';
        if (!linked.length) {
            html += '<div class="thumb-list-art-empty">No artwork layers linked yet.</div>';
        } else {
            for (var i = 0; i < linked.length; i++) {
                html += '<div class="thumb-list-art-row" data-name="' + escAttr(sw.name) + '" data-layer="' + escAttr(linked[i].layerId) + '" data-art-name="' + escAttr(linked[i].name) + '">' + icon("layers") +
                    '<button class="thumb-list-art-name" type="button" data-action="artwork-select" data-name="' + escAttr(sw.name) + '" data-layer-id="' + escAttr(linked[i].layerId) + '" data-tip="Select in Timeline">' + esc(linked[i].name) + "</button>" +
                    '<button class="thumb-list-art-unlink" type="button" data-action="unlink-artwork" data-name="' + escAttr(sw.name) + '" data-index="' + index + '" data-layer="' + escAttr(linked[i].layerId) + '" aria-label="Unlink layer" data-tip="Unlink from this Item">' + icon("unlink") + "</button>" +
                    "</div>";
            }
        }
        return html + "</div>";
    }
    function artDropOverlayHtml(num, label) {
        return '<div class="art-drop-overlay" aria-hidden="true">' +
            '<span class="art-drop-chip yes">' + icon("corner-down-right") + "<span>Drop here → " + num + " · " + esc(label) + "</span></span>" +
            '<span class="art-drop-chip no">' + icon("check") + "<span>Already in this item</span></span>" +
            "</div>";
    }
    function renderSwitchList(sw) {
        var html = '<div class="thumb-list">';
        for (var i = 0; i < sw.items.length; i++) {
            var item = sw.items[i], key = sw.name + "\u0000" + i, expanded = !!App.expanded[key];
            var thumb = thumbEntry(sw, item), linked = item.linked || [], num = (i + 1 < 10 ? "0" : "") + (i + 1);
            var flipLabel = expanded ? "Hide artwork" : "Show artwork";
            html += '<div class="thumb-list-item' + (expanded ? " expanded" : "") + '" data-name="' + escAttr(sw.name) + '" data-item-index="' + i + '" data-switch="' + escAttr(sw.name) + '">' +
                '<div class="thumb-list-row" data-action="thumb-key" data-name="' + escAttr(sw.name) + '" data-index="' + i + '" tabindex="0" role="button" aria-label="' + (App.liveKey ? "Key " : keyModLabel() + "+click to key ") + escAttr(item.label) + ' at the playhead">' +
                '<span class="list-num">' + num + "</span>" +
                '<span class="list-thumb">' + (thumb ? thumbSvg(thumb, "list-thumb-image") : '<span class="thumb-placeholder">' + icon("image") + "</span>") + "</span>" +
                '<span class="list-copy"><button class="list-title" type="button" data-action="inline-rename" data-rename-kind="item" data-name="' + escAttr(sw.name) + '" data-index="' + i + '" data-value="' + escAttr(item.label) + '" title="Click to rename">' + esc(item.label) + '</button><span class="list-meta">' + plural(linked.length, "artwork layer") + "</span></span>" +
                '<span class="list-actions">' +
                '<button class="card-btn flat" type="button" data-action="item-select" data-name="' + escAttr(sw.name) + '" data-index="' + i + '" aria-label="Select artwork" data-tip="Select artwork in Timeline">' + icon("cursor") + "</button>" +
                '<button class="card-btn flat" type="button" data-action="item-toggle" data-name="' + escAttr(sw.name) + '" data-index="' + i + '" aria-label="' + escAttr(flipLabel) + '" aria-expanded="' + (expanded ? "true" : "false") + '" data-tip="' + escAttr(flipLabel) + '">' + icon(expanded ? "image" : "list") + "</button>" +
                '<button class="card-btn danger" type="button" data-action="item-remove" data-name="' + escAttr(sw.name) + '" data-index="' + i + '" aria-label="Remove item" data-tip="Remove item">' + icon("trash") + "</button>" +
                "</span></div>" +
                (expanded ? renderListArtworkRows(sw, item, i) : "") +
                artDropOverlayHtml(num, item.label) +
                "</div>";
        }
        html += '<button class="thumb-list-add" type="button" data-action="add-items" data-name="' + escAttr(sw.name) + '" data-index="' + sw.items.length + '">' + icon("plus") + "<span>Add item</span></button>";
        return html + "</div>";
    }
    function renderEssentialList(ctrl) {
        var html = '<div class="thumb-list essential-thumb-list">';
        for (var i = 0; i < ctrl.labels.length; i++) {
            var thumb = essentialThumbEntry(ctrl, i), num = (i + 1 < 10 ? "0" : "") + (i + 1);
            html += '<div class="thumb-list-row" data-action="essential-key" data-index="' + i + '" tabindex="0" role="button" aria-label="' + (App.liveKey ? "Key " : keyModLabel() + "+click to key ") + escAttr(ctrl.labels[i]) + ' at the playhead">' +
                '<span class="list-num">' + num + "</span>" +
                '<span class="list-thumb">' + (thumb ? thumbSvg(thumb, "list-thumb-image") : '<span class="thumb-placeholder">' + icon("image") + "</span>") + "</span>" +
                '<span class="list-copy"><span class="list-title">' + esc(ctrl.labels[i]) + '</span><span class="list-meta">Essential state</span></span>' +
                "</div>";
        }
        return html + "</div>";
    }
    function switchNeedsRender(sw) {
        for (var i = 0; i < sw.items.length; i++) {
            var item = sw.items[i];
            if ((item.linked || []).length && !thumbEntry(sw, item)) return true;
        }
        return false;
    }
    function thumbUrl(path) {
        var raw = String(path || "");
        if (/^data:/i.test(raw)) return raw;
        var p = raw.replace(/\\/g, "/");
        if (p.charAt(0) !== "/") p = "/" + p;
        return "file://" + encodeURI(p);
    }
    function thumbSvg(entry, cls) {
        if (!entry || !entry.path) return "";
        var comp = App.state && App.state.comp ? App.state.comp : { width: 640, height: 360 },
            c = entry.crop || { x: 0, y: 0, w: comp.width, h: comp.height };
        return '<svg class="' + (cls || "thumb-svg") + '" viewBox="' + c.x + " " + c.y + " " + c.w + " " + c.h + '" preserveAspectRatio="xMidYMid meet">' +
            '<image data-thumb-path="' + escAttr(entry.path) + '" href="' + escAttr(thumbUrl(entry.path)) + '#r0" x="0" y="0" width="' + comp.width + '" height="' + comp.height + '" preserveAspectRatio="none"></image></svg>';
    }
    function flashKeyedCard(card) {
        if (!card) return;
        card.classList.remove("keyed-flash");
        void card.offsetWidth;
        card.classList.add("keyed-flash");
        setTimeout(function () { if (card) card.classList.remove("keyed-flash"); }, 650);
    }
    function flashSwitchedCard(card) {
        if (!card) return;
        card.classList.remove("switched-flash");
        void card.offsetWidth;
        card.classList.add("switched-flash");
        setTimeout(function () { if (card) card.classList.remove("switched-flash"); }, 650);
    }
    var loadedFlashTimer = null;
    function flashControllerLoaded() {
        var card = document.querySelector(".controller-row .controller-card");
        if (!card || card.classList.contains("essential-controller")) return;
        if (loadedFlashTimer) clearTimeout(loadedFlashTimer);
        card.classList.remove("loaded-flash");
        void card.offsetWidth;
        card.classList.add("loaded-flash");
        loadedFlashTimer = setTimeout(function () {
            loadedFlashTimer = null;
            var current = document.querySelector(".controller-row .controller-card");
            if (current) current.classList.remove("loaded-flash");
        }, 900);
    }
    function keyModLabel() { return IS_MAC ? "Cmd" : "Ctrl"; }
    function keyHintText() {
        return App.liveKey
            ? "Live key is on · click a tile to key at the playhead."
            : keyModLabel() + "+click a tile to key at the playhead.";
    }
    var AUTO_FLIP_MS = 6000;
    function clearFlipTimer(key) {
        if (App.flipTimers[key]) {
            clearTimeout(App.flipTimers[key]);
            delete App.flipTimers[key];
        }
    }
    function scheduleAutoFlip(name, index) {
        var key = name + "\u0000" + index;
        clearFlipTimer(key);
        App.flipTimers[key] = setTimeout(function () {
            delete App.flipTimers[key];
            if (!App.expanded[key]) return;
            if (App.modal || drag || pendingDrag || artworkDrag || App.inlineEditing || App.hoverCardKey === key) {
                if (App.expanded[key]) scheduleAutoFlip(name, index);
                return;
            }
            if (App.page !== "switch" || App.detail !== name) return;
            delete App.expanded[key];
            render({ preserveScroll: true });
        }, AUTO_FLIP_MS);
    }
    function renderSwitchCard(sw, item, index, thumb) {
        var key = sw.name + "\u0000" + index;
        var flipped = !!App.expanded[key];
        var linked = item.linked || [], count = linked.length;
        var num = (index + 1 < 10 ? "0" : "") + (index + 1);
        var nameAttr = escAttr(sw.name), label = esc(item.label);
        var flipLabel = flipped ? "Show thumbnail" : "Show artwork in " + item.label;
        var html = '<div class="switch-card' + (flipped ? " flipped" : "") + '" data-action="thumb-key" data-name="' + nameAttr + '" data-index="' + index + '" data-item-index="' + index + '" data-switch="' + nameAttr + '" tabindex="0" role="button" aria-label="' + (App.liveKey ? "Key " : keyModLabel() + "+click to key ") + escAttr(item.label) + ' at the playhead">';

        html += '<div class="card-top">' +
            '<span class="card-num">' + num + "</span>" +
            '<button class="card-title" type="button" data-action="inline-rename" data-rename-kind="item" data-name="' + nameAttr + '" data-index="' + index + '" data-value="' + escAttr(item.label) + '" title="Click to rename">' + label + "</button>" +
            '<button class="card-btn flat danger" type="button" data-action="item-remove" data-name="' + nameAttr + '" data-index="' + index + '" aria-label="Remove item" data-tip="Remove item">' + icon("trash") + "</button>" +
            "</div>";

        html += '<div class="switch-card-body">' +
            '<div class="switch-card-body-inner">' +
            '<div class="switch-body-face front">' +
            '<div class="thumb-stage">' +
            (thumb ? thumbSvg(thumb, "thumb-image") : '<span class="thumb-placeholder">' + icon("image") + "</span>") +
            "</div></div>" +
            '<div class="switch-body-face back">' +
            '<div class="art-scroll">';
        if (count) {
            html += '<div class="art-list">';
            for (var k = 0; k < linked.length; k++) {
                html += '<div class="art-row" data-action="noop" data-name="' + nameAttr + '" data-layer="' + escAttr(linked[k].layerId) + '" data-art-name="' + escAttr(linked[k].name) + '">' + icon("layers") +
                    '<button class="art-name" type="button" data-action="artwork-select" data-name="' + nameAttr + '" data-layer-id="' + escAttr(linked[k].layerId) + '" data-tip="Click to select · drag to another Item" title="Click to select in Timeline">' + esc(linked[k].name) + "</button>" +
                    '<button class="art-unlink" type="button" data-action="unlink-artwork" data-name="' + nameAttr + '" data-index="' + index + '" data-layer="' + escAttr(linked[k].layerId) + '" aria-label="Unlink layer" data-tip="Unlink from this Item">' + icon("unlink") + "</button>" +
                    "</div>";
            }
            html += "</div>";
        } else {
            html += '<div class="art-empty">No artwork layers are linked to this Item yet.</div>';
        }
        html += '<div class="add-wrap"><button class="add-art-circle" type="button" data-action="item-add-artwork" data-name="' + nameAttr + '" data-index="' + index + '" aria-label="Add selected artwork" data-tip="Add selected artwork">' + icon("plus") + "</button></div>" +
            "</div></div>" +
            "</div></div>";

        html += '<div class="card-action-row">' +
            '<button class="card-btn flat hover-bright" type="button" data-action="item-select" data-name="' + nameAttr + '" data-index="' + index + '" aria-label="Select artwork" data-tip="Select artwork in Timeline">' + icon("cursor") + "</button>" +
            '<button class="card-btn flip-btn" type="button" data-action="item-toggle" data-name="' + nameAttr + '" data-index="' + index + '" aria-label="' + escAttr(flipLabel) + '" aria-expanded="' + (flipped ? "true" : "false") + '" data-tip="' + (flipped ? "Show thumbnail" : "Show artwork") + '">' + icon(flipped ? "image" : "list") + "</button>" +
            "</div>";

        // Direct child of the card so it never rotates or mirrors with the body.
        html += '<div class="art-drop-overlay" aria-hidden="true">' +
            '<span class="art-drop-chip yes">' + icon("corner-down-right") + "<span>Drop here → " + num + " · " + label + "</span></span>" +
            '<span class="art-drop-chip no">' + icon("check") + "<span>Already in this item</span></span>" +
            "</div>";
        html += "</div>";
        return html;
    }
    function renderSwitchBoard(sw) {
        var scale = currentThumbScale(), mode = thumbScaleMode(scale);
        var grid = '<div class="thumb-board thumb-grid-view thumb-mode-' + mode + '" id="switchBoard">';
        for (var i = 0; i < sw.items.length; i++) {
            grid += renderSwitchCard(sw, sw.items[i], i, thumbEntry(sw, sw.items[i]));
        }
        grid += '<button class="add-item-slot" type="button" data-action="add-items" data-name="' + escAttr(sw.name) + '" data-index="' + sw.items.length + '" aria-label="Add item" data-tip="Add item">' + icon("plus") + "</button>";
        grid += "</div>";
        var list = renderSwitchList(sw);
        return '<div class="thumb-scroll">' + grid + list + "</div>" + thumbFootHtml();
    }
    function renderSwitchPage(sw) {
        var type = sw.type === "slider" ? "slider" : "dropdown";
        var control = findControl(sw.name) || { pushed: false };
        var linked = sw.linkedCount || 0;
        var needsRender = switchNeedsRender(sw);
        var scale = currentThumbScale();
        var html = '<div class="page thumb-page' + (App.liveKey ? " live-on" : "") + ' thumb-mode-' + thumbScaleMode(scale) + '" style="--thumb-h:' + thumbScaleCardHeight(scale) + 'px"><div class="detail-head">';
        html += '<div class="detail-title-row">' +
            backButton() +
            '<div class="detail-icon">' + detailIconFor(type) + "</div>" +
            '<div class="detail-copy"><button class="detail-title detail-title-btn" data-action="inline-rename" data-rename-kind="switch" data-name="' + escAttr(sw.name) + '" data-value="' + escAttr(sw.name) + '" title="Click to rename">' + esc(sw.name) + "</button>" +
            '<div class="detail-sub">' +
            "<span>" + plural(sw.items.length, "item") + "</span>" +
            '<span class="meta-sep"></span><span>' + plural(linked, "linked layer") + "</span>" +
            (control.pushed ? '<span class="meta-sep"></span><span class="pushed-mark">' + icon("check") + "Published</span>" : "") +
            "</div></div>" +
            '<div class="detail-actions">' + headerLockButton() + '<button class="menu-trigger" type="button" data-action="switch-header-menu" data-name="' + escAttr(sw.name) + '" aria-haspopup="menu" aria-label="Switch actions" data-tip="Switch actions">' + icon("more") + "</button></div></div>";
        html += '<div class="detail-toolbar"><div class="segmented" role="group" aria-label="Switch type">' +
            '<button type="button" class="' + (type === "dropdown" ? "active dropdown" : "") + '" data-action="switch-type" data-type="dropdown" data-name="' + escAttr(sw.name) + '">Drop-down</button>' +
            '<button type="button" class="' + (type === "slider" ? "active slider" : "") + '" data-action="switch-type" data-type="slider" data-name="' + escAttr(sw.name) + '">Slider</button>' +
            "</div>" +
            '<button class="btn small" type="button" data-action="add-items" data-name="' + escAttr(sw.name) + '" data-index="' + sw.items.length + '">' + icon("plus") + "Add item</button>" +
            '<div class="switch-view-tools">' +
            '<button class="icon-btn live-key-btn' + (App.liveKey ? " active" : "") + '" type="button" data-action="toggle-live-key" aria-pressed="' + (App.liveKey ? "true" : "false") + '" aria-label="Live key" data-tip="' + escAttr(App.liveKey ? "Live key on: click tiles to key" : "Live key off: " + keyModLabel() + "+click tiles to key") + '">' + icon("keyframe") + "</button>" +
            '<button class="icon-btn thumb-render-btn' + (needsRender ? " needs-render" : "") + '" type="button" data-action="thumb-render" data-name="' + escAttr(sw.name) + '" aria-label="Render thumbnails" data-tip="' + (needsRender ? "Render thumbnails" : "Refresh thumbnails") + '">' + icon("image") + "</button>" +
            "</div></div>";
        html += "</div>";
        html += renderSwitchBoard(sw);
        html += "</div>";
        return html;
    }

    /* ---------------- Essential Properties hub ---------------- */
    function findEssentialControl(name) {
        var e = App.state && App.state.essential;
        if (!e || !e.controls) return null;
        for (var i = 0; i < e.controls.length; i++) if (e.controls[i].name === name) return e.controls[i];
        return null;
    }
    function essentialThumbKey(ctrl) {
        var e = App.state && App.state.essential;
        var comp = App.state && App.state.comp;
        return (comp ? comp.id : "0") + "\u0000ESS\u0000" + (e ? e.layerId : "0") + "\u0000" + ctrl.name + "\u0000" + ctrl.labels.join("|");
    }
    function essentialThumbCache(ctrl) {
        var key = essentialThumbKey(ctrl);
        if (!App.thumbs[key]) App.thumbs[key] = { files: {} };
        return App.thumbs[key];
    }
    function essentialThumbEntry(ctrl, index) { return essentialThumbCache(ctrl).files[index] || null; }
    function essentialNeedsRender(ctrl) {
        for (var i = 0; i < ctrl.labels.length; i++) if (!essentialThumbEntry(ctrl, i)) return true;
        return false;
    }
    function renderEssentialCard(ctrl, index, thumb) {
        var num = (index + 1 < 10 ? "0" : "") + (index + 1);
        return '<div class="essential-card" data-action="essential-key" data-index="' + index + '" tabindex="0" role="button" aria-label="' + (App.liveKey ? "Key " : keyModLabel() + "+click to key ") + escAttr(ctrl.labels[index]) + ' at the playhead">' +
            '<div class="card-top"><span class="card-num">' + num + '</span><span class="card-title static" title="' + escAttr(ctrl.labels[index]) + '">' + esc(ctrl.labels[index]) + "</span></div>" +
            '<div class="switch-card-body"><div class="switch-body-face front"><div class="thumb-stage">' +
            (thumb ? thumbSvg(thumb, "thumb-image") : '<span class="thumb-placeholder">' + icon("image") + "</span>") +
            "</div></div></div></div>";
    }
    function renderEssentialControlCard(c, index) {
        if (c.type === "color") {
            var rgb255 = essentialColorRgb255(c.color);
            var hex = c.hex || essentialColorHex(rgb255);
            return '<div class="control-card readonly-control essential-color-card clickable" data-action="open-essential-color" data-name="' + escAttr(c.name) + '" data-property-index="' + c.propertyIndex + '" data-index="' + index + '" tabindex="0" role="button" aria-label="Change ' + escAttr(c.name) + ' color">' +
                '<button class="type-tile swatch swatch-btn" type="button" data-swatch aria-label="Change ' + escAttr(c.name) + ' color" data-tip="Change color" style="background:' + escAttr(hex) + '"></button>' +
                '<div class="control-copy"><div class="control-title-row"><span class="control-name">' + esc(c.name) + '</span><span class="type-chip color">Color</span></div>' +
                '<div class="control-meta"><span data-hex>' + esc(hex) + "</span></div></div>" +
                '<div class="control-trailing"><button class="card-btn essential-key-btn" type="button" data-action="essential-key-color" data-name="' + escAttr(c.name) + '" aria-label="Key current color at playhead" data-tip="Key current color at playhead">' + icon("keyframe") + "</button></div>" +
                "</div>";
        }
        var isSlider = c.type === "slider";
        var typeClass = isSlider ? "slider" : "dropdown";
        var typeLabel = isSlider ? "Slider" : "Drop-down";
        return '<div class="control-card readonly-control" data-action="open-essential-control" data-name="' + escAttr(c.name) + '" data-index="' + index + '" tabindex="0" role="button" aria-label="Open ' + escAttr(c.name) + '">' +
            '<div class="type-tile ' + typeClass + '">' + icon(isSlider ? "settings-2" : "joystick") + "</div>" +
            '<div class="control-copy"><div class="control-title-row"><span class="control-name">' + esc(c.name) + '</span><span class="type-chip ' + typeClass + '">' + typeLabel + "</span></div>" +
            '<div class="control-meta"><span>' + plural(c.labels.length, "item") + "</span></div></div>" +
            "</div>";
    }
    function renderEssentialWorkspace() {
        var e = App.state.essential, controls = e.controls || [];
        var html = '<div class="page">';
        html += '<div class="controller-row">' +
            '<section class="controller-card essential-controller">' +
            '<div class="controller-main">' +
            '<div class="app-tile essential">' + icon("layers") + "</div>" +
            '<div class="controller-copy"><div class="controller-name-row"><span class="controller-name">' + esc(e.layerName) + '</span><span class="badge essential">Essential</span></div>' +
            '<div class="controller-meta"><span>Precomp</span></div></div>' +
            '<div class="controller-header-actions">' +
            headerLockButton() +
            '<button class="menu-trigger" type="button" data-action="controller-header-menu" data-kind="essential" aria-haspopup="menu" aria-label="Essential precomp actions" data-tip="Precomp actions">' + icon("more") + "</button>" +
            "</div>" +
            "</div></section></div>";
        html += '<div class="section-head"><span class="section-title">Controls</span><span class="count-pill">' + controls.length + "</span>" +
            '<div class="section-tools"><span class="pushed-mark">' + icon("lock") + "Read-only</span></div></div>";
        html += '<div class="card-list essential-control-list" id="controlList">';
        for (var i = 0; i < controls.length; i++) html += renderEssentialControlCard(controls[i], i);
        html += "</div></div>";
        return html;
    }
    function renderEssentialSwitchPage(ctrl) {
        var e = App.state.essential;
        var needsRender = essentialNeedsRender(ctrl);
        var typeClass = ctrl.type === "slider" ? "slider" : "dropdown";
        var typeLabel = ctrl.type === "slider" ? "Slider" : "Drop-down";
        var scale = currentThumbScale(), mode = thumbScaleMode(scale);
        var html = '<div class="page thumb-page' + (App.liveKey ? " live-on" : "") + ' thumb-mode-' + mode + '" style="--thumb-h:' + thumbScaleCardHeight(scale) + 'px"><div class="detail-head">';
        html += '<div class="detail-title-row">' +
            backButton() +
            '<div class="detail-icon">' + detailIconFor(ctrl.type) + "</div>" +
            '<div class="detail-copy"><h1 class="detail-title">' + esc(ctrl.name) + "</h1>" +
            '<div class="detail-sub"><span>' + plural(ctrl.labels.length, "item") + '</span><span class="meta-sep"></span><span>Precomp: ' + esc(e.layerName) + '</span><span class="meta-sep"></span><span class="pushed-mark">' + icon("lock") + "Read-only</span></div></div>" +
            '<div class="detail-actions">' + headerLockButton() + '<button class="icon-btn" data-action="essential-select-layer" aria-label="Select precomp layer" data-tip="Select precomp layer">' + icon("cursor") + "</button></div></div>";
        html += '<div class="detail-toolbar"><span class="type-chip ' + typeClass + '">' + typeLabel + "</span>" +
            '<div class="switch-view-tools">' +
            '<button class="icon-btn live-key-btn' + (App.liveKey ? " active" : "") + '" type="button" data-action="toggle-live-key" aria-pressed="' + (App.liveKey ? "true" : "false") + '" aria-label="Live key" data-tip="' + escAttr(App.liveKey ? "Live key on: click tiles to key" : "Live key off: " + keyModLabel() + "+click tiles to key") + '">' + icon("keyframe") + "</button>" +
            '<button class="icon-btn thumb-render-btn' + (needsRender ? " needs-render" : "") + '" type="button" data-action="essential-thumb-render" data-name="' + escAttr(ctrl.name) + '" aria-label="Render thumbnails" data-tip="' + (needsRender ? "Render thumbnails" : "Refresh thumbnails") + '">' + icon("image") + "</button>" +
            "</div></div></div>";
        var scale = currentThumbScale(), mode = thumbScaleMode(scale);
        var grid = '<div class="thumb-board thumb-grid-view thumb-mode-' + mode + '" id="switchBoard">';
        for (var i = 0; i < ctrl.labels.length; i++) grid += renderEssentialCard(ctrl, i, essentialThumbEntry(ctrl, i));
        grid += "</div>";
        html += '<div class="thumb-scroll">' + grid + renderEssentialList(ctrl) + "</div>";
        html += thumbFootHtml();
        html += "</div>";
        return html;
    }

    /* ---------------- Color detail ---------------- */
    function colorPageValues(co) {
        var c = co.color || [0.5, 0.5, 0.5, 1];
        return {
            r: clamp(Math.round(c[0] * 255), 0, 255),
            g: clamp(Math.round(c[1] * 255), 0, 255),
            b: clamp(Math.round(c[2] * 255), 0, 255),
            hex: rgbToHex(c).toUpperCase()
        };
    }
    function renderColorPage(co) {
        var v = colorPageValues(co);
        ensureColorSession(co);
        var control = findControl(co.name) || { pushed: false };
        var links = co.links || [];
        var layerIds = {}, layerCount = 0;
        for (var i = 0; i < links.length; i++) {
            var key = String(links[i].layerId);
            if (!layerIds[key]) { layerIds[key] = true; layerCount++; }
        }
        var html = '<div class="page"><div class="detail-head">';
        html += '<div class="detail-title-row">' +
            backButton() +
            '<div class="detail-icon swatch" style="background:' + escAttr(v.hex) + '"></div>' +
            '<div class="detail-copy"><button class="detail-title detail-title-btn" data-action="inline-rename" data-rename-kind="color" data-name="' + escAttr(co.name) + '" data-value="' + escAttr(co.name) + '" title="Click to rename">' + esc(co.name) + "</button>" +
            '<div class="detail-sub">' +
            "<span>" + esc(v.hex) + "</span>" +
            '<span class="meta-sep"></span><span>' + plural(links.length, "linked property", "linked properties") + "</span>" +
            '<span class="meta-sep"></span><span>' + plural(layerCount, "layer") + "</span>" +
            (control.pushed ? '<span class="meta-sep"></span><span class="pushed-mark">' + icon("check") + "Published</span>" : "") +
            "</div></div>" +
            '<div class="detail-actions">' + headerLockButton() + '<button class="menu-trigger" type="button" data-action="color-header-menu" data-name="' + escAttr(co.name) + '" aria-haspopup="menu" aria-label="Color actions" data-tip="Color actions">' + icon("more") + "</button></div></div>";
        html += "</div>";

        var hsv = rgbToHsv(v.r, v.g, v.b);
        html += '<section class="color-editor">' +
            '<div class="picker-main">' +
            '<div class="picker-sv" id="colorSV" role="application" aria-label="Saturation and brightness" style="background:linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(' + Math.round(hsv.h) + ', 100%, 50%))">' +
            '<span class="picker-knob" id="colorKnob" style="left:' + (hsv.s * 100) + '%;top:' + ((1 - hsv.v) * 100) + '%"></span></div>' +
            '<div class="picker-hue" id="colorHue" role="slider" aria-label="Hue">' +
            '<span class="picker-hue-knob" id="colorHueKnob" style="top:' + (hsv.h / 360 * 100) + '%"></span></div>' +
            '<div class="picker-preview" id="colorPreview" style="background:' + escAttr(v.hex) + '"></div>' +
            "</div>" +
            '<div class="picker-fields">' +
            '<label class="picker-field"><span>R</span><input id="colorR" type="number" min="0" max="255" value="' + v.r + '" aria-label="Red"></label>' +
            '<label class="picker-field"><span>G</span><input id="colorG" type="number" min="0" max="255" value="' + v.g + '" aria-label="Green"></label>' +
            '<label class="picker-field"><span>B</span><input id="colorB" type="number" min="0" max="255" value="' + v.b + '" aria-label="Blue"></label>' +
            '<label class="picker-field hex"><span>Hex</span><input id="colorHex" type="text" maxlength="7" value="' + escAttr(v.hex) + '" aria-label="Hex color" spellcheck="false"></label>' +
            "</div>" +
            '<div class="picker-actions"><button id="colorRevert" class="btn color-revert" type="button" data-action="color-revert" data-name="' + escAttr(co.name) + '" disabled>Revert</button>' +
            '<button id="colorApply" class="btn primary" type="button" data-action="color-apply" data-name="' + escAttr(co.name) + '" disabled>Set Color</button></div>' +
            "</section>";

        html += '<div class="color-actions">' +
            '<button class="color-action primary" type="button" data-action="color-add-links" data-name="' + escAttr(co.name) + '" data-tip="Link selected properties to this Color so they follow it">' +
            '<span class="color-action-icon">' + icon("link") + "</span><span>Link selected</span></button>" +
            '<button class="color-action" type="button" data-action="color-spill" data-name="' + escAttr(co.name) + '" data-tip="Apply this color once to the selected properties (no link)">' +
            '<span class="color-action-icon">' + icon("copy") + "</span><span>Paste Color</span></button>" +
            "</div>";

        html += '<div class="section-head"><span class="section-title">Linked properties</span><span class="count-pill">' + links.length + "</span>" +
            '<div class="section-tools"><span class="color-mode-note">' + (links.length ? "Values follow this Master Color." : "Nothing is linked yet.") + "</span></div></div>";
        if (!links.length) {
            html += '<div class="empty-inline">' + icon("link") + "<strong>No linked properties</strong>" +
                "<span>Select properties in the Timeline and use Link selected.</span></div>";
        } else {
            html += '<div class="link-list">';
            for (i = 0; i < links.length; i++) {
                html += '<div class="link-row">' + icon("droplet") +
                    '<span class="link-name" title="' + escAttr(links[i].label) + '">' + esc(links[i].label) + "</span>" +
                    '<div class="link-actions">' +
                    '<button class="icon-btn" data-action="color-select-prop" data-name="' + escAttr(co.name) + '" data-index="' + i + '" aria-label="Select property" data-tip="Select this property">' + icon("cursor") + "</button>" +
                    '<button class="icon-btn danger" data-action="color-unlink" data-name="' + escAttr(co.name) + '" data-index="' + i + '" aria-label="Unlink property" data-tip="Unlink property">' + icon("unlink") + "</button>" +
                    "</div></div>";
            }
            html += "</div>";
        }
        html += "</div>";
        return html;
    }

    /* ---------------- Publish ---------------- */
    function renderPublishPage() {
        var p = App.publish;
        var s = App.state;
        if (!p && !App.publishLoading) {
            App.publishLoading = true;
            setTimeout(function () { App.publishLoading = false; loadPublish(); }, 0);
        }
        var html = '<div class="page"><div class="detail-head">';
        html += '<div class="detail-title-row">' +
            backButton() +
            '<div class="detail-icon">' + icon("upload") + "</div>" +
            '<div class="detail-copy"><h1 class="detail-title">Publish</h1>' +
            '<div class="detail-sub"><span>Push Master Control properties into a composition’s Essential Graphics.</span></div></div></div>';
        html += "</div>";

        var targets = p && p.targets && p.targets.length ? p.targets : (s.targets || []);
        html += '<div class="publish-target"><div class="field-label">Target composition</div><div class="publish-target-row">' +
            icon("monitor") + '<select id="publishTarget" aria-label="Target composition">';
        var currentTarget = App.targetId || (p && p.target ? String(p.target.id) : "");
        var seen = {};
        for (var i = 0; i < targets.length; i++) {
            seen[String(targets[i].id)] = true;
            html += '<option value="' + escAttr(targets[i].id) + '"' + (String(targets[i].id) === String(currentTarget) ? " selected" : "") + ">" +
                esc(targets[i].name) + (targets[i].controllerComp ? " (current)" : "") + "</option>";
        }
        html += "</select>" +
            '<button class="icon-btn" data-action="publish-refresh" aria-label="Refresh target compositions" data-tip="Refresh target compositions">' + icon("refresh") + "</button></div></div>";

        if (!p) {
            html += '<div class="publish-loading"><span class="spinner"></span> Reading Essential Graphics…</div>';
            html += "</div>";
            return html;
        }
        if (!p.entries.length) {
            html += '<div class="empty-inline">' + icon("upload") + "<strong>No controls found</strong>" +
                "<span>Add a Switch or Color to the Master Control, then return here to publish.</span></div>";
        } else {
            html += '<div class="section-head"><span class="section-title">Controls</span><span class="count-pill">' + p.entries.length + "</span>" +
                '<div class="section-tools"><span class="color-mode-note">' + p.pushedCount + " of " + p.entries.length + " published</span></div></div>";
            html += '<div class="publish-list">';
            for (i = 0; i < p.entries.length; i++) {
                var e = p.entries[i], tile;
                if (e.kind === "Color") {
                    var color = findColor(e.name);
                    tile = '<span class="publish-tile swatch" style="background:' + escAttr(color ? color.hex : "#808080") + '"></span>';
                } else {
                    tile = '<span class="publish-tile">' + icon(e.type === "Slider" ? "settings-2" : e.type === "Color" ? "palette" : "joystick") + "</span>";
                }
                var status = e.pushed
                    ? '<span class="publish-status pushed">' + icon("check") + "Published</span>"
                    : e.canPush ? '<span class="publish-status">Ready</span>' : '<span class="publish-status">Unavailable</span>';
                html += '<div class="publish-row">' + tile +
                    '<div class="publish-copy"><div class="publish-name">' + esc(e.name) + "</div><div class=\"publish-type\">" + esc(e.kind) + " · " + esc(e.type) + "</div></div>" +
                    status +
                    (e.pushed || !e.canPush ? '<span class="spacer"></span>' :
                        '<button class="btn small" data-action="push-entry" data-name="' + escAttr(e.name) + '" data-effect-index="' + escAttr(e.effectIndex) + '" data-match="' + escAttr(e.matchName) + '">Push</button>') +
                    "</div>";
            }
            html += "</div>";
            html += '<div class="publish-footer"><div class="publish-footer-copy">' +
                '<div class="publish-summary">' + p.pushedCount + " published · " + p.eligibleCount + " ready to push</div>" +
                '<button class="link-btn" data-action="open-eg">' + icon("external") + "Open in Essential Graphics</button>" +
                "</div>" +
                '<button class="btn primary" data-action="publish-all"' + (p.eligibleCount ? "" : " disabled") + ">" + icon("upload") + "Push all</button></div>";
        }
        html += "</div>";
        return html;
    }

    /* ---------------- Host actions ---------------- */
    async function perform(action, payload, opts) {
        opts = opts || {};
        setBusy(1);
        try {
            var res = await hostDispatch(action, payload || {});
            if (res && res.ok === false) {
                if (res.code === "CONFIRM") return { confirm: res };
                throw new Error(res.error || "The action failed.");
            }
            if (res && res.state) {
                try { applyState(res.state); } catch (stateErr) {}
            }
            if (!opts.silent && res && res.message) toast("success", res.message);
            return { ok: true, res: res };
        } catch (e) {
            var message = e && e.message ? e.message : String(e);
            if (e && e.message === "The action failed." && opts.quiet) {}
            if (!opts.quiet) toast("error", message);
            return { error: message };
        } finally {
            setBusy(-1);
        }
    }
    function confirmAction(result, action, payload, opts) {
        opts = opts || {};
        var confirm = result.confirm || {};
        var done = function () {
            if (opts.onDone) opts.onDone();
            else render({ preserveScroll: true });
        };
        openModal({
            title: opts.title || "Are you sure?",
            body: '<p class="modal-message">' + esc(confirm.message || "") + "</p>" +
                (opts.note ? '<div class="modal-hint">' + esc(opts.note) + "</div>" : ""),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn ' + (opts.danger === false ? "primary" : "danger") + '" data-mact="submit">' +
                esc(confirm.confirmLabel || opts.confirmLabel || "Confirm") + "</button>",
            actions: {
                submit: async function () {
                    setModalBusy(true);
                    var again = await perform(action, Object.assign({}, payload, { force: true }), { quiet: true });
                    setModalBusy(false);
                    if (again.ok) {
                        closeModal();
                        done();
                    } else if (again.confirm) {
                        toast("error", "Still waiting for confirmation.");
                        closeModal();
                    } else if (again.error) {
                        toast("error", again.error);
                    }
                }
            }
        });
    }
    async function performConfirmed(action, payload, opts) {
        opts = opts || {};
        var res = await perform(action, payload, opts);
        if (res.confirm) {
            confirmAction(res, action, payload, opts);
            return { confirm: true };
        }
        if (res.ok) {
            if (opts.onDone) opts.onDone();
            else render({ preserveScroll: true });
        }
        return res;
    }

    /* ---------------- Modal system ---------------- */
    function openModal(cfg) {
        closeMenu();
        cfg = cfg || {};
        cfg.actions = cfg.actions || {};
        if (cfg.kind !== "load-picker") {
            stopPickerWatch();
            App.loadPickerActiveId = null;
            App.loadPickerMode = null;
        }
        App.modal = cfg;
        var host = $("#overlayHost");
        if (!host) return;
        host.innerHTML = '<div class="overlay" data-overlay>' +
            '<div class="modal' + (cfg.wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-label="' + escAttr(cfg.title || "Dialog") + '">' +
            '<div class="modal-head">' +
            '<div class="modal-head-copy"><div class="modal-title-line"><h2 class="modal-title">' + esc(cfg.title || "") + "</h2>" + (cfg.titleChip || "") + "</div></div>" +
            '<button class="icon-btn modal-close" data-mact="close" aria-label="Close dialog">' + icon("x") + "</button></div>" +
            '<div class="modal-body">' + (cfg.body || "") + "</div>" +
            (cfg.footer ? '<div class="modal-foot">' + cfg.footer + "</div>" : "") +
            "</div></div>";
        var focusEl = $(".modal [data-autofocus]") || $(".modal input:not([type=hidden])") || $(".modal .btn.primary") || $(".modal [data-mact=close]");
        setTimeout(function () { if (focusEl) try { focusEl.focus(); if (focusEl.select && focusEl.tagName === "INPUT" && focusEl.type === "text") focusEl.select(); } catch (e) {} }, 30);
    }
    function closeModalRaw() {
        App.modal = null;
        stopPickerWatch();
        App.loadPickerActiveId = null;
        App.loadPickerMode = null;
        var host = $("#overlayHost");
        if (host) host.innerHTML = "";
    }
    function closeModal() {
        if (App.essentialColor) { cancelEssentialColorModal(); return; }
        closeModalRaw();
    }
    function setModalBusy(on) {
        var modal = $(".modal");
        if (modal) modal.classList.toggle("locked", !!on);
    }
    function updateModalBody(html) {
        var body = $(".modal-body");
        if (body) body.innerHTML = html;
    }
    function showFieldError(id, message) {
        var el = document.getElementById(id);
        if (!el) return;
        el.textContent = message;
        el.hidden = false;
    }
    function hideFieldError(id) {
        var el = document.getElementById(id);
        if (el) { el.textContent = ""; el.hidden = true; }
    }
    function inputValue(id) {
        var el = document.getElementById(id);
        return el && typeof el.value === "string" ? el.value : "";
    }
    function modalPrompt(cfg) {
        openModal({
            title: cfg.title || "Rename",
            body: '<div class="field">' +
                '<input id="promptInput" class="input" data-autofocus type="text" value="' + escAttr(cfg.value || "") + '"' +
                ' aria-label="' + escAttr(cfg.label || cfg.title || "Name") + '"' +
                (cfg.placeholder ? ' placeholder="' + escAttr(cfg.placeholder) + '"' : "") + ' autocomplete="off" spellcheck="false">' +
                (cfg.note ? '<div class="modal-hint">' + esc(cfg.note) + "</div>" : "") +
                '<div class="field-error" id="promptError" hidden></div></div>',
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit">' + esc(cfg.submitLabel || "Save") + "</button>",
            actions: {
                submit: async function () {
                    var value = inputValue("promptInput").trim();
                    if (!value) { showFieldError("promptError", cfg.emptyMessage || "Enter a name."); return; }
                    if (cfg.validate) {
                        var problem = cfg.validate(value);
                        if (problem) { showFieldError("promptError", problem); return; }
                    }
                    hideFieldError("promptError");
                    setModalBusy(true);
                    var ok = false;
                    try { ok = await cfg.onSubmit(value); }
                    finally { setModalBusy(false); }
                    if (ok) {
                        closeModal();
                        if (cfg.onDone) cfg.onDone();
                        else render({ preserveScroll: true });
                    }
                }
            }
        });
    }

    /* ---------------- Menus ---------------- */
    function openMenu(anchor, items) {
        closeMenu();
        if (!anchor || !items || !items.length) return;
        var menu = document.createElement("div");
        menu.className = "menu";
        menu.setAttribute("role", "menu");
        var html = "";
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.sep) { html += '<div class="menu-sep"></div>'; continue; }
            if (it.header) { html += '<div class="menu-label">' + esc(it.header) + "</div>"; continue; }
            var attrs = "";
            if (it.attrs) {
                for (var k in it.attrs) {
                    if (!Object.prototype.hasOwnProperty.call(it.attrs, k)) continue;
                    attrs += " data-" + k + '="' + escAttr(it.attrs[k]) + '"';
                }
            }
            html += '<button type="button" class="menu-item' + (it.danger ? " danger" : "") + (it.accent ? " accent" : "") + '" role="menuitem" data-action="' + escAttr(it.action) + '"' + attrs + ">" +
                icon(it.icon || "more") + "<span>" + esc(it.label) + "</span></button>";
        }
        menu.innerHTML = html;
        document.body.appendChild(menu);
        var r = anchor.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
        var left = clamp(r.right - mw, 8, Math.max(8, window.innerWidth - mw - 8));
        var top = r.bottom + 4;
        if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 4);
        menu.style.left = Math.round(left) + "px";
        menu.style.top = Math.round(top) + "px";
        App.menu = menu;
    }
    function closeMenu() {
        if (App.menu && App.menu.parentNode) App.menu.parentNode.removeChild(App.menu);
        App.menu = null;
    }

    /* ---------------- Controller flows ---------------- */
    function openNewController() {
        var comp = App.state && App.state.comp;
        var suggested = "Master Control";
        modalPrompt({
            title: "New Master Control",
            label: "Master Control layer name",
            value: suggested,
            submitLabel: "Create",
            onSubmit: async function (name) {
                var res = await perform("createController", { name: name }, { quiet: true });
                if (res.error) { showFieldError("promptError", res.error); return false; }
                App.page = "workspace";
                App.detail = null;
                return true;
            },
            onDone: function () { render({ preserveScroll: false }); }
        });
    }
    async function openAdopt() {
        var sel = await loadSelection();
        var can = !!(sel && sel.canAdopt);
        openModal({
            title: can ? "Use “" + sel.oneLayerName + "” as Master Control" : "Cannot Use This Layer",
            body: can
                ? '<p class="modal-message">The layer is tagged as a Master Control.</p>'
                : '<p class="modal-message">' + esc(sel && sel.layerCount === 0
                    ? "Select a single layer in the Timeline."
                    : "The layer cannot host Effect Controls or is already a Master Control.") + "</p>",
            footer: '<button class="btn ghost" data-mact="close">' + (can ? "Cancel" : "Close") + "</button>" +
                (can ? '<button class="btn primary" data-mact="submit">Use Selected</button>' : ""),
            actions: {
                submit: async function () {
                    setModalBusy(true);
                    var res = await perform("adoptSelected", {}, { quiet: true });
                    setModalBusy(false);
                    if (res.ok) {
                        closeModal();
                        render({ preserveScroll: false });
                    } else if (res.error) {
                        toast("error", res.error);
                    }
                }
            }
        });
    }
    function openControllerPicker(anchor) {
        var list = App.state && App.state.controllers ? App.state.controllers : [];
        if (list.length <= 1) {
            openControllerMenu(anchor);
            return;
        }
        var body = '<div class="controller-pick-list">';
        for (var i = 0; i < list.length; i++) {
            var c = list[i], current = App.state.controller && App.state.controller.id === c.id;
            body += '<button type="button" class="controller-pick" data-mact="pick" data-id="' + escAttr(c.id) + '">' +
                icon("sliders") + '<span class="controller-pick-name">' + esc(c.name) + "</span>" +
                '<span class="controller-pick-badge">' + esc(c.ownership) + (current ? " · Current" : "") + "</span></button>";
        }
        body += "</div>";
        openModal({
            title: "Choose Master Control",
            body: body,
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>',
            actions: {
                pick: function (el) {
                    var id = el.getAttribute("data-id");
                    closeModal();
                    switchController(id);
                }
            }
        });
    }
    function loadPickSubtitle(item) {
        if (item.kind === "essential") {
            var text = "Essential Properties · " + plural(item.count || 0, "property", "properties");
            if (item.sourceName && item.sourceName !== item.name) text += " · " + item.sourceName;
            return text;
        }
        return "Master Control · " + plural(item.count || 0, "control");
    }
    function loadPickItemHtml(item) {
        var isCtl = item.kind === "controller";
        var badge = isCtl ? (item.ownership || "MCT") : "Essential";
        if (item.current) badge += " · Current";
        var attrs = ' data-kind="' + escAttr(item.kind) + '" data-comp-id="' + escAttr(item.compId) +
            '" data-layer-id="' + escAttr(item.layerId) + '"';
        if (isCtl) attrs += ' data-controller-id="' + escAttr(item.controllerId) + '"';
        if (item.current) attrs += ' data-current="1"';
        return '<button type="button" class="controller-pick load-pick' + (item.current ? " is-current" : "") + '" data-mact="pick-load"' + attrs + ">" +
            icon(isCtl ? "sliders" : "layers") +
            '<span class="load-pick-copy">' +
            '<span class="controller-pick-name">' + esc(item.name) + "</span>" +
            '<span class="load-pick-sub">' + esc(loadPickSubtitle(item)) + "</span>" +
            "</span>" +
            '<span class="controller-pick-badge">' + esc(badge) + "</span></button>";
    }
    function loadCompTileClass(c) {
        if (c.controllerCount && c.essentialCount) return "both";
        return c.controllerCount ? "mc" : "ep";
    }
    function loadCompChipsHtml(c) {
        var html = "";
        if (c.controllerCount) {
            html += '<span class="load-chip mc">' + icon("sliders") + '<span class="n">' + c.controllerCount + "</span> " + (c.controllerCount === 1 ? "Master Control" : "Master Controls") + "</span>";
        }
        if (c.essentialCount) {
            html += '<span class="load-chip ep">' + icon("layers") + '<span class="n">' + c.essentialCount + "</span> " + (c.essentialCount === 1 ? "Essential Precomp" : "Essential Precomps") + "</span>";
        }
        return html;
    }
    function loadCompFilterCounts(comps) {
        var counts = { all: comps.length, controller: 0, essential: 0 }, i;
        for (i = 0; i < comps.length; i++) {
            if (comps[i].controllerCount) counts.controller++;
            if (comps[i].essentialCount) counts.essential++;
        }
        return counts;
    }
    function loadCompFiltersHtml(comps) {
        var counts = loadCompFilterCounts(comps), filter = App.loadFilter || "all";
        if (filter !== "controller" && filter !== "essential") filter = "all";
        var html = '<div class="load-filters" role="group" aria-label="Filter compositions">';
        html += '<button type="button" class="load-filter' + (filter === "all" ? " active" : "") + '" data-mact="load-filter" data-filter="all" aria-pressed="' + (filter === "all" ? "true" : "false") + '">All <span class="n">' + counts.all + "</span></button>";
        html += '<button type="button" class="load-filter' + (filter === "controller" ? " active" : "") + '" data-mact="load-filter" data-filter="controller" aria-pressed="' + (filter === "controller" ? "true" : "false") + '"><span class="load-filter-dot mc"></span>Master Control <span class="n">' + counts.controller + "</span></button>";
        html += '<button type="button" class="load-filter' + (filter === "essential" ? " active" : "") + '" data-mact="load-filter" data-filter="essential" aria-pressed="' + (filter === "essential" ? "true" : "false") + '"><span class="load-filter-dot ep"></span>Essential <span class="n">' + counts.essential + "</span></button>";
        html += "</div>";
        return html;
    }
    function loadPickCompsHtml(comps, filter) {
        filter = filter || "all";
        var html = '<div class="load-comp-list">', shown = 0;
        for (var i = 0; i < comps.length; i++) {
            var c = comps[i];
            if (filter === "controller" && !c.controllerCount) continue;
            if (filter === "essential" && !c.essentialCount) continue;
            shown++;
            html += '<button type="button" class="load-comp-row" data-mact="open-load-comp" data-comp-id="' + escAttr(c.id) + '">' +
                '<span class="load-comp-tile ' + loadCompTileClass(c) + '">' + icon("monitor") + "</span>" +
                '<span class="load-comp-copy">' +
                '<span class="load-comp-top"><span class="controller-pick-name">' + esc(c.name) + "</span>" +
                (c.folder ? '<span class="load-comp-folder">' + esc(c.folder) + "</span>" : "") + "</span>" +
                '<span class="load-comp-chips">' + loadCompChipsHtml(c) + "</span>" +
                "</span>" +
                '<span class="load-comp-chev">' + icon("chevron-right") + "</span></button>";
        }
        html += "</div>";
        if (!shown) html += '<p class="modal-hint">No compositions match this filter.</p>';
        return html;
    }
    function loadCompProjectsHtml(comps) {
        return loadCompFiltersHtml(comps) + loadPickCompsHtml(comps, App.loadFilter || "all");
    }
    var pickerWatchTimer = null, pickerWatchChecking = false, pickerWatchReloading = false;
    function stopPickerWatch() {
        if (pickerWatchTimer) { clearInterval(pickerWatchTimer); pickerWatchTimer = null; }
        pickerWatchChecking = false;
        pickerWatchReloading = false;
    }
    function startPickerWatch() {
        if (pickerWatchTimer) return;
        pickerWatchTimer = setInterval(checkPickerCompOnce, 380);
    }
    // While the Load Control picker is open, follow AE's active composition.
    // The project picker stays open on empty comps/no comp; a comp-bound picker
    // closes to the splash when the newly active composition has no controls.
    async function checkPickerCompOnce() {
        if (!App.modal || App.modal.kind !== "load-picker") { stopPickerWatch(); return; }
        if (pickerWatchChecking || pickerWatchReloading || App.busy > 0 || drag || pendingDrag) return;
        pickerWatchChecking = true;
        try {
            var res = await perform("activeCompInfo", {}, { silent: true, quiet: true });
            if (!res.ok || !App.modal || App.modal.kind !== "load-picker") return;
            var active = res.res && res.res.comp && res.res.comp.id !== undefined && res.res.comp.id !== null ? String(res.res.comp.id) : "";
            var shownActive = App.loadPickerActiveId === null || App.loadPickerActiveId === undefined ? "" : String(App.loadPickerActiveId);
            if (active === shownActive) return;
            var mode = App.loadPickerMode || "project";
            pickerWatchReloading = true;
            var pick = await perform("loadPick", {}, { silent: true, quiet: true });
            if (!pick.ok) {
                if (pick.error) toast("error", pick.error);
                return;
            }
            if (!App.modal || App.modal.kind !== "load-picker") return;
            var payload = pick.res || {};
            var listed = payload.comp && payload.comp.id !== undefined && payload.comp.id !== null ? String(payload.comp.id) : "";
            if (listed !== active) return;
            if (!payload.hasComp) {
                App.loadFilter = "all";
                App.loadComps = payload.comps || [];
                openLoadControlPicker(payload, {});
                render({ preserveScroll: true });
                return;
            }
            if (!payload.items || !payload.items.length) {
                if (mode === "project") {
                    App.loadPickerActiveId = active;
                    render({ preserveScroll: true });
                    return;
                }
                App.autoCompTried = null;
                closeModal();
                render({ preserveScroll: false });
                return;
            }
            App.loadFilter = "all";
            App.loadComps = payload.comps || [];
            if (payload.items.length > 1 && listed) App.autoCompTried = listed;
            openLoadControlPicker(payload, {});
            render({ preserveScroll: true });
        } finally {
            pickerWatchChecking = false;
            pickerWatchReloading = false;
        }
    }
    function openLoadControlPicker(info, opts) {
        info = info || {};
        opts = opts || {};
        var items = info.items || [], comps = opts.comps || info.comps || App.loadComps || [];
        var comp = info.comp;
        var projectMode = !info.hasComp || !items.length;
        var body = "";
        var footer = '<button class="btn ghost" data-mact="close">Cancel</button>';
        if (projectMode) {
            if (comps.length) {
                body += '<p class="modal-hint">Compositions that contain controls. Pick one to see its controls.</p>';
                body += loadCompProjectsHtml(comps);
            } else {
                body += '<p class="modal-message">No compositions with controls yet.</p>' +
                    '<p class="modal-hint">Create a Master Control or publish controls to Essential Graphics in a composition first.</p>';
            }
        } else {
            body += '<div class="load-pick-heading">' + icon("monitor") + "<span>Controls in “" + esc(comp ? comp.name : "") + "”</span></div>";
            body += '<div class="controller-pick-list load-pick-list">';
            for (var i = 0; i < items.length; i++) body += loadPickItemHtml(items[i]);
            body += "</div>";
            if (opts.fromProjectPicker && comps.length) {
                footer = '<button class="btn ghost" data-mact="load-back">' + icon("chevron-left") + "Back</button>" + footer;
            }
        }
        var activeId = "";
        if (Object.prototype.hasOwnProperty.call(info, "activeCompId")) {
            activeId = info.activeCompId === null || info.activeCompId === undefined ? "" : String(info.activeCompId);
        } else if (info.hasComp && comp && comp.id !== undefined && comp.id !== null) {
            activeId = String(comp.id);
        } else if (App.loadPickerActiveId !== undefined && App.loadPickerActiveId !== null) {
            activeId = String(App.loadPickerActiveId);
        }
        App.loadPickerActiveId = activeId;
        App.loadPickerMode = projectMode ? "project" : "comp";
        openModal({
            kind: "load-picker",
            title: projectMode ? "Choose a Composition" : "Load Control",
            body: body,
            footer: footer,
            actions: {
                "load-filter": function (el) {
                    var next = el && el.getAttribute ? el.getAttribute("data-filter") : "all";
                    App.loadFilter = (next === "controller" || next === "essential") ? next : "all";
                    openLoadControlPicker(info, opts);
                },
                "pick-load": function (el) {
                    if (el.getAttribute("data-current") === "1") { closeModal(); return; }
                    var target = {
                        kind: el.getAttribute("data-kind"),
                        compId: el.getAttribute("data-comp-id"),
                        layerId: el.getAttribute("data-layer-id"),
                        controllerId: el.getAttribute("data-controller-id") || ""
                    };
                    confirmLockedControllerChange("Loading another control will unlock the panel. Continue?", function () {
                        loadPickedTarget(target);
                    });
                },
                "open-load-comp": async function (el) {
                    if (!el) return;
                    setModalBusy(true);
                    var res = await perform("loadPick", { compId: el.getAttribute("data-comp-id") }, { silent: true, quiet: true });
                    if (!res.ok) {
                        setModalBusy(false);
                        if (res.error) toast("error", res.error);
                        return;
                    }
                    var payload = res.res || {};
                    if (payload.items && payload.items.length > 1 && payload.comp && payload.comp.id !== undefined && payload.comp.id !== null) {
                        App.autoCompTried = String(payload.comp.id);
                    }
                    openLoadControlPicker(payload, { comps: comps, fromProjectPicker: true });
                },
                "load-back": function () {
                    openLoadControlPicker({
                        hasComp: false, comp: null, items: [],
                        comps: comps || App.loadComps || [],
                        activeCompId: App.loadPickerActiveId
                    }, {});
                }
            }
        });
        startPickerWatch();
    }
    async function loadPickedTarget(target) {
        if (!target) return;
        setModalBusy(true);
        var res = await perform("loadTarget", {
            compId: target.compId,
            kind: target.kind,
            controllerId: target.controllerId || "",
            layerId: target.layerId !== undefined && target.layerId !== null ? target.layerId : ""
        }, { silent: true, quiet: true });
        if (res.ok) {
            App.page = "workspace";
            App.detail = null;
            App.expanded = {};
            closeModal();
            render({ preserveScroll: false });
            toast("success", (res.res && res.res.message) || "Control loaded.");
            flashControllerLoaded();
        } else {
            setModalBusy(false);
            if (res.error) toast("error", res.error);
        }
    }
    async function startLoadControl() {
        var probe = await perform("loadPick", { probe: true }, { silent: true, quiet: true });
        if (!probe.ok) {
            if (probe.error) toast("error", probe.error);
            return;
        }
        var info = probe.res || {};
        if (info.selection && info.selection.canDirect && info.selection.target) {
            var target = info.selection.target;
            confirmLockedControllerChange("Loading another control will unlock the panel. Continue?", function () {
                loadPickedTarget(target);
            });
            return;
        }
        var full = await perform("loadPick", {}, { silent: true, quiet: true });
        if (!full.ok) {
            if (full.error) toast("error", full.error);
            return;
        }
        App.loadComps = (full.res && full.res.comps) || [];
        App.loadFilter = "all";
        openLoadControlPicker(full.res || {});
    }
    async function autoLoadEssentialSelection(compId, layerId) {
        var res = await perform("loadTarget", {
            compId: compId,
            kind: "essential",
            layerId: layerId
        }, { silent: true, quiet: true });
        if (res.ok) {
            App.page = "workspace";
            App.detail = null;
            App.expanded = {};
            render({ preserveScroll: false });
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    async function switchController(id) {
        var res = await perform("setController", { id: id }, { silent: true, quiet: true });
        if (res.ok) {
            App.page = "workspace";
            App.detail = null;
            render({ preserveScroll: false });
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    function openControllerMenu(anchor) {
        openMenu(anchor, [
            { header: "Master Control" },
            { label: "New Master Control", icon: "plus", action: "new-controller" },
            { sep: true },
            { label: "Rename Master Control", icon: "pencil", action: "controller-rename" },
            { label: "Use Selected Layer", icon: "cursor", action: "adopt-controller" },
            { label: "Repair identity", icon: "sparkles", action: "controller-repair" },
            { sep: true },
            { label: "Show in Effect Controls", icon: "panel", action: "reveal-controller" },
            { label: "Select in Timeline", icon: "cursor", action: "select-controller" },
            { sep: true },
            { label: "Remove Master Control", icon: "trash", action: "controller-remove", danger: true }
        ]);
    }
    function openControllerHeaderMenu(anchor, essential) {
        var items = [
            { label: "Load Control…", icon: "corner-down-right", action: "load-control" },
            { label: "New Master Control…", icon: "plus", action: "new-controller" },
            { sep: true }
        ];
        if (essential) {
            items.push({ label: "Show in Timeline", icon: "cursor", action: "essential-select-layer" });
            items.push({ label: "Show in Effect Controls", icon: "panel", action: "essential-reveal-layer" });
        } else {
            items.push({ label: "Show in Timeline", icon: "cursor", action: "select-controller" });
            items.push({ label: "Show in Effect Controls", icon: "panel", action: "reveal-controller" });
            items.push({ sep: true });
            items.push({ label: "Publish to Essential Graphics…", icon: "upload", action: "publish-page", accent: true });
            items.push({ sep: true });
            items.push({ label: "Remove Master Control…", icon: "trash", action: "controller-remove", danger: true });
        }
        openMenu(anchor, items);
    }
    function confirmLockedControllerChange(actionText, onConfirm) {
        var target = activeLockTarget();
        if (!target || !lockMatchesTarget(App.lock, target)) { onConfirm(); return; }
        openModal({
            title: "Panel Locked",
            body: '<p class="modal-message">Panel is locked to “' + esc(target.name) + '”. ' + esc(actionText) + "</p>",
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit">Unlock & Continue</button>',
            actions: {
                submit: async function () {
                    App.lock = null;
                    App.autoLoadTried = null;
                    setModalBusy(true);
                    var res = await perform("clearPanelLock", {}, { silent: true, quiet: true });
                    setModalBusy(false);
                    if (!res.ok) {
                        if (res.error) toast("error", res.error);
                        return;
                    }
                    closeModal();
                    return onConfirm();
                }
            }
        });
    }
    function lockedElsewhereMessage() {
        var name = "";
        try {
            if (App.state && App.state.comp) name = App.state.comp.name;
            else if (App.lock) name = App.lock.name || "";
        } catch (ignoreName) {}
        return "The panel is locked to “" + (name || "another composition") + "”. Open that composition or unlock the panel to edit its rig.";
    }
    function guardLockedAuthoring() {
        if (!App.state || !App.state.pinned) return true;
        toast("info", lockedElsewhereMessage());
        return false;
    }
    function openControllerRename() {
        var ctl = App.state.controller;
        modalPrompt({
            title: "Rename Master Control",
            label: "New layer name",
            value: ctl.name,
            submitLabel: "Rename",
            onSubmit: async function (name) {
                var res = await perform("renameController", { name: name }, { quiet: true });
                if (res.error) { showFieldError("promptError", res.error); return false; }
                return true;
            }
        });
    }

    /* ---------------- Add flows ---------------- */
    function openAddControl(index) {
        App.addIndex = parseInt(index, 10);
        if (isNaN(App.addIndex)) App.addIndex = App.state ? App.state.controls.length : 0;
        openModal({
            title: "Add Control",
            body: '<div class="choice-list">' +
                '<button type="button" class="choice-card" data-mact="switch">' +
                '<span class="choice-icon">' + icon("joystick") + "</span>" +
                '<span class="choice-copy"><span class="choice-title">Switch</span>' +
                '<span class="choice-desc">Group artwork into dropdown or slider items.</span></span>' +
                '<span class="choice-chevron">' + icon("chevron-right") + "</span></button>" +
                '<button type="button" class="choice-card" data-mact="color">' +
                '<span class="choice-icon">' + icon("palette") + "</span>" +
                '<span class="choice-copy"><span class="choice-title">Color</span>' +
                '<span class="choice-desc">Link fills, strokes, and colors to one master color.</span></span>' +
                '<span class="choice-chevron">' + icon("chevron-right") + "</span></button>" +
                "</div>",
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>',
            actions: {
                "switch": function () { closeModal(); openAddSwitch(App.addIndex); },
                "color": function () { closeModal(); openAddColor(App.addIndex); }
            }
        });
    }
    function suggestSwitchName(sel) {
        if (sel && sel.layers && sel.layers.length === 1) return sel.layers[0].name;
        return "Switch";
    }
    function addSwitchBody() {
        var ctx = App.addContext, sel = ctx.selection;
        return '<div class="modal-fields">' +
            '<input id="switchName" class="input" data-autofocus type="text" aria-label="Switch name" value="' + escAttr(ctx.draftName || suggestSwitchName(sel)) + '" autocomplete="off" spellcheck="false">' +
            '<div class="segmented" role="group" aria-label="Switch control type">' +
            '<button type="button" class="' + (ctx.type === "dropdown" ? "active dropdown" : "") + '" data-mact="switch-type" data-type="dropdown">Drop-down</button>' +
            '<button type="button" class="' + (ctx.type === "slider" ? "active slider" : "") + '" data-mact="switch-type" data-type="slider">Slider</button>' +
            "</div>" +
            selectionLayersBox(sel, "Selection") +
            '<div class="field-error" id="switchError" hidden></div>' +
            "</div>";
    }
    function setModalSubmitEnabled(enabled) {
        var btn = document.querySelector('.modal [data-mact="submit"]');
        if (btn) btn.disabled = !enabled;
    }
    function makeSelectionRefresh(builder, after) {
        return async function () {
            var sel = await loadSelection();
            if (sel) App.addContext.selection = sel;
            var box = document.getElementById("modalSelection");
            if (box) box.outerHTML = builder(App.addContext.selection);
            var errors = document.querySelectorAll(".modal .field-error");
            for (var i = 0; i < errors.length; i++) errors[i].hidden = true;
            if (typeof after === "function") after(App.addContext.selection);
        };
    }
    async function openAddSwitch(index) {
        if (!App.state || !App.state.controller) { toast("error", "Choose a Master Control first."); return; }
        var sel = await loadSelection();
        App.addContext = { index: isNaN(index) ? null : index, selection: sel, type: "dropdown", draftName: suggestSwitchName(sel) };
        openModal({
            title: "Create a Switch",
            body: addSwitchBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit">Create Switch</button>',
            actions: {
                "switch-type": function (el) {
                    var ctx = App.addContext;
                    ctx.draftName = inputValue("switchName");
                    ctx.type = el.getAttribute("data-type") === "slider" ? "slider" : "dropdown";
                    var group = el.parentNode;
                    Array.prototype.forEach.call(group.children, function (b) {
                        b.className = b.getAttribute("data-type") === ctx.type ? "active " + ctx.type : "";
                    });
                },
                "refresh-selection": makeSelectionRefresh(function (sel) { return selectionLayersBox(sel, "Selection"); }),
                "submit": function () { createSwitchFromModal(); }
            }
        });
    }
    async function createSwitchFromModal() {
        var name = inputValue("switchName").trim();
        if (!name) { showFieldError("switchError", "Enter a Switch name."); return; }
        hideFieldError("switchError");
        var ctx = App.addContext;
        var layerIds = [];
        if (ctx.selection && ctx.selection.layers) {
            for (var i = 0; i < ctx.selection.layers.length; i++) layerIds.push(ctx.selection.layers[i].id);
        }
        var payload = {
            name: name,
            type: ctx.type,
            layerIds: layerIds,
            insertAt: ctx.index,
            empty: layerIds.length === 0
        };
        setModalBusy(true);
        var res = await perform("createSwitch", payload, { quiet: true });
        setModalBusy(false);
        if (res.confirm) {
            closeModal();
            confirmAction(res, "createSwitch", payload, {
                title: "Replace Existing Links",
                onDone: function () { finishAfterControlChange(); }
            });
            return;
        }
        if (res.error) { showFieldError("switchError", res.error); return; }
        closeModal();
        finishAfterControlChange();
    }
    function finishAfterControlChange() {
        App.page = "workspace";
        App.detail = null;
        App.publish = null;
        render({ preserveScroll: true });
    }
    function addItemsBody() {
        return '<div class="modal-fields">' +
            selectionLayersBox(App.addContext.selection, "Selection") +
            '<div class="field-error" id="itemsError" hidden></div>' +
            "</div>";
    }
    async function openAddItems(name, index) {
        if (!name) { toast("error", "Choose a Switch first."); return; }
        var sel = await loadSelection();
        var at = parseInt(index, 10);
        if (isNaN(at)) at = null;
        App.addContext = { name: name, index: at, selection: sel };
        openModal({
            title: "Add Items to “" + name + "”",
            body: addItemsBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn ghost" data-mact="empty-item">Add Empty Item</button>' +
                '<button class="btn primary" data-mact="submit"' + (layersSelectedCount(sel) ? "" : " disabled") + '>Add Selected</button>',
            actions: {
                "refresh-selection": makeSelectionRefresh(function (sel) { return selectionLayersBox(sel, "Selection"); }, function (sel) { setModalSubmitEnabled(layersSelectedCount(sel) > 0); }),
                "empty-item": function () {
                    closeModal();
                    performConfirmed("addItems", {
                        name: App.addContext.name,
                        insertAt: App.addContext.index,
                        forceEmpty: true
                    }, {
                        onDone: function () { App.publish = null; render({ preserveScroll: true }); }
                    });
                },
                "submit": async function () {
                    var ctx = App.addContext;
                    var ids = [];
                    if (ctx.selection && ctx.selection.layers) for (var i = 0; i < ctx.selection.layers.length; i++) ids.push(ctx.selection.layers[i].id);
                    if (!ids.length) { showFieldError("itemsError", "Select artwork layers in the Timeline."); return; }
                    var payload = { name: ctx.name, layerIds: ids, insertAt: ctx.index };
                    setModalBusy(true);
                    var res = await perform("addItems", payload, { quiet: true });
                    setModalBusy(false);
                    if (res.confirm) {
                        closeModal();
                        confirmAction(res, "addItems", payload, {
                            title: "Replace Existing Links",
                            onDone: function () { App.publish = null; render({ preserveScroll: true }); }
                        });
                        return;
                    }
                    if (res.error) { showFieldError("itemsError", res.error); return; }
                    closeModal();
                    App.publish = null;
                    render({ preserveScroll: true });
                    }
            }
        });
    }
    function addArtworkBody() {
        return '<div class="modal-fields">' +
            selectionLayersBox(App.addContext.selection, "Selection") +
            '<div class="field-error" id="artworkError" hidden></div>' +
            "</div>";
    }
    async function openAddArtwork(name, index) {
        var sw = findSwitch(name);
        if (!sw || !sw.items[index]) { toast("error", "That Item is no longer available."); return; }
        var sel = await loadSelection();
        App.addContext = { name: name, index: index, label: sw.items[index].label, selection: sel };
        openModal({
            title: "Add Artwork to “" + sw.items[index].label + "”",
            body: addArtworkBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit"' + (layersSelectedCount(sel) ? "" : " disabled") + '>Link Selected</button>',
            actions: {
                "refresh-selection": makeSelectionRefresh(function (s) { return selectionLayersBox(s, "Selection"); }, function (s) { setModalSubmitEnabled(layersSelectedCount(s) > 0); }),
                "submit": async function () {
                    var ctx = App.addContext;
                    var ids = [];
                    if (ctx.selection && ctx.selection.layers) for (var i = 0; i < ctx.selection.layers.length; i++) ids.push(ctx.selection.layers[i].id);
                    if (!ids.length) { showFieldError("artworkError", "Select artwork layers in the Timeline."); return; }
                    var payload = { name: ctx.name, index: ctx.index, layerIds: ids };
                    setModalBusy(true);
                    var res = await perform("addArtwork", payload, { quiet: true });
                    setModalBusy(false);
                    if (res.confirm) {
                        closeModal();
                        confirmAction(res, "addArtwork", payload, {
                            title: "Replace Existing Links",
                            onDone: function () { render({ preserveScroll: true }); }
                        });
                        return;
                    }
                    if (res.error) { showFieldError("artworkError", res.error); return; }
                    closeModal();
                    render({ preserveScroll: true });
                    }
            }
        });
    }
    function colorSelectionReady(sel, mode) {
        if (mode === "layers") {
            var shapes = colorShapesFromSel(sel), unique = sel && sel.uniqueColors ? sel.uniqueColors : [];
            return shapes.length > 0 && unique.length > 0 && unique.length <= 5;
        }
        return colorPropsFromSel(sel).length > 0;
    }
    function addColorBody() {
        var ctx = App.addContext, sel = ctx.selection;
        var props = colorPropsFromSel(sel), unique = sel && sel.uniqueColors ? sel.uniqueColors : [];
        var consolidate = ctx.mode !== "layers";
        return '<div class="modal-fields">' +
            '<input id="colorName" class="input" data-autofocus type="text" aria-label="Color name" value="' + escAttr(ctx.draftName || "Color") + '" autocomplete="off" spellcheck="false">' +
            '<div class="mode-list" role="radiogroup" aria-label="Color mode">' +
            '<button type="button" class="mode-card' + (consolidate ? " active" : "") + '" data-mact="color-mode" data-mode="properties" role="radio" aria-checked="' + (consolidate ? "true" : "false") + '">' +
            '<span class="mode-top"><span class="mode-dot"></span><span class="mode-title">Consolidate</span>' +
            '<span class="mode-count">' + plural(props.length, "property", "properties") + " → 1 control</span></span>" +
            '<span class="mode-desc">One shared master color.</span></button>' +
            '<button type="button" class="mode-card' + (!consolidate ? " active" : "") + '" data-mact="color-mode" data-mode="layers" role="radio" aria-checked="' + (!consolidate ? "true" : "false") + '">' +
            '<span class="mode-top"><span class="mode-dot"></span><span class="mode-title">Split by color</span>' +
            '<span class="mode-count">' + plural(unique.length, "color") + " → " + plural(unique.length, "control") + "</span></span>" +
            '<span class="mode-desc">One control per distinct color.</span></button>' +
            "</div>" +
            selectionColorsBox(sel, ctx.mode, "Selection") +
            '<div class="field-error" id="colorError" hidden></div>' +
            "</div>";
    }
    async function openAddColor(index) {
        if (!App.state || !App.state.controller) { toast("error", "Choose a Master Control first."); return; }
        var sel = await loadSelection();
        App.addContext = { index: isNaN(index) ? null : index, selection: sel, mode: "properties", draftName: "Color" };
        var ready = colorSelectionReady(sel, "properties");
        openModal({
            title: "Create a Color",
            body: addColorBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit"' + (ready ? "" : " disabled") + '>Create Color</button>',
            actions: {
                "color-mode": function (el) {
                    var ctx = App.addContext;
                    ctx.draftName = inputValue("colorName") || ctx.draftName;
                    ctx.mode = el.getAttribute("data-mode") === "layers" ? "layers" : "properties";
                    updateModalBody(addColorBody());
                    setModalSubmitEnabled(colorSelectionReady(ctx.selection, ctx.mode));
                },
                "refresh-selection": makeSelectionRefresh(function (s) {
                    return selectionColorsBox(s, App.addContext.mode, "Selection");
                }, function (s) {
                    setModalSubmitEnabled(colorSelectionReady(s, App.addContext.mode));
                }),
                "submit": async function () {
                    var ctx = App.addContext, sel = ctx.selection;
                    var name = inputValue("colorName").trim();
                    if (!name) { showFieldError("colorError", "Enter a Color name."); return; }
                    var payload = { name: name, mode: ctx.mode, propRefs: [], shapeLayerIds: [], insertAt: ctx.index };
                    if (ctx.mode === "properties") {
                        var props = sel && sel.colorTargets && sel.colorTargets.length ? sel.colorTargets : (sel && sel.colorProps ? sel.colorProps : []);
                        for (var i = 0; i < props.length; i++) payload.propRefs.push(props[i].ref);
                        if (!payload.propRefs.length) {
                            showFieldError("colorError", "Select color properties in the Timeline.");
                            return;
                        }
                    } else {
                        var shapes = sel && sel.shapeLayers ? sel.shapeLayers : [];
                        for (var j = 0; j < shapes.length; j++) payload.shapeLayerIds.push(shapes[j].id);
                        if (!payload.shapeLayerIds.length) {
                            showFieldError("colorError", "Select Shape Layers in the Timeline.");
                            return;
                        }
                        if (sel.uniqueColors && sel.uniqueColors.length > 5) {
                            showFieldError("colorError", "Max 5 unique colors.");
                            return;
                        }
                    }
                    setModalBusy(true);
                    var res = await perform("createColor", payload, { quiet: true });
                    setModalBusy(false);
                    if (res.error) { showFieldError("colorError", res.error); return; }
                    closeModal();
                    finishAfterControlChange();
                    }
            }
        });
    }
    function linkSelectionReady(sel) {
        return colorPropsFromSel(sel).length + colorShapesFromSel(sel).length > 0;
    }
    function addColorLinksBody() {
        return '<div class="modal-fields">' +
            selectionColorsBox(App.addContext.selection, "both", "Selection") +
            '<div class="field-error" id="linksError" hidden></div>' +
            "</div>";
    }
    async function openAddColorLinks(name) {
        var sel = await loadSelection();
        App.addContext = { name: name, selection: sel };
        var ready = linkSelectionReady(sel);
        openModal({
            title: "Link selected to “" + name + "”",
            body: addColorLinksBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit"' + (ready ? "" : " disabled") + '>Link Selected</button>',
            actions: {
                "refresh-selection": makeSelectionRefresh(function (s) { return selectionColorsBox(s, "both", "Selection"); }, function (s) { setModalSubmitEnabled(linkSelectionReady(s)); }),
                "submit": async function () {
                    var ctx = App.addContext, sel = ctx.selection;
                    var payload = { name: ctx.name, propRefs: [], shapeLayerIds: [] };
                    var props = colorPropsFromSel(sel);
                    for (var i = 0; i < props.length; i++) payload.propRefs.push(props[i].ref);
                    var shapes = colorShapesFromSel(sel);
                    for (var j = 0; j < shapes.length; j++) payload.shapeLayerIds.push(shapes[j].id);
                    if (!payload.propRefs.length && !payload.shapeLayerIds.length) {
                        showFieldError("linksError", "Nothing selected in the Timeline.");
                        return;
                    }
                    setModalBusy(true);
                    var res = await perform("addColors", payload, { quiet: true });
                    setModalBusy(false);
                    if (res.confirm) {
                        closeModal();
                        confirmAction(res, "addColors", payload, {
                            title: "Replace Existing Links",
                            onDone: function () { render({ preserveScroll: true }); }
                        });
                        return;
                    }
                    if (res.error) { showFieldError("linksError", res.error); return; }
                    closeModal();
                    render({ preserveScroll: true });
                    }
            }
        });
    }
    function pasteSelectionReady(sel) { return linkSelectionReady(sel); }
    function pasteColorBody() {
        return '<div class="modal-fields">' +
            selectionColorsBox(App.addContext.selection, "both", "Selection") +
            '<div class="modal-hint">Sets the value once — no link.</div>' +
            '<div class="field-error" id="pasteError" hidden></div>' +
            "</div>";
    }
    async function openPasteColor(name) {
        var sel = await loadSelection();
        App.addContext = { name: name, selection: sel };
        var ready = pasteSelectionReady(sel);
        openModal({
            title: "Paste “" + name + "”",
            body: pasteColorBody(),
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit"' + (ready ? "" : " disabled") + '>Paste Color</button>',
            actions: {
                "refresh-selection": makeSelectionRefresh(function (s) { return selectionColorsBox(s, "both", "Selection"); }, function (s) { setModalSubmitEnabled(pasteSelectionReady(s)); }),
                submit: async function () {
                    setModalBusy(true);
                    var res = await perform("spillColor", { name: App.addContext.name }, { quiet: true });
                    setModalBusy(false);
                    if (res.ok) {
                        closeModal();
                        render({ preserveScroll: true });
                    } else if (res.error) {
                        showFieldError("pasteError", res.error);
                    }
                }
            }
        });
    }
    function openCombine(name) {
        var others = [];
        var list = App.state.colors || [];
        for (var i = 0; i < list.length; i++) if (list[i].name !== name) others.push(list[i].name);
        if (!others.length) {
            openModal({
                title: "Nothing to Combine",
                body: '<p class="modal-message">Only one Color exists on this Master Control.</p>',
                footer: '<button class="btn primary" data-mact="close">Close</button>'
            });
            return;
        }
        var options = "";
        for (var j = 0; j < others.length; j++) {
            options += '<option value="' + escAttr(others[j]) + '">' + esc(others[j]) + "</option>";
        }
        openModal({
            title: "Combine into “" + name + "”",
            body: '<select id="combineSource" class="input" data-autofocus aria-label="Source color">' + options + "</select>" +
                '<div class="modal-hint">Its links move here; the source Color is removed.</div>',
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn danger" data-mact="submit">Combine Colors</button>',
            actions: {
                submit: async function () {
                    var source = inputValue("combineSource");
                    if (!source) return;
                    setModalBusy(true);
                    var res = await perform("combineColor", { source: source, destination: name, force: true }, { quiet: true });
                    setModalBusy(false);
                    if (res.ok) {
                        closeModal();
                        render({ preserveScroll: true });
                    } else if (res.error) {
                        toast("error", res.error);
                    }
                }
            }
        });
    }

    /* ---------------- Publish flows ---------------- */
    async function loadPublish() {
        if (!App.state || !App.state.controller) return;
        var res = await perform("publishStatus", { targetId: App.targetId }, { silent: true, quiet: true });
        if (res.ok) {
            App.publish = res.res;
        } else {
            App.publish = { entries: [], targets: App.state.targets || [], pushedCount: 0, eligibleCount: 0, totalCount: 0, target: null };
            if (res.error) toast("error", res.error);
        }
        if (App.page === "publish") render({ preserveScroll: true });
    }
    function openPublish() {
        if (!App.state || !App.state.controller) return;
        App.page = "publish";
        App.detail = null;
        App.publish = null;
        render({ preserveScroll: false });
    }
    async function pushEntry(el) {
        var name = el.getAttribute("data-name");
        var payload = {
            name: name,
            effectIndex: el.getAttribute("data-effect-index"),
            matchName: el.getAttribute("data-match"),
            targetId: App.targetId
        };
        var res = await perform("publish", payload, { quiet: true });
        if (res.confirm) {
            confirmAction(res, "publish", payload, {
                title: "Push to another composition",
                danger: false,
                onDone: function () { App.publish = null; loadPublish(); }
            });
            return;
        }
        if (res.ok) {
            App.publish = null;
            await loadPublish();
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    async function pushAll() {
        var payload = { all: true, targetId: App.targetId };
        var res = await perform("publish", payload, { quiet: true });
        if (res.confirm) {
            confirmAction(res, "publish", payload, {
                title: "Push to another composition",
                danger: false,
                onDone: function () { App.publish = null; loadPublish(); }
            });
            return;
        }
        if (res.ok) {
            App.publish = null;
            await loadPublish();
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    async function pushControl(name) {
        var payload = { name: name, targetId: App.targetId };
        var res = await perform("publish", payload, { quiet: true });
        if (res.confirm) {
            confirmAction(res, "publish", payload, {
                title: "Push to another composition",
                danger: false,
                onDone: function () { App.publish = null; render({ preserveScroll: true }); }
            });
            return;
        }
        if (res.ok) {
            App.publish = null;
            render({ preserveScroll: true });
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    async function openEssentialGraphics() {
        var res = await perform("openInEG", { targetId: App.targetId }, { silent: true, quiet: true });
        if (res.error) toast("error", res.error);
    }

    /* ---------------- Menus ---------------- */
    function openControlMenu(el) {
        var name = el.getAttribute("data-name");
        var kind = el.getAttribute("data-kind");
        var items = [
            { header: name },
            { label: "Open", icon: kind === "color" ? "palette" : "sliders", action: "open-control", attrs: { name: name, kind: kind } },
            { label: "Push to Essential Graphics", icon: "upload", action: "push-control", attrs: { name: name, kind: kind } },
            { label: "Show in Effect Controls", icon: "panel", action: "focus-control", attrs: { name: name } },
            { sep: true },
            { label: kind === "color" ? "Link selected properties…" : "Rename Switch", icon: kind === "color" ? "link" : "pencil", action: kind === "color" ? "color-add-links" : "switch-rename", attrs: { name: name } },
            { label: kind === "color" ? "Rename Color" : "Select artwork", icon: kind === "color" ? "pencil" : "cursor", action: kind === "color" ? "color-rename" : "switch-select-artwork", attrs: { name: name } },
            { sep: true },
            { label: kind === "color" ? "Remove Color" : "Remove Switch", icon: "trash", action: kind === "color" ? "color-remove" : "switch-remove", attrs: { name: name }, danger: true }
        ];
        openMenu(el, items);
    }
    function openSwitchMenu(anchor, name) {
        openMenu(anchor, [
            { header: "Switch" },
            { label: "Rename Switch", icon: "pencil", action: "switch-rename", attrs: { name: name } },
            { label: "Select linked artwork", icon: "cursor", action: "switch-select-artwork", attrs: { name: name } },
            { label: "Add Items", icon: "plus", action: "add-items", attrs: { name: name, index: "9999" } },
            { sep: true },
            { label: "Push to Essential Graphics", icon: "upload", action: "push-control", attrs: { name: name, kind: "switch" } },
            { sep: true },
            { label: "Remove Switch", icon: "trash", action: "switch-remove", attrs: { name: name }, danger: true }
        ]);
    }
    function openSwitchHeaderMenu(anchor, name) {
        openMenu(anchor, [
            { label: "Select linked artwork", icon: "cursor", action: "switch-select-artwork", attrs: { name: name } },
            { label: "Show in Effect Controls", icon: "panel", action: "focus-control", attrs: { name: name } },
            { sep: true },
            { label: "Remove Switch…", icon: "trash", action: "switch-remove", attrs: { name: name }, danger: true }
        ]);
    }
    function openColorHeaderMenu(anchor, name) {
        openMenu(anchor, [
            { label: "Select linked layers", icon: "cursor", action: "color-select-layers", attrs: { name: name } },
            { label: "Show in Effect Controls", icon: "panel", action: "focus-control", attrs: { name: name } },
            { sep: true },
            { label: "Remove Color…", icon: "trash", action: "color-remove", attrs: { name: name }, danger: true }
        ]);
    }
    function openColorMenu(anchor, name) {
        openMenu(anchor, [
            { header: "Color" },
            { label: "Rename Color", icon: "pencil", action: "color-rename", attrs: { name: name } },
            { label: "Link selected properties…", icon: "link", action: "color-add-links", attrs: { name: name } },
            { label: "Paste color to selection…", icon: "copy", action: "color-spill", attrs: { name: name } },
            { label: "Combine into…", icon: "merge", action: "color-combine", attrs: { name: name } },
            { label: "Select linked layers", icon: "cursor", action: "color-select-layers", attrs: { name: name } },
            { sep: true },
            { label: "Push to Essential Graphics", icon: "upload", action: "push-control", attrs: { name: name, kind: "color" } },
            { sep: true },
            { label: "Remove Color", icon: "trash", action: "color-remove", attrs: { name: name }, danger: true }
        ]);
    }

    /* ---------------- Inline actions ---------------- */
    function openControl(name, kind) {
        if (!name) return;
        if (kind === "color") {
            if (!findColor(name)) return;
            App.page = "color";
        } else {
            if (!findSwitch(name)) return;
            App.page = "switch";
        }
        App.detail = name;
        App.dirtyColor = false;
        App.expanded = {};
        render({ preserveScroll: false });
    }
    function openSwitchRename(name) {
        if (!findSwitch(name)) return;
        modalPrompt({
            title: "Rename Switch",
            label: "New Switch name",
            value: name,
            submitLabel: "Rename",
            onSubmit: async function (value) {
                var res = await perform("renameSwitch", { name: name, to: value }, { quiet: true });
                if (res.error) { showFieldError("promptError", res.error); return false; }
                App.page = "switch";
                App.detail = value;
                return true;
            }
        });
    }
    function openColorRename(name) {
        if (!findColor(name)) return;
        modalPrompt({
            title: "Rename Color",
            label: "New Color name",
            value: name,
            submitLabel: "Rename",
            onSubmit: async function (value) {
                var res = await perform("renameColor", { name: name, to: value }, { quiet: true });
                if (res.error) { showFieldError("promptError", res.error); return false; }
                App.page = "color";
                App.detail = value;
                return true;
            }
        });
    }
    function openItemRename(name, index) {
        var sw = findSwitch(name);
        var item = sw && sw.items[index];
        if (!item) return;
        modalPrompt({
            title: "Rename Item",
            label: "New Item name",
            value: item.label,
            submitLabel: "Rename",
            onSubmit: async function (value) {
                var res = await perform("renameItem", { name: name, index: index, label: value }, { quiet: true });
                if (res.error) { showFieldError("promptError", res.error); return false; }
                return true;
            }
        });
    }
    function colorEditorDraft() {
        var r = clamp(Math.round(Number(inputValue("colorR")) || 0), 0, 255);
        var g = clamp(Math.round(Number(inputValue("colorG")) || 0), 0, 255);
        var b = clamp(Math.round(Number(inputValue("colorB")) || 0), 0, 255);
        return { r: r, g: g, b: b, hex: rgbToHex([r / 255, g / 255, b / 255]).toUpperCase() };
    }
    function colorEditorRgb() {
        return {
            r: clamp(Math.round(Number(inputValue("colorR")) || 0), 0, 255),
            g: clamp(Math.round(Number(inputValue("colorG")) || 0), 0, 255),
            b: clamp(Math.round(Number(inputValue("colorB")) || 0), 0, 255)
        };
    }
    function setColorField(id, value) {
        var el = document.getElementById(id);
        if (el && el !== document.activeElement) el.value = clamp(Math.round(value), 0, 255);
    }
    function refreshColorPicker(r, g, b) {
        var hsv = rgbToHsv(r, g, b),
            hex = rgbToHex([r / 255, g / 255, b / 255]).toUpperCase(),
            hexEl = document.getElementById("colorHex"),
            preview = document.getElementById("colorPreview"),
            sv = document.getElementById("colorSV"),
            knob = document.getElementById("colorKnob"),
            hueKnob = document.getElementById("colorHueKnob");
        if (hexEl) { hexEl.value = hex; hexEl.classList.remove("invalid"); }
        if (preview) preview.style.background = hex;
        if (sv) sv.style.background = "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(" + Math.round(hsv.h) + ", 100%, 50%))";
        if (knob) { knob.style.left = (hsv.s * 100) + "%"; knob.style.top = ((1 - hsv.v) * 100) + "%"; }
        if (hueKnob) hueKnob.style.top = ((hsv.h / 360) * 100) + "%";
    }
    function syncColorEditor(sourceId) {
        var hexEl = document.getElementById("colorHex");
        if (!hexEl) return false;
        if (sourceId === "colorHex") {
            var rgb = hexToRgb(hexEl.value.trim());
            if (!rgb) { hexEl.classList.add("invalid"); return false; }
            var r = Math.round(rgb[0] * 255), g = Math.round(rgb[1] * 255), b = Math.round(rgb[2] * 255);
            setColorField("colorR", r);
            setColorField("colorG", g);
            setColorField("colorB", b);
            refreshColorPicker(r, g, b);
        } else {
            var c = colorEditorRgb();
            refreshColorPicker(c.r, c.g, c.b);
        }
        return true;
    }
    function updateColorFromPointer(e) {
        var sv = document.getElementById("colorSV"), hue = document.getElementById("colorHue");
        if (!sv || !hue || !App.colorDrag) return;
        var c = colorEditorRgb(), hsv = rgbToHsv(c.r, c.g, c.b);
        if (App.colorDrag === "sv") {
            var sr = sv.getBoundingClientRect();
            hsv.s = clamp((e.clientX - sr.left) / Math.max(1, sr.width), 0, 1);
            hsv.v = clamp(1 - (e.clientY - sr.top) / Math.max(1, sr.height), 0, 1);
        } else {
            var hr = hue.getBoundingClientRect();
            hsv.h = clamp((e.clientY - hr.top) / Math.max(1, hr.height), 0, 1) * 360;
        }
        var out = hsvToRgb(hsv.h, hsv.s, hsv.v);
        setColorField("colorR", out[0]);
        setColorField("colorG", out[1]);
        setColorField("colorB", out[2]);
        refreshColorPicker(out[0], out[1], out[2]);
        scheduleEssentialColorLive();
        scheduleColorPageLive();
    }

    async function applyColorValue(name) {
        var s = App.colorLive;
        if (s && s.timer) { clearTimeout(s.timer); s.timer = null; }
        var draft = colorEditorDraft();
        var res = await perform("setColor", {
            name: name,
            r: draft.r / 255,
            g: draft.g / 255,
            b: draft.b / 255
        }, { quiet: true });
        if (res.ok) {
            App.colorLive = null;
            render({ preserveScroll: true });
        } else if (res.error) {
            toast("error", res.error);
        }
    }
    function sameColorRgb(a, b) {
        return !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    }
    function ensureColorSession(co) {
        if (App.colorLive && App.colorLive.name === co.name) return App.colorLive;
        var v = colorPageValues(co);
        var alpha = co.color && co.color.length > 3 ? Number(co.color[3]) : 1;
        if (isNaN(alpha)) alpha = 1;
        App.colorLive = {
            name: co.name,
            originalRgb: [v.r, v.g, v.b],
            rgb: [v.r, v.g, v.b],
            alpha: alpha,
            timer: null,
            lastSentAt: 0,
            sentKey: essentialRgbKey([v.r, v.g, v.b]),
            sending: false,
            pending: false,
            errored: false,
            canceled: false
        };
        return App.colorLive;
    }
    function updateLocalColorPage(s, rgb) {
        if (!s || !rgb) return;
        var hex = essentialColorHex(rgb);
        var colors = App.state && App.state.colors;
        if (colors) {
            for (var i = 0; i < colors.length; i++) {
                if (colors[i].name === s.name) {
                    colors[i].color = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, s.alpha];
                    colors[i].hex = hex;
                }
            }
        }
        var controls = App.state && App.state.controls;
        if (controls) {
            for (var j = 0; j < controls.length; j++) {
                if (controls[j].kind === "color" && controls[j].name === s.name) {
                    controls[j].color = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, s.alpha];
                    controls[j].hex = hex;
                }
            }
        }
        var icon = document.querySelector(".detail-icon.swatch");
        if (icon) icon.style.background = "rgb(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ")";
        var sub = document.querySelector(".detail-sub");
        if (sub) {
            var first = sub.querySelector("span");
            if (first && /^#[0-9a-fA-F]{6}$/.test(first.textContent.trim())) first.textContent = hex;
        }
    }
    function updateColorPageButtons() {
        var s = App.colorLive;
        var dirty = !!s && !sameColorRgb(s.rgb, s.originalRgb);
        var applyBtn = document.getElementById("colorApply");
        var revertBtn = document.getElementById("colorRevert");
        if (applyBtn) applyBtn.disabled = !dirty;
        if (revertBtn) revertBtn.disabled = !dirty;
    }
    function scheduleColorPageLive() {
        var s = App.colorLive;
        if (!s || App.page !== "color" || App.detail !== s.name) return;
        var draft = colorEditorDraft();
        s.rgb = [draft.r, draft.g, draft.b];
        updateLocalColorPage(s, s.rgb);
        updateColorPageButtons();
        if (s.timer) return;
        var wait = Math.max(0, 60 - (Date.now() - s.lastSentAt));
        s.timer = setTimeout(function () {
            s.timer = null;
            sendColorPageLive();
        }, wait);
    }
    function sendColorPageLive() {
        var s = App.colorLive;
        if (!s || s.canceled) return;
        var rgb = s.rgb, key = essentialRgbKey(rgb);
        if (key === s.sentKey) return;
        if (s.sending) { s.pending = true; return; }
        s.sending = true;
        s.pending = false;
        s.lastSentAt = Date.now();
        s.sentKey = key;
        hostDispatch("setColorLive", {
            name: s.name,
            r: rgb[0] / 255,
            g: rgb[1] / 255,
            b: rgb[2] / 255
        }).then(function (res) {
            if (res && res.ok === false && res.error && !s.errored && !s.canceled) {
                s.errored = true;
                toast("error", res.error);
            }
        }).catch(function (e) {
            if (!s.errored && !s.canceled) {
                s.errored = true;
                toast("error", e && e.message ? e.message : String(e));
            }
        }).then(function () {
            s.sending = false;
            if (App.colorLive === s && !s.canceled && (s.pending || essentialRgbKey(s.rgb) !== s.sentKey)) {
                s.pending = false;
                if (s.timer) { clearTimeout(s.timer); s.timer = null; }
                sendColorPageLive();
            }
        });
    }
    function revertColorPage() {
        var s = App.colorLive;
        if (!s) return;
        if (s.timer) { clearTimeout(s.timer); s.timer = null; }
        var orig = s.originalRgb, origKey = essentialRgbKey(orig);
        s.rgb = [orig[0], orig[1], orig[2]];
        updateLocalColorPage(s, orig);
        if (s.sentKey !== origKey) {
            s.sentKey = origKey;
            s.lastSentAt = Date.now();
            hostDispatch("setColorLive", {
                name: s.name,
                r: orig[0] / 255,
                g: orig[1] / 255,
                b: orig[2] / 255
            }).catch(function () {});
        }
        setColorField("colorR", orig[0]);
        setColorField("colorG", orig[1]);
        setColorField("colorB", orig[2]);
        refreshColorPicker(orig[0], orig[1], orig[2]);
        updateColorPageButtons();
    }
    function cancelColorPageEdit() {
        var s = App.colorLive;
        if (!s) return;
        s.canceled = true;
        if (s.timer) { clearTimeout(s.timer); s.timer = null; }
        App.colorLive = null;
        var orig = s.originalRgb || s.rgb, origKey = essentialRgbKey(orig);
        updateLocalColorPage(s, orig);
        if (s.sentKey !== origKey) {
            s.sentKey = origKey;
            hostDispatch("setColorLive", {
                name: s.name,
                r: orig[0] / 255,
                g: orig[1] / 255,
                b: orig[2] / 255
            }).catch(function () {});
        }
    }
    function essentialColorRgb255(color) {
        var c = color && color.length ? color : [0.5, 0.5, 0.5, 1];
        return [
            clamp(Math.round(Number(c[0]) * 255), 0, 255),
            clamp(Math.round(Number(c[1]) * 255), 0, 255),
            clamp(Math.round(Number(c[2]) * 255), 0, 255)
        ];
    }
    function essentialColorHex(rgb) {
        return rgbToHex([rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]).toUpperCase();
    }
    function updateLocalEssentialColor(s, rgb) {
        if (!s || !rgb) return;
        var hex = essentialColorHex(rgb);
        var controls = App.state && App.state.essential && App.state.essential.controls;
        if (controls) {
            for (var i = 0; i < controls.length; i++) {
                if (controls[i].type === "color" && controls[i].propertyIndex === s.propertyIndex) {
                    controls[i].color = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, s.alpha];
                    controls[i].hex = hex;
                }
            }
        }
        var card = document.querySelector('.essential-color-card[data-property-index="' + s.propertyIndex + '"]');
        if (card) {
            var sw = card.querySelector("[data-swatch]");
            if (sw) sw.style.background = "rgb(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ")";
            var hx = card.querySelector("[data-hex]");
            if (hx) hx.textContent = hex;
        }
    }
    function essentialRgbKey(rgb) { return rgb[0] + "," + rgb[1] + "," + rgb[2]; }
    function scheduleEssentialColorLive() {
        var s = App.essentialColor;
        if (!s || s.keying) return;
        var draft = colorEditorDraft();
        s.rgb = [draft.r, draft.g, draft.b];
        updateLocalEssentialColor(s, s.rgb);
        if (s.timer) return;
        var wait = Math.max(0, 60 - (Date.now() - s.lastSentAt));
        s.timer = setTimeout(function () {
            s.timer = null;
            sendEssentialColorLive();
        }, wait);
    }
    function sendEssentialColorLive() {
        var s = App.essentialColor;
        if (!s || s.keying) return;
        var rgb = s.rgb, key = essentialRgbKey(rgb);
        if (key === s.sentKey) return;
        if (s.sending) { s.pending = true; return; }
        s.sending = true;
        s.pending = false;
        s.lastSentAt = Date.now();
        s.sentKey = key;
        hostDispatch("setEssentialColor", {
            layerId: s.layerId,
            propertyIndex: s.propertyIndex,
            color: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, s.alpha]
        }).then(function (res) {
            if (res && res.ok === false && res.error && !s.errored && !s.canceled) {
                s.errored = true;
                toast("error", res.error);
            }
        }).catch(function (e) {
            if (!s.errored && !s.canceled) {
                s.errored = true;
                toast("error", e && e.message ? e.message : String(e));
            }
        }).then(function () {
            s.sending = false;
            if (App.essentialColor === s && !s.canceled && (s.pending || essentialRgbKey(s.rgb) !== s.sentKey)) {
                s.pending = false;
                if (s.timer) { clearTimeout(s.timer); s.timer = null; }
                sendEssentialColorLive();
            }
        });
    }
    function finalizeEssentialColorEdit() {
        var s = App.essentialColor;
        if (!s) return;
        App.essentialColor = null;
        if (s.timer) { clearTimeout(s.timer); s.timer = null; }
        App.colorDrag = null;
        if (s.keying) return;
        var rgb = s.rgb, key = essentialRgbKey(rgb);
        updateLocalEssentialColor(s, rgb);
        if (key !== s.sentKey) {
            s.sentKey = key;
            s.lastSentAt = Date.now();
            hostDispatch("setEssentialColor", {
                layerId: s.layerId,
                propertyIndex: s.propertyIndex,
                color: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, s.alpha]
            }).catch(function () {});
        }
    }
    function cancelEssentialColorEdit() {
        var s = App.essentialColor;
        if (!s) return;
        s.canceled = true;
        App.essentialColor = null;
        if (s.timer) { clearTimeout(s.timer); s.timer = null; }
        App.colorDrag = null;
        var orig = s.originalRgb || s.rgb;
        updateLocalEssentialColor(s, orig);
        var origKey = essentialRgbKey(orig);
        if (s.sentKey !== origKey) {
            hostDispatch("setEssentialColor", {
                layerId: s.layerId,
                propertyIndex: s.propertyIndex,
                color: [orig[0] / 255, orig[1] / 255, orig[2] / 255, s.alpha]
            }).catch(function () {});
        }
    }
    function cancelEssentialColorModal() {
        cancelEssentialColorEdit();
        closeModalRaw();
        render({ preserveScroll: true });
    }
    function commitEssentialColorModal() {
        finalizeEssentialColorEdit();
        closeModalRaw();
        render({ preserveScroll: true });
    }
    function openEssentialColorModal(ctrl) {
        if (!ctrl || ctrl.type !== "color") return;
        var e = App.state && App.state.essential;
        if (!e) return;
        var v = colorPageValues({ color: ctrl.color });
        var hsv = rgbToHsv(v.r, v.g, v.b);
        var alpha = ctrl.color && ctrl.color.length > 3 ? Number(ctrl.color[3]) : 1;
        if (isNaN(alpha)) alpha = 1;
        App.essentialColor = {
            layerId: e.layerId,
            propertyIndex: ctrl.propertyIndex,
            name: ctrl.name,
            alpha: alpha,
            rgb: [v.r, v.g, v.b],
            originalRgb: [v.r, v.g, v.b],
            timer: null,
            lastSentAt: 0,
            sentKey: essentialRgbKey([v.r, v.g, v.b]),
            sending: false,
            pending: false,
            errored: false,
            keying: false
        };
        var body = '<div class="color-live">' +
            '<div class="picker-main">' +
            '<div class="picker-sv" id="colorSV" role="application" aria-label="Saturation and brightness" style="background:linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(' + Math.round(hsv.h) + ', 100%, 50%))">' +
            '<span class="picker-knob" id="colorKnob" style="left:' + (hsv.s * 100) + '%;top:' + ((1 - hsv.v) * 100) + '%"></span></div>' +
            '<div class="picker-hue" id="colorHue" role="slider" aria-label="Hue">' +
            '<span class="picker-hue-knob" id="colorHueKnob" style="top:' + (hsv.h / 360 * 100) + '%"></span></div>' +
            '<div class="picker-preview" id="colorPreview" style="background:' + escAttr(v.hex) + '"></div>' +
            "</div>" +
            '<div class="picker-fields">' +
            '<label class="picker-field"><span>R</span><input id="colorR" type="number" min="0" max="255" value="' + v.r + '" aria-label="Red"></label>' +
            '<label class="picker-field"><span>G</span><input id="colorG" type="number" min="0" max="255" value="' + v.g + '" aria-label="Green"></label>' +
            '<label class="picker-field"><span>B</span><input id="colorB" type="number" min="0" max="255" value="' + v.b + '" aria-label="Blue"></label>' +
            '<label class="picker-field hex"><span>Hex</span><input id="colorHex" data-autofocus type="text" maxlength="7" value="' + escAttr(v.hex) + '" aria-label="Hex color" spellcheck="false"></label>' +
            "</div>" +
            "</div>";
        openModal({
            title: ctrl.name,
            titleChip: '<span class="type-chip color">Color</span>',
            body: body,
            footer: '<button class="btn ghost" type="button" data-mact="close">Cancel</button>' +
                '<button class="btn primary" type="button" data-mact="done-color">Done</button>',
            actions: {
                "done-color": function () { commitEssentialColorModal(); }
            }
        });
    }
    function colorLink(name, index) {
        var co = findColor(name);
        return co && co.links && co.links[index] ? co.links[index] : null;
    }
    function toastSelected(message) {
        toast("info", message);
    }

    function startInlineRename(el) {
        if (!el || el.querySelector("input")) return;
        var kind = el.getAttribute("data-rename-kind");
        var name = el.getAttribute("data-name") || "";
        var index = el.getAttribute("data-index");
        var oldValue = el.getAttribute("data-value") || el.textContent;
        var input = document.createElement("input");
        input.className = "inline-rename";
        input.type = "text";
        input.value = oldValue;
        input.setAttribute("spellcheck", "false");
        el.classList.add("editing");
        el.textContent = "";
        el.appendChild(input);
        App.inlineEditing = true;
        var done = false;
        function finish(commit) {
            if (done) return;
            done = true;
            App.inlineEditing = false;
            var next = String(input.value || "").trim();
            el.classList.remove("editing");
            if (!commit || !next || next === oldValue) { el.textContent = oldValue; return; }
            el.textContent = next;
            renameInline(kind, name, index, next);
        }
        input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") { e.preventDefault(); finish(true); }
            else if (e.key === "Escape") { e.preventDefault(); finish(false); }
        });
        input.addEventListener("blur", function () { finish(true); });
        input.addEventListener("click", function (e) { e.stopPropagation(); });
        input.addEventListener("mousedown", function (e) { e.stopPropagation(); });
        setTimeout(function () { try { input.focus(); input.select(); } catch (ignore) {} }, 20);
    }
    function renameInline(kind, name, index, next) {
        var action = null, payload = null;
        if (kind === "controller") { action = "renameController"; payload = { name: next }; }
        else if (kind === "switch") { action = "renameSwitch"; payload = { name: name, to: next }; }
        else if (kind === "color") { action = "renameColor"; payload = { name: name, to: next }; }
        else if (kind === "item") { action = "renameItem"; payload = { name: name, index: Number(index), label: next }; }
        if (!action) return;
        perform(action, payload, { silent: true, quiet: true }).then(function (res) {
            if (res.ok) render({ preserveScroll: true });
            else if (res.error) { toast("error", res.error); render({ preserveScroll: true }); }
        });
    }

    async function renderThumbnails(name) {
        if (App.thumbBusy) return;
        var sw = findSwitch(name);
        if (!sw) return;
        App.thumbBusy = name;
        render({ preserveScroll: true });
        var res = await perform("renderSwitchThumbnails", { name: name }, { quiet: true, silent: true });
        App.thumbBusy = null;
        if (res.ok) {
            var entry = thumbCache(sw), files = (res.res && res.res.files) || [];
            entry.files = {};
            for (var i = 0; i < files.length; i++) {
                var item = sw.items[files[i].index];
                if (!item) continue;
                entry.files[itemThumbKey(item)] = { path: files[i].path, crop: files[i].crop || null };
            }
            render({ preserveScroll: true });
        } else {
            toast("error", res.error || "Could not render thumbnails.");
            render({ preserveScroll: true });
        }
    }

    async function renderEssentialThumbnails(name) {
        if (App.thumbBusy) return;
        var ctrl = findEssentialControl(name), e = App.state && App.state.essential;
        if (!ctrl || !e) return;
        App.thumbBusy = name;
        render({ preserveScroll: true });
        var res = await perform("renderEssentialThumbnails", {
            layerId: e.layerId,
            name: ctrl.name,
            propertyIndex: ctrl.propertyIndex,
            type: ctrl.type,
            effectName: ctrl.effectName,
            effectMatchName: ctrl.effectMatchName,
            controllerName: ctrl.controllerName,
            count: ctrl.labels.length,
            values: ctrl.values
        }, { quiet: true, silent: true });
        App.thumbBusy = null;
        if (res.ok) {
            var entry = essentialThumbCache(ctrl), files = (res.res && res.res.files) || [];
            entry.files = {};
            for (var i = 0; i < files.length; i++) entry.files[files[i].index] = { path: files[i].path, crop: files[i].crop || null };
            render({ preserveScroll: true });
        } else {
            toast("error", res.error || "Could not render thumbnails.");
            render({ preserveScroll: true });
        }
    }

    var KEY_CLICK_DELAY_MS = 220;
    async function keySwitchNow(el, name, index) {
        var res = await perform("keySwitch", { name: name, index: index }, { quiet: true, silent: true });
        if (res.ok) {
            flashKeyedCard(el.closest ? el.closest(".switch-card, .thumb-list-item") : null);
            toast("success", (res.res && res.res.message) || "Keyed at the playhead.");
        } else if (res.error) toast("error", res.error);
    }
    async function switchToItem(el) {
        var name = el.getAttribute("data-name");
        var index = parseInt(el.getAttribute("data-index"), 10);
        var res = await perform("setSwitch", { name: name, index: index }, { quiet: true, silent: true });
        if (res.ok) {
            var card = el.closest ? (el.closest(".switch-card") || el.closest(".thumb-list-item") || el) : el;
            flashSwitchedCard(card);
            toast("success", (res.res && res.res.message) || "Switched to the item.");
        } else if (res.error) toast("error", res.error);
    }
    async function keyEssentialNow(el, name, index) {
        var ctrl = findEssentialControl(name);
        if (!ctrl || !App.state.essential) return;
        var value = ctrl.values && ctrl.values[index] !== undefined ? ctrl.values[index] : (ctrl.type === "slider" ? index : index + 1);
        var res = await perform("keyEssential", {
            layerId: App.state.essential.layerId,
            propertyIndex: ctrl.propertyIndex,
            index: index,
            value: value,
            type: ctrl.type,
            label: ctrl.labels[index]
        }, { quiet: true, silent: true });
        if (res.ok) {
            flashKeyedCard(el);
            toast("success", (res.res && res.res.message) || "Keyed at the playhead.");
        } else if (res.error) toast("error", res.error);
    }
    async function switchEssentialToItem(el) {
        var ctrl = findEssentialControl(App.detail);
        if (!ctrl || !App.state.essential) return;
        var index = parseInt(el.getAttribute("data-index"), 10);
        var value = ctrl.values && ctrl.values[index] !== undefined ? ctrl.values[index] : (ctrl.type === "slider" ? index : index + 1);
        var res = await perform("setEssentialSwitch", {
            layerId: App.state.essential.layerId,
            propertyIndex: ctrl.propertyIndex,
            index: index,
            value: value,
            type: ctrl.type,
            label: ctrl.labels[index]
        }, { quiet: true, silent: true });
        if (res.ok) {
            var card = el.closest ? (el.closest(".essential-card") || el.closest(".thumb-list-item") || el) : el;
            flashSwitchedCard(card);
            toast("success", (res.res && res.res.message) || "Switched to the item.");
        } else if (res.error) toast("error", res.error);
    }

    var ACTIONS = {
        "retry-boot": function () { boot(); },
        "refresh-state": function () { refreshState({ preserveScroll: true }); },
        "update-view": function () { startUpdateDownload(); },
        "update-dismiss": function () {
            var info = App.updateInfo;
            if (!info) return;
            if (App.updateDownloading) return;
            App.updateDismissed = info.tag;
            try { localStorage.setItem("si.updateDismissed", info.tag); } catch (ignoreStore) {}
            App.updateInfo = null;
            App.updateDownload = null;
            renderChrome();
        },
        "new-controller": function () {
            confirmLockedControllerChange("Creating another Master Control will unlock the panel. Continue?", openNewController);
        },
        "adopt-controller": function () {
            confirmLockedControllerChange("Using the selected layer as a Master Control will unlock the panel. Continue?", openAdopt);
        },
        "load-controller": function (el) { switchController(el.getAttribute("data-id")); },
        "load-control": function () { startLoadControl(); },
        "toggle-controller-lock": async function () {
            var target = activeLockTarget();
            if (!target) return;
            var unlocking = lockMatchesTarget(App.lock, target);
            setBusy(1);
            var res;
            try {
                if (unlocking) {
                    res = await perform("clearPanelLock", {}, { silent: true, quiet: true });
                } else {
                    res = await perform("setPanelLock", {
                        kind: target.kind,
                        compId: target.compId,
                        id: target.id || "",
                        layerId: target.layerId || "",
                        name: target.name
                    }, { silent: true, quiet: true });
                }
            } finally { setBusy(-1); }
            if (!res.ok) {
                if (res.error) toast("error", res.error);
                return;
            }
            if (unlocking) {
                App.lock = null;
                App.autoLoadTried = null;
                toast("info", "Panel unlocked.");
            } else {
                App.lock = { kind: target.kind, compId: target.compId, id: target.id, layerId: target.layerId, name: target.name };
                App.autoLoadTried = null;
                toast("success", "Panel locked to “" + target.name + "”.");
            }
            render({ preserveScroll: true });
        },
        "inline-rename": function (el) { startInlineRename(el); },
        "toggle-live-key": function () {
            App.liveKey = !App.liveKey;
            try { localStorage.setItem("si.liveKey", App.liveKey ? "1" : "0"); } catch (ignore) {}
            render({ preserveScroll: true });
        },
        "thumb-render": function (el) { renderThumbnails(el.getAttribute("data-name")); },
        "essential-thumb-render": function (el) { renderEssentialThumbnails(el.getAttribute("data-name")); },
        "open-essential-control": function (el) {
            App.page = "switch";
            App.detail = el.getAttribute("data-name");
            App.expanded = {};
            render({ preserveScroll: false });
        },
        "essential-select-layer": async function () {
            var e = App.state && App.state.essential;
            if (!e) return;
            var res = await perform("selectLayer", { layerId: e.layerId }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Precomp layer selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "essential-reveal-layer": async function () {
            var e = App.state && App.state.essential;
            if (!e) return;
            var res = await perform("revealLayer", { layerId: e.layerId }, { silent: true, quiet: true });
            if (res.error) toast("error", res.error);
        },
        "essential-key": function (el, e) {
            var ev = e || {};
            var modified = IS_MAC ? !!ev.metaKey : !!ev.ctrlKey;
            if (!App.liveKey && !modified) return;
            if (ev.detail && ev.detail > 1) return; // second click of a double-click: dblclick switches instead
            var name = App.detail;
            var index = parseInt(el.getAttribute("data-index"), 10);
            if (!App.state.essential) return;
            if (el.__siKeyTimer) clearTimeout(el.__siKeyTimer);
            el.__siKeyTimer = setTimeout(function () {
                el.__siKeyTimer = null;
                keyEssentialNow(el, name, index);
            }, KEY_CLICK_DELAY_MS);
        },
        "open-essential-color": function (el) {
            var ctrl = findEssentialControl(el.getAttribute("data-name"));
            if (ctrl && ctrl.type === "color") openEssentialColorModal(ctrl);
        },
        "essential-key-color": async function (el) {
            var e = App.state && App.state.essential;
            if (!e) return;
            var ctrl = findEssentialControl(el.getAttribute("data-name"));
            if (!ctrl || ctrl.type !== "color") return;
            var rgb = essentialColorRgb255(ctrl.color);
            var alpha = ctrl.color && ctrl.color.length > 3 ? Number(ctrl.color[3]) : 1;
            if (isNaN(alpha)) alpha = 1;
            var res = await perform("keyEssential", {
                layerId: e.layerId,
                propertyIndex: ctrl.propertyIndex,
                type: "color",
                label: ctrl.name,
                color: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, alpha]
            }, { quiet: true, silent: true });
            if (res.ok) {
                var card = el.closest ? el.closest(".essential-color-card") : null;
                flashKeyedCard(card);
                toast("success", (res.res && res.res.message) || "Keyed at the playhead.");
            } else if (res.error) toast("error", res.error);
        },
        "noop": function () {},
        "thumb-key": function (el, e) {
            if (e && e.target && e.target.closest && e.target.closest("[data-drag-handle]")) return;
            var name = el.getAttribute("data-name");
            var index = parseInt(el.getAttribute("data-index"), 10);
            var ev = e || {};
            var modified = IS_MAC ? !!ev.metaKey : !!ev.ctrlKey;
            if (!App.liveKey && !modified) return;
            if (ev.detail && ev.detail > 1) return; // second click of a double-click: dblclick switches instead
            // Defer the key briefly so a double-click can cancel it and switch without keying.
            if (el.__siKeyTimer) clearTimeout(el.__siKeyTimer);
            el.__siKeyTimer = setTimeout(function () {
                el.__siKeyTimer = null;
                keySwitchNow(el, name, index);
            }, KEY_CLICK_DELAY_MS);
        },
        "controller-picker": function (el) { openControllerPicker(el); },
        "controller-menu": function (el) { openControllerMenu(el); },
        "controller-header-menu": function (el) { openControllerHeaderMenu(el, el.getAttribute("data-kind") === "essential"); },
        "switch-header-menu": function (el) { openSwitchHeaderMenu(el, el.getAttribute("data-name")); },
        "color-header-menu": function (el) { openColorHeaderMenu(el, el.getAttribute("data-name")); },
        "controller-rename": function () { openControllerRename(); },
        "controller-repair": async function () {
            if (!guardLockedAuthoring()) return;
            var res = await perform("repairSelected", {}, { quiet: true });
            if (res.ok) render({ preserveScroll: true });
            else if (res.error) toast("error", res.error);
        },
        "controller-remove": async function () {
            var ctl = App.state && App.state.controller;
            await performConfirmed("removeController", {}, {
                title: ctl && ctl.ownership === "USER" ? "Remove from SwitchyItchy" : "Remove Master Control",
                onDone: function () {
                    App.page = "workspace";
                    App.detail = null;
                    App.publish = null;
                    render({ preserveScroll: false });
                }
            });
        },
        "select-controller": async function () {
            var res = await perform("selectController", {}, { silent: true, quiet: true });
            if (res.ok) toastSelected("Master Control selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "reveal-controller": async function () {
            var res = await perform("revealController", {}, { silent: true, quiet: true });
            if (res.error) toast("error", res.error);
        },
        "add-control": function (el) { if (!guardLockedAuthoring()) return; openAddControl(el.getAttribute("data-index")); },
        "add-switch": function (el) { if (!guardLockedAuthoring()) return; openAddSwitch(parseInt(el.getAttribute("data-index"), 10)); },
        "add-color": function (el) { if (!guardLockedAuthoring()) return; openAddColor(parseInt(el.getAttribute("data-index"), 10)); },
        "open-control": function (el) { openControl(el.getAttribute("data-name"), el.getAttribute("data-kind")); },
        "control-menu": function (el) { openControlMenu(el); },
        "back": function () {
            if (App.page === "color" && App.colorLive) cancelColorPageEdit();
            App.page = "workspace";
            App.detail = null;
            App.dirtyColor = false;
            App.expanded = {};
            render({ preserveScroll: false });
        },
        "switch-menu": function (el) { openSwitchMenu(el, el.getAttribute("data-name")); },
        "color-menu": function (el) { openColorMenu(el, el.getAttribute("data-name")); },
        "switch-type": async function (el) {
            var name = el.getAttribute("data-name");
            var type = el.getAttribute("data-type");
            var sw = findSwitch(name);
            if (!sw || sw.type === type) return;
            await performConfirmed("convertSwitch", { name: name, type: type }, {
                title: "Convert Switch",
                confirmLabel: "Convert",
                onDone: function () { render({ preserveScroll: true }); }
            });
        },
        "switch-rename": function (el) { openSwitchRename(el.getAttribute("data-name")); },
        "color-rename": function (el) { openColorRename(el.getAttribute("data-name")); },
        "switch-remove": async function (el) {
            var removeName = el.getAttribute("data-name");
            await performConfirmed("removeSwitch", { name: removeName }, {
                title: "Remove Switch “" + removeName + "”",
                onDone: function () {
                    App.page = "workspace";
                    App.detail = null;
                    App.publish = null;
                    render({ preserveScroll: false });
                }
            });
        },
        "color-remove": async function (el) {
            var removeColorName = el.getAttribute("data-name");
            await performConfirmed("removeColor", { name: removeColorName }, {
                title: "Remove Color “" + removeColorName + "”",
                onDone: function () {
                    App.page = "workspace";
                    App.detail = null;
                    App.publish = null;
                    render({ preserveScroll: false });
                }
            });
        },
        "switch-select-artwork": async function (el) {
            var res = await perform("selectSwitchArtwork", { name: el.getAttribute("data-name") }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Linked artwork selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "add-items": function (el) {
            if (!guardLockedAuthoring()) return;
            var name = el.getAttribute("data-name");
            var sw = findSwitch(name);
            if (!sw) return;
            var at = parseInt(el.getAttribute("data-index"), 10);
            if (isNaN(at) || at > sw.items.length) at = sw.items.length;
            openAddItems(name, at);
        },
        "item-toggle": function (el) {
            var name = el.getAttribute("data-name");
            var index = el.getAttribute("data-index");
            var key = name + "\u0000" + index;
            var open = !App.expanded[key];
            if (open) App.expanded[key] = true;
            else delete App.expanded[key];
            if (open) scheduleAutoFlip(name, Number(index));
            else clearFlipTimer(key);
            render({ preserveScroll: true });
        },
        "item-select": async function (el) {
            var res = await perform("selectArtwork", {
                name: el.getAttribute("data-name"),
                index: parseInt(el.getAttribute("data-index"), 10)
            }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Artwork selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "artwork-select": async function (el) {
            var res = await perform("selectLayer", { layerId: Number(el.getAttribute("data-layer-id")) }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Artwork selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "item-rename": function (el) {
            openItemRename(el.getAttribute("data-name"), parseInt(el.getAttribute("data-index"), 10));
        },
        "item-remove": async function (el) {
            var removeSwitchName = el.getAttribute("data-name");
            var removeIndex = parseInt(el.getAttribute("data-index"), 10);
            var removeSw = findSwitch(removeSwitchName);
            var removeLabel = removeSw && removeSw.items[removeIndex] ? removeSw.items[removeIndex].label : "";
            await performConfirmed("removeItem", {
                name: removeSwitchName,
                index: removeIndex
            }, {
                title: "Remove Item" + (removeLabel ? " “" + removeLabel + "”" : ""),
                onDone: function () {
                    App.expanded = {};
                    render({ preserveScroll: true });
                }
            });
        },
        "item-add-artwork": function (el) {
            if (!guardLockedAuthoring()) return;
            openAddArtwork(el.getAttribute("data-name"), parseInt(el.getAttribute("data-index"), 10));
        },
        "unlink-artwork": async function (el) {
            var res = await perform("unlinkArtwork", {
                name: el.getAttribute("data-name"),
                index: parseInt(el.getAttribute("data-index"), 10),
                layerId: Number(el.getAttribute("data-layer"))
            }, { quiet: true });
            if (res.ok) render({ preserveScroll: true });
            else if (res.error) toast("error", res.error);
        },
        "color-apply": function (el) { applyColorValue(el.getAttribute("data-name")); },
        "color-revert": function () { revertColorPage(); },
        "color-add-links": function (el) { if (!guardLockedAuthoring()) return; openAddColorLinks(el.getAttribute("data-name")); },
        "color-spill": function (el) { if (!guardLockedAuthoring()) return; openPasteColor(el.getAttribute("data-name")); },
        "color-combine": function (el) { openCombine(el.getAttribute("data-name")); },
        "color-merge-start": function () {},
        "color-select-layers": async function (el) {
            var res = await perform("selectColorLinks", { name: el.getAttribute("data-name") }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Linked layers selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "color-unlink": async function (el) {
            var name = el.getAttribute("data-name");
            var link = colorLink(name, parseInt(el.getAttribute("data-index"), 10));
            if (!link) return;
            var res = await perform("unlinkColor", { name: name, ref: link.ref }, { quiet: true });
            if (res.ok) render({ preserveScroll: true });
            else if (res.error) toast("error", res.error);
        },
        "color-select-prop": async function (el) {
            var name = el.getAttribute("data-name");
            var link = colorLink(name, parseInt(el.getAttribute("data-index"), 10));
            if (!link) return;
            var res = await perform("selectColorProperty", { ref: link.ref }, { silent: true, quiet: true });
            if (res.ok) toastSelected("Property selected in the Timeline.");
            else if (res.error) toast("error", res.error);
        },
        "push-control": function (el) { pushControl(el.getAttribute("data-name")); },
        "focus-control": async function (el) {
            var res = await perform("focusEffect", { name: el.getAttribute("data-name") }, { silent: true, quiet: true });
            if (res.error) toast("error", res.error);
        },
        "push-entry": function (el) { pushEntry(el); },
        "publish-all": function () { pushAll(); },
        "publish-page": function () { openPublish(); },
        "publish-refresh": function () { App.publish = null; loadPublish(); },
        "open-eg": function () { openEssentialGraphics(); },
        "clear-search": function () {
            App.search = "";
            App.pendingFocus = "#controlSearch";
            render({ preserveScroll: true });
        }
    };

    /* ---------------- Tooltips ---------------- */
    var tipTimer = null, tipEl = null;
    function hideTip() {
        clearTimeout(tipTimer);
        tipTimer = null;
        var host = $("#tooltipHost");
        if (host) host.hidden = true;
        tipEl = null;
    }
    function showTip(el) {
        var host = $("#tooltipHost");
        if (!el || !el.isConnected) return;
        var text = el.getAttribute("data-tip");
        if (!host || !text) return;
        tipEl = el;
        host.textContent = text;
        host.hidden = false;
        var r = el.getBoundingClientRect();
        var tw = host.offsetWidth, th = host.offsetHeight;
        var left = clamp(r.left + r.width / 2 - tw / 2, 6, Math.max(6, window.innerWidth - tw - 6));
        var top = r.bottom + 6;
        if (top + th > window.innerHeight - 6) top = Math.max(6, r.top - th - 6);
        host.style.left = Math.round(left) + "px";
        host.style.top = Math.round(top) + "px";
    }

    /* ---------------- Drag and drop ---------------- */
    var drag = null;
    var pendingDrag = null;
    var suppressClickUntil = 0;
    function clearDrag() {
        if (drag && drag.ghost && drag.ghost.parentNode) drag.ghost.parentNode.removeChild(drag.ghost);
        if (drag && drag.card) drag.card.classList.remove("dragging");
        if (drag && drag.placeholder && drag.placeholder.parentNode) drag.placeholder.parentNode.removeChild(drag.placeholder);
        $$(".drop-slot.active").forEach(function (s) { s.classList.remove("active"); });
        document.body.classList.remove("is-dragging");
        drag = null;
    }
    function placeDropPlaceholder() {
        if (!drag || !drag.placeholder) return;
        var container = drag.card.parentNode;
        var selector = drag.kind === "control" ? ".control-card" : (drag.card.classList.contains("thumb-list-item") ? ".thumb-list-item" : ".switch-card");
        var all = container.querySelectorAll(selector), cards = [], i;
        for (i = 0; i < all.length; i++) if (all[i] !== drag.card) cards.push(all[i]);
        var k = 0;
        if (drag.kind === "control") {
            while (k < cards.length) {
                var r = cards[k].getBoundingClientRect();
                if (drag.lastY > r.top + r.height / 2) { k++; continue; }
                break;
            }
        } else if (drag.card.classList.contains("thumb-list-item")) {
            while (k < cards.length) {
                var lr = cards[k].getBoundingClientRect();
                if (drag.lastY > lr.top + lr.height / 2) { k++; continue; }
                break;
            }
        } else {
            // Two-column grid: read in row-major order and stop at the first
            // card whose centre is below or to the right of the pointer.
            for (i = 0; i < cards.length; i++) {
                var gr = cards[i].getBoundingClientRect();
                if (drag.lastY < gr.top) break;
                if (drag.lastY <= gr.bottom && drag.lastX < gr.left + gr.width / 2) break;
                k++;
            }
        }
        drag.dropIndex = k;
        var ref = cards[k] || container.querySelector(".add-item-slot, .thumb-list-add");
        if (ref) {
            if (drag.placeholder.nextSibling !== ref || drag.placeholder.parentNode !== container) container.insertBefore(drag.placeholder, ref);
        } else if (drag.placeholder.parentNode !== container) {
            container.appendChild(drag.placeholder);
        } else if (drag.placeholder !== container.lastChild) {
            container.appendChild(drag.placeholder);
        }
    }
    function buildCardDragGhost(card) {
        var name = card.getAttribute("data-name") || "";
        var index = parseInt(card.getAttribute("data-item-index"), 10);
        var titleEl = card.querySelector(".card-title, .list-title");
        var label = titleEl ? titleEl.textContent : "";
        var num = (index + 1 < 10 ? "0" : "") + (index + 1);
        var sw = findSwitch(name);
        var item = sw && sw.items[index] ? sw.items[index] : null;
        var thumb = sw && item ? thumbEntry(sw, item) : null;
        var ghost = document.createElement("div");
        ghost.className = "card-drag-ghost";
        ghost.innerHTML = '<span class="card-drag-ghost-thumb">' + (thumb ? thumbSvg(thumb, "card-drag-ghost-img") : icon("image")) + "</span>" +
            '<span class="card-drag-ghost-copy"><span class="card-drag-ghost-num">' + num + "</span>" +
            '<span class="card-drag-ghost-title">' + esc(label) + "</span></span>";
        return ghost;
    }
    function beginDragGhost() {
        if (!drag) return;
        var card = drag.handle.closest(drag.kind === "control" ? ".control-card" : ".switch-card, .thumb-list-item");
        if (!card) return;
        var rect = card.getBoundingClientRect();
        drag.card = card;
        drag.offsetX = drag.startX - rect.left;
        drag.offsetY = drag.startY - rect.top;
        var ghost;
        if (drag.kind === "control") {
            ghost = card.cloneNode(true);
            ghost.classList.add("drag-ghost");
            ghost.classList.remove("dragging");
            ghost.style.width = Math.max(160, rect.width - 14) + "px";
            ghost.style.left = rect.left + "px";
            ghost.style.top = rect.top + "px";
        } else {
            ghost = buildCardDragGhost(card);
            ghost.style.left = (drag.startX + 16) + "px";
            ghost.style.top = (drag.startY + 16) + "px";
        }
        document.body.appendChild(ghost);
        drag.ghost = ghost;
        var placeholder = document.createElement("div");
        placeholder.className = "drag-placeholder";
        if (card.classList.contains("thumb-list-item")) {
            placeholder.classList.add("list-placeholder");
            placeholder.style.height = rect.height + "px";
        }
        placeholder.textContent = "Drop here";
        drag.placeholder = placeholder;
        drag.dropIndex = drag.index;
        card.parentNode.insertBefore(placeholder, card);
        card.classList.add("dragging");
        document.body.classList.add("is-dragging");
        hideTip();
    }

    /* ---------------- Artwork drag between Items ---------------- */
    var artworkDrag = null;
    function clearArtworkDrag() {
        if (artworkDrag && artworkDrag.ghost && artworkDrag.ghost.parentNode) artworkDrag.ghost.parentNode.removeChild(artworkDrag.ghost);
        if (artworkDrag && artworkDrag.row) artworkDrag.row.classList.remove("art-row-dragging");
        $$("#switchBoard .switch-card, #switchBoard .thumb-list-item, .thumb-list .thumb-list-item").forEach(function (c) {
            c.classList.remove("art-drop-target", "art-drop-same", "art-drop-eligible");
        });
        document.body.classList.remove("is-artwork-dragging");
        artworkDrag = null;
    }
    function artworkDropInfo(x, y, d) {
        var el = document.elementFromPoint(x, y);
        var card = el && el.closest ? el.closest(".switch-card, .thumb-list-item") : null;
        if (!card || card.getAttribute("data-switch") !== d.name) return null;
        return { card: card, same: parseInt(card.getAttribute("data-item-index"), 10) === d.from };
    }
    function beginArtworkDrag(e) {
        if (App.liveKey || artworkDrag) return;
        var row = e.target.closest ? e.target.closest(".art-row, .thumb-list-art-row") : null;
        if (!row || e.target.closest('[data-action="unlink-artwork"]')) return;
        var card = row.closest(".switch-card, .thumb-list-item");
        if (!card) return;
        artworkDrag = {
            name: row.getAttribute("data-name") || card.getAttribute("data-switch"),
            from: parseInt(card.getAttribute("data-item-index"), 10),
            layerId: Number(row.getAttribute("data-layer")),
            label: row.getAttribute("data-art-name") || "Artwork",
            row: row,
            sourceCard: card,
            startX: e.clientX,
            startY: e.clientY,
            active: false,
            ghost: null
        };
    }
    function updateArtworkDrag(e) {
        if (!artworkDrag) return;
        if (!artworkDrag.active) {
            if (Math.abs(e.clientX - artworkDrag.startX) < 5 && Math.abs(e.clientY - artworkDrag.startY) < 5) return;
            artworkDrag.active = true;
            var ghost = document.createElement("div");
            ghost.className = "art-drag-ghost";
            ghost.innerHTML = icon("layers") + "<span>" + esc(artworkDrag.label) + "</span>";
            document.body.appendChild(ghost);
            artworkDrag.ghost = ghost;
            artworkDrag.row.classList.add("art-row-dragging");
            $$("#switchBoard .switch-card, #switchBoard .thumb-list-item, .thumb-list .thumb-list-item").forEach(function (c) {
                if (c !== artworkDrag.sourceCard) c.classList.add("art-drop-eligible");
            });
            document.body.classList.add("is-artwork-dragging");
            hideTip();
        }
        if (artworkDrag.ghost) {
            artworkDrag.ghost.style.left = Math.round(e.clientX + 12) + "px";
            artworkDrag.ghost.style.top = Math.round(e.clientY + 10) + "px";
        }
        var info = artworkDropInfo(e.clientX, e.clientY, artworkDrag);
        var target = info && !info.same ? info.card : null;
        var same = info && info.same ? info.card : null;
        $$("#switchBoard .switch-card.art-drop-target, #switchBoard .thumb-list-item.art-drop-target, .thumb-list .thumb-list-item.art-drop-target").forEach(function (c) { if (c !== target) c.classList.remove("art-drop-target"); });
        $$("#switchBoard .switch-card.art-drop-same, #switchBoard .thumb-list-item.art-drop-same, .thumb-list .thumb-list-item.art-drop-same").forEach(function (c) { if (c !== same) c.classList.remove("art-drop-same"); });
        if (target) target.classList.add("art-drop-target");
        if (same) same.classList.add("art-drop-same");
        var view = $("#view");
        if (view) {
            if (e.clientY < 64) view.scrollTop -= 14;
            else if (e.clientY > window.innerHeight - 34) view.scrollTop += 14;
        }
        if (e.cancelable) e.preventDefault();
    }
    async function finishArtworkDrag(e) {
        if (!artworkDrag) return;
        var d = artworkDrag;
        if (!d.active) { clearArtworkDrag(); return; }
        var info = artworkDropInfo(e.clientX, e.clientY, d);
        var to = info && !info.same ? parseInt(info.card.getAttribute("data-item-index"), 10) : null;
        clearArtworkDrag();
        suppressClickUntil = Date.now() + 400;
        if (to === null || to === d.from) return;
        var res = await perform("moveArtwork", { name: d.name, from: d.from, to: to, layerId: d.layerId }, { quiet: true, silent: true });
        if (res.ok) {
            toast("success", (res.res && res.res.message) || "Moved artwork.");
            render({ preserveScroll: true });
        } else if (res.error) toast("error", res.error);
    }

    /* ---------------- Colour merge gesture ---------------- */
    var mergeDrag = null;
    function ensureMergeLayer() {
        var svg = document.getElementById("mergeLayer");
        if (!svg) {
            svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            svg.setAttribute("id", "mergeLayer");
            svg.setAttribute("class", "merge-layer");
            svg.setAttribute("hidden", "hidden");
            var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("id", "mergePath");
            var dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            dot.setAttribute("id", "mergeDot");
            dot.setAttribute("r", "4");
            svg.appendChild(path);
            svg.appendChild(dot);
            document.body.appendChild(svg);
        }
        return svg;
    }
    function drawMergeLine(x1, y1, x2, y2) {
        var svg = ensureMergeLayer();
        svg.removeAttribute("hidden");
        var path = svg.querySelector("#mergePath"), dot = svg.querySelector("#mergeDot"), mid = (x1 + x2) / 2;
        path.setAttribute("d", "M" + x1 + " " + y1 + " C " + mid + " " + y1 + ", " + mid + " " + y2 + ", " + x2 + " " + y2);
        dot.setAttribute("cx", x2);
        dot.setAttribute("cy", y2);
    }
    function mergeTargetCard(x, y, sourceName) {
        var el = document.elementFromPoint(x, y);
        var card = el && el.closest ? el.closest('.control-card[data-kind="color"]') : null;
        if (!card || card.getAttribute("data-name") === sourceName) return null;
        return card;
    }
    function clearMergeDrag() {
        mergeDrag = null;
        document.body.classList.remove("merge-dragging");
        $$(".control-card.merge-target").forEach(function (c) { c.classList.remove("merge-target"); });
        var svg = document.getElementById("mergeLayer");
        if (svg) svg.setAttribute("hidden", "hidden");
    }
    function beginMergeDrag(e) {
        var btn = e.target.closest ? e.target.closest('[data-action="color-merge-start"]') : null;
        if (!btn) return false;
        var card = btn.closest(".control-card");
        if (!card) return false;
        var rect = btn.getBoundingClientRect();
        mergeDrag = { source: btn.getAttribute("data-name"), x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        document.body.classList.add("merge-dragging");
        drawMergeLine(mergeDrag.x, mergeDrag.y, e.clientX, e.clientY);
        return true;
    }
    function updateMergeDrag(e) {
        if (!mergeDrag) return;
        drawMergeLine(mergeDrag.x, mergeDrag.y, e.clientX, e.clientY);
        var card = mergeTargetCard(e.clientX, e.clientY, mergeDrag.source);
        $$(".control-card.merge-target").forEach(function (c) { if (c !== card) c.classList.remove("merge-target"); });
        if (card) card.classList.add("merge-target");
    }
    function finishMergeDrag(e) {
        if (!mergeDrag) return;
        var source = mergeDrag.source;
        var card = mergeTargetCard(e.clientX, e.clientY, source);
        var target = card ? card.getAttribute("data-name") : null;
        clearMergeDrag();
        if (!target || target === source) return;
        openMergeConfirm(source, target);
    }
    function openMergeConfirm(source, target) {
        openModal({
            title: "Combine “" + source + "” into “" + target + "”",
            body: '<p class="modal-message">Links move; “' + esc(source) + '” is removed.</p>',
            footer: '<button class="btn ghost" data-mact="close">Cancel</button>' +
                '<button class="btn primary" data-mact="submit">Combine</button>',
            actions: {
                submit: async function () {
                    setModalBusy(true);
                    var res = await perform("combineColor", { destination: target, source: source, force: true }, { quiet: true });
                    setModalBusy(false);
                    if (res.ok) { closeModal(); render({ preserveScroll: true }); }
                    else if (res.error) toast("error", res.error);
                }
            }
        });
    }

    /* ---------------- Events ---------------- */
    function bindEvents() {
        function dragCandidateFrom(target) {
            if (!target || !target.closest || App.modal || App.menu || App.search) return null;
            var card = target.closest(".control-card, .switch-card, .thumb-list-item");
            if (!card || card.classList.contains("readonly-control")) return null;
            var grip = target.closest("[data-drag-handle]");
            var isControl = card.classList.contains("control-card");
            if (isControl) {
                if (!grip && target.closest("button, a, input, textarea, select")) return null;
            } else {
                // Whole-card drag while Live key is off; buttons, titles,
                // artwork rows and the nested artwork list keep their gestures.
                if (App.liveKey) return null;
                if (target.closest("button, a, input, textarea, select, .art-row, .thumb-list-art-row, .thumb-list-art")) return null;
            }
            return {
                handle: isControl ? (grip || card) : card,
                card: card,
                kind: isControl ? "control" : "item",
                index: parseInt(isControl ? card.getAttribute("data-index") : card.getAttribute("data-item-index"), 10),
                name: isControl ? card.getAttribute("data-name") : null,
                switchName: isControl ? null : card.getAttribute("data-switch"),
                startX: 0,
                startY: 0,
                active: false,
                ghost: null,
                placeholder: null,
                dropIndex: null,
                lastX: 0,
                lastY: 0
            };
        }

        /* Mouse events rather than Pointer Events: CEF panels are reliable with
           mousedown/mousemove and this also lets the whole card start a drag. */
        document.addEventListener("mousedown", function (e) {
            if (e.button !== 0) return;
            var candidate = dragCandidateFrom(e.target);
            if (!candidate) return;
            candidate.startX = e.clientX;
            candidate.startY = e.clientY;
            pendingDrag = candidate;
        });

        document.addEventListener("mousemove", function (e) {
            if (pendingDrag && !pendingDrag.active) {
                if (Math.abs(e.clientX - pendingDrag.startX) < 5 && Math.abs(e.clientY - pendingDrag.startY) < 5) return;
                pendingDrag.active = true;
                drag = pendingDrag;
                pendingDrag = null;
                beginDragGhost();
                suppressClickUntil = Date.now() + 400;
            }
            if (!drag) return;
            if (drag.ghost) {
                if (drag.kind === "control") {
                    var ghostLeft = e.clientX - drag.offsetX + 18;
                    var ghostTop = e.clientY - drag.offsetY + 16;
                    var maxLeft = window.innerWidth - (drag.ghost.offsetWidth || 200) - 4;
                    var maxTop = window.innerHeight - 40;
                    drag.ghost.style.left = Math.round(Math.max(4, Math.min(ghostLeft, maxLeft))) + "px";
                    drag.ghost.style.top = Math.round(Math.max(4, Math.min(ghostTop, maxTop))) + "px";
                } else {
                    var gw = drag.ghost.offsetWidth || 190, gh = drag.ghost.offsetHeight || 56;
                    var gLeft = Math.max(6, Math.min(e.clientX + 16, window.innerWidth - gw - 6));
                    var gTop = Math.max(6, Math.min(e.clientY + 16, window.innerHeight - gh - 6));
                    drag.ghost.style.left = Math.round(gLeft) + "px";
                    drag.ghost.style.top = Math.round(gTop) + "px";
                }
            }
            drag.lastX = e.clientX;
            drag.lastY = e.clientY;
            placeDropPlaceholder();
            var view = $("#view");
            if (view) {
                if (e.clientY < 64) view.scrollTop -= 14;
                else if (e.clientY > window.innerHeight - 34) view.scrollTop += 14;
            }
            if (e.cancelable) e.preventDefault();
        });

        document.addEventListener("mouseup", async function (e) {
            var d = drag;
            pendingDrag = null;
            if (!d) return;
            var to = d.dropIndex;
            clearDrag();
            if (!d.active) return;
            suppressClickUntil = Date.now() + 400;
            if (to === null || to === undefined || to === d.index) return;
            if (d.kind === "control") {
                var res = await perform("moveControl", { name: d.name, to: to }, { silent: true, quiet: true });
                if (res.ok) render({ preserveScroll: true });
                else if (res.error) toast("error", res.error);
            } else {
                var itemRes = await perform("moveItem", {
                    name: d.switchName,
                    from: d.index,
                    to: to
                }, { silent: true, quiet: true });
                App.expanded = {};
                if (itemRes.ok) render({ preserveScroll: true });
                else if (itemRes.error) toast("error", itemRes.error);
            }
        });

        window.addEventListener("blur", function () {
            pendingDrag = null;
            if (drag) clearDrag();
            if (artworkDrag) clearArtworkDrag();
        });

        document.addEventListener("mousedown", function (e) {
            var sv = e.target.closest ? e.target.closest("#colorSV") : null;
            var hue = e.target.closest ? e.target.closest("#colorHue") : null;
            if (!sv && !hue) return;
            App.colorDrag = sv ? "sv" : "hue";
            updateColorFromPointer(e);
            e.preventDefault();
        });
        document.addEventListener("mousemove", function (e) {
            if (!App.colorDrag) return;
            updateColorFromPointer(e);
            if (e.cancelable) e.preventDefault();
        });
        document.addEventListener("mouseup", function () {
            if (App.colorDrag) {
                App.colorDrag = null;
                App.colorDragEndedAt = Date.now();
            }
        });

        document.addEventListener("mousedown", function (e) {
            if (beginMergeDrag(e)) e.preventDefault();
        });
        document.addEventListener("mousemove", function (e) {
            if (!mergeDrag) return;
            updateMergeDrag(e);
            if (e.cancelable) e.preventDefault();
        });
        document.addEventListener("mouseup", function (e) {
            if (mergeDrag) finishMergeDrag(e);
        });

        document.addEventListener("mousedown", function (e) { beginArtworkDrag(e); });
        document.addEventListener("mousemove", function (e) {
            if (!artworkDrag) return;
            updateArtworkDrag(e);
        });
        document.addEventListener("mouseup", function (e) {
            if (artworkDrag) finishArtworkDrag(e);
        });

        document.addEventListener("error", function (e) {
            var el = e.target;
            if (!el || (el.tagName !== "IMG" && el.tagName !== "image") || !el.getAttribute("data-thumb-path")) return;
            if (el.getAttribute("data-thumb-retry") === "stop") return;
            var tries = Number(el.getAttribute("data-thumb-tries") || "0") + 1;
            if (tries > 20) {
                el.setAttribute("data-thumb-retry", "stop");
                if (el.classList) el.classList.add("thumb-failed");
                return;
            }
            el.setAttribute("data-thumb-tries", String(tries));
            setTimeout(function () {
                try {
                    var url = thumbUrl(el.getAttribute("data-thumb-path")) + "#r" + tries + Date.now();
                    if (el.tagName === "image") el.setAttribute("href", url);
                    else el.src = url;
                } catch (ignore) {}
            }, 250);
        }, true);

        document.addEventListener("click", function (e) {
            if (Date.now() < suppressClickUntil) {
                var card = e.target.closest ? e.target.closest(".control-card, .switch-card") : null;
                if (card) { e.preventDefault(); e.stopPropagation(); return; }
            }
            if (App.menu && !App.menu.contains(e.target)) closeMenu();
            if (e.target.classList && e.target.classList.contains("overlay")) {
                if (Date.now() - (App.colorDragEndedAt || 0) < 150) return;
                if (App.modal && !$(".modal.locked")) closeModal();
                return;
            }
            var mactEl = e.target.closest ? e.target.closest("[data-mact]") : null;
            if (mactEl && App.modal) {
                e.preventDefault();
                var mact = mactEl.getAttribute("data-mact");
                if (mact === "close") { closeModal(); return; }
                var fn = App.modal.actions && App.modal.actions[mact];
                if (typeof fn === "function") {
                    try {
                        var out = fn(mactEl, e);
                        if (out && out.catch) out.catch(function (err) { toast("error", err && err.message ? err.message : String(err)); });
                    } catch (err) {
                        toast("error", err && err.message ? err.message : String(err));
                    }
                }
                return;
            }
            var actionEl = e.target.closest ? e.target.closest("[data-action]") : null;
            if (!actionEl) return;
            e.preventDefault();
            if (App.menu && App.menu.contains(actionEl)) closeMenu();
            var action = actionEl.getAttribute("data-action");
            var handler = ACTIONS[action];
            if (!handler) return;
            try {
                var result = handler(actionEl, e);
                if (result && result.catch) result.catch(function (err) { toast("error", err && err.message ? err.message : String(err)); });
            } catch (err) {
                toast("error", err && err.message ? err.message : String(err));
            }
        });

        document.addEventListener("dblclick", function (e) {
            var keyEl = e.target && e.target.closest ? e.target.closest('[data-action="thumb-key"], [data-action="essential-key"]') : null;
            if (!keyEl) return;
            // Ignore interactive children (rename buttons, delete, artwork list, etc.).
            if (e.target.closest("button, a, input, textarea, select, [data-drag-handle], .art-row, .thumb-list-art-row, .art-list, .thumb-list-art")) return;
            if (keyEl.__siKeyTimer) { clearTimeout(keyEl.__siKeyTimer); keyEl.__siKeyTimer = null; }
            e.preventDefault();
            if (keyEl.getAttribute("data-action") === "essential-key") switchEssentialToItem(keyEl);
            else switchToItem(keyEl);
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                if (artworkDrag) { clearArtworkDrag(); e.preventDefault(); return; }
                if (drag) { clearDrag(); pendingDrag = null; e.preventDefault(); return; }
                pendingDrag = null;
                if (mergeDrag) { clearMergeDrag(); e.preventDefault(); return; }
                if (App.menu) { closeMenu(); e.preventDefault(); return; }
                if (App.modal) { closeModal(); e.preventDefault(); return; }
            }
            if (e.key === "Enter" && App.modal) {
                if (e.target && e.target.tagName === "TEXTAREA") return;
                var modal = $(".modal");
                if (modal && modal.classList.contains("locked")) return;
                var submit = $('.modal [data-mact="submit"]');
                if (submit) { e.preventDefault(); submit.click(); }
                return;
            }
            if (e.key === "Enter" || e.key === " ") {
                if (App.modal) return;
                if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
                if (e.target && e.target.closest && e.target.closest("button, a, input, textarea, select")) return;
                var card = e.target.closest ? e.target.closest(".control-card, .switch-card[data-action], .essential-card[data-action], .thumb-list-row[data-action]") : null;
                if (card) {
                    e.preventDefault();
                    if (card.classList.contains("switch-card") || card.classList.contains("essential-card") || card.classList.contains("thumb-list-row")) {
                        var keyHandler = ACTIONS[card.getAttribute("data-action")];
                        if (keyHandler) keyHandler(card, e);
                    } else {
                        card.click();
                    }
                }
            }
        });

        document.addEventListener("mouseover", function (e) {
            var cardEl = e.target.closest ? e.target.closest(".switch-card") : null;
            if (!cardEl) return;
            var key = (cardEl.getAttribute("data-switch") || "") + "\u0000" + cardEl.getAttribute("data-item-index");
            App.hoverCardKey = key;
            if (App.expanded[key]) clearFlipTimer(key);
        });
        document.addEventListener("mouseout", function (e) {
            var cardEl = e.target.closest ? e.target.closest(".switch-card") : null;
            if (!cardEl) return;
            if (e.relatedTarget && cardEl.contains(e.relatedTarget)) return;
            var name = cardEl.getAttribute("data-switch") || "";
            var key = name + "\u0000" + cardEl.getAttribute("data-item-index");
            if (App.hoverCardKey === key) App.hoverCardKey = null;
            if (App.expanded[key]) scheduleAutoFlip(name, cardEl.getAttribute("data-item-index"));
        });
        document.addEventListener("mouseover", function (e) {
            if (drag) return;
            var el = e.target.closest ? e.target.closest("[data-tip]") : null;
            if (!el) return;
            if (el === tipEl) return;
            hideTip();
            var target = el;
            tipTimer = setTimeout(function () { showTip(target); }, 420);
        });
        document.addEventListener("mouseout", function (e) {
            var el = e.target.closest ? e.target.closest("[data-tip]") : null;
            if (!el) return;
            if (e.relatedTarget && el.contains(e.relatedTarget)) return;
            hideTip();
        });
        document.addEventListener("input", function (e) {
            var t = e.target;
            if (!t || !t.id) return;
            if (t.id === "thumbScale") {
                var scale = clamp(parseInt(t.value, 10) || 100, 60, 140);
                App.thumbScale = scale;
                try { localStorage.setItem("si.thumbScale", String(scale)); } catch (ignoreScale) {}
                applyThumbScaleLive(scale);
                return;
            }
            if (t.id === "controlSearch") {
                App.search = t.value;
                var clear = $(".search-clear");
                if (clear) clear.hidden = !App.search;
                var list = $("#controlList");
                if (list) {
                    list.classList.toggle("searching", !!App.search);
                    var emptyEl = $("#searchEmpty");
                    if (!emptyEl) {
                        emptyEl = document.createElement("div");
                        emptyEl.className = "search-empty";
                        emptyEl.id = "searchEmpty";
                        list.parentNode.insertBefore(emptyEl, list.nextSibling);
                    }
                }
                applySearchFilter();
                return;
            }
            if (/^color[RGB](Num)?$/.test(t.id) || t.id === "colorHex") {
                if (syncColorEditor(t.id)) { scheduleEssentialColorLive(); scheduleColorPageLive(); }
            }
        });
        document.addEventListener("change", function (e) {
            var t = e.target;
            if (!t || !t.id) return;
            if (t.id === "thumbScale") {
                App.thumbScale = clamp(parseInt(t.value, 10) || 100, 60, 140);
                try { localStorage.setItem("si.thumbScale", String(App.thumbScale)); } catch (ignoreScale) {}
                applyThumbScaleLive(App.thumbScale);
                return;
            }
            if (t.id === "publishTarget") {
                App.targetId = t.value;
                try { localStorage.setItem("si.targetComp", t.value); } catch (err) {}
                App.publish = null;
                render({ preserveScroll: true });
                loadPublish();
                return;
            }
            if (/^color[RGB](Num)?$/.test(t.id) || t.id === "colorHex") {
                if (syncColorEditor(t.id)) { scheduleEssentialColorLive(); scheduleColorPageLive(); }
            }
        });
        var view = $("#view");
        if (view) view.addEventListener("scroll", hideTip, { passive: true });
    }

    /* ---------------- Polling ---------------- */
    function pollOnce() {
        if (!App.booted || App.fatal) return Promise.resolve();
        if (App.busy > 0 || App.modal || App.menu || drag || pendingDrag || App.inlineEditing) return Promise.resolve();
        var active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return Promise.resolve();
        if (App.page === "publish") return Promise.resolve();
        return evalHost("SI_poll()", 9000).then(function (raw) {
            var p = parseHost(raw, "poll");
            App.pollFailures = 0;
            if (App.connection !== "ok") updateConnectionFromState();
            var selected = p.selectedMaster, st = App.state || {};
            var selectedEss = p.selectedEssential;
            if (selected && selected.id) {
                var currentId = st.controller ? String(st.controller.id) : "";
                var loadedController = !!(st.controller && !st.essential && String(st.controller.id) === String(selected.id));
                var token = String(p.comp ? p.comp.id : "") + "|" + String(selected.id);
                if (!App.lock && !loadedController && App.autoLoadTried !== token) {
                    App.autoLoadTried = token;
                    return switchController(selected.id);
                }
            } else if (!selected && App.autoLoadTried) {
                App.autoLoadTried = null;
            }
            if (selectedEss && selectedEss.layerId !== undefined && selectedEss.layerId !== null) {
                var essCompId = p.comp ? p.comp.id : "";
                var essLayerKey = String(selectedEss.layerId);
                var loadedEssential = !!(st.essential && st.comp && String(st.comp.id) === String(essCompId) && String(st.essential.layerId) === essLayerKey);
                var essToken = String(essCompId) + "|ess|" + essLayerKey;
                if (!App.lock && !loadedEssential && App.autoEssentialTried !== essToken) {
                    App.autoEssentialTried = essToken;
                    return autoLoadEssentialSelection(essCompId, selectedEss.layerId);
                }
                if (loadedEssential && App.autoEssentialTried) App.autoEssentialTried = null;
            } else if (App.autoEssentialTried) {
                App.autoEssentialTried = null;
            }
            if (p.signature !== App.lastSig) {
                App.lastSig = p.signature;
                return refreshState({ preserveScroll: true, quiet: true });
            }
        }).catch(function () {
            App.pollFailures = (App.pollFailures || 0) + 1;
            if (App.pollFailures >= 3) setConnection("bad", "No response", "After Effects is not responding.");
        });
    }
    function startPolling() {
        if (App.pollTimer) clearInterval(App.pollTimer);
        App.pollTimer = setInterval(pollOnce, 1200);
    }

    /* ---------------- Startup ---------------- */
    function init() {
        renderChrome();
        bindEvents();
        boot();
    }

    init();
})();
