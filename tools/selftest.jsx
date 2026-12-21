/*
 * SWITCHYITCHY 3.4.14 - After Effects runtime self-test (development only)
 *
 * This file is NOT packaged with the extension. It loads jsx/host.jsx into a
 * running After Effects, builds throw-away compositions, exercises every core
 * SI_dispatch action and reports PASS/FAIL to a log file.
 *
 * Run: File > Scripts > Run Script File... then open the log path shown below.
 */

(function () {
    var SELF = null;
    try { SELF = new File($.fileName); } catch (ignoreSelf) { SELF = null; }
    var TOOLS = SELF && SELF.exists ? SELF.parent : new Folder(Folder.current.fsName);
    var ROOT = TOOLS.parent;
    var HOST = ROOT.fsName + "/jsx/host.jsx";
    var LOG = TOOLS.fsName + "/selftest.log";

    var lines = [], pass = 0, fail = 0, created = [];
    function log(s) { lines.push(String(s)); }
    function section(s) { log(""); log("== " + s + " =="); }
    function check(name, cond, detail) {
        if (cond) { pass++; log("PASS  " + name); }
        else { fail++; log("FAIL  " + name + (detail === undefined ? "" : "   [" + detail + "]")); }
    }
    function near(a, b, tol) {
        if (a === null || a === undefined || b === null || b === undefined) return false;
        return Math.abs(Number(a) - Number(b)) <= (tol === undefined ? 0.002 : tol);
    }
    function sameColor(v, want) {
        if (!v || !want) return false;
        return near(v[0], want[0]) && near(v[1], want[1]) && near(v[2], want[2]);
    }
    function flush() {
        var f = new File(LOG);
        f.encoding = "UTF-8";
        if (!f.open("w")) return false;
        f.write(lines.join("\n"));
        f.close();
        return true;
    }

    /* ---- payload encoding (ExtendScript has no JSON) ---- */
    function jstr(v) {
        var s = String(v), out = "", i, c;
        for (i = 0; i < s.length; i++) {
            c = s.charAt(i);
            if (c === "\\") out += "\\\\";
            else if (c === '"') out += '\\"';
            else if (c === "\n") out += "\\n";
            else if (c === "\r") out += "\\r";
            else if (c === "\t") out += "\\t";
            else out += c;
        }
        return '"' + out + '"';
    }
    function jenc(v) {
        var t = typeof v, a = [], k, i;
        if (v === null || v === undefined) return "null";
        if (t === "string") return jstr(v);
        if (t === "number") return isFinite(v) ? String(v) : "null";
        if (t === "boolean") return v ? "true" : "false";
        if (v instanceof Array) {
            for (i = 0; i < v.length; i++) a.push(jenc(v[i]));
            return "[" + a.join(",") + "]";
        }
        for (k in v) if (v.hasOwnProperty(k)) a.push(jstr(k) + ":" + jenc(v[k]));
        return "{" + a.join(",") + "}";
    }
    function call(action, payload) {
        var raw = SI_dispatch(action, payload ? encodeURIComponent(jenc(payload)) : "");
        var res = null;
        try { res = eval("(" + raw + ")"); } catch (e) { res = null; }
        if (!res) { check("dispatch(" + action + ") returns JSON", false, raw); return { ok: false }; }
        return res;
    }

    /* ---- layer helpers ---- */
    function L(comp, n) {
        for (var i = 1; i <= comp.numLayers; i++) {
            try { if (comp.layer(i).name === n) return comp.layer(i); } catch (e) {}
        }
        return null;
    }
    function op(layer) { return layer.property("ADBE Transform Group").property("ADBE Opacity"); }
    function opVal(layer) { try { return op(layer).valueAtTime(0, false); } catch (e) { return -999; } }
    function opExpr(layer) { try { return String(op(layer).expression || ""); } catch (e) { return ""; } }
    function addFill(layer, rgba) {
        var root = layer.property("ADBE Root Vectors Group");
        var grp = root.addProperty("ADBE Vector Group");
        var fill = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        var color = fill.property("ADBE Vector Fill Color");
        color.setValue(rgba);
        return color;
    }
    function shape(comp, name, rgba) {
        var l = comp.layers.addShape();
        l.name = name;
        var color = addFill(l, rgba);
        return { layer: l, color: color };
    }
    function fillVal(color) { try { return color.valueAtTime(0, false); } catch (e) { return null; } }
    function findEffectSafe(layer, name) {
        var parade = layer.property("ADBE Effect Parade");
        for (var i = 1; i <= parade.numProperties; i++) if (parade.property(i).name === name) return parade.property(i);
        return null;
    }
    function menuText(fx) {
        try { return String(fx.property(1).valueText || ""); } catch (e) { return ""; }
    }

    /* ---- registry readers (same formats as 2.9.1) ---- */
    function registry(ctl) {
        var c = ctl.comment || "", p = c.indexOf("MCT_REGISTRY_V1="), out = [];
        if (p < 0) return out;
        var s = c.substring(p + "MCT_REGISTRY_V1=".length), e = s.indexOf("MCT_END");
        if (e >= 0) s = s.substring(0, e);
        s = s.replace(/^\s+|\s+$/g, "");
        var rows = s.split("\n"), i, j, a, labels;
        for (i = 0; i < rows.length; i++) {
            if (!rows[i]) continue;
            a = rows[i].split("|");
            labels = [];
            if (a[3]) { var raw = a[3].split(","); for (j = 0; j < raw.length; j++) labels.push(decodeURIComponent(raw[j])); }
            out.push({ name: decodeURIComponent(a[0]), type: a[1], labels: labels });
        }
        return out;
    }
    function colourRegistry(ctl) {
        var c = ctl.comment || "", p = c.indexOf("MCT_COLOUR_REGISTRY_V1="), out = [];
        if (p < 0) return out;
        var s = c.substring(p + "MCT_COLOUR_REGISTRY_V1=".length), e = s.indexOf("MCT_COLOUR_END");
        if (e >= 0) s = s.substring(0, e);
        s = s.replace(/^\s+|\s+$/g, "");
        if (!s) return out;
        var raw = s.split(",");
        for (var i = 0; i < raw.length; i++) if (raw[i]) out.push(decodeURIComponent(raw[i]));
        return out;
    }
    function essentialRegistry(ctl) {
        var c = ctl.comment || "", p = c.indexOf("MCT_ESSENTIAL_REGISTRY_V1="), out = [];
        if (p < 0) return out;
        var s = c.substring(p + "MCT_ESSENTIAL_REGISTRY_V1=".length), e = s.indexOf("MCT_ESSENTIAL_END");
        if (e >= 0) s = s.substring(0, e);
        s = s.replace(/^\s+|\s+$/g, "");
        if (!s) return out;
        var raw = s.split(",");
        for (var i = 0; i < raw.length; i++) if (raw[i]) out.push(decodeURIComponent(raw[i]));
        return out;
    }
    function labelsOf(state, name) {
        var list = state && state.switches ? state.switches : [], i, j, out = [];
        for (i = 0; i < list.length; i++) {
            if (list[i].name !== name) continue;
            for (j = 0; j < list[i].labels.length; j++) out.push(list[i].labels[j]);
        }
        return out;
    }
    function has(arr, v) {
        for (var i = 0; i < arr.length; i++) if (arr[i] === v) return true;
        return false;
    }
    function deleteCompByName(name) {
        for (var i = app.project.numItems; i >= 1; i--) {
            var it = app.project.item(i);
            try { if (it instanceof CompItem && it.name === name) it.remove(); } catch (e) {}
        }
    }

    var comp = null, target = null;
    try {
        section("Host load");
        try { $.evalFile(new File(HOST)); } catch (loadErr) { check("host.jsx evaluates", false, loadErr.toString()); }
        check("host exposes SI_dispatch", typeof SI_dispatch === "function");
        check("host exposes SI_boot", typeof SI_boot === "function");
        check("host exposes SI_poll", typeof SI_poll === "function");
        var boot = null;
        try { boot = eval("(" + SI_boot("") + ")"); } catch (bootErr) { boot = null; }
        check("SI_boot returns JSON state", !!boot && boot.version === "3.4.14", boot ? boot.error : "parse failed");

        section("Composition setup");
        deleteCompByName("SI SELFTEST");
        deleteCompByName("SI TARGET");
        try {
            comp = app.project.items.addComp("SI SELFTEST", 640, 480, 1, 5, 25);
            created.push(comp);
            try { app.project.activeItem = comp; } catch (setActive) {}
            if (app.project.activeItem !== comp) comp.openInViewer();
        } catch (compErr) { throw new Error("Could not create test composition: " + compErr.toString()); }
        check("test composition is active", app.project.activeItem === comp);

        var A = shape(comp, "Arm Left", [0.9, 0.2, 0.2, 1]);
        var B = shape(comp, "Arm Right", [0.2, 0.9, 0.2, 1]);
        var C = shape(comp, "Arm Extra", [0.2, 0.2, 0.9, 1]);
        var D = shape(comp, "Spare", [0.5, 0.5, 0.5, 1]);
        check("shape layers created", comp.numLayers === 4, comp.numLayers);

        section("Master Control");
        var r = call("createController", { name: "SI Master" });
        check("createController ok", r.ok === true, r.error);
        var ctl = L(comp, "SI Master");
        check("controller layer created", !!ctl);
        check("controller layer is first", ctl && ctl.index === 1, ctl && ctl.index);
        check("controller tagged MCT_CONTROLLER_V1", ctl && String(ctl.comment).indexOf("MCT_CONTROLLER_V1=") > 0);
        check("controller ownership MCT", ctl && String(ctl.comment).indexOf("MCT_CONTROLLER_OWNERSHIP_V1=MCT") >= 0);
        check("controller source id stored", ctl && String(ctl.comment).indexOf("MCT_CONTROLLER_SOURCE_V1=") === 0);
        check("controller is a guide layer", ctl && ctl.guideLayer === true);
        check("state reports one controller", r.state && r.state.controllers.length === 1, r.state && r.state.controllers.length);

        section("Create dropdown Switch");
        r = call("createSwitch", { name: "Outfit", type: "dropdown", layerIds: [A.layer.id, B.layer.id] });
        check("createSwitch ok", r.ok === true, r.error);
        var fx = ctl.effect("Outfit");
        check("dropdown effect exists", !!fx);
        check("dropdown reports 2 items in state", (function () {
            var sw = r.state && r.state.switches ? r.state.switches : [];
            for (var i = 0; i < sw.length; i++) if (sw[i].name === "Outfit") return sw[i].labels.length === 2 && sw[i].items.length === 2;
            return false;
        })());
        check("registry entry written", registry(ctl).length === 1 && registry(ctl)[0].name === "Outfit");
        check("registry labels in order", registry(ctl)[0] && registry(ctl)[0].labels.join("|") === "Arm Left|Arm Right", registry(ctl)[0] && registry(ctl)[0].labels.join("|"));
        check("state has 2 switch items", labelsOf(r.state, "Outfit").length === 2);
        check("Arm Left expression uses Menu 1", opExpr(A.layer).indexOf('effect("Outfit")("Menu")') > 0 && opExpr(A.layer).indexOf("choice == 1") > 0);
        check("Arm Right expression uses Menu 2", opExpr(B.layer).indexOf("choice == 2") > 0);
        check("expressions carry 2.9.1 marker", opExpr(A.layer).indexOf("// MINI CHARACTER TOOLKIT") === 0);
        check("current value is 1", near(fx.property(1).value, 1));
        check("Arm Left visible at value 1", near(opVal(A.layer), 100), opVal(A.layer));
        check("Arm Right hidden at value 1", near(opVal(B.layer), 0), opVal(B.layer));

        section("Switch value changes");
        fx.property(1).setValue(2);
        check("Arm Left hidden at value 2", near(opVal(A.layer), 0), opVal(A.layer));
        check("Arm Right visible at value 2", near(opVal(B.layer), 100), opVal(B.layer));

        section("Rename Switch");
        r = call("renameSwitch", { name: "Outfit", to: "Look" });
        check("renameSwitch ok", r.ok === true, r.error);
        check("effect renamed", !!ctl.effect("Look") && !findEffectSafe(ctl, "Outfit"));
        check("expressions point at new name", opExpr(A.layer).indexOf('effect("Look")') > 0 && opExpr(B.layer).indexOf('effect("Look")') > 0);
        check("visible layer preserved after rename", near(opVal(B.layer), 100) && near(opVal(A.layer), 0), opVal(A.layer) + "/" + opVal(B.layer));
        check("registry renamed", registry(ctl)[0].name === "Look", registry(ctl)[0].name);

        section("Add Items");
        r = call("addItems", { name: "Look", layerIds: [C.layer.id], insertAt: 1 });
        check("addItems ok", r.ok === true, r.error);
        check("labels inserted at index 1", registry(ctl)[0].labels.join("|") === "Arm Left|Arm Extra|Arm Right", registry(ctl)[0].labels.join("|"));
        check("existing expressions remapped", opExpr(B.layer).indexOf("choice == 3") > 0, opExpr(B.layer).replace(/\n/g, " "));
        check("new layer linked at value 2", opExpr(C.layer).indexOf("choice == 2") > 0);
        check("current selection remapped to 3", near(ctl.effect("Look").property(1).value, 3), ctl.effect("Look").property(1).value);
        check("visible layer still Arm Right", near(opVal(B.layer), 100) && near(opVal(A.layer), 0) && near(opVal(C.layer), 0),
            opVal(A.layer) + "/" + opVal(B.layer) + "/" + opVal(C.layer));

        section("Move item 0 -> 2");
        r = call("moveItem", { name: "Look", from: 0, to: 2 });
        check("moveItem ok", r.ok === true, r.error);
        check("labels reordered", registry(ctl)[0].labels.join("|") === "Arm Extra|Arm Right|Arm Left", registry(ctl)[0].labels.join("|"));
        check("Arm Left expression follows item", opExpr(A.layer).indexOf("choice == 3") > 0, opExpr(A.layer).replace(/\n/g, " "));
        check("Arm Right expression follows item", opExpr(B.layer).indexOf("choice == 2") > 0, opExpr(B.layer).replace(/\n/g, " "));
        check("Arm Extra expression follows item", opExpr(C.layer).indexOf("choice == 1") > 0, opExpr(C.layer).replace(/\n/g, " "));
        check("current visible artwork unchanged", near(opVal(B.layer), 100) && near(opVal(A.layer), 0) && near(opVal(C.layer), 0),
            opVal(A.layer) + "/" + opVal(B.layer) + "/" + opVal(C.layer));
        check("current menu value remapped", near(ctl.effect("Look").property(1).value, 2), ctl.effect("Look").property(1).value);

        section("Move item 2 -> 0");
        r = call("moveItem", { name: "Look", from: 2, to: 0 });
        check("moveItem back ok", r.ok === true, r.error);
        check("labels back to original order", registry(ctl)[0].labels.join("|") === "Arm Left|Arm Extra|Arm Right", registry(ctl)[0].labels.join("|"));
        check("visible artwork still Arm Right", near(opVal(B.layer), 100), opVal(B.layer));
        check("menu value back to 3", near(ctl.effect("Look").property(1).value, 3), ctl.effect("Look").property(1).value);

        section("Item rename");
        r = call("renameItem", { name: "Look", index: 1, label: "Arm Middle" });
        check("renameItem ok", r.ok === true, r.error);
        check("label renamed", registry(ctl)[0].labels.join("|") === "Arm Left|Arm Middle|Arm Right", registry(ctl)[0].labels.join("|"));
        var vt = "";
        try {
            ctl.effect("Look").property(1).setValue(2);
            vt = menuText(ctl.effect("Look"));
            ctl.effect("Look").property(1).setValue(3);
        } catch (menuErr) { vt = ""; }
        check("dropdown item label updated", vt === "" || vt.indexOf("Arm Middle") >= 0, vt);

        section("Artwork move and keying");
        check("Timeline reveal commands available", app.findMenuCommandId("Reveal Properties with Keyframes") > 0 && app.findMenuCommandId("Reveal All Modified Properties") > 0);
        r = call("moveArtwork", { name: "Look", from: 0, to: 1, layerId: A.layer.id });
        check("moveArtwork ok", r.ok === true, r.error);
        check("moved artwork targets the new item", opExpr(A.layer).indexOf("choice == 2") > 0, opExpr(A.layer).replace(/\n/g, " "));
        r = call("moveArtwork", { name: "Look", from: 1, to: 0, layerId: A.layer.id });
        check("moveArtwork back ok", r.ok === true && opExpr(A.layer).indexOf("choice == 1") > 0, r.error);
        function propSelectedInTimeline(layer, prop) {
            var layers = comp.selectedLayers || [];
            if (layers.length !== 1 || layers[0].id !== layer.id) return false;
            var sps = layers[0].selectedProperties || [];
            for (var k = 0; k < sps.length; k++) {
                try { if (sps[k].name === prop.name && String(sps[k].matchName) === String(prop.matchName)) return true; } catch (ig) {}
            }
            return false;
        }
        var lookProp = ctl.effect("Look").property(1);
        var keyedBefore = lookProp.value;
        comp.time = 2;
        r = call("keySwitch", { name: "Look", index: 1 });
        check("keySwitch ok", r.ok === true, r.error);
        check("keySwitch adds a keyframe", lookProp.numKeys === 1, lookProp.numKeys);
        check("keySwitch selects controller layer", comp.selectedLayers.length === 1 && comp.selectedLayers[0].id === ctl.id, comp.selectedLayers.length);
        check("keySwitch reveals property in Timeline", propSelectedInTimeline(ctl, lookProp));
        try { lookProp.removeKey(1); } catch (ignoreKey) {}
        try { lookProp.setValue(keyedBefore); } catch (ignoreRestore) {}
        comp.time = 0;
        r = call("setSwitch", { name: "Look", index: 1 });
        check("setSwitch ok", r.ok === true, r.error);
        check("setSwitch changes value", Number(lookProp.value) === 2, lookProp.value);
        check("setSwitch adds no keyframe", lookProp.numKeys === 0, lookProp.numKeys);
        check("setSwitch selects controller layer", comp.selectedLayers.length === 1 && comp.selectedLayers[0].id === ctl.id, comp.selectedLayers.length);
        check("setSwitch reveals property in Timeline", propSelectedInTimeline(ctl, lookProp));
        r = call("setSwitch", { name: "Look", index: 0 });
        check("setSwitch back ok", r.ok === true && Number(lookProp.value) === 1, r.error || lookProp.value);
        comp.time = 2;
        r = call("keySwitch", { name: "Look", index: 1 });
        check("keySwitch for keyed test ok", r.ok === true, r.error);
        comp.time = 0;
        r = call("setSwitch", { name: "Look", index: 2 });
        check("setSwitch refuses when keyed elsewhere", r.ok === false && !!r.error && lookProp.numKeys === 1, r.error || lookProp.numKeys);
        comp.time = 2;
        r = call("setSwitch", { name: "Look", index: 2 });
        check("setSwitch updates existing key at playhead", r.ok === true && lookProp.numKeys === 1 && Number(lookProp.value) === 3, r.error || (lookProp.numKeys + "/" + lookProp.value));
        try { lookProp.removeKey(1); } catch (ignoreKey2) {}
        try { lookProp.setValue(keyedBefore); } catch (ignoreRestore2) {}
        comp.time = 0;
        r = call("renderSwitchThumbnails", { name: "Look", index: 0 });
        check("renderSwitchThumbnails ok", r.ok === true, r.error);
        check("thumbnail path returned", r.files && r.files.length === 1 && String(r.files[0].path).indexOf(".png") > 0,
            r.files && r.files.length);
        var firstThumbPath = r.files && r.files[0] ? String(r.files[0].path) : "";
        r = call("renderSwitchThumbnails", { name: "Look", index: 0 });
        check("re-render ok", r.ok === true, r.error);
        check("re-render uses a fresh filename", firstThumbPath && r.files && r.files.length === 1 &&
            String(r.files[0].path) !== firstThumbPath, r.files && r.files[0] ? r.files[0].path : "");
        check("re-render returns a crop", r.files && r.files[0] && r.files[0].crop &&
            r.files[0].crop.w > 0 && r.files[0].crop.h > 0, r.files && r.files[0] && r.files[0].crop);

        section("Create Color (Shape Layers mode)");
        r = call("createColor", { name: "Skin", mode: "layers", shapeLayerIds: [A.layer.id] });
        check("createColor ok", r.ok === true, r.error);
        var skin = ctl.effect("Skin");
        check("color effect exists", !!skin && skin.matchName === "ADBE Color Control");
        check("color registry written", has(colourRegistry(ctl), "Skin"), colourRegistry(ctl).join(","));
        check("fill expression linked", String(A.color.expression || "").indexOf("// MINI CHARACTER TOOLKIT COLOR") === 0);
        check("state lists color link", (function () {
            var cs = r.state && r.state.colors ? r.state.colors : [];
            for (var i = 0; i < cs.length; i++) if (cs[i].name === "Skin" && cs[i].links.length === 1) return true;
            return false;
        })());

        section("Set master color");
        r = call("setColor", { name: "Skin", r: 0.1, g: 0.5, b: 0.9 });
        check("setColor ok", r.ok === true, r.error);
        check("master color updated", sameColor(skin.property(1).value, [0.1, 0.5, 0.9]), skin.property(1).value);
        check("linked fill follows master", sameColor(fillVal(A.color), [0.1, 0.5, 0.9]), fillVal(A.color));
        check("alpha preserved", near(fillVal(A.color)[3], 1, 0.01), fillVal(A.color)[3]);

        section("Live color preview");
        r = call("setColorLive", { name: "Skin", r: 0.2, g: 0.4, b: 0.6 });
        check("setColorLive ok", r.ok === true, r.error);
        check("master color updates live", sameColor(skin.property(1).value, [0.2, 0.4, 0.6]), skin.property(1).value);
        check("linked fill follows live color", sameColor(fillVal(A.color), [0.2, 0.4, 0.6]), fillVal(A.color));
        r = call("setColor", { name: "Skin", r: 0.1, g: 0.5, b: 0.9 });
        check("restore master color ok", r.ok === true, r.error);

        section("Paste Color to Shape Layer");
        for (var sl = 1; sl <= comp.numLayers; sl++) {
            try { comp.layer(sl).selected = false; } catch (ignoreSel) {}
            try {
                var slp = comp.layer(sl).selectedProperties || [];
                for (var sj = 0; sj < slp.length; sj++) slp[sj].selected = false;
            } catch (ignoreSP) {}
        }
        B.layer.selected = true;
        r = call("spillColor", { name: "Skin" });
        check("pasteColor accepts selected Shape Layer", r.ok === true, r.error);
        check("shape layer fill receives master color", sameColor(fillVal(B.color), [0.1, 0.5, 0.9]), fillVal(B.color));
        try { B.layer.selected = false; } catch (ignoreBSel) {}

        section("Combine Colors");
        r = call("createColor", { name: "Accent", mode: "layers", shapeLayerIds: [B.layer.id] });
        check("second color created", r.ok === true && !!ctl.effect("Accent"), r.error);
        r = call("combineColor", { destination: "Skin", source: "Accent", force: true });
        check("combineColor ok", r.ok === true, r.error);
        check("source color removed", !ctl.effect("Accent"));
        check("source registry cleaned", !has(colourRegistry(ctl), "Accent"), colourRegistry(ctl).join(","));
        check("combined fill points at destination", String(B.color.expression || "").indexOf('effect("Skin")') > 0);
        check("destination keeps 2 links", (function () {
            var cs = r.state && r.state.colors ? r.state.colors : [];
            for (var i = 0; i < cs.length; i++) if (cs[i].name === "Skin") return cs[i].links.length === 2;
            return false;
        })());

        section("Publish to Essential Graphics");
        target = app.project.items.addComp("SI TARGET", 640, 480, 1, 5, 25);
        created.push(target);
        var targetKey = String(target.id);
        r = call("publish", { targetId: targetKey, all: true });
        check("publish to other comp asks confirmation", r.ok === false && r.code === "CONFIRM" && r.confirmLabel === "Push to Target", r.code || r.error || r.message);
        r = call("publish", { targetId: targetKey, all: true, force: true });
        check("publish all ok", r.ok === true, r.error);
        check("essential registry populated", essentialRegistry(ctl).length >= 2, essentialRegistry(ctl).join(","));
        var again = call("publish", { targetId: targetKey, all: true, force: true });
        check("second publish reports already pushed", again.ok === true && String(again.message).indexOf("already") >= 0, again.message || again.error);
        r = call("publishStatus", { targetId: targetKey });
        check("publishStatus ok", r.ok === true, r.error);
        check("publishStatus reports selected target comp", !!(r.target && String(r.target.id) === targetKey && r.target.isActive === false), r.target ? (r.target.id + "/" + r.target.isActive) : "null");
        check("target comp received essential properties", (function () {
            var probeComp = app.project.items.addComp("SI TARGET PROBE", 640, 480, 1, 5, 25);
            created.push(probeComp);
            var probeLayer = probeComp.layers.add(target);
            var go = null;
            try { go = probeLayer.property("ADBE Layer Overrides"); } catch (ignoreGo) { go = null; }
            return !!(go && go.numProperties > 0);
        })());

        section("Remove Item");
        r = call("removeItem", { name: "Look", index: 0, force: true });
        check("removeItem ok", r.ok === true, r.error);
        check("labels after removal", registry(ctl)[0].labels.join("|") === "Arm Middle|Arm Right", registry(ctl)[0].labels.join("|"));
        check("removed layer expression cleared", opExpr(A.layer) === "", opExpr(A.layer).replace(/\n/g, " "));
        check("removed layer opacity restored", near(opVal(A.layer), 100), opVal(A.layer));
        check("remaining expressions remapped", opExpr(B.layer).indexOf("choice == 2") > 0, opExpr(B.layer).replace(/\n/g, " "));
        check("current artwork preserved", near(opVal(B.layer), 100), opVal(B.layer));

        section("Remove Switch");
        r = call("removeSwitch", { name: "Look", force: true });
        check("removeSwitch ok", r.ok === true, r.error);
        check("effect removed", !ctl.effect("Look"));
        check("registry cleared", registry(ctl).length === 0);
        check("linked opacity expressions cleared", opExpr(B.layer) === "" && opExpr(C.layer) === "", opExpr(B.layer).replace(/\n/g, " "));
        check("linked opacity restored", near(opVal(B.layer), 100) && near(opVal(C.layer), 100), opVal(B.layer) + "/" + opVal(C.layer));

        section("Remove Color");
        r = call("removeColor", { name: "Skin", force: true });
        check("removeColor ok", r.ok === true, r.error);
        check("color effect removed", !ctl.effect("Skin"));
        check("color registry cleared", colourRegistry(ctl).length === 0, colourRegistry(ctl).join(","));
        check("fill expressions cleared", String(A.color.expression || "") === "" && String(B.color.expression || "") === "");
        var vA = null, vB = null, eA = "", eB = "";
        try { vA = A.color.valueAtTime(0, false); } catch (readA) { eA = readA.toString(); }
        try { vB = B.color.valueAtTime(0, false); } catch (readB) { eB = readB.toString(); }
        check("fill A keeps last master value", sameColor(vA, [0.1, 0.5, 0.9]), vA + " " + eA);
        check("fill B keeps last master value", sameColor(vB, [0.1, 0.5, 0.9]), vB + " " + eB);

        section("Name escaping");
        r = call("createSwitch", { name: 'Quote "Q" \u00fc', type: "dropdown", layerIds: [D.layer.id] });
        check("switch with quotes/unicode created", r.ok === true, r.error);
        check("name round-trips through registry", registry(ctl).length === 1 && registry(ctl)[0].name === 'Quote "Q" \u00fc',
            registry(ctl)[0] && registry(ctl)[0].name);
        check("quoted name escaped in expression", String(D.layer.property("ADBE Transform Group").property("ADBE Opacity").expression || "").indexOf('\\"Q\\"') > 0);
        check("quoted expression evaluates", near(opVal(D.layer), 100), opVal(D.layer));
        r = call("removeSwitch", { name: 'Quote "Q" \u00fc', force: true });
        check("quoted switch removed", r.ok === true && registry(ctl).length === 0, r.error);

        section("Slider Switch");
        r = call("createSwitch", { name: "Turn", type: "slider", layerIds: [A.layer.id, C.layer.id] });
        check("slider switch created", r.ok === true, r.error);
        var turn = ctl.effect("Turn");
        check("slider effect exists", !!turn && turn.matchName === "ADBE Slider Control");
        check("slider is 0-based", opExpr(A.layer).indexOf('("Slider")') > 0 && opExpr(A.layer).indexOf("choice == 0") > 0);
        check("slider range clamps in expression", opExpr(A.layer).indexOf("Math.max(0, Math.min(1") > 0, opExpr(A.layer).replace(/\n/g, " "));
        turn.property(1).setValueAtTime(0, 1);
        turn.property(1).setValueAtTime(1, 0);
        turn.property(1).setValueAtTime(2, 1);
        check("slider moves artwork", near(opVal(A.layer), 0) && near(opVal(C.layer), 100), opVal(A.layer) + "/" + opVal(C.layer));
        check("slider switch keyed", turn.property(1).numKeys === 3, turn.property(1).numKeys);
        r = call("convertSwitch", { name: "Turn", type: "dropdown", force: true });
        check("convert to dropdown ok", r.ok === true, r.error);
        check("converted effect is dropdown", (function () {
            var cfx = ctl.effect("Turn");
            if (!cfx) return false;
            try { return cfx.property(1).isDropdownEffect === true; } catch (ce) { return false; }
        })());
        var turnDown = ctl.effect("Turn");
        check("dropdown conversion keeps keys", !!turnDown && turnDown.property(1).numKeys === 3, turnDown ? turnDown.property(1).numKeys : "no effect");
        check("dropdown key times preserved", (function () {
            var p = turnDown ? turnDown.property(1) : null;
            return !!p && near(p.keyTime(1), 0) && near(p.keyTime(2), 1) && near(p.keyTime(3), 2);
        })());
        check("dropdown key values remapped", (function () {
            var p = turnDown ? turnDown.property(1) : null;
            return !!p && near(p.keyValue(1), 2) && near(p.keyValue(2), 1) && near(p.keyValue(3), 2);
        })());
        check("dropdown keys use HOLD", (function () {
            var p = turnDown ? turnDown.property(1) : null;
            try { return !!p && p.keyOutInterpolationType(1) === KeyframeInterpolationType.HOLD; } catch (ke) { return false; }
        })());
        check("converted value remapped", near(ctl.effect("Turn").property(1).value, 2), ctl.effect("Turn").property(1).value);
        check("converted artwork preserved", near(opVal(C.layer), 100), opVal(C.layer));
        r = call("convertSwitch", { name: "Turn", type: "slider", force: true });
        check("convert back to slider ok", r.ok === true, r.error);
        var turnSlider = ctl.effect("Turn");
        check("slider conversion keeps keys", !!turnSlider && turnSlider.property(1).numKeys === 3, turnSlider ? turnSlider.property(1).numKeys : "no effect");
        check("slider key times preserved", (function () {
            var p = turnSlider ? turnSlider.property(1) : null;
            return !!p && near(p.keyTime(1), 0) && near(p.keyTime(2), 1) && near(p.keyTime(3), 2);
        })());
        check("slider key values remapped", (function () {
            var p = turnSlider ? turnSlider.property(1) : null;
            return !!p && near(p.keyValue(1), 1) && near(p.keyValue(2), 0) && near(p.keyValue(3), 1);
        })());
        check("slider keys use LINEAR", (function () {
            var p = turnSlider ? turnSlider.property(1) : null;
            try { return !!p && p.keyOutInterpolationType(1) === KeyframeInterpolationType.LINEAR; } catch (ke) { return false; }
        })());
        check("slider value remapped", near(ctl.effect("Turn").property(1).value, 1), ctl.effect("Turn").property(1).value);
        r = call("removeSwitch", { name: "Turn", force: true });
        check("slider switch removed", r.ok === true, r.error);

        section("Keyed item removal");
        r = call("createSwitch", { name: "KeyedRemove", type: "slider", layerIds: [B.layer.id, C.layer.id, D.layer.id] });
        check("keyed remove switch created", r.ok === true, r.error);
        var kr = ctl.effect("KeyedRemove");
        if (kr) {
            kr.property(1).setValueAtTime(0, 0);
            kr.property(1).setValueAtTime(1, 2);
            kr.property(1).setValueAtTime(2, 1);
        }
        r = call("removeItem", { name: "KeyedRemove", index: 0, force: true });
        check("keyed removeItem ok", r.ok === true, r.error);
        var kr2 = ctl.effect("KeyedRemove");
        check("keyed remove preserves keys", !!kr2 && kr2.property(1).numKeys === 3, kr2 ? kr2.property(1).numKeys : "no effect");
        check("keyed remove remaps key values", (function () {
            var p = kr2 ? kr2.property(1) : null;
            return !!p && near(p.keyValue(1), 0) && near(p.keyValue(2), 1) && near(p.keyValue(3), 0);
        })());
        r = call("removeSwitch", { name: "KeyedRemove", force: true });
        check("keyed remove switch cleaned", r.ok === true, r.error);

        section("Empty Switch (3.0 extension)");
        r = call("createSwitch", { name: "Empty", type: "dropdown", empty: true, none: true });
        check("empty switch created", r.ok === true, r.error);
        check("empty switch labels", registry(ctl).length === 1 && registry(ctl)[0].labels.join("|") === "None|Item 1",
            registry(ctl)[0] && registry(ctl)[0].labels.join("|"));
        check("empty switch includeNone false", (function () {
            var c = ctl.comment || "", p = c.indexOf("MCT_REGISTRY_V1="), s = c.substring(p), a = s.split("|");
            return a[2] === "0";
        })(), String(ctl.comment).substring(0, 90));
        r = call("renameItem", { name: "Empty", index: 1, label: "Item Two" });
        check("empty switch item rename ok", r.ok === true, r.error);
        for (var es = 1; es <= comp.numLayers; es++) { try { comp.layer(es).selected = false; } catch (eSel) {} }
        D.layer.selected = true;
        r = call("addItems", { name: "Empty", forceEmpty: true, insertAt: 2 });
        check("empty item added to empty switch", r.ok === true, r.error);
        check("forced empty item ignores selected artwork", (function () {
            var sw = r.state && r.state.switches ? r.state.switches : [];
            for (var i = 0; i < sw.length; i++) if (sw[i].name === "Empty") {
                for (var j = 0; j < sw[i].items.length; j++) if (sw[i].items[j].label === "New Item") return sw[i].items[j].linked.length === 0;
            }
            return false;
        })());
        try { D.layer.selected = false; } catch (eD) {}
        check("empty item appended", registry(ctl)[0].labels.join("|") === "None|Item Two|New Item", registry(ctl)[0].labels.join("|"));
        r = call("moveItem", { name: "Empty", from: 2, to: 1 });
        check("empty item reorder ok", r.ok === true, r.error);
        check("empty item order updated", registry(ctl)[0].labels.join("|") === "None|New Item|Item Two", registry(ctl)[0].labels.join("|"));
        r = call("removeSwitch", { name: "Empty", force: true });
        check("empty switch removed", r.ok === true && registry(ctl).length === 0, r.error);

        section("Protected expressions");
        A.layer.property("ADBE Transform Group").property("ADBE Opacity").expression = "value * 2";
        r = call("createSwitch", { name: "Blocked", type: "dropdown", layerIds: [A.layer.id] });
        check("foreign expression rejected", r.ok === false && !!r.error, r.error || r.message);
        check("no partial effect left behind", !ctl.effect("Blocked"));
        check("foreign expression untouched", opExpr(A.layer) === "value * 2", opExpr(A.layer));
        A.layer.property("ADBE Transform Group").property("ADBE Opacity").expression = "";

        section("Selected color targets (property identity)");
        for (var dl = 1; dl <= comp.numLayers; dl++) {
            try { comp.layer(dl).selected = false; } catch (ignoreDeselect) {}
            try {
                var dprops = comp.layer(dl).selectedProperties || [];
                for (var dp = 0; dp < dprops.length; dp++) dprops[dp].selected = false;
            } catch (ignoreDprops) {}
        }
        r = call("selectColorProperty", { ref: { layerId: D.layer.id, path: [2, 1, 2, 1, 4] } });
        check("selectColorProperty ok", r.ok === true, r.error);
        var pickedSel = null;
        try { pickedSel = eval("(" + SI_selection() + ")"); } catch (selErr) { pickedSel = null; }
        check("selection exposes one color target", !!pickedSel && pickedSel.selection.colorTargets.length === 1,
            pickedSel && pickedSel.selection.colorTargets.length);
        check("selection exposes one color property", !!pickedSel && pickedSel.selection.colorProps.length === 1,
            pickedSel && pickedSel.selection.colorProps.length);
        check("selection exposes one unique color", !!pickedSel && pickedSel.selection.uniqueColors.length === 1,
            pickedSel && pickedSel.selection.uniqueColors.length);
        if (pickedSel && pickedSel.selection.colorTargets.length) {
            r = call("createColor", { name: "Picked", mode: "properties", propRefs: [pickedSel.selection.colorTargets[0].ref] });
            check("createColor from selected property ok", r.ok === true, r.error);
            check("selected property linked", String(D.color.expression || "").indexOf('effect("Picked")') > 0);
            r = call("removeColor", { name: "Picked", force: true });
            check("picked color removed", r.ok === true && !ctl.effect("Picked"), r.error);
        }

        section("Load selected Master Control");
        for (var ll = 1; ll <= comp.numLayers; ll++) comp.layer(ll).selected = (comp.layer(ll).name === "SI Master");
        r = call("loadController", {});
        check("loadController loads a selected Master Control", r.ok === true, r.error || r.message);
        var pollSingle = null;
        try { pollSingle = eval("(" + SI_poll() + ")"); } catch (pollErr) { pollSingle = null; }
        check("poll exposes single selected Master Control", !!pollSingle && !!pollSingle.selectedMaster && pollSingle.selectedMaster.name === "SI Master",
            pollSingle && pollSingle.selectedMaster && pollSingle.selectedMaster.name);
        for (var mm = 1; mm <= comp.numLayers; mm++) comp.layer(mm).selected = (comp.layer(mm).name === "SI Master" || comp.layer(mm).name === "Arm Left");
        var pollMulti = null;
        try { pollMulti = eval("(" + SI_poll() + ")"); } catch (pollErr2) { pollMulti = null; }
        check("poll ignores multi-selection for auto-load", !!pollMulti && pollMulti.selectedMaster === null,
            pollMulti && pollMulti.selectedMaster && pollMulti.selectedMaster.name);
        for (var nn = 1; nn <= comp.numLayers; nn++) comp.layer(nn).selected = (comp.layer(nn).name === "Arm Left");
        r = call("loadController", {});
        check("loadController rejects a non-master selection", r.ok === false, r.error || r.message);

        section("Load Control picker");
        var pickComp = app.project.items.addComp("SI PICKER", 640, 480, 1, 5, 25);
        created.push(pickComp);
        var pickEssential = pickComp.layers.add(target);
        try { app.project.activeItem = pickComp; } catch (pickActive) {}
        if (app.project.activeItem !== pickComp) pickComp.openInViewer();
        r = call("createController", { name: "SI Pick Master" });
        check("picker test controller created", r.ok === true, r.error);
        r = call("loadPick", { probe: true });
        check("loadPick probe ok", r.ok === true && r.probe === true && r.hasComp === true && r.state === undefined,
            r.error || ("state=" + (r.state ? "present" : "absent")));
        r = call("loadPick", { project: true });
        check("loadPick project lists loadable compositions", r.ok === true && r.project === true && r.hasComp === false &&
            Array.isArray(r.comps) && r.comps.length >= 1 && r.state === undefined,
            r.error || (r.comps ? r.comps.length : "no comps"));
        r = call("loadPick", {});
        check("loadPick lists active comp loadables", r.ok === true && r.items && r.items.length === 2,
            r.error || (r.items && r.items.length));
        var pickEssItem = null, pickCtlItem = null;
        if (r.items) for (var pk = 0; pk < r.items.length; pk++) {
            if (r.items[pk].kind === "essential") pickEssItem = r.items[pk];
            if (r.items[pk].kind === "controller") pickCtlItem = r.items[pk];
        }
        check("loadPick finds Essential Properties precomp", !!pickEssItem && pickEssItem.count >= 1, pickEssItem ? pickEssItem.count : "none");
        check("loadPick finds Master Control item", !!pickCtlItem && pickCtlItem.ownership === "MCT", pickCtlItem ? pickCtlItem.ownership : "none");
        for (var ps = 1; ps <= pickComp.numLayers; ps++) pickComp.layer(ps).selected = (pickComp.layer(ps).id === pickEssential.id);
        r = call("loadPick", { probe: true });
        check("loadPick probe detects single Essential selection", r.ok === true && r.selection && r.selection.canDirect === true &&
            r.selection.target && r.selection.target.kind === "essential",
            r.error || (r.selection ? r.selection.canDirect + "/" + (r.selection.target && r.selection.target.kind) : "no selection"));
        r = call("loadTarget", { compId: pickComp.id, kind: "essential", layerId: pickEssential.id });
        check("loadTarget essential ok", r.ok === true, r.error || r.message);
        check("loadTarget essential selects layer", pickEssential.selected === true, pickEssential.selected);
        check("loadTarget essential state has essential", !!(r.state && r.state.essential && String(r.state.essential.layerId) === String(pickEssential.id)),
            r.state && r.state.essential ? r.state.essential.layerId : "none");
        r = call("loadPick", { probe: true });
        check("loadPick probe marks loaded Essential as not direct", r.ok === true && r.selection && r.selection.canDirect === false && r.selection.sameAsCurrent === true,
            r.error || (r.selection ? r.selection.canDirect + "/" + r.selection.sameAsCurrent : "no selection"));
        r = call("loadPick", {});
        var currentEss = null, currentCtl = null;
        if (r.items) for (var pm = 0; pm < r.items.length; pm++) {
            if (r.items[pm].kind === "essential" && r.items[pm].current) currentEss = r.items[pm];
            if (r.items[pm].kind === "controller" && r.items[pm].current) currentCtl = r.items[pm];
        }
        check("loadPick marks only current Essential item", !!currentEss && !currentCtl,
            (currentEss ? "ess" : "none") + "/" + (currentCtl ? "ctl" : "none"));
        r = call("loadTarget", { compId: pickComp.id, kind: "controller", controllerId: pickCtlItem ? pickCtlItem.controllerId : "", layerId: pickCtlItem ? pickCtlItem.layerId : "" });
        check("loadTarget controller ok", r.ok === true, r.error || r.message);
        var selectedPickId = null;
        for (var psl = 1; psl <= pickComp.numLayers; psl++) if (pickComp.layer(psl).selected) selectedPickId = pickComp.layer(psl).id;
        check("loadTarget controller selects layer", !!pickCtlItem && String(selectedPickId) === String(pickCtlItem.layerId), selectedPickId);
        check("loadTarget controller clears essential", r.state && !r.state.essential && r.state.controller && String(r.state.controller.id) === String(pickCtlItem ? pickCtlItem.controllerId : ""),
            r.state && r.state.essential ? "essential still set" : "ok");
        var emptyPickComp = app.project.items.addComp("SI PICKER EMPTY", 640, 480, 1, 5, 25);
        created.push(emptyPickComp);
        var probePickComp = app.project.items.addComp("SI PICKER PROBE", 640, 480, 1, 5, 25);
        created.push(probePickComp);
        try { app.project.activeItem = emptyPickComp; } catch (pickActive2) {}
        if (app.project.activeItem !== emptyPickComp) emptyPickComp.openInViewer();
        r = call("createController", { name: "SI Empty Master" });
        check("controller-only picker comp created", r.ok === true, r.error);
        try { app.project.activeItem = probePickComp; } catch (pickActive3) {}
        if (app.project.activeItem !== probePickComp) probePickComp.openInViewer();
        r = call("loadPick", {});
        var listedDual = null, listedControllerOnly = null, listedEmptyProbe = false;
        if (r.comps) for (var pc = 0; pc < r.comps.length; pc++) {
            if (String(r.comps[pc].id) === String(pickComp.id)) listedDual = r.comps[pc];
            if (String(r.comps[pc].id) === String(emptyPickComp.id)) listedControllerOnly = r.comps[pc];
            if (String(r.comps[pc].id) === String(probePickComp.id)) listedEmptyProbe = true;
        }
        check("loadPick project list includes Master Control + Essential comp", r.ok === true && r.items && r.items.length === 0 &&
            !!listedDual && listedDual.controllerCount >= 1 && listedDual.essentialCount >= 1,
            r.error || (listedDual ? listedDual.controllerCount + "/" + listedDual.essentialCount : "not listed"));
        check("loadPick project list includes Master-Control-only comp", !!listedControllerOnly && listedControllerOnly.controllerCount >= 1 && listedControllerOnly.essentialCount === 0,
            listedControllerOnly ? listedControllerOnly.controllerCount + "/" + listedControllerOnly.essentialCount : "not listed");
        check("loadPick project list omits empty comp", !listedEmptyProbe, "empty comp was listed");
        r = call("loadPick", { compId: pickComp.id });
        check("loadPick with compId opens composition", r.ok === true && r.openedComp === true && r.hasComp === true &&
            r.comp && String(r.comp.id) === String(pickComp.id) && r.items && r.items.length === 2,
            r.error || (r.comp ? r.comp.name + "/" + (r.items && r.items.length) : "no comp"));
        check("loadPick with compId makes composition active", app.project.activeItem === pickComp,
            app.project.activeItem ? app.project.activeItem.name : "none");
        try { pickComp.remove(); } catch (ignorePickRemove) {}
        try { emptyPickComp.remove(); } catch (ignoreEmptyRemove) {}
        try { probePickComp.remove(); } catch (ignoreProbeRemove) {}
        try { app.project.activeItem = comp; } catch (pickRestoreActive) {}
        if (app.project.activeItem !== comp) comp.openInViewer();
        for (var pr = 1; pr <= comp.numLayers; pr++) comp.layer(pr).selected = (comp.layer(pr).name === "SI Master");
        r = call("loadController", {});
        check("picker test restores main composition", r.ok === true, r.error || r.message);

        section("Persistent panel lock");
        var lockOther = app.project.items.addComp("SI LOCK OTHER", 640, 480, 1, 5, 25);
        created.push(lockOther);
        var lockCid = "";
        try {
            var lc = String((L(comp, "SI Master") || {}).comment || ""), lcp = lc.indexOf("MCT_CONTROLLER_V1=");
            if (lcp >= 0) {
                var lcv = lc.substring(lcp + "MCT_CONTROLLER_V1=".length), lce = lcv.indexOf("\n");
                lockCid = lce < 0 ? lcv : lcv.substring(0, lce);
            }
        } catch (lockIdErr) { lockCid = ""; }
        check("lock controller id read", lockCid.length > 0, lockCid);
        r = call("setPanelLock", { kind: "controller", compId: comp.id, id: lockCid });
        check("setPanelLock controller ok", r.ok === true, r.error);
        try { app.project.activeItem = lockOther; } catch (lockActErr) {}
        if (app.project.activeItem !== lockOther) lockOther.openInViewer();
        check("AE active comp switched for lock test", app.project.activeItem === lockOther, app.project.activeItem ? app.project.activeItem.name : "none");
        r = call("state");
        check("locked state stays on original comp", !!(r.state && r.state.comp && String(r.state.comp.id) === String(comp.id) && r.state.locked === true && r.state.pinned === true && r.state.activeComp && String(r.state.activeComp.id) === String(lockOther.id)),
            r.error || (r.state && r.state.comp ? r.state.comp.name + " locked=" + r.state.locked + " pinned=" + r.state.pinned : "no state"));
        var lockedPoll = null;
        try { lockedPoll = eval("(" + SI_poll() + ")"); } catch (lockPollErr) { lockedPoll = null; }
        check("poll reports pinned original comp", !!lockedPoll && lockedPoll.comp && String(lockedPoll.comp.id) === String(comp.id) && lockedPoll.locked === true && lockedPoll.pinned === true,
            lockedPoll && lockedPoll.comp ? lockedPoll.comp.name + " pinned=" + lockedPoll.pinned : "no poll");
        r = call("renameController", { name: "SI Master Pinned" });
        check("renameController edits locked comp while active comp differs", r.ok === true && !!L(comp, "SI Master Pinned"), r.error || r.message);
        r = call("renameController", { name: "SI Master" });
        check("locked comp controller renamed back", r.ok === true && !!L(comp, "SI Master"), r.error || r.message);
        r = call("createSwitch", { name: "Blocked", type: "dropdown", layerIds: [] });
        check("selection-based createSwitch guarded while pinned elsewhere", r.ok === false && String(r.error || "").indexOf("The panel is locked to") >= 0 && String(r.error || "").indexOf("Open that composition or unlock the panel") >= 0, r.error || r.message);
        r = call("adoptSelected", {});
        check("adoptSelected guarded while pinned elsewhere", r.ok === false && String(r.error || "").indexOf("The panel is locked to") >= 0, r.error || r.message);
        r = call("selectController", {});
        check("selectController opens locked comp and selects controller", r.ok === true && app.project.activeItem === comp && !!(L(comp, "SI Master") && L(comp, "SI Master").selected), r.error || r.message);
        r = call("state");
        check("lock persists with pinned cleared when comp active", !!(r.state && r.state.locked === true && r.state.pinned === false && String(r.state.comp.id) === String(comp.id)), r.state ? r.state.locked + "/" + r.state.pinned : "no state");
        r = call("clearPanelLock", {});
        check("clearPanelLock controller ok", r.ok === true, r.error);
        var lockEss = app.project.items.addComp("SI LOCK ESS", 640, 480, 1, 5, 25);
        created.push(lockEss);
        var lockEssLayer = lockEss.layers.add(target);
        try { app.project.activeItem = lockEss; } catch (lockEssAct) {}
        if (app.project.activeItem !== lockEss) lockEss.openInViewer();
        r = call("loadTarget", { compId: lockEss.id, kind: "essential", layerId: lockEssLayer.id });
        check("loadTarget essential for lock test", r.ok === true, r.error || r.message);
        r = call("setPanelLock", { kind: "essential", compId: lockEss.id, layerId: lockEssLayer.id });
        check("setPanelLock essential ok", r.ok === true, r.error);
        try { app.project.activeItem = lockOther; } catch (lockEssSwitch) {}
        if (app.project.activeItem !== lockOther) lockOther.openInViewer();
        r = call("state");
        check("essential lock pins comp while active comp differs", !!(r.state && r.state.essential && String(r.state.essential.layerId) === String(lockEssLayer.id) && String(r.state.comp.id) === String(lockEss.id) && r.state.locked === true && r.state.pinned === true),
            r.error || (r.state && r.state.comp ? r.state.comp.name : "no state"));
        r = call("clearPanelLock", {});
        check("clearPanelLock essential ok", r.ok === true, r.error);
        try { lockEss.remove(); } catch (ignoreLockEssRemove) {}
        try { lockOther.remove(); } catch (ignoreLockOtherRemove) {}
        try { app.project.activeItem = comp; } catch (lockRestoreActive) {}
        if (app.project.activeItem !== comp) comp.openInViewer();
        for (var ppr = 1; ppr <= comp.numLayers; ppr++) comp.layer(ppr).selected = (comp.layer(ppr).name === "SI Master");
        r = call("loadController", {});
        check("persistent lock test restores main composition", r.ok === true, r.error || r.message);

        section("Auto-load Essential Properties");
        r = call("activeCompInfo", {});
        check("activeCompInfo reports the active composition", r.ok === true && r.comp && String(r.comp.id) === String(comp.id), r.error || (r.comp ? r.comp.name : "none"));
        r = call("autoLoadForComp", {});
        check("selected controller layer beats auto-load", r.ok === true && r.action === "none", r.error || r.action);
        for (var adl = 1; adl <= comp.numLayers; adl++) comp.layer(adl).selected = false;
        r = call("autoLoadForComp", {});
        check("single Master Control comp reports loaded controller", r.ok === true && r.action === "loaded" && r.kind === "controller", r.error || (r.action + "/" + r.kind));
        r = call("state");
        check("single Master Control auto-shows in state", !!(r.state && r.state.controller && String(r.state.controller.id) === lockCid && r.state.loadables && r.state.loadables.controllers === 1),
            r.state && r.state.controller ? r.state.controller.id : "no controller");
        var autoOne = app.project.items.addComp("SI AUTO ONE", 640, 480, 1, 5, 25);
        created.push(autoOne);
        var autoOneLayer = autoOne.layers.add(target);
        var autoTwo = app.project.items.addComp("SI AUTO TWO", 640, 480, 1, 5, 25);
        created.push(autoTwo);
        autoTwo.layers.add(target);
        autoTwo.layers.add(target);
        try { app.project.activeItem = autoOne; } catch (autoOneAct) {}
        if (app.project.activeItem !== autoOne) autoOne.openInViewer();
        r = call("autoLoadForComp", {});
        check("single Essential precomp auto-loads", r.ok === true && r.action === "loaded" && String(r.layerId) === String(autoOneLayer.id) &&
            r.state && r.state.comp && String(r.state.comp.id) === String(autoOne.id) && r.state.essential && String(r.state.essential.layerId) === String(autoOneLayer.id),
            r.error || (r.action + "/" + (r.state && r.state.comp ? r.state.comp.name : "no state")));
        try { app.project.activeItem = autoTwo; } catch (autoTwoAct) {}
        if (app.project.activeItem !== autoTwo) autoTwo.openInViewer();
        r = call("autoLoadForComp", {});
        check("multiple Essential precomps report picker", r.ok === true && r.action === "picker" && String(r.compId) === String(autoTwo.id) && r.count === 2,
            r.error || (r.action + "/" + r.count));
        for (var aps = 1; aps <= autoTwo.numLayers; aps++) autoTwo.layer(aps).selected = (aps === 1);
        var autoPollOne = null;
        try { autoPollOne = eval("(" + SI_poll() + ")"); } catch (autoPollErr) { autoPollOne = null; }
        check("poll reports single selected Essential precomp", !!autoPollOne && autoPollOne.selectedEssential && String(autoPollOne.selectedEssential.layerId) === String(autoTwo.layer(1).id) && !autoPollOne.selectedMaster,
            autoPollOne && autoPollOne.selectedEssential ? autoPollOne.selectedEssential.name : "none");
        for (var aps2 = 1; aps2 <= autoTwo.numLayers; aps2++) autoTwo.layer(aps2).selected = true;
        var autoPollMulti = null;
        try { autoPollMulti = eval("(" + SI_poll() + ")"); } catch (autoPollErr2) { autoPollMulti = null; }
        check("poll ignores multi-selected Essential precomps", !!autoPollMulti && !autoPollMulti.selectedEssential && !autoPollMulti.selectedMaster,
            autoPollMulti ? "selected" : "no poll");
        try { app.project.activeItem = comp; } catch (autoRestoreAct) {}
        if (app.project.activeItem !== comp) comp.openInViewer();
        var autoSel = (L(comp, "SI Master") || null);
        var autoLockCid = "";
        try {
            var alc = String((autoSel || {}).comment || ""), alcp = alc.indexOf("MCT_CONTROLLER_V1=");
            if (alcp >= 0) { var alcv = alc.substring(alcp + "MCT_CONTROLLER_V1=".length), alce = alcv.indexOf("\n"); autoLockCid = alce < 0 ? alcv : alcv.substring(0, alce); }
        } catch (autoLockIdErr) { autoLockCid = ""; }
        r = call("setPanelLock", { kind: "controller", compId: comp.id, id: autoLockCid });
        check("lock before auto-load guard test", r.ok === true, r.error);
        try { app.project.activeItem = autoOne; } catch (autoPinAct) {}
        if (app.project.activeItem !== autoOne) autoOne.openInViewer();
        r = call("autoLoadForComp", {});
        check("locked panel does not auto-load another comp", r.ok === true && r.action === "none", r.error || r.action);
        r = call("clearPanelLock", {});
        check("clear lock after auto-load guard test", r.ok === true, r.error);
        try { autoOne.remove(); } catch (ignoreAutoOneRemove) {}
        try { autoTwo.remove(); } catch (ignoreAutoTwoRemove) {}
        var autoMixed = app.project.items.addComp("SI AUTO MIXED", 640, 480, 1, 5, 25);
        created.push(autoMixed);
        try { app.project.activeItem = autoMixed; } catch (autoMixedAct) {}
        if (app.project.activeItem !== autoMixed) autoMixed.openInViewer();
        r = call("createController", { name: "SI AUTO MIXED MC" });
        check("mixed comp controller created", r.ok === true, r.error || r.message);
        autoMixed.layers.add(target);
        for (var amd = 1; amd <= autoMixed.numLayers; amd++) autoMixed.layer(amd).selected = false;
        try { app.project.activeItem = comp; } catch (autoMixedAway) {}
        if (app.project.activeItem !== comp) comp.openInViewer();
        r = call("state");
        try { app.project.activeItem = autoMixed; } catch (autoMixedBack) {}
        if (app.project.activeItem !== autoMixed) autoMixed.openInViewer();
        r = call("state");
        check("mixed comp fresh open has no target and counts 1 MC + 1 EP", !!(r.state && r.state.comp && String(r.state.comp.id) === String(autoMixed.id) && !r.state.controller && !r.state.essential && r.state.loadables && r.state.loadables.controllers === 1 && r.state.loadables.essentials === 1),
            r.state ? (r.state.comp ? r.state.comp.name : "?") + " ctl=" + (r.state.controller ? r.state.controller.name : "none") + " loadables=" + (r.state.loadables ? r.state.loadables.controllers + "/" + r.state.loadables.essentials : "?") : "no state");
        r = call("autoLoadForComp", {});
        check("mixed comp reports picker count 2", r.ok === true && r.action === "picker" && String(r.compId) === String(autoMixed.id) && r.count === 2, r.error || (r.action + "/" + r.count));
        try { autoMixed.remove(); } catch (ignoreAutoMixedRemove) {}
        try { app.project.activeItem = comp; } catch (autoRestoreActive) {}
        if (app.project.activeItem !== comp) comp.openInViewer();
        for (var aar = 1; aar <= comp.numLayers; aar++) comp.layer(aar).selected = (comp.layer(aar).name === "SI Master");
        r = call("loadController", {});
        check("auto-load test restores main composition", r.ok === true, r.error || r.message);

        section("Controller removal");
        r = call("removeController", { force: true });
        check("removeController ok", r.ok === true, r.error);
        check("controller layer removed", !L(comp, "SI Master"));
        var strayMeta = false;
        for (var sm = 1; sm <= comp.numLayers; sm++) {
            if (String(comp.layer(sm).comment || "").indexOf("MCT_") >= 0) strayMeta = true;
        }
        check("no MCT metadata left in comp", !strayMeta);
        check("state has no controllers", r.state && r.state.controllers && r.state.controllers.length === 0);

        section("Result");
        log("PASS: " + pass + "   FAIL: " + fail);
        log("AE " + app.version + "  host " + (typeof SI_HOST !== "undefined" ? SI_HOST.version : "?") + "  build " + (typeof SI_HOST !== "undefined" ? SI_HOST.buildId : "?"));
    } catch (fatal) {
        fail++;
        log("");
        log("FATAL " + fatal.toString() + (fatal.line ? " at line " + fatal.line : ""));
        log("PASS: " + pass + "   FAIL: " + fail);
    } finally {
        try { if (comp) comp.remove(); } catch (e1) { log("cleanup: could not delete test comp: " + e1.toString()); }
        try { if (target) target.remove(); } catch (e2) { log("cleanup: could not delete target comp: " + e2.toString()); }
        if (flush()) log("Log written to " + LOG);
        else alert("SwitchyItchy self-test could not write " + LOG);
    }
})();
