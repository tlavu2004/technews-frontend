import { useEffect, useState } from 'react';

const maxBytes = 10 * 1024 * 1024;
const maxPixels = 25_000_000;

type Preview = { file: File; url?: string; dimensions?: string; error?: string };

export function formatFileSize(bytes: number) {
    return bytes < 1024 * 1024
        ? `${(bytes / 1024).toFixed(1)} KiB`
        : `${(bytes / 1024 / 1024).toFixed(2)} MiB`;
}

export function useThumbnailPreview(file: File | null) {
    const [result, setResult] = useState<Preview>();

    useEffect(() => {
        if (!file) {
            setResult(undefined);
            return;
        }
        if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > maxBytes) {
            setResult({ file, error: file.size > maxBytes
                ? 'This thumbnail exceeds 10 MiB. Choose a smaller file.'
                : 'Choose a JPEG or PNG image.' });
            return;
        }

        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            const { naturalWidth: width, naturalHeight: height } = image;
            const dimensions = `${width} × ${height} px`;
            setResult(width * height > maxPixels
                ? { file, dimensions, error: 'This thumbnail exceeds 25 megapixels. Reduce its resolution.' }
                : { file, dimensions, url });
        };
        image.onerror = () => setResult({ file, error: 'Cannot read this image. Choose another JPEG or PNG.' });
        image.src = url;
        return () => {
            image.onload = image.onerror = null;
            URL.revokeObjectURL(url);
        };
    }, [file]);

    // Never render the previous file's revoked URL during a selection change.
    return result?.file === file ? result : undefined;
}
