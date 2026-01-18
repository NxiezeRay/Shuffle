/**
 * Shuffle Logic
 * Handles image shuffling with tile-based grid system
 */

import { SeededRandom, shuffleArray, generateSeed, calculateGridDimensions, toIntPixel } from './utils.js';

export class ImageShuffler {
    constructor() {
        this.shuffledResults = [];
    }

    /**
     * Shuffle an image using grid-based tile shuffling
     */
    async shuffleImage(imageData, gridSize, seed = null, renderMethod = 'svg') {
        const { dataUrl, width, height, name } = imageData;
        
        // Use provided seed or generate new one
        const shuffleSeed = seed || generateSeed();
        
        // Calculate grid with integer dimensions
        const grid = calculateGridDimensions(width, height, gridSize);
        
        // Create tile mapping
        const tiles = [];
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const index = row * gridSize + col;
                tiles.push({
                    index,
                    originalRow: row,
                    originalCol: col,
                    originalX: toIntPixel(col * grid.tileWidth),
                    originalY: toIntPixel(row * grid.tileHeight)
                });
            }
        }

        // Shuffle tiles using seeded random
        const random = new SeededRandom(shuffleSeed);
        const shuffledTiles = shuffleArray(tiles, random);

        // Assign new positions
        shuffledTiles.forEach((tile, idx) => {
            const newRow = Math.floor(idx / gridSize);
            const newCol = idx % gridSize;
            tile.shuffledRow = newRow;
            tile.shuffledCol = newCol;
            tile.shuffledX = toIntPixel(newCol * grid.tileWidth);
            tile.shuffledY = toIntPixel(newRow * grid.tileHeight);
        });

        // Create JSON metadata
        const metadata = {
            originalFilename: name,
            originalWidth: width,
            originalHeight: height,
            actualWidth: grid.actualWidth,
            actualHeight: grid.actualHeight,
            rows: gridSize,
            cols: gridSize,
            tileWidth: grid.tileWidth,
            tileHeight: grid.tileHeight,
            seed: shuffleSeed,
            shuffleDate: new Date().toISOString(),
            tiles: shuffledTiles.map(t => ({
                index: t.index,
                originalX: t.originalX,
                originalY: t.originalY,
                shuffledX: t.shuffledX,
                shuffledY: t.shuffledY
            }))
        };

        // Render shuffled image
        let shuffledImageElement;
        if (renderMethod === 'svg') {
            shuffledImageElement = this.createShuffledSVG(dataUrl, shuffledTiles, grid);
        } else {
            shuffledImageElement = this.createShuffledDiv(dataUrl, shuffledTiles, grid);
        }

        const result = {
            metadata,
            imageElement: shuffledImageElement,
            originalName: name
        };

        this.shuffledResults.push(result);
        return result;
    }

    /**
     * Create shuffled image using SVG
     */
    createShuffledSVG(imageDataUrl, tiles, grid) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', grid.actualWidth);
        svg.setAttribute('height', grid.actualHeight);
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
        
        // Add style for crisp rendering
        svg.style.imageRendering = 'pixelated';
        svg.style.shapeRendering = 'crispEdges';

        // Create defs for clipPaths
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        
        tiles.forEach((tile, idx) => {
            // Create clipPath for this tile
            const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
            clipPath.setAttribute('id', `clip-${idx}`);
            
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', tile.shuffledX);
            rect.setAttribute('y', tile.shuffledY);
            rect.setAttribute('width', grid.tileWidth);
            rect.setAttribute('height', grid.tileHeight);
            
            clipPath.appendChild(rect);
            defs.appendChild(clipPath);
        });
        
        svg.appendChild(defs);

        // Add image elements for each tile
        tiles.forEach((tile, idx) => {
            const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
            image.setAttribute('href', imageDataUrl);
            image.setAttribute('width', grid.actualWidth);
            image.setAttribute('height', grid.actualHeight);
            
            // Position the entire image, then clip to show only this tile
            const offsetX = tile.shuffledX - tile.originalX;
            const offsetY = tile.shuffledY - tile.originalY;
            image.setAttribute('x', offsetX);
            image.setAttribute('y', offsetY);
            image.setAttribute('clip-path', `url(#clip-${idx})`);
            
            // Critical: disable smoothing
            image.style.imageRendering = 'pixelated';
            
            svg.appendChild(image);
        });

        return svg;
    }

    /**
     * Create shuffled image using DIV + background
     */
    createShuffledDiv(imageDataUrl, tiles, grid) {
        const container = document.createElement('div');
        container.style.position = 'relative';
        container.style.width = `${grid.actualWidth}px`;
        container.style.height = `${grid.actualHeight}px`;
        container.style.overflow = 'hidden';

        tiles.forEach(tile => {
            const tileDiv = document.createElement('div');
            tileDiv.style.position = 'absolute';
            tileDiv.style.left = `${tile.shuffledX}px`;
            tileDiv.style.top = `${tile.shuffledY}px`;
            tileDiv.style.width = `${grid.tileWidth}px`;
            tileDiv.style.height = `${grid.tileHeight}px`;
            tileDiv.style.backgroundImage = `url(${imageDataUrl})`;
            tileDiv.style.backgroundPosition = `-${tile.originalX}px -${tile.originalY}px`;
            tileDiv.style.backgroundRepeat = 'no-repeat';
            tileDiv.style.backgroundSize = `${grid.actualWidth}px ${grid.actualHeight}px`;
            
            // Critical: disable smoothing
            tileDiv.style.imageRendering = 'pixelated';
            
            container.appendChild(tileDiv);
        });

        return container;
    }

    getResults() {
        return this.shuffledResults;
    }

    clear() {
        this.shuffledResults = [];
    }
}
