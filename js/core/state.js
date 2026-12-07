/**
 * ConstruPiscinas - Gestor de Estado en Memoria y Suscriptores (Patrón IIFE)
 * Coordina el estado JSON con `Store` (IndexedDB / localStorage) sin acoplarse al DOM.
 */
(function (global) {
  'use strict';

  const FORMAS_VALIDAS = Object.freeze(['rectangular', 'L', 'rinon']);
  const TERMINACIONES_VALIDAS = Object.freeze(['gresite', 'lamina-armada', 'microcemento', 'porcelanico']);

  const DEFAULT_STATE = Object.freeze({
    cliente: {
      nombre: '',
      telefono: ''
    },
    clientes: [],
    presupuestos: [],
    forma: 'rectangular',
    terminaciones: 'gresite',
    notas: '',
    medidas: {
      largo: 8,
      ancho: 4,
      profundidadMin: 1.2,
      profundidadMax: 1.8,
      lExtraLargo: 2,
      lExtraAncho: 1.5,
      playaLargo: 3,
      playaAncho: 1.5,
      unidad: 'm'
    },
    extras: {
      playa: false,
      escalera: false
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

  // Normaliza y fusiona un objeto parcial con DEFAULT_STATE para garantizar integridad del modelo
  function normalizarEstado(raw) {
    const base = clonarDefecto();
    if (!raw || typeof raw !== 'object') {
      return base;
    }

    const clienteRaw = raw.cliente && typeof raw.cliente === 'object' ? raw.cliente : {};
    const medidasRaw = raw.medidas && typeof raw.medidas === 'object' ? raw.medidas : {};
    const extrasRaw = raw.extras && typeof raw.extras === 'object' ? raw.extras : {};
    const puenteRaw = raw.puenteConstruFactu && typeof raw.puenteConstruFactu === 'object'
      ? raw.puenteConstruFactu
      : {};

    const formaCandidata = typeof raw.forma === 'string' ? raw.forma : base.forma;
    const formaNormalizada = FORMAS_VALIDAS.includes(formaCandidata)
      ? formaCandidata
      : base.forma;

    const termCandidata = typeof raw.terminaciones === 'string' ? raw.terminaciones : base.terminaciones;
    const termNormalizada = TERMINACIONES_VALIDAS.includes(termCandidata)
      ? termCandidata
      : base.terminaciones;

    return {
      ...base,
      ...raw,
      cliente: {
        nombre: typeof clienteRaw.nombre === 'string' ? clienteRaw.nombre : base.cliente.nombre,
        telefono: typeof clienteRaw.telefono === 'string' ? clienteRaw.telefono : base.cliente.telefono
      },
      clientes: Array.isArray(raw.clientes) ? raw.clientes : base.clientes,
      presupuestos: Array.isArray(raw.presupuestos) ? raw.presupuestos : base.presupuestos,
      forma: formaNormalizada,
      terminaciones: termNormalizada,
      notas: typeof raw.notas === 'string' ? raw.notas : base.notas,
      medidas: {
        ...base.medidas,
        ...medidasRaw
      },
      extras: {
        playa: Boolean(extrasRaw.playa),
        escalera: Boolean(extrasRaw.escalera)
      },
      puenteConstruFactu: {
        ...base.puenteConstruFactu,
        ...puenteRaw
      }
    };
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

  // Devuelve la referencia actual del estado en memoria
  function getState() {
    return estadoActual;
  }

  // Carga el estado persistido desde `Store.loadState()` y lo normaliza
  async function init() {
    if (!global.Store || typeof global.Store.loadState !== 'function') {
      estadoActual = clonarDefecto();
      notificar('init-sin-store');
      return estadoActual;
    }

    const guardado = await global.Store.loadState();
    estadoActual = normalizarEstado(guardado);

    notificar('init');
    return estadoActual;
  }

  // Actualiza el estado mediante una función transformadora y persiste en `Store`
  async function update(updater, motivo = 'update') {
    if (typeof updater !== 'function') {
      throw new Error('State.update requiere una función.');
    }

    const borrador = normalizarEstado(estadoActual);
    const resultado = await updater(borrador);
    estadoActual = normalizarEstado(resultado && typeof resultado === 'object' ? resultado : borrador);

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

    estadoActual = normalizarEstado(nuevoEstado);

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