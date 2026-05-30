const DB_NAME = 'RehabProFileStore';
const DB_VERSION = 3; // Incremented version for schema change
const FILE_STORE_NAME = 'files';
const DOC_STORE_NAME = 'documents';
const DEBT_CERT_STORE_NAME = 'debtCertificates';

let db: IDBDatabase | null = null;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('IndexedDB error:', request.error);
      reject(request.error);
    };

    request.onsuccess = (event) => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = request.result;
      if (!dbInstance.objectStoreNames.contains(FILE_STORE_NAME)) {
        dbInstance.createObjectStore(FILE_STORE_NAME);
      }
      if (!dbInstance.objectStoreNames.contains(DOC_STORE_NAME)) {
        dbInstance.createObjectStore(DOC_STORE_NAME);
      }
      if (!dbInstance.objectStoreNames.contains(DEBT_CERT_STORE_NAME)) {
        dbInstance.createObjectStore(DEBT_CERT_STORE_NAME);
      }
    };
  });
}

function generateKey(caseId: string, docName: string): string {
  return `${caseId}__${docName}`;
}

export async function saveFile(caseId: string, docName: string, file: File): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(FILE_STORE_NAME);
    const key = generateKey(caseId, docName);
    const request = store.put(file, key);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getFile(caseId: string, docName: string): Promise<File | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE_NAME, 'readonly');
    const store = transaction.objectStore(FILE_STORE_NAME);
    const key = generateKey(caseId, docName);
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteFile(caseId: string, docName: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILE_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(FILE_STORE_NAME);
        const key = generateKey(caseId, docName);
        const request = store.delete(key);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}


export async function getFilesForCase(caseId: string): Promise<Record<string, { fileName: string, fileType: string }>> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILE_STORE_NAME, 'readonly');
        const store = transaction.objectStore(FILE_STORE_NAME);
        const request = store.getAllKeys();

        request.onsuccess = async () => {
            const keys = request.result;
            const fileRecords: Record<string, { fileName: string, fileType: string }> = {};
            
            const caseKeys = keys.filter(key => (key as string).startsWith(`${caseId}__`));

            if (caseKeys.length === 0) {
                return resolve({});
            }

            const getFilePromises = caseKeys.map(key => {
                return new Promise<void>((resolveFile, rejectFile) => {
                    const getRequest = store.get(key);
                    getRequest.onsuccess = () => {
                        const file = getRequest.result as File;
                        if (file) {
                            const docName = (key as string).split('__')[1];
                            fileRecords[docName] = { fileName: file.name, fileType: file.type };
                        }
                        resolveFile();
                    };
                    getRequest.onerror = () => rejectFile(getRequest.error);
                });
            });

            try {
                await Promise.all(getFilePromises);
                resolve(fileRecords);
            } catch(error) {
                reject(error);
            }
        };

        request.onerror = () => reject(request.error);
    });
}

export async function saveDocument(caseId: string, docName: string, content: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DOC_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(DOC_STORE_NAME);
    const key = generateKey(caseId, docName);
    const request = store.put(content, key);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getDocument(caseId: string, docName: string): Promise<string | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DOC_STORE_NAME, 'readonly');
    const store = transaction.objectStore(DOC_STORE_NAME);
    const key = generateKey(caseId, docName);
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getDocumentsForCase(caseId: string): Promise<Record<string, string>> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DOC_STORE_NAME, 'readonly');
    const store = transaction.objectStore(DOC_STORE_NAME);
    const request = store.getAllKeys();

    request.onsuccess = async () => {
      const keys = request.result;
      const docRecords: Record<string, string> = {};
      
      const caseKeys = keys.filter(key => (key as string).startsWith(`${caseId}__`));

      if (caseKeys.length === 0) {
        return resolve({});
      }

      const getDocPromises = caseKeys.map(key => {
        return new Promise<void>((resolveDoc, rejectDoc) => {
          const getRequest = store.get(key);
          getRequest.onsuccess = () => {
            const content = getRequest.result as string;
            if (content) {
              const docName = (key as string).split('__')[1];
              docRecords[docName] = content;
            }
            resolveDoc();
          };
          getRequest.onerror = () => rejectDoc(getRequest.error);
        });
      });

      try {
        await Promise.all(getDocPromises);
        resolve(docRecords);
      } catch (error) {
        reject(error);
      }
    };

    request.onerror = () => reject(request.error);
  });
}

// New functions for Debt Certificate Management
export async function saveDebtCertificates(caseId: string, data: any): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(DEBT_CERT_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(DEBT_CERT_STORE_NAME);
        const request = store.put(data, caseId);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

export async function getDebtCertificates(caseId: string): Promise<any | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(DEBT_CERT_STORE_NAME, 'readonly');
        const store = transaction.objectStore(DEBT_CERT_STORE_NAME);
        const request = store.get(caseId);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
    });
}
