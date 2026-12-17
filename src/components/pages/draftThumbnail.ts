const storeName = 'thumbnails';
let connection: Promise<IDBDatabase> | undefined;

function openDatabase() {
    if (!connection) {
        connection = new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('technews-post-drafts', 1);
            request.onupgradeneeded = () => {
                request.result.createObjectStore(storeName).createIndex('savedAt', 'savedAt');
            };
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => {
                    db.close();
                    connection = undefined;
                };
                resolve(db);
            };
        }).catch(error => {
            connection = undefined;
            throw error;
        });
    }
    return connection;
}

export async function readThumbnail(key: string): Promise<File | null> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const request = db.transaction(storeName).objectStore(storeName).get(key);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const file = request.result?.file;
            resolve(file instanceof File && ['image/png', 'image/jpeg'].includes(file.type) ? file : null);
        };
    });
}

export async function replaceThumbnail(previous?: string, key?: string, file?: File | null) {
    const db = await openDatabase();
    return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore(storeName);
        if (previous) store.delete(previous);
        if (!key || !file) return;
        store.put({ file, savedAt: Date.now() }, key);

        // sessionStorage disappears on tab close. Reclaim abandoned images on later writes.
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const expired = store.index('savedAt').openKeyCursor(IDBKeyRange.upperBound(cutoff));
        expired.onsuccess = () => {
            const cursor = expired.result;
            if (cursor) {
                store.delete(cursor.primaryKey);
                cursor.continue();
            }
        };
    });
}
