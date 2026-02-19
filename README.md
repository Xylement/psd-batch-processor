# PSD Batch Processor

A Python tool to sync designs across multiple iPhone case PSD templates. Change your design once in the master PSD, and automatically apply it to all other iPhone models.

## Features

- ✅ **Extract designs** from master PSD (iPhone 17 Pro)
- ✅ **Auto-detect** design layers or specify manually
- ✅ **Batch apply** to multiple target PSDs (iPhone 16, 15, etc.)
- ✅ **Smart resizing** - design automatically fits each case template
- ✅ **Preview generation** - see results before saving
- ✅ **Layer mapping** - handle different layer names across PSDs

## Installation

```bash
# Install dependencies
pip install psd-tools Pillow
```

## Quick Start

### 1. List layers in your master PSD
```bash
python psd_processor.py --master "iPhone17Pro_Case.psd" --list-layers
```

### 2. Process all iPhone case PSDs
```bash
python psd_processor.py \
  --master "iPhone17Pro_Case.psd" \
  --targets "iPhone16_Case.psd,iPhone15_Case.psd,iPhone14_Case.psd" \
  --output-dir "./exports"
```

### 3. Use wildcards for batch processing
```bash
python psd_processor.py \
  --master "iPhone17Pro_Case.psd" \
  --targets "iPhone*_Case.psd" \
  --output-dir "./exports"
```

## Usage Examples

### Specify exact design layer name
```bash
python psd_processor.py \
  --master "master.psd" \
  --targets "target1.psd,target2.psd" \
  --design-layer "CaseDesign"
```

### Multiple design layers
```bash
python psd_processor.py \
  --master "master.psd" \
  --targets "*.psd" \
  --design-layer "Design,Logo,Pattern"
```

### With layer name mapping
Create a config file `mapping.json`:
```json
{
  "mappings": {
    "Design": "Artwork",
    "Logo": "BrandLogo"
  }
}
```

Then run:
```bash
python psd_processor.py \
  --master "iPhone17Pro.psd" \
  --targets "iPhone16.psd" \
  --config mapping.json
```

## How It Works

1. **Extract** - Reads your master PSD and finds the design layer(s)
2. **Analyze** - Gets the position, size, and style of the design
3. **Apply** - For each target PSD:
   - Finds the corresponding layer
   - Resizes the design to fit
   - Applies it to the target
   - Saves the result

## Output

The tool creates:
- `master_{layername}.png` - Extracted design from master
- `{target}_preview.png` - Preview of each processed file
- `{target}_updated.psd` - Updated PSD (if possible)

## Limitations

- PSD save is limited by `psd-tools` library
- Some advanced Photoshop features may not be preserved
- Always keep backups of your original PSDs

## Requirements

- Python 3.7+
- psd-tools
- Pillow (PIL)

## License

MIT
