/**
 * ConstruPiscinas - Capa de persistencia local (IndexedDB + fallback en localStorage)
 * Patrón IIFE con Promesas nativas. Expone el objeto global `Store`.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'construpiscinas_db';
  const DB_VERSION = 1;
  const STORE_STATE = 'state_store';
  const STORE_RENDERS = 'renders_store';
  const STATE_KEY = 'construpiscinas_data';
  const LS_FALLBACK_KEY = 'construpiscinas_data';

  // Promesa compartida para reutilizar la conexión abierta a IndexedDB
  let dbPromise = null;

  /**
   * Comprueba si IndexedDB es utilizable en el entorno actual.
   * @returns {boolean}
   */
  function isIndexedDBAvailable() {
    return typeof global.indexedDB !== 'undefined' && global.indexedDB !== null;
  }

  /**
   * Abre o inicializa la base de datos IndexedDB y crea los object stores requeridos.
   * @returns {Promise<IDBDatabase>}
   */
  function openDB() {
    if (dbPromise) {
      return dbPromise;
    }

    dbPromise = new Promise((resolve, reject) => {
      if (!isIndexedDBAvailable()) {
        reject(new Error('IndexedDB no está disponible en este entorno.'));
        return;
      }

      const request = global.indexedDB.open(DB_NAME, DB_VERSION);

      // Se ejecuta si la BD no existe o si se incrementa DB_VERSION
      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // 1. Store para el JSON principal (clave explícita en cada operación, sin keyPath)
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }

        // 2. Store para Blobs de renders 3D con keyPath 'id' e índice 'piscinaId'
        if (!db.objectStoreNames.contains(STORE_RENDERS)) {
          const rendersStore = db.createObjectStore(STORE_RENDERS, { keyPath: 'id' });
          rendersStore.createIndex('piscinaId', 'piscinaId', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        const db = event.target.result;

        // Si otra pestaña o instancia solicita una actualización de versión, cerramos limpia
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };

        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('Error al abrir construpiscinas_db.'));
      };

      request.onblocked = () => {
        console.warn('[Store] La apertura de IndexedDB está bloqueada por otra pestaña.');
      };
    });

    return dbPromise;
  }

  /**
   * Lectura de respaldo desde localStorage para el estado JSON.
   * @returns {any|null}
   */
  function loadFromLocalStorage() {
    try {
      const raw = global.localStorage.getItem(LS_FALLBACK_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.error('[Store] Error leyendo fallback en localStorage:', err);
      return null;
    }
  }

  /**
   * Escritura de respaldo en localStorage para el estado JSON.
   * @param {any} state
   * @returns {boolean}
   */
  function saveToLocalStorage(state) {
    try {
      global.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('[Store] Error guardando fallback en localStorage:', err);
      return false;
    }
  }

  /**
   * Lee el JSON principal desde `state_store` usando la clave `'construpiscinas_data'`.
   * Si IndexedDB falla, recurre a `localStorage`.
   * @returns {Promise<any|null>}
   */
  async function loadState() {
    try {
      const db = await openDB();

      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readonly');
        const store = tx.objectStore(STORE_STATE);
        const req = store.get(STATE_KEY);

        req.onsuccess = () => {
          resolve(req.result !== undefined ? req.result : null);
        };

        req.onerror = () => {
          reject(req.error || new Error('Error al leer state_store.'));
        };
      });
    } catch (err) {
      console.warn('[Store] IndexedDB falló en loadState, usando fallback localStorage:', err);
      return loadFromLocalStorage();
    }
  }

  /**
   * Guarda el JSON principal en `state_store` bajo la clave `'construpiscinas_data'`.
   * Si IndexedDB falla, recurre a `localStorage`.
   * @param {any} state
   * @returns {Promise<any>}
   */
  async function saveState(state) {
    try {
      const db = await openDB();

      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readwrite');
        const store = tx.objectStore(STORE_STATE);
        const req = store.put(state, STATE_KEY);

        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error || new Error('Error al escribir en state_store.'));
        tx.onabort = () => reject(tx.error || new Error('Transacción abortada en state_store.'));
      });

      return state;
    } catch (err) {
      console.warn('[Store] IndexedDB falló en saveState, usando fallback localStorage:', err);
      saveToLocalStorage(state);
      return state;
    }
  }

  /**
   * Guarda un objeto de render 3D (incluyendo su Blob) en `renders_store`.
   * Requiere al menos `id` (keyPath) y `piscinaId` (índice).
   * @param {{ id: string, piscinaId: string, blob: Blob, [key: string]: any }} renderObj
   * @returns {Promise<object>}
   */
  async function saveRender(renderObj) {
    if (!renderObj || typeof renderObj !== 'object') {
      return Promise.reject(new Error('El objeto renderObj es obligatorio.'));
    }
    if (!renderObj.id) {
      return Promise.reject(new Error('El objeto renderObj debe incluir una propiedad "id".'));
    }

    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RENDERS, 'readwrite');
      const store = tx.objectStore(STORE_RENDERS);
      const req = store.put(renderObj);

      req.onsuccess = () => resolve(renderObj);
      req.onerror = () => reject(req.error || new Error('Error al guardar el render en renders_store.'));
      tx.onabort = () => reject(tx.error || new Error('Transacción abortada en renders_store.'));
    });
  }

  /**
   * Recupera un render por su `id` desde `renders_store`.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async function getRender(id) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RENDERS, 'readonly');
      const store = tx.objectStore(STORE_RENDERS);
      const req = store.get(id);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Error al obtener el render.'));
    });
  }

  /**
   * Recupera todos los renders asociados a una `piscinaId` usando el índice `piscinaId`.
   * @param {string} piscinaId
   * @returns {Promise<Array<object>>}
   */
  async function getRendersByPiscina(piscinaId) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RENDERS, 'readonly');
      const store = tx.objectStore(STORE_RENDERS);
      const index = store.index('piscinaId');
      const req = index.getAll(piscinaId);

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error || new Error('Error al consultar renders por piscinaId.'));
    });
  }

  // Exposición pública controlada del módulo Store
  global.Store = {
    loadState,
    saveState,
    saveRender,
    getRender,
    getRendersByPiscina
  };

})(window);