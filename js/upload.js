/**
 * Upload Handler
 * Manages image file uploads and validation
 */

import { readFileAsDataURL, formatFileSize, loadImage } from './utils.js';

export class UploadManager {
    constructor(uploadZone, fileInput, previewGallery) {
        this.uploadZone = uploadZone;
        this.fileInput = fileInput;
        this.previewGallery = previewGallery;
        this.uploadedFiles = [];
        
        this.initEventListeners();
    }

    initEventListeners() {
        // File input change
        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // Drag and drop
        this.uploadZone.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadZone.classList.add('drag-over');
        });

        this.uploadZone.addEventListener('dragleave', () => {
            this.uploadZone.classList.remove('drag-over');
        });

        this.uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadZone.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });
    }

    async handleFiles(files) {
        const validFiles = Array.from(files).filter(file => {
            const isValid = file.type === 'image/png' || 
                          file.type === 'image/jpeg' || 
                          file.type === 'image/jpg';
            
            if (!isValid) {
                console.warn(`Invalid file type: ${file.type}`);
            }
            
            return isValid;
        });

        if (validFiles.length === 0) {
            alert('Please upload PNG or JPG files only.');
            return;
        }

        for (const file of validFiles) {
            await this.addFile(file);
        }

        this.updateUI();
    }

    async addFile(file) {
        try {
            const dataUrl = await readFileAsDataURL(file);
            const img = await loadImage(dataUrl);
            
            const fileData = {
                id: Date.now() + Math.random(),
                file,
                name: file.name,
                size: file.size,
                dataUrl,
                width: img.width,
                height: img.height
            };

            this.uploadedFiles.push(fileData);
        } catch (error) {
            console.error('Error loading file:', error);
            alert(`Failed to load ${file.name}`);
        }
    }

    removeFile(id) {
        this.uploadedFiles = this.uploadedFiles.filter(f => f.id !== id);
        this.updateUI();
    }

    updateUI() {
        if (this.uploadedFiles.length === 0) {
            document.getElementById('preview-section').style.display = 'none';
            document.getElementById('controls-section').style.display = 'none';
            return;
        }

        document.getElementById('preview-section').style.display = 'block';
        document.getElementById('controls-section').style.display = 'block';

        this.previewGallery.innerHTML = '';

        this.uploadedFiles.forEach(fileData => {
            const item = document.createElement('div');
            item.className = 'preview-item';
            item.innerHTML = `
                <img src="${fileData.dataUrl}" alt="${fileData.name}">
                <div class="preview-item-info">
                    <div class="preview-item-name">${fileData.name}</div>
                    <div class="preview-item-meta">
                        ${fileData.width}×${fileData.height} • ${formatFileSize(fileData.size)}
                    </div>
                </div>
                <button class="preview-item-remove" data-id="${fileData.id}">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                </button>
            `;

            const removeBtn = item.querySelector('.preview-item-remove');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFile(fileData.id);
            });

            this.previewGallery.appendChild(item);
        });
    }

    getFiles() {
        return this.uploadedFiles;
    }

    clear() {
        this.uploadedFiles = [];
        this.updateUI();
    }
}
