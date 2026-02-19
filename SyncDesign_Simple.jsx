// ============================================
// Photoshop Script: iPhone Case Design Sync
// Simple version using Smart Objects
// ============================================
// 
// HOW TO USE:
// 1. Open your MASTER PSD (iPhone 17 Pro)
// 2. Convert your design layer to a Smart Object
// 3. Save this script as "SyncDesign.jsx"
// 4. Run via File > Scripts > Browse
//
// ============================================

#target photoshop

// ========== SETTINGS ==========
var DESIGN_LAYER_NAME = "Design";  // Change to your design layer name
// ==============================

function main() {
    if (app.documents.length == 0) {
        alert("Open your MASTER PSD first!");
        return;
    }
    
    var masterDoc = app.activeDocument;
    var masterPath = masterDoc.fullName.fsName;
    
    // Select target files
    var files = File.openDialog("Select iPhone case PSDs to update", "*.psd", true);
    if (!files || files.length == 0) return;
    
    // Export design as PNG from master
    var designFile = exportDesignLayer(masterDoc, DESIGN_LAYER_NAME);
    if (!designFile) {
        alert("Could not export design layer!");
        return;
    }
    
    // Process each target
    var count = 0;
    for (var i = 0; i < files.length; i++) {
        if (files[i].fsName == masterPath) continue; // Skip master
        
        if (updateTargetFile(files[i], designFile)) {
            count++;
        }
    }
    
    // Cleanup
    designFile.remove();
    
    alert("✅ Updated " + count + " iPhone case template(s)!");
}

function exportDesignLayer(doc, layerName) {
    var layer = findLayer(doc, layerName);
    if (!layer) {
        alert("Layer '" + layerName + "' not found!\nLayers: " + getLayerNames(doc).join(", "));
        return null;
    }
    
    // Make only this layer visible
    var originalStates = [];
    for (var i = 0; i < doc.layers.length; i++) {
        originalStates.push(doc.layers[i].visible);
        doc.layers[i].visible = (doc.layers[i].name == layerName);
    }
    
    // Export as PNG
    var tempFile = new File(Folder.temp + "/design_export.png");
    
    var pngOptions = new PNGSaveOptions();
    pngOptions.compression = 6;
    pngOptions.interlaced = false;
    
    doc.saveAs(tempFile, pngOptions, true, Extension.LOWERCASE);
    
    // Restore visibility
    for (var i = 0; i < doc.layers.length; i++) {
        doc.layers[i].visible = originalStates[i];
    }
    
    return tempFile;
}

function updateTargetFile(file, designFile) {
    try {
        app.open(file);
        var doc = app.activeDocument;
        
        // Find or create design layer
        var layer = findLayer(doc, DESIGN_LAYER_NAME);
        
        if (layer) {
            // Delete old layer
            layer.remove();
        }
        
        // Place new design
        var placed = doc.artLayers.add();
        placed.name = DESIGN_LAYER_NAME;
        
        // Load design image
        var designDoc = app.open(designFile);
        designDoc.selection.selectAll();
        designDoc.selection.copy();
        designDoc.close(SaveOptions.DONOTSAVECHANGES);
        
        // Paste into target
        doc.paste();
        
        // Save
        doc.save();
        doc.close(SaveOptions.DONOTSAVECHANGES);
        
        return true;
        
    } catch (e) {
        alert("Error: " + file.name + "\n" + e);
        return false;
    }
}

function findLayer(doc, name) {
    for (var i = 0; i < doc.layers.length; i++) {
        if (doc.layers[i].name == name) return doc.layers[i];
    }
    return null;
}

function getLayerNames(doc) {
    var names = [];
    for (var i = 0; i < doc.layers.length; i++) {
        names.push(doc.layers[i].name);
    }
    return names;
}

// Run
main();
