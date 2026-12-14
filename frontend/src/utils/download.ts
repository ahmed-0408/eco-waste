/**
 * Download a file with cross-browser compatibility
 * Works reliably in Chrome, Safari, Firefox, and Edge
 */
export const downloadFile = (data: any, filename: string, mimeType: string = 'application/xml') => {
    try {
        console.log('[Download] Requested file:', filename);
        console.log('[Download] Data type:', typeof data, 'isBlob:', data instanceof Blob);

        // Ensure data is a Blob with correct MIME type
        let blob: Blob;
        if (data instanceof Blob) {
            // If already a blob, ensure it has the correct type
            blob = data.type ? data : new Blob([data], { type: mimeType });
        } else {
            // Convert string/other data to blob
            blob = new Blob([data], { type: mimeType });
        }

        console.log('[Download] Blob created - size:', blob.size, 'type:', blob.type);

        // Validate blob size
        if (blob.size === 0) {
            throw new Error('Downloaded file is empty');
        }

        // Create object URL - works in all modern browsers
        const url = window.URL.createObjectURL(blob);
        console.log('[Download] Object URL created:', url);

        // Create invisible download link
        const link = document.createElement('a');
        link.style.display = 'none';
        link.href = url;
        link.download = filename;

        // Safari-specific: set target to ensure download
        link.setAttribute('target', '_blank');

        // Append to body (required for Firefox and Safari)
        document.body.appendChild(link);

        // Trigger download with slight delay for Safari
        setTimeout(() => {
            console.log('[Download] Triggering click...');
            link.click();

            // Cleanup after download starts
            setTimeout(() => {
                try {
                    document.body.removeChild(link);
                    window.URL.revokeObjectURL(url);
                    console.log('[Download] Cleanup complete for:', filename);
                } catch (cleanupError) {
                    console.warn('[Download] Cleanup warning:', cleanupError);
                }
            }, 200);
        }, 10);

    } catch (error) {
        console.error('[Download] Error:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        alert(`Download failed: ${errorMessage}\n\nPlease check the console for details.`);
        throw error;
    }
};
