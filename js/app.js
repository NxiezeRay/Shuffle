/**
 * Main Application Controller
 * Coordinates all modules and handles user interactions
 */

import { UploadManager } from './upload.js';
import { ImageShuffler } from './shuffle.js';
import { ImageUnshuffler } from './unshuffle.js';
import { downloadJSON, downloadFile, readFileAsDataURL, readFileAsText, loadImage } from './utils.js';

class App {
    constructor() {
        this.uploadManager = null;
        this.shuffler = new ImageShuffler();
        this.unshuffler = new ImageUnshuffler();
        
        this.init();
    }

    init() {
        // Initialize upload manager for shuffle tab
        this.uploadManager = new UploadManager(
            document.getElementById('upload-zone'),
            document.getElementById('file-input'),
            document.getElementById('preview-gallery')
        );

        // Initialize tab navigation
        this.initTabs();

        // Initialize shuffle controls
        this.initShuffleControls();

        // Initialize unshuffle controls
        this.initUnshuffleControls();
    }

    initTabs() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;

                // Update active states
                tabButtons.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));

                btn.classList.add('active');
                document.getElementById(`${tabName}-tab`).classList.add('active');
            });
        });
    }

    initShuffleControls() {
        const shuffleBtn = document.getElementById('shuffle-btn');
        shuffleBtn.addEventListener('click', () => this.handleShuffle());
    }

    async handleShuffle() {
        const files = this.uploadManager.getFiles();
        if (files.length === 0) {
            alert('Please upload at least one image.');
            return;
        }

        const gridSize = parseInt(document.getElementById('grid-size').value);
        const seed = document.getElementById('shuffle-seed').value.trim() || null;
        const renderMethod = document.getElementById('render-method').value;

        // Show loading state
        const shuffleBtn = document.getElementById('shuffle-btn');
        const originalText = shuffleBtn.innerHTML;
        shuffleBtn.innerHTML = '<div class="loading"></div> Shuffling...';
        shuffleBtn.disabled = true;

        try {
            // Clear previous results
            this.shuffler.clear();

            // Shuffle each image
            for (const fileData of files) {
                await this.shuffler.shuffleImage(fileData, gridSize, seed, renderMethod);
            }

            // Display results
            this.displayShuffleResults();

            // Show results section
            document.getElementById('results-section').style.display = 'block';
            
            // Scroll to results
            document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('Shuffle error:', error);
            alert('An error occurred during shuffling. Please try again.');
        } finally {
            shuffleBtn.innerHTML = originalText;
            shuffleBtn.disabled = false;
        }
    }

    displayShuffleResults() {
        const resultsGallery = document.getElementById('results-gallery');
        resultsGallery.innerHTML = '';

        const results = this.shuffler.getResults();

        results.forEach((result, idx) => {
            const resultItem = document.createElement('div');
            resultItem.className = 'result-item';

            const resultInfo = document.createElement('div');
            resultInfo.className = 'result-info';
            resultInfo.innerHTML = `
                <div class="info-item">
                    <div class="info-label">Original Size</div>
                    <div class="info-value">${result.metadata.originalWidth}×${result.metadata.originalHeight}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Grid Size</div>
                    <div class="info-value">${result.metadata.rows}×${result.metadata.cols}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Tile Size</div>
                    <div class="info-value">${result.metadata.tileWidth}×${result.metadata.tileHeight}px</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Seed</div>
                    <div class="info-value">${result.metadata.seed.substring(0, 12)}...</div>
                </div>
            `;

            const imageContainer = document.createElement('div');
            imageContainer.className = 'result-image-container';
            imageContainer.appendChild(result.imageElement);

            const actions = document.createElement('div');
            actions.className = 'result-actions';

            // Download shuffled image button
            const downloadImageBtn = document.createElement('button');
            downloadImageBtn.className = 'btn-primary';
            downloadImageBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M10 2v10m0 0l-3-3m3 3l3-3M4 14v2a2 2 0 002 2h8a2 2 0 002-2v-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
                Download Image
            `;
            downloadImageBtn.addEventListener('click', () => {
                this.downloadShuffledImage(result, idx);
            });

            // Download JSON button
            const downloadJsonBtn = document.createElement('button');
            downloadJsonBtn.className = 'btn-secondary';
            downloadJsonBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 2h8l4 4v12H6V2z" stroke="currentColor" stroke-width="2" fill="none"/>
                </svg>
                Download JSON
            `;
            downloadJsonBtn.addEventListener('click', () => {
                const filename = result.originalName.replace(/\.[^/.]+$/, '') + '_shuffle.json';
                downloadJSON(result.metadata, filename);
            });

            actions.appendChild(downloadImageBtn);
            actions.appendChild(downloadJsonBtn);

            resultItem.appendChild(resultInfo);
            resultItem.appendChild(imageContainer);
            resultItem.appendChild(actions);

            resultsGallery.appendChild(resultItem);
        });
    }

    downloadShuffledImage(result, idx) {
        const imageElement = result.imageElement;
        const filename = result.originalName.replace(/\.[^/.]+$/, '') + '_shuffled.png';

        if (imageElement.tagName === 'svg') {
            // Convert SVG to PNG
            const svgData = new XMLSerializer().serializeToString(imageElement);
            const canvas = document.createElement('canvas');
            canvas.width = result.metadata.actualWidth;
            canvas.height = result.metadata.actualHeight;
            const ctx = canvas.getContext('2d');

            const img = new Image();
            const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);

            img.onload = () => {
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((blob) => {
                    downloadFile(blob, filename);
                    URL.revokeObjectURL(url);
                }, 'image/png');
            };
            img.src = url;
        } else {
            // For DIV method, we need to use html2canvas or similar
            // For now, alert user to use SVG method for download
            alert('Please use SVG render method to download images.');
        }
    }

    initUnshuffleControls() {
        const imageInput = document.getElementById('unshuffle-image-input');
        const jsonInput = document.getElementById('unshuffle-json-input');
        const unshuffleBtn = document.getElementById('unshuffle-btn');

        let uploadedImage = null;
        let uploadedJSON = null;

        imageInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                uploadedImage = await readFileAsDataURL(file);
                this.updateUnshuffleStatus(uploadedImage, uploadedJSON);
            }
        });

        jsonInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                try {
                    const text = await readFileAsText(file);
                    uploadedJSON = JSON.parse(text);
                    this.updateUnshuffleStatus(uploadedImage, uploadedJSON);
                } catch (error) {
                    alert('Invalid JSON file.');
                }
            }
        });

        unshuffleBtn.addEventListener('click', async () => {
            if (!uploadedImage || !uploadedJSON) {
                alert('Please upload both image and JSON files.');
                return;
            }

            await this.handleUnshuffle(uploadedImage, uploadedJSON);
        });
    }

    updateUnshuffleStatus(image, json) {
        const statusDiv = document.getElementById('unshuffle-status');
        const unshuffleBtn = document.getElementById('unshuffle-btn');

        if (!image && !json) {
            statusDiv.innerHTML = '';
            unshuffleBtn.style.display = 'none';
            return;
        }

        let status = '<div class="upload-status">';
        if (image) status += '✓ Shuffled image uploaded<br>';
        if (json) status += '✓ JSON metadata uploaded<br>';
        status += '</div>';

        statusDiv.innerHTML = status;

        if (image && json) {
            unshuffleBtn.style.display = 'inline-flex';
        }
    }

    async handleUnshuffle(imageDataUrl, metadata) {
        const unshuffleBtn = document.getElementById('unshuffle-btn');
        const originalText = unshuffleBtn.innerHTML;
        unshuffleBtn.innerHTML = '<div class="loading"></div> Reconstructing...';
        unshuffleBtn.disabled = true;

        try {
            const renderMethod = document.getElementById('render-method').value;
            const result = await this.unshuffler.unshuffleImage(imageDataUrl, metadata, renderMethod);

            this.displayUnshuffleResult(result);

            document.getElementById('unshuffle-result-section').style.display = 'block';
            document.getElementById('unshuffle-result-section').scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('Unshuffle error:', error);
            alert('An error occurred during reconstruction. Please check your files.');
        } finally {
            unshuffleBtn.innerHTML = originalText;
            unshuffleBtn.disabled = false;
        }
    }

    displayUnshuffleResult(result) {
        const container = document.getElementById('unshuffle-container');
        container.innerHTML = '';

        const viewer = document.createElement('div');
        viewer.className = 'unshuffle-viewer';
        viewer.appendChild(result.element);

        container.appendChild(viewer);

        const info = document.getElementById('unshuffle-info');
        info.innerHTML = `
            <p><strong>Dimensions:</strong> ${result.metadata.actualWidth}×${result.metadata.actualHeight}px</p>
            <p><strong>Grid:</strong> ${result.metadata.rows}×${result.metadata.cols} (${result.metadata.tiles.length} tiles)</p>
            <p><strong>Seed:</strong> ${result.metadata.seed}</p>
            <p><strong>Status:</strong> <span style="color: var(--color-success);">✓ Reconstruction complete</span></p>
        `;

        // Setup download button
        const downloadBtn = document.getElementById('download-unshuffled-btn');
        downloadBtn.onclick = () => {
            if (result.element.tagName === 'svg') {
                const svgData = new XMLSerializer().serializeToString(result.element);
                const canvas = document.createElement('canvas');
                canvas.width = result.metadata.actualWidth;
                canvas.height = result.metadata.actualHeight;
                const ctx = canvas.getContext('2d');

                const img = new Image();
                const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(svgBlob);

                img.onload = () => {
                    ctx.drawImage(img, 0, 0);
                    canvas.toBlob((blob) => {
                        downloadFile(blob, 'reconstructed_image.png');
                        URL.revokeObjectURL(url);
                    }, 'image/png');
                };
                img.src = url;
            }
        };
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
