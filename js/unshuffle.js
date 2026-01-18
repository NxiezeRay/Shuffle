/**
 * Unshuffle Logic
 * Reconstructs original image from shuffled tiles
 */

import { toIntPixel } from './utils.js';

export class ImageUnshuffler {
    constructor() {
        this.currentResult = null;
    }

    /**
     * Unshuffle image using metadata and shuffled image
     */
    async unshuffleImage(shuffledImageDataUrl, metadata, renderMethod = 'svg') {
        const { actualWidth, actualHeight, tileWidth, tileHeight, tiles } = metadata;

        // Create reconstruction based on method
        let reconstructedElement;
        if (renderMethod === 'svg') {
            reconstructedElement = this.reconstructWithSVG(
                shuffledImageDataUrl,
                tiles,
                actualWidth,
                actualHeight,
                tileWidth,
                tileHeight
            );
        } else {
            reconstructedElement = this.reconstructWithDiv(
                shuffledImageDataUrl,
                tiles,
                actualWidth,
                actualHeight,
                tileWidth,
                tileHeight
            );
        }

        this.currentResult = {
            element: reconstructedElement,
            metadata
        };

        return this.currentResult;
    }

    /**
     * Reconstruct using SVG + clipPath
     * This is the most precise method for pixel-perfect rendering
     */
    reconstructWithSVG(imageDataUrl, tiles, width, height, tileWidth, tileHeight) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', width);
        svg.setAttribute('height', height);
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
        
        // Critical: Set rendering properties for sharpness
        svg.style.imageRendering = 'pixelated';
        svg.style.shapeRendering = 'crispEdges';

        // Create defs for clipPaths
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        
        tiles.forEach((tile, idx) => {
            // Create clipPath for this tile at its ORIGINAL position
            const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
            clipPath.setAttribute('id', `unshuffle-clip-${idx}`);
            
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', tile.originalX);
            rect.setAttribute('y', tile.originalY);
            rect.setAttribute('width', tileWidth);
            rect.setAttribute('height', tileHeight);
            
            clipPath.appendChild(rect);
            defs.appendChild(clipPath);
        });
        
        svg.appendChild(defs);

        // Add image elements - each tile from shuffled positions to original positions
        tiles.forEach((tile, idx) => {
            const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
            image.setAttribute('href', imageDataUrl);
            image.setAttribute('width', width);
            image.setAttribute('height', height);
            
            // Calculate offset: we want to take the tile from shuffledX/Y and place it at originalX/Y
            const offsetX = tile.originalX - tile.shuffledX;
            const offsetY = tile.originalY - tile.shuffledY;
            image.setAttribute('x', offsetX);
            image.setAttribute('y', offsetY);
            image.setAttribute('clip-path', `url(#unshuffle-clip-${idx})`);
            
            // Critical: disable smoothing
            image.style.imageRendering = 'pixelated';
            
            svg.appendChild(image);
        });

        return svg;
    }

    /**
     * Reconstruct using DIV + background-position
     * Alternative method using CSS
     */
    reconstructWithDiv(imageDataUrl, tiles, width, height, tileWidth, tileHeight) {
        const container = document.createElement('div');
        container.className = 'tile-container';
        container.style.position = 'relative';
        container.style.width = `${width}px`;
        container.style.height = `${height}px`;
        container.style.overflow = 'hidden';

        tiles.forEach(tile => {
            const tileDiv = document.createElement('div');
            tileDiv.style.position = 'absolute';
            
            // Place at original position
            tileDiv.style.left = `${tile.originalX}px`;
            tileDiv.style.top = `${tile.originalY}px`;
            tileDiv.style.width = `${tileWidth}px`;
            tileDiv.style.height = `${tileHeight}px`;
            
            // Show the part from shuffled position
            tileDiv.style.backgroundImage = `url(${imageDataUrl})`;
            tileDiv.style.backgroundPosition = `-${tile.shuffledX}px -${tile.shuffledY}px`;
            tileDiv.style.backgroundRepeat = 'no-repeat';
            tileDiv.style.backgroundSize = `${width}px ${height}px`;
            
            // Critical: disable smoothing
            tileDiv.style.imageRendering = 'pixelated';
            
            container.appendChild(tileDiv);
        });

        return container;
    }

    getCurrentResult() {
        return this.currentResult;
    }

    clear() {
        this.currentResult = null;
    }
}
