# Image Shuffle - Privacy Protection Tool

A web application for shuffling and unshuffling images using tile-based obfuscation. Built with **pure HTML, CSS, SVG, and JavaScript**—no Canvas or WebGL.

## Features

- 🔀 **Image Shuffling**: Divide images into grid tiles and randomly shuffle them
- 🔓 **Image Unshuffling**: Reconstruct original images using JSON metadata
- 🎨 **Multiple Render Methods**: SVG (recommended) or DIV-based rendering
- 📐 **Configurable Grid Sizes**: 8×8, 16×16, or 32×32 tiles
- 🌱 **Seeded Randomization**: Reproducible shuffles with custom seeds
- 📱 **Cross-Platform**: Tested on Desktop (Chrome/Edge/Firefox) and Mobile (Android Chrome, iOS Safari)
- 🚫 **No Canvas/WebGL**: Pure HTML/CSS/SVG implementation

## How It Works

### Shuffle Process

1. Upload one or more images (PNG/JPG)
2. Select grid size (16×16 recommended)
3. Optionally provide a custom seed for reproducibility
4. Click "Generate Shuffled Images"
5. Download:
   - Shuffled image (PNG)
   - JSON metadata file (contains tile mapping)

### Unshuffle Process

1. Upload the shuffled image
2. Upload the corresponding JSON metadata file
3. Click "Reconstruct Original Image"
4. Download the reconstructed image

## Technical Details

### Grid System

Images are divided into a fixed grid (e.g., 16×16 = 256 tiles). Each tile is:
- Calculated with integer dimensions only (no fractional pixels)
- Randomly shuffled using a seeded PRNG (Fisher-Yates algorithm)
- Rendered using SVG `<clipPath>` or CSS `background-position`

### Rendering Methods

**SVG + clipPath (Recommended)**
- Most precise positioning
- Better cross-browser consistency
- Supports image download

**DIV + background-position (Alternative)**
- CSS-based approach
- Slightly more visible seams on some browsers

### Pixel-Perfect Challenges

See [TECHNICAL_EXPLANATION.md](TECHNICAL_EXPLANATION.md) for in-depth analysis of:
- Why 100% pixel-perfect is impossible without Canvas
- Sub-pixel rendering limitations
- Platform-specific behaviors
- How we achieve 98-99% visual accuracy

## Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome (Desktop) | ✅ Excellent | Best rendering quality |
| Edge (Desktop) | ✅ Excellent | Same as Chrome (Blink) |
| Firefox (Desktop) | ✅ Excellent | Good SVG support |
| Android Chrome | ✅ Good | Works well on modern devices |
| iOS Safari | ⚠️ Good | 1-2px visible seams due to image smoothing |

## Usage

### Local Development

1. Clone or download this repository
2. Serve with any HTTP server:

```bash
# Using Python
python -m http.server 8080

# Using Node.js
npx http-server -p 8080

# Using PHP
php -S localhost:8080
```

3. Open browser to `http://localhost:8080`

### Project Structure

```
├── index.html              # Main HTML
├── style.css               # Design system
├── js/
│   ├── app.js             # Main controller
│   ├── upload.js          # Upload manager
│   ├── shuffle.js         # Shuffle logic
│   ├── unshuffle.js       # Unshuffle logic
│   └── utils.js           # Utility functions
├── examples/
│   └── sample_shuffle.json # Example metadata
├── TECHNICAL_EXPLANATION.md # Technical deep-dive
└── README.md              # This file
```

## JSON Metadata Format

```json
{
  "originalFilename": "image.jpg",
  "originalWidth": 1024,
  "originalHeight": 768,
  "actualWidth": 1008,
  "actualHeight": 756,
  "rows": 16,
  "cols": 16,
  "tileWidth": 63,
  "tileHeight": 47,
  "seed": "unique-seed-string",
  "shuffleDate": "2026-01-18T01:47:00.000Z",
  "tiles": [
    {
      "index": 0,
      "originalX": 0,
      "originalY": 0,
      "shuffledX": 315,
      "shuffledY": 188
    }
    // ... more tiles
  ]
}
```

## Limitations

- **Not 100% pixel-perfect**: Browser rendering variations create micro-seams (< 2px)
- **Zoom artifacts**: Seams become visible at zoom levels ≠ 100%
- **iOS Safari**: Cannot fully disable image smoothing
- **Large images**: Memory limitations on mobile devices (recommend < 2000×2000px)

See [TECHNICAL_EXPLANATION.md](TECHNICAL_EXPLANATION.md) for detailed analysis.

## Development Approach

This project adheres to strict constraints:

✅ **Allowed**: HTML, CSS, JavaScript, SVG  
❌ **Forbidden**: Canvas, WebGL, external libraries

The implementation demonstrates:
- Integer-only pixel calculations
- CSS rendering hints (`image-rendering: pixelated`)
- SVG precision techniques
- Honest documentation of technical limitations

## License

This project is free to use for educational and personal purposes.

## Credits

Built with ❤️ using modern web standards.
