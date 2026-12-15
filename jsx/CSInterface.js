function CSInterface() {}
CSInterface.prototype.evalScript = function (code, callback) {
    if (window.__adobe_cep__ && window.__adobe_cep__.evalScript) {
        window.__adobe_cep__.evalScript(code, callback || function () {});
        return;
    }
    if (callback) callback("");
};
CSInterface.prototype.getSystemPath = function (pathType) {
    if (!window.__adobe_cep__ || !window.__adobe_cep__.getSystemPath) return "";
    return window.__adobe_cep__.getSystemPath(pathType);
};
CSInterface.prototype.getHostEnvironment = function () {
    if (!window.__adobe_cep__ || !window.__adobe_cep__.getHostEnvironment) return null;
    try { return JSON.parse(window.__adobe_cep__.getHostEnvironment()); } catch (e) { return null; }
};
CSInterface.prototype.openURLInDefaultBrowser = function (url) {
    if (window.__adobe_cep__ && window.__adobe_cep__.openURLInDefaultBrowser) {
        window.__adobe_cep__.openURLInDefaultBrowser(url);
    }
};
CSInterface.prototype.addEventListener = function (type, listener, obj) {
    if (window.__adobe_cep__ && window.__adobe_cep__.addEventListener) {
        window.__adobe_cep__.addEventListener(type, listener, obj);
    }
};
CSInterface.prototype.removeEventListener = function (type, listener, obj) {
    if (window.__adobe_cep__ && window.__adobe_cep__.removeEventListener) {
        window.__adobe_cep__.removeEventListener(type, listener, obj);
    }
};
CSInterface.prototype.dispatchEvent = function (event) {
    if (window.__adobe_cep__ && window.__adobe_cep__.dispatchEvent) {
        window.__adobe_cep__.dispatchEvent(event);
    }
};
CSInterface.prototype.getExtensionID = function () { return "com.switchyitchy.cep.panel"; };
CSInterface.prototype.getOSInformation = function () { return ""; };
CSInterface.prototype.getCurrentApiVersion = function () { return { major: 11, minor: 0 }; };
