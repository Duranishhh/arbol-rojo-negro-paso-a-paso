// La página de una estructura.

import { h, botonIcono, icono } from '../ui/dom.js';
import { encabezado, direccion } from '../ui/encabezado.js';
import { Laboratorio } from '../ui/laboratorio.js';
import { Panel } from '../ui/panel.js';
import { Sesion } from '../nucleo/sesion.js';
import { leerAcciones, escribirAcciones, cabe } from '../nucleo/enlace.js';
import { fichaDe, familiaDe, vecinas, cargarEstructura } from '../estructuras/catalogo.js';
import { NIVELES } from '../textos-comunes.js';
import { anotar, guardar } from '../ui/preferencias.js';

const parametros = new URLSearchParams(location.search);
const ficha = fichaDe(parametros.get('e'));

if (!ficha) {
	document.body.append(encabezado(), h('main.vacio', {}, h('h1', {}, 'No encontramos esa estructura'), h('p', {}, 'Puede que el enlace esté incompleto. '), h('a.boton.principal', { href: './' }, 'Ver todas las estructuras')));
}
else {
	await montar();
}

async function montar() {
	const familia = familiaDe(ficha.id);
	document.title = `${ficha.titulo}, paso a paso`;
	const cabecera = encabezado({ migas: [h('a', { href: `./#${familia.id}` }, familia.titulo)] });
	const principal = h('main.pagina-estructura');
	document.body.append(cabecera, principal);

	const estructura = await cargarEstructura(ficha.id);
	const sesion = new Sesion(estructura, { variante: parametros.get('v'), ajustes: { estrecho: innerWidth < 720 } });
	let panel = null;
	const laboratorio = new Laboratorio(sesion, { alCambiar: () => panel?.actualizar() });

	const cargar = escenario => {
		laboratorio.pausar();
		laboratorio.cerrarPregunta();
		sesion.empezar(sesion.idVariante, escenario.parametros || {});
		if (escenario.ajustes) {
			sesion.ajustar(escenario.ajustes);
		}
		const preparar = escenario.preparar || [];
		sesion.ejecutarVarias([...preparar, ...escenario.mostrar], preparar.length);
		pintarOpciones();
	};

	panel = new Panel(sesion, laboratorio, {
		cargar,
		predecir: () => {
			laboratorio.alternarPrediccion(true);
			if (sesion.operacion >= 0) {
				sesion.irA(1);
			}
			laboratorio.el.scrollIntoView({ block: 'nearest' });
		},
		reto: r => cargar({ parametros: r.parametros, preparar: r.preparar || [], mostrar: [] }),
		solucion: r => cargar({ parametros: r.parametros, preparar: r.preparar, mostrar: r.solucion })
	});

	const variantes = Object.values(estructura.variantes);
	const selector = variantes.length > 1 && h('div.variantes', { role: 'radiogroup', 'aria-label': 'Variante' }, variantes.map(v =>
		h('button.variante', { type: 'button', role: 'radio', title: v.resumen, 'data-variante': v.id, onclick: () => cambiarVariante(v.id) }, v.titulo)));
	const opciones = h('div.opciones');

	function cambiarVariante(id) {
		sesion.empezar(id);
		laboratorio.operaciones.pintar();
		cargar(sesion.variante.escenarios[0]);
		panel.pintarVariante();
		history.replaceState(null, '', direccion(ficha.id, id));
		pintarOpciones();
	}

	function pintarOpciones() {
		selector && [...selector.children].forEach(b => b.setAttribute('aria-checked', String(b.dataset.variante === sesion.idVariante)));
		const v = sesion.variante;
		opciones.replaceChildren(...[
			...Object.entries(v.parametros || {}).map(([nombre, p]) => h('label.opcion', {}, h('span', {}, p.titulo), h('select.campo', {
				onchange: e => {
					const valor = p.opciones ? p.opciones[e.target.selectedIndex][0] : Number(e.target.value);
					sesion.empezar(sesion.idVariante, { ...sesion.parametros, [nombre]: valor });
					laboratorio.operaciones.pintar();
				}
			}, (p.opciones || Array.from({ length: p.max - p.min + 1 }, (_, i) => [p.min + i, String(p.min + i)])).map(([valor, rotulo]) =>
				h('option', { value: String(valor), selected: valor === sesion.parametros[nombre] }, rotulo))))),
			v.vistas && h('label.opcion', {}, h('span', {}, 'Vista'), h('select.campo', { onchange: e => sesion.elegir({ vista: e.target.value }) },
				Object.entries(v.vistas).map(([id, vista]) => h('option', { value: id, selected: (sesion.ajustes.vista || Object.keys(v.vistas)[0]) === id }, vista.titulo)))),
			...Object.entries(v.ajustes || {}).map(([nombre, a]) => h('label.opcion.casilla-opcion', {},
				h('input', { type: 'checkbox', checked: Boolean(sesion.ajustes[nombre]), onchange: e => sesion.elegir({ [nombre]: e.target.checked }) }), h('span', {}, a.titulo)))
		].filter(Boolean));
		opciones.hidden = opciones.children.length === 0;
	}

	// La cabecera sigue a la sesión, la cambie quien la cambie.
	let puesto = '';
	sesion.alCambiar(() => {
		const ahora = JSON.stringify([sesion.idVariante, sesion.parametros, sesion.ajustes.vista, sesion.ajustes.nulos]);
		if (ahora !== puesto) {
			puesto = ahora;
			pintarOpciones();
		}
	});

	async function compartir(boton) {
		const url = new URL(direccion(ficha.id, sesion.idVariante), location.href);
		const acciones = escribirAcciones(sesion.acciones, sesion.variante.operaciones);
		if (acciones) {
			url.searchParams.set('s', acciones);
		}
		for (const [nombre, valor] of Object.entries(sesion.parametros)) {
			url.searchParams.set(`p.${nombre}`, valor);
		}
		try {
			await navigator.clipboard.writeText(url.href);
			boton.replaceChildren(icono('visto'));
			boton.title = 'Enlace copiado';
			setTimeout(() => boton.replaceChildren(icono('enlace')), 1600);
		}
		catch {
			prompt('Copia este enlace:', url.href);
		}
	}

	matchMedia('(max-width: 719px)').addEventListener('change', e => sesion.elegir({ estrecho: e.matches }));

	const [anterior, siguiente] = vecinas(ficha.id);
	principal.append(
		h('div.titular', {},
			h('div', {}, h('h1', {}, ficha.titulo, botonIcono('enlace', 'Copiar un enlace a este punto', e => compartir(e.currentTarget))), h('p.resumen', {}, ficha.resumen, h(`span.nivel.nivel-${ficha.nivel}`, {}, NIVELES[ficha.nivel]))),
			selector, opciones),
		laboratorio.el, panel.el,
		h('nav.vecinas', { 'aria-label': 'Seguir' },
			anterior && h('a', { href: direccion(anterior.id) }, h('small', {}, 'Antes'), anterior.titulo),
			siguiente && h('a.siguiente', { href: direccion(siguiente.id) }, h('small', {}, 'Después'), siguiente.titulo)));

	// Nunca un lienzo vacío: el enlace recibido o, si no hay, el primer ejemplo.
	const crudos = {};
	for (const [nombre, p] of Object.entries(sesion.variante.parametros || {})) {
		const v = parametros.get(`p.${nombre}`);
		const validos = p.opciones ? p.opciones.map(o => o[0]) : Array.from({ length: p.max - p.min + 1 }, (_, i) => p.min + i);
		const valor = validos.find(x => String(x) === v);
		if (valor !== undefined) {
			crudos[nombre] = valor;
		}
	}
	const recibidas = leerAcciones(parametros.get('s'), sesion.variante.operaciones, sesion.modelo);
	try {
		if (recibidas.length > 0) {
			sesion.empezar(sesion.idVariante, crudos);
			sesion.ejecutarVarias(recibidas, recibidas.length - 1, cabe);
		}
		if (sesion.historial.length === 0) {
			const n = Number(parametros.get('n')) || 0;
			cargar(sesion.variante.escenarios[n] || sesion.variante.escenarios[0]);
		}
	}
	catch {
		cargar(sesion.variante.escenarios[0]);
	}
	pintarOpciones();
	anotar(ficha.id, { visto: true });
	guardar('ultima', ficha.id);
	document.documentElement.dataset.listo = 'si';
	// Para las capturas y la prueba de humo; la página no lo usa.
	window.laboratorio = laboratorio;
}
