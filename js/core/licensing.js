/**
 * ConstruPiscinas - Módulo de Licencias Local (Patrón IIFE)
 * Gestiona el estado de prueba / licencia usando `window.State` y SHA-256 nativo
 * de Web Crypto API (`crypto.subtle.digest`), sin dependencias de Veri*factu.
 */
(function (global) {
  'use strict';

  const SALTO_LICENCIA = 'CONSTRUPISCINAS_LICENSE_SALT_';

  /**
   * Calcula un hash SHA-256 en mayúsculas usando Web Crypto API nativo.
   * @param {string} texto
   * @returns {Promise<string>}
   */
  async function _sha256Hex(texto) {
    const data = new TextEncoder().encode(String(texto || ''));
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }

  function _obtenerEmpresa() {
    const st = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : null;
    if (!st) {
      return {
        fechaCreacionSistema: new Date().toISOString(),
        licenciaTipo: 'prueba',
        licenciaExpiracion: ''
      };
    }
    if (!st.empresa || typeof st.empresa !== 'object') {
      st.empresa = {
        nombre: '',
        nif: '',
        fechaCreacionSistema: new Date().toISOString(),
        licenciaTipo: 'prueba',
        licenciaExpiracion: ''
      };
    }
    return st.empresa;
  }

  /**
   * Asegura que la fecha de creación del sistema esté registrada en `State`.
   */
  async function validarIntegridad() {
    const emp = _obtenerEmpresa();
    if (!emp.fechaCreacionSistema && global.State && typeof global.State.update === 'function') {
      const fecha = emp.fechaCreacion || new Date().toISOString();
      await global.State.update((draft) => {
        draft.empresa = draft.empresa || {};
        if (!draft.empresa.fechaCreacionSistema) {
          draft.empresa.fechaCreacionSistema = fecha;
        }
      }, 'licensing-integridad');
    }
  }

  /**
   * Devuelve el estado actual de la licencia o periodo de prueba.
   * @returns {{ texto: string, badgeClass: string, desc: string, vigente: boolean }}
   */
  function obtenerEstado() {
    const emp = _obtenerEmpresa();
    const fechaBase = emp.fechaCreacionSistema || new Date().toISOString();

    if (emp.licenciaTipo === 'pro') {
      if (emp.licenciaExpiracion) {
        const exp = new Date(emp.licenciaExpiracion);
        const hoy = new Date();
        if (exp > hoy) {
          return {
            texto: 'PRO ACTIVA',
            badgeClass: 'bg-emerald-100 text-emerald-900',
            desc: 'Licencia PRO activa hasta el ' + exp.toLocaleDateString('es-ES'),
            vigente: true
          };
        }
      } else {
        return {
          texto: 'PRO ACTIVA',
          badgeClass: 'bg-emerald-100 text-emerald-900',
          desc: 'Licencia PRO activa.',
          vigente: true
        };
      }
    }

    const inicio = new Date(fechaBase);
    const hoy = new Date();
    const diffDays = Math.floor((hoy - inicio) / (1000 * 60 * 60 * 24));
    const diasRestantes = Math.max(0, 15 - diffDays);

    if (diasRestantes === 0) {
      return {
        texto: 'PRUEBA CADUCADA',
        badgeClass: 'bg-rose-100 text-rose-900',
        desc: 'El periodo de prueba de 15 días ha finalizado.',
        vigente: false
      };
    }

    return {
      texto: `PRUEBA (${diasRestantes}d)`,
      badgeClass: 'bg-amber-100 text-amber-900',
      desc: `Te quedan ${diasRestantes} días de prueba gratuita.`,
      vigente: true
    };
  }

  /**
   * Valida y activa una clave de licencia con formato `CP-PRO-YYYYMMDD-XXXXXXXX`
   * y guarda el estado en `window.State`.
   * @param {string} clave
   * @returns {Promise<boolean>}
   */
  async function activarClave(clave) {
    const c = String(clave || '').trim().toUpperCase();
    if (!c.startsWith('CP-PRO-')) return false;

    const partes = c.split('-');
    if (
      partes.length !== 4 ||
      partes[0] !== 'CP' ||
      partes[1] !== 'PRO' ||
      !/^\d{8}$/.test(partes[2]) ||
      !/^[0-9A-F]{8}$/.test(partes[3])
    ) {
      return false;
    }

    const fecha = partes[2];
    const hashEsperado = await _sha256Hex(SALTO_LICENCIA + fecha);
    if (partes[3] !== hashEsperado.slice(0, 8)) {
      return false;
    }

    const anio = Number(fecha.slice(0, 4));
    const mes = Number(fecha.slice(4, 6));
    const dia = Number(fecha.slice(6, 8));
    const fechaUTC = new Date(Date.UTC(anio, mes - 1, dia));
    if (
      fechaUTC.getUTCFullYear() !== anio ||
      fechaUTC.getUTCMonth() !== mes - 1 ||
      fechaUTC.getUTCDate() !== dia
    ) {
      return false;
    }

    const ahora = new Date();
    const hoy = `${ahora.getFullYear()}${String(ahora.getMonth() + 1).padStart(2, '0')}${String(ahora.getDate()).padStart(2, '0')}`;
    if (fecha <= hoy) {
      return false;
    }

    const expiracionISO = new Date(Date.UTC(anio, mes - 1, dia, 23, 59, 59, 999)).toISOString();

    if (!global.State || typeof global.State.update !== 'function') {
      throw new Error('El gestor de estado no está disponible.');
    }

    await global.State.update((draft) => {
      draft.empresa = draft.empresa || {};
      draft.empresa.licenciaTipo = 'pro';
      draft.empresa.licenciaExpiracion = expiracionISO;
    }, 'licensing-activar');

    return true;
  }

  global.Licensing = {
    validarIntegridad,
    obtenerEstado,
    activarClave
  };
})(window);