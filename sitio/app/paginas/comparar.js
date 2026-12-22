// Dos estructuras lado a lado con las mismas operaciones.

import { h, icono } from '../ui/dom.js';
import { encabezado, direccion } from '../ui/encabezado.js';
import { Laboratorio } from '../ui/laboratorio.js';
import { Operaciones } from '../ui/operaciones.js';
import { Sesion } from '../nucleo/sesion.js';
import { fichaDe, cargarEstructura } from '../estructuras/catalogo.js';
import { COMPARACIONES } from '../estructuras/rutas.js';

const parametros = new URLSearchParams(location.search);
const principal = h('main.pagina-comparar');
document.body.append(encabezado(), principal);

const lados = await Promise.all(['a', 'b'].map(l => abrirLado(parametros.get(l))));
const comunes = lados.every(Boolean) ? operacionesComunes(...lados.map(l => l.sesion.variante)) : {};
if (Object.keys(comunes).length > 0) {
	montar(lados, comunes);
}
else {
	proponer();
}
document.documentElement.dataset.listo = 'si';

/** El lado pedido, o null si no existe. */
async function abrirLado(que) {
	const [id, variante] = (que || '').split('.');
	const ficha = fichaDe(id);
	const estructura = ficha && await cargarEstructura(id);
	return estructura?.variantes[variante] ? { ficha, estructura, sesion: new Sesion(estructura, { variante }) } : null;
}

/** Las que existen en las dos con los mismos campos. */
function operacionesComunes(a, b) {
	const firma = op => (op.campos || []).map(c => `${c.nombre}:${c.tipo}`).join();
	return Object.fromEntries(Object.entries(a.operaciones).filter(([nombre, op]) => b.operaciones[nombre] && firma(op) === firma(b.operaciones[nombre])));
}

function montar(lados, comunes) {
	const nombre = ({ ficha, estructura, sesion }) => (Object.keys(estructura.variantes).length > 1 ? `${ficha.titulo}: ${sesion.variante.titulo.toLowerCase()}` : ficha.titulo);
	document.title = `${nombre(lados[0])} y ${nombre(lados[1])}`;
	const totales = h('div.totales');
	let listo = false;
	const laboratorios = lados.map(l => new Laboratorio(l.sesion, { compacto: true, alCambiar: () => listo && pintarTotales() }));

	// La barra se apoya en el primer lado, pero solo con lo que comparten.
	const fachada = { variante: { operaciones: comunes }, get modelo() { return lados[0].sesion.modelo; } };
	const barra = new Operaciones(fachada, (op, args) => {
		laboratorios.forEach(l => l.pausar());
		lados.forEach(l => l.sesion.ejecutar(op, args));
	});
	const aLaVez = accion => () => laboratorios.forEach(l => { l.pausar(); accion(l); });
	const mando = h('div.reproduccion', { role: 'toolbar', 'aria-label': 'Reproducción' },
		h('div.botones-paso', {},
			h('button.boton.paso', { type: 'button', onclick: aLaVez(l => l.retroceder()) }, icono('atras'), 'Anterior'),
			h('button.boton.principal.paso', { type: 'button', onclick: aLaVez(l => l.avanzar()) }, 'Siguiente', icono('adelante')),
			h('button.boton.paso', { type: 'button', onclick: aLaVez(l => l.irA(Infinity)) }, 'Ir al final')),
		h('button.enlace-boton', { type: 'button', onclick: () => { lados.forEach(l => l.sesion.empezar()); } }, 'Empezar de cero'));

	principal.append(
		h('div.titular', {}, h('h1', {}, 'Dos a la vez'), h('p.resumen', {}, 'Haz una operación y se ejecuta en las dos. Debajo se va sumando el trabajo de cada una.')),
		h('div.mando-comun', {}, barra.el, mando),
		h('div.lados', {}, lados.map((l, i) => h('section.lado', { 'aria-label': nombre(l) },
			h('h2', {}, h('a', { href: direccion(l.ficha.id, l.sesion.idVariante) }, nombre(l))), laboratorios[i].el))),
		totales);

	const acciones = primerasAcciones(lados, comunes);
	lados.forEach(l => l.sesion.ejecutarVarias(acciones, acciones.length - 1));
	listo = true;
	pintarTotales();
	window.laboratorio = laboratorios[0];

	function pintarTotales() {
		const sumas = lados.map(({ sesion }) => {
			const suma = {};
			sesion.historial.slice(0, sesion.operacion + 1).forEach((_, i) => {
				const cuadro = i === sesion.operacion ? sesion.cuadro : sesion.trazaDe(i).at(-1);
				Object.entries(cuadro.cuenta).forEach(([k, n]) => { suma[k] = (suma[k] || 0) + n; });
			});
			return suma;
		});
		const claves = [...new Set(sumas.flatMap(Object.keys))];
		totales.replaceChildren(h('h2', {}, 'Trabajo hecho hasta ahora'), claves.length ? h('table.costes', {},
			h('thead', {}, h('tr', {}, h('th', {}, ''), lados.map(l => h('th', {}, nombre(l))))),
			h('tbody', {}, claves.map(k => {
				const mayor = Math.max(...sumas.map(s => s[k] || 0), 1);
				return h('tr', {}, h('th', { scope: 'row' }, lados[0].sesion.nombresContadores(k)), sumas.map(s => h('td', {},
					h('span.cantidad', {}, h('b', {}, s[k] || 0), h('span.barra-total', { style: `--n:${(s[k] || 0) / mayor}` })))));
			}))) : h('p', {}, 'Aún nada: elige una operación.'));
	}
}

/** Un comienzo que sirva a las dos: el primer ejemplo de alguna que la otra también entienda. */
function primerasAcciones(lados, comunes) {
	for (const { sesion } of lados) {
		for (const e of sesion.variante.escenarios) {
			const acciones = [...(e.preparar || []), ...e.mostrar];
			if (!e.parametros && acciones.every(([op]) => comunes[op])) {
				return acciones;
			}
		}
	}
	return [];
}

function proponer() {
	document.title = 'Comparar estructuras';
	const visibles = COMPARACIONES.filter(c => [c.a, c.b].every(x => { const f = fichaDe(x.split('.')[0]); return f && !f.pendiente; }));
	principal.append(h('div.titular', {}, h('h1', {}, 'Dos a la vez'), h('p.resumen', {}, 'Elige una pareja. Las mismas operaciones en las dos, y a mirar la diferencia.')),
		h('ul.parejas', {}, visibles.map(c => h('li', {}, h('a', { href: `comparar.html?a=${c.a}&b=${c.b}` }, icono('comparar'), c.texto)))));
}
