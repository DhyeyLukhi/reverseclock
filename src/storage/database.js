const DB_NAME = 'reverseclock-db';
const DB_VERSION = 1;

let databasePromise;

function openDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in globalThis)) {
        reject(new Error('IndexedDB is not available in this browser.'));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('clocks')) {
          const clocks = db.createObjectStore('clocks', { keyPath: 'id' });
          clocks.createIndex('targetTimestamp', 'targetTimestamp');
          clocks.createIndex('createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
      request.onerror = () => reject(request.error || new Error('Could not open the local database.'));
      request.onsuccess = () => resolve(request.result);
    });
  }
  return databasePromise;
}

function transaction(storeName, mode, operation) {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try {
      result = operation(store);
      result?.addEventListener?.('success', () => {});
    } catch (error) {
      reject(error);
      return;
    }
    tx.oncomplete = () => resolve(result?.result);
    tx.onerror = () => reject(tx.error || new Error('Database transaction failed.'));
    tx.onabort = () => reject(tx.error || new Error('Database transaction was cancelled.'));
  }));
}

export async function getAllClocks() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('clocks', 'readonly');
    const request = tx.objectStore('clocks').getAll();
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function getClock(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('clocks', 'readonly').objectStore('clocks').get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function putClock(clock) {
  return transaction('clocks', 'readwrite', (store) => store.put(clock));
}

export function deleteClock(id) {
  return transaction('clocks', 'readwrite', (store) => store.delete(id));
}

export async function getSetting(key, fallback = null) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('settings', 'readonly').objectStore('settings').get(key);
    request.onsuccess = () => resolve(request.result?.value ?? fallback);
    request.onerror = () => reject(request.error);
  });
}

export function setSetting(key, value) {
  return transaction('settings', 'readwrite', (store) => store.put({ key, value }));
}
