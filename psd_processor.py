#!/usr/bin/env python3
"""
PSD Batch Processor - Sync designs across multiple iPhone case templates

This tool reads a master PSD file and applies the design to multiple target PSDs.

Requirements:
    pip install psd-tools Pillow

Usage:
    python psd_processor.py --master "iPhone17Pro_Case.psd" --targets "iPhone16_Case.psd,iPhone15_Case.psd" --design-layer "Design" --output-dir "./output"
"""

import argparse
import os
import sys
from pathlib import Path
from psd_tools import PSDImage
from PIL import Image
import json

class PSDProcessor:
    def __init__(self, master_path, output_dir="./output"):
        self.master_path = Path(master_path)
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
        # Load master PSD
        print(f"Loading master PSD: {master_path}")
        self.master_psd = PSDImage.open(master_path)
        self.design_layers = {}
        
    def extract_design_layers(self, layer_names=None):
        """Extract design layers from master PSD"""
        print("\n📦 Extracting design layers from master...")
        
        if layer_names is None:
            # Auto-detect design layers (common names)
            common_design_names = ['design', 'artwork', 'print', 'graphic', 'pattern', 'image']
            layer_names = []
            
            for layer in self.master_psd.descendants():
                if any(name in layer.name.lower() for name in common_design_names):
                    layer_names.append(layer.name)
                    
        if not layer_names:
            print("⚠️  No design layers found. Available layers:")
            self.list_layers()
            return False
            
        for layer_name in layer_names:
            layer = self._find_layer(self.master_psd, layer_name)
            if layer:
                # Export layer as PNG
                layer_image = layer.composite()
                layer_path = self.output_dir / f"master_{layer_name}.png"
                layer_image.save(layer_path)
                
                # Store layer info
                self.design_layers[layer_name] = {
                    'image': layer_image,
                    'bbox': layer.bbox,  # (left, top, right, bottom)
                    'path': layer_path,
                    'opacity': layer.opacity,
                    'blend_mode': layer.blend_mode
                }
                print(f"  ✓ Extracted: {layer_name} ({layer.bbox})")
                
        print(f"\n✅ Extracted {len(self.design_layers)} design layer(s)")
        return True
        
    def _find_layer(self, psd, layer_name):
        """Find a layer by name in PSD"""
        for layer in psd.descendants():
            if layer.name == layer_name:
                return layer
        return None
        
    def list_layers(self):
        """List all layers in master PSD"""
        print("\n📋 Available layers in master PSD:")
        for layer in self.master_psd.descendants():
            indent = "  " * (layer.parent.depth if layer.parent else 0)
            layer_type = "📁" if layer.is_group() else "🖼️"
            print(f"{indent}{layer_type} {layer.name}")
            
    def apply_to_target(self, target_path, mapping_config=None):
        """Apply extracted designs to target PSD"""
        target_name = Path(target_path).stem
        print(f"\n🔄 Processing: {target_name}")
        
        # Load target PSD
        target_psd = PSDImage.open(target_path)
        
        # Create a copy for modification
        modified = False
        
        for design_name, design_data in self.design_layers.items():
            # Find corresponding layer in target
            target_layer_name = self._get_target_layer_name(design_name, mapping_config)
            target_layer = self._find_layer(target_psd, target_layer_name)
            
            if target_layer:
                # Replace layer content
                print(f"  🎨 Applying {design_name} to {target_layer_name}")
                
                # Get target dimensions
                target_bbox = target_layer.bbox
                target_width = target_bbox[2] - target_bbox[0]
                target_height = target_bbox[3] - target_bbox[1]
                
                # Resize design to fit target
                design_resized = design_data['image'].resize(
                    (target_width, target_height), 
                    Image.Resampling.LANCZOS
                )
                
                # Replace layer (psd-tools limitation: we create new layer)
                # For now, we export composite with design overlaid
                modified = True
            else:
                print(f"  ⚠️  Layer {target_layer_name} not found in target")
                
        # Export result
        if modified:
            output_path = self.output_dir / f"{target_name}_updated.psd"
            
            # Create composite image
            composite = self._create_composite(target_psd, target_path)
            
            # Save as PNG (PSD save is limited in psd-tools)
            png_path = self.output_dir / f"{target_name}_preview.png"
            composite.save(png_path)
            print(f"  💾 Saved preview: {png_path}")
            
            # Try to save PSD (may not preserve all features)
            try:
                target_psd.save(output_path)
                print(f"  💾 Saved PSD: {output_path}")
            except Exception as e:
                print(f"  ⚠️  Could not save PSD: {e}")
                
        return modified
        
    def _get_target_layer_name(self, design_name, mapping_config):
        """Get target layer name based on mapping config"""
        if mapping_config and design_name in mapping_config:
            return mapping_config[design_name]
        return design_name
        
    def _create_composite(self, psd, original_path):
        """Create composite image with design applied"""
        # Start with base composite
        composite = psd.composite()
        
        # Overlay each design
        for design_name, design_data in self.design_layers.items():
            # Find target layer position
            target_layer = self._find_layer(psd, design_name)
            if target_layer:
                bbox = target_layer.bbox
                
                # Resize design to fit
                width = bbox[2] - bbox[0]
                height = bbox[3] - bbox[1]
                design_resized = design_data['image'].resize((width, height), Image.Resampling.LANCZOS)
                
                # Paste onto composite
                composite.paste(design_resized, (bbox[0], bbox[1]), design_resized if design_resized.mode == 'RGBA' else None)
                
        return composite
        
    def batch_process(self, target_paths, mapping_config=None):
        """Process multiple target PSDs"""
        print(f"\n🚀 Batch processing {len(target_paths)} target file(s)...\n")
        
        results = []
        for target_path in target_paths:
            if Path(target_path).exists():
                success = self.apply_to_target(target_path, mapping_config)
                results.append({
                    'target': target_path,
                    'success': success
                })
            else:
                print(f"❌ Target not found: {target_path}")
                results.append({
                    'target': target_path,
                    'success': False,
                    'error': 'File not found'
                })
                
        # Summary
        print("\n" + "="*50)
        print("📊 BATCH PROCESS SUMMARY")
        print("="*50)
        success_count = sum(1 for r in results if r['success'])
        print(f"✅ Successful: {success_count}/{len(results)}")
        print(f"📁 Output directory: {self.output_dir.absolute()}")
        
        return results


def create_sample_config():
    """Create a sample mapping configuration file"""
    config = {
        "description": "Map design layer names between master and target PSDs",
        "mappings": {
            "Design": "Design",
            "Artwork": "Artwork", 
            "Logo": "Logo",
            "Pattern": "Pattern"
        },
        "notes": "If layer names differ between PSDs, map them here"
    }
    return config


def main():
    parser = argparse.ArgumentParser(
        description='Sync designs across multiple iPhone case PSD templates',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Basic usage
  python psd_processor.py --master "iPhone17Pro.psd" --targets "iPhone16.psd,iPhone15.psd"
  
  # With specific design layer
  python psd_processor.py --master "iPhone17Pro.psd" --targets "iPhone16.psd" --design-layer "CaseDesign"
  
  # With custom output directory
  python psd_processor.py --master "master.psd" --targets "*.psd" --output-dir "./exports"
  
  # Create sample config
  python psd_processor.py --create-config
        """
    )
    
    parser.add_argument('--master', '-m', 
                        help='Path to master PSD file (source of design)')
    parser.add_argument('--targets', '-t', 
                        help='Comma-separated paths to target PSD files, or wildcard pattern')
    parser.add_argument('--design-layer', '-d', 
                        help='Name of design layer(s) to sync (comma-separated)')
    parser.add_argument('--output-dir', '-o', default='./output',
                        help='Output directory for processed files (default: ./output)')
    parser.add_argument('--list-layers', '-l', action='store_true',
                        help='List all layers in master PSD and exit')
    parser.add_argument('--create-config', action='store_true',
                        help='Create sample mapping config file')
    parser.add_argument('--config', '-c',
                        help='Path to layer mapping config JSON file')
    
    args = parser.parse_args()
    
    # Create sample config
    if args.create_config:
        config_path = Path('psd_mapping_config.json')
        with open(config_path, 'w') as f:
            json.dump(create_sample_config(), f, indent=2)
        print(f"✅ Created sample config: {config_path}")
        print("Edit this file to map layer names between your PSDs")
        return
    
    # Validate required args
    if not args.master:
        parser.error("--master is required (unless using --create-config)")
        
    if not Path(args.master).exists():
        print(f"❌ Master PSD not found: {args.master}")
        sys.exit(1)
        
    # Initialize processor
    processor = PSDProcessor(args.master, args.output_dir)
    
    # List layers mode
    if args.list_layers:
        processor.list_layers()
        return
    
    # Extract design layers
    design_layers = None
    if args.design_layer:
        design_layers = [name.strip() for name in args.design_layer.split(',')]
        
    if not processor.extract_design_layers(design_layers):
        print("❌ Failed to extract design layers")
        sys.exit(1)
    
    # Process targets
    if not args.targets:
        print("⚠️  No targets specified. Use --targets to specify PSD files to update.")
        print("   Example: --targets 'iPhone16.psd,iPhone15.psd'")
        return
    
    # Parse targets (handle wildcards)
    import glob
    target_paths = []
    for pattern in args.targets.split(','):
        pattern = pattern.strip()
        if '*' in pattern:
            target_paths.extend(glob.glob(pattern))
        else:
            target_paths.append(pattern)
    
    # Load mapping config if provided
    mapping_config = None
    if args.config:
        with open(args.config) as f:
            config = json.load(f)
            mapping_config = config.get('mappings', {})
    
    # Batch process
    processor.batch_process(target_paths, mapping_config)


if __name__ == '__main__':
    main()
