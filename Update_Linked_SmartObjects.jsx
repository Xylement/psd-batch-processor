// ============================================
// ULTIMATE iPhone Case Design Sync
// Uses Linked Smart Objects - Edit Once, Update Everywhere!
// ============================================
//
// SETUP (One-time):
// 1. In your MASTER PSD, select your design layer
// 2. Right-click > Convert to Smart Object
// 3. Right-click > Export Contents > Save as "Design.psb"
// 4. In each iPhone case PSD: File > Place Linked > Select "Design.psb"
//
// USAGE:
// 1. Edit Design.psb (double-click any linked smart object)
// 2. Save Design.psb
// 3. Run this script to update all iPhone templates
//
// ============================================

#target photoshop

function main() {
    // Select all iPhone case PSDs
    var files = File.openDialog(
        "Select all iPhone case PSDs to update", 
        "Photoshop Files:*.psd", 
        true
    );
    
    if (!files || files.length === 0) {
        alert("No files selected!");
        return;
    }
    
    var updated = 0;
    var errors = [];
    
    for (var i = 0; i < files.length; i++) {
        try {
            app.open(files[i]);
            var doc = app.activeDocument;
            
            // Update all linked smart objects
            var updatedLayers = updateLinkedSmartObjects(doc);
            
            if (updatedLayers > 0) {
                doc.save();
                updated++;
            }
            
            doc.close(SaveOptions.DONOTSAVECHANGES);
            
        } catch (e) {
            errors.push(files[i].name + ": " + e);
        }
    }
    
    // Report
    var msg = "✅ Updated " + updated + "/" + files.length + " files\n\n";
    if (errors.length > 0) {
        msg += "❌ Errors:\n" + errors.join("\n");
    }
    alert(msg);
}

function updateLinkedSmartObjects(doc) {
    var count = 0;
    
    // Update linked smart objects
    for (var i = 0; i < doc.layers.length; i++) {
        var layer = doc.layers[i];
        
        // Check if it's a smart object
        if (layer.kind === LayerKind.SMARTOBJECT) {
            try {
                // Update linked content
                var idupdateLinked = stringIDToTypeID("updateLinked");
                var desc = new ActionDescriptor();
                var idnull = charIDToTypeID("null");
                var ref = new ActionReference();
                var idLyr = charIDToTypeID("Lyr ");
                ref.putIdentifier(idLyr, layer.id);
                desc.putReference(idnull, ref);
                executeAction(idupdateLinked, desc, DialogModes.NO);
                
                count++;
            } catch (e) {
                // Not a linked smart object, skip
            }
        }
    }
    
    return count;
}

// Alternative: Force update all linked content
function forceUpdateAllLinks() {
    try {
        var idupdateAllModified = stringIDToTypeID("updateAllModified");
        executeAction(idupdateAllModified, undefined, DialogModes.NO);
        return true;
    } catch (e) {
        return false;
    }
}

// Run
main();
