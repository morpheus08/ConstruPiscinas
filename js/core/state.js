/**
 * ConstruPiscinas - Gestor de Estado en Memoria y Suscriptores (Patrón IIFE)
 * Coordina el estado JSON con `Store` (IndexedDB / localStorage) sin acoplarse al DOM.
 */
(function (global) {
  'use strict';

  const DEFAULT_STATE = Object.freeze({
    clientes: [],
    presupuestos: [],
    medidas: {
      largo: 8,
      ancho: 4,
      profundidad: 1.5,
      unidad: 'm'
    },
    puenteConstruFactu: {
      ultimoEnvio: null,
      pendientes: []
    }
  });

  // Copia profunda segura para evitar mutaciones accidentales del estado por defecto
  function clonarDefecto() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  let estadoActual = clonarDefecto();
  const listeners = new Set();

  // Notifica a los suscriptores registrados cuando cambia el estado
  function notificar(motivo) {
    const snapshot = getState();
    listeners.forEach((fn) => {
      try {
        fn(snapshot, motivo);
      } catch (err) {
        console.error('[State] Error en listener:', err);
      }
    });
  }

  // Devuelve una referencia directa al estado en memoria (uso interno/lectura rápida)
  function getState() {
    return estadoActual;
  }

  // Carga el estado persistido desde `Store.loadState()` y lo fusiona con los valores por defecto
  async function init() {
    const base = clonarDefecto();
    if (!global.Store || typeof global.Store.loadState !== 'function') {
      estadoActual = base;
      notificar('init-sin-store');
      return estadoActual;
    }

    const guardado = await global.Store.loadState();
    if (guardado && typeof guardado === 'object') {
      estadoActual = {
        ...base,
        ...guardado,
        medidas: {
          ...base.medidas,
          ...(guardado.medidas && typeof guardado.medidas === 'object' ? guardado.medidas : {})
        },
        puenteConstruFactu: {
          ...base.puenteConstruFactu,
          ...(guardado.puenteConstruFactu && typeof guardado.puenteConstruFactu === 'object'
            ? guardado.puenteConstruFactu
            : {})
        }
      };
    } else {
      estadoActual = base;
    }

    notificar('init');
    return estadoActual;
  }

  // Actualiza el estado mediante una función transformadora y persiste en `Store`
  async function update(updater, motivo = 'update') {
    if (typeof updater !== 'function') {
      throw new Error('State.update requiere una función.');
    }

    const borrador = JSON.parse(JSON.stringify(estadoActual));
    const resultado = await updater(borrador);
    estadoActual = resultado && typeof resultado === 'object' ? resultado : borrador;

    if (global.Store && typeof global.Store.saveState === 'function') {
      await global.Store.saveState(estadoActual);
    }

    notificar(motivo);
    return estadoActual;
  }

  // Reemplaza el estado completo y lo guarda en `Store`
  async function setState(nuevoEstado, motivo = 'setState') {
    if (!nuevoEstado || typeof nuevoEstado !== 'object') {
      throw new Error('State.setState requiere un objeto.');
    }

    const base = clonarDefecto();
    estadoActual = {
      ...base,
      ...nuevoEstado,
      medidas: {
        ...base.medidas,
        ...(nuevoEstado.medidas && typeof nuevoEstado.medidas === 'object' ? nuevoEstado.medidas : {})
      }
    };

    if (global.Store && typeof global.Store.saveState === 'function') {
      await global.Store.saveState(estadoActual);
    }

    notificar(motivo);
    return estadoActual;
  }

  // Suscribe una función a los cambios de estado; devuelve función para cancelar suscripción
  function subscribe(fn) {
    if (typeof fn !== 'function') {
      return () => {};
    }
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  global.State = {
    init,
    getState,
    setState,
    update,
    subscribe
  };

})(window);