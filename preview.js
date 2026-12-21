/*
 * Development-only preview harness.
 * This file is loaded by index.html but does nothing inside CEP:
 * when the Adobe bridge exists it returns immediately. It lets the panel
 * run in a normal browser with an in-memory mock of the ExtendScript host.
 */
(function () {
    "use strict";
    if (window.__adobe_cep__) return;

    var BUILD_ID = "3.4.17_cep_46";
    var rev = 1;
    var essentialMode = null;
    var panelLock = null;
    var essentialFixture = {
        layerId: 666, layerName: "TestRig", sourceName: "TestRig",
        controls: [
            { name: "X • AXZ", propertyIndex: 1, type: "dropdown", labels: ["Shape Layer 6", "Shape Layer 4", "Shape Layer 5"], values: [1, 2, 3], currentIndex: 0, currentValue: 1, effectName: "AXZ" },
            { name: "Master Control 1 • Switch", propertyIndex: 5, type: "dropdown", labels: ["Shape Layer 3", "Shape Layer 2", "Shape Layer 1"], values: [1, 2, 3], currentIndex: 0, currentValue: 1, effectName: "Switch" },
            { name: "Skin Tone", propertyIndex: 3, type: "color", labels: [], values: [], currentIndex: 0, currentValue: null, color: [0.9098, 0.6902, 0.5412, 1], hex: "#E8B08A", effectName: "Skin Tone", controllerName: "Character Control" }
        ]
    };

    function clone(v) { return JSON.parse(JSON.stringify(v)); }
    function bump() { rev++; }

    var state = {
        comp: { id: 1, name: "Character", width: 1920, height: 1080, duration: 10, frameRate: 24 },
        controllers: [{ id: "ctl-1", name: "Character Control", ownership: "MCT" }],
        controller: {
            id: "ctl-1", name: "Character Control", ownership: "MCT", sourceId: null, layerId: 10, index: 1,
            switchCount: 2, colorCount: 1, linkedLayerCount: 6, linkedLinkCount: 7, effectCount: 3
        },
        controls: [
            {
                name: "Outfit", kind: "switch", type: "dropdown", effectIndex: 1, matchName: "ADBE Dropdown Control",
                itemCount: 3, linkedCount: 3, linkedLinks: 4, pushed: true, missing: false
            },
            {
                name: "Expression", kind: "switch", type: "slider", effectIndex: 2, matchName: "ADBE Slider Control",
                itemCount: 3, linkedCount: 2, linkedLinks: 2, pushed: false, missing: false
            },
            {
                name: "Skin Tone", kind: "color", type: "color", effectIndex: 3, matchName: "ADBE Color Control",
                itemCount: 0, linkedCount: 2, linkedLinks: 2, pushed: false, hex: "#E8B08A",
                color: [0.9098, 0.6902, 0.5412, 1], missing: false
            }
        ],
        switches: [
            {
                name: "Outfit", type: "dropdown", effectIndex: 1, matchName: "ADBE Dropdown Control",
                labels: ["None", "Casual", "Formal"],
                items: [
                    { index: 0, label: "None", linked: [] },
                    { index: 1, label: "Casual", linked: [{ layerId: 101, name: "Torso" }, { layerId: 102, name: "Arm Left" }] },
                    { index: 2, label: "Formal", linked: [{ layerId: 105, name: "Jacket" }] }
                ],
                linkedCount: 3, linkedLinks: 4
            },
            {
                name: "Expression", type: "slider", effectIndex: 2, matchName: "ADBE Slider Control",
                labels: ["Neutral", "Smile", "Wink"],
                items: [
                    { index: 0, label: "Neutral", linked: [{ layerId: 106, name: "Mouth Neutral" }] },
                    { index: 1, label: "Smile", linked: [{ layerId: 107, name: "Mouth Smile" }] },
                    { index: 2, label: "Wink", linked: [] }
                ],
                linkedCount: 2, linkedLinks: 2
            }
        ],
        colors: [
            {
                name: "Skin Tone", effectIndex: 3, matchName: "ADBE Color Control",
                color: [0.9098, 0.6902, 0.5412, 1], hex: "#E8B08A",
                links: [
                    { layerId: 101, layerName: "Arm Left", label: "Arm Left • Fill 1 • Color", ref: { layerId: 101, path: [1, 1, 1] } },
                    { layerId: 102, layerName: "Head", label: "Head • Fill 1 • Color", ref: { layerId: 102, path: [1, 1, 1] } }
                ]
            }
        ],
        targets: [
            { id: 1, name: "Character", active: true, controllerComp: true },
            { id: 2, name: "Main Comp", active: false, controllerComp: false },
            { id: 3, name: "Lower Thirds", active: false, controllerComp: false }
        ]
    };

    var publishedByTarget = {};
    function findTargetById(id) {
        for (var ti = 0; ti < state.targets.length; ti++) if (String(state.targets[ti].id) === String(id)) return state.targets[ti];
        return null;
    }

    var fullSelection = {
        visible: true,
        layerCount: 2,
        layerNames: ["Arm Left", "Arm Right"],
        layers: [
            { id: 101, name: "Arm Left", shape: false },
            { id: 102, name: "Arm Right", shape: false }
        ],
        selectedPropertyCount: 2,
        shapeLayerCount: 1,
        shapeLayers: [{ id: 103, name: "Head Shapes" }],
        colorProps: [
            { ref: { layerId: 101, path: [1, 1] }, label: "Arm Left • Fill 1 • Color", expressioned: false }
        ],
        colorTargets: [
            { ref: { layerId: 101, path: [1, 1] }, label: "Arm Left • Fill 1 • Color", expressioned: false },
            { ref: { layerId: 102, path: [1, 1] }, label: "Arm Right • Fill 1 • Color", expressioned: false }
        ],
        uniqueColors: [
            { hex: "#E8B08A", rgb: [0.91, 0.69, 0.54], count: 2 },
            { hex: "#3B4A5A", rgb: [0.23, 0.29, 0.35], count: 1 }
        ],
        canAdopt: true,
        canRepair: true,
        oneLayerName: "Arm Left"
    };

    function recompute() {
        var ctl = state.controller;
        if (!ctl) return;
        ctl.switchCount = state.switches.length;
        ctl.colorCount = state.colors.length;
        ctl.effectCount = state.controls.length;
        var layers = {}, links = 0, i, j;
        for (i = 0; i < state.switches.length; i++) {
            var sw = state.switches[i], layerCount = 0, linkCount = 0, seen = {};
            for (j = 0; j < sw.items.length; j++) {
                sw.items[j].index = j;
                var itemLayers = sw.items[j].linked || [];
                linkCount += itemLayers.length;
                for (var k = 0; k < itemLayers.length; k++) {
                    var key = String(itemLayers[k].layerId);
                    if (!seen[key]) { seen[key] = true; layerCount++; }
                    layers[key] = true;
                }
            }
            sw.linkedCount = layerCount;
            sw.linkedLinks = linkCount;
            sw.labels = sw.items.map(function (it) { return it.label; });
            links += linkCount;
            for (j = 0; j < state.controls.length; j++) {
                if (state.controls[j].name === sw.name) {
                    state.controls[j].itemCount = sw.items.length;
                    state.controls[j].linkedCount = layerCount;
                    state.controls[j].linkedLinks = linkCount;
                    state.controls[j].type = sw.type;
                }
            }
        }
        for (i = 0; i < state.colors.length; i++) {
            var co = state.colors[i];
            var coLayers = {}, coLinks = co.links || [];
            for (j = 0; j < coLinks.length; j++) coLayers[String(coLinks[j].layerId)] = true;
            links += coLinks.length;
            for (j = 0; j < state.controls.length; j++) {
                if (state.controls[j].name === co.name) {
                    state.controls[j].linkedCount = Object.keys(coLayers).length;
                    state.controls[j].linkedLinks = coLinks.length;
                    state.controls[j].hex = co.hex;
                    state.controls[j].color = co.color;
                }
            }
        }
        ctl.linkedLayerCount = Object.keys(layers).length;
        ctl.linkedLinkCount = links;
    }

    function buildState() {
        recompute();
        return {
            version: "3.4.17",
            compat: "2.9.1",
            buildId: BUILD_ID,
            comp: state.comp,
            loadables: { controllers: state.controllers.length, essentials: 1 },
            locked: !!panelLock,
            pinned: !!(panelLock && String(panelLock.compId) !== String(state.comp.id)),
            activeComp: { id: state.comp.id, name: state.comp.name },
            controllers: clone(state.controllers),
            controller: state.controller ? clone(state.controller) : null,
            controls: clone(state.controls),
            switches: clone(state.switches),
            colors: clone(state.colors),
            targets: clone(state.targets),
            essential: essentialMode ? clone(essentialFixture) : null,
            selection: {
                visible: true, layerCount: 2, layerNames: ["Arm Left", "Arm Right"],
                selectedPropertyCount: 2, shapeLayerCount: 1, canAdopt: true, canRepair: true,
                oneLayerName: "Arm Left"
            },
            suggestion: null,
            flags: {
                hasComp: true,
                hasController: !!state.controller,
                canAdopt: true,
                canRepair: true
            }
        };
    }

    function ok(extra) {
        var out = { ok: true };
        if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
        out.state = buildState();
        return JSON.stringify(out);
    }
    function okPlain(extra) {
        var out = { ok: true };
        if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
        return JSON.stringify(out);
    }
    function confirm(message, label) {
        return JSON.stringify({ ok: false, code: "CONFIRM", message: message, confirmLabel: label || "Confirm" });
    }
    function fail(message) {
        return JSON.stringify({ ok: false, error: message });
    }
    function findSwitch(name) {
        for (var i = 0; i < state.switches.length; i++) if (state.switches[i].name === name) return state.switches[i];
        return null;
    }
    function findColor(name) {
        for (var i = 0; i < state.colors.length; i++) if (state.colors[i].name === name) return state.colors[i];
        return null;
    }

    function dispatch(action, payload) {
        payload = payload || {};
        var sw, co, i;
        switch (action) {
            case "state":
                return ok();
            case "refresh":
                return ok();
            case "selection":
                return okPlain({
                    includeState: false,
                    selection: clone(fullSelection),
                    comp: clone(state.comp),
                    controller: state.controller ? { id: state.controller.id, name: state.controller.name } : null
                });
            case "setController":
                essentialMode = null;
                bump();
                return ok({ silent: true });
            case "moveControl": {
                var from = -1;
                for (i = 0; i < state.controls.length; i++) if (state.controls[i].name === payload.name) from = i;
                if (from < 0) return fail("Control not found.");
                var moved = state.controls.splice(from, 1)[0];
                state.controls.splice(Math.max(0, Math.min(state.controls.length, Number(payload.to))), 0, moved);
                for (i = 0; i < state.controls.length; i++) state.controls[i].effectIndex = i + 1;
                for (i = 0; i < state.switches.length; i++) {
                    for (var ci = 0; ci < state.controls.length; ci++) if (state.controls[ci].name === state.switches[i].name) state.switches[i].effectIndex = ci + 1;
                }
                for (i = 0; i < state.colors.length; i++) {
                    for (var cj = 0; cj < state.controls.length; cj++) if (state.controls[cj].name === state.colors[i].name) state.colors[i].effectIndex = cj + 1;
                }
                bump();
                return ok({ silent: true });
            }
            case "moveItem": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                var item = sw.items.splice(payload.from, 1)[0];
                sw.items.splice(Math.max(0, Math.min(sw.items.length, payload.to)), 0, item);
                bump();
                return ok({ silent: true });
            }
            case "createSwitch": {
                var type = payload.type === "slider" ? "slider" : "dropdown";
                var labels = [];
                if (payload.empty) labels = ["Item 1"];
                else {
                    var count = payload.layerIds && payload.layerIds.length ? payload.layerIds.length : 1;
                    for (i = 0; i < count; i++) labels.push("Item " + (i + 1));
                }
                if (payload.none) labels.unshift("None");
                var newSwitch = {
                    name: payload.name, type: type, effectIndex: state.controls.length + 1,
                    matchName: type === "slider" ? "ADBE Slider Control" : "ADBE Dropdown Control",
                    items: labels.map(function (label, idx) {
                        return { index: idx, label: label, linked: label === "None" ? [] : [{ layerId: 200 + idx, name: "Artwork " + (idx + 1) }] };
                    }),
                    linkedCount: labels.length, linkedLinks: labels.length
                };
                state.switches.push(newSwitch);
                var at = payload.insertAt === null || payload.insertAt === undefined ? state.controls.length : Number(payload.insertAt);
                state.controls.splice(Math.max(0, Math.min(state.controls.length, at)), 0, {
                    name: payload.name, kind: "switch", type: type, effectIndex: 1, matchName: newSwitch.matchName,
                    itemCount: labels.length, linkedCount: labels.length, linkedLinks: labels.length, pushed: false, missing: false
                });
                bump();
                return ok({ message: "Created Switch “" + payload.name + "” with " + labels.length + " items." });
            }
            case "addItems": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                if (payload.forceEmpty) {
                    var at2 = payload.insertAt === null || payload.insertAt === undefined ? sw.items.length : Number(payload.insertAt);
                    sw.items.splice(at2, 0, { index: at2, label: "New Item", linked: [] });
                    bump();
                    return ok({ message: "Added empty Item “New Item”." });
                }
                var addCount = payload.layerIds && payload.layerIds.length ? payload.layerIds.length : 1;
                var insertAt = payload.insertAt === null || payload.insertAt === undefined ? sw.items.length : Number(payload.insertAt);
                for (i = 0; i < addCount; i++) {
                    sw.items.splice(insertAt + i, 0, {
                        index: insertAt + i, label: "Item " + (insertAt + i + 1),
                        linked: [{ layerId: 300 + i, name: "New Artwork " + (i + 1) }]
                    });
                }
                bump();
                return ok({ message: "Added " + addCount + " items." });
            }
            case "addArtwork": {
                sw = findSwitch(payload.name);
                if (!sw || !sw.items[payload.index]) return fail("Item not found.");
                var addIds = payload.layerIds || [400];
                for (i = 0; i < addIds.length; i++) sw.items[payload.index].linked.push({ layerId: addIds[i], name: "Layer " + addIds[i] });
                bump();
                return ok({ message: "Added " + addIds.length + " artwork layers." });
            }
            case "unlinkArtwork": {
                sw = findSwitch(payload.name);
                if (!sw || !sw.items[payload.index]) return fail("Item not found.");
                sw.items[payload.index].linked = sw.items[payload.index].linked.filter(function (l) { return String(l.layerId) !== String(payload.layerId); });
                bump();
                return ok({ message: "Unlinked artwork." });
            }
            case "removeItem": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                if (sw.items.length <= 1) return fail("A Switch must contain at least one Item.");
                if (!payload.force) return confirm("Remove “" + sw.items[payload.index].label + "”?\n\nThe Item indexing in this Switch will change.", "Remove Item");
                sw.items.splice(payload.index, 1);
                bump();
                return ok({ message: "Removed Item." });
            }
            case "setPanelLock":
                panelLock = { kind: payload.kind, compId: payload.compId, id: payload.id, layerId: payload.layerId, name: payload.name };
                return okPlain({ silent: true, includeState: false });
            case "clearPanelLock":
                panelLock = null;
                return okPlain({ silent: true, includeState: false });
            case "activeCompInfo":
                return okPlain({ comp: { id: state.comp.id, name: state.comp.name }, silent: true, includeState: false });
            case "loadController":
                essentialMode = true;
                bump();
                return ok({ message: "Loaded Essential Properties from “TestRig”." });
            case "loadPick": {
                var lpComp = state.comp ? { id: state.comp.id, name: state.comp.name } : null;
                var lpSelection = { layerCount: 2, target: null, sameAsCurrent: false, canDirect: false };
                var lpComps = [
                    { id: 1, name: "Character", folder: "", controllerCount: 1, essentialCount: 1 },
                    { id: 2, name: "Main Comp", folder: "Shots", controllerCount: 0, essentialCount: 1 },
                    { id: 3, name: "Rig Master", folder: "Rigs", controllerCount: 1, essentialCount: 0 }
                ];
                if (payload.project) {
                    return okPlain({
                        probe: false, project: true, hasComp: false, comp: null,
                        activeCompId: lpComp ? lpComp.id : null,
                        selection: lpSelection, items: [], comps: lpComps,
                        silent: true, includeState: false
                    });
                }
                if (payload.probe) {
                    return okPlain({ probe: true, hasComp: !!lpComp, comp: lpComp, selection: lpSelection, items: [], comps: [] });
                }
                var lpItems = [];
                if (lpComp) {
                    if (state.controller) {
                        lpItems.push({
                            kind: "controller", compId: lpComp.id, controllerId: state.controller.id, layerId: state.controller.layerId,
                            name: state.controller.name, ownership: state.controller.ownership, count: state.controls.length, current: !essentialMode
                        });
                    }
                    lpItems.push({
                        kind: "essential", compId: lpComp.id, layerId: essentialFixture.layerId, name: essentialFixture.layerName,
                        sourceName: essentialFixture.sourceName, count: essentialFixture.controls.length, current: !!essentialMode
                    });
                }
                return ok({
                    probe: false, hasComp: !!lpComp, comp: lpComp, selection: lpSelection, items: lpItems,
                    activeCompId: lpComp ? lpComp.id : null,
                    comps: lpComps
                });
            }
            case "loadTarget":
                if (payload.kind === "essential") {
                    essentialMode = true;
                    if (payload.layerId === 777) { essentialFixture.layerId = 777; essentialFixture.layerName = "SecondRig"; essentialFixture.sourceName = "SecondRig"; }
                    else { essentialFixture.layerId = 666; essentialFixture.layerName = "TestRig"; essentialFixture.sourceName = "TestRig"; }
                    bump();
                    return ok({ message: "Loaded Essential Properties from “" + essentialFixture.layerName + "”." });
                }
                if (payload.kind === "controller") {
                    essentialMode = null;
                    bump();
                    return ok({ message: "Loaded “" + (state.controller ? state.controller.name : "Master Control") + "”." });
                }
                return fail("Choose a control to load.");
            case "exitEssential":
                essentialMode = null;
                bump();
                return ok({ message: "Exited Essential Properties." });
            case "setEssentialSwitch": {
                var sesCtl = null;
                for (i = 0; i < essentialFixture.controls.length; i++) {
                    if (essentialFixture.controls[i].propertyIndex === parseInt(payload.propertyIndex, 10) && essentialFixture.controls[i].type !== "color") { sesCtl = essentialFixture.controls[i]; break; }
                }
                if (!sesCtl) return fail("Switch not found.");
                bump();
                return ok({ message: "Switched to “" + (payload.label || "Option") + "”." });
            }
            case "keyEssential": {
                if (payload.type === "color" && payload.color && payload.color.length) {
                    for (i = 0; i < essentialFixture.controls.length; i++) {
                        var keCtl = essentialFixture.controls[i];
                        if (keCtl.type === "color" && keCtl.propertyIndex === parseInt(payload.propertyIndex, 10)) {
                            keCtl.color = payload.color.slice(0, 4);
                            if (keCtl.color.length < 4) keCtl.color.push(1);
                            keCtl.hex = "#" + [0, 1, 2].map(function (ci) { var n = Math.round(Math.max(0, Math.min(1, Number(keCtl.color[ci]) || 0)) * 255).toString(16).toUpperCase(); return n.length < 2 ? "0" + n : n; }).join("");
                        }
                    }
                    bump();
                }
                return ok({ message: "Keyed “" + (payload.label || "Option") + "” at the playhead." });
            }
            case "setEssentialColor": {
                var secCtl = null;
                for (i = 0; i < essentialFixture.controls.length; i++) {
                    if (essentialFixture.controls[i].type === "color" && essentialFixture.controls[i].propertyIndex === parseInt(payload.propertyIndex, 10)) { secCtl = essentialFixture.controls[i]; break; }
                }
                if (!secCtl) return fail("That Essential Property is no longer available.");
                var secRaw = payload.color && payload.color.length ? payload.color : [0.5, 0.5, 0.5, 1];
                secCtl.color = [
                    Math.max(0, Math.min(1, Number(secRaw[0]) || 0)),
                    Math.max(0, Math.min(1, Number(secRaw[1]) || 0)),
                    Math.max(0, Math.min(1, Number(secRaw[2]) || 0)),
                    secRaw.length > 3 ? Math.max(0, Math.min(1, Number(secRaw[3]) || 0)) : 1
                ];
                secCtl.hex = "#" + [0, 1, 2].map(function (ci) { var n = Math.round(secCtl.color[ci] * 255).toString(16).toUpperCase(); return n.length < 2 ? "0" + n : n; }).join("");
                bump();
                return ok({ silent: true, color: secCtl.color, hex: secCtl.hex });
            }
            case "renderEssentialThumbnails": {
                var essColors = ["#ffffff", "#7aef77", "#7790ef"];
                var essFiles = [];
                var essCount = payload.count || 1;
                for (i = 0; i < essCount; i++) {
                    var essLabel = String((essentialFixture.controls[0].labels || [])[i] || ("State " + (i + 1)));
                    var essSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
                        '<rect width="320" height="180" fill="#1a1b1e"/>' +
                        '<rect x="110" y="34" width="100" height="92" rx="8" fill="' + essColors[(i + 2) % 3] + '" stroke="#dd4122" stroke-width="8"/>' +
                        '<text x="160" y="160" fill="#b5bac1" font-family="Arial, sans-serif" font-size="13" text-anchor="middle">' + essLabel + "</text></svg>";
                    essFiles.push({ index: i, path: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(essSvg), crop: { x: 0, y: 0, w: 1920, h: 1080 } });
                }
                return ok({ files: essFiles });
            }
            case "renameController": {
                if (!payload.name) return fail("Enter a name.");
                if (state.controller) state.controller.name = payload.name;
                for (i = 0; i < state.controllers.length; i++) if (state.controllers[i].ownership) state.controllers[i].name = payload.name;
                bump();
                return ok({ message: "Renamed Master Control." });
            }
            case "keySwitch":
                return ok({ message: "Keyed “Item” at the playhead." });
            case "setSwitch": {
                var sset = findSwitch(payload.name);
                if (!sset) return fail("Switch not found.");
                var si = parseInt(payload.index, 10);
                if (isNaN(si) || si < 0 || si >= sset.labels.length) return fail("Item not found.");
                bump();
                return ok({ message: "Switched to “" + sset.labels[si] + "”." });
            }
            case "moveArtwork": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                var fromItem = sw.items[payload.from], toItem = sw.items[payload.to], found = -1;
                if (!fromItem || !toItem) return fail("Item not found.");
                for (i = 0; i < (fromItem.linked || []).length; i++) if (String(fromItem.linked[i].layerId) === String(payload.layerId)) found = i;
                if (found < 0) return fail("Artwork not found.");
                var link = fromItem.linked.splice(found, 1)[0];
                toItem.linked = toItem.linked || [];
                toItem.linked.push(link);
                for (i = 0; i < state.controls.length; i++) {
                    if (state.controls[i].name === sw.name) {
                        state.controls[i].linkedCount = 0;
                        var seen = {};
                        for (var k = 0; k < sw.items.length; k++) for (var j = 0; j < (sw.items[k].linked || []).length; j++) {
                            var lid = String(sw.items[k].linked[j].layerId);
                            if (!seen[lid]) { seen[lid] = true; state.controls[i].linkedCount++; }
                        }
                    }
                }
                bump();
                return ok({ message: "Moved artwork." });
            }
            case "renderSwitchThumbnails": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                var onlyIdx = payload.index === undefined || payload.index === null ? null : Number(payload.index);
                var mockFiles = [], mockColors = ["#339eff", "#5dd39e", "#f0b95c", "#ed6a6a", "#b48cff"];
                for (i = 0; i < sw.items.length; i++) {
                    if (onlyIdx !== null && i !== onlyIdx) continue;
                    if (!(sw.items[i].linked || []).length) continue;
                    var safeLabel = String(sw.items[i].label).replace(/&/g, "&amp;").replace(/</g, "&lt;");
                    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
                        '<rect width="320" height="180" fill="#1a1b1e"/>' +
                        '<rect x="110" y="34" width="100" height="92" rx="8" fill="' + mockColors[i % mockColors.length] + '" stroke="#dd4122" stroke-width="8"/>' +
                        '<text x="160" y="160" fill="#b5bac1" font-family="Arial, sans-serif" font-size="13" text-anchor="middle">' + safeLabel + "</text></svg>";
                    mockFiles.push({
                        index: i,
                        path: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
                        crop: { x: 0, y: 0, w: 1920, h: 1080 }
                    });
                }
                return ok({ files: mockFiles, signature: "mock" });
            }
            case "renameItem": {
                sw = findSwitch(payload.name);
                if (!sw || !sw.items[payload.index]) return fail("Item not found.");
                sw.items[payload.index].label = payload.label;
                bump();
                return ok({ message: "Renamed Item to “" + payload.label + "”." });
            }
            case "convertSwitch": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                if (!payload.force) return confirm("Convert this Switch? Item names and artwork links will be preserved.", "Convert");
                sw.type = payload.type;
                for (i = 0; i < state.controls.length; i++) if (state.controls[i].name === sw.name) state.controls[i].type = sw.type;
                bump();
                return ok({ message: "Converted Switch to " + (sw.type === "slider" ? "Slider" : "Dropdown") + "." });
            }
            case "renameSwitch": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                sw.name = payload.to;
                for (i = 0; i < state.controls.length; i++) if (state.controls[i].name === payload.name) state.controls[i].name = payload.to;
                bump();
                return ok({ message: "Renamed Switch to “" + payload.to + "”." });
            }
            case "removeSwitch": {
                sw = findSwitch(payload.name);
                if (!sw) return fail("Switch not found.");
                if (!payload.force) return confirm("Remove “" + payload.name + "”?\n\nArtwork linked to this Switch will no longer be controlled by it.", "Remove Switch");
                state.switches = state.switches.filter(function (x) { return x.name !== payload.name; });
                state.controls = state.controls.filter(function (x) { return x.name !== payload.name; });
                bump();
                return ok({ message: "Removed Switch “" + payload.name + "”." });
            }
            case "createColor": {
                var queued = payload.mode === "layers" ? 2 : 1;
                for (i = 0; i < queued; i++) {
                    var colorName = queued === 1 ? payload.name : payload.name + " " + (i + 1);
                    state.colors.push({
                        name: colorName, effectIndex: state.controls.length + 1, matchName: "ADBE Color Control",
                        color: [0.4 + i * 0.1, 0.55, 0.7, 1], hex: "#66A3C7",
                        links: [{ layerId: 101, layerName: "Arm Left", label: "Arm Left • Fill 1 • Color", ref: { layerId: 101, path: [1, 1, 1] } }]
                    });
                    state.controls.push({
                        name: colorName, kind: "color", type: "color", effectIndex: state.controls.length + 1, matchName: "ADBE Color Control",
                        itemCount: 0, linkedCount: 1, linkedLinks: 1, pushed: false, hex: "#66A3C7", color: [0.4, 0.55, 0.7, 1], missing: false
                    });
                }
                bump();
                return ok({ message: "Created Color “" + payload.name + "”." });
            }
            case "addColors": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                var addLinks = payload.propRefs && payload.propRefs.length ? payload.propRefs.length : 2;
                for (i = 0; i < addLinks; i++) {
                    co.links.push({
                        layerId: 500 + i, layerName: "Selected Layer " + (i + 1),
                        label: "Selected Layer " + (i + 1) + " • Fill 1 • Color",
                        ref: { layerId: 500 + i, path: [1, 1, 1] }
                    });
                }
                bump();
                return ok({ message: "Added " + addLinks + " properties." });
            }
            case "unlinkColor": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                co.links = co.links.slice(0, Math.max(0, co.links.length - 1));
                bump();
                return ok({ message: "Unlinked color property." });
            }
            case "setColor": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                co.color = [Number(payload.r), Number(payload.g), Number(payload.b), 1];
                co.hex = "#" + [payload.r, payload.g, payload.b].map(function (v) {
                    var n = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).toUpperCase();
                    return n.length < 2 ? "0" + n : n;
                }).join("");
                bump();
                return ok({ message: "Master color updated." });
            }
            case "setColorLive": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                var slc = [Number(payload.r), Number(payload.g), Number(payload.b), 1];
                co.color = slc;
                co.hex = "#" + [payload.r, payload.g, payload.b].map(function (v) {
                    var n = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).toUpperCase();
                    return n.length < 2 ? "0" + n : n;
                }).join("");
                for (i = 0; i < state.controls.length; i++) if (state.controls[i].kind === "color" && state.controls[i].name === payload.name) state.controls[i].hex = co.hex;
                bump();
                return ok({ silent: true, color: slc, hex: co.hex });
            }
            case "renameColor": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                co.name = payload.to;
                for (i = 0; i < state.controls.length; i++) if (state.controls[i].name === payload.name) state.controls[i].name = payload.to;
                bump();
                return ok({ message: "Renamed Color to “" + payload.to + "”." });
            }
            case "removeColor": {
                co = findColor(payload.name);
                if (!co) return fail("Color not found.");
                if (!payload.force) return confirm("Remove “" + payload.name + "”?\n\nProperties linked to this Color will no longer be controlled by it.", "Remove Color");
                state.colors = state.colors.filter(function (x) { return x.name !== payload.name; });
                state.controls = state.controls.filter(function (x) { return x.name !== payload.name; });
                bump();
                return ok({ message: "Removed Color “" + payload.name + "”." });
            }
            case "combineColor":
                if (!payload.force) return confirm("Combine?", "Combine");
                state.colors = state.colors.filter(function (x) { return x.name !== payload.source; });
                state.controls = state.controls.filter(function (x) { return x.name !== payload.source; });
                bump();
                return ok({ message: "Combined “" + payload.source + "” into “" + payload.destination + "”." });
            case "spillColor":
                bump();
                return ok({ message: "Spilled color to 2 properties." });
            case "selectArtwork":
            case "selectSwitchArtwork":
            case "selectColorLinks":
            case "selectColorProperty":
            case "selectController":
            case "selectLayer":
            case "revealController":
            case "revealLayer":
            case "focusEffect":
                return ok({ silent: true });
            case "repairSelected":
                return ok({ message: "Master-controller identity was already present." });
            case "createController":
                essentialMode = null;
                state.controller = {
                    id: "ctl-2", name: payload.name, ownership: "MCT", sourceId: null, layerId: 11, index: 1,
                    switchCount: 0, colorCount: 0, linkedLayerCount: 0, linkedLinkCount: 0, effectCount: 0
                };
                state.controllers.push({ id: "ctl-2", name: payload.name, ownership: "MCT" });
                state.controls = []; state.switches = []; state.colors = [];
                bump();
                return ok({ message: "Created Master Control “" + payload.name + "”." });
            case "adoptSelected":
                essentialMode = null;
                return ok({ message: "Using “Arm Left” as the Master Control." });
            case "removeController":
                if (!payload.force) return confirm("Remove this Master Control?", "Remove Master Control");
                state.controller = null; state.controls = []; state.switches = []; state.colors = [];
                bump();
                return ok({ message: "Removed Master Control." });
            case "publishStatus": {
                var psTid = payload.targetId ? String(payload.targetId) : String(state.comp.id);
                var psTgt = findTargetById(psTid) || state.targets[0];
                var entries = state.controls.map(function (c) {
                    var isPushed = !!publishedByTarget[psTid + "|" + c.name] || (psTid === String(state.comp.id) && !!c.pushed);
                    return {
                        name: c.name, kind: c.kind === "color" ? "Color" : "Switch",
                        type: c.type === "slider" ? "Slider" : c.type === "color" ? "Color" : "Dropdown",
                        key: "Effect:" + c.effectIndex, effectIndex: c.effectIndex, matchName: c.matchName,
                        pushed: isPushed, canPush: true
                    };
                });
                var pushedCount = entries.filter(function (e) { return e.pushed; }).length;
                return okPlain({
                    includeState: false,
                    target: { id: psTgt.id, name: psTgt.name, isActive: psTid === String(state.comp.id) },
                    targets: clone(state.targets),
                    entries: entries,
                    pushedCount: pushedCount,
                    totalCount: entries.length,
                    eligibleCount: entries.length - pushedCount
                });
            }
            case "publish": {
                var pubTid = payload.targetId ? String(payload.targetId) : String(state.comp.id);
                var pubTgt = findTargetById(pubTid) || state.targets[0];
                if (!payload.force && pubTid !== String(state.comp.id)) {
                    return confirm("The target composition “" + pubTgt.name + "” is not the current composition (“" + state.comp.name + "”). Push these controls to “" + pubTgt.name + "” instead?", "Push to Target");
                }
                var pubCount = 0;
                state.controls.forEach(function (c) {
                    if (!payload.all && c.name !== payload.name) return;
                    var pKey = pubTid + "|" + c.name;
                    var pAlready = !!publishedByTarget[pKey] || (pubTid === String(state.comp.id) && !!c.pushed);
                    if (pAlready) return;
                    publishedByTarget[pKey] = true;
                    if (pubTid === String(state.comp.id)) c.pushed = true;
                    pubCount++;
                });
                bump();
                return ok({ message: pubCount ? (payload.all ? "Pushed all eligible controls to Essential Graphics." : "Pushed “" + payload.name + "” to Essential Graphics.") : "All eligible controls are already pushed." });
            }
            case "openInEG":
                return ok({ silent: true });
            default:
                return fail("Unknown action: " + action);
        }
    }

    window.SI_PREVIEW = {
        enabled: true,
        evalScript: function (code) {
            return new Promise(function (resolve) {
                var started = Date.now();
                setTimeout(function () {
                    try {
                        if (code.indexOf("SI_boot(") === 0) {
                            resolve(JSON.stringify(buildState()));
                        } else if (code.indexOf("SI_state()") === 0) {
                            resolve(JSON.stringify(buildState()));
                        } else if (code.indexOf("SI_poll()") === 0) {
                            resolve(JSON.stringify({ buildId: BUILD_ID, hasComp: true, comp: { id: 1, name: "Character" }, signature: "rev" + rev }));
                        } else if (code.indexOf("SI_dispatch(") === 0) {
                            var match = code.match(/^SI_dispatch\((.*)\)$/);
                            if (!match) { resolve(fail("Bad dispatch call.")); return; }
                            var args = JSON.parse("[" + match[1] + "]");
                            var action = args[0];
                            var payload = args[1] ? JSON.parse(decodeURIComponent(args[1])) : {};
                            resolve(dispatch(action, payload));
                        } else {
                            resolve("");
                        }
                    } catch (e) {
                        resolve(JSON.stringify({ ok: false, error: e.message || String(e) }));
                    }
                }, Date.now() - started > 20 ? 0 : 30);
            });
        }
    };
})();
