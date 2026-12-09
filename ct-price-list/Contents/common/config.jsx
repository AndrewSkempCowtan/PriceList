// ct-common/config.jsx
// Shared helpers for the Cowtan & Tout print scripts (InDesign ExtendScript, ES3).
// Source of truth lives in the ct-common repo; each document repo carries a copy in common/.
//
// Usage from a script in <repo>/Scripts to run/ (config, data and templates live in <repo>/Contents/):
//     //@include "../Contents/common/config.jsx"
//     var CT_ROOT = File($.fileName).parent.parent;   // repo root
//     var CT_CONTENT = Folder(CT_ROOT.fullName + "/Contents");
//     var CT = ctLoadConfig(CT_CONTENT);              // reads Contents/config.json
//     var dataFile = ctFindFile(CT_CONTENT, ctDataPath(CT), [old fallback paths...], "Select Data File");

// Read config.json, then overlay config.local.json (gitignored, per-machine paths) if present.
function ctLoadConfig(root) {
    var cfg = ctReadJson(File(root.fullName + "/config.json")) || {};
    var local = ctReadJson(File(root.fullName + "/config.local.json"));
    if (local) {
        for (var k in local) {
            if (local.hasOwnProperty(k)) {
                if (typeof local[k] == "object" && local[k] !== null && typeof cfg[k] == "object" && cfg[k] !== null) {
                    for (var k2 in local[k]) {
                        if (local[k].hasOwnProperty(k2)) cfg[k][k2] = local[k][k2];
                    }
                } else {
                    cfg[k] = local[k];
                }
            }
        }
    }

    // Ask which country to build, then use its configured local export when available.
    ctSelectBuildCountryAndDataFile(cfg, root);
    return cfg;
}

function ctSelectBuildCountryAndDataFile(cfg, root) {
    var countryDialog = app.dialogs.add({ name: "Price List Country" });
    var countryDropdown;
    with (countryDialog.dialogColumns.add()) {
        with (dialogRows.add()) {
            staticTexts.add({ staticLabel: "Country:" });
            countryDropdown = dropdowns.add({
                stringList: ["United States (US)", "Canada (CA)"],
                selectedIndex: (cfg.region == "CA" ? 1 : 0)
            });
        }
    }

    var accepted = countryDialog.show();
    var selectedIndex = countryDropdown.selectedIndex;
    countryDialog.destroy();
    if (!accepted) {
        alert("Price list build cancelled.");
        cfg.cancelled = true; // callers check this and stop
        return;
    }

    var region = (selectedIndex == 1 ? "CA" : "US");
    cfg.region = region;
    if (!cfg.data) cfg.data = {};

    // Prefer the configured repo-local data file. This avoids opening a cloud picker
    // when the expected export is already present in the local data folder.
    var configuredPath = cfg.data[region];
    var dataFile = configuredPath ? File(ctAbs(root, configuredPath)) : null;
    if (dataFile && dataFile.exists) {
        cfg.data[region] = dataFile.fsName;
        return;
    }

    // If the configured file isn't present, let the user choose a local export.
    var dataFolder = Folder(root.fullName + "/data");
    var previousFolder = Folder.current;
    dataFile = null;
    try {
        if (dataFolder.exists) Folder.current = dataFolder;
        dataFile = File.openDialog("Select the " + (region == "CA" ? "Canada" : "United States") + " price list data file");
    } finally {
        Folder.current = previousFolder;
    }

    if (dataFile == null) {
        alert("Price list build cancelled; no data file was selected.");
        cfg.cancelled = true;
        return;
    }
    cfg.data[region] = dataFile.fsName;
}

function ctReadJson(f) {
    if (!f.exists) return null;
    f.encoding = "UTF-8";
    f.open("r");
    var txt = f.read();
    f.close();
    try {
        return eval("(" + txt + ")"); // ExtendScript has no JSON object; config files are local and trusted
    } catch (e) {
        alert("Could not read " + f.fsName + "\n" + e);
        return null;
    }
}

// Path of the data file for the configured region ("US" or "CA").
function ctDataPath(cfg) {
    if (!cfg || !cfg.data) return null;
    var region = cfg.region || "US";
    return cfg.data[region] || null;
}

// First existing file among: the configured path (relative to the repo root, or absolute/~),
// then the legacy fallback paths from Edmond's scripts. If none exists, ask with a dialog.
function ctFindFile(root, configured, fallbacks, prompt) {
    var candidates = [];
    if (configured) {
        var isAbs = configured.charAt(0) == "/" || configured.charAt(0) == "~" || configured.indexOf(":") > 0;
        candidates.push(isAbs ? configured : root.fullName + "/" + configured);
    }
    for (var i = 0; fallbacks && i < fallbacks.length; i++) candidates.push(fallbacks[i]);
    for (var j = 0; j < candidates.length; j++) {
        var f = File(candidates[j]);
        if (f.exists) return f;
    }
    return File.openDialog(prompt);
}

// Same as ctFindFile, for folders.
function ctFindFolder(root, configured, fallbacks) {
    var candidates = [];
    if (configured) {
        var isAbs = configured.charAt(0) == "/" || configured.charAt(0) == "~" || configured.indexOf(":") > 0;
        candidates.push(isAbs ? configured : root.fullName + "/" + configured);
    }
    for (var i = 0; fallbacks && i < fallbacks.length; i++) candidates.push(fallbacks[i]);
    for (var j = 0; j < candidates.length; j++) {
        if (Folder(candidates[j]).exists) return candidates[j];
    }
    return "";
}

// ---------------------------------------------------------------------------------------------
// Collection filter. Spec is a comma-separated list of patterns and ranges, e.g.
//     "J0319-J0359, J0069"
// A range matches patterns with the same letter prefix and a number between the two ends.
// An empty spec matches everything (whole brand, as in the Price Guide).
// Pure functions: no InDesign objects, so they can be tested outside InDesign.
function ctParsePatternSpec(spec) {
    var rules = [];
    if (!spec) return rules;
    var parts = String(spec).split(",");
    for (var i = 0; i < parts.length; i++) {
        var p = parts[i].replace(/^\s+|\s+$/g, "").toUpperCase();
        if (p == "") continue;
        var m = p.match(/^([A-Z]*)(\d+)\s*-\s*([A-Z]*)(\d+)$/);
        if (m && m[1] == m[3]) {
            rules.push({ prefix: m[1], from: parseInt(m[2], 10), to: parseInt(m[4], 10), width: m[2].length });
        } else {
            rules.push({ exact: p });
        }
    }
    return rules;
}

function ctPatternAllowed(pattern, rules) {
    if (!rules || rules.length == 0) return true;
    var p = String(pattern).replace(/^\s+|\s+$/g, "").toUpperCase();
    for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.exact) {
            if (p == r.exact) return true;
        } else {
            var m = p.match(/^([A-Z]*)(\d+)$/);
            if (m && m[1] == r.prefix && m[2].length == r.width) {
                var n = parseInt(m[2], 10);
                if (n >= r.from && n <= r.to) return true;
            }
        }
    }
    return false;
}

// Absolute path for a configured path (relative paths are relative to the repo root).
function ctAbs(root, p) {
    if (!p) return null;
    var isAbs = p.charAt(0) == "/" || p.charAt(0) == "~" || p.indexOf(":") > 0;
    return isAbs ? p : root.fullName + "/" + p;
}
