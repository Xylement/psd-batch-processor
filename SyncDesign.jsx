// Photoshop Script: Sync Design Across iPhone Case Templates
// Save this as "SyncDesign.jsx" in Photoshop/Presets/Scripts/
// Or run via File > Scripts > Browse

#target photoshop

// ============================================
// CONFIGURATION - Edit these values
// ============================================

// Name of your design layer in the master PSD
var DESIGN_LAYER_NAME = "Design";  // Change this to your design layer name

// List of target PSD files (full paths)
var TARGET_FILES = [
    // Add your iPhone case PSD paths here, for example:
    // "/Users/You/Documents/iPhone16_Case.psd",
    // "/Users/You/Documents/iPhone15_Case.psd",
    // "/Users/You/Documents/iPhone14_Case.psd",
];

// ============================================
// MAIN SCRIPT
// ============================================

function main() {
    // Check if a document is open
    if (app.documents.length === 0) {
        alert("Please open your MASTER PSD file first!");
        return;
    }
    
    var masterDoc = app.activeDocument;
    
    // Find design layer in master
    var designLayer = findLayer(masterDoc, DESIGN_LAYER_NAME);
    if (!designLayer) {
        alert("Design layer '" + DESIGN_LAYER_NAME + "' not found in master!\n\nAvailable layers:\n" + listLayers(masterDoc));
        return;
    }
    
    // Get design layer info
    var designInfo = getLayerInfo(designLayer);
    alert("Found design layer:\n" + 
          "Name: " + designInfo.name + "\n" +
          "Size: " + designInfo.width + "x" + designInfo.height + "\n" +
          "Position: " + designInfo.x + "," + designInfo.y);
    
    // If no targets configured, ask user to select files
    if (TARGET_FILES.length === 0) {
        var files = File.openDialog("Select target PSD files", "Photoshop PSD:*.psd", true);
        if (!files) return;
        
        for (var i = 0; i < files.length; i++) {
            TARGET_FILES.push(files[i].fsName);
        }
    }
    
    // Process each target
    var successCount = 0;
    for (var i = 0; i < TARGET_FILES.length; i++) {
        if (processTarget(TARGET_FILES[i], designInfo)) {
            successCount++;
        }
    }
    
    alert("Done! Updated " + successCount + "/" + TARGET_FILES.length + " files.");
}

function processTarget(filePath, designInfo) {
    try {
        // Open target file
        var targetFile = new File(filePath);
        if (!targetFile.exists) {
            alert("File not found: " + filePath);
            return false;
        }
        
        app.open(targetFile);
        var targetDoc = app.activeDocument;
        
        // Find or create design layer
        var targetLayer = findLayer(targetDoc, DESIGN_LAYER_NAME);
        
        if (targetLayer) {
            // Update existing layer
            updateLayerContent(targetLayer, designInfo);
        } else {
            // Create new layer
            createDesignLayer(targetDoc, designInfo);
        }
        
        // Save
        targetDoc.save();
        targetDoc.close(SaveOptions.DONOTSAVECHANGES);
        
        return true;
        
    } catch (e) {
        alert("Error processing " + filePath + ":\n" + e);
        return false;
    }
}

function findLayer(doc, layerName) {
    for (var i = 0; i < doc.layers.length; i++) {
        if (doc.layers[i].name === layerName) {
            return doc.layers[i];
        }
    }
    return null;
}

function listLayers(doc) {
    var names = [];
    for (var i = 0; i < doc.layers.length; i++) {
        names.push(doc.layers[i].name);
    }
    return names.join("\n");
}

function getLayerInfo(layer) {
    var bounds = layer.bounds;  // [left, top, right, bottom]
    return {
        name: layer.name,
        x: bounds[0].value,
        y: bounds[1].value,
        width: bounds[2].value - bounds[0].value,
        height: bounds[3].value - bounds[1].value,
        layer: layer
    };
}

function updateLayerContent(layer, designInfo) {
    // Copy from master layer
    app.activeDocument = designInfo.layer.parent;
    designInfo.layer.copy();
    
    // Paste into target
    app.activeDocument = layer.parent;
    var pasted = app.activeDocument.paste();
    
    // Delete old layer
    layer.remove();
    
    // Rename to original name
    pasted.name = DESIGN_LAYER_NAME;
}

function createDesignLayer(doc, designInfo) {
    // Copy from master
    app.activeDocument = designInfo.layer.parent;
    designInfo.layer.copy();
    
    // Paste into target
    app.activeDocument = doc;
    var pasted = app.activeDocument.paste();
    pasted.name = DESIGN_LAYER_NAME;
}

// Run the script
main();
