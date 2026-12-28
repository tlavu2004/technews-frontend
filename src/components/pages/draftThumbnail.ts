const storeName = 'thumbnails';
const retentionMs = 30 * 24 * 60 * 60 * 1000;
const thumbnailKey = (draft: string, id: string) => JSON.stringify([draft, id]);

export function newThumbnailId() {
    return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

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
                db.onclose = db.onversionchange = () => {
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

export async function readThumbnail(draft: string, id: string): Promise<File | null> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const request = db.transaction(storeName).objectStore(storeName).get(thumbnailKey(draft, id));
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const file = request.result?.file;
            resolve(file instanceof File && ['image/png', 'image/jpeg'].includes(file.type) ? file : null);
        };
    });
}

function pruneExpired(store: IDBObjectStore) {
    // A closed tab leaves its IndexedDB images behind.
    const expired = store.index('savedAt').openKeyCursor(IDBKeyRange.upperBound(Date.now() - retentionMs));
    expired.onsuccess = () => {
        const cursor = expired.result;
        if (!cursor) return;
        store.delete(cursor.primaryKey);
        cursor.continue();
    };
}

type Replacement = { id: string; file: File };

export async function replaceThumbnail(draft: string, previous?: string, next?: Replacement) {
    const db = await openDatabase();
    return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore(storeName);
        if (previous) store.delete(thumbnailKey(draft, previous));
        if (next) {
            store.put({ file: next.file, savedAt: Date.now() }, thumbnailKey(draft, next.id));
            pruneExpired(store);
        }
    });
}
