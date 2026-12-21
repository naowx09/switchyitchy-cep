/*
 * SWITCHYITCHY 3.4.16 - CEP host
 * ExtendScript bridge for the SwitchyItchy panel.
 *
 * Metadata, expression headers, registry formats, controller identity,
 * item indexing and Essential Graphics keys are compatible with 2.9.1.
 * Do not rename those contracts without a migration path.
 */
var SI_HOST = (function () {
    "use strict";

    var VERSION = "3.4.16";
    var COMPAT = "2.9.1";
    var BUILD_ID = "3.4.16_cep_45";
    var TOOL_NAME = "SwitchyItchy";

    var CONTROLLER_PREFIX = "MCT_CONTROLLER_V1=";
    var CONTROLLER_OWNERSHIP_PREFIX = "MCT_CONTROLLER_OWNERSHIP_V1=";
    var CONTROLLER_SOURCE_PREFIX = "MCT_CONTROLLER_SOURCE_V1=";
    var ESSENTIAL_REGISTRY_PREFIX = "MCT_ESSENTIAL_REGISTRY_V1=";
    var REGISTRY_PREFIX = "MCT_REGISTRY_V1=";
    var COLOUR_REGISTRY_PREFIX = "MCT_COLOUR_REGISTRY_V1=";

    var CURRENT_ID = null;
    var LAST_TARGET_ID = null;
    var ESSENTIAL_COMP_ID = null;
    var ESSENTIAL_LAYER_ID = null;
    var LOCK = null;
    var LAST_FOLLOWED_COMP_ID = null;

    /* ============================================================
       JSON (native when available, compact fallback otherwise)
       ============================================================ */

    function jsonEscape(s) {
        s = String(s);
        var out = "", i, c, code;
        for (i = 0; i < s.length; i++) {
            c = s.charAt(i);
            code = s.charCodeAt(i);
            if (c === '"') out += '\\"';
            else if (c === "\\") out += "\\\\";
            else if (c === "\b") out += "\\b";
            else if (c === "\f") out += "\\f";
            else if (c === "\n") out += "\\n";
            else if (c === "\r") out += "\\r";
            else if (c === "\t") out += "\\t";
            else if (code < 32) out += "\\u" + ("0000" + code.toString(16)).slice(-4);
            else out += c;
        }
        return out;
    }

    function jsonStringify(value) {
        var t = typeof value;
        if (value === null || value === undefined) return "null";
        if (t === "string") return '"' + jsonEscape(value) + '"';
        if (t === "number") return isFinite(value) ? String(value) : "null";
        if (t === "boolean") return value ? "true" : "false";
        if (t === "object") {
            var parts = [], i, k, item;
            if (value instanceof Array) {
                for (i = 0; i < value.length; i++) parts.push(jsonStringify(value[i]));
                return "[" + parts.join(",") + "]";
            }
            for (k in value) {
                if (!Object.prototype.hasOwnProperty.call(value, k)) continue;
                item = value[k];
                if (typeof item === "function" || item === undefined) continue;
                parts.push('"' + jsonEscape(k) + '":' + jsonStringify(item));
            }
            return "{" + parts.join(",") + "}";
        }
        return "null";
    }

    function jsonParse(text) {
        var s = String(text), i = 0, len = s.length;

        function fail(msg) { throw new Error("JSON parse error: " + msg + " at " + i); }
        function ws() {
            while (i < len) {
                var c = s.charAt(i);
                if (c === " " || c === "\n" || c === "\r" || c === "\t") i++;
                else break;
            }
        }
        function parseString() {
            if (s.charAt(i) !== '"') fail("expected string");
            i++;
            var out = "", c, hex;
            while (i < len) {
                c = s.charAt(i++);
                if (c === '"') return out;
                if (c === "\\") {
                    if (i >= len) fail("bad escape");
                    c = s.charAt(i++);
                    if (c === '"') out += '"';
                    else if (c === "\\") out += "\\";
                    else if (c === "/") out += "/";
                    else if (c === "b") out += "\b";
                    else if (c === "f") out += "\f";
                    else if (c === "n") out += "\n";
                    else if (c === "r") out += "\r";
                    else if (c === "t") out += "\t";
                    else if (c === "u") {
                        hex = s.substr(i, 4);
                        i += 4;
                        if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("bad unicode escape");
                        out += String.fromCharCode(parseInt(hex, 16));
                    } else fail("bad escape");
                } else out += c;
            }
            fail("unterminated string");
        }
        function parseNumber() {
            var start = i, c;
            if (s.charAt(i) === "-") i++;
            while (i < len && (c = s.charAt(i)) >= "0" && c <= "9") i++;
            if (s.charAt(i) === ".") { i++; while (i < len && (c = s.charAt(i)) >= "0" && c <= "9") i++; }
            if (s.charAt(i) === "e" || s.charAt(i) === "E") {
                i++;
                if (s.charAt(i) === "+" || s.charAt(i) === "-") i++;
                while (i < len && (c = s.charAt(i)) >= "0" && c <= "9") i++;
            }
            var raw = s.substring(start, i);
            if (!raw || raw === "-") fail("bad number");
            return Number(raw);
        }
        function parseValue() {
            ws();
            var c = s.charAt(i);
            if (c === '"') return parseString();
            if (c === "{") return parseObject();
            if (c === "[") return parseArray();
            if (c === "-" || (c >= "0" && c <= "9")) return parseNumber();
            if (s.substr(i, 4) === "true") { i += 4; return true; }
            if (s.substr(i, 5) === "false") { i += 5; return false; }
            if (s.substr(i, 4) === "null") { i += 4; return null; }
            fail("unexpected token");
        }
        function parseObject() {
            var out = {}, key, val;
            i++;
            ws();
            if (s.charAt(i) === "}") { i++; return out; }
            while (i < len) {
                ws();
                key = parseString();
                ws();
                if (s.charAt(i) !== ":") fail("expected colon");
                i++;
                val = parseValue();
                out[key] = val;
                ws();
                if (s.charAt(i) === "}") { i++; return out; }
                if (s.charAt(i) !== ",") fail("expected comma");
                i++;
            }
            fail("unterminated object");
        }
        function parseArray() {
            var out = [];
            i++;
            ws();
            if (s.charAt(i) === "]") { i++; return out; }
            while (i < len) {
                out.push(parseValue());
                ws();
                if (s.charAt(i) === "]") { i++; return out; }
                if (s.charAt(i) !== ",") fail("expected comma");
                i++;
            }
            fail("unterminated array");
        }

        var result = parseValue();
        ws();
        if (i !== len) fail("trailing characters");
        return result;
    }

    var JSONX = (typeof JSON !== "undefined" && JSON && JSON.stringify && JSON.parse)
        ? JSON
        : { stringify: jsonStringify, parse: jsonParse };

    /* ============================================================
       Core utilities
       ============================================================ */

    function trimText(s) { return String(s === null || s === undefined ? "" : s).replace(/^\s+|\s+$/g, ""); }
    function activeComp() {
        var x = app.project ? app.project.activeItem : null;
        return (x && x instanceof CompItem) ? x : null;
    }

    // Session-only panel pin. While locked, the panel keeps targeting its
    // locked composition even when the After Effects active comp changes.
    function lockedComp() {
        if (!LOCK) return null;
        var comp = null;
        try { comp = compById(LOCK.compId); } catch (ignoreComp) { comp = null; }
        if (!comp) { LOCK = null; return null; }
        if (LOCK.kind === "controller") {
            var ctl = findControllerById(comp, LOCK.id);
            if (!ctl) { LOCK = null; return null; }
            CURRENT_ID = controllerId(ctl);
            return comp;
        }
        if (LOCK.kind === "essential") {
            var layer = findLayerById(comp, LOCK.layerId);
            if (!layer || !layerHasOverrideGroup(layer) || !essentialControlsForLayer(comp, layer).length) { LOCK = null; return null; }
            ESSENTIAL_COMP_ID = comp.id;
            ESSENTIAL_LAYER_ID = layer.id;
            return comp;
        }
        LOCK = null;
        return null;
    }
    function sessionComp() {
        var locked = lockedComp();
        return locked || activeComp();
    }
    function countEssentialPrecomps(comp) {
        if (!comp) return 0;
        var count = 0;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = null;
            try { layer = comp.layer(i); } catch (ignoreLayer) { layer = null; }
            if (!layer || isController(layer)) continue;
            if (!layerHasOverrideGroup(layer)) continue;
            if (essentialControlsForLayer(comp, layer).length) count++;
        }
        return count;
    }
    function compHasEssentialPrecomps(comp) { return countEssentialPrecomps(comp) > 0; }
    function markFollowedComp(comp) {
        LAST_FOLLOWED_COMP_ID = comp ? String(comp.id) : "";
    }
    function syncFollowedComp(comp) {
        var id = comp ? String(comp.id) : "";
        if (id === LAST_FOLLOWED_COMP_ID) return;
        LAST_FOLLOWED_COMP_ID = id;
        CURRENT_ID = null;
        ESSENTIAL_COMP_ID = null;
        ESSENTIAL_LAYER_ID = null;
    }
    // When unlocked, following a new active composition clears the previous
    // composition's loaded target so the new composition can auto-load its
    // single loadable or show the picker again. While locked, the pinned comp
    // stays followed.
    function followedComp() {
        var lc = lockedComp();
        if (lc) { LAST_FOLLOWED_COMP_ID = String(lc.id); return lc; }
        var comp = activeComp();
        syncFollowedComp(comp);
        return comp;
    }
    function lockIsPinnedElsewhere() {
        if (!LOCK) return false;
        var locked = lockedComp();
        if (!locked) return false;
        var active = activeComp();
        return !active || String(active.id) !== String(locked.id);
    }
    function requireAuthoringContext() {
        if (!lockIsPinnedElsewhere()) return;
        var locked = lockedComp();
        throw new Error("The panel is locked to “" + (locked ? locked.name : "another composition") + "”. Open that composition or unlock the panel to edit its rig.");
    }
    function focusCompInViewer(comp) {
        if (!comp) return;
        try { if (app.project.activeItem !== comp) comp.openInViewer(); } catch (ignoreFocus) {}
    }
    function restoreActiveItem(previous, fallbackComp) {
        try {
            if (previous && previous instanceof CompItem) {
                if (app.project.activeItem !== previous) previous.openInViewer();
            } else if (fallbackComp && app.project.activeItem !== fallbackComp) {
                fallbackComp.openInViewer();
            }
        } catch (ignoreRestoreActive) {}
    }
    function esc(s) {
        return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "\\r").replace(/\n/g, "\\n");
    }
    function unescapeExpressionText(s) {
        return String(s).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }
    function safeLabel(s) { s = trimText(s).replace(/\|/g, "-"); return s || "Unnamed Item"; }
    function enc(s) { return encodeURIComponent(String(s)); }
    function dec(s) { try { return decodeURIComponent(String(s)); } catch (e) { return String(s); } }
    function regIndex(reg, n) {
        for (var i = 0; i < reg.length; i++) if (reg[i].name === n) return i;
        return -1;
    }
    function hasItem(list, value) {
        for (var i = 0; i < list.length; i++) if (list[i] === value) return true;
        return false;
    }
    function pushUnique(list, value) { if (!hasItem(list, value)) list.push(value); }
    function errText(err) { return String(err && err.message ? err.message : err).replace(/^Error:\s*/, ""); }
    function layerId(layer) { try { return layer.id; } catch (e) { return null; } }
    function layerName(layer) { try { return String(layer.name); } catch (e) { return "(layer)"; } }
    function compLabel(comp) { try { return String(comp.name); } catch (e) { return "(composition)"; } }

    function SI_ok(data) {
        var out = data || {};
        out.ok = true;
        return out;
    }
    function SI_error(err) {
        return { ok: false, error: errText(err) };
    }
    function SI_confirm(message, label) {
        return { ok: false, code: "CONFIRM", message: message, confirmLabel: label || "Continue" };
    }

    /* ============================================================
       Controller metadata
       ============================================================ */

    function controllerId(layer) {
        var c = layer ? layer.comment || "" : "", p = c.indexOf(CONTROLLER_PREFIX);
        if (p < 0) return null;
        var x = c.substring(p + CONTROLLER_PREFIX.length), e = x.indexOf("\n");
        return e < 0 ? x : x.substring(0, e);
    }
    function controllerOwnership(layer) {
        var c = layer ? layer.comment || "" : "", p = c.indexOf(CONTROLLER_OWNERSHIP_PREFIX);
        if (p < 0) return controllerSourceId(layer) !== null ? "MCT" : "USER";
        var x = c.substring(p + CONTROLLER_OWNERSHIP_PREFIX.length), e = x.indexOf("\n");
        x = e < 0 ? x : x.substring(0, e);
        return x === "USER" ? "USER" : "MCT";
    }
    function setControllerOwnership(layer, ownership) {
        var c = layer.comment || "", p = c.indexOf(CONTROLLER_OWNERSHIP_PREFIX);
        if (p >= 0) {
            var e = c.indexOf("\n", p);
            c = e >= 0 ? c.substring(0, p) + c.substring(e + 1) : c.substring(0, p);
        }
        c = trimText(c);
        layer.comment = CONTROLLER_OWNERSHIP_PREFIX + (ownership === "USER" ? "USER" : "MCT") + (c ? "\n" + c : "");
    }
    function controllerSourceId(layer) {
        var c = layer ? layer.comment || "" : "", p = c.indexOf(CONTROLLER_SOURCE_PREFIX);
        if (p < 0) return null;
        var x = c.substring(p + CONTROLLER_SOURCE_PREFIX.length), e = x.indexOf("\n");
        x = e < 0 ? x : x.substring(0, e);
        var n = parseInt(x, 10);
        return isNaN(n) ? null : n;
    }
    function setControllerSourceId(layer, sourceId) {
        var c = layer.comment || "", p = c.indexOf(CONTROLLER_SOURCE_PREFIX);
        if (p >= 0) {
            var e = c.indexOf("\n", p);
            c = e >= 0 ? c.substring(0, p) + c.substring(e + 1) : c.substring(0, p);
        }
        c = trimText(c);
        layer.comment = CONTROLLER_SOURCE_PREFIX + String(sourceId) + (c ? "\n" + c : "");
    }
    function findProjectItemById(id) {
        if (id === null || id === undefined) return null;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            try { if (item && String(item.id) === String(id)) return item; } catch (ignore) {}
        }
        return null;
    }
    function projectItemIsUsed(source) {
        if (!source) return false;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof CompItem)) continue;
            for (var j = 1; j <= item.numLayers; j++) {
                try { if (item.layer(j).source === source) return true; } catch (ignore) {}
            }
        }
        return false;
    }
    function removeMetadataLine(layer, prefix) {
        var c = layer.comment || "", p = c.indexOf(prefix);
        if (p < 0) return;
        var e = c.indexOf("\n", p);
        c = e >= 0 ? c.substring(0, p) + c.substring(e + 1) : c.substring(0, p);
        layer.comment = trimText(c);
    }
    function removeMetadataBlock(layer, prefix, endMarker) {
        var c = layer.comment || "", p = c.indexOf(prefix);
        if (p < 0) return;
        var e = c.indexOf(endMarker, p);
        if (e >= 0) e += endMarker.length; else e = c.length;
        c = c.substring(0, p) + c.substring(e);
        layer.comment = trimText(c);
    }
    function clearMctControllerMetadata(layer) {
        removeMetadataBlock(layer, ESSENTIAL_REGISTRY_PREFIX, "\nMCT_ESSENTIAL_END");
        removeMetadataBlock(layer, COLOUR_REGISTRY_PREFIX, "\nMCT_COLOUR_END");
        removeMetadataBlock(layer, REGISTRY_PREFIX, "\nMCT_END");
        removeMetadataLine(layer, CONTROLLER_SOURCE_PREFIX);
        removeMetadataLine(layer, CONTROLLER_OWNERSHIP_PREFIX);
        removeMetadataLine(layer, CONTROLLER_PREFIX);
    }
    function isController(layer) { return !!controllerId(layer); }
    function newControllerId() {
        return "mct_" + (new Date().getTime()) + "_" + Math.floor(Math.random() * 1000000);
    }
    function tagController(layer, id) {
        var c = layer.comment || "", p = c.indexOf(CONTROLLER_PREFIX);
        if (p >= 0) {
            var e = c.indexOf("\n", p);
            c = e >= 0 ? c.substring(0, p) + c.substring(e + 1) : c.substring(0, p);
        }
        c = trimText(c);
        layer.comment = CONTROLLER_PREFIX + (id || newControllerId()) + (c ? "\n" + c : "");
    }
    function controllerLayers(comp) {
        var out = [];
        if (!comp) return out;
        for (var i = 1; i <= comp.numLayers; i++) {
            try { if (isController(comp.layer(i))) out.push(comp.layer(i)); } catch (ignore) {}
        }
        return out;
    }
    function findController(comp, n) {
        var list = controllerLayers(comp);
        for (var i = 0; i < list.length; i++) if (list[i].name === n) return list[i];
        return null;
    }
    function findControllerById(comp, id) {
        var list = controllerLayers(comp);
        for (var i = 0; i < list.length; i++) if (controllerId(list[i]) === id) return list[i];
        return null;
    }
    function findLayerByName(comp, n) {
        for (var i = 1; i <= comp.numLayers; i++) if (comp.layer(i).name === n) return comp.layer(i);
        return null;
    }
    function findEffect(layer, n) {
        var fx = layer.property("ADBE Effect Parade");
        if (!fx) return null;
        for (var i = 1; i <= fx.numProperties; i++) {
            var e = fx.property(i);
            if (e && e.name === n) return e;
        }
        return null;
    }
    function friendlySuggestion(comp) {
        var names = ["Steve", "Alex", "Nitwit", "Enderman", "Piglin", "Creeper"], prefix = "MCTRL_", used = {}, i, candidate;
        for (i = 1; i <= comp.numLayers; i++) used[comp.layer(i).name.toLowerCase()] = true;
        for (i = 0; i < names.length; i++) {
            candidate = prefix + names[i];
            if (!used[candidate.toLowerCase()]) return candidate;
        }
        var n = 7;
        while (used[(prefix + "Villager " + n).toLowerCase()]) n++;
        return prefix + "Villager " + n;
    }
    function createCharacterController(comp, name) {
        name = trimText(name);
        if (!name) throw new Error("Enter a Control name.");
        if (findLayerByName(comp, name)) throw new Error('A layer named "' + name + '" already exists in this composition.');
        var l = comp.layers.addNull(comp.duration), source = l.source;
        if (!source) throw new Error("After Effects did not create a source for the Control Null.");
        l.name = name;
        l.label = 10;
        l.guideLayer = true;
        l.moveToBeginning();
        tagController(l);
        setControllerOwnership(l, "MCT");
        setControllerSourceId(l, source.id);
        return findController(comp, name);
    }
    function canAdoptControlLayer(layer) {
        if (!layer || isController(layer)) return false;
        try { var fx = layer.property("ADBE Effect Parade"); return !!fx; } catch (e) { return false; }
    }
    function adoptControlLayer(comp, layer) {
        if (!comp || !layer) throw new Error("Select one supported layer first.");
        if (isController(layer)) throw new Error("That layer is already a SwitchyItchy Master Control.");
        if (!canAdoptControlLayer(layer)) throw new Error("The selected layer cannot host Effect Controls.");
        var id = newControllerId();
        tagController(layer, id);
        setControllerOwnership(layer, "USER");
        return layer;
    }
    function repairSelectedMasterControl(comp, layer) {
        if (!comp || !layer) throw new Error("Select one supported controller layer first.");
        if (!canAdoptControlLayer(layer)) throw new Error("The selected layer cannot host Effect Controls.");
        var hadController = isController(layer),
            hadSwitch = String(layer.comment || "").indexOf(REGISTRY_PREFIX) >= 0,
            hadColour = String(layer.comment || "").indexOf(COLOUR_REGISTRY_PREFIX) >= 0,
            hadEssential = String(layer.comment || "").indexOf(ESSENTIAL_REGISTRY_PREFIX) >= 0;
        if (!hadController) tagController(layer, newControllerId());
        setControllerOwnership(layer, "USER");
        return { layer: layer, identityRestored: !hadController, hadSwitch: hadSwitch, hadColour: hadColour, hadEssential: hadEssential };
    }

    /* ============================================================
       Registries
       ============================================================ */

    function readRegistry(controller) {
        var reg = [], c = controller.comment || "", p = c.indexOf(REGISTRY_PREFIX);
        if (p < 0) return reg;
        var data = c.substring(p + REGISTRY_PREFIX.length), end = data.indexOf("\nMCT_END");
        if (end >= 0) data = data.substring(0, end);
        if (!data) return reg;
        var lines = data.split("\n");
        for (var i = 0; i < lines.length; i++) {
            if (!lines[i]) continue;
            var a = lines[i].split("|");
            if (a.length < 3) continue;
            var type = "dropdown", noneAt = 1, labelsAt = 2;
            if (a.length >= 4 && (a[1] === "dropdown" || a[1] === "slider")) {
                type = a[1]; noneAt = 2; labelsAt = 3;
            }
            var raw = a[labelsAt] ? a[labelsAt].split(",") : [], labels = [];
            for (var j = 0; j < raw.length; j++) labels.push(dec(raw[j]));
            var legacyNone = a[noneAt] === "1";
            if (legacyNone) labels.unshift("None");
            reg.push({
                name: dec(a[0]),
                type: type,
                includeNone: false,
                labels: labels,
                effectIndex: (a.length > labelsAt + 1 ? parseInt(a[labelsAt + 1], 10) : null)
            });
        }
        return reg;
    }
    function writeRegistry(controller, reg) {
        var lines = [];
        for (var i = 0; i < reg.length; i++) {
            var ls = [];
            for (var j = 0; j < reg[i].labels.length; j++) ls.push(enc(reg[i].labels[j]));
            lines.push(enc(reg[i].name) + "|" + (reg[i].type || "dropdown") + "|0|" + ls.join(",") + "|" +
                (reg[i].effectIndex === null || reg[i].effectIndex === undefined ? "" : reg[i].effectIndex));
        }
        var c = controller.comment || "", start = c.indexOf(REGISTRY_PREFIX);
        if (start >= 0) {
            var end = c.indexOf("\nMCT_END", start);
            if (end >= 0) end += "\nMCT_END".length; else end = c.length;
            c = c.substring(0, start) + c.substring(end);
        }
        c = trimText(c);
        var block = REGISTRY_PREFIX + lines.join("\n") + "\nMCT_END";
        controller.comment = c ? block + "\n" + c : block;
    }
    function readColourRegistry(controller) {
        var names = [], c = controller.comment || "", p = c.indexOf(COLOUR_REGISTRY_PREFIX);
        if (p < 0) return names;
        var data = c.substring(p + COLOUR_REGISTRY_PREFIX.length), end = data.indexOf("\nMCT_COLOUR_END");
        if (end >= 0) data = data.substring(0, end);
        if (!data) return names;
        var raw = data.split(",");
        for (var i = 0; i < raw.length; i++) if (raw[i]) names.push(dec(raw[i]));
        return names;
    }
    function writeColourRegistry(controller, names) {
        var c = controller.comment || "", start = c.indexOf(COLOUR_REGISTRY_PREFIX);
        if (start >= 0) {
            var end = c.indexOf("\nMCT_COLOUR_END", start);
            if (end >= 0) end += "\nMCT_COLOUR_END".length; else end = c.length;
            c = c.substring(0, start) + c.substring(end);
        }
        c = trimText(c);
        var encoded = [];
        for (var i = 0; i < names.length; i++) encoded.push(enc(names[i]));
        var block = COLOUR_REGISTRY_PREFIX + encoded.join(",") + "\nMCT_COLOUR_END";
        controller.comment = c ? block + "\n" + c : block;
    }
    function colourRegistryIndex(names, name) {
        for (var i = 0; i < names.length; i++) if (names[i] === name) return i;
        return -1;
    }
    function registerColourControls(controller, names) {
        var reg = readColourRegistry(controller);
        for (var i = 0; i < names.length; i++) if (colourRegistryIndex(reg, names[i]) < 0) reg.push(names[i]);
        writeColourRegistry(controller, reg);
    }
    function readEssentialRegistry(controller) {
        var names = [], c = controller.comment || "", p = c.indexOf(ESSENTIAL_REGISTRY_PREFIX);
        if (p < 0) return names;
        var data = c.substring(p + ESSENTIAL_REGISTRY_PREFIX.length), end = data.indexOf("\nMCT_ESSENTIAL_END");
        if (end >= 0) data = data.substring(0, end);
        if (!data) return names;
        var raw = data.split(",");
        for (var i = 0; i < raw.length; i++) if (raw[i]) names.push(dec(raw[i]));
        return names;
    }
    function writeEssentialRegistry(controller, names) {
        var c = controller.comment || "", start = c.indexOf(ESSENTIAL_REGISTRY_PREFIX);
        if (start >= 0) {
            var end = c.indexOf("\nMCT_ESSENTIAL_END", start);
            if (end >= 0) end += "\nMCT_ESSENTIAL_END".length; else end = c.length;
            c = c.substring(0, start) + c.substring(end);
        }
        c = trimText(c);
        var encoded = [];
        for (var i = 0; i < names.length; i++) encoded.push(enc(names[i]));
        var block = ESSENTIAL_REGISTRY_PREFIX + encoded.join(",") + "\nMCT_ESSENTIAL_END";
        controller.comment = c ? block + "\n" + c : block;
    }
    function essentialKey(entry) { return entry.key || (entry.kind + ":" + entry.name); }
    function essentialRegistryHas(controller, entry) {
        var reg = readEssentialRegistry(controller), key = essentialKey(entry);
        for (var i = 0; i < reg.length; i++) if (reg[i] === key) return true;
        return false;
    }
    function markEssential(controller, entry) {
        var reg = readEssentialRegistry(controller), key = essentialKey(entry);
        for (var i = 0; i < reg.length; i++) if (reg[i] === key) return;
        reg.push(key);
        writeEssentialRegistry(controller, reg);
    }
    function unmarkEssential(controller, entry) {
        var reg = readEssentialRegistry(controller), key = essentialKey(entry), out = [];
        for (var i = 0; i < reg.length; i++) if (reg[i] !== key) out.push(reg[i]);
        if (out.length !== reg.length) writeEssentialRegistry(controller, out);
    }
    function removeEssentialKeys(controller, keys) {
        var reg = readEssentialRegistry(controller), out = [], changed = false;
        for (var i = 0; i < reg.length; i++) {
            var remove = false;
            for (var j = 0; j < keys.length; j++) if (reg[i] === keys[j]) { remove = true; break; }
            if (remove) changed = true; else out.push(reg[i]);
        }
        if (changed) writeEssentialRegistry(controller, out);
    }
    function replaceEssentialKey(controller, oldKeys, newKey) {
        var reg = readEssentialRegistry(controller), out = [], changed = false, i, j;
        for (i = 0; i < reg.length; i++) {
            var keep = true;
            for (j = 0; j < oldKeys.length; j++) if (reg[i] === oldKeys[j]) { keep = false; changed = true; break; }
            if (keep) out.push(reg[i]);
        }
        var has = false;
        for (i = 0; i < out.length; i++) if (out[i] === newKey) has = true;
        if (changed && !has) out.push(newKey);
        if (changed) writeEssentialRegistry(controller, out);
    }

    /* ============================================================
       Switch and color primitives
       ============================================================ */

    function setDropdown(controller, name, items) {
        var parade = controller.property("ADBE Effect Parade"), effect = findEffect(controller, name);
        if (!effect) throw new Error('Could not find dropdown "' + name + '".');
        var idx = effect.propertyIndex, menu = effect.property(1);
        if (!menu || !menu.isDropdownEffect || typeof menu.setPropertyParameters !== "function") {
            throw new Error("This After Effects version does not expose editable dropdown items to scripts.");
        }
        menu.setPropertyParameters(items);
        parade = controller.property("ADBE Effect Parade");
        var fresh = parade.property(idx);
        if (!fresh) throw new Error("After Effects refreshed the dropdown but it could not be reacquired.");
        fresh.name = name;
        return fresh;
    }
    function createDropdown(controller, name, items) {
        var fx = controller.property("ADBE Effect Parade");
        if (findEffect(controller, name)) throw new Error('A control named "' + name + '" already exists.');
        var e = fx.addProperty("ADBE Dropdown Control");
        e.name = name;
        return setDropdown(controller, name, items);
    }
    function createSlider(controller, name, minimum, maximum) {
        var fx = controller.property("ADBE Effect Parade");
        if (findEffect(controller, name)) throw new Error('A control named "' + name + '" already exists.');
        var e = fx.addProperty("ADBE Slider Control");
        e.name = name;
        var slider = e.property(1);
        slider.setValue(minimum);
        return e;
    }
    function sliderRange(entry) { return { minimum: 0, maximum: Math.max(0, entry.labels.length - 1) }; }
    function stateWantedValue(entry, labelIndex) {
        return ((entry.type || "dropdown") === "slider") ? labelIndex : labelIndex + 1;
    }
    function controlExpression(controllerName, controlName, index, type, minimum, maximum) {
        var prop = type === "slider" ? "Slider" : "Menu";
        var lines = [
            "// MINI CHARACTER TOOLKIT",
            'var ctl = thisComp.layer("' + esc(controllerName) + '");',
            'var choice = ctl.effect("' + esc(controlName) + '")("' + prop + '");'
        ];
        if (type === "slider") lines.push("choice = Math.max(" + minimum + ", Math.min(" + maximum + ", Math.round(choice)));");
        lines.push("choice == " + index + " ? 100 : 0;");
        return lines.join("\n");
    }
    function colorExpression(controllerName, controlName) {
        return [
            "// MINI CHARACTER TOOLKIT COLOR",
            'thisComp.layer("' + esc(controllerName) + '").effect("' + esc(controlName) + '")("Color");'
        ].join("\n");
    }
    function updateSliderExpressions(comp, controllerName, controlName, minimum, maximum) {
        for (var i = 1; i <= comp.numLayers; i++) {
            var o = comp.layer(i).property("ADBE Transform Group").property("ADBE Opacity");
            if (o && o.expression && o.expression.indexOf("// MINI CHARACTER TOOLKIT") === 0 &&
                o.expression.indexOf('effect("' + esc(controlName) + '")') >= 0) {
                var valueMatch = o.expression.match(/choice == (\d+)/);
                if (valueMatch) o.expression = controlExpression(controllerName, controlName, parseInt(valueMatch[1], 10), "slider", minimum, maximum);
            }
        }
    }
    function canAssign(layer) {
        var o = layer.property("ADBE Transform Group").property("ADBE Opacity");
        if (!o) return { ok: false, reason: "has no Opacity property" };
        if (!o.canSetExpression) return { ok: false, reason: "does not allow an Opacity expression" };
        if (o.expressionEnabled || trimText(o.expression || "") !== "") return { ok: false, reason: "already has an Opacity expression" };
        return { ok: true, opacity: o };
    }
    function assign(layer, controllerName, controlName, index, type, minimum, maximum) {
        var q = canAssign(layer);
        if (!q.ok) return q;
        q.opacity.expression = controlExpression(controllerName, controlName, index, type || "dropdown",
            minimum === undefined ? 1 : minimum, maximum === undefined ? 9999 : maximum);
        q.opacity.expressionEnabled = true;
        return { ok: true };
    }
    function createColorControl(controller, name, colorValue) {
        var fx = controller.property("ADBE Effect Parade");
        if (findEffect(controller, name)) throw new Error('A control named "' + name + '" already exists.');
        var e = fx.addProperty("ADBE Color Control");
        e.name = name;
        e.property(1).setValue(colorValue);
        return e;
    }
    function isColorProperty(p) { return p && p.propertyValueType === PropertyValueType.COLOR && p.canSetExpression; }
    function pushUniqueProperty(out, p) {
        if (!p) return;
        var key = propertyKey(p);
        for (var i = 0; i < out.length; i++) {
            if (out[i] === p) return;
            if (key && propertyKey(out[i]) === key) return;
        }
        out.push(p);
    }
    function isPropertyEnabled(p) {
        try { if (p.enabled !== undefined && p.enabled === false) return false; } catch (e) {}
        try { if (p.active !== undefined && p.active === false) return false; } catch (e2) {}
        return true;
    }
    function hasDisabledShapeAncestor(p) {
        var current = p;
        while (current) {
            if (!isPropertyEnabled(current)) return true;
            try { current = current.parentProperty; } catch (e) { current = null; }
        }
        return false;
    }
    function collectSelectedColourTargets(p, out) {
        if (!p || hasDisabledShapeAncestor(p)) return;
        if (isColorProperty(p)) { pushUniqueProperty(out, p); return; }
        if (p.matchName === "ADBE Vector Graphic - Fill" || p.matchName === "ADBE Vector Graphic - Stroke") {
            if (!isPropertyEnabled(p)) return;
            var direct = p.property(p.matchName === "ADBE Vector Graphic - Fill" ? "ADBE Vector Fill Color" : "ADBE Vector Stroke Color");
            if (isColorProperty(direct) && !hasDisabledShapeAncestor(direct)) pushUniqueProperty(out, direct);
            return;
        }
        if (p.numProperties !== undefined && p.numProperties > 0) {
            for (var i = 1; i <= p.numProperties; i++) collectSelectedColourTargets(p.property(i), out);
        }
    }
    function captureSelectedColourTargets(comp) {
        var out = [], layers = comp.selectedLayers || [], i, j, props;
        for (i = 0; i < layers.length; i++) {
            props = layers[i].selectedProperties || [];
            for (j = 0; j < props.length; j++) collectSelectedColourTargets(props[j], out);
        }
        return out;
    }
    function captureSelectedShapeLayers(comp) {
        var out = [], layers = comp.selectedLayers || [];
        for (var i = 0; i < layers.length; i++) if (layers[i] instanceof ShapeLayer) out.push(layers[i]);
        return out;
    }
    function collectSolidColors(group, out) {
        if (!group || group.numProperties === undefined || hasDisabledShapeAncestor(group)) return;
        for (var i = 1; i <= group.numProperties; i++) {
            var p = group.property(i);
            if (!p || hasDisabledShapeAncestor(p)) continue;
            if (isColorProperty(p) && (p.matchName === "ADBE Vector Fill Color" || p.matchName === "ADBE Vector Stroke Color")) {
                pushUniqueProperty(out, p);
            }
            if (p.numProperties !== undefined && p.numProperties > 0) collectSolidColors(p, out);
        }
    }
    function colorKey(v) {
        return [
            Math.round(v[0] * 100000),
            Math.round(v[1] * 100000),
            Math.round(v[2] * 100000),
            Math.round((v.length > 3 ? v[3] : 1) * 100000)
        ].join(":");
    }
    function nextControlName(controller, base, index, total) {
        var n = total === 1 ? base : base + " " + index, k = 2, c = n;
        while (findEffect(controller, c)) { c = n + " " + k; k++; }
        return c;
    }
    function attachColorProperty(p, controllerName, controlName) {
        if (p.expressionEnabled || trimText(p.expression || "") !== "") return false;
        p.expression = colorExpression(controllerName, controlName);
        p.expressionEnabled = true;
        return true;
    }
    function walkProperties(group, callback) {
        if (!group || group.numProperties === undefined) return;
        for (var i = 1; i <= group.numProperties; i++) {
            var p = group.property(i);
            if (!p) continue;
            callback(p);
            if (p.numProperties !== undefined && p.numProperties > 0) walkProperties(p, callback);
        }
    }
    function walkPropertiesWithPath(group, path, names, callback) {
        if (!group || group.numProperties === undefined) return;
        for (var i = 1; i <= group.numProperties; i++) {
            var p = group.property(i);
            if (!p) continue;
            var nextPath = path.concat([i]), pname = "";
            try { pname = String(p.name || ""); } catch (ignoreName) {}
            var nextNames = names.concat([pname]);
            callback(p, nextPath);
            if (p.numProperties !== undefined && p.numProperties > 0) {
                walkPropertiesWithPath(p, nextPath, nextNames, callback);
            }
        }
    }
    function linkedColourProperties(comp, controlName) {
        var out = [], needle = 'effect("' + esc(controlName) + '")';
        for (var i = 1; i <= comp.numLayers; i++) {
            walkProperties(comp.layer(i), function (p) {
                try {
                    if (p.canSetExpression && p.expression && p.expression.indexOf("// MINI CHARACTER TOOLKIT COLOR") === 0 &&
                        p.expression.indexOf(needle) >= 0) out.push(p);
                } catch (e) {}
            });
        }
        return out;
    }
    function toolkitSwitchProperties(comp, controllerName, controlName) {
        var out = [], layerNeedle = 'thisComp.layer("' + esc(controllerName) + '")',
            effectNeedle = 'effect("' + esc(controlName) + '")';
        for (var i = 1; i <= comp.numLayers; i++) {
            var o = comp.layer(i).property("ADBE Transform Group").property("ADBE Opacity");
            if (o && o.canSetExpression && o.expression && o.expression.indexOf("// MINI CHARACTER TOOLKIT") === 0 &&
                o.expression.indexOf(layerNeedle) >= 0 && o.expression.indexOf(effectNeedle) >= 0) out.push(o);
        }
        return out;
    }
    function controllerLinkedColourProperties(comp, controllerName, controlName) {
        var out = [], layerNeedle = 'thisComp.layer("' + esc(controllerName) + '")',
            effectNeedle = 'effect("' + esc(controlName) + '")';
        for (var i = 1; i <= comp.numLayers; i++) {
            walkProperties(comp.layer(i), function (p) {
                try {
                    if (p.canSetExpression && p.expression && p.expression.indexOf("// MINI CHARACTER TOOLKIT COLOR") === 0 &&
                        p.expression.indexOf(layerNeedle) >= 0 && p.expression.indexOf(effectNeedle) >= 0) pushUniqueProperty(out, p);
                } catch (e) {}
            });
        }
        return out;
    }

    function layerMctSwitchLink(layer) {
        try {
            var o = layer.property("ADBE Transform Group").property("ADBE Opacity"),
                x = o ? o.expression || "" : "";
            if (x.indexOf("// MINI CHARACTER TOOLKIT") !== 0) return null;
            var lm = x.match(/thisComp\.layer\("((?:\\.|[^"\\])*)"\)/),
                em = x.match(/effect\("((?:\\.|[^"\\])*)"\)/),
                vm = x.match(/choice == (\d+)/);
            return (lm && em && vm) ? {
                opacity: o,
                controllerName: unescapeExpressionText(lm[1]),
                controlName: unescapeExpressionText(em[1]),
                value: parseInt(vm[1], 10)
            } : null;
        } catch (e) { return null; }
    }
    function mctColorLink(prop) {
        try {
            var x = prop ? prop.expression || "" : "";
            if (x.indexOf("// MINI CHARACTER TOOLKIT COLOR") !== 0) return null;
            var lm = x.match(/thisComp\.layer\("((?:\\.|[^"\\])*)"\)/),
                em = x.match(/effect\("((?:\\.|[^"\\])*)"\)/);
            return (lm && em) ? {
                controllerName: unescapeExpressionText(lm[1]),
                controlName: unescapeExpressionText(em[1])
            } : null;
        } catch (e) { return null; }
    }

    function prepareSwitchLayers(layers, controllerName, controlName, targetValue, force) {
        var same = [], conflicts = [], foreign = [], available = [];
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i],
                o = layer.property("ADBE Transform Group").property("ADBE Opacity"),
                link = layerMctSwitchLink(layer),
                x = o ? trimText(o.expression || "") : "";
            if (!o || !o.canSetExpression) { foreign.push(layer); continue; }
            if (!x && !o.expressionEnabled) available.push(layer);
            else if (link && link.controllerName === controllerName && link.controlName === controlName &&
                (targetValue === null || link.value === targetValue)) same.push(layer);
            else if (link) conflicts.push(layer);
            else foreign.push(layer);
        }
        if (conflicts.length && !force) {
            return {
                cancelled: true,
                layers: [],
                same: same.length,
                foreign: foreign.length,
                confirmMessage: conflicts.length + " selected artwork layer" + (conflicts.length === 1 ? " is" : "s are") +
                    " linked to another SwitchyItchy Item.\n\nReplace those links with the new assignment?"
            };
        }
        return {
            cancelled: false,
            layers: available.concat(conflicts),
            same: same.length,
            foreign: foreign.length
        };
    }
    function assignSwitchLayer(layer, controllerName, controlName, index, type, minimum, maximum) {
        var o = layer.property("ADBE Transform Group").property("ADBE Opacity");
        if (!o || !o.canSetExpression) return false;
        var link = layerMctSwitchLink(layer), x = trimText(o.expression || "");
        if (x && !link) return false;
        o.expression = controlExpression(controllerName, controlName, index, type || "dropdown",
            minimum === undefined ? 1 : minimum, maximum === undefined ? 9999 : maximum);
        o.expressionEnabled = true;
        return true;
    }
    function selectedColorTargets(comp) {
        var out = captureSelectedColourTargets(comp), layers = captureSelectedShapeLayers(comp), props = [];
        for (var i = 0; i < layers.length; i++) collectSolidColors(layers[i].property("ADBE Root Vectors Group"), props);
        for (i = 0; i < props.length; i++) pushUniqueProperty(out, props[i]);
        return out;
    }
    function applyColorTargets(controller, controlName, targets, force) {
        var same = 0, conflicts = [], foreign = [], unlinked = [], i, p, x, link;
        for (i = 0; i < targets.length; i++) {
            p = targets[i];
            x = trimText(p.expression || "");
            link = mctColorLink(p);
            if (!x && !p.expressionEnabled) unlinked.push(p);
            else if (link && link.controllerName === controller.name && link.controlName === controlName) same++;
            else if (link) conflicts.push(p);
            else foreign.push(p);
        }
        if (conflicts.length && !force) {
            return {
                cancelled: true,
                added: 0,
                same: same,
                foreign: foreign.length,
                confirmMessage: conflicts.length + " selected color" + (conflicts.length === 1 ? " is" : "s are") +
                    " linked to another SwitchyItchy Color.\n\nReplace those links with “" + controlName + "”?"
            };
        }
        var changed = 0;
        for (i = 0; i < unlinked.length; i++) if (attachColorProperty(unlinked[i], controller.name, controlName)) changed++;
        for (i = 0; i < conflicts.length; i++) {
            conflicts[i].expression = colorExpression(controller.name, controlName);
            conflicts[i].expressionEnabled = true;
            changed++;
        }
        return { cancelled: false, added: changed, same: same, foreign: foreign.length };
    }

    function convertSwitchType(comp, controller, switchName, newType) {
        if (!comp || !controller || !switchName) return false;
        newType = newType === "slider" ? "slider" : "dropdown";
        var reg = readRegistry(controller), ix = regIndex(reg, switchName);
        if (ix < 0) throw new Error("SwitchyItchy could not find that Switch.");
        var entry = reg[ix], oldType = entry.type || "dropdown";
        if (oldType === newType) return true;
        var oldFx = findEffect(controller, switchName);
        if (!oldFx) throw new Error("SwitchyItchy could not find that Switch control.");
        var oldIndex = oldFx.propertyIndex, oldMatch = oldFx.matchName, oldProp = oldFx.property(1),
            current = 0, labelIndex = 0;
        try { current = oldProp.value; } catch (ignoreCurrent) {}
        labelIndex = oldType === "slider" ? Math.round(current) : Math.round(current) - 1;
        labelIndex = Math.max(0, Math.min(entry.labels.length - 1, labelIndex));
        // Capture keyframes before the old control is removed so they can be
        // recreated on the replacement with values mapped to the new type.
        var savedKeys = [];
        try {
            var oldKeyCount = oldProp.numKeys || 0;
            for (var ki = 1; ki <= oldKeyCount; ki++) {
                var kt = oldProp.keyTime(ki), kv = oldProp.keyValue(ki);
                if (typeof kv !== "number") continue;
                var kIndex = oldType === "slider" ? Math.round(kv) : Math.round(kv) - 1;
                kIndex = Math.max(0, Math.min(entry.labels.length - 1, kIndex));
                savedKeys.push({ time: kt, value: newType === "slider" ? kIndex : kIndex + 1 });
            }
        } catch (ignoreSavedKeys) {}
        var linked = toolkitSwitchProperties(comp, controller.name, switchName),
            range = sliderRange(entry),
            tempName = "__SWITCHYITCHY_CONVERT__" + String(new Date().getTime()),
            newFx = null;
        try {
            newFx = newType === "slider"
                ? createSlider(controller, tempName, range.minimum, range.maximum)
                : createDropdown(controller, tempName, entry.labels.slice(0));
            try { if (typeof newFx.moveTo === "function") newFx.moveTo(oldIndex); } catch (ignoreMove) {}
            oldFx = findEffect(controller, switchName);
            if (!oldFx) throw new Error("The original Switch control could not be reacquired during conversion.");
            try {
                if (oldProp && typeof oldProp.removeFromMotionGraphicsTemplate === "function") oldProp.removeFromMotionGraphicsTemplate();
            } catch (ignoreEssentialRemove) {}
            oldFx.remove();
            controller = findController(comp, controller.name) || controller;
            newFx = findEffect(controller, tempName);
            if (!newFx) throw new Error("The replacement Switch control could not be reacquired.");
            newFx.name = switchName;
            controller = findController(comp, controller.name) || controller;
            newFx = findEffect(controller, switchName);
            if (!newFx) throw new Error("The converted Switch control could not be verified.");
            var wanted = newType === "slider" ? labelIndex : labelIndex + 1;
            if (savedKeys.length) {
                var newProp = newFx.property(1),
                    keyInterp = newType === "slider" ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.HOLD;
                for (var ks = 0; ks < savedKeys.length; ks++) {
                    try { newProp.setValueAtTime(savedKeys[ks].time, savedKeys[ks].value); } catch (ignoreSetKey) {}
                }
                for (var kf = 0; kf < savedKeys.length; kf++) {
                    try {
                        var nearest = newProp.nearestKey(savedKeys[kf].time);
                        if (nearest) newProp.setInterpolationTypeAtKey(nearest.index, keyInterp, keyInterp);
                    } catch (ignoreKeyInterp) {}
                }
            } else {
                try { newFx.property(1).setValue(wanted); } catch (ignoreSetValue) {}
            }
            entry.type = newType;
            entry.effectIndex = newFx.propertyIndex;
            writeRegistry(controller, reg);
            for (var i = 0; i < linked.length; i++) {
                var m = (linked[i].expression || "").match(/choice == (\d+)/);
                if (!m) continue;
                var oldValue = parseInt(m[1], 10),
                    itemIndex = oldType === "slider" ? oldValue : oldValue - 1,
                    newValue = newType === "slider" ? itemIndex : itemIndex + 1;
                linked[i].expression = controlExpression(controller.name, switchName, newValue, newType, range.minimum, range.maximum);
            }
            removeEssentialKeys(controller, [
                "Switch:" + switchName,
                "Slider:" + switchName,
                "Effect:" + oldIndex + ":" + oldMatch,
                "Effect:" + oldIndex + ":" + oldMatch + ":" + switchName
            ]);
            return true;
        } catch (err) {
            try {
                var temp = findEffect(controller, tempName);
                if (temp) temp.remove();
            } catch (ignoreTemp) {}
            throw err;
        }
    }

    function renameManagedColour(comp, controller, oldName, newName) {
        if (!newName) throw new Error("Enter the new color control name.");
        if (oldName === newName) return;
        if (findEffect(controller, newName)) throw new Error('A control named "' + newName + '" already exists.');
        var controllerName = controller.name,
            linked = controllerLinkedColourProperties(comp, controllerName, oldName),
            fx = findEffect(controller, oldName);
        if (!fx) throw new Error("The color control could not be found.");
        var essentialFxIndex = fx.propertyIndex, essentialFxMatch = fx.matchName;
        fx.name = newName;
        controller = findController(comp, controllerName);
        var verified = findEffect(controller, newName);
        if (!verified) throw new Error('The control was not successfully renamed to "' + newName + '". Expressions were not changed.');
        try {
            for (var i = 0; i < linked.length; i++) linked[i].expression = colorExpression(controllerName, newName);
            var reg = readColourRegistry(controller), ix = colourRegistryIndex(reg, oldName);
            if (ix >= 0) reg[ix] = newName;
            writeColourRegistry(controller, reg);
            replaceEssentialKey(controller,
                ["Color:" + oldName, "Effect:" + essentialFxIndex + ":" + essentialFxMatch + ":" + oldName],
                "Effect:" + essentialFxIndex + ":" + essentialFxMatch);
        } catch (e) {
            controller = findController(comp, controllerName);
            var rollback = findEffect(controller, newName);
            if (rollback) rollback.name = oldName;
            for (var j = 0; j < linked.length; j++) {
                try { linked[j].expression = colorExpression(controllerName, oldName); } catch (ignore) {}
            }
            throw e;
        }
    }

    /* ============================================================
       Property references and selection snapshots
       ============================================================ */

    function propertyPathFromLayer(layer, target) {
        var path = [], p = target, guard = 0;
        try {
            while (p && p.parentProperty && guard++ < 128) {
                path.unshift(p.propertyIndex);
                p = p.parentProperty;
            }
        } catch (ignore) { return null; }
        if (!p || !path.length) return null;
        var same = false;
        try { same = (p === layer) || (p.id !== undefined && String(p.id) === String(layer.id)); } catch (ignore2) { same = false; }
        return same ? path : null;
    }
    function propertyKey(p) {
        if (!p) return "";
        var parts = [], guard = 0;
        try {
            while (p && p.parentProperty && guard++ < 128) {
                parts.unshift(String(p.propertyIndex) + ":" + String(p.matchName || p.name || ""));
                p = p.parentProperty;
            }
            if (p && p.id !== undefined) parts.unshift("L" + String(p.id));
        } catch (ignore) { return ""; }
        return parts.join("/");
    }
    function resolverRef(comp, layer, prop) {
        if (!layer || !prop) return null;
        var path = propertyPathFromLayer(layer, prop);
        if (!path) return null;
        return { layerId: layerId(layer), path: path };
    }
    function resolveRef(comp, ref) {
        if (!comp || !ref) return null;
        var layer = null;
        for (var i = 1; i <= comp.numLayers; i++) {
            try {
                if (comp.layer(i).id === ref.layerId) { layer = comp.layer(i); break; }
            } catch (ignore) {}
        }
        if (!layer) return null;
        var p = layer;
        try {
            for (var j = 0; j < ref.path.length; j++) p = p.property(ref.path[j]);
        } catch (e) { return null; }
        return p || null;
    }
    function refKey(ref) {
        return String(ref.layerId) + ":" + ref.path.join(".");
    }
    function propertyLabelFromPath(layerNameValue, names) {
        var tail = [];
        for (var i = Math.max(0, names.length - 3); i < names.length; i++) if (names[i]) tail.push(names[i]);
        return layerNameValue + " • " + (tail.length ? tail.join(" • ") : "Color");
    }
    function isExpressioned(p) {
        try { return !!(p.expressionEnabled || trimText(p.expression || "") !== ""); } catch (e) { return false; }
    }

    function selectionSummary(comp, ctl, full) {
        var out = {
            visible: !!comp,
            layerCount: 0,
            layerNames: [],
            layers: [],
            selectedPropertyCount: 0,
            shapeLayerCount: 0,
            shapeLayers: [],
            colorProps: [],
            colorTargets: [],
            uniqueColors: [],
            canAdopt: false,
            canRepair: false,
            oneLayerName: null
        };
        if (!comp) return out;
        var layers = comp.selectedLayers || [], i, j;
        out.layerCount = layers.length;
        for (i = 0; i < layers.length; i++) {
            var isCtl = ctl && layers[i] === ctl;
            out.layerNames.push(layerName(layers[i]));
            if (!isCtl) out.layers.push({ id: layerId(layers[i]), name: layerName(layers[i]), shape: layers[i] instanceof ShapeLayer });
            try { out.selectedPropertyCount += (layers[i].selectedProperties || []).length; } catch (ignoreProps) {}
            if (layers[i] instanceof ShapeLayer) {
                out.shapeLayerCount++;
                out.shapeLayers.push({ id: layerId(layers[i]), name: layerName(layers[i]) });
            }
        }
        out.canAdopt = layers.length === 1 && (!ctl || layers[0] !== ctl) && canAdoptControlLayer(layers[0]);
        out.canRepair = layers.length === 1 && canAdoptControlLayer(layers[0]);
        out.oneLayerName = layers.length === 1 ? layerName(layers[0]) : null;
        if (!full) return out;

        var seen = {}, seenTargets = {};
        var props = captureSelectedColourTargets(comp);
        for (i = 0; i < props.length; i++) addColorRefForProperty(comp, props[i], out.colorProps, seen);
        var shapes = captureSelectedShapeLayers(comp), solids = [];
        for (i = 0; i < shapes.length; i++) collectSolidColors(shapes[i].property("ADBE Root Vectors Group"), solids);
        for (i = 0; i < props.length; i++) addColorRefForProperty(comp, props[i], out.colorTargets, seenTargets);
        for (i = 0; i < solids.length; i++) addColorRefForProperty(comp, solids[i], out.colorTargets, seenTargets);

        if (out.shapeLayerCount) {
            var groups = {}, order = [];
            for (i = 0; i < solids.length; i++) {
                var value = null;
                try { value = solids[i].value; } catch (ignoreValue) {}
                if (!value) continue;
                var key = colorKey(value);
                if (!groups[key]) {
                    groups[key] = { hex: rgbHex(value), rgb: [value[0], value[1], value[2]], count: 0 };
                    order.push(key);
                }
                groups[key].count++;
            }
            for (i = 0; i < order.length; i++) out.uniqueColors.push(groups[order[i]]);
        }
        return out;
    }

    function refPathNames(layer, ref) {
        var p = layer, names = [];
        try {
            for (var i = 0; i < ref.path.length; i++) {
                p = p.property(ref.path[i]);
                names.push(String(p.name || ""));
            }
        } catch (e) {}
        return names;
    }
    function findOwningLayer(comp, prop) {
        if (!comp || !prop) return null;
        try {
            for (var d = 1; d <= (prop.propertyDepth || 0) + 2; d++) {
                var g = prop.propertyGroup(d);
                if (g && g.index !== undefined && g.property && g.containingComp &&
                    String(g.containingComp.id) === String(comp.id)) return g;
            }
        } catch (ignoreGroup) {}
        try {
            var p = prop;
            while (p && p.parentProperty) p = p.parentProperty;
            if (p && p.containingComp && String(p.containingComp.id) === String(comp.id)) return p;
        } catch (ignoreWalk) {}
        return null;
    }
    function addColorRefForProperty(comp, prop, refs, seen) {
        var layer = findOwningLayer(comp, prop);
        if (!layer) return;
        var ref = resolverRef(comp, layer, prop);
        if (!ref) return;
        var key = refKey(ref);
        if (seen[key]) return;
        seen[key] = true;
        refs.push({
            ref: ref,
            label: propertyLabelFromPath(layerName(layer), refPathNames(layer, ref)),
            expressioned: isExpressioned(prop)
        });
    }

    function rgbHex(v) {
        function h(x) {
            var n = Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).toUpperCase();
            return n.length < 2 ? "0" + n : n;
        }
        return "#" + h(v[0]) + h(v[1]) + h(v[2]);
    }

    /* ============================================================
       Effect reconciliation
       ============================================================ */

    function effectMatchesSwitchType(fx, type) {
        if (!fx) return false;
        if (type === "slider") return fx.matchName === "ADBE Slider Control";
        try {
            var p = fx.property(1);
            if (p && p.isDropdownEffect) return true;
        } catch (ignore) {}
        return fx.matchName === "ADBE Dropdown Control";
    }
    function reconcileManagedEffectNames(comp, controller) {
        if (!comp || !controller) return;
        var parade = controller.property("ADBE Effect Parade"),
            switches = readRegistry(controller),
            colors = readColourRegistry(controller),
            claimed = {}, changedSwitch = false, changedColor = false, i, j, fx, candidate;
        if (!parade) return;

        for (i = 0; i < switches.length; i++) {
            fx = null;
            candidate = findEffect(controller, switches[i].name);
            if (effectMatchesSwitchType(candidate, switches[i].type) && !claimed[candidate.propertyIndex]) fx = candidate;
            if (!fx) {
                var linked = toolkitSwitchProperties(comp, controller.name, switches[i].name);
                if (linked.length) {
                    var m = (linked[0].expression || "").match(/effect\("((?:\\.|[^"\\])*)"\)/);
                    if (m) {
                        candidate = findEffect(controller, unescapeExpressionText(m[1]));
                        if (effectMatchesSwitchType(candidate, switches[i].type) && !claimed[candidate.propertyIndex]) fx = candidate;
                    }
                }
            }
            if (!fx) {
                for (j = 1; j <= parade.numProperties; j++) {
                    candidate = parade.property(j);
                    if (!claimed[j] && effectMatchesSwitchType(candidate, switches[i].type)) { fx = candidate; break; }
                }
            }
            if (!fx && switches[i].effectIndex) {
                try {
                    candidate = parade.property(switches[i].effectIndex);
                    if (effectMatchesSwitchType(candidate, switches[i].type) && !claimed[candidate.propertyIndex]) fx = candidate;
                } catch (ignoreIndex) {}
            }
            if (!fx) continue;
            claimed[fx.propertyIndex] = true;
            var oldName = switches[i].name, newName = fx.name, oldIndex = switches[i].effectIndex;
            switches[i].effectIndex = fx.propertyIndex;
            if (oldIndex !== fx.propertyIndex) changedSwitch = true;
            if (oldName !== newName) {
                var props = toolkitSwitchProperties(comp, controller.name, oldName);
                for (j = 0; j < props.length; j++) {
                    props[j].expression = props[j].expression.split('effect("' + esc(oldName) + '")').join('effect("' + esc(newName) + '")');
                }
                switches[i].name = newName;
                changedSwitch = true;
                replaceEssentialKey(controller,
                    ["Switch:" + oldName, "Slider:" + oldName, "Effect:" + fx.propertyIndex + ":" + fx.matchName + ":" + oldName],
                    "Effect:" + fx.propertyIndex + ":" + fx.matchName);
            } else {
                replaceEssentialKey(controller,
                    ["Switch:" + oldName, "Slider:" + oldName, "Effect:" + fx.propertyIndex + ":" + fx.matchName + ":" + oldName],
                    "Effect:" + fx.propertyIndex + ":" + fx.matchName);
            }
        }
        if (changedSwitch) writeRegistry(controller, switches);

        for (i = 0; i < colors.length; i++) {
            fx = findEffect(controller, colors[i]);
            if (!(fx && fx.matchName === "ADBE Color Control")) {
                fx = null;
                for (j = 1; j <= parade.numProperties; j++) {
                    candidate = parade.property(j);
                    if (!claimed[j] && candidate.matchName === "ADBE Color Control") { fx = candidate; break; }
                }
            }
            if (!fx) continue;
            claimed[fx.propertyIndex] = true;
            var oldColor = colors[i], newColor = fx.name;
            if (oldColor !== newColor) {
                var linkedColors = controllerLinkedColourProperties(comp, controller.name, oldColor);
                for (j = 0; j < linkedColors.length; j++) linkedColors[j].expression = colorExpression(controller.name, newColor);
                colors[i] = newColor;
                changedColor = true;
                replaceEssentialKey(controller,
                    ["Color:" + oldColor, "Effect:" + fx.propertyIndex + ":" + fx.matchName + ":" + oldColor],
                    "Effect:" + fx.propertyIndex + ":" + fx.matchName);
            } else {
                replaceEssentialKey(controller,
                    ["Color:" + oldColor, "Effect:" + fx.propertyIndex + ":" + fx.matchName + ":" + oldColor],
                    "Effect:" + fx.propertyIndex + ":" + fx.matchName);
            }
        }
        if (changedColor) writeColourRegistry(controller, colors);
    }

    /* ============================================================
       Essential Graphics
       ============================================================ */

    function essentialPropertyForEffect(effect) {
        if (!effect) return null;
        var p = effect.property(1);
        return p || null;
    }
    function addPropertyToEssential(prop, displayName, comp) {
        if (!prop) throw new Error("The control property could not be found.");
        if (!comp || !(comp instanceof CompItem)) throw new Error("Open the target composition first.");
        if (typeof prop.canAddToMotionGraphicsTemplate === "function" && !prop.canAddToMotionGraphicsTemplate(comp)) {
            throw new Error('"' + displayName + '" cannot be added to Essential Graphics in this After Effects version.');
        }
        if (typeof prop.addToMotionGraphicsTemplateAs === "function") return prop.addToMotionGraphicsTemplateAs(comp, displayName);
        if (typeof prop.addToMotionGraphicsTemplate === "function") return prop.addToMotionGraphicsTemplate(comp);
        throw new Error("This After Effects version does not expose the Essential Graphics scripting API for this property.");
    }
    function essentialTypeForEffect(effect, prop) {
        var mn = effect ? effect.matchName || "" : "";
        try { if (effect && effect.property(1) && effect.property(1).isDropdownEffect) return "Dropdown"; } catch (ignoreDropdown) {}
        if (mn === "ADBE Dropdown Control") return "Dropdown";
        if (mn === "ADBE Slider Control") return "Slider";
        if (mn === "ADBE Color Control") return "Color";
        if (mn === "ADBE Angle Control") return "Angle";
        if (mn === "ADBE Point Control" || mn === "ADBE Point3D Control") return "Point";
        if (mn === "ADBE Checkbox Control") return "Checkbox";
        if (mn === "ADBE Layer Control") return "Layer";
        try { if (prop && prop.propertyValueType === PropertyValueType.COLOR) return "Color"; } catch (ignore) {}
        return "Control";
    }
    function canPushEssentialProperty(prop, comp) {
        if (!prop || !comp) return false;
        try {
            if (typeof prop.canAddToMotionGraphicsTemplate === "function") return prop.canAddToMotionGraphicsTemplate(comp);
        } catch (e) {}
        return typeof prop.addToMotionGraphicsTemplateAs === "function" || typeof prop.addToMotionGraphicsTemplate === "function";
    }
    function pushUniqueEssentialProperty(out, p) {
        if (!p) return;
        var key = propertyKey(p);
        for (var i = 0; i < out.length; i++) {
            if (out[i] === p) return;
            if (key && propertyKey(out[i]) === key) return;
        }
        out.push(p);
    }
    function shapeGroupColorProperty(p) {
        if (!p) return null;
        try {
            if (p.matchName === "ADBE Vector Graphic - Fill") return p.property("ADBE Vector Fill Color");
            if (p.matchName === "ADBE Vector Graphic - Stroke") return p.property("ADBE Vector Stroke Color");
        } catch (ignore) {}
        return null;
    }
    function resolveSelectedEssentialProperty(p, comp, out) {
        if (!p) return;
        var color = shapeGroupColorProperty(p);
        if (color) {
            if (canPushEssentialProperty(color, comp)) pushUniqueEssentialProperty(out, color);
            return;
        }
        if (!(p.numProperties > 0) && canPushEssentialProperty(p, comp)) {
            pushUniqueEssentialProperty(out, p);
            return;
        }
    }
    function selectedEssentialProperties(comp) {
        var out = [], layers = comp ? comp.selectedLayers || [] : [];
        for (var i = 0; i < layers.length; i++) {
            var props = [];
            try { props = layers[i].selectedProperties || []; } catch (ignore) {}
            for (var j = 0; j < props.length; j++) resolveSelectedEssentialProperty(props[j], comp, out);
        }
        return out;
    }
    function essentialEntries(controller, targetComp) {
        var out = [];
        if (!controller) return out;
        var switches = readRegistry(controller), colors = readColourRegistry(controller), switchMap = {}, colorMap = {}, i;
        for (i = 0; i < switches.length; i++) switchMap[switches[i].name] = switches[i];
        for (i = 0; i < colors.length; i++) colorMap[colors[i]] = true;
        var parade = controller.property("ADBE Effect Parade");
        if (!parade) return out;
        for (i = 1; i <= parade.numProperties; i++) {
            var fx = parade.property(i), prop = essentialPropertyForEffect(fx);
            if (!fx || !prop) continue;
            var type = essentialTypeForEffect(fx, prop), kind = "Control";
            if (switchMap[fx.name]) {
                type = ((switchMap[fx.name].type || "dropdown") === "slider") ? "Slider" : "Dropdown";
                kind = "Switch";
            } else if (colorMap[fx.name]) {
                type = "Color";
                kind = "Color";
            }
            var entry = {
                kind: kind,
                name: fx.name,
                type: type,
                effect: fx,
                property: prop,
                key: "Effect:" + i + ":" + fx.matchName,
                effectIndex: i,
                matchName: fx.matchName
            };
            var already = essentialRegistryHas(controller, entry);
            if (already || canPushEssentialProperty(prop, targetComp)) out.push(entry);
        }
        return out;
    }
    function essentialDisplayName(controllerName, entry) { return controllerName + " • " + entry.name; }
    function essentialActuallyPresent(controller, entry, comp) {
        if (!essentialRegistryHas(controller, entry)) return false;
        var prop = essentialPropertyForEffect(entry.effect);
        try {
            if (prop && typeof prop.canAddToMotionGraphicsTemplate === "function" && prop.canAddToMotionGraphicsTemplate(comp)) {
                unmarkEssential(controller, entry);
                return false;
            }
        } catch (e) {}
        return true;
    }

    /* ============================================================
       Essential Properties hub (read-only precomp controls)
       ============================================================ */

    function findLayerById(comp, id) {
        if (!comp || id === null || id === undefined) return null;
        for (var i = 1; i <= comp.numLayers; i++) {
            try { if (String(comp.layer(i).id) === String(id)) return comp.layer(i); } catch (ignore) {}
        }
        return null;
    }
    function essentialSourceEffect(prop) {
        try {
            var src = prop.essentialPropertySource;
            return src && src.parentProperty ? src.parentProperty : null;
        } catch (e) { return null; }
    }
    function layersLinkedToSwitch(comp, controllerName, controlName) {
        var out = [],
            layerNeedle = 'thisComp.layer("' + esc(controllerName) + '")',
            effectNeedle = 'effect("' + esc(controlName) + '")';
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i), o = layer.property("ADBE Transform Group").property("ADBE Opacity"), x = "";
            try { x = o && o.expression ? o.expression : ""; } catch (ignoreExpr) { x = ""; }
            if (x.indexOf("// MINI CHARACTER TOOLKIT") !== 0) continue;
            if (x.indexOf(layerNeedle) >= 0 && x.indexOf(effectNeedle) >= 0) out.push(layer);
        }
        return out;
    }
    function essentialParamsFrom(prop) {
        var params = null;
        try { if (prop.propertyParameters && prop.propertyParameters.length) params = prop.propertyParameters; } catch (e1) {}
        if (!params) {
            try {
                var src = prop.essentialPropertySource;
                if (src && src.propertyParameters && src.propertyParameters.length) params = src.propertyParameters;
            } catch (e2) {}
        }
        return params;
    }
    function essentialControlsForLayer(comp, layer) {
        var out = [];
        if (!layer) return out;
        var group = null;
        try { group = layer.property("ADBE Layer Overrides"); } catch (ignoreGroup) { group = null; }
        if (!group) return out;
        var sourceComp = null;
        try { if (layer.source && layer.source instanceof CompItem) sourceComp = layer.source; } catch (ignoreSource) {}
        var sourceCtl = sourceComp ? controllerLayers(sourceComp)[0] : null;
        var registry = sourceCtl ? readRegistry(sourceCtl) : [];
        var total = 0;
        try { total = group.numProperties; } catch (ignoreCount) { total = 0; }
        for (var i = 1; i <= total; i++) {
            var prop = null;
            try { prop = group.property(i); } catch (ignoreProp) { prop = null; }
            if (!prop) continue;
            var isGroup = false;
            try { isGroup = prop.numProperties !== undefined && prop.numProperties > 0; } catch (ignoreIsGroup) { isGroup = false; }
            if (isGroup) continue;
            var sourceEffect = essentialSourceEffect(prop);
            var effectName = sourceEffect ? String(sourceEffect.name || "") : "";
            var regEntry = null;
            for (var r = 0; r < registry.length; r++) {
                if (registry[r].name === effectName) { regEntry = registry[r]; break; }
            }
            var type = null, labels = [];
            var colorFlag = false;
            try { if (prop.propertyValueType === PropertyValueType.COLOR) colorFlag = true; } catch (ignorePvt) {}
            try { if (sourceEffect && String(sourceEffect.matchName || "") === "ADBE Color Control") colorFlag = true; } catch (ignoreColorFx) {}
            if (colorFlag) {
                type = "color";
            } else if (regEntry) {
                type = regEntry.type === "slider" ? "slider" : "dropdown";
                labels = regEntry.labels.slice(0);
            } else {
                var params = essentialParamsFrom(prop);
                var dropdownFlag = false;
                try { dropdownFlag = prop.isDropdownEffect === true; } catch (ignoreDropdown) {}
                if (!dropdownFlag) {
                    try {
                        var srcProp = prop.essentialPropertySource;
                        dropdownFlag = srcProp && srcProp.isDropdownEffect === true;
                    } catch (ignoreDropdown2) {}
                }
                if (dropdownFlag || (params && params.length)) {
                    type = "dropdown";
                    if (params) for (var pi = 0; pi < params.length; pi++) labels.push(String(params[pi]));
                } else {
                    var effectMatch = "";
                    try { effectMatch = sourceEffect ? String(sourceEffect.matchName || "") : ""; } catch (ignoreMatch) {}
                    if (effectMatch === "ADBE Slider Control") {
                        type = "slider";
                        var mn = 0, mx = 0;
                        try { mn = Math.round(prop.minValue); mx = Math.round(prop.maxValue); } catch (ignoreRange) { mn = 0; mx = 0; }
                        if (mx > mn && mx - mn <= 50) {
                            for (var sv = mn; sv <= mx; sv++) labels.push(String(sv));
                        }
                    }
                }
            }
            if (!type) continue;
            if (type !== "color" && !labels.length) continue;
            var values = [];
            if (type === "dropdown") {
                for (var dv = 0; dv < labels.length; dv++) values.push(dv + 1);
            } else if (type === "slider") {
                var base = 0;
                if (!regEntry) { try { base = Math.round(prop.minValue); } catch (ignoreBase) { base = 0; } }
                for (var lv = 0; lv < labels.length; lv++) values.push(base + lv);
            }
            var current = null;
            try { current = prop.value; } catch (ignoreValue) {}
            var currentIndex = 0;
            if (typeof current === "number") {
                var bestDiff = Infinity;
                for (var ci = 0; ci < values.length; ci++) {
                    var diff = Math.abs(values[ci] - current);
                    if (diff < bestDiff) { bestDiff = diff; currentIndex = ci; }
                }
            }
            var controllerName = "", effectMatchName = "";
            try {
                effectMatchName = sourceEffect ? String(sourceEffect.matchName || "") : "";
                var effectParade = sourceEffect ? sourceEffect.parentProperty : null;
                var ownerLayer = effectParade ? effectParade.parentProperty : null;
                if (ownerLayer && ownerLayer.name) controllerName = String(ownerLayer.name);
            } catch (ignoreOwner) {}
            var controlEntry = {
                name: String(prop.name || effectName || ("Control " + i)),
                propertyIndex: i,
                type: type,
                labels: labels,
                values: values,
                currentIndex: currentIndex,
                currentValue: typeof current === "number" ? current : null,
                effectName: effectName,
                effectMatchName: effectMatchName,
                controllerName: controllerName
            };
            if (type === "color") {
                var colorArr = [0.5, 0.5, 0.5, 1];
                if (current && current.length) {
                    colorArr = [Number(current[0]) || 0, Number(current[1]) || 0, Number(current[2]) || 0, current.length > 3 ? Number(current[3]) : 1];
                }
                controlEntry.color = colorArr;
                controlEntry.hex = rgbHex(colorArr);
            }
            out.push(controlEntry);
        }
        return out;
    }
    function buildEssentialState(comp) {
        if (!comp || ESSENTIAL_LAYER_ID === null || ESSENTIAL_COMP_ID === null) return null;
        if (String(ESSENTIAL_COMP_ID) !== String(comp.id)) return null;
        var layer = findLayerById(comp, ESSENTIAL_LAYER_ID);
        if (!layer) return null;
        var controls = essentialControlsForLayer(comp, layer);
        if (!controls.length) return null;
        var sourceName = "";
        try { if (layer.source && layer.source instanceof CompItem) sourceName = layer.source.name; } catch (ignoreSourceName) {}
        return {
            layerId: layer.id,
            layerIndex: layer.index,
            layerName: layerName(layer),
            sourceName: sourceName,
            controls: controls
        };
    }
    function essentialTarget(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var layerId = (p && p.layerId !== undefined && p.layerId !== null) ? p.layerId : ESSENTIAL_LAYER_ID;
        var layer = findLayerById(comp, layerId);
        if (!layer) throw new Error("The Essential Properties layer is no longer available.");
        var group = null;
        try { group = layer.property("ADBE Layer Overrides"); } catch (ignoreGroup) { group = null; }
        if (!group) throw new Error("That layer no longer has Essential Properties.");
        var index = parseInt(p && p.propertyIndex, 10);
        var prop = null;
        try { prop = group.property(index); } catch (ignoreProp) { prop = null; }
        if (!prop) throw new Error("That Essential Property is no longer available.");
        return { comp: comp, layer: layer, prop: prop };
    }
    function actionExitEssential() {
        ESSENTIAL_COMP_ID = null;
        ESSENTIAL_LAYER_ID = null;
        if (LOCK && LOCK.kind === "essential") LOCK = null;
        return SI_ok({ message: "Exited Essential Properties." });
    }
    function actionKeyEssential(p) {
        var target = essentialTarget(p);
        var index = parseInt(p.index, 10);
        var type = p.type === "slider" ? "slider" : (p.type === "color" ? "color" : "dropdown");
        if (type === "color") {
            var raw = p.color;
            if (!raw || raw.length === undefined) raw = [p.r, p.g, p.b];
            var cr = Number(raw && raw[0]), cg = Number(raw && raw[1]), cb = Number(raw && raw[2]);
            if (isNaN(cr) || isNaN(cg) || isNaN(cb)) throw new Error("Enter a valid color.");
            cr = Math.max(0, Math.min(1, cr)); cg = Math.max(0, Math.min(1, cg)); cb = Math.max(0, Math.min(1, cb));
            var ca = 1;
            try { var exColor = target.prop.value; if (exColor && exColor.length > 3) ca = exColor[3]; } catch (ignoreExColor) {}
            if (raw && raw.length > 3 && !isNaN(Number(raw[3]))) ca = Math.max(0, Math.min(1, Number(raw[3])));
            var colorVal = [cr, cg, cb, ca];
            app.beginUndoGroup("Key Essential Color");
            try {
                try { target.prop.setValueAtTime(target.comp.time, colorVal); } catch (ignoreKeyColor) { target.prop.setValue(colorVal); }
            } finally {
                app.endUndoGroup();
            }
            revealPropertyInTimeline(target.comp, target.layer, target.prop);
            return SI_ok({ message: 'Keyed “' + String(p.label || "Color") + "” at the playhead." });
        }
        var value = Number(p.value);
        if (isNaN(value)) value = type === "slider" ? index : index + 1;
        app.beginUndoGroup("Key Essential Switch");
        try {
            var prop = target.prop;
            try { prop.setValueAtTime(target.comp.time, value); } catch (ignoreKey) { prop.setValue(value); }
            var keyIndex = null;
            try { keyIndex = prop.nearestKey(target.comp.time).index; } catch (ignoreNearest) {}
            if (keyIndex !== null && keyIndex !== undefined) {
                var interp = type === "slider" ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.HOLD;
                try { prop.setInterpolationTypeAtKey(keyIndex, interp, interp); } catch (ignoreInterp) {}
            }
        } finally {
            app.endUndoGroup();
        }
        revealPropertyInTimeline(target.comp, target.layer, target.prop);
        return SI_ok({ message: 'Keyed “' + String(p.label || ("Option " + (index + 1))) + "” at the playhead." });
    }

    // Double-click "switch to item" for Essential Properties switch controls:
    // sets the Layer Overrides property without adding a keyframe. If the
    // property is already keyed, only an existing key at the playhead is updated.
    function actionSetEssentialSwitch(p) {
        var target = essentialTarget(p);
        var index = parseInt(p.index, 10);
        var type = p.type === "slider" ? "slider" : "dropdown";
        var value = Number(p.value);
        if (isNaN(value)) value = type === "slider" ? index : index + 1;
        var label = String(p.label || ("Option " + (index + 1)));
        var prop = target.prop, time = target.comp.time;
        var numKeys = 0;
        try { numKeys = prop.numKeys || 0; } catch (ignoreNumKeys) { numKeys = 0; }
        if (numKeys > 0) {
            var keyAt = null;
            var tol = Math.abs((target.comp.frameDuration || 0.02) * 0.5) + 1e-4;
            for (var ki = 1; ki <= numKeys; ki++) {
                var kt = null;
                try { kt = prop.keyTime(ki); } catch (ignoreKeyTime) { kt = null; }
                if (kt !== null && Math.abs(kt - time) <= tol) { keyAt = kt; break; }
            }
            if (keyAt === null) {
                throw new Error("This Switch is keyed at other times. Move the playhead to a keyframe to switch it without adding a key.");
            }
            app.beginUndoGroup("Switch Essential Switch");
            try {
                prop.setValueAtTime(keyAt, value);
            } finally {
                app.endUndoGroup();
            }
            revealPropertyInTimeline(target.comp, target.layer, prop);
            return SI_ok({ message: 'Switched to “' + label + '” and updated the key at the playhead.' });
        }
        app.beginUndoGroup("Switch Essential Switch");
        try {
            try { prop.setValue(value); } catch (ignoreSet) { prop.setValueAtTime(time, value); }
        } finally {
            app.endUndoGroup();
        }
        revealPropertyInTimeline(target.comp, target.layer, prop);
        return SI_ok({ message: 'Switched to “' + label + '”.' });
    }

    // Live setter for the Essential colour modal. Writes the precomp property
    // without keying; the panel throttles calls while the picker is dragged.
    function actionSetEssentialColor(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var layerId = (p.layerId !== undefined && p.layerId !== null) ? p.layerId : ESSENTIAL_LAYER_ID;
        var layer = findLayerById(comp, layerId);
        if (!layer) throw new Error("The Essential Properties layer is no longer available.");
        var group = null;
        try { group = layer.property("ADBE Layer Overrides"); } catch (ignoreGroup) { group = null; }
        if (!group) throw new Error("That layer no longer has Essential Properties.");
        var index = parseInt(p.propertyIndex, 10);
        var prop = null;
        try { prop = group.property(index); } catch (ignoreProp) { prop = null; }
        if (!prop) throw new Error("That Essential Property is no longer available.");
        var raw = p.color;
        if (!raw || raw.length === undefined) raw = [p.r, p.g, p.b];
        var r = Number(raw && raw[0]), g = Number(raw && raw[1]), b = Number(raw && raw[2]);
        if (isNaN(r) || isNaN(g) || isNaN(b)) throw new Error("Enter a valid color.");
        r = Math.max(0, Math.min(1, r)); g = Math.max(0, Math.min(1, g)); b = Math.max(0, Math.min(1, b));
        var alpha = 1, existing = null;
        try { existing = prop.value; if (existing && existing.length > 3) alpha = existing[3]; } catch (ignoreExisting) {}
        if (raw && raw.length > 3 && !isNaN(Number(raw[3]))) alpha = Math.max(0, Math.min(1, Number(raw[3])));
        var value = [r, g, b, alpha];
        try {
            try { prop.setValue(value); } catch (ignoreSetColor) { prop.setValueAtTime(comp.time, value); }
        } catch (setColorErr) {
            throw new Error("Could not update the Essential color: " + errText(setColorErr));
        }
        return SI_ok({ silent: true, includeState: false, color: value, hex: rgbHex(value) });
    }
    function actionRenderEssentialThumbnails(p) {
        var comp = sessionComp();
        var prevActive = null;
        try { prevActive = app.project ? app.project.activeItem : null; } catch (ignorePrevActive) {}
        if (!comp) throw new Error("Open a composition first.");
        var layerId = (p.layerId !== undefined && p.layerId !== null) ? p.layerId : ESSENTIAL_LAYER_ID;
        var layer = findLayerById(comp, layerId);
        if (!layer) throw new Error("The Essential Properties layer is no longer available.");
        var group = null;
        try { group = layer.property("ADBE Layer Overrides"); } catch (ignoreGroup) { group = null; }
        if (!group) throw new Error("That layer no longer has Essential Properties.");
        var propertyIndex = parseInt(p.propertyIndex, 10);
        var values = p.values && p.values.length ? p.values : null;
        var count = values ? values.length : parseInt(p.count, 10);
        if (!count || count <= 0) throw new Error("That Essential Property has no states.");
        var type = p.type === "slider" ? "slider" : "dropdown";
        var folder = thumbFolder(),
            safe = String(comp.id + "_ESS_" + layerId + "_" + p.name).replace(/[^a-z0-9_-]+/gi, "_"),
            stamp = String(new Date().getTime()) + "_" + Math.floor(Math.random() * 1000000),
            files = [], dup = null, srcDup = null;
        app.beginUndoGroup("Essential thumbnails");
        try {
            dup = comp.duplicate();
            dup.name = "__SI_ESS_THUMBS__";
            var origIndex = layer.index, origName = String(layer.name), origSourceId = null;
            try { origSourceId = layer.source ? layer.source.id : null; } catch (ignoreSourceId) {}
            var dupLayer = null;
            try { dupLayer = dup.layer(origIndex); } catch (ignoreDupLayer) { dupLayer = null; }
            if (!dupLayer || String(dupLayer.name) !== origName) {
                dupLayer = null;
                for (var dl = 1; dl <= dup.numLayers; dl++) {
                    var cand = dup.layer(dl), sameSource = false;
                    try { sameSource = origSourceId !== null && cand.source && String(cand.source.id) === String(origSourceId); } catch (ignoreCand) {}
                    if (String(cand.name) === origName || sameSource) { dupLayer = cand; break; }
                }
            }
            if (!dupLayer) throw new Error("The precomp layer could not be found in the thumbnail composition.");
            setSoloOnly(dup, [dupLayer]);

            // For SwitchyItchy rigs, isolate only the artwork layers driven by this
            // switch inside a duplicated source comp, so other switches' artwork
            // does not appear in the state thumbnail.
            var dupProp = null, srcFx = null, linkedLayers = [], switched = false;
            try {
                var precompSource = layer.source;
                if (precompSource && precompSource instanceof CompItem) {
                    srcDup = precompSource.duplicate();
                    srcDup.name = "__SI_ESS_SOURCE__";
                    var srcCtl = null, ctlList = controllerLayers(srcDup), ci;
                    // The precomp may hold several SwitchyItchy controllers; match
                    // the one that owns this Essential Property's effect.
                    for (ci = 0; ci < ctlList.length && !srcFx; ci++) {
                        var candidateCtl = ctlList[ci];
                        if (p.controllerName && String(candidateCtl.name) !== String(p.controllerName)) continue;
                        if (!p.effectName) continue;
                        var candidateFx = findEffect(candidateCtl, p.effectName);
                        if (!candidateFx) continue;
                        if (p.effectMatchName && String(candidateFx.matchName) !== String(p.effectMatchName)) continue;
                        srcCtl = candidateCtl;
                        srcFx = candidateFx;
                    }
                    if (!srcFx && p.controllerName && p.effectName) {
                        var namedCtl = findController(srcDup, p.controllerName);
                        if (namedCtl) {
                            var namedFx = findEffect(namedCtl, p.effectName);
                            if (namedFx) { srcCtl = namedCtl; srcFx = namedFx; }
                        }
                    }
                    if (srcCtl && srcFx) {
                        linkedLayers = layersLinkedToSwitch(srcDup, srcCtl.name, p.effectName);
                        if (linkedLayers.length) {
                            dupLayer.replaceSource(srcDup, true);
                            setSoloOnly(srcDup, linkedLayers);
                            switched = true;
                        }
                    }
                }
            } catch (ignoreSourceSetup) {
                switched = false;
                srcFx = null;
            }
            var dupGroup = null;
            try { dupGroup = dupLayer.property("ADBE Layer Overrides"); } catch (ignoreDupGroup) { dupGroup = null; }
            if (dupGroup) {
                try { dupProp = dupGroup.property(propertyIndex); } catch (ignoreDupProp) { dupProp = null; }
            }
            if (!switched) {
                if (!dupGroup) throw new Error("The thumbnail composition lost its Essential Properties.");
                if (!dupProp) throw new Error("The Essential Property could not be found in the thumbnail composition.");
            } else if (dupProp) {
                // A keyed layer override takes precedence over the duplicated
                // source effect, so clear its keys and drive it in lockstep.
                try { while (dupProp.numKeys > 0) dupProp.removeKey(dupProp.numKeys); } catch (ignoreOverrideKeys) {}
            }
            for (var i = 0; i < count; i++) {
                var value = values ? values[i] : (type === "slider" ? i : i + 1);
                if (switched && dupProp) { try { dupProp.setValue(value); } catch (ignoreOverrideValue) {} }
                var targetProp = switched ? srcFx.property(1) : dupProp;
                try { while (targetProp.numKeys > 0) targetProp.removeKey(targetProp.numKeys); } catch (ignoreKeys) {}
                try { targetProp.setValue(value); } catch (ignoreValue) { try { targetProp.setValueAtTime(0, value); } catch (ignoreValue2) {} }
                var path = folder.fsName + "/" + safe + "_" + stamp + "_" + i + ".png",
                    file = new File(path);
                if (file.exists) file.remove();
                dup.saveFrameToPng(0, file);
                files.push({ index: i, path: path, crop: itemContentCrop(dup, [dupLayer], 0) });
            }
        } finally {
            if (dup) { try { dup.remove(); } catch (ignoreRemove) {} }
            if (srcDup) { try { srcDup.remove(); } catch (ignoreSourceRemove) {} }
            app.endUndoGroup();
            restoreActiveItem(prevActive, comp);
        }
        try {
            var all = folder.getFiles(function (f) { return (f instanceof File) && f.name.indexOf(safe + "_") === 0; }) || [];
            for (var c = 0; c < all.length; c++) {
                var candidate = all[c], fileName = String(candidate.name);
                if (fileName.indexOf(safe + "_" + stamp + "_") === 0) continue;
                try { candidate.remove(); } catch (ignoreOld) {}
            }
        } catch (ignoreCleanup) {}
        return SI_ok({ files: files });
    }

    /* ============================================================
       State
       ============================================================ */

    function pickController(comp, preferId) {
        if (!comp) { CURRENT_ID = null; return null; }
        if (preferId) {
            var preferred = findControllerById(comp, preferId);
            if (preferred) { CURRENT_ID = controllerId(preferred); return preferred; }
        }
        if (CURRENT_ID) {
            var current = findControllerById(comp, CURRENT_ID);
            if (current) return current;
        }
        var list = controllerLayers(comp);
        // Auto-pick the sole Master Control only when it is the composition's
        // only loadable target. A comp with several loadables leaves the choice
        // to the Load Control picker (or a Timeline selection).
        if (list.length === 1 && !compHasEssentialPrecomps(comp)) {
            CURRENT_ID = controllerId(list[0]);
            return list[0];
        }
        CURRENT_ID = null;
        return null;
    }

    function scanLinks(comp, controllerName) {
        var switchLinks = [], colorLinks = [];
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i), id = layerId(layer), name = layerName(layer);
            var switchLink = layerMctSwitchLink(layer);
            if (switchLink && switchLink.controllerName === controllerName) {
                switchLinks.push({
                    layerId: id,
                    layerName: name,
                    controlName: switchLink.controlName,
                    value: switchLink.value,
                    opacity: switchLink.opacity
                });
            }
            walkPropertiesWithPath(layer, [], [], function (prop, path) {
                if (!prop.canSetExpression) return;
                var x = "";
                try { x = prop.expression || ""; } catch (ignoreExpr) {}
                if (x.indexOf("// MINI CHARACTER TOOLKIT COLOR") !== 0) return;
                var link = mctColorLink(prop);
                if (!link || link.controllerName !== controllerName) return;
                var ref = { layerId: id, path: path };
                colorLinks.push({
                    layerId: id,
                    layerName: name,
                    controlName: link.controlName,
                    prop: prop,
                    ref: ref,
                    label: propertyLabelFromPath(name, refPathNames(layer, ref))
                });
            });
        }
        return { switches: switchLinks, colors: colorLinks };
    }

    function uniqueLayerCount(links) {
        var ids = {}, n = 0, i;
        for (i = 0; i < links.length; i++) {
            var key = String(links[i].layerId);
            if (!ids[key]) { ids[key] = true; n++; }
        }
        return n;
    }

    function buildControllerData(comp, controller) {
        var reg = readRegistry(controller), colorNames = readColourRegistry(controller),
            links = scanLinks(comp, controller.name),
            controls = [], switches = [], colors = [],
            parade = controller.property("ADBE Effect Parade"), i, j, k;

        if (!parade) return { controls: controls, switches: switches, colors: colors, linkedLayerCount: 0, linkedLinkCount: 0 };

        for (i = 1; i <= parade.numProperties; i++) {
            var fx = parade.property(i), name = fx.name, entry = null;
            for (j = 0; j < reg.length; j++) if (reg[j].name === name) { entry = reg[j]; break; }
            if (entry) {
                var type = entry.type || "dropdown";
                var itemLinks = [];
                for (k = 0; k < links.switches.length; k++) {
                    if (links.switches[k].controlName === name) itemLinks.push(links.switches[k]);
                }
                var items = [], itemTotal = 0;
                for (j = 0; j < entry.labels.length; j++) {
                    var wanted = stateWantedValue(entry, j), linked = [], seen = {};
                    for (k = 0; k < itemLinks.length; k++) {
                        if (itemLinks[k].value !== wanted) continue;
                        var lid = String(itemLinks[k].layerId);
                        if (seen[lid]) continue;
                        seen[lid] = true;
                        linked.push({ layerId: itemLinks[k].layerId, name: itemLinks[k].layerName });
                    }
                    itemTotal += linked.length;
                    items.push({ index: j, label: entry.labels[j], linked: linked });
                }
                var linkedLayers = uniqueLayerCount(itemLinks);
                var entryKey = "Effect:" + i + ":" + fx.matchName;
                controls.push({
                    name: name,
                    kind: "switch",
                    type: type,
                    effectIndex: i,
                    matchName: fx.matchName,
                    itemCount: entry.labels.length,
                    linkedCount: linkedLayers,
                    linkedLinks: itemTotal,
                    pushed: essentialRegistryHas(controller, { key: entryKey }),
                    missing: false
                });
                switches.push({
                    name: name,
                    type: type,
                    effectIndex: i,
                    matchName: fx.matchName,
                    labels: entry.labels.slice(0),
                    items: items,
                    linkedCount: linkedLayers,
                    linkedLinks: itemTotal
                });
            } else {
                var colorIx = colourRegistryIndex(colorNames, name);
                if (colorIx >= 0 && fx.matchName === "ADBE Color Control") {
                    var colorLinks = [];
                    for (k = 0; k < links.colors.length; k++) if (links.colors[k].controlName === name) colorLinks.push(links.colors[k]);
                    var value = null;
                    try { value = fx.property(1).value; } catch (ignoreValue) {}
                    var colorArray = value ? [value[0], value[1], value[2], value.length > 3 ? value[3] : 1] : [0.5, 0.5, 0.5, 1];
                    var entryKey2 = "Effect:" + i + ":" + fx.matchName;
                    controls.push({
                        name: name,
                        kind: "color",
                        type: "color",
                        effectIndex: i,
                        matchName: fx.matchName,
                        itemCount: 0,
                        linkedCount: uniqueLayerCount(colorLinks),
                        linkedLinks: colorLinks.length,
                        pushed: essentialRegistryHas(controller, { key: entryKey2 }),
                        color: colorArray,
                        hex: rgbHex(colorArray),
                        missing: false
                    });
                    var colorRefs = [];
                    for (j = 0; j < colorLinks.length; j++) {
                        colorRefs.push({
                            layerId: colorLinks[j].layerId,
                            layerName: colorLinks[j].layerName,
                            label: colorLinks[j].label,
                            ref: colorLinks[j].ref
                        });
                    }
                    colors.push({
                        name: name,
                        effectIndex: i,
                        matchName: fx.matchName,
                        color: colorArray,
                        hex: rgbHex(colorArray),
                        links: colorRefs
                    });
                }
            }
        }

        var allLayerMap = {}, linkedLayerCount = 0;
        for (i = 0; i < links.switches.length; i++) allLayerMap[String(links.switches[i].layerId)] = true;
        for (i = 0; i < links.colors.length; i++) allLayerMap[String(links.colors[i].layerId)] = true;
        for (i in allLayerMap) if (Object.prototype.hasOwnProperty.call(allLayerMap, i)) linkedLayerCount++;

        return {
            controls: controls,
            switches: switches,
            colors: colors,
            linkedLayerCount: linkedLayerCount,
            linkedLinkCount: links.switches.length + links.colors.length
        };
    }

    function listTargets(comp) {
        var out = [], activeId = comp ? comp.id : null;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof CompItem)) continue;
            out.push({
                id: item.id,
                name: item.name,
                active: activeId !== null && item.id === activeId,
                controllerComp: activeId !== null && item.id === activeId
            });
        }
        return out;
    }

    function buildState() {
        var comp = followedComp();
        var activeNow = activeComp();
        var out = {
            version: VERSION,
            compat: COMPAT,
            buildId: BUILD_ID,
            comp: null,
            locked: !!LOCK,
            pinned: false,
            activeComp: activeNow ? { id: activeNow.id, name: activeNow.name } : null,
            loadables: { controllers: 0, essentials: 0 },
            controllers: [],
            controller: null,
            controls: [],
            switches: [],
            colors: [],
            targets: [],
            essential: null,
            selection: selectionSummary(null, null, false),
            suggestion: null,
            flags: {
                hasComp: false,
                hasController: false,
                canAdopt: false,
                canRepair: false
            }
        };
        if (!comp) return out;
        out.locked = !!LOCK;
        out.pinned = !!(LOCK && (!activeNow || String(activeNow.id) !== String(comp.id)));

        out.comp = {
            id: comp.id,
            name: comp.name,
            width: comp.width,
            height: comp.height,
            duration: comp.duration,
            frameRate: comp.frameRate
        };
        out.suggestion = friendlySuggestion(comp);
        out.essential = buildEssentialState(comp);

        var list = controllerLayers(comp), i;
        for (i = 0; i < list.length; i++) {
            out.controllers.push({
                id: controllerId(list[i]),
                name: layerName(list[i]),
                ownership: controllerOwnership(list[i])
            });
        }
        out.flags.hasComp = true;

        var ctl = pickController(comp);
        if (ctl) {
            var stableId = controllerId(ctl);
            try { reconcileManagedEffectNames(comp, ctl); } catch (ignoreReconcile) {}
            ctl = findControllerById(comp, stableId) || ctl;
            var data = buildControllerData(comp, ctl);
            out.controls = data.controls;
            out.switches = data.switches;
            out.colors = data.colors;
            out.controller = {
                id: controllerId(ctl),
                name: layerName(ctl),
                ownership: controllerOwnership(ctl),
                sourceId: controllerSourceId(ctl),
                layerId: layerId(ctl),
                index: ctl.index,
                switchCount: data.switches.length,
                colorCount: data.colors.length,
                linkedLayerCount: data.linkedLayerCount,
                linkedLinkCount: data.linkedLinkCount,
                effectCount: data.controls.length
            };
            out.flags.hasController = true;
        }
        out.targets = listTargets(comp);
        out.selection = selectionSummary(comp, ctl, false);
        out.flags.canAdopt = out.selection.canAdopt;
        out.flags.canRepair = out.selection.canRepair;
        out.loadables.controllers = out.controllers.length;
        if (!out.controller && !out.essential) out.loadables.essentials = countEssentialPrecomps(comp);
        return out;
    }

    function pollState() {
        var comp = followedComp();
        var activeNow = activeComp();
        var out = {
            version: VERSION,
            buildId: BUILD_ID,
            hasComp: false,
            comp: null,
            locked: !!LOCK,
            pinned: false,
            controllers: [],
            controller: null,
            effects: [],
            selection: { layerCount: 0, layerIds: [], propertyCount: 0, shapeLayerCount: 0 },
            selectedMaster: null,
            selectedEssential: null,
            signature: ""
        };
        if (!comp) { out.signature = "none"; return out; }

        out.hasComp = true;
        out.locked = !!LOCK;
        out.pinned = !!(LOCK && (!activeNow || String(activeNow.id) !== String(comp.id)));
        out.comp = { id: comp.id, name: comp.name };
        var list = controllerLayers(comp), i;
        for (i = 0; i < list.length; i++) {
            out.controllers.push({ id: controllerId(list[i]), name: layerName(list[i]), ownership: controllerOwnership(list[i]) });
        }
        var ctl = pickController(comp);
        if (ctl) out.controller = { id: controllerId(ctl), name: layerName(ctl), ownership: controllerOwnership(ctl), effectCount: 0 };
        if (ctl) {
            var parade = ctl.property("ADBE Effect Parade");
            if (parade) {
                for (i = 1; i <= parade.numProperties; i++) {
                    var fx = parade.property(i);
                    out.effects.push({ name: fx.name, index: i, matchName: fx.matchName });
                }
            }
        }

        var layers = comp.selectedLayers || [], ids = [], propCount = 0, shapeCount = 0;
        for (i = 0; i < layers.length; i++) {
            ids.push(String(layerId(layers[i])));
            try { propCount += (layers[i].selectedProperties || []).length; } catch (ignore) {}
            if (layers[i] instanceof ShapeLayer) shapeCount++;
        }
        out.selection = {
            layerCount: layers.length,
            layerIds: ids,
            propertyCount: propCount,
            shapeLayerCount: shapeCount
        };
        // The panel auto-loads a Master Control or Essential Properties precomp
        // only when the Timeline selection is exactly one of those layers.
        // Multi-selection (for example while rigging artwork) stays untouched.
        if (layers.length === 1 && isController(layers[0])) {
            out.selectedMaster = { id: controllerId(layers[0]), name: layerName(layers[0]) };
        } else if (layers.length === 1 && layerHasOverrideGroup(layers[0])) {
            var pickedLayer = layers[0];
            if (essentialControlsForLayer(comp, pickedLayer).length) {
                var pickedSource = "";
                try { if (pickedLayer.source && pickedLayer.source instanceof CompItem) pickedSource = String(pickedLayer.source.name); } catch (ignorePickedSource) {}
                out.selectedEssential = {
                    layerId: layerId(pickedLayer),
                    name: layerName(pickedLayer),
                    sourceName: pickedSource
                };
            }
        }

        var sig = [];
        sig.push("c" + comp.id);
        sig.push("ctl" + (ctl ? controllerId(ctl) : "none"));
        if (ESSENTIAL_COMP_ID !== null && String(ESSENTIAL_COMP_ID) === String(comp.id) && ESSENTIAL_LAYER_ID !== null) {
            sig.push("ess" + ESSENTIAL_LAYER_ID);
        }
        for (i = 0; i < out.effects.length; i++) sig.push(out.effects[i].name + "/" + out.effects[i].matchName);
        if (LOCK) sig.push("act" + (activeNow ? activeNow.id : "none"));
        out.signature = sig.join("|");
        return out;
    }

    function publishStatus(targetId) {
        var comp = sessionComp();
        var out = {
            ok: true,
            target: null,
            targets: [],
            entries: [],
            pushedCount: 0,
            totalCount: 0,
            eligibleCount: 0
        };
        if (!comp) return out;
        var ctl = pickController(comp);
        var target = targetId ? findProjectItemById(targetId) : comp;
        if (!(target instanceof CompItem)) target = comp;
        out.target = { id: target.id, name: target.name, isActive: target.id === comp.id };
        out.targets = listTargets(comp);
        if (!ctl) return out;
        var entries = essentialEntries(ctl, target);
        for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            var pushed = essentialActuallyPresent(ctl, entry, target);
            var canPush = canPushEssentialProperty(entry.property, target);
            out.entries.push({
                name: entry.name,
                kind: entry.kind,
                type: entry.type,
                key: entry.key,
                effectIndex: entry.effectIndex,
                matchName: entry.matchName,
                pushed: pushed,
                canPush: canPush
            });
            out.totalCount++;
            if (pushed) out.pushedCount++;
            if (canPush && !pushed) out.eligibleCount++;
        }
        return out;
    }

    function targetCompById(id) {
        var comp = sessionComp();
        if (!id) return comp;
        var item = findProjectItemById(id);
        return (item instanceof CompItem) ? item : comp;
    }

    /* ============================================================
       Selection helpers
       ============================================================ */

    function selectLayerOnly(comp, layer) {
        if (!comp || !layer) return;
        for (var i = 1; i <= comp.numLayers; i++) {
            try { comp.layer(i).selected = false; } catch (ignore) {}
        }
        try { layer.selected = true; } catch (ignore2) {}
    }
    function clearSelectedProperties(comp) {
        if (!comp) return;
        var layers = [];
        try { layers = comp.selectedLayers || []; } catch (e) {}
        for (var i = 0; i < layers.length; i++) {
            var props = [];
            try { props = layers[i].selectedProperties || []; } catch (e2) {}
            for (var j = 0; j < props.length; j++) {
                try { props[j].selected = false; } catch (ignore) {}
            }
        }
    }
    function findLayerForProperty(comp, prop) {
        return findOwningLayer(comp, prop);
    }
    function colorNavigationTarget(prop) {
        if (!prop) return null;
        try {
            var p = prop;
            while (p && p.parentProperty) {
                p = p.parentProperty;
                if (!p) break;
                var mn = p.matchName || "";
                if (mn === "ADBE Vector Graphic - Fill" || mn === "ADBE Vector Graphic - Stroke") return p;
            }
        } catch (e) {}
        return prop;
    }
    function selectColorProperty(comp, prop) {
        if (!comp || !prop) return;
        clearSelectedProperties(comp);
        var layer = findLayerForProperty(comp, prop), target = colorNavigationTarget(prop);
        for (var i = 1; i <= comp.numLayers; i++) {
            try { comp.layer(i).selected = false; } catch (ignore) {}
        }
        if (layer) {
            try { layer.selected = true; } catch (ignoreLayer) {}
        }
        try { target.selected = true; } catch (e) {
            try { prop.selected = true; } catch (ignoreProp) {}
        }
    }
    function focusEffectControls(comp, ctl, effectName) {
        if (!ctl) return;
        focusCompInViewer(comp);
        if (comp) {
            for (var i = 1; i <= comp.numLayers; i++) {
                try { comp.layer(i).selected = false; } catch (ignoreLayer) {}
            }
        }
        try { ctl.selected = true; } catch (ignoreCtl) {}
        if (effectName) {
            var fx = findEffect(ctl, effectName);
            if (fx) { try { fx.selected = true; } catch (ignoreFx) {} }
        }
        try {
            var cmd = app.findMenuCommandId("Open Effect Controls");
            if (cmd) app.executeCommand(cmd);
        } catch (ignorePanel) {}
    }
    // Select a layer and one property in the Timeline, then use AE's reveal
    // commands so the layer actually expands. Selecting a property by script
    // alone marks it selected without twirling open the layer/effect groups.
    function revealPropertyInTimeline(comp, layer, prop) {
        if (!comp || !layer || !prop) return;
        // While pinned to another composition, keep the user's viewer where it is.
        if (LOCK && app.project.activeItem !== comp) return;
        try { if (app.project.activeItem !== comp) comp.openInViewer(); } catch (ignoreActive) {}
        clearSelectedProperties(comp);
        selectLayerOnly(comp, layer);
        try { prop.selected = true; } catch (ignoreProp) {}
        var numKeys = 0;
        try { numKeys = prop.numKeys || 0; } catch (ignoreNumKeys) { numKeys = 0; }
        if (numKeys > 0) {
            // Reveal Properties with Keyframes (Animation > U). Reset the
            // modified-properties filter twice first so repeated calls from the
            // CEP panel context stay idempotent instead of toggling off.
            try {
                var cmdModified = app.findMenuCommandId("Reveal All Modified Properties");
                var cmdKeyed = app.findMenuCommandId("Reveal Properties with Keyframes");
                if (cmdModified) {
                    app.executeCommand(cmdModified);
                    app.executeCommand(cmdModified);
                }
                if (cmdKeyed) app.executeCommand(cmdKeyed);
            } catch (ignoreRevealCmd) {}
        } else {
            // No keyframes yet (static switch): try the Properties panel's
            // Reveal in Timeline command as a best-effort; selection is set above.
            try {
                var cmdReveal = app.findMenuCommandId("Reveal in Timeline");
                if (cmdReveal) app.executeCommand(cmdReveal);
            } catch (ignoreRevealCmd2) {}
        }
    }
    function linkedStateLayers(comp, controllerName, controlName, entry, labelIndex) {
        var out = [], wanted = stateWantedValue(entry, labelIndex),
            layerNeedle = 'thisComp.layer("' + esc(controllerName) + '")',
            effectNeedle = 'effect("' + esc(controlName) + '")';
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i),
                o = layer.property("ADBE Transform Group").property("ADBE Opacity");
            if (!o || !o.expression) continue;
            if (o.expression.indexOf("// MINI CHARACTER TOOLKIT") !== 0 ||
                o.expression.indexOf(layerNeedle) < 0 || o.expression.indexOf(effectNeedle) < 0) continue;
            var m = o.expression.match(/choice == (\d+)/);
            if (m && parseInt(m[1], 10) === wanted) out.push(layer);
        }
        return out;
    }

    function currentContext() {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var ctl = pickController(comp);
        if (!ctl) throw new Error("Create or choose a Master Control first.");
        return { comp: comp, ctl: ctl };
    }
    function getSwitchEntry(ctl, name) {
        var reg = readRegistry(ctl), ix = regIndex(reg, name);
        if (ix < 0) throw new Error("SwitchyItchy could not find that Switch.");
        return { reg: reg, index: ix, entry: reg[ix] };
    }
    function layersFromIds(comp, ids, ctl) {
        var out = [];
        if (!ids || !ids.length) return out;
        for (var i = 0; i < ids.length; i++) {
            for (var j = 1; j <= comp.numLayers; j++) {
                var layer = comp.layer(j);
                if (layerId(layer) === ids[i]) {
                    if (!ctl || layer !== ctl) out.push(layer);
                    break;
                }
            }
        }
        return out;
    }
    function uniqueLabels(layers, existing) {
        var used = {}, out = [], i;
        for (i = 0; i < existing.length; i++) used[String(existing[i]).toLowerCase()] = true;
        for (i = 0; i < layers.length; i++) {
            var b = safeLabel(layers[i].name), x = b, k = 2;
            while (used[x.toLowerCase()]) x = b + " " + k++;
            used[x.toLowerCase()] = true;
            out.push(x);
        }
        return out;
    }
    function nextEmptyItemName(labels) {
        var base = "New Item", used = {}, i, n = base, k = 2;
        for (i = 0; i < labels.length; i++) used[String(labels[i]).toLowerCase()] = true;
        while (used[n.toLowerCase()]) n = base + " " + k++;
        return n;
    }

    /* ============================================================
       Controller actions
       ============================================================ */

    function actionCreateController(p) {
        requireAuthoringContext();
        LOCK = null;
        var comp = activeComp();
        if (!comp) throw new Error("Open a composition first.");
        markFollowedComp(comp);
        var created;
        app.beginUndoGroup("Create SwitchyItchy Control");
        try {
            created = createCharacterController(comp, p.name);
        } finally {
            app.endUndoGroup();
        }
        CURRENT_ID = controllerId(created);
        ESSENTIAL_COMP_ID = null;
        ESSENTIAL_LAYER_ID = null;
        return SI_ok({ message: 'Created Master Control “' + created.name + '”.' });
    }

    function actionAdoptSelected() {
        requireAuthoringContext();
        LOCK = null;
        var comp = activeComp();
        if (!comp) throw new Error("Open a composition first.");
        markFollowedComp(comp);
        var layers = comp.selectedLayers || [];
        if (layers.length === 0) throw new Error("Select a layer first.\n\nChoose the layer you want to use as your Master Control, then click Use Selected.");
        if (layers.length !== 1) throw new Error("Select only one layer.\n\nUse Selected needs a single layer to become the Master Control.");
        var layer = layers[0];
        if (!canAdoptControlLayer(layer)) throw new Error("The selected layer cannot host Effect Controls or is already a SwitchyItchy Control.");
        var ctl;
        app.beginUndoGroup("Use Own Layer as SwitchyItchy Control");
        try {
            ctl = adoptControlLayer(comp, layer);
        } finally {
            app.endUndoGroup();
        }
        CURRENT_ID = controllerId(ctl);
        ESSENTIAL_COMP_ID = null;
        ESSENTIAL_LAYER_ID = null;
        return SI_ok({ message: 'Using “' + layerName(ctl) + '” as the Master Control.' });
    }

    function actionRenameController(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var ctl = pickController(comp);
        if (!ctl) throw new Error("Choose a Master Control first.");
        var old = ctl.name, newName = trimText(p.name);
        if (!newName) throw new Error("Enter a name.");
        if (newName === old) return SI_ok({ message: "" });
        if (findLayerByName(comp, newName)) throw new Error('A layer named "' + newName + '" already exists.');
        var stable = controllerId(ctl);
        app.beginUndoGroup("Rename SwitchyItchy Control");
        try {
            var captured = [],
                oldNeedle = 'thisComp.layer("' + esc(old) + '")',
                newNeedle = 'thisComp.layer("' + esc(newName) + '")';
            for (var i = 1; i <= comp.numLayers; i++) {
                walkProperties(comp.layer(i), function (prop) {
                    try {
                        if (prop.canSetExpression && prop.expression &&
                            prop.expression.indexOf("// MINI CHARACTER TOOLKIT") === 0 &&
                            prop.expression.indexOf(oldNeedle) >= 0) {
                            captured.push({ p: prop, x: prop.expression.split(oldNeedle).join(newNeedle) });
                        }
                    } catch (ignore) {}
                });
            }
            ctl.name = newName;
            var fresh = findControllerById(comp, stable);
            if (!fresh) throw new Error("Could not reacquire the renamed Master Control.");
            for (i = 0; i < captured.length; i++) captured[i].p.expression = captured[i].x;
            CURRENT_ID = stable;
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Renamed Master Control to “' + newName + '”.' });
    }

    function actionRemoveController(p) {
        var comp = sessionComp();
        var ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Master Control first.");
        var controlName = ctl.name, stableId = controllerId(ctl), sourceId = controllerSourceId(ctl),
            ownership = controllerOwnership(ctl), isUserOwned = ownership === "USER";
        if (!p.force) {
            var message = isUserOwned
                ? "Switches and Colors will be removed; the layer itself stays."
                : "All controls and the Master Control layer will be deleted.";
            return SI_confirm(message, isUserOwned ? "Remove from SwitchyItchy" : "Remove Master Control");
        }
        app.beginUndoGroup(isUserOwned ? "Remove Layer from SwitchyItchy" : "Remove SwitchyItchy Master Control");
        try {
            var switchReg = readRegistry(ctl), colorReg = readColourRegistry(ctl), i;
            for (i = 1; i <= comp.numLayers; i++) {
                walkProperties(comp.layer(i), function (prop) {
                    try {
                        var x = prop.expression || "",
                            needle = 'thisComp.layer("' + esc(controlName) + '")';
                        if (!prop.canSetExpression || !x || x.indexOf("// MINI CHARACTER TOOLKIT") !== 0 ||
                            x.indexOf(needle) < 0) return;
                        var isColor = x.indexOf("// MINI CHARACTER TOOLKIT COLOR") === 0, value = null;
                        if (isColor) { try { value = prop.value; } catch (ignoreValue) {} }
                        prop.expression = "";
                        if (isColor && value !== null) {
                            try { prop.setValue(value); } catch (ignoreSetColor) {}
                        } else {
                            try { prop.setValue(100); } catch (ignoreSetOpacity) {}
                        }
                    } catch (ignoreProperty) {}
                });
            }
            var list = controllerLayers(comp), target = null;
            for (i = 0; i < list.length; i++) if (controllerId(list[i]) === stableId) { target = list[i]; break; }
            if (!target) throw new Error("SwitchyItchy could not reacquire that Master Control.");
            if (isUserOwned) {
                for (i = 0; i < switchReg.length; i++) {
                    var switchFx = findEffect(target, switchReg[i].name);
                    if (switchFx) { try { switchFx.remove(); } catch (ignoreSwitchFx) {} }
                }
                for (i = 0; i < colorReg.length; i++) {
                    var colorFx = findEffect(target, colorReg[i]);
                    if (colorFx) { try { colorFx.remove(); } catch (ignoreColorFx) {} }
                }
                clearMctControllerMetadata(target);
            } else {
                var ownedSource = sourceId !== null ? findProjectItemById(sourceId) : null;
                target.remove();
                if (ownedSource && !projectItemIsUsed(ownedSource)) {
                    try { ownedSource.remove(); } catch (ignoreSourceRemove) {}
                }
            }
        } finally {
            app.endUndoGroup();
        }
        CURRENT_ID = null;
        return SI_ok({
            message: isUserOwned
                ? 'Removed “' + controlName + '” from SwitchyItchy.'
                : 'Removed Master Control “' + controlName + '”.'
        });
    }

    function actionRepairSelected() {
        requireAuthoringContext();
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var layers = comp.selectedLayers || [];
        if (layers.length !== 1) throw new Error("Select exactly one master-controller layer first.");
        var result;
        app.beginUndoGroup("Repair SwitchyItchy Master Control");
        try {
            result = repairSelectedMasterControl(comp, layers[0]);
        } finally {
            app.endUndoGroup();
        }
        CURRENT_ID = controllerId(result.layer);
        var message = result.identityRestored ? "Master-controller identity restored." : "Master-controller identity was already present.";
        if (!result.hadSwitch && !result.hadColour && !result.hadEssential) {
            message += " Existing registries were not found; managed effects may need to be re-linked manually.";
        }
        return SI_ok({ message: message });
    }

    function actionSelectController(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var ctl = p.id ? findControllerById(comp, p.id) : pickController(comp);
        if (!ctl) throw new Error("Choose a Master Control first.");
        CURRENT_ID = controllerId(ctl);
        focusCompInViewer(comp);
        selectLayerOnly(comp, ctl);
        return SI_ok({ silent: true });
    }

    function actionRevealController() {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Master Control first.");
        focusEffectControls(comp, ctl, null);
        return SI_ok({ silent: true });
    }

    function actionRevealLayer(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var layer = findLayerById(comp, p && p.layerId);
        if (!layer) throw new Error("That layer is no longer available.");
        focusEffectControls(comp, layer, null);
        return SI_ok({ silent: true });
    }

    function actionFocusEffect(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Master Control first.");
        focusEffectControls(comp, ctl, p.name);
        return SI_ok({ silent: true });
    }

    /* ============================================================
       Switch actions
       ============================================================ */

    function actionLoadSelectedController() {
        LOCK = null;
        var comp = activeComp();
        if (!comp) throw new Error("Open a composition first.");
        markFollowedComp(comp);
        var layers = [], found = null, essentialLayer = null, i;
        try { layers = comp.selectedLayers || []; } catch (ignore) {}
        for (i = 0; i < layers.length; i++) {
            if (isController(layers[i])) {
                if (found) throw new Error("Select only one layer to load.");
                found = layers[i];
                continue;
            }
            if (essentialControlsForLayer(comp, layers[i]).length) {
                if (essentialLayer) throw new Error("Select only one layer to load.");
                essentialLayer = layers[i];
            }
        }
        if (found && essentialLayer) throw new Error("Select either a Master Control or a precomp with Essential Properties, not both.");
        if (essentialLayer) {
            ESSENTIAL_COMP_ID = comp.id;
            ESSENTIAL_LAYER_ID = essentialLayer.id;
            return SI_ok({ message: "Loaded Essential Properties from “" + layerName(essentialLayer) + "”." });
        }
        if (found) {
            ESSENTIAL_COMP_ID = null;
            ESSENTIAL_LAYER_ID = null;
            CURRENT_ID = controllerId(found);
            return SI_ok({ message: "Loaded “" + layerName(found) + "”." });
        }
        throw new Error("Select a Master Control layer or a published precomp layer in the Timeline, then click Load.");
    }

    /* ============================================================
       Load Control picker
       ============================================================ */

    function compById(id) {
        var item = findProjectItemById(id);
        return (item && item instanceof CompItem) ? item : null;
    }

    function projectFolderPath(item) {
        var parts = [], folder = null;
        try { folder = item ? item.parentFolder : null; } catch (ignoreFolder) { folder = null; }
        var root = null;
        try { root = app.project.rootFolder; } catch (ignoreRoot) { root = null; }
        var guard = 0;
        while (folder && guard < 64) {
            if (root && folder === root) break;
            var name = "";
            try { name = String(folder.name || ""); } catch (ignoreName) { name = ""; }
            if (!name || name === "Root") break;
            parts.unshift(name);
            var next = null;
            try { next = folder.parentFolder; } catch (ignoreParent) { next = null; }
            if (!next || next === folder) break;
            folder = next;
            guard++;
        }
        return parts.join(" / ");
    }

    // Cheap pre-check before the heavier essentialControlsForLayer inspection:
    // only precomp layers with Layer Overrides can expose Essential Properties.
    function layerHasOverrideGroup(layer) {
        if (!layer) return false;
        try {
            var group = layer.property("ADBE Layer Overrides");
            if (!group) return false;
            return group.numProperties > 0;
        } catch (ignoreGroup) {
            return false;
        }
    }

    function essentialLoadedForComp(comp) {
        return !!(comp && ESSENTIAL_LAYER_ID !== null && ESSENTIAL_COMP_ID !== null && String(ESSENTIAL_COMP_ID) === String(comp.id));
    }

    function loadableItemsForComp(comp) {
        var items = [], i;
        if (!comp) return items;
        var essentialActive = essentialLoadedForComp(comp);
        var list = controllerLayers(comp);
        for (i = 0; i < list.length; i++) {
            var ctl = list[i], count = 0;
            try { count = readRegistry(ctl).length + readColourRegistry(ctl).length; } catch (ignoreCount) {}
            items.push({
                kind: "controller",
                compId: comp.id,
                controllerId: controllerId(ctl),
                layerId: layerId(ctl),
                name: layerName(ctl),
                ownership: controllerOwnership(ctl),
                count: count,
                current: !essentialActive && String(CURRENT_ID) === String(controllerId(ctl))
            });
        }
        for (i = 1; i <= comp.numLayers; i++) {
            var layer = null;
            try { layer = comp.layer(i); } catch (ignoreLayer) { layer = null; }
            if (!layer || isController(layer)) continue;
            if (!layerHasOverrideGroup(layer)) continue;
            var controls = essentialControlsForLayer(comp, layer);
            if (!controls.length) continue;
            var sourceName = "";
            try { if (layer.source && layer.source instanceof CompItem) sourceName = String(layer.source.name); } catch (ignoreSource) {}
            items.push({
                kind: "essential",
                compId: comp.id,
                layerId: layerId(layer),
                name: layerName(layer),
                sourceName: sourceName,
                count: controls.length,
                current: essentialActive && String(ESSENTIAL_LAYER_ID) === String(layerId(layer))
            });
        }
        return items;
    }

    // Project compositions that contain at least one Master Control or
    // published Essential Properties precomp layer.
    function projectLoadableComps() {
        var out = [], i, j;
        var project = app.project;
        if (!project) return out;
        for (i = 1; i <= project.numItems; i++) {
            var item = project.item(i);
            if (!(item instanceof CompItem)) continue;
            var controllerCount = 0, essentialCount = 0;
            for (j = 1; j <= item.numLayers; j++) {
                var layer = null;
                try { layer = item.layer(j); } catch (ignoreLayer) { layer = null; }
                if (!layer) continue;
                if (isController(layer)) { controllerCount++; continue; }
                if (!layerHasOverrideGroup(layer)) continue;
                if (essentialControlsForLayer(item, layer).length) essentialCount++;
            }
            if (controllerCount || essentialCount) out.push({
                id: item.id,
                name: item.name,
                folder: projectFolderPath(item),
                controllerCount: controllerCount,
                essentialCount: essentialCount
            });
        }
        return out;
    }

    function selectedLoadTarget(comp) {
        if (!comp) return null;
        var layers = [];
        try { layers = comp.selectedLayers || []; } catch (ignoreSel) {}
        if (layers.length !== 1) return null;
        var layer = layers[0];
        if (isController(layer)) {
            var cid = controllerId(layer);
            return {
                target: { kind: "controller", compId: comp.id, controllerId: cid, layerId: layerId(layer), name: layerName(layer) },
                sameAsCurrent: !essentialLoadedForComp(comp) && String(CURRENT_ID) === String(cid)
            };
        }
        if (!layerHasOverrideGroup(layer)) return null;
        var controls = essentialControlsForLayer(comp, layer);
        if (!controls.length) return null;
        return {
            target: { kind: "essential", compId: comp.id, layerId: layerId(layer), name: layerName(layer) },
            sameAsCurrent: essentialLoadedForComp(comp) && String(ESSENTIAL_LAYER_ID) === String(layerId(layer))
        };
    }

    function openCompById(compId) {
        var requested = compById(compId);
        if (!requested) throw new Error("That composition is no longer available.");
        var current = activeComp();
        if (current && String(current.id) === String(requested.id)) return current;
        try { requested.openInViewer(); } catch (openErr) {}
        var opened = activeComp();
        return (opened && String(opened.id) === String(requested.id)) ? opened : requested;
    }

    function actionLoadPick(p) {
        p = p || {};
        if (p.project === true) {
            var activeProjectPick = activeComp();
            return SI_ok({
                probe: false,
                project: true,
                hasComp: false,
                comp: null,
                activeCompId: activeProjectPick ? activeProjectPick.id : null,
                selection: { layerCount: 0, target: null, sameAsCurrent: false, canDirect: false },
                items: [],
                comps: projectLoadableComps(),
                includeState: false,
                silent: true
            });
        }
        var comp = activeComp(), openedComp = false;
        if (p.compId !== undefined && p.compId !== null && p.compId !== "") {
            var beforeId = comp ? String(comp.id) : "";
            comp = openCompById(p.compId);
            openedComp = beforeId !== String(comp.id);
        }
        // Opening another composition makes it the panel's active comp; clear
        // the previous target so the opened comp resolves fresh (picker etc.).
        if (openedComp) {
            markFollowedComp(comp);
            CURRENT_ID = null;
            ESSENTIAL_COMP_ID = null;
            ESSENTIAL_LAYER_ID = null;
        }
        var probeOnly = p.probe === true;
        var sel = selectedLoadTarget(comp);
        var layerCount = 0;
        if (comp) { try { layerCount = (comp.selectedLayers || []).length; } catch (ignoreCount) {} }
        var out = {
            probe: probeOnly,
            hasComp: !!comp,
            openedComp: openedComp,
            comp: comp ? { id: comp.id, name: comp.name } : null,
            selection: {
                layerCount: layerCount,
                target: sel ? sel.target : null,
                sameAsCurrent: sel ? !!sel.sameAsCurrent : false,
                canDirect: !!(sel && !sel.sameAsCurrent)
            },
            items: [],
            comps: [],
            activeCompId: null
        };
        var activeEnd = activeComp();
        out.activeCompId = activeEnd ? activeEnd.id : null;
        if (probeOnly) {
            out.includeState = false;
            return SI_ok(out);
        }
        if (comp) out.items = loadableItemsForComp(comp);
        if (!comp || !out.items.length) out.comps = projectLoadableComps();
        return SI_ok(out);
    }

    function actionLoadTarget(p) {
        LOCK = null;
        p = p || {};
        var comp = activeComp();
        if (p.compId !== undefined && p.compId !== null && p.compId !== "") comp = openCompById(p.compId);
        if (!comp) throw new Error("Open a composition first.");
        markFollowedComp(comp);
        var kind = String(p.kind || "");
        if (kind === "essential") {
            var layer = findLayerById(comp, p.layerId);
            if (!layer) throw new Error("That layer is no longer available.");
            if (!essentialControlsForLayer(comp, layer).length) throw new Error("That layer no longer has Essential Properties.");
            ESSENTIAL_COMP_ID = comp.id;
            ESSENTIAL_LAYER_ID = layer.id;
            selectLayerOnly(comp, layer);
            return SI_ok({ message: "Loaded Essential Properties from “" + layerName(layer) + "”." });
        }
        if (kind === "controller") {
            var ctl = findControllerById(comp, p.controllerId);
            if (!ctl) throw new Error("That Master Control is no longer available.");
            ESSENTIAL_COMP_ID = null;
            ESSENTIAL_LAYER_ID = null;
            CURRENT_ID = controllerId(ctl);
            selectLayerOnly(comp, ctl);
            return SI_ok({ message: "Loaded “" + layerName(ctl) + "”." });
        }
        throw new Error("Choose a control to load.");
    }

    function actionSetPanelLock(p) {
        p = p || {};
        var comp = compById(p.compId);
        if (!comp) throw new Error("The composition to lock is no longer available.");
        if (p.kind === "controller") {
            var ctl = findControllerById(comp, p.id);
            if (!ctl) throw new Error("The Master Control to lock is no longer available.");
            LOCK = { kind: "controller", compId: comp.id, id: controllerId(ctl), name: layerName(ctl) };
            CURRENT_ID = controllerId(ctl);
            ESSENTIAL_COMP_ID = null;
            ESSENTIAL_LAYER_ID = null;
        } else if (p.kind === "essential") {
            var layer = findLayerById(comp, p.layerId);
            if (!layer || !layerHasOverrideGroup(layer) || !essentialControlsForLayer(comp, layer).length) {
                throw new Error("That Essential Properties precomp is no longer available.");
            }
            LOCK = { kind: "essential", compId: comp.id, layerId: layer.id, name: layerName(layer) };
            ESSENTIAL_COMP_ID = comp.id;
            ESSENTIAL_LAYER_ID = layer.id;
        } else {
            throw new Error("Choose a control to lock.");
        }
        return SI_ok({ silent: true, includeState: false });
    }

    function actionClearPanelLock() {
        LOCK = null;
        return SI_ok({ silent: true, includeState: false });
    }

    // Lightweight read-only lookup used while the Load Control picker is open.
    function actionActiveCompInfo() {
        var comp = activeComp();
        return SI_ok({ comp: comp ? { id: comp.id, name: comp.name } : null, silent: true, includeState: false });
    }

    // Called when an unlocked panel follows a new active composition:
    // one loadable target auto-loads, several open the picker, none shows the
    // splash. A single Timeline-selected loadable layer is left to poll
    // selection auto-load so selection always beats the picker.
    function actionAutoLoadForComp() {
        if (LOCK) return SI_ok({ action: "none", silent: true, includeState: false });
        var comp = activeComp();
        if (!comp) return SI_ok({ action: "none", silent: true, includeState: false });
        var selected = [];
        try { selected = comp.selectedLayers || []; } catch (ignoreSel) { selected = []; }
        if (selected.length === 1) {
            var picked = selected[0];
            if (isController(picked)) return SI_ok({ action: "none", silent: true, includeState: false });
            if (layerHasOverrideGroup(picked) && essentialControlsForLayer(comp, picked).length) {
                return SI_ok({ action: "none", silent: true, includeState: false });
            }
        }
        var items = loadableItemsForComp(comp);
        if (!items.length) return SI_ok({ action: "none", silent: true, includeState: false });
        if (items.length === 1) {
            var one = items[0];
            markFollowedComp(comp);
            if (one.kind === "controller") {
                ESSENTIAL_COMP_ID = null;
                ESSENTIAL_LAYER_ID = null;
                CURRENT_ID = one.controllerId;
            } else {
                ESSENTIAL_COMP_ID = comp.id;
                ESSENTIAL_LAYER_ID = one.layerId;
            }
            return SI_ok({ action: "loaded", kind: one.kind, layerId: one.layerId, controllerId: one.controllerId || "", name: one.name, silent: true });
        }
        return SI_ok({ action: "picker", compId: comp.id, compName: comp.name, count: items.length, silent: true, includeState: false });
    }

    function actionCreateSwitch(p) {
        requireAuthoringContext();
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var name = trimText(p.name);
        if (!name) throw new Error("Enter a Switch name.");
        var type = p.type === "slider" ? "slider" : "dropdown";
        var reg = readRegistry(ctl);
        if (regIndex(reg, name) >= 0 || findEffect(ctl, name)) throw new Error('Control "' + name + '" already exists.');
        var layers = layersFromIds(comp, p.layerIds, ctl);
        if (!layers.length) {
            layers = [];
            var selected = comp.selectedLayers || [];
            for (var s = 0; s < selected.length; s++) if (selected[s] !== ctl) layers.push(selected[s]);
        }
        var inc = !!p.none;
        if (p.none === "true") inc = true;
        if (!layers.length && p.empty) {
            var emptyLabels = (inc ? ["None"] : []).concat(["Item 1"]);
            var stableEmptyId = controllerId(ctl), emptyRange = { minimum: 0, maximum: Math.max(0, emptyLabels.length - 1) };
            app.beginUndoGroup("Create Empty Switch Control");
            try {
                if (type === "dropdown") createDropdown(ctl, name, emptyLabels.slice(0));
                else createSlider(ctl, name, emptyRange.minimum, emptyRange.maximum);
                ctl = findControllerById(comp, stableEmptyId) || ctl;
                var emptyReg = readRegistry(ctl);
                emptyReg.push({
                    name: name,
                    type: type,
                    includeNone: false,
                    labels: emptyLabels,
                    effectIndex: findEffect(ctl, name).propertyIndex
                });
                writeRegistry(ctl, emptyReg);
                if (p.insertAt !== undefined && p.insertAt !== null) {
                    try { moveManagedControl(comp, ctl, name, parseInt(p.insertAt, 10)); } catch (ignoreMoveEmpty) {}
                }
            } catch (emptyError) {
                try {
                    ctl = findControllerById(comp, stableEmptyId) || ctl;
                    var failedEmpty = findEffect(ctl, name);
                    if (failedEmpty) failedEmpty.remove();
                } catch (ignoreEmptyRollback) {}
                throw emptyError;
            } finally {
                app.endUndoGroup();
            }
            return SI_ok({ message: 'Created empty Switch “' + name + '”.' });
        }
        if (!layers.length) throw new Error("No layers selected. Select artwork layers in the Timeline and try again.");
        var plan = prepareSwitchLayers(layers, ctl.name, name, null, p.force);
        if (plan.cancelled) return SI_confirm(plan.confirmMessage, "Replace Links");
        layers = plan.layers;
        if (!layers.length) {
            throw new Error("No selected artwork could be assigned." +
                (plan.foreign ? "\n\n" + plan.foreign + " layer(s) contain protected non-SwitchyItchy expressions." : ""));
        }
        var artLabels = uniqueLabels(layers, inc ? ["None"] : []);
        var labels = (inc ? ["None"] : []).concat(artLabels);
        var minimum = 0, maximum = Math.max(0, labels.length - 1), createdEffect = null, assigned = [];
        var stableId = controllerId(ctl), creationSucceeded = false;

        app.beginUndoGroup("Create Switch Control");
        try {
            createdEffect = type === "dropdown"
                ? createDropdown(ctl, name, labels.slice(0))
                : createSlider(ctl, name, minimum, maximum);
            for (var i = 0; i < layers.length; i++) {
                var value = stateWantedValue({ type: type }, i + (inc ? 1 : 0));
                if (!assignSwitchLayer(layers[i], ctl.name, name, value, type, minimum, maximum)) {
                    throw new Error(layers[i].name + " could not be assigned because its Opacity expression is not owned by SwitchyItchy.");
                }
                assigned.push(layers[i]);
            }
            ctl = findControllerById(comp, stableId) || ctl;
            reg = readRegistry(ctl);
            reg.push({ name: name, type: type, includeNone: false, labels: labels, effectIndex: findEffect(ctl, name).propertyIndex });
            writeRegistry(ctl, reg);
            if (p.insertAt !== undefined && p.insertAt !== null) {
                try { moveManagedControl(comp, ctl, name, parseInt(p.insertAt, 10)); } catch (ignoreMove) {}
            }
            creationSucceeded = true;
        } catch (e) {
            for (var j = 0; j < assigned.length; j++) {
                try {
                    var opacity = assigned[j].property("ADBE Transform Group").property("ADBE Opacity");
                    if (opacity && opacity.expression && opacity.expression.indexOf("// MINI CHARACTER TOOLKIT") === 0 &&
                        opacity.expression.indexOf('effect("' + esc(name) + '")') >= 0) {
                        opacity.expression = "";
                        opacity.setValue(100);
                    }
                } catch (ignore) {}
            }
            try {
                ctl = findControllerById(comp, stableId) || ctl;
                var rollbackEffect = findEffect(ctl, name);
                if (rollbackEffect) rollbackEffect.remove();
            } catch (ignore2) {}
            throw e;
        } finally {
            app.endUndoGroup();
        }
        if (!creationSucceeded) throw new Error("The Switch could not be created.");
        return SI_ok({ message: 'Created Switch “' + name + '” with ' + labels.length + ' item' + (labels.length === 1 ? "" : "s") + "." });
    }

    function rebuildSwitchAfterLabels(comp, ctl, switchName, entry, allLabels, oldCurrent, oldToNew, type, range, stableId) {
        var fx = findEffect(ctl, switchName);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        if (type === "dropdown") {
            fx = setDropdown(ctl, switchName, allLabels.slice(0));
            entry.effectIndex = fx.propertyIndex;
            if (oldCurrent !== null) {
                var mapped = oldToNew[Math.round(oldCurrent) - 1];
                var newValue = mapped === undefined ? Math.max(1, Math.min(allLabels.length, oldCurrent)) : mapped + 1;
                try { fx.property(1).setValue(newValue); } catch (ignoreMenu) {}
            }
        } else {
            updateSliderExpressions(comp, ctl.name, switchName, range.minimum, range.maximum);
            fx = findEffect(ctl, switchName);
            if (fx && oldCurrent !== null) {
                var sm = oldToNew[Math.round(oldCurrent)];
                var sv = sm === undefined ? oldCurrent : sm;
                sv = Math.max(range.minimum, Math.min(range.maximum, sv));
                try { fx.property(1).setValue(sv); } catch (ignoreSlider) {}
            }
        }
    }

    function actionAddItems(p) {
        requireAuthoringContext();
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var switchName = p.name;
        var found = getSwitchEntry(ctl, switchName), entry = found.entry, reg = found.reg;
        var type = entry.type || "dropdown";
        var layers = layersFromIds(comp, p.layerIds, ctl);
        if (!p.forceEmpty && !layers.length) {
            var selectedNow = comp.selectedLayers || [];
            for (var sn = 0; sn < selectedNow.length; sn++) if (selectedNow[sn] !== ctl) layers.push(selectedNow[sn]);
        }
        var insertAt = (p.insertAt === undefined || p.insertAt === null) ? entry.labels.length : parseInt(p.insertAt, 10);
        insertAt = Math.max(0, Math.min(entry.labels.length, insertAt));

        if (!layers.length) {
            if (!p.forceEmpty) {
                return SI_confirm("No artwork layers are selected.\n\nAdd an empty Item instead?", "Add Empty Item");
            }
            var labels = entry.labels.slice(0);
            var empty = nextEmptyItemName(labels);
            labels.splice(insertAt, 0, empty);
            app.beginUndoGroup("Add Empty SwitchyItchy Item");
            try {
                var oldCurrent = null;
                var fx0 = findEffect(ctl, switchName);
                if (fx0) { try { oldCurrent = fx0.property(1).value; } catch (ignoreCurrent) {} }
                var oldToNew = {}, i;
                for (i = 0; i < entry.labels.length; i++) oldToNew[i] = i < insertAt ? i : i + 1;
                var range = sliderRange({ labels: labels, type: type });
                var props = toolkitSwitchProperties(comp, ctl.name, switchName);
                for (i = 0; i < props.length; i++) {
                    var m = (props[i].expression || "").match(/choice == (\d+)/);
                    if (!m) continue;
                    var oldValue = parseInt(m[1], 10), oldIndex = type === "slider" ? oldValue : oldValue - 1;
                    if (oldIndex >= 0 && oldIndex < entry.labels.length) {
                        var newIndex = oldToNew[oldIndex];
                        props[i].expression = controlExpression(ctl.name, switchName,
                            stateWantedValue({ type: type }, newIndex), type, range.minimum, range.maximum);
                    } else if (type === "slider") {
                        props[i].expression = controlExpression(ctl.name, switchName, oldValue, type, range.minimum, range.maximum);
                    }
                }
                rebuildSwitchAfterLabels(comp, ctl, switchName, entry, labels, oldCurrent, oldToNew, type, range, controllerId(ctl));
                entry.labels = labels;
                entry.includeNone = false;
                writeRegistry(ctl, reg);
            } finally {
                app.endUndoGroup();
            }
            return SI_ok({ message: 'Added empty Item “' + empty + '”.' });
        }

        var plan = prepareSwitchLayers(layers, ctl.name, switchName, null, p.force);
        if (plan.cancelled) return SI_confirm(plan.confirmMessage, "Replace Links");
        layers = plan.layers;
        if (!layers.length) throw new Error("No selected layers could be added.");
        var proposed = uniqueLabels(layers, entry.labels);
        var all = entry.labels.slice(0);
        for (var j = 0; j < proposed.length; j++) all.splice(insertAt + j, 0, proposed[j]);

        app.beginUndoGroup("Add Items to Switch");
        try {
            var current = null, fx = findEffect(ctl, switchName);
            if (fx) { try { current = fx.property(1).value; } catch (ignore) {} }
            var map = {}, oldCount = entry.labels.length;
            for (var k = 0; k < oldCount; k++) map[k] = k < insertAt ? k : k + proposed.length;
            var newEntry = { type: type, labels: all };
            var newRange = sliderRange(newEntry);
            var linked = toolkitSwitchProperties(comp, ctl.name, switchName);
            for (k = 0; k < linked.length; k++) {
                var mm = (linked[k].expression || "").match(/choice == (\d+)/);
                if (!mm) continue;
                var ov = parseInt(mm[1], 10), oi = type === "slider" ? ov : ov - 1;
                if (oi >= 0 && oi < oldCount) {
                    var ni = map[oi];
                    linked[k].expression = controlExpression(ctl.name, switchName,
                        stateWantedValue(newEntry, ni), type, newRange.minimum, newRange.maximum);
                } else if (type === "slider") {
                    linked[k].expression = controlExpression(ctl.name, switchName, ov, type, newRange.minimum, newRange.maximum);
                }
            }
            rebuildSwitchAfterLabels(comp, ctl, switchName, entry, all, current, map, type, newRange, controllerId(ctl));
            var assigned = 0;
            for (k = 0; k < layers.length; k++) {
                var targetValue = stateWantedValue(newEntry, insertAt + k);
                if (assignSwitchLayer(layers[k], ctl.name, switchName, targetValue, type, newRange.minimum, newRange.maximum)) assigned++;
            }
            entry.labels = all;
            entry.includeNone = false;
            writeRegistry(ctl, reg);
        } catch (e) {
            throw e;
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({
            message: "Added " + layers.length + " item" + (layers.length === 1 ? "" : "s") +
                (plan.foreign ? " • " + plan.foreign + " protected" : "") + "."
        });
    }

    function actionRemoveSwitch(p) {
        var comp = sessionComp();
        var ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Switch first.");
        var reg = readRegistry(ctl), ix = regIndex(reg, p.name);
        if (ix < 0) throw new Error("SwitchyItchy could not find that Switch.");
        if (!p.force) return SI_confirm("Linked artwork will no longer be controlled by this Switch.", "Remove Switch");
        var linked = toolkitSwitchProperties(comp, ctl.name, p.name), fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        var fxIndex = fx.propertyIndex, fxMatch = fx.matchName;
        app.beginUndoGroup("Remove SwitchyItchy Switch");
        try {
            for (var i = 0; i < linked.length; i++) {
                linked[i].expression = "";
                try { linked[i].setValue(100); } catch (ignoreSet) {}
            }
            fx = findEffect(ctl, p.name);
            if (fx) fx.remove();
            reg.splice(ix, 1);
            writeRegistry(ctl, reg);
            removeEssentialKeys(ctl, [
                "Switch:" + p.name,
                "Slider:" + p.name,
                "Effect:" + fxIndex + ":" + fxMatch,
                "Effect:" + fxIndex + ":" + fxMatch + ":" + p.name
            ]);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Removed Switch “' + p.name + '”.' });
    }

    function actionRenameSwitch(p) {
        var comp = sessionComp();
        var ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose an existing Switch.");
        var oldName = p.name, newName = trimText(p.to);
        if (!newName) throw new Error("Enter the new Switch name.");
        if (newName === oldName) return SI_ok({ message: "" });
        var reg = readRegistry(ctl), ix = regIndex(reg, oldName);
        if (ix < 0) throw new Error("The Switch registry entry could not be found.");
        if (regIndex(reg, newName) >= 0 || findEffect(ctl, newName)) throw new Error('A control named "' + newName + '" already exists.');
        app.beginUndoGroup("Rename MCT Switch");
        try {
            var linked = toolkitSwitchProperties(comp, ctl.name, oldName), fx = findEffect(ctl, oldName);
            if (!fx) throw new Error("The Switch effect could not be found.");
            var essentialFxIndex = fx.propertyIndex, essentialFxMatch = fx.matchName;
            fx.name = newName;
            ctl = findController(comp, ctl.name);
            var verified = findEffect(ctl, newName);
            if (!verified) throw new Error('The control was not successfully renamed to "' + newName + '". Expressions were not changed.');
            try {
                for (var i = 0; i < linked.length; i++) {
                    linked[i].expression = linked[i].expression.split('effect("' + esc(oldName) + '")').join('effect("' + esc(newName) + '")');
                }
                reg[ix].name = newName;
                reg[ix].effectIndex = essentialFxIndex;
                writeRegistry(ctl, reg);
                replaceEssentialKey(ctl,
                    ["Switch:" + oldName, "Slider:" + oldName, "Effect:" + essentialFxIndex + ":" + essentialFxMatch + ":" + oldName],
                    "Effect:" + essentialFxIndex + ":" + essentialFxMatch);
            } catch (updateError) {
                ctl = findController(comp, ctl.name);
                var rollback = findEffect(ctl, newName);
                if (rollback) rollback.name = oldName;
                for (var j = 0; j < linked.length; j++) {
                    try {
                        linked[j].expression = linked[j].expression.split('effect("' + esc(newName) + '")').join('effect("' + esc(oldName) + '")');
                    } catch (ignore) {}
                }
                throw updateError;
            }
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Renamed Switch to “' + newName + '”.' });
    }

    function actionConvertSwitch(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var type = p.type === "slider" ? "slider" : "dropdown";
        var found = getSwitchEntry(ctl, p.name);
        var current = found.entry.type || "dropdown";
        if (current === type) return SI_ok({ message: "" });
        if (!p.force) {
            return SI_confirm(
                "Items, artwork links and keyframes are kept. If published, push it again.",
                "Convert"
            );
        }
        var stable = controllerId(ctl);
        app.beginUndoGroup("Convert SwitchyItchy Switch Type");
        try {
            convertSwitchType(comp, ctl, p.name, type);
            ctl = findControllerById(comp, stable) || ctl;
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Converted “' + p.name + '” to ' + (type === "slider" ? "Slider" : "Dropdown") + "." });
    }

    function actionRenameItem(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry, reg = found.reg;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        var newLabel = safeLabel(p.label);
        if (!trimText(p.label)) throw new Error("Enter a new Item name.");
        for (var i = 0; i < entry.labels.length; i++) {
            if (i !== index && entry.labels[i].toLowerCase() === newLabel.toLowerCase()) {
                throw new Error("That Item name already exists in this Switch.");
            }
        }
        app.beginUndoGroup("Rename SwitchyItchy Item");
        try {
            entry.labels[index] = newLabel;
            if ((entry.type || "dropdown") === "dropdown") {
                var fx = setDropdown(ctl, p.name, entry.labels.slice(0));
                entry.effectIndex = fx.propertyIndex;
            }
            writeRegistry(ctl, reg);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Renamed Item to “' + newLabel + '”.' });
    }

    function actionRemoveItem(p) {
        var comp = sessionComp();
        var ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Switch first.");
        var found = getSwitchEntry(ctl, p.name), entry = found.entry, reg = found.reg;
        var labelIndex = parseInt(p.index, 10);
        if (labelIndex < 0 || labelIndex >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        if (entry.labels.length <= 1) throw new Error("A Switch must contain at least one Item.");
        var itemName = entry.labels[labelIndex];
        if (!p.force) {
            return SI_confirm("Item numbering in this Switch will change.", "Remove Item");
        }
        var type = entry.type || "dropdown",
            removedValue = stateWantedValue(entry, labelIndex),
            linked = toolkitSwitchProperties(comp, ctl.name, p.name),
            oldCurrent = null,
            fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        var oldProp = fx.property(1), savedKeys = [];
        try { oldCurrent = oldProp.value; } catch (ignore) {}
        try {
            var oldKeyCount = oldProp.numKeys || 0;
            for (var ki = 1; ki <= oldKeyCount; ki++) {
                var kv = oldProp.keyValue(ki);
                if (typeof kv !== "number") continue;
                var inType = KeyframeInterpolationType.LINEAR, outType = KeyframeInterpolationType.LINEAR;
                try { inType = oldProp.keyInInterpolationType(ki); outType = oldProp.keyOutInterpolationType(ki); } catch (ignoreKeyInterp) {}
                savedKeys.push({ time: oldProp.keyTime(ki), value: kv, inType: inType, outType: outType });
            }
        } catch (ignoreSavedKeys) {}
        app.beginUndoGroup("Remove SwitchyItchy Item");
        try {
            entry.labels.splice(labelIndex, 1);
            var newCount = entry.labels.length;
            var range = sliderRange(entry), minimum = range.minimum, maximum = range.maximum;
            for (var i = 0; i < linked.length; i++) {
                var prop = linked[i], x = prop.expression || "", m = x.match(/choice == (\d+)/);
                if (!m) continue;
                var oldValue = parseInt(m[1], 10);
                if (oldValue === removedValue) {
                    prop.expression = "";
                    prop.setValue(100);
                } else if (oldValue > removedValue) {
                    prop.expression = controlExpression(ctl.name, p.name, oldValue - 1, type, minimum, maximum);
                } else if (type === "slider") {
                    prop.expression = controlExpression(ctl.name, p.name, oldValue, type, minimum, maximum);
                }
            }
            fx = type === "dropdown" ? setDropdown(ctl, p.name, entry.labels.slice(0)) : findEffect(ctl, p.name);
            var targetProp = fx.property(1);
            if (savedKeys.length) {
                try { while (targetProp.numKeys > 0) targetProp.removeKey(targetProp.numKeys); } catch (ignoreClearKeys) {}
                for (var ks = 0; ks < savedKeys.length; ks++) {
                    var saved = savedKeys[ks];
                    var oldIndex = type === "slider" ? Math.round(saved.value) : Math.round(saved.value) - 1;
                    var newIndex;
                    if (oldIndex === labelIndex) newIndex = Math.min(labelIndex, newCount - 1);
                    else if (oldIndex > labelIndex) newIndex = oldIndex - 1;
                    else newIndex = oldIndex;
                    newIndex = Math.max(0, Math.min(newCount - 1, newIndex));
                    try { targetProp.setValueAtTime(saved.time, type === "slider" ? newIndex : newIndex + 1); } catch (ignoreSetKey) {}
                }
                for (var kt = 0; kt < savedKeys.length; kt++) {
                    try {
                        var nearest = targetProp.nearestKey(savedKeys[kt].time);
                        if (nearest) targetProp.setInterpolationTypeAtKey(nearest.index, savedKeys[kt].inType, savedKeys[kt].outType);
                    } catch (ignoreKeyInterp2) {}
                }
            } else if (type === "dropdown") {
                var newMenuValue = oldCurrent;
                if (oldCurrent !== null) {
                    if (oldCurrent === removedValue) newMenuValue = Math.max(1, Math.min(newCount, removedValue));
                    else if (oldCurrent > removedValue) newMenuValue = oldCurrent - 1;
                }
                try { if (newMenuValue !== null) targetProp.setValue(newMenuValue); } catch (ignoreMenu) {}
            } else {
                var newSliderValue = oldCurrent;
                if (oldCurrent !== null) {
                    if (oldCurrent === removedValue) newSliderValue = Math.max(minimum, Math.min(maximum, removedValue));
                    else if (oldCurrent > removedValue) newSliderValue = oldCurrent - 1;
                    newSliderValue = Math.max(minimum, Math.min(maximum, newSliderValue));
                }
                try { if (newSliderValue !== null) targetProp.setValue(newSliderValue); } catch (ignoreSlider) {}
            }
            writeRegistry(ctl, reg);
        } catch (err) {
            try { app.undo(); } catch (ignoreUndo) {}
            throw err;
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Removed Item “' + itemName + '”.' });
    }

    function actionMoveItem(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry, reg = found.reg;
        var from = parseInt(p.from, 10), to = parseInt(p.to, 10);
        if (from < 0 || from >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        to = Math.max(0, Math.min(entry.labels.length - 1, to));
        if (from === to) return SI_ok({ silent: true });
        var type = entry.type || "dropdown";
        var oldLabels = entry.labels.slice(0), moved = oldLabels.splice(from, 1)[0];
        oldLabels.splice(to, 0, moved);
        var map = {}, i;
        for (i = 0; i < entry.labels.length; i++) {
            for (var j = 0; j < oldLabels.length; j++) {
                if (oldLabels[j] === entry.labels[i]) { map[i] = j; break; }
            }
        }
        var fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        var current = null;
        try { current = fx.property(1).value; } catch (ignore) {}
        var range = sliderRange({ labels: oldLabels, type: type });
        app.beginUndoGroup("Reorder MCT Item");
        try {
            var props = toolkitSwitchProperties(comp, ctl.name, p.name);
            for (i = 0; i < props.length; i++) {
                var m = (props[i].expression || "").match(/choice == (\d+)/);
                if (!m) continue;
                var oldValue = parseInt(m[1], 10), oldIndex = type === "slider" ? oldValue : oldValue - 1;
                if (oldIndex >= 0 && oldIndex < entry.labels.length && map[oldIndex] !== undefined) {
                    var newValue = stateWantedValue({ type: type }, map[oldIndex]);
                    props[i].expression = controlExpression(ctl.name, p.name, newValue, type, range.minimum, range.maximum);
                } else if (type === "slider") {
                    props[i].expression = controlExpression(ctl.name, p.name, oldValue, type, range.minimum, range.maximum);
                }
            }
            if (type === "dropdown") {
                fx = setDropdown(ctl, p.name, oldLabels.slice(0));
                var mapped = current === null ? null : map[Math.round(current) - 1];
                if (mapped !== undefined) {
                    try { fx.property(1).setValue(mapped + 1); } catch (ignoreMenu) {}
                }
            } else {
                updateSliderExpressions(comp, ctl.name, p.name, range.minimum, range.maximum);
                var mappedSlider = current === null ? null : map[Math.round(current)];
                if (mappedSlider !== undefined) {
                    try { fx.property(1).setValue(mappedSlider); } catch (ignoreSlider) {}
                }
            }
            entry.labels = oldLabels;
            writeRegistry(ctl, reg);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ silent: true });
    }

    function actionAddArtwork(p) {
        requireAuthoringContext();
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        var layers = layersFromIds(comp, p.layerIds, ctl);
        if (!layers.length) {
            var selected = comp.selectedLayers || [];
            for (var s = 0; s < selected.length; s++) if (selected[s] !== ctl) layers.push(selected[s]);
        }
        if (!layers.length) throw new Error("Select one or more artwork layers in the Timeline first.");
        var type = entry.type || "dropdown", wanted = stateWantedValue(entry, index), range = sliderRange(entry);
        var plan = prepareSwitchLayers(layers, ctl.name, p.name, wanted, p.force);
        if (plan.cancelled) return SI_confirm(plan.confirmMessage, "Replace Links");
        var added = 0;
        app.beginUndoGroup("Add Artwork to SwitchyItchy Item");
        try {
            for (var i = 0; i < plan.layers.length; i++) {
                if (assignSwitchLayer(plan.layers[i], ctl.name, p.name, wanted, type, range.minimum, range.maximum)) added++;
            }
        } finally {
            app.endUndoGroup();
        }
        if (!added && !plan.same) throw new Error("No selected artwork layers could be added.");
        return SI_ok({
            message: "Added " + added + " • Already linked " + plan.same + " • Protected " + plan.foreign + "."
        });
    }

    function actionUnlinkArtwork(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        var layer = null;
        for (var i = 1; i <= comp.numLayers; i++) if (layerId(comp.layer(i)) === p.layerId) { layer = comp.layer(i); break; }
        if (!layer) throw new Error("That artwork layer is no longer available.");
        var link = layerMctSwitchLink(layer), wanted = stateWantedValue(entry, index);
        if (!link || link.controllerName !== ctl.name || link.controlName !== p.name || link.value !== wanted) {
            throw new Error("This layer is no longer linked to that Item.");
        }
        app.beginUndoGroup("Unlink Layer from MCT Item");
        try {
            link.opacity.expression = "";
            link.opacity.setValue(100);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: "Unlinked “" + layerName(layer) + "”." });
    }

    function actionMoveArtwork(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var from = parseInt(p.from, 10), to = parseInt(p.to, 10);
        if (from < 0 || from >= entry.labels.length || to < 0 || to >= entry.labels.length) {
            throw new Error("SwitchyItchy could not find that Item.");
        }
        if (from === to) return SI_ok({ silent: true });
        var layer = null, id = Number(p.layerId);
        for (var i = 1; i <= comp.numLayers; i++) {
            try { if (Number(comp.layer(i).id) === id) layer = comp.layer(i); } catch (ignore) {}
        }
        if (!layer) throw new Error("That artwork layer is no longer in this composition.");
        var link = layerMctSwitchLink(layer);
        if (!link || link.controllerName !== ctl.name || link.controlName !== p.name) {
            throw new Error("That layer is no longer driven by this Switch.");
        }
        var type = entry.type || "dropdown", range = sliderRange(entry),
            wanted = stateWantedValue(entry, to);
        app.beginUndoGroup("Move SwitchyItchy artwork");
        try {
            link.opacity.expression = controlExpression(ctl.name, p.name, wanted, type, range.minimum, range.maximum);
            link.opacity.expressionEnabled = true;
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: "Moved “" + layerName(layer) + "” to “" + entry.labels[to] + "”." });
    }

    function actionKeySwitch(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        var fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        var type = entry.type || "dropdown", value = stateWantedValue(entry, index), time = comp.time;
        app.beginUndoGroup("Key SwitchyItchy Switch");
        try {
            var prop = fx.property(1);
            try { prop.setValueAtTime(time, value); } catch (ignoreKey) { prop.setValue(value); }
            var keyIndex = null;
            try { keyIndex = prop.nearestKey(time).index; } catch (ignoreNearest) {}
            if (keyIndex !== null && keyIndex !== undefined) {
                var interp = type === "slider" ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.HOLD;
                try { prop.setInterpolationTypeAtKey(keyIndex, interp, interp); } catch (ignoreInterp) {}
            }
        } finally {
            app.endUndoGroup();
        }
        revealPropertyInTimeline(comp, ctl, fx.property(1));
        return SI_ok({ message: 'Keyed “' + entry.labels[index] + "” at the playhead." });
    }

    // Double-click "switch to item": sets the control value without adding a
    // keyframe. If the property is already keyed, only an existing key at the
    // playhead is updated; otherwise the request is refused instead of keying.
    function actionSetSwitch(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        var fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Switch control.");
        var prop = fx.property(1);
        if (!prop) throw new Error("SwitchyItchy could not find that Switch property.");
        var value = stateWantedValue(entry, index), label = entry.labels[index], time = comp.time;
        var numKeys = 0;
        try { numKeys = prop.numKeys || 0; } catch (ignoreNumKeys) { numKeys = 0; }
        if (numKeys > 0) {
            var keyAt = null;
            var tol = Math.abs((comp.frameDuration || 0.02) * 0.5) + 1e-4;
            for (var ki = 1; ki <= numKeys; ki++) {
                var kt = null;
                try { kt = prop.keyTime(ki); } catch (ignoreKeyTime) { kt = null; }
                if (kt !== null && Math.abs(kt - time) <= tol) { keyAt = kt; break; }
            }
            if (keyAt === null) {
                throw new Error("This Switch is keyed at other times. Move the playhead to a keyframe to switch it without adding a key.");
            }
            app.beginUndoGroup("Switch SwitchyItchy Switch");
            try {
                prop.setValueAtTime(keyAt, value);
            } finally {
                app.endUndoGroup();
            }
            revealPropertyInTimeline(comp, ctl, prop);
            return SI_ok({ message: 'Switched to “' + label + '” and updated the key at the playhead.' });
        }
        app.beginUndoGroup("Switch SwitchyItchy Switch");
        try {
            try { prop.setValue(value); } catch (ignoreSet) { prop.setValueAtTime(time, value); }
        } finally {
            app.endUndoGroup();
        }
        revealPropertyInTimeline(comp, ctl, prop);
        return SI_ok({ message: 'Switched to “' + label + '”.' });
    }

    function switchThumbSignature(comp, controllerName, switchName, entry) {
        var parts = [String(comp.id), switchName];
        for (var i = 0; i < entry.labels.length; i++) {
            var layers = linkedStateLayers(comp, controllerName, switchName, entry, i), ids = [];
            for (var j = 0; j < layers.length; j++) ids.push(String(layerId(layers[j])));
            ids.sort();
            parts.push(entry.labels[i] + ":" + ids.join(","));
        }
        return parts.join("|");
    }
    function thumbFolder() {
        var base = new Folder(Folder.userData.parent.fsName + "/Caches/SwitchyItchy");
        if (!base.exists) base.create();
        var folder = new Folder(base.fsName + "/thumbs");
        if (!folder.exists) folder.create();
        return folder;
    }
    function setSoloOnly(comp, layers) {
        var keep = {}, i;
        for (i = 0; i < layers.length; i++) keep[String(layerId(layers[i]))] = true;
        for (i = 1; i <= comp.numLayers; i++) {
            try { comp.layer(i).solo = !!keep[String(layerId(comp.layer(i)))]; } catch (ignore) {}
        }
    }
    function layerBoundsInComp(layer, time) {
        var rect = null;
        try { rect = layer.sourceRectAtTime(time, true); } catch (ignoreRect) { return null; }
        if (!rect || !rect.width || !rect.height) return null;
        try { if (layer.threeDLayer) return null; } catch (ignore3d) {}
        var corners = [[rect.left, rect.top], [rect.left + rect.width, rect.top], [rect.left, rect.top + rect.height], [rect.left + rect.width, rect.top + rect.height]],
            minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, i;
        function transformPoint(point, current) {
            var tg = current.property("ADBE Transform Group"),
                anchor = tg.property("ADBE Anchor Point").valueAtTime(time, false),
                position = tg.property("ADBE Position").valueAtTime(time, false),
                scale = tg.property("ADBE Scale").valueAtTime(time, false),
                rotation = 0;
            try { rotation = tg.property("ADBE Rotate Z").valueAtTime(time, false); } catch (ignoreRot) {}
            var x = (point[0] - anchor[0]) * (scale[0] / 100),
                y = (point[1] - anchor[1]) * (scale[1] / 100),
                rad = rotation * Math.PI / 180,
                rx = x * Math.cos(rad) - y * Math.sin(rad),
                ry = x * Math.sin(rad) + y * Math.cos(rad);
            return [rx + position[0], ry + position[1]];
        }
        function transformParent(point, parent) {
            var tg = parent.property("ADBE Transform Group"),
                position = tg.property("ADBE Position").valueAtTime(time, false),
                scale = tg.property("ADBE Scale").valueAtTime(time, false),
                rotation = 0;
            try { rotation = tg.property("ADBE Rotate Z").valueAtTime(time, false); } catch (ignoreRot2) {}
            var x = point[0] * (scale[0] / 100),
                y = point[1] * (scale[1] / 100),
                rad = rotation * Math.PI / 180,
                rx = x * Math.cos(rad) - y * Math.sin(rad),
                ry = x * Math.sin(rad) + y * Math.cos(rad);
            return [rx + position[0], ry + position[1]];
        }
        for (i = 0; i < corners.length; i++) {
            var p;
            try { p = transformPoint(corners[i], layer); } catch (ignoreSelf) { return null; }
            var parent = null;
            try { parent = layer.parent; } catch (ignoreParent) { parent = null; }
            var guard = 0;
            while (parent && guard++ < 12) {
                try { if (parent.threeDLayer) return null; } catch (ignoreP3d) { return null; }
                try { p = transformParent(p, parent); } catch (ignoreChain) { return null; }
                try { parent = parent.parent; } catch (ignoreNext) { parent = null; }
            }
            minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
            minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
        }
        if (!isFinite(minX) || !isFinite(minY) || !isFinite(maxX) || !isFinite(maxY)) return null;
        return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
    function itemContentCrop(comp, layers, time) {
        var full = { x: 0, y: 0, w: comp.width, h: comp.height },
            minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, found = false;
        for (var i = 0; i < layers.length; i++) {
            var b = layerBoundsInComp(layers[i], time);
            if (!b) continue;
            found = true;
            minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
            maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
        }
        if (!found) return full;
        var w = maxX - minX, h = maxY - minY;
        if (w < 4 || h < 4) return full;
        var pad = Math.max(8, Math.max(w, h) * 0.08);
        var left = Math.max(0, minX - pad), top = Math.max(0, minY - pad),
            right = Math.min(comp.width, maxX + pad), bottom = Math.min(comp.height, maxY + pad);
        if (right - left < 4 || bottom - top < 4) return full;
        return { x: left, y: top, w: right - left, h: bottom - top };
    }
    function actionRenderSwitchThumbnails(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var prevActive = null;
        try { prevActive = app.project ? app.project.activeItem : null; } catch (ignorePrevActive) {}
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var only = (p.index === undefined || p.index === null || p.index === "") ? null : parseInt(p.index, 10);
        if (only !== null && (only < 0 || only >= entry.labels.length)) throw new Error("SwitchyItchy could not find that Item.");
        var folder = thumbFolder(),
            safe = String(comp.id + "_" + p.name).replace(/[^a-z0-9_-]+/gi, "_"),
            stamp = String(new Date().getTime()) + "_" + Math.floor(Math.random() * 1000000),
            files = [], dup = null;
        app.beginUndoGroup("SwitchyItchy thumbnails");
        try {
            dup = comp.duplicate();
            dup.name = "__SI_THUMBS__";
            var dupCtl = findController(dup, ctl.name);
            if (!dupCtl) throw new Error("The thumbnail composition could not find the Master Control.");
            var start = only === null ? 0 : only, end = only === null ? entry.labels.length - 1 : only;
            for (var i = start; i <= end; i++) {
                var lanes = linkedStateLayers(dup, ctl.name, p.name, entry, i);
                if (!lanes.length) continue;
                setSoloOnly(dup, lanes);
                var fx = findEffect(dupCtl, p.name);
                if (!fx) throw new Error("The thumbnail composition lost the Switch control.");
                // Keyframes on the source switch would make setValue() fail and
                // leave every thumbnail showing the same keyed state. The
                // duplicate is throw-away, so strip its keys before setting.
                var switchProp = fx.property(1);
                try { while (switchProp.numKeys > 0) switchProp.removeKey(switchProp.numKeys); } catch (ignoreKeys) {}
                try { switchProp.setValue(stateWantedValue(entry, i)); } catch (ignoreValue) {}
                // Fresh filename per render generation: CEF can cache or lock a
                // displayed file on Windows, which otherwise shows an old image
                // with the new crop after artwork moves between Items.
                var path = folder.fsName + "/" + safe + "_" + stamp + "_" + i + ".png",
                    file = new File(path);
                if (file.exists) file.remove();
                dup.saveFrameToPng(0, file);
                files.push({ index: i, path: path, crop: itemContentCrop(dup, lanes, 0) });
            }
        } finally {
            if (dup) { try { dup.remove(); } catch (ignoreRemove) {} }
            app.endUndoGroup();
            restoreActiveItem(prevActive, comp);
        }
        // Only a full render knows every tile has been regenerated, so only then
        // is it safe to remove older generations. A single-tile refresh may be
        // using an old index while another cached tile still points at that file.
        if (only === null) {
            try {
                var all = folder.getFiles(function (f) { return (f instanceof File) && f.name.indexOf(safe + "_") === 0; }) || [];
                for (var c = 0; c < all.length; c++) {
                    var candidate = all[c], fileName = String(candidate.name);
                    if (fileName.indexOf(safe + "_" + stamp + "_") === 0) continue;
                    try { candidate.remove(); } catch (ignoreOld) {}
                }
            } catch (ignoreCleanup) {}
        }
        return SI_ok({
            files: files,
            signature: switchThumbSignature(comp, ctl.name, p.name, entry)
        });
    }

    function actionSelectLayerById(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var id = Number(p.layerId), target = null;
        for (var i = 1; i <= comp.numLayers; i++) {
            try { if (Number(comp.layer(i).id) === id) target = comp.layer(i); } catch (ignore) {}
        }
        if (!target) throw new Error("That artwork layer is no longer in this composition.");
        focusCompInViewer(comp);
        selectLayerOnly(comp, target);
        return SI_ok({ silent: true });
    }

    function actionSelectArtwork(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var index = parseInt(p.index, 10);
        if (index < 0 || index >= entry.labels.length) throw new Error("SwitchyItchy could not find that Item.");
        focusCompInViewer(comp);
        var hits = linkedStateLayers(comp, ctl.name, p.name, entry, index);
        for (var i = 1; i <= comp.numLayers; i++) comp.layer(i).selected = false;
        for (var j = 0; j < hits.length; j++) hits[j].selected = true;
        return SI_ok({ silent: true });
    }

    function actionSelectSwitchArtwork(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var found = getSwitchEntry(ctl, p.name), entry = found.entry;
        var hits = [], seen = {};
        for (var i = 0; i < entry.labels.length; i++) {
            var linked = linkedStateLayers(comp, ctl.name, p.name, entry, i);
            for (var j = 0; j < linked.length; j++) {
                var key = String(layerId(linked[j]));
                if (!seen[key]) { seen[key] = true; hits.push(linked[j]); }
            }
        }
        focusCompInViewer(comp);
        for (i = 1; i <= comp.numLayers; i++) comp.layer(i).selected = false;
        for (i = 0; i < hits.length; i++) hits[i].selected = true;
        return SI_ok({ silent: true });
    }

    function actionSelectColorLinks(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var layerNeedle = 'thisComp.layer("' + esc(ctl.name) + '")',
            effectNeedle = 'effect("' + esc(p.name) + '")',
            hits = [], i;
        for (i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i), matched = false;
            walkProperties(layer, function (prop) {
                if (matched) return;
                try {
                    if (prop.canSetExpression && prop.expression &&
                        prop.expression.indexOf("// MINI CHARACTER TOOLKIT COLOR") === 0 &&
                        prop.expression.indexOf(layerNeedle) >= 0 &&
                        prop.expression.indexOf(effectNeedle) >= 0) matched = true;
                } catch (e) {}
            });
            if (matched) hits.push(layer);
        }
        focusCompInViewer(comp);
        for (i = 1; i <= comp.numLayers; i++) comp.layer(i).selected = false;
        for (i = 0; i < hits.length; i++) hits[i].selected = true;
        return SI_ok({ silent: true });
    }

    function actionSelectColorProperty(p) {
        var comp = sessionComp();
        if (!comp) throw new Error("Open a composition first.");
        var prop = resolveRef(comp, p.ref);
        if (!prop) throw new Error("That color property is no longer available.");
        focusCompInViewer(comp);
        selectColorProperty(comp, prop);
        return SI_ok({ silent: true });
    }

    function moveManagedControl(comp, ctl, name, toIndex) {
        var reg = readRegistry(ctl), colors = readColourRegistry(ctl),
            parade = ctl.property("ADBE Effect Parade"), managed = [], i;
        if (!parade) throw new Error("The Master Control has no Effect Parade.");
        for (i = 1; i <= parade.numProperties; i++) {
            var fx = parade.property(i);
            if (regIndex(reg, fx.name) >= 0 || colourRegistryIndex(colors, fx.name) >= 0) {
                managed.push({ name: fx.name, index: i });
            }
        }
        var sourcePos = -1;
        for (i = 0; i < managed.length; i++) if (managed[i].name === name) { sourcePos = i; break; }
        if (sourcePos < 0) throw new Error("That control is not a managed Switch or Color.");
        var source = findEffect(ctl, name);
        if (!source) throw new Error("The control could not be found.");
        var sourceIndex = source.propertyIndex;
        var remaining = managed.slice(0);
        remaining.splice(sourcePos, 1);
        toIndex = parseInt(toIndex, 10);
        if (isNaN(toIndex)) toIndex = remaining.length;
        toIndex = Math.max(0, Math.min(remaining.length, toIndex));
        if (toIndex === sourcePos) return false;
        var target = 1;
        if (remaining.length === 0) return false;
        if (toIndex < remaining.length) {
            var before = findEffect(ctl, remaining[toIndex].name);
            if (!before) throw new Error("The destination control could not be found.");
            var beforeIndex = before.propertyIndex;
            target = sourceIndex < beforeIndex ? beforeIndex - 1 : beforeIndex;
        } else {
            var after = findEffect(ctl, remaining[remaining.length - 1].name);
            if (!after) throw new Error("The destination control could not be found.");
            var afterIndex = after.propertyIndex;
            target = sourceIndex < afterIndex ? afterIndex : afterIndex + 1;
        }
        if (typeof source.moveTo !== "function") {
            throw new Error("This After Effects version does not let scripts reorder effects. Reorder the control in Effect Controls instead.");
        }
        try {
            source.moveTo(target);
        } catch (moveError) {
            throw new Error("After Effects refused to move this control. Reorder it in Effect Controls instead.");
        }
        var stable = controllerId(ctl);
        var fresh = findControllerById(comp, stable) || ctl;
        try { reconcileManagedEffectNames(comp, fresh); } catch (ignore) {}
        return true;
    }

    function actionMoveControl(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var moved;
        app.beginUndoGroup("Move SwitchyItchy Control");
        try {
            moved = moveManagedControl(comp, ctl, p.name, p.to);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ silent: !moved });
    }

    /* ============================================================
       Color actions
       ============================================================ */

    function actionCreateColor(p) {
        requireAuthoringContext();
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var base = trimText(p.name);
        if (!base) throw new Error("Enter a Color name.");
        var mode = p.mode === "layers" ? "layers" : "properties";
        var groups = [], skipped = 0, i, j;

        if (mode === "properties") {
            var refs = p.propRefs || [], props = [];
            for (i = 0; i < refs.length; i++) {
                var prop = resolveRef(comp, refs[i]);
                if (!prop) continue;
                pushUniqueProperty(props, prop);
            }
            if (!props.length) throw new Error("Select one or more Color properties, Fill groups, Stroke groups, or groups containing solid Fills/Strokes, then click Create.");
            var available = [];
            for (i = 0; i < props.length; i++) {
                if (isExpressioned(props[i])) skipped++;
                else available.push(props[i]);
            }
            if (!available.length) throw new Error("The selected color properties already have expressions.");
            var value = null;
            try { value = available[0].value; } catch (ignoreValue) {}
            if (!value) throw new Error("The selected color property could not be read.");
            groups.push({ color: value, props: available });
        } else {
            var shapeLayers = layersFromIds(comp, p.shapeLayerIds, ctl), solids = [];
            for (i = 0; i < shapeLayers.length; i++) {
                if (shapeLayers[i] instanceof ShapeLayer) {
                    collectSolidColors(shapeLayers[i].property("ADBE Root Vectors Group"), solids);
                }
            }
            if (!solids.length) throw new Error("No solid Fill or Stroke colors were found in the selected Shape Layers.");
            var map = {}, order = [];
            for (i = 0; i < solids.length; i++) {
                if (isExpressioned(solids[i])) { skipped++; continue; }
                var key = colorKey(solids[i].value);
                if (!map[key]) {
                    map[key] = { color: solids[i].value, props: [] };
                    order.push(key);
                }
                map[key].props.push(solids[i]);
            }
            if (order.length > 5) {
                throw new Error(order.length + " unique colors found. Automatic mode supports up to 5. Select fewer layers or use Selected Properties.");
            }
            if (!order.length) throw new Error("All discovered color properties already have expressions.");
            for (i = 0; i < order.length; i++) groups.push(map[order[i]]);
        }

        var created = [], madeNames = [], madeCounts = [], assigned = [];
        app.beginUndoGroup("Create Color Control");
        try {
            for (i = 0; i < groups.length; i++) {
                var controlName = nextControlName(ctl, base, i + 1, groups.length);
                var effect = createColorControl(ctl, controlName, groups[i].color);
                created.push({ name: controlName, effect: effect });
                var count = 0;
                for (j = 0; j < groups[i].props.length; j++) {
                    var oldExpression = groups[i].props[j].expression || "";
                    if (attachColorProperty(groups[i].props[j], ctl.name, controlName)) {
                        assigned.push({ prop: groups[i].props[j], old: oldExpression });
                        count++;
                    }
                }
                madeNames.push(controlName);
                madeCounts.push(count);
            }
            registerColourControls(ctl, madeNames);
            if (p.insertAt !== undefined && p.insertAt !== null) {
                var startAt = parseInt(p.insertAt, 10);
                for (i = 0; i < madeNames.length; i++) {
                    try { moveManagedControl(comp, ctl, madeNames[i], startAt + i); } catch (ignoreMove) {}
                }
            }
        } catch (e) {
            for (i = 0; i < assigned.length; i++) {
                try { assigned[i].prop.expression = assigned[i].old; } catch (ignoreRestore) {}
            }
            for (i = 0; i < created.length; i++) {
                try {
                    var rollbackFx = findEffect(ctl, created[i].name);
                    if (rollbackFx) rollbackFx.remove();
                } catch (ignoreRemove) {}
            }
            throw e;
        } finally {
            app.endUndoGroup();
        }
        var msg = madeNames.length === 1
            ? 'Created Color “' + madeNames[0] + '” (' + madeCounts[0] + ' propert' + (madeCounts[0] === 1 ? "y" : "ies") + ').'
            : "Created " + madeNames.length + " color controls: " + madeNames.join(", ") + ".";
        if (skipped) msg += " Skipped " + skipped + " propert" + (skipped === 1 ? "y" : "ies") + " with existing expressions.";
        return SI_ok({ message: msg });
    }

    function colorTargetsFromPayload(comp, ctl, p) {
        var out = [], i, j;
        var refs = p.propRefs || [];
        for (i = 0; i < refs.length; i++) {
            var prop = resolveRef(comp, refs[i]);
            if (prop && isColorProperty(prop)) pushUniqueProperty(out, prop);
        }
        var shapeLayers = layersFromIds(comp, p.shapeLayerIds, ctl), solids = [];
        for (i = 0; i < shapeLayers.length; i++) {
            if (shapeLayers[i] instanceof ShapeLayer) {
                collectSolidColors(shapeLayers[i].property("ADBE Root Vectors Group"), solids);
            }
        }
        for (i = 0; i < solids.length; i++) pushUniqueProperty(out, solids[i]);
        return out;
    }

    function actionAddColors(p) {
        requireAuthoringContext();
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        var targets = colorTargetsFromPayload(comp, ctl, p);
        if (!targets.length) {
            targets = selectedColorTargets(comp);
        }
        if (!targets.length) throw new Error("Select Color properties, Fill/Stroke groups, or Shape Layers containing colors.");
        var preview = applyColorTargets(ctl, p.name, targets, p.force);
        if (preview.cancelled) return SI_confirm(preview.confirmMessage, "Replace Links");
        app.beginUndoGroup("Add Selected Colors");
        var result;
        try {
            result = applyColorTargets(ctl, p.name, targets, true);
        } finally {
            app.endUndoGroup();
        }
        if (!result.added && !result.same) {
            throw new Error("No selected colors could be linked." +
                (result.foreign ? "\n\n" + result.foreign + " properties were protected because they contain non-SwitchyItchy expressions." : ""));
        }
        return SI_ok({
            message: "Added " + result.added + " • Already linked " + result.same + " • Protected " + result.foreign + "."
        });
    }

    function actionUnlinkColor(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var prop = resolveRef(comp, p.ref);
        if (!prop) throw new Error("That color property is no longer available.");
        var link = mctColorLink(prop);
        if (!link || link.controllerName !== ctl.name || link.controlName !== p.name) {
            throw new Error("This property is no longer linked to that Color.");
        }
        var value = null;
        try { value = prop.value; } catch (ignoreValue) {}
        app.beginUndoGroup("Unlink MCT Color Property");
        try {
            prop.expression = "";
            if (value !== null) { try { prop.setValue(value); } catch (ignore) {} }
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: "Unlinked color property." });
    }

    function actionSetColor(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var fx = findEffect(ctl, p.name);
        if (!fx || fx.matchName !== "ADBE Color Control") throw new Error("The selected master color could not be found.");
        var r = Math.max(0, Math.min(1, Number(p.r)));
        var g = Math.max(0, Math.min(1, Number(p.g)));
        var b = Math.max(0, Math.min(1, Number(p.b)));
        if (isNaN(r) || isNaN(g) || isNaN(b)) throw new Error("Enter a valid color.");
        var alpha = 1;
        try {
            var existing = fx.property(1).value;
            if (existing.length > 3) alpha = existing[3];
        } catch (ignoreValue) {}
        app.beginUndoGroup("Set SwitchyItchy Master Color");
        try {
            fx.property(1).setValue([r, g, b, alpha]);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: "Master color updated." });
    }

    function actionSetColorLive(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var fx = findEffect(ctl, p.name);
        if (!fx || fx.matchName !== "ADBE Color Control") throw new Error("The selected master color could not be found.");
        var r = Math.max(0, Math.min(1, Number(p.r)));
        var g = Math.max(0, Math.min(1, Number(p.g)));
        var b = Math.max(0, Math.min(1, Number(p.b)));
        if (isNaN(r) || isNaN(g) || isNaN(b)) throw new Error("Enter a valid color.");
        var alpha = 1;
        try {
            var existing = fx.property(1).value;
            if (existing.length > 3) alpha = existing[3];
        } catch (ignoreValue) {}
        var value = [r, g, b, alpha];
        try {
            fx.property(1).setValue(value);
        } catch (setErr) {
            throw new Error("Could not update the color: " + errText(setErr));
        }
        return SI_ok({ silent: true, includeState: false, color: value, hex: rgbHex(value) });
    }

    function actionRenameColor(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Color first.");
        var newName = trimText(p.to);
        if (!newName) throw new Error("Enter a Color name.");
        if (newName === p.name) return SI_ok({ message: "" });
        app.beginUndoGroup("Rename MCT Color");
        try {
            renameManagedColour(comp, ctl, p.name, newName);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Renamed Color to “' + newName + '”.' });
    }

    function actionRemoveColor(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var reg = readColourRegistry(ctl), ix = colourRegistryIndex(reg, p.name);
        if (ix < 0) throw new Error("SwitchyItchy could not find that Color.");
        if (!p.force) {
            return SI_confirm("Linked properties will no longer follow this Color.", "Remove Color");
        }
        var linked = controllerLinkedColourProperties(comp, ctl.name, p.name), fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("SwitchyItchy could not find that Color control.");
        var fxIndex = fx.propertyIndex, fxMatch = fx.matchName;
        app.beginUndoGroup("Remove SwitchyItchy Color");
        try {
            for (var i = 0; i < linked.length; i++) {
                var prop = linked[i], value = null;
                try { value = prop.value; } catch (ignoreValue) {}
                prop.expression = "";
                if (value !== null) { try { prop.setValue(value); } catch (ignoreSet) {} }
            }
            fx = findEffect(ctl, p.name);
            if (fx) fx.remove();
            reg.splice(ix, 1);
            writeColourRegistry(ctl, reg);
            removeEssentialKeys(ctl, [
                "Color:" + p.name,
                "Effect:" + fxIndex + ":" + fxMatch,
                "Effect:" + fxIndex + ":" + fxMatch + ":" + p.name
            ]);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Removed Color “' + p.name + '”.' });
    }

    function combineManagedColour(comp, controller, destination, source) {
        if (!comp || !controller || !destination || !source || destination === source) return false;
        var srcFx = findEffect(controller, source);
        if (!findEffect(controller, destination) || !srcFx) throw new Error("One of the Color controls could not be found.");
        var props = controllerLinkedColourProperties(comp, controller.name, source),
            reg = readColourRegistry(controller),
            srcIndex = colourRegistryIndex(reg, source),
            fxIndex = srcFx.propertyIndex,
            fxMatch = srcFx.matchName;
        for (var i = 0; i < props.length; i++) {
            props[i].expression = colorExpression(controller.name, destination);
            props[i].expressionEnabled = true;
        }
        srcFx = findEffect(controller, source);
        if (srcFx) srcFx.remove();
        if (srcIndex >= 0) reg.splice(srcIndex, 1);
        writeColourRegistry(controller, reg);
        removeEssentialKeys(controller, [
            "Color:" + source,
            "Effect:" + fxIndex + ":" + fxMatch,
            "Effect:" + fxIndex + ":" + fxMatch + ":" + source
        ]);
        return true;
    }

    function actionCombineColor(p) {
        var ctx = currentContext(), comp = ctx.comp, ctl = ctx.ctl;
        if (!p.source || p.source === p.destination) throw new Error("Choose another Color to combine.");
        if (!findEffect(ctl, p.destination)) throw new Error("The destination Color could not be found.");
        if (!findEffect(ctl, p.source)) throw new Error("The source Color could not be found.");
        if (!p.force) {
            return SI_confirm("“" + p.destination + "” keeps its current color value.", "Combine Colors");
        }
        app.beginUndoGroup("Combine SwitchyItchy Colors");
        try {
            combineManagedColour(comp, ctl, p.destination, p.source);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Combined “' + p.source + '” into “' + p.destination + '”.' });
    }

    function actionSpillColor(p) {
        requireAuthoringContext();
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl || !p.name) throw new Error("Choose a Color first.");
        var fx = findEffect(ctl, p.name);
        if (!fx) throw new Error("The selected master color could not be found.");
        var master = fx.property(1).value,
            captured = selectedColorTargets(comp);
        if (!captured.length) throw new Error("Select color properties or Shape Layers in the Timeline.");
        var applied = 0, skipped = 0;
        app.beginUndoGroup("Paste Color");
        try {
            for (var i = 0; i < captured.length; i++) {
                if (isExpressioned(captured[i])) { skipped++; continue; }
                try { captured[i].setValue(master); applied++; } catch (e) { skipped++; }
            }
        } finally {
            app.endUndoGroup();
        }
        if (!applied) throw new Error("No selected color properties could receive the color. They may already have expressions.");
        return SI_ok({
            message: "Pasted color to " + applied + " propert" + (applied === 1 ? "y" : "ies") +
                (skipped ? " • Skipped " + skipped : "") + "."
        });
    }

    /* ============================================================
       Publish
       ============================================================ */

    function actionPublish(p) {
        var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
        if (!comp || !ctl) throw new Error("Choose a Master Control first.");
        var target = targetCompById(p.targetId);
        if (!target) throw new Error("Choose a target composition first.");
        if (!p.force && String(target.id) !== String(comp.id)) {
            return SI_confirm("The target composition “" + target.name + "” is not the current composition (“" + comp.name + "”). Push these controls to “" + target.name + "” instead?", "Push to Target");
        }
        var entries = essentialEntries(ctl, target);
        var failed = [], pushed = 0, i;

        if (p.all) {
            app.beginUndoGroup("Publish SwitchyItchy Controls");
            try {
                for (i = 0; i < entries.length; i++) {
                    var entry = entries[i];
                    if (essentialActuallyPresent(ctl, entry, target)) continue;
                    try {
                        addPropertyToEssential(entry.property, essentialDisplayName(ctl.name, entry), target);
                        markEssential(ctl, entry);
                        pushed++;
                    } catch (err) {
                        failed.push(entry.name);
                    }
                }
            } finally {
                app.endUndoGroup();
            }
            if (failed.length) throw new Error("Could not publish: " + failed.join(", "));
            if (!pushed) return SI_ok({ message: "All eligible controls are already pushed." });
            return SI_ok({ message: "Pushed " + pushed + " control" + (pushed === 1 ? "" : "s") + " to Essential Graphics." });
        }

        var wanted = null;
        for (i = 0; i < entries.length; i++) {
            if (String(entries[i].effectIndex) === String(p.effectIndex) &&
                String(entries[i].matchName) === String(p.matchName) &&
                String(entries[i].name) === String(p.name)) { wanted = entries[i]; break; }
        }
        if (!wanted) {
            for (i = 0; i < entries.length; i++) if (entries[i].name === p.name) { wanted = entries[i]; break; }
        }
        if (!wanted) throw new Error("That control is no longer eligible. Refresh and try again.");
        if (essentialActuallyPresent(ctl, wanted, target)) {
            return SI_ok({ message: '“' + wanted.name + '” is already pushed.' });
        }
        app.beginUndoGroup("Push SwitchyItchy Control");
        try {
            addPropertyToEssential(wanted.property, essentialDisplayName(ctl.name, wanted), target);
            markEssential(ctl, wanted);
        } finally {
            app.endUndoGroup();
        }
        return SI_ok({ message: 'Pushed “' + wanted.name + '” to Essential Graphics.' });
    }

    function actionOpenInEG(p) {
        var target = targetCompById(p.targetId);
        if (!target) throw new Error("Choose a target composition first.");
        try {
            if (typeof target.openInEssentialGraphics !== "function") {
                throw new Error("This After Effects version does not expose openInEssentialGraphics().");
            }
            target.openInEssentialGraphics();
        } catch (e) {
            throw new Error("Could not open the target composition in Essential Graphics.\n\n" + errText(e));
        }
        return SI_ok({ silent: true });
    }

    /* ============================================================
       Dispatcher
       ============================================================ */

    function runAction(action, p) {
        switch (action) {
            case "state": return SI_ok({});
            case "refresh": {
                var comp = sessionComp(), ctl = comp ? pickController(comp) : null;
                if (comp && ctl) {
                    var stable = controllerId(ctl);
                    try { reconcileManagedEffectNames(comp, ctl); } catch (ignore) {}
                    ctl = findControllerById(comp, stable) || ctl;
                }
                return SI_ok({ silent: true });
            }
            case "setController": {
                var c2 = sessionComp();
                if (!c2) throw new Error("Open a composition first.");
                var targetCtl = findControllerById(c2, p.id);
                if (!targetCtl) throw new Error("That Master Control is no longer available.");
                markFollowedComp(c2);
                ESSENTIAL_COMP_ID = null;
                ESSENTIAL_LAYER_ID = null;
                CURRENT_ID = controllerId(targetCtl);
                return SI_ok({ silent: true });
            }
            case "selection": {
                var sComp = activeComp(), sCtl = sComp ? pickController(sComp) : null;
                return SI_ok({
                    includeState: false,
                    selection: selectionSummary(sComp, sCtl, true),
                    comp: sComp ? { id: sComp.id, name: sComp.name } : null,
                    controller: sCtl ? { id: controllerId(sCtl), name: layerName(sCtl) } : null
                });
            }
            case "createController": return actionCreateController(p);
            case "loadController": return actionLoadSelectedController();
            case "loadPick": return actionLoadPick(p);
            case "loadTarget": return actionLoadTarget(p);
            case "setPanelLock": return actionSetPanelLock(p);
            case "clearPanelLock": return actionClearPanelLock(p);
            case "activeCompInfo": return actionActiveCompInfo();
            case "autoLoadForComp": return actionAutoLoadForComp();
            case "adoptSelected": return actionAdoptSelected();
            case "renameController": return actionRenameController(p);
            case "removeController": return actionRemoveController(p);
            case "repairSelected": return actionRepairSelected();
            case "selectController": return actionSelectController(p);
            case "keyEssential": return actionKeyEssential(p);
            case "setEssentialSwitch": return actionSetEssentialSwitch(p);
            case "setEssentialColor": return actionSetEssentialColor(p);
            case "renderEssentialThumbnails": return actionRenderEssentialThumbnails(p);
            case "exitEssential": return actionExitEssential(p);
            case "revealController": return actionRevealController();
            case "revealLayer": return actionRevealLayer(p);
            case "focusEffect": return actionFocusEffect(p);
            case "createSwitch": return actionCreateSwitch(p);
            case "addItems": return actionAddItems(p);
            case "removeSwitch": return actionRemoveSwitch(p);
            case "renameSwitch": return actionRenameSwitch(p);
            case "convertSwitch": return actionConvertSwitch(p);
            case "renameItem": return actionRenameItem(p);
            case "removeItem": return actionRemoveItem(p);
            case "moveItem": return actionMoveItem(p);
            case "addArtwork": return actionAddArtwork(p);
            case "unlinkArtwork": return actionUnlinkArtwork(p);
            case "selectArtwork": return actionSelectArtwork(p);
            case "selectLayer": return actionSelectLayerById(p);
            case "moveArtwork": return actionMoveArtwork(p);
            case "keySwitch": return actionKeySwitch(p);
            case "setSwitch": return actionSetSwitch(p);
            case "renderSwitchThumbnails": return actionRenderSwitchThumbnails(p);
            case "selectSwitchArtwork": return actionSelectSwitchArtwork(p);
            case "selectColorLinks": return actionSelectColorLinks(p);
            case "selectColorProperty": return actionSelectColorProperty(p);
            case "moveControl": return actionMoveControl(p);
            case "createColor": return actionCreateColor(p);
            case "addColors": return actionAddColors(p);
            case "unlinkColor": return actionUnlinkColor(p);
            case "setColor": return actionSetColor(p);
            case "setColorLive": return actionSetColorLive(p);
            case "renameColor": return actionRenameColor(p);
            case "removeColor": return actionRemoveColor(p);
            case "combineColor": return actionCombineColor(p);
            case "spillColor": return actionSpillColor(p);
            case "publish": return actionPublish(p);
            case "openInEG": return actionOpenInEG(p);
            case "publishStatus": {
                var status = publishStatus(p.targetId);
                status.includeState = false;
                return SI_ok(status);
            }
            default: throw new Error("Unknown action: " + action);
        }
    }

    function dispatch(action, payloadEncoded) {
        try {
            var p = {};
            if (payloadEncoded) p = JSONX.parse(decodeURIComponent(String(payloadEncoded)));
            var res = runAction(String(action), p);
            if (res && res.ok) {
                if (res.includeState !== false) {
                    try { res.state = buildState(); } catch (stateError) { res.state = null; res.stateError = errText(stateError); }
                }
                delete res.includeState;
            } else if (res && res.code !== "CONFIRM") {
                try { res.state = buildState(); } catch (ignoreState) {}
            }
            return JSONX.stringify(res);
        } catch (e) {
            return JSONX.stringify({ ok: false, error: errText(e) });
        }
    }

    /* ============================================================
       Public host API
       ============================================================ */

    function boot(preferId) {
        try {
            LOCK = null;
            if (preferId) {
                var comp = activeComp();
                if (comp) {
                    var ctl = findControllerById(comp, preferId);
                    if (ctl) { markFollowedComp(comp); CURRENT_ID = controllerId(ctl); }
                }
            }
            return JSONX.stringify(buildState());
        } catch (e) {
            return JSONX.stringify({ ok: false, error: errText(e) });
        }
    }
    function state() {
        try { return JSONX.stringify(buildState()); }
        catch (e) { return JSONX.stringify({ ok: false, error: errText(e) }); }
    }
    function poll() {
        try { return JSONX.stringify(pollState()); }
        catch (e) { return JSONX.stringify({ ok: false, error: errText(e) }); }
    }
    function selection() {
        try {
            var comp = activeComp(), ctl = comp ? pickController(comp) : null;
            return JSONX.stringify({
                ok: true,
                selection: selectionSummary(comp, ctl, true),
                comp: comp ? { id: comp.id, name: comp.name } : null,
                controller: ctl ? { id: controllerId(ctl), name: layerName(ctl) } : null
            });
        } catch (e) {
            return JSONX.stringify({ ok: false, error: errText(e) });
        }
    }

    return {
        version: VERSION,
        buildId: BUILD_ID,
        dispatch: dispatch,
        boot: boot,
        state: state,
        poll: poll,
        selection: selection
    };
})();

function SI_boot(preferId) { return SI_HOST.boot(preferId); }
function SI_dispatch(action, payloadEncoded) { return SI_HOST.dispatch(action, payloadEncoded); }
function SI_state() { return SI_HOST.state(); }
function SI_poll() { return SI_HOST.poll(); }
function SI_selection() { return SI_HOST.selection(); }
