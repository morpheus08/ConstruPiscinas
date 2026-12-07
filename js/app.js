/**
 * ConstruPiscinas - Controlador Principal SPA + Plano SVG en Tiempo Real (Patrón IIFE)
 * Arquitectura con Dashboard, Mis Piscinas, Editor SVG, Clientes y Ajustes (view-config).
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const VISTAS_IDS = [
    'view-login',
    'view-dashboard',
    'view-piscinas',
    'view-editor',
    'view-clientes',
    'view-cliente-form',
    'view-config'
  ];

  let piscinaActivaId = null;

  const dom = {
    viewLogin: null,
    viewDashboard: null,
    viewPiscinas: null,
    viewEditor: null,
    viewClientes: null,
    viewClienteForm: null,
    viewConfig: null,

    tabBtnLogin: null,
    tabBtnRegistro: null,
    formLoginPane: null,
    formRegistroPane: null,
    formRecuperarPane: null,
    loginMensaje: null,
    loginLicenciaStatus: null,

    loginUser: null,
    loginPass: null,
    btnTogglePin: null,
    btnIniciarSesion: null,

    regEmpresa: null,
    regNif: null,
    regEmail: null,
    regPass: null,
    btnRegistrarCuenta: null,

    recEmail: null,
    recClave: null,
    recPin: null,
    btnEnviarRecuperacion: null,

    dashboardLicenciaInfo: null,
    btnDashboardCerrarSesion: null,
    cardIrClientes: null,
    cardIrPiscinas: null,
    cardIrConfig: null,
    dashContadorClientes: null,
    dashContadorPiscinas: null,

    btnPiscinasVolverDashboard: null,
    btnNuevaPiscina: null,
    listaPiscinas: null,

    btnEditorVolver: null,
    editorPiscinaTitulo: null,
    btnCerrarSesion: null,
    btnIrClientes: null,
    menuContadorClientes: null,
    menuLicenciaInfo: null,

    tabButtons: [],
    tabPanels: [],

    inputClienteNombre: null,
    inputClienteTelefono: null,
    selectForma: null,
    inputLargo: null,
    inputAncho: null,
    inputProfundidadMin: null,
    inputProfundidadMax: null,
    grupoFormaL: null,
    inputLExtraLargo: null,
    inputLExtraAncho: null,
    togglePlaya: null,
    grupoPlaya: null,
    inputPlayaLargo: null,
    inputPlayaAncho: null,
    toggleEscalera: null,
    selectTerminaciones: null,
    textareaNotas: null,

    svgPlano: null,
    etiquetaFormaPlano: null,
    metricaSuperficie: null,
    metricaVolumen: null,
    metricaProfundidad: null,

    btnClientesVolverDashboard: null,
    btnNuevoCliente: null,
    buscarCliente: null,
    listaClientes: null,

    btnClienteFormVolver: null,
    tituloFormCliente: null,
    cliId: null,
    cliNombre: null,
    cliNif: null,
    cliDireccion: null,
    cliCp: null,
    cliPoblacion: null,
    cliTelefono: null,
    cliMovil: null,
    cliEmail: null,
    cliObservaciones: null,
    btnGuardarCliente: null,
    btnCancelarCliente: null,
    btnEliminarCliente: null,

    btnConfigVolverDashboard: null,
    cfgTabButtons: [],
    cfgTabPanels: [],
    cfgLogoFile: null,
    cfgLogoPreview: null,
    cfgEmpresaNombre: null,
    cfgEmpresaNif: null,
    cfgEmpresaDireccion: null,
    cfgEmpresaIban: null,
    cfgEmpresaEmail: null,
    btnGuardarConfigEmpresa: null,
    cfgLicenciaStatus: null,
    cfgLicenciaInput: null,
    btnActivarLicencia: null,
    btnDescargarBackup: null,
    cfgRestaurarFile: null
  };

  function escaparHTML(valor) {
    return String(valor || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function crearElSVG(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => {
      el.setAttribute(k, String(v));
    });
    return el;
  }

  function leerNumeroSeguro(input, fallback, min = 0.1) {
    if (!input) return fallback;
    const val = parseFloat(input.value);
    return Number.isFinite(val) && val >= min ? val : fallback;
  }

  function ocultarTodasLasSecciones() {
    VISTAS_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  function mostrarVista(idVista) {
    ocultarTodasLasSecciones();

    const destino = document.getElementById(idVista);
    if (destino) {
      destino.classList.remove('hidden');
    }

    if (idVista === 'view-dashboard') {
      actualizarResumenMenu();
    } else if (idVista === 'view-piscinas') {
      actualizarResumenMenu();
      renderPiscinas();
    } else if (idVista === 'view-clientes') {
      renderClientes();
    } else if (idVista === 'view-editor') {
      actualizarResumenMenu();
      if (global.State && typeof global.State.getState === 'function') {
        sincronizarConfiguracionPiscina(global.State.getState());
      }
    } else if (idVista === 'view-config') {
      cargarVistaConfig();
    }
  }

  function mostrarMensajeLogin(texto, tipo = 'info') {
    if (!dom.loginMensaje) return;
    dom.loginMensaje.textContent = texto;
    dom.loginMensaje.classList.remove(
      'hidden',
      'bg-slate-100', 'text-slate-800', 'border', 'border-slate-200',
      'bg-emerald-50', 'text-emerald-800', 'border-emerald-200',
      'bg-rose-50', 'text-rose-800', 'border-rose-200'
    );

    if (tipo === 'ok') {
      dom.loginMensaje.classList.add('bg-emerald-50', 'text-emerald-800', 'border', 'border-emerald-200');
    } else if (tipo === 'error') {
      dom.loginMensaje.classList.add('bg-rose-50', 'text-rose-800', 'border', 'border-rose-200');
    } else {
      dom.loginMensaje.classList.add('bg-slate-100', 'text-slate-800', 'border', 'border-slate-200');
    }
  }

  function cambiarTabLogin(tab) {
    const esLogin = tab === 'login';
    const esRegistro = tab === 'registro';
    const esRecuperar = tab === 'recuperar';

    if (dom.formLoginPane) dom.formLoginPane.classList.toggle('hidden', !esLogin);
    if (dom.formRegistroPane) dom.formRegistroPane.classList.toggle('hidden', !esRegistro);
    if (dom.formRecuperarPane) dom.formRecuperarPane.classList.toggle('hidden', !esRecuperar);

    if (dom.tabBtnLogin) {
      dom.tabBtnLogin.className = esLogin
        ? 'flex-1 py-2 rounded-lg text-xs font-extrabold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'flex-1 py-2 rounded-lg text-xs font-extrabold text-slate-600 transition cursor-pointer';
    }
    if (dom.tabBtnRegistro) {
      dom.tabBtnRegistro.className = esRegistro
        ? 'flex-1 py-2 rounded-lg text-xs font-extrabold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'flex-1 py-2 rounded-lg text-xs font-extrabold text-slate-600 transition cursor-pointer';
    }

    if (dom.loginMensaje) {
      dom.loginMensaje.classList.add('hidden');
      dom.loginMensaje.textContent = '';
    }
  }

  function alternarVisibilidadPin() {
    if (!dom.loginPass || !dom.btnTogglePin) return;
    const esPassword = dom.loginPass.type === 'password';
    dom.loginPass.type = esPassword ? 'text' : 'password';
    dom.btnTogglePin.setAttribute('aria-pressed', esPassword ? 'true' : 'false');
  }

  async function manejarIniciarSesion() {
    if (!global.Auth) return;
    const usuario = dom.loginUser ? dom.loginUser.value : '';
    const pin = dom.loginPass ? dom.loginPass.value : '';

    const res = await global.Auth.iniciarSesion(usuario, pin);
    if (!res.ok) {
      mostrarMensajeLogin(res.msg || 'No se pudo iniciar sesión.', 'error');
      return;
    }

    if (dom.loginPass) dom.loginPass.value = '';
    if (dom.loginMensaje) dom.loginMensaje.classList.add('hidden');
    mostrarVista('view-dashboard');
  }

  async function manejarRegistrarCuenta() {
    if (!global.Auth) return;

    const emp = dom.regEmpresa ? dom.regEmpresa.value.trim() : '';
    const nif = dom.regNif ? dom.regNif.value.trim().toUpperCase() : '';
    const email = dom.regEmail ? dom.regEmail.value.trim() : '';
    const pin = dom.regPass ? dom.regPass.value : '';

    if (!emp || !email || !pin) {
      mostrarMensajeLogin('Completa empresa, email y PIN para crear la cuenta.', 'error');
      return;
    }

    try {
      const claveRecuperacion = await global.Auth.registrar(emp, nif, email, pin);
      if (dom.regPass) dom.regPass.value = '';
      mostrarMensajeLogin(
        `Cuenta creada. Guarde esta clave de recuperación (solo se muestra ahora): ${claveRecuperacion}`,
        'ok'
      );
      if (dom.loginUser) dom.loginUser.value = email;
    } catch (err) {
      mostrarMensajeLogin(err.message || 'Error al registrar la cuenta.', 'error');
    }
  }

  async function manejarEnviarRecuperacion() {
    if (!global.Auth) return;

    const email = dom.recEmail ? dom.recEmail.value.trim() : '';
    const clave = dom.recClave ? dom.recClave.value.trim() : '';
    const nuevoPin = dom.recPin ? dom.recPin.value : '';

    if (!email || !clave || !nuevoPin) {
      mostrarMensajeLogin('Completa email, clave de recuperación y PIN nuevo.', 'error');
      return;
    }

    try {
      const nuevaClave = await global.Auth.recuperar(email, clave, nuevoPin);
      if (dom.recClave) dom.recClave.value = '';
      if (dom.recPin) dom.recPin.value = '';
      cambiarTabLogin('login');
      if (dom.loginUser) dom.loginUser.value = email;
      mostrarMensajeLogin(
        `PIN actualizado. Nueva clave de recuperación: ${nuevaClave}`,
        'ok'
      );
    } catch (err) {
      mostrarMensajeLogin(err.message || 'No se pudo recuperar el acceso.', 'error');
    }
  }

  function cerrarSesion() {
    if (dom.loginPass) dom.loginPass.value = '';
    const existeCuenta = !!(
      global.Auth &&
      typeof global.Auth.tieneCuenta === 'function' &&
      global.Auth.tieneCuenta()
    );
    cambiarTabLogin(existeCuenta ? 'login' : 'registro');
    mostrarVista('view-login');
  }

  // --- GESTIÓN DE PISCINAS ---

  function crearObjetoPiscinaVacia(indice = 1) {
    return {
      id: 'pisc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      nombre: `Piscina #${indice}`,
      cliente: { nombre: '', telefono: '' },
      forma: 'rectangular',
      medidas: {
        largo: 8,
        ancho: 4,
        profundidadMin: 1.2,
        profundidadMax: 1.8,
        lExtraLargo: 2,
        lExtraAncho: 1.5,
        playaLargo: 3,
        playaAncho: 1.5
      },
      extras: {
        playa: false,
        escalera: false
      },
      terminaciones: 'gresite',
      notas: '',
      updatedAt: Date.now()
    };
  }

  function obtenerPiscinasEstado(estado) {
    return Array.isArray(estado && estado.piscinas) ? estado.piscinas : [];
  }

  function aplicarPiscinaAEstadoDraft(draft, piscina) {
    if (!draft || !piscina) return;
    piscinaActivaId = piscina.id;
    draft.piscinaActualId = piscina.id;
    draft.cliente = {
      nombre: (piscina.cliente && piscina.cliente.nombre) || '',
      telefono: (piscina.cliente && piscina.cliente.telefono) || ''
    };
    draft.forma = piscina.forma || 'rectangular';
    draft.medidas = {
      largo: piscina.medidas && piscina.medidas.largo != null ? piscina.medidas.largo : 8,
      ancho: piscina.medidas && piscina.medidas.ancho != null ? piscina.medidas.ancho : 4,
      profundidadMin: piscina.medidas && piscina.medidas.profundidadMin != null ? piscina.medidas.profundidadMin : 1.2,
      profundidadMax: piscina.medidas && piscina.medidas.profundidadMax != null ? piscina.medidas.profundidadMax : 1.8,
      lExtraLargo: piscina.medidas && piscina.medidas.lExtraLargo != null ? piscina.medidas.lExtraLargo : 2,
      lExtraAncho: piscina.medidas && piscina.medidas.lExtraAncho != null ? piscina.medidas.lExtraAncho : 1.5,
      playaLargo: piscina.medidas && piscina.medidas.playaLargo != null ? piscina.medidas.playaLargo : 3,
      playaAncho: piscina.medidas && piscina.medidas.playaAncho != null ? piscina.medidas.playaAncho : 1.5
    };
    draft.extras = {
      playa: Boolean(piscina.extras && piscina.extras.playa),
      escalera: Boolean(piscina.extras && piscina.extras.escalera)
    };
    draft.terminaciones = piscina.terminaciones || 'gresite';
    draft.notas = piscina.notas || '';
  }

  function guardarCambiosEnPiscinaActivaDraft(draft) {
    if (!draft) return;
    const idActual = piscinaActivaId || draft.piscinaActualId;
    if (!idActual || !Array.isArray(draft.piscinas)) return;

    const idx = draft.piscinas.findIndex((p) => p.id === idActual);
    if (idx === -1) return;

    const actual = draft.piscinas[idx];
    const nombreCliente = (draft.cliente && draft.cliente.nombre && draft.cliente.nombre.trim()) || '';
    const tituloPiscina = nombreCliente
      ? `Piscina — ${nombreCliente}`
      : (actual.nombre || `Piscina #${idx + 1}`);

    draft.piscinas[idx] = {
      ...actual,
      nombre: tituloPiscina,
      cliente: {
        nombre: (draft.cliente && draft.cliente.nombre) || '',
        telefono: (draft.cliente && draft.cliente.telefono) || ''
      },
      forma: draft.forma || 'rectangular',
      medidas: { ...(draft.medidas || {}) },
      extras: { ...(draft.extras || { playa: false, escalera: false }) },
      terminaciones: draft.terminaciones || 'gresite',
      notas: draft.notas || '',
      updatedAt: Date.now()
    };
  }

  async function crearNuevaPiscinaYAbrirEditor() {
    if (!global.State || typeof global.State.update !== 'function') return;

    const estadoPrevio = global.State.getState();
    const piscinasPrevias = obtenerPiscinasEstado(estadoPrevio);
    const nueva = crearObjetoPiscinaVacia(piscinasPrevias.length + 1);

    const nuevoEstado = await global.State.update((draft) => {
      guardarCambiosEnPiscinaActivaDraft(draft);
      draft.piscinas = Array.isArray(draft.piscinas) ? draft.piscinas : [];
      draft.piscinas.unshift(nueva);
      aplicarPiscinaAEstadoDraft(draft, nueva);
    }, 'nueva-piscina');

    if (dom.editorPiscinaTitulo) {
      dom.editorPiscinaTitulo.textContent = nueva.nombre;
    }
    sincronizarConfiguracionPiscina(nuevoEstado);
    mostrarVista('view-editor');
  }

  async function abrirPiscinaEnEditor(piscinaId) {
    if (!global.State || typeof global.State.update !== 'function') return;

    const estadoPrevio = global.State.getState();
    const piscinas = obtenerPiscinasEstado(estadoPrevio);
    const seleccionada = piscinas.find((p) => p.id === piscinaId);
    if (!seleccionada) return;

    const nuevoEstado = await global.State.update((draft) => {
      guardarCambiosEnPiscinaActivaDraft(draft);
      aplicarPiscinaAEstadoDraft(draft, seleccionada);
    }, 'seleccionar-piscina');

    if (dom.editorPiscinaTitulo) {
      dom.editorPiscinaTitulo.textContent = seleccionada.nombre || 'Editor de Piscina';
    }
    sincronizarConfiguracionPiscina(nuevoEstado);
    mostrarVista('view-editor');
  }

  async function volverDesdeEditor() {
    await sincronizarEstadoDesdeUI();
    renderPiscinas();
    mostrarVista('view-piscinas');
  }

  function renderPiscinas() {
    if (!dom.listaPiscinas || !global.State) return;

    const estado = global.State.getState();
    const piscinas = obtenerPiscinasEstado(estado);

    if (piscinas.length === 0) {
      dom.listaPiscinas.innerHTML = `
        <div class="col-span-full bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
          <p class="text-sm font-bold text-slate-700">Todavía no hay piscinas creadas.</p>
          <p class="text-xs text-slate-500">Pulsa "+ Nueva Piscina" para comenzar a diseñar el plano y las medidas.</p>
        </div>
      `;
      return;
    }

    const etiquetasForma = {
      rectangular: 'Rectangular',
      L: 'Forma en L',
      rinon: 'Forma Riñón'
    };

    dom.listaPiscinas.innerHTML = piscinas
      .map((p, i) => {
        const m = p.medidas || {};
        const largo = Number(m.largo) || 8;
        const ancho = Number(m.ancho) || 4;
        const formaTxt = etiquetasForma[p.forma] || 'Rectangular';
        const clienteTxt = (p.cliente && p.cliente.nombre) ? p.cliente.nombre : 'Sin cliente asignado';
        const extrasBadges = [];
        if (p.extras && p.extras.playa) extrasBadges.push('Playa');
        if (p.extras && p.extras.escalera) extrasBadges.push('Escalera');

        return `
          <div data-piscina-id="${escaparHTML(p.id)}" class="piscina-card bg-white hover:border-cyan-500 p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-sm transition flex flex-col justify-between gap-4 cursor-pointer">
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <h3 class="font-extrabold text-base text-slate-900">${escaparHTML(p.nombre || `Piscina #${i + 1}`)}</h3>
                <span class="px-2.5 py-0.5 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 text-[11px] font-bold shrink-0">
                  ${escaparHTML(formaTxt)}
                </span>
              </div>
              <p class="text-xs text-slate-500 truncate">${escaparHTML(clienteTxt)}</p>
            </div>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span class="font-extrabold text-slate-800">${largo.toFixed(1)} × ${ancho.toFixed(1)} m</span>
              <span class="text-cyan-700 font-bold">${extrasBadges.length ? extrasBadges.join(' · ') : 'Vaso estándar'}</span>
            </div>
          </div>
        `;
      })
      .join('');

    dom.listaPiscinas.querySelectorAll('.piscina-card').forEach((card) => {
      card.addEventListener('click', () => {
        abrirPiscinaEnEditor(card.dataset.piscinaId);
      });
    });
  }

  // --- PESTAÑAS Y CONDICIONALES DEL EDITOR DE PISCINAS ---

  function activarPestana(targetId) {
    dom.tabButtons.forEach((btn) => {
      const esActiva = btn.dataset.tabTarget === targetId;
      btn.setAttribute('aria-selected', esActiva ? 'true' : 'false');
      btn.classList.toggle('bg-white', esActiva);
      btn.classList.toggle('text-cyan-700', esActiva);
      btn.classList.toggle('shadow-xs', esActiva);
      btn.classList.toggle('ring-1', esActiva);
      btn.classList.toggle('ring-slate-200/80', esActiva);
      btn.classList.toggle('text-slate-500', !esActiva);
      btn.classList.toggle('hover:text-slate-800', !esActiva);
      btn.classList.toggle('hover:bg-white/70', !esActiva);
    });

    dom.tabPanels.forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== targetId);
    });
  }

  function actualizarVisibilidadCondicional(forma, playaActiva) {
    if (dom.grupoFormaL) {
      dom.grupoFormaL.classList.toggle('hidden', forma !== 'L');
    }
    if (dom.grupoPlaya) {
      dom.grupoPlaya.classList.toggle('hidden', !playaActiva);
    }
  }

  function actualizarMetricas(estado) {
    const m = estado.medidas || {};
    const largo = Number(m.largo) || 8;
    const ancho = Number(m.ancho) || 4;
    const pMin = Number(m.profundidadMin) || 1.2;
    const pMax = Number(m.profundidadMax) || 1.8;
    const profMedia = (pMin + pMax) / 2;

    let superficie = largo * ancho;
    if (estado.forma === 'L') {
      superficie += (Number(m.lExtraLargo) || 0) * (Number(m.lExtraAncho) || 0);
    } else if (estado.forma === 'rinon') {
      superficie = superficie * 0.84;
    }

    if (estado.extras && estado.extras.playa) {
      superficie += (Number(m.playaLargo) || 0) * (Number(m.playaAncho) || 0);
    }

    const volumen = superficie * profMedia;

    if (dom.metricaSuperficie) {
      dom.metricaSuperficie.textContent = `${superficie.toFixed(1).replace('.', ',')} m²`;
    }
    if (dom.metricaVolumen) {
      dom.metricaVolumen.textContent = `${volumen.toFixed(1).replace('.', ',')} m³`;
    }
    if (dom.metricaProfundidad) {
      dom.metricaProfundidad.textContent = `${profMedia.toFixed(2).replace('.', ',')} m`;
    }
    if (dom.etiquetaFormaPlano) {
      const nombresForma = {
        rectangular: 'Rectangular',
        L: 'Forma en L',
        rinon: 'Forma Riñón'
      };
      dom.etiquetaFormaPlano.textContent = nombresForma[estado.forma] || 'Rectangular';
    }
  }

  /**
   * Dibuja la planta 2D de la piscina en `<svg id="plano-piscina" viewBox="0 0 200 200">`:
   * - Rectángulo (`rect`), Forma en L (`path`) o Riñón (`path` con curvas)
   * - Zona de playa con trama (`pattern`) y etiqueta "PLAYA"
   * - Escalera interior con peldaños
   * - Cotas de dimensión (líneas y textos en metros)
   */
  function dibujarPlano(estado) {
    const svg = dom.svgPlano || document.getElementById('plano-piscina');
    if (!svg || !estado) return;

    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    const m = estado.medidas || {};
    const extras = estado.extras || {};
    const forma = estado.forma || 'rectangular';

    const largo = Math.max(1, Number(m.largo) || 8);
    const ancho = Math.max(1, Number(m.ancho) || 4);
    const lExtraLargo = forma === 'L' ? Math.max(0.5, Number(m.lExtraLargo) || 2) : 0;
    const lExtraAncho = forma === 'L' ? Math.max(0.5, Number(m.lExtraAncho) || 1.5) : 0;
    const playaLargo = extras.playa ? Math.max(0.5, Number(m.playaLargo) || 3) : 0;
    const playaAncho = extras.playa ? Math.max(0.5, Number(m.playaAncho) || 1.5) : 0;

    const defs = crearElSVG('defs');
    const gradAgua = crearElSVG('linearGradient', { id: 'grad-agua', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    gradAgua.appendChild(crearElSVG('stop', { offset: '0%', 'stop-color': '#38bdf8' }));
    gradAgua.appendChild(crearElSVG('stop', { offset: '100%', 'stop-color': '#0284c7' }));
    defs.appendChild(gradAgua);

    const gridPattern = crearElSVG('pattern', { id: 'grid-plano', width: '10', height: '10', patternUnits: 'userSpaceOnUse' });
    gridPattern.appendChild(crearElSVG('path', {
      d: 'M 10 0 L 0 0 0 10',
      fill: 'none',
      stroke: '#e2e8f0',
      'stroke-width': '0.6'
    }));
    defs.appendChild(gridPattern);

    const playaPattern = crearElSVG('pattern', {
      id: 'trama-playa',
      width: '6',
      height: '6',
      patternUnits: 'userSpaceOnUse',
      patternTransform: 'rotate(45)'
    });
    playaPattern.appendChild(crearElSVG('rect', { width: '6', height: '6', fill: '#bae6fd', 'fill-opacity': '0.65' }));
    playaPattern.appendChild(crearElSVG('line', {
      x1: '0',
      y1: '0',
      x2: '0',
      y2: '6',
      stroke: '#0284c7',
      'stroke-width': '1.2',
      'stroke-opacity': '0.55'
    }));
    defs.appendChild(playaPattern);
    svg.appendChild(defs);

    svg.appendChild(crearElSVG('rect', { x: 0, y: 0, width: 200, height: 200, fill: 'url(#grid-plano)' }));

    const anchoTotalM = ancho + (extras.playa ? playaAncho : 0);
    const largoTotalM = largo + (forma === 'L' ? lExtraLargo : 0);
    const margen = 30;
    const escala = Math.min((200 - margen * 2) / anchoTotalM, (200 - margen * 2) / largoTotalM);

    const wPx = ancho * escala;
    const hPx = largo * escala;
    const playaWPx = extras.playa ? playaAncho * escala : 0;
    const playaHPx = extras.playa ? Math.min(playaLargo * escala, hPx) : 0;
    const lExtWPx = forma === 'L' ? Math.min(lExtraAncho * escala, wPx) : 0;
    const lExtHPx = forma === 'L' ? lExtraLargo * escala : 0;

    const totalWPx = wPx + playaWPx;
    const totalHPx = hPx + lExtHPx;
    const originX = (200 - totalWPx) / 2;
    const originY = (200 - totalHPx) / 2;

    const poolX = originX + playaWPx;
    const poolY = originY;

    const grupoVaso = crearElSVG('g');

    if (forma === 'rectangular') {
      grupoVaso.appendChild(crearElSVG('rect', {
        x: poolX,
        y: poolY,
        width: wPx,
        height: hPx,
        rx: 4,
        fill: 'url(#grad-agua)',
        stroke: '#0f172a',
        'stroke-width': '2'
      }));
    } else if (forma === 'L') {
      const x0 = poolX;
      const y0 = poolY;
      const x1 = poolX + wPx;
      const y1 = poolY + hPx;
      const xL = poolX + lExtWPx;
      const yL = poolY + hPx + lExtHPx;

      const dL = [
        `M ${x0} ${y0}`,
        `L ${x1} ${y0}`,
        `L ${x1} ${y1}`,
        `L ${xL} ${y1}`,
        `L ${xL} ${yL}`,
        `L ${x0} ${yL}`,
        'Z'
      ].join(' ');

      grupoVaso.appendChild(crearElSVG('path', {
        d: dL,
        'stroke-linejoin': 'round',
        fill: 'url(#grad-agua)',
        stroke: '#0f172a',
        'stroke-width': '2'
      }));
    } else if (forma === 'rinon') {
      const x = poolX;
      const y = poolY;
      const w = wPx;
      const h = hPx;

      const dRinon = [
        `M ${x + w * 0.25} ${y + h * 0.04}`,
        `C ${x + w * 0.72} ${y - h * 0.04}, ${x + w * 1.05} ${y + h * 0.16}, ${x + w * 0.96} ${y + h * 0.44}`,
        `C ${x + w * 0.90} ${y + h * 0.62}, ${x + w * 1.04} ${y + h * 0.84}, ${x + w * 0.76} ${y + h * 0.96}`,
        `C ${x + w * 0.46} ${y + h * 1.05}, ${x + w * 0.04} ${y + h * 0.92}, ${x + w * 0.06} ${y + h * 0.68}`,
        `C ${x + w * 0.08} ${y + h * 0.52}, ${x + w * 0.18} ${y + h * 0.44}, ${x + w * 0.10} ${y + h * 0.28}`,
        `C ${x + w * 0.02} ${y + h * 0.13}, ${x + w * 0.08} ${y + h * 0.07}, ${x + w * 0.25} ${y + h * 0.04}`,
        'Z'
      ].join(' ');

      grupoVaso.appendChild(crearElSVG('path', {
        d: dRinon,
        fill: 'url(#grad-agua)',
        stroke: '#0f172a',
        'stroke-width': '2'
      }));
    }

    if (extras.playa) {
      const playaY = poolY + (hPx - playaHPx) / 2;
      grupoVaso.appendChild(crearElSVG('rect', {
        x: originX,
        y: playaY,
        width: playaWPx + 1.5,
        height: playaHPx,
        rx: 3,
        fill: 'url(#trama-playa)',
        stroke: '#0369a1',
        'stroke-width': '1.4',
        'stroke-dasharray': '3 2'
      }));

      if (playaWPx >= 14 && playaHPx >= 14) {
        const txtPlaya = crearElSVG('text', {
          x: originX + playaWPx / 2,
          y: playaY + playaHPx / 2 + 2.5,
          'text-anchor': 'middle',
          fill: '#0c4a6e',
          'font-size': '6.5',
          'font-weight': '700'
        });
        txtPlaya.textContent = 'PLAYA';
        grupoVaso.appendChild(txtPlaya);
      }
    }

    if (extras.escalera) {
      const escW = Math.min(16, wPx * 0.34);
      const escH = Math.min(18, hPx * 0.26);
      const escX = forma === 'rinon' ? poolX + wPx * 0.62 : poolX + wPx - escW - 2;
      const escY = forma === 'rinon' ? poolY + hPx * 0.14 : poolY + 2;

      const grupoEsc = crearElSVG('g');
      grupoEsc.appendChild(crearElSVG('rect', {
        x: escX,
        y: escY,
        width: escW,
        height: escH,
        rx: 1.5,
        fill: '#e0f2fe',
        'fill-opacity': '0.92',
        stroke: '#0f172a',
        'stroke-width': '1'
      }));

      for (let i = 1; i <= 3; i++) {
        const stepY = escY + (escH / 4) * i;
        grupoEsc.appendChild(crearElSVG('line', {
          x1: escX + 1.5,
          y1: stepY,
          x2: escX + escW - 1.5,
          y2: stepY,
          stroke: '#0369a1',
          'stroke-width': '1'
        }));
      }
      grupoVaso.appendChild(grupoEsc);
    }

    svg.appendChild(grupoVaso);

    const cotaY = originY - 8;
    svg.appendChild(crearElSVG('line', { x1: poolX, y1: cotaY, x2: poolX + wPx, y2: cotaY, stroke: '#475569', 'stroke-width': '0.9' }));
    svg.appendChild(crearElSVG('line', { x1: poolX, y1: cotaY - 2.5, x2: poolX, y2: cotaY + 2.5, stroke: '#475569', 'stroke-width': '0.9' }));
    svg.appendChild(crearElSVG('line', { x1: poolX + wPx, y1: cotaY - 2.5, x2: poolX + wPx, y2: cotaY + 2.5, stroke: '#475569', 'stroke-width': '0.9' }));

    const txtAncho = crearElSVG('text', {
      x: poolX + wPx / 2,
      y: cotaY - 3,
      'text-anchor': 'middle',
      fill: '#1e293b',
      'font-size': '8',
      'font-weight': '700'
    });
    txtAncho.textContent = `${ancho.toFixed(1)} m`;
    svg.appendChild(txtAncho);

    const cotaX = poolX + wPx + 8;
    svg.appendChild(crearElSVG('line', { x1: cotaX, y1: poolY, x2: cotaX, y2: poolY + hPx, stroke: '#475569', 'stroke-width': '0.9' }));
    svg.appendChild(crearElSVG('line', { x1: cotaX - 2.5, y1: poolY, x2: cotaX + 2.5, y2: poolY, stroke: '#475569', 'stroke-width': '0.9' }));
    svg.appendChild(crearElSVG('line', { x1: cotaX - 2.5, y1: poolY + hPx, x2: cotaX + 2.5, y2: poolY + hPx, stroke: '#475569', 'stroke-width': '0.9' }));

    const txtLargo = crearElSVG('text', {
      x: cotaX + 4,
      y: poolY + hPx / 2 + 3,
      'text-anchor': 'start',
      fill: '#1e293b',
      'font-size': '8',
      'font-weight': '700'
    });
    txtLargo.textContent = `${largo.toFixed(1)} m`;
    svg.appendChild(txtLargo);
  }

  function sincronizarConfiguracionPiscina(estado) {
    if (!estado || typeof estado !== 'object') return;

    const cliente = estado.cliente || {};
    const m = estado.medidas || {};
    const extras = estado.extras || {};

    if (dom.inputClienteNombre) dom.inputClienteNombre.value = cliente.nombre || '';
    if (dom.inputClienteTelefono) dom.inputClienteTelefono.value = cliente.telefono || '';

    if (dom.selectForma) dom.selectForma.value = estado.forma || 'rectangular';
    if (dom.inputLargo) dom.inputLargo.value = m.largo ?? 8;
    if (dom.inputAncho) dom.inputAncho.value = m.ancho ?? 4;
    if (dom.inputProfundidadMin) dom.inputProfundidadMin.value = m.profundidadMin ?? 1.2;
    if (dom.inputProfundidadMax) dom.inputProfundidadMax.value = m.profundidadMax ?? 1.8;
    if (dom.inputLExtraLargo) dom.inputLExtraLargo.value = m.lExtraLargo ?? 2;
    if (dom.inputLExtraAncho) dom.inputLExtraAncho.value = m.lExtraAncho ?? 1.5;

    if (dom.togglePlaya) dom.togglePlaya.checked = Boolean(extras.playa);
    if (dom.inputPlayaLargo) dom.inputPlayaLargo.value = m.playaLargo ?? 3;
    if (dom.inputPlayaAncho) dom.inputPlayaAncho.value = m.playaAncho ?? 1.5;
    if (dom.toggleEscalera) dom.toggleEscalera.checked = Boolean(extras.escalera);

    if (dom.selectTerminaciones) dom.selectTerminaciones.value = estado.terminaciones || 'gresite';
    if (dom.textareaNotas) dom.textareaNotas.value = estado.notas || '';

    if (dom.editorPiscinaTitulo) {
      const piscinas = obtenerPiscinasEstado(estado);
      const actual = piscinas.find((p) => p.id === (piscinaActivaId || estado.piscinaActualId));
      dom.editorPiscinaTitulo.textContent = actual && actual.nombre ? actual.nombre : 'Editor de Piscina';
    }

    actualizarVisibilidadCondicional(estado.forma || 'rectangular', Boolean(extras.playa));
    actualizarMetricas(estado);
    dibujarPlano(estado);
  }

  async function sincronizarEstadoDesdeUI() {
    if (!global.State || typeof global.State.update !== 'function') return;

    const actual = global.State.getState();
    const forma = dom.selectForma ? dom.selectForma.value : (actual.forma || 'rectangular');
    const playaActiva = Boolean(dom.togglePlaya && dom.togglePlaya.checked);

    actualizarVisibilidadCondicional(forma, playaActiva);

    try {
      const nuevoEstado = await global.State.update((draft) => {
        draft.cliente = draft.cliente || { nombre: '', telefono: '' };
        draft.medidas = draft.medidas || {};
        draft.extras = draft.extras || { playa: false, escalera: false };

        draft.cliente.nombre = dom.inputClienteNombre ? dom.inputClienteNombre.value : '';
        draft.cliente.telefono = dom.inputClienteTelefono ? dom.inputClienteTelefono.value : '';

        draft.forma = forma;
        draft.medidas.largo = leerNumeroSeguro(dom.inputLargo, draft.medidas.largo ?? 8, 0.5);
        draft.medidas.ancho = leerNumeroSeguro(dom.inputAncho, draft.medidas.ancho ?? 4, 0.5);
        draft.medidas.profundidadMin = leerNumeroSeguro(dom.inputProfundidadMin, draft.medidas.profundidadMin ?? 1.2, 0.2);
        draft.medidas.profundidadMax = leerNumeroSeguro(dom.inputProfundidadMax, draft.medidas.profundidadMax ?? 1.8, 0.2);
        draft.medidas.lExtraLargo = leerNumeroSeguro(dom.inputLExtraLargo, draft.medidas.lExtraLargo ?? 2, 0.5);
        draft.medidas.lExtraAncho = leerNumeroSeguro(dom.inputLExtraAncho, draft.medidas.lExtraAncho ?? 1.5, 0.5);
        draft.medidas.playaLargo = leerNumeroSeguro(dom.inputPlayaLargo, draft.medidas.playaLargo ?? 3, 0.5);
        draft.medidas.playaAncho = leerNumeroSeguro(dom.inputPlayaAncho, draft.medidas.playaAncho ?? 1.5, 0.5);

        draft.extras.playa = playaActiva;
        draft.extras.escalera = Boolean(dom.toggleEscalera && dom.toggleEscalera.checked);

        draft.terminaciones = dom.selectTerminaciones ? dom.selectTerminaciones.value : (draft.terminaciones || 'gresite');
        draft.notas = dom.textareaNotas ? dom.textareaNotas.value : (draft.notas || '');

        guardarCambiosEnPiscinaActivaDraft(draft);
      }, 'ui-piscina-change');

      actualizarMetricas(nuevoEstado);
      dibujarPlano(nuevoEstado);
    } catch (err) {
      console.error('[App] Error actualizando estado desde UI:', err);
    }
  }

  function actualizarResumenMenu() {
    const estado = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : {};
    const clientes = Array.isArray(estado.clientes) ? estado.clientes : [];
    const piscinas = obtenerPiscinasEstado(estado);

    if (dom.menuContadorClientes) {
      dom.menuContadorClientes.textContent = String(clientes.length);
    }
    if (dom.dashContadorClientes) {
      dom.dashContadorClientes.textContent = String(clientes.length);
    }
    if (dom.dashContadorPiscinas) {
      dom.dashContadorPiscinas.textContent = String(piscinas.length);
    }

    if (global.Licensing && typeof global.Licensing.obtenerEstado === 'function') {
      const lic = global.Licensing.obtenerEstado();
      const textoLic = `${lic.texto} · ${lic.desc}`;
      if (dom.dashboardLicenciaInfo) {
        dom.dashboardLicenciaInfo.textContent = textoLic;
      }
      if (dom.menuLicenciaInfo) {
        dom.menuLicenciaInfo.textContent = textoLic;
      }
      if (dom.cfgLicenciaStatus) {
        dom.cfgLicenciaStatus.textContent = `${lic.texto} — ${lic.desc}`;
      }
      if (dom.loginLicenciaStatus) {
        dom.loginLicenciaStatus.textContent = `${lic.texto} — ${lic.desc}`;
      }
    }
  }

  // --- CONFIGURACIÓN / AJUSTES (view-config) ---

  function activarPestanaConfig(targetId) {
    dom.cfgTabButtons.forEach((btn) => {
      const esActiva = btn.dataset.cfgTabTarget === targetId;
      btn.setAttribute('aria-selected', esActiva ? 'true' : 'false');
      btn.classList.toggle('bg-white', esActiva);
      btn.classList.toggle('text-cyan-700', esActiva);
      btn.classList.toggle('shadow-xs', esActiva);
      btn.classList.toggle('ring-1', esActiva);
      btn.classList.toggle('ring-slate-200/80', esActiva);
      btn.classList.toggle('text-slate-500', !esActiva);
      btn.classList.toggle('hover:text-slate-800', !esActiva);
      btn.classList.toggle('hover:bg-white/70', !esActiva);
    });

    dom.cfgTabPanels.forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== targetId);
    });
  }

  function renderPreviewLogoConfig(logoDataUrl) {
    if (!dom.cfgLogoPreview) return;
    if (logoDataUrl) {
      dom.cfgLogoPreview.innerHTML = `<img src="${escaparHTML(logoDataUrl)}" alt="Logotipo de empresa" class="w-full h-full object-contain p-1">`;
    } else {
      dom.cfgLogoPreview.textContent = 'Sin logo';
    }
  }

  function cargarVistaConfig() {
    const estado = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : {};
    const empresa = estado.empresa || {};

    if (dom.cfgEmpresaNombre) dom.cfgEmpresaNombre.value = empresa.nombre || '';
    if (dom.cfgEmpresaNif) dom.cfgEmpresaNif.value = empresa.nif || '';
    if (dom.cfgEmpresaDireccion) dom.cfgEmpresaDireccion.value = empresa.direccion || '';
    if (dom.cfgEmpresaIban) dom.cfgEmpresaIban.value = empresa.iban || '';
    if (dom.cfgEmpresaEmail) dom.cfgEmpresaEmail.value = empresa.email || '';

    renderPreviewLogoConfig(empresa.logo || '');
    actualizarResumenMenu();
  }

  function manejarCambioLogoConfig() {
    if (!dom.cfgLogoFile || !dom.cfgLogoFile.files || !dom.cfgLogoFile.files[0]) return;
    const archivo = dom.cfgLogoFile.files[0];
    const reader = new FileReader();
    reader.onload = async function (e) {
      const dataUrl = e.target.result;
      renderPreviewLogoConfig(dataUrl);
      if (global.State && typeof global.State.update === 'function') {
        await global.State.update((draft) => {
          draft.empresa = draft.empresa || {};
          draft.empresa.logo = dataUrl;
        }, 'config-logo-empresa');
      }
    };
    reader.readAsDataURL(archivo);
  }
  function actualizarMarcaLogin() {
    const contenedor = document.getElementById('login-brand-empresa');
    if (!contenedor) return;

    const estado = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : {};
    const empresa = (estado && estado.empresa) || {};
    const logo = typeof empresa.logo === 'string' ? empresa.logo.trim() : '';
    const nombre = typeof empresa.nombre === 'string' ? empresa.nombre.trim() : '';

    contenedor.innerHTML = '';

    if (logo && (logo.startsWith('data:image/') || logo.startsWith('http') || logo.startsWith('./') || logo.startsWith('/'))) {
      const img = document.createElement('img');
      img.src = logo;
      img.alt = nombre ? `Logo de ${nombre}` : 'Logo de empresa';
      img.style.maxHeight = '80px';
      img.className = 'w-auto max-w-[240px] object-contain mx-auto';
      contenedor.appendChild(img);
      return;
    }

    const h1 = document.createElement('h1');
    h1.className = 'text-3xl font-extrabold tracking-tight text-slate-900';
    h1.textContent = nombre || 'ConstruPiscinas';
    contenedor.appendChild(h1);
  }

  async function guardarConfigEmpresa() {
    if (!global.State || typeof global.State.update !== 'function') return;

    await global.State.update((draft) => {
      draft.empresa = draft.empresa || {};
      draft.empresa.nombre = dom.cfgEmpresaNombre ? dom.cfgEmpresaNombre.value.trim() : '';
      draft.empresa.nif = dom.cfgEmpresaNif ? dom.cfgEmpresaNif.value.trim().toUpperCase() : '';
      draft.empresa.direccion = dom.cfgEmpresaDireccion ? dom.cfgEmpresaDireccion.value.trim() : '';
      draft.empresa.iban = dom.cfgEmpresaIban ? dom.cfgEmpresaIban.value.trim().toUpperCase() : '';
      draft.empresa.email = dom.cfgEmpresaEmail ? dom.cfgEmpresaEmail.value.trim() : '';
    }, 'guardar-config-empresa');

    actualizarMarcaLogin();
    global.alert('Datos de empresa guardados correctamente.');
  }
  // Al final de inicializarApp() tras State.init():
  // actualizarMarcaLogin();
  async function manejarActivarLicencia() {
    const clave = dom.cfgLicenciaInput ? dom.cfgLicenciaInput.value.trim() : '';
    if (!clave) {
      global.alert('Introduce un código de licencia PRO.');
      return;
    }

    if (!global.Licensing || typeof global.Licensing.activarClave !== 'function') {
      global.alert('El módulo de licencias no está disponible.');
      return;
    }

    const ok = await global.Licensing.activarClave(clave);
    if (ok) {
      if (dom.cfgLicenciaInput) dom.cfgLicenciaInput.value = '';
      actualizarResumenMenu();
      global.alert('¡Licencia PRO activada correctamente!');
    } else {
      global.alert('La clave introducida no es válida.');
    }
  }

  function descargarCopiaSeguridadJSON() {
    if (!global.State || typeof global.State.getState !== 'function') return;
    const jsonStr = JSON.stringify(global.State.getState(), null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const fecha = new Date().toISOString().split('T')[0];

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `ConstruPiscinas_Backup_${fecha}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  }

  function restaurarCopiaSeguridadJSON() {
    if (!dom.cfgRestaurarFile || !dom.cfgRestaurarFile.files || !dom.cfgRestaurarFile.files[0]) return;
    const archivo = dom.cfgRestaurarFile.files[0];

    if (!global.confirm('Restaurar esta copia sobrescribirá los datos actuales de la aplicación. ¿Deseas continuar?')) {
      dom.cfgRestaurarFile.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async function (e) {
      try {
        const datos = JSON.parse(e.target.result);
        if (!datos || typeof datos !== 'object') {
          throw new Error('Formato inválido');
        }

        if (global.State && typeof global.State.update === 'function') {
          await global.State.update((draft) => {
            Object.keys(draft).forEach((k) => {
              delete draft[k];
            });
            Object.assign(draft, datos);
          }, 'restaurar-backup-json');
        }

        piscinaActivaId = datos.piscinaActualId || null;
        cargarVistaConfig();
        actualizarResumenMenu();
        global.alert('Copia de seguridad restaurada correctamente.');
      } catch (err) {
        global.alert('El archivo seleccionado no es una copia de seguridad JSON válida.');
      } finally {
        dom.cfgRestaurarFile.value = '';
      }
    };
    reader.readAsText(archivo);
  }

  // --- CLIENTES ---

  function renderClientes() {
    if (!dom.listaClientes || !global.State) return;

    const estado = global.State.getState();
    const clientes = Array.isArray(estado.clientes) ? estado.clientes : [];
    const filtro = (dom.buscarCliente ? dom.buscarCliente.value : '').trim().toLowerCase();

    const filtrados = clientes.filter((c) => {
      if (!filtro) return true;
      const texto = [c.nombre, c.nif, c.poblacion, c.telefono, c.movil, c.email]
        .join(' ')
        .toLowerCase();
      return texto.includes(filtro);
    });

    if (filtrados.length === 0) {
      dom.listaClientes.innerHTML =
        '<div class="bg-white p-5 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No hay clientes registrados que coincidan con el filtro.</div>';
      return;
    }

    dom.listaClientes.innerHTML = filtrados
      .map((c) => {
        const contacto = c.movil || c.telefono || c.email || '';
        return `
          <div data-cliente-id="${escaparHTML(c.id)}" class="cliente-card bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:border-cyan-500 transition">
            <div class="min-w-0">
              <div class="font-extrabold text-sm text-slate-900 truncate">${escaparHTML(c.nombre)}</div>
              <div class="text-xs text-slate-500 truncate mt-0.5">
                ${c.nif ? `NIF: ${escaparHTML(c.nif)} · ` : ''}${escaparHTML(c.poblacion || c.direccion || '')}
              </div>
              ${contacto ? `<div class="text-xs text-cyan-700 font-semibold mt-0.5">${escaparHTML(contacto)}</div>` : ''}
            </div>
            <span class="text-slate-400 font-bold text-lg shrink-0">›</span>
          </div>
        `;
      })
      .join('');

    dom.listaClientes.querySelectorAll('.cliente-card').forEach((card) => {
      card.addEventListener('click', () => {
        abrirFormCliente(card.dataset.clienteId);
      });
    });
  }

  function abrirFormCliente(clienteId) {
    const estado = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : {};
    const clientes = Array.isArray(estado.clientes) ? estado.clientes : [];
    const existente = clienteId ? clientes.find((c) => c.id === clienteId) : null;

    if (dom.tituloFormCliente) {
      dom.tituloFormCliente.textContent = existente ? 'EDITAR CLIENTE' : 'NUEVO CLIENTE';
    }

    if (dom.cliId) dom.cliId.value = existente ? existente.id : '';
    if (dom.cliNombre) dom.cliNombre.value = existente ? (existente.nombre || '') : '';
    if (dom.cliNif) dom.cliNif.value = existente ? (existente.nif || '') : '';
    if (dom.cliDireccion) dom.cliDireccion.value = existente ? (existente.direccion || '') : '';
    if (dom.cliCp) dom.cliCp.value = existente ? (existente.cp || '') : '';
    if (dom.cliPoblacion) dom.cliPoblacion.value = existente ? (existente.poblacion || '') : '';
    if (dom.cliTelefono) dom.cliTelefono.value = existente ? (existente.telefono || '') : '';
    if (dom.cliMovil) dom.cliMovil.value = existente ? (existente.movil || '') : '';
    if (dom.cliEmail) dom.cliEmail.value = existente ? (existente.email || '') : '';
    if (dom.cliObservaciones) dom.cliObservaciones.value = existente ? (existente.observaciones || '') : '';

    if (dom.btnEliminarCliente) {
      dom.btnEliminarCliente.classList.toggle('hidden', !existente);
    }

    mostrarVista('view-cliente-form');
  }

  async function guardarCliente() {
    if (!global.State || typeof global.State.update !== 'function') return;

    const nombre = dom.cliNombre ? dom.cliNombre.value.trim() : '';
    if (!nombre) {
      global.alert('El nombre o razón social del cliente es obligatorio.');
      return;
    }

    const idExistente = dom.cliId ? dom.cliId.value.trim() : '';
    const datosCliente = {
      id: idExistente || ('cli_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)),
      nombre,
      nif: dom.cliNif ? dom.cliNif.value.trim().toUpperCase() : '',
      direccion: dom.cliDireccion ? dom.cliDireccion.value.trim() : '',
      cp: dom.cliCp ? dom.cliCp.value.trim() : '',
      poblacion: dom.cliPoblacion ? dom.cliPoblacion.value.trim() : '',
      telefono: dom.cliTelefono ? dom.cliTelefono.value.trim() : '',
      movil: dom.cliMovil ? dom.cliMovil.value.trim() : '',
      email: dom.cliEmail ? dom.cliEmail.value.trim() : '',
      observaciones: dom.cliObservaciones ? dom.cliObservaciones.value.trim() : '',
      updatedAt: Date.now()
    };

    await global.State.update((draft) => {
      draft.clientes = Array.isArray(draft.clientes) ? draft.clientes : [];
      const idx = draft.clientes.findIndex((c) => c.id === datosCliente.id);
      if (idx >= 0) {
        draft.clientes[idx] = { ...draft.clientes[idx], ...datosCliente };
      } else {
        draft.clientes.push(datosCliente);
      }
    }, 'guardar-cliente');

    actualizarResumenMenu();
    mostrarVista('view-clientes');
  }

  async function eliminarCliente() {
    if (!global.State || typeof global.State.update !== 'function') return;
    const id = dom.cliId ? dom.cliId.value.trim() : '';
    if (!id) return;

    await global.State.update((draft) => {
      draft.clientes = (Array.isArray(draft.clientes) ? draft.clientes : []).filter((c) => c.id !== id);
    }, 'eliminar-cliente');

    actualizarResumenMenu();
    mostrarVista('view-clientes');
  }

  function cachearDOM() {
    dom.viewLogin = document.getElementById('view-login');
    dom.viewDashboard = document.getElementById('view-dashboard');
    dom.viewPiscinas = document.getElementById('view-piscinas');
    dom.viewEditor = document.getElementById('view-editor');
    dom.viewClientes = document.getElementById('view-clientes');
    dom.viewClienteForm = document.getElementById('view-cliente-form');
    dom.viewConfig = document.getElementById('view-config');

    dom.tabBtnLogin = document.getElementById('tab-btn-login');
    dom.tabBtnRegistro = document.getElementById('tab-btn-registro');
    dom.formLoginPane = document.getElementById('form-login-pane');
    dom.formRegistroPane = document.getElementById('form-registro-pane');
    dom.formRecuperarPane = document.getElementById('form-recuperar-pane');
    dom.loginMensaje = document.getElementById('login-mensaje');
    dom.loginLicenciaStatus = document.getElementById('login-licencia-status');

    dom.loginUser = document.getElementById('login-user');
    dom.loginPass = document.getElementById('login-pass');
    dom.btnTogglePin = document.getElementById('btn-toggle-pin');
    dom.btnIniciarSesion = document.getElementById('btn-iniciar-sesion');

    dom.regEmpresa = document.getElementById('reg-empresa');
    dom.regNif = document.getElementById('reg-nif');
    dom.regEmail = document.getElementById('reg-email');
    dom.regPass = document.getElementById('reg-pass');
    dom.btnRegistrarCuenta = document.getElementById('btn-registrar-cuenta');

    dom.recEmail = document.getElementById('rec-email');
    dom.recClave = document.getElementById('rec-clave');
    dom.recPin = document.getElementById('rec-pin');
    dom.btnEnviarRecuperacion = document.getElementById('btn-enviar-recuperacion');

    dom.dashboardLicenciaInfo = document.getElementById('dashboard-licencia-info');
    dom.btnDashboardCerrarSesion = document.getElementById('btn-dashboard-cerrar-sesion');
    dom.cardIrClientes = document.getElementById('card-ir-clientes');
    dom.cardIrPiscinas = document.getElementById('card-ir-piscinas');
    dom.cardIrConfig = document.getElementById('card-ir-config');
    dom.dashContadorClientes = document.getElementById('dash-contador-clientes');
    dom.dashContadorPiscinas = document.getElementById('dash-contador-piscinas');

    dom.btnPiscinasVolverDashboard = document.getElementById('btn-piscinas-volver-dashboard');
    dom.btnNuevaPiscina = document.getElementById('btn-nueva-piscina');
    dom.listaPiscinas = document.getElementById('lista-piscinas');

    dom.btnEditorVolver = document.getElementById('btn-editor-volver');
    dom.editorPiscinaTitulo = document.getElementById('editor-piscina-titulo');
    dom.btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
    dom.btnIrClientes = document.getElementById('btn-ir-clientes');
    dom.menuContadorClientes = document.getElementById('menu-contador-clientes');
    dom.menuLicenciaInfo = document.getElementById('menu-licencia-info');

    dom.tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
    dom.tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

    dom.inputClienteNombre = document.getElementById('input-cliente-nombre');
    dom.inputClienteTelefono = document.getElementById('input-cliente-telefono');
    dom.selectForma = document.getElementById('select-forma');
    dom.inputLargo = document.getElementById('input-largo');
    dom.inputAncho = document.getElementById('input-ancho');
    dom.inputProfundidadMin = document.getElementById('input-profundidad-min');
    dom.inputProfundidadMax = document.getElementById('input-profundidad-max');
    dom.grupoFormaL = document.getElementById('grupo-forma-L');
    dom.inputLExtraLargo = document.getElementById('input-l-extra-largo');
    dom.inputLExtraAncho = document.getElementById('input-l-extra-ancho');
    dom.togglePlaya = document.getElementById('toggle-playa');
    dom.grupoPlaya = document.getElementById('grupo-playa');
    dom.inputPlayaLargo = document.getElementById('input-playa-largo');
    dom.inputPlayaAncho = document.getElementById('input-playa-ancho');
    dom.toggleEscalera = document.getElementById('toggle-escalera');
    dom.selectTerminaciones = document.getElementById('select-terminaciones');
    dom.textareaNotas = document.getElementById('textarea-notas');

    dom.svgPlano = document.getElementById('plano-piscina');
    dom.etiquetaFormaPlano = document.getElementById('etiqueta-forma-plano');
    dom.metricaSuperficie = document.getElementById('metrica-superficie');
    dom.metricaVolumen = document.getElementById('metrica-volumen');
    dom.metricaProfundidad = document.getElementById('metrica-profundidad');

    dom.btnClientesVolverDashboard = document.getElementById('btn-clientes-volver-dashboard');
    dom.btnNuevoCliente = document.getElementById('btn-nuevo-cliente');
    dom.buscarCliente = document.getElementById('buscar-cliente');
    dom.listaClientes = document.getElementById('lista-clientes');

    dom.btnClienteFormVolver = document.getElementById('btn-cliente-form-volver');
    dom.tituloFormCliente = document.getElementById('titulo-form-cliente');
    dom.cliId = document.getElementById('cli-id');
    dom.cliNombre = document.getElementById('cli-nombre');
    dom.cliNif = document.getElementById('cli-nif');
    dom.cliDireccion = document.getElementById('cli-direccion');
    dom.cliCp = document.getElementById('cli-cp');
    dom.cliPoblacion = document.getElementById('cli-poblacion');
    dom.cliTelefono = document.getElementById('cli-telefono');
    dom.cliMovil = document.getElementById('cli-movil');
    dom.cliEmail = document.getElementById('cli-email');
    dom.cliObservaciones = document.getElementById('cli-observaciones');
    dom.btnGuardarCliente = document.getElementById('btn-guardar-cliente');
    dom.btnCancelarCliente = document.getElementById('btn-cancelar-cliente');
    dom.btnEliminarCliente = document.getElementById('btn-eliminar-cliente');

    dom.btnConfigVolverDashboard = document.getElementById('btn-config-volver-dashboard');
    dom.cfgTabButtons = Array.from(document.querySelectorAll('.cfg-tab-btn'));
    dom.cfgTabPanels = Array.from(document.querySelectorAll('.cfg-tab-panel'));
    dom.cfgLogoFile = document.getElementById('cfg-logo-file');
    dom.cfgLogoPreview = document.getElementById('cfg-logo-preview');
    dom.cfgEmpresaNombre = document.getElementById('cfg-empresa-nombre');
    dom.cfgEmpresaNif = document.getElementById('cfg-empresa-nif');
    dom.cfgEmpresaDireccion = document.getElementById('cfg-empresa-direccion');
    dom.cfgEmpresaIban = document.getElementById('cfg-empresa-iban');
    dom.cfgEmpresaEmail = document.getElementById('cfg-empresa-email');
    dom.btnGuardarConfigEmpresa = document.getElementById('btn-guardar-config-empresa');
    dom.cfgLicenciaStatus = document.getElementById('cfg-licencia-status');
    dom.cfgLicenciaInput = document.getElementById('cfg-licencia-input');
    dom.btnActivarLicencia = document.getElementById('btn-activar-licencia');
    dom.btnDescargarBackup = document.getElementById('btn-descargar-backup');
    dom.cfgRestaurarFile = document.getElementById('cfg-restaurar-file');
  }

  function registrarEventos() {
    document.querySelectorAll('[data-login-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cambiarTabLogin(btn.dataset.loginTab);
      });
    });

    if (dom.btnTogglePin) dom.btnTogglePin.addEventListener('click', alternarVisibilidadPin);
    if (dom.btnIniciarSesion) dom.btnIniciarSesion.addEventListener('click', manejarIniciarSesion);
    if (dom.btnRegistrarCuenta) dom.btnRegistrarCuenta.addEventListener('click', manejarRegistrarCuenta);
    if (dom.btnEnviarRecuperacion) dom.btnEnviarRecuperacion.addEventListener('click', manejarEnviarRecuperacion);

    if (dom.btnDashboardCerrarSesion) dom.btnDashboardCerrarSesion.addEventListener('click', cerrarSesion);
    if (dom.cardIrClientes) dom.cardIrClientes.addEventListener('click', () => mostrarVista('view-clientes'));
    if (dom.cardIrPiscinas) dom.cardIrPiscinas.addEventListener('click', () => mostrarVista('view-piscinas'));
    if (dom.cardIrConfig) dom.cardIrConfig.addEventListener('click', () => mostrarVista('view-config'));

    if (dom.btnPiscinasVolverDashboard) {
      dom.btnPiscinasVolverDashboard.addEventListener('click', () => mostrarVista('view-dashboard'));
    }
    if (dom.btnNuevaPiscina) {
      dom.btnNuevaPiscina.addEventListener('click', crearNuevaPiscinaYAbrirEditor);
    }

    if (dom.btnEditorVolver) dom.btnEditorVolver.addEventListener('click', volverDesdeEditor);
    if (dom.btnCerrarSesion) dom.btnCerrarSesion.addEventListener('click', cerrarSesion);
    if (dom.btnIrClientes) dom.btnIrClientes.addEventListener('click', () => mostrarVista('view-clientes'));

    dom.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activarPestana(btn.dataset.tabTarget);
      });
    });

    const inputsTextoONumero = [
      dom.inputClienteNombre,
      dom.inputClienteTelefono,
      dom.inputLargo,
      dom.inputAncho,
      dom.inputProfundidadMin,
      dom.inputProfundidadMax,
      dom.inputLExtraLargo,
      dom.inputLExtraAncho,
      dom.inputPlayaLargo,
      dom.inputPlayaAncho,
      dom.textareaNotas
    ];
    inputsTextoONumero.forEach((el) => {
      if (el) el.addEventListener('input', sincronizarEstadoDesdeUI);
    });

    const controlesChange = [
      dom.selectForma,
      dom.togglePlaya,
      dom.toggleEscalera,
      dom.selectTerminaciones
    ];
    controlesChange.forEach((el) => {
      if (el) el.addEventListener('change', sincronizarEstadoDesdeUI);
    });

    if (dom.btnClientesVolverDashboard) {
      dom.btnClientesVolverDashboard.addEventListener('click', () => mostrarVista('view-dashboard'));
    }
    if (dom.btnNuevoCliente) dom.btnNuevoCliente.addEventListener('click', () => abrirFormCliente());
    if (dom.buscarCliente) dom.buscarCliente.addEventListener('input', renderClientes);

    if (dom.btnClienteFormVolver) dom.btnClienteFormVolver.addEventListener('click', () => mostrarVista('view-clientes'));
    if (dom.btnCancelarCliente) dom.btnCancelarCliente.addEventListener('click', () => mostrarVista('view-clientes'));
    if (dom.btnGuardarCliente) dom.btnGuardarCliente.addEventListener('click', guardarCliente);
    if (dom.btnEliminarCliente) dom.btnEliminarCliente.addEventListener('click', eliminarCliente);

    if (dom.btnConfigVolverDashboard) {
      dom.btnConfigVolverDashboard.addEventListener('click', () => mostrarVista('view-dashboard'));
    }
    dom.cfgTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activarPestanaConfig(btn.dataset.cfgTabTarget);
      });
    });
    if (dom.cfgLogoFile) dom.cfgLogoFile.addEventListener('change', manejarCambioLogoConfig);
    if (dom.btnGuardarConfigEmpresa) dom.btnGuardarConfigEmpresa.addEventListener('click', guardarConfigEmpresa);
    if (dom.btnActivarLicencia) dom.btnActivarLicencia.addEventListener('click', manejarActivarLicencia);
    if (dom.btnDescargarBackup) dom.btnDescargarBackup.addEventListener('click', descargarCopiaSeguridadJSON);
    if (dom.cfgRestaurarFile) dom.cfgRestaurarFile.addEventListener('change', restaurarCopiaSeguridadJSON);
  }

  async function inicializarApp() {
    cachearDOM();
    registrarEventos();
    activarPestana('tab-piscina');
    activarPestanaConfig('cfg-tab-empresa');
    ocultarTodasLasSecciones();

    if (global.State && typeof global.State.init === 'function') {
      await global.State.init();
      global.State.subscribe((nuevoEstado, motivo) => {
        actualizarResumenMenu();
        if (motivo !== 'ui-piscina-change') {
          sincronizarConfiguracionPiscina(nuevoEstado);
        }
        if (dom.viewPiscinas && !dom.viewPiscinas.classList.contains('hidden')) {
          renderPiscinas();
        }
        if (dom.viewClientes && !dom.viewClientes.classList.contains('hidden')) {
          renderClientes();
        }
      });
    }

    if (global.Licensing && typeof global.Licensing.validarIntegridad === 'function') {
      await global.Licensing.validarIntegridad();
    }

    const estadoActual = global.State && typeof global.State.getState === 'function'
      ? global.State.getState()
      : {};
    piscinaActivaId = estadoActual.piscinaActualId || null;

    sincronizarConfiguracionPiscina(estadoActual);
    actualizarResumenMenu();

    const existeCuenta = !!(
      global.Auth &&
      typeof global.Auth.tieneCuenta === 'function' &&
      global.Auth.tieneCuenta()
    );

    cambiarTabLogin(existeCuenta ? 'login' : 'registro');
    mostrarVista('view-login');
  }

  document.addEventListener('DOMContentLoaded', inicializarApp);
})(window);