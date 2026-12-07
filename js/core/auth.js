/**
 * ConstruPiscinas - Módulo de Autenticación Local (Patrón IIFE)
 * Utiliza PBKDF2-SHA256 con Web Crypto API, bloqueo por intentos fallidos
 * y persiste los datos mediante `window.State`.
 */
(function (global) {
  'use strict';

  const ITER = 200000;
  const MAX_INTENTOS = 5;

  function _b64(buf) {
    let s = '';
    new Uint8Array(buf).forEach((b) => {
      s += String.fromCharCode(b);
    });
    return btoa(s);
  }

  function _unb64(b64) {
    return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  }

  // Deriva un hash de 256 bits con PBKDF2-SHA256; nunca se almacena la clave en claro
  async function _hash(secreto, salt, iter) {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secreto),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: _unb64(salt),
        iterations: iter
      },
      key,
      256
    );
    return _b64(bits);
  }

  async function _credencial(secreto) {
    const salt = _b64(crypto.getRandomValues(new Uint8Array(16)));
    return {
      salt,
      iter: ITER,
      hash: await _hash(secreto, salt, ITER)
    };
  }

  // Comparación en tiempo constante para evitar ataques de temporización
  async function _coincide(cred, secreto) {
    if (!cred || !cred.hash) return false;
    const h = await _hash(secreto, cred.salt, cred.iter);
    let d = h.length ^ cred.hash.length;
    for (let i = 0; i < h.length; i++) {
      d |= h.charCodeAt(i) ^ (cred.hash.charCodeAt(i) || 0);
    }
    return d === 0;
  }

  function _normClave(c) {
    return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  // Genera una clave de recuperación de 20 caracteres sin sesgo en alfabeto de 32 símbolos
  function _nuevaClave() {
    const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    return Array.from(bytes, (x) => alfabeto[x & 31])
      .join('')
      .replace(/(.{5})(?=.)/g, '$1-');
  }

  function _obtenerAuthState() {
    const st = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : null;
    if (!st) return {};
    if (!st.auth || typeof st.auth !== 'object') {
      st.auth = { email: '', intentos: 0, bloqueadoHasta: 0 };
    }
    return st.auth;
  }

  function _segundosBloqueo(auth) {
    return Math.max(0, Math.ceil(((auth.bloqueadoHasta || 0) - Date.now()) / 1000));
  }

  async function _fallo() {
    if (!global.State || typeof global.State.update !== 'function') return;
    await global.State.update((draft) => {
      draft.auth = draft.auth || { email: '', intentos: 0, bloqueadoHasta: 0 };
      draft.auth.intentos = (draft.auth.intentos || 0) + 1;
      if (draft.auth.intentos >= MAX_INTENTOS) {
        const esperaSeg = Math.min(900, 30 * 2 ** (draft.auth.intentos - MAX_INTENTOS));
        draft.auth.bloqueadoHasta = Date.now() + esperaSeg * 1000;
      }
    }, 'auth-fallo');
  }

  async function _acierto() {
    const auth = _obtenerAuthState();
    if (!auth.intentos && !auth.bloqueadoHasta) return;
    if (!global.State || typeof global.State.update !== 'function') return;
    await global.State.update((draft) => {
      draft.auth = draft.auth || {};
      draft.auth.intentos = 0;
      draft.auth.bloqueadoHasta = 0;
    }, 'auth-acierto');
  }

  /**
   * Comprueba si ya existe una cuenta configurada en el estado.
   * @returns {boolean}
   */
  function tieneCuenta() {
    const a = _obtenerAuthState();
    return !!(a && a.email && (a.pin || a.password));
  }

  /**
   * Valida email y PIN/contraseña contra la credencial almacenada.
   * @param {string} u
   * @param {string} p
   * @returns {Promise<{ ok: boolean, msg?: string }>}
   */
  async function iniciarSesion(u, p) {
    const auth = _obtenerAuthState();
    const seg = _segundosBloqueo(auth);
    if (seg > 0) {
      return { ok: false, msg: `Demasiados intentos. Espera ${seg} s.` };
    }

    const emailOk = String(u || '').trim().toLowerCase() === String(auth.email || '').toLowerCase();
    let pinOk = false;

    if (auth.pin) {
      pinOk = await _coincide(auth.pin, String(p || ''));
    } else if (auth.password) {
      // Migración transparente de contraseña antigua en texto plano a PBKDF2
      pinOk = String(p || '') === auth.password;
      if (pinOk && emailOk && global.State && typeof global.State.update === 'function') {
        const credMigrada = await _credencial(String(p || ''));
        await global.State.update((draft) => {
          draft.auth.pin = credMigrada;
          delete draft.auth.password;
          delete draft.auth.masterKey;
          delete draft.auth.tempRecoveryCode;
        }, 'auth-migracion-pin');
      }
    }

    if (emailOk && pinOk) {
      await _acierto();
      return { ok: true };
    }

    await _fallo();
    return { ok: false, msg: 'Credenciales incorrectas.' };
  }

  /**
   * Registra una nueva cuenta y devuelve la clave de recuperación (mostrar una sola vez).
   * @param {string} emp
   * @param {string} nif
   * @param {string} email
   * @param {string} pin
   * @returns {Promise<string>}
   */
  async function registrar(emp, nif, email, pin) {
    const pinStr = String(pin || '');
    if (!/^\d{4,}$/.test(pinStr) && pinStr.length < 6) {
      throw new Error('El PIN debe tener 4+ dígitos o 6+ caracteres.');
    }
    if (!global.State || typeof global.State.update !== 'function') {
      throw new Error('El gestor de estado no está disponible.');
    }

    const clave = _nuevaClave();
    const credPin = await _credencial(pinStr);
    const credRec = await _credencial(_normClave(clave));
    const fechaCreacion = new Date().toISOString();

    await global.State.update((draft) => {
      draft.empresa = draft.empresa || {};
      draft.empresa.nombre = String(emp || '').trim();
      draft.empresa.nif = String(nif || '').trim().toUpperCase();
      draft.empresa.fechaCreacionSistema = draft.empresa.fechaCreacionSistema || fechaCreacion;

      draft.auth = {
        email: String(email || '').trim(),
        pin: credPin,
        recuperacion: credRec,
        intentos: 0,
        bloqueadoHasta: 0
      };
    }, 'auth-registro');

    return clave;
  }

  /**
   * Recupera el acceso verificando email y clave de recuperación; rota la clave y devuelve la nueva.
   * @param {string} email
   * @param {string} clave
   * @param {string} nuevoPin
   * @returns {Promise<string>}
   */
  async function recuperar(email, clave, nuevoPin) {
    const auth = _obtenerAuthState();
    const seg = _segundosBloqueo(auth);
    if (seg > 0) {
      throw new Error(`Demasiados intentos. Espera ${seg} s.`);
    }

    const pinStr = String(nuevoPin || '');
    if (!/^\d{4,}$/.test(pinStr) && pinStr.length < 6) {
      throw new Error('El PIN debe tener 4+ dígitos o 6+ caracteres.');
    }

    const emailCoincide = String(email || '').trim().toLowerCase() === String(auth.email || '').toLowerCase();
    const claveCoincide = await _coincide(auth.recuperacion, _normClave(clave));

    if (!emailCoincide || !claveCoincide) {
      await _fallo();
      throw new Error('Email o clave de recuperación incorrectos.');
    }

    const nuevaClave = _nuevaClave();
    const nuevoCredPin = await _credencial(pinStr);
    const nuevoCredRec = await _credencial(_normClave(nuevaClave));

    await global.State.update((draft) => {
      draft.auth = draft.auth || {};
      draft.auth.pin = nuevoCredPin;
      draft.auth.recuperacion = nuevoCredRec;
      delete draft.auth.password;
      delete draft.auth.masterKey;
      delete draft.auth.tempRecoveryCode;
      draft.auth.intentos = 0;
      draft.auth.bloqueadoHasta = 0;
    }, 'auth-recuperar');

    return nuevaClave;
  }

  /**
   * Verifica un PIN contra la credencial almacenada.
   * @param {string} pin
   * @returns {Promise<boolean>}
   */
  async function verificarPin(pin) {
    const a = _obtenerAuthState();
    if (a.pin) return _coincide(a.pin, String(pin || ''));
    if (a.password) return String(pin || '') === a.password;
    return false;
  }

  global.Auth = {
    ITER,
    MAX_INTENTOS,
    tieneCuenta,
    iniciarSesion,
    registrar,
    recuperar,
    verificarPin
  };
})(window);