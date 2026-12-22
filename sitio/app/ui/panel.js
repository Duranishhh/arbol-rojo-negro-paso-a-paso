// El panel de la derecha: los pasos ya vistos, las reglas en vivo, la guía de la
// estructura y la práctica.

import { h, icono } from './dom.js';
import { rellenar } from '../nucleo/textos.js';
import { COSTES, LEYENDA } from '../textos-comunes.js';
import { opcionesDe } from '../nucleo/definir.js';
import { seLogra } from '../nucleo/reto.js';
import { fichaDe } from '../estructuras/catalogo.js';
import { COMPARACIONES } from '../estructuras/rutas.js';
import { anotar, leer } from './preferencias.js';

const PESTANAS = [['pasos', 'Pasos'], ['guia', 'Guía'], ['practica', 'Práctica']];

export class Panel {
	/** @param {object} acciones { cargar(escenario), reto(reto, i), solucion(reto), predecir(), titulo(id) } */
	constructor(sesion, laboratorio, acciones) {
		this.sesion = sesion;
		this.laboratorio = laboratorio;
		this.acciones = acciones;
		this.pestana = 'pasos';
		this.verTodos = false;
		this.reto = null;
		this.pestanas = h('div.pestanas', { role: 'tablist', 'aria-label': 'Panel' }, PESTANAS.map(([id, titulo]) => h('button.pestana', {
			type: 'button', role: 'tab', id: `pestana-${id}`, 'aria-controls': `panel-${id}`, onclick: () => this.abrir(id), onkeydown: e => this.moverPestana(e, id)
		}, titulo)));
		this.cuerpos = Object.fromEntries(PESTANAS.map(([id]) => [id, h('div.cuerpo-panel', { role: 'tabpanel', id: `panel-${id}`, 'aria-labelledby': `pestana-${id}`, tabIndex: 0 })]));
		this.el = h('aside.panel', { 'aria-label': 'Pasos y guía' }, this.pestanas, Object.values(this.cuerpos));
		this.abrir('pasos');
		this.pintarVariante();
	}

	abrir(id) {
		this.pestana = id;
		PESTANAS.forEach(([p], i) => {
			const activa = p === id;
			this.pestanas.children[i].setAttribute('aria-selected', String(activa));
			this.pestanas.children[i].tabIndex = activa ? 0 : -1;
			this.cuerpos[p].hidden = !activa;
		});
		if (id === 'pasos') {
			this.actualizar();
		}
	}

	moverPestana(e, id) {
		const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
		if (d) {
			e.preventDefault();
			e.stopPropagation();
			const i = (PESTANAS.findIndex(([p]) => p === id) + d + PESTANAS.length) % PESTANAS.length;
			this.abrir(PESTANAS[i][0]);
			this.pestanas.children[i].focus();
		}
	}

	/** Lo que cambia al elegir otra variante. */
	pintarVariante() {
		this.reto = null;
		this.pintarGuia();
		this.pintarPractica();
		this.actualizar();
	}

	// ---- Pasos ----------------------------------------------------------------

	actualizar() {
		if (this.pestana !== 'pasos' && !this.reto) {
			return;
		}
		if (this.reto) {
			this.comprobarReto();
		}
		if (this.pestana !== 'pasos') {
			return;
		}
		const { sesion } = this;
		const { textos } = sesion.estructura;
		const cuadro = sesion.cuadro;
		const cuerpo = this.cuerpos.pasos;
		const lista = h('ol.pasos');
		if (sesion.operacion >= 0) {
			const traza = sesion.traza;
			const hasta = this.verTodos ? traza.length : sesion.paso;
			traza.slice(0, hasta).forEach((c, i) => {
				const actual = i + 1 === sesion.paso;
				const t = textos[c.clave];
				lista.append(h(`li.paso-hecho${actual ? '.actual' : ''}${i + 1 > sesion.paso ? '.futuro' : ''}`, {},
					h('button', { type: 'button', 'aria-current': actual ? 'step' : undefined, onclick: () => this.laboratorio.irA(i + 1) },
						t.caso && h('span.caso', {}, t.caso), rellenar(t.t, c.datos))));
			});
		}
		const total = sesion.operacion < 0 ? 0 : sesion.traza.length;
		const op = sesion.entrada && sesion.variante.operaciones[sesion.entrada.nombre];
		const anteriores = sesion.historial.slice(0, Math.max(0, sesion.operacion));
		cuerpo.replaceChildren(...[
			sesion.variante.reglas.length > 0 && this.reglas(cuadro),
			anteriores.length > 0 && h('details.anteriores', { open: this.verAnteriores, ontoggle: e => { this.verAnteriores = e.target.open; } },
				h('summary', {}, anteriores.length === 1 ? '1 operación anterior' : `${anteriores.length} operaciones anteriores`),
				h('ol', {}, anteriores.map((e, i) => h('li', {}, h('button', { type: 'button', onclick: () => sesion.irAOperacion(i, Infinity) }, this.resumenOperacion(e)))))),
			op && h('div.cabecera-pasos', {}, h('h2', {}, this.resumenOperacion(sesion.entrada)),
				h('button.enlace-boton', { type: 'button', onclick: () => { sesion.deshacerOperacion(); } }, icono('deshacer'), 'Deshacer')),
			lista,
			total > sesion.paso && !this.laboratorio.prediciendo && h('button.enlace-boton', { type: 'button', onclick: () => { this.verTodos = !this.verTodos; this.actualizar(); } },
				this.verTodos ? 'Ocultar los pasos que faltan' : total - sesion.paso === 1 ? 'Ver el que falta' : `Ver los ${total - sesion.paso} que faltan`),
			cuadro.descripcion && h('p.en-palabras', {}, h('strong', {}, 'En palabras: '), cuadro.descripcion)
		].filter(Boolean));
		const actual = lista.querySelector('.actual');
		if (actual) {
			const [c, a] = [cuerpo.getBoundingClientRect(), actual.getBoundingClientRect()];
			if (a.bottom > c.bottom || a.top < c.top) {
				cuerpo.scrollTop += a.bottom - c.bottom + 60;
			}
		}
	}

	resumenOperacion({ nombre, args }) {
		const op = this.sesion.variante.operaciones[nombre];
		const valores = (op.campos || []).map(c => {
			const v = args[c.nombre];
			const rotulo = c.opciones && opcionesDe(c, this.sesion.modelo).find(([valor]) => valor === v)?.[1];
			return rotulo || (Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? String(v).replace('-', '−').replace('.', ',') : this.nombreDe(v));
		});
		return [op.titulo, valores.filter(v => v !== '' && v !== undefined).join(', ')].filter(Boolean).join(' ');
	}

	nombreDe(v) {
		const pieza = [...this.sesion.cuadro.figura.piezas.values()].find(p => p.id === v && p.texto);
		return pieza ? pieza.texto : v;
	}

	reglas(cuadro) {
		return h('section.reglas-vivas', { 'aria-label': 'Reglas' }, h('h2', {}, 'Reglas'),
			h('ul', {}, this.sesion.variante.reglas.map((r, i) => {
				const { cumple, culpables = [] } = cuadro.reglas[i];
				const final = this.sesion.operacion < 0 || this.sesion.paso === this.sesion.traza.length;
				return h(`li${cumple ? '.cumple' : '.rota'}`, {
					onmouseenter: () => !cumple && culpables[0] && this.laboratorio.escena.resaltar(culpables[0]), onmouseleave: () => this.laboratorio.escena.resaltar(null)
				}, icono(cumple ? 'visto' : 'aspa'), h('span', {}, r.texto, !cumple && h('em', {}, final ? ' No se cumple.' : ' Rota por ahora: aún no hemos terminado.')));
			})));
	}

	// ---- Guía -----------------------------------------------------------------

	pintarGuia() {
		const { guia, variantes } = this.sesion.estructura;
		const v = this.sesion.variante;
		const varias = Object.values(variantes);
		const costes = v.costes || guia.costes;
		const seccion = (titulo, ...hijos) => h('section', {}, h('h2', {}, titulo), ...hijos);
		const usados = this.leyenda();
		this.cuerpos.guia.replaceChildren(...[
			h('p.idea', {}, guia.idea),
			guia.analogia && h('p', {}, guia.analogia),
			varias.length > 1 && seccion(`Esta variante: ${v.titulo}`, h('p', {}, v.resumen)),
			guia.partes?.length > 0 && seccion('Sus partes', h('dl.partes', {}, guia.partes.map(([t, d]) => [h('dt', {}, t), h('dd', {}, d)]))),
			usados.length > 0 && seccion('Cómo leer el dibujo', h('ul.leyenda', {}, usados.map(([estado, titulo]) => h('li', {}, h(`i.muestra.muestra-${estado}`, { 'aria-hidden': 'true' }), titulo)))),
			costes?.length > 0 && seccion('Cuánto cuesta', this.tablaCostes(costes, v.memoria || guia.memoria)),
			varias.length > 1 && seccion('Las variantes', h('dl.partes', {}, varias.map(x => [h('dt', {}, x.titulo), h('dd', {}, x.resumen)]))),
			guia.usos?.length > 0 && seccion('Para qué se usa', h('ul', {}, guia.usos.map(t => h('li', {}, t)))),
			guia.evitar?.length > 0 && seccion('Cuándo no conviene', h('ul', {}, guia.evitar.map(t => h('li', {}, t)))),
			guia.errores?.length > 0 && seccion('Errores típicos', h('ul', {}, guia.errores.map(t => h('li', {}, t)))),
			this.comparaciones().length > 0 && seccion('Verla junto a otra', h('ul.enlaces', {}, this.comparaciones().map(({ a, b, texto }) =>
				h('li', {}, h('a', { href: `comparar.html?a=${a}&b=${b}` }, icono('comparar'), texto)))))
		].filter(Boolean));
	}

	/** Las otras variantes con las mismas operaciones y las parejas propuestas. */
	comparaciones() {
		const { id, variantes } = this.sesion.estructura;
		const v = this.sesion.variante;
		const firma = op => (op.campos || []).map(c => c.nombre + c.tipo).join();
		const principales = Object.entries(v.operaciones).filter(([, op]) => op.principal);
		const hermanas = Object.values(variantes).filter(o => o !== v && principales.some(([n, op]) => o.operaciones[n] && firma(o.operaciones[n]) === firma(op)));
		return [
			...hermanas.map(o => ({ a: `${id}.${v.id}`, b: `${id}.${o.id}`, texto: `${v.titulo}, junto a ${o.titulo}` })),
			...COMPARACIONES.filter(c => [c.a, c.b].some(x => x.split('.')[0] === id) && c.a.split('.')[0] !== c.b.split('.')[0] && [c.a, c.b].every(x => !fichaDe(x.split('.')[0]).pendiente))
		];
	}

	/** Solo los estados que esta variante usa de verdad en sus escenarios. */
	leyenda() {
		const propia = this.sesion.variante.leyenda || this.sesion.estructura.leyenda || {};
		const estados = this.sesion.variante.estados || this.sesion.estructura.estados;
		return LEYENDA.filter(([e]) => !estados || estados.includes(e)).map(([e, t]) => [e, propia[e] || t]);
	}

	tablaCostes(costes, memoria) {
		const celda = coste => {
			if (!coste) {
				return h('td', {}, '');
			}
			const [palabra, nivel] = COSTES[coste] || [coste, 3];
			return h('td', {}, h('span.coste', {}, h('span.barra-coste', { 'aria-hidden': 'true', style: `--n:${nivel}` }), h('span', {}, coste.includes('amortizado') ? coste : coste), h('small', {}, palabra)));
		};
		const conMejor = costes.some(c => c.mejor);
		return h('div.tabla-ancha', {}, h('table.costes', {},
			h('thead', {}, h('tr', {}, h('th', {}, 'Operación'), conMejor && h('th', {}, 'Mejor caso'), h('th', {}, 'Lo habitual'), h('th', {}, 'Peor caso'))),
			h('tbody', {}, costes.map(c => [
				h('tr', {}, h('th', { scope: 'row' }, c.operacion), conMejor && celda(c.mejor), celda(c.medio || c.peor), celda(c.peor)),
				c.porque && h('tr.porque-coste', {}, h('td', { colSpan: conMejor ? 4 : 3 }, c.porque))
			]))), memoria && h('p', {}, h('strong', {}, 'Memoria: '), memoria));
	}

	// ---- Práctica -------------------------------------------------------------

	pintarPractica() {
		const { variante, estructura } = this.sesion;
		const hechos = leer('progreso', {})[estructura.id]?.retos || [];
		this.salidaReto = h('p.salida-reto', { role: 'status', hidden: true });
		this.cuerpos.practica.replaceChildren(...[
			h('section', {}, h('h2', {}, 'Ejemplos'), h('ul.escenarios', {}, variante.escenarios.map(s =>
				h('li', {}, h('button', { type: 'button', onclick: () => { this.reto = null; this.acciones.cargar(s); this.abrir('pasos'); } }, h('strong', {}, s.titulo), h('span', {}, s.texto)))))),
			h('section', {}, h('h2', {}, 'Predecir'), h('p', {}, 'Antes de cada decisión se detiene y te pregunta qué va a pasar. Es la forma más rápida de comprobar si lo entiendes.'),
				h('button.boton', { type: 'button', onclick: () => this.acciones.predecir() }, 'Activar las preguntas')),
			variante.retos?.length > 0 && h('section', {}, h('h2', {}, 'Retos'), this.salidaReto, h('ul.retos', {}, variante.retos.map((r, i) => {
				const clave = `${variante.id}:${i}`;
				return h(`li${hechos.includes(clave) ? '.logrado' : ''}`, { 'data-reto': clave },
					h('strong', {}, hechos.includes(clave) && icono('visto'), r.titulo), h('p', {}, r.texto),
					h('div.acciones-reto', {},
						h('button.boton', { type: 'button', onclick: () => this.empezarReto(r, clave) }, 'Intentarlo'),
						r.pista && h('details', {}, h('summary', {}, 'Pista'), h('p', {}, r.pista)),
						h('button.enlace-boton', { type: 'button', onclick: () => { this.reto = null; this.acciones.solucion(r); this.abrir('pasos'); } }, 'Ver una solución')));
			})))
		].filter(Boolean));
	}

	empezarReto(reto, clave) {
		this.acciones.reto(reto);
		this.reto = { reto, clave, desde: this.sesion.historial.length };
		this.salidaReto.hidden = false;
		this.salidaReto.className = 'salida-reto';
		this.salidaReto.textContent = `En marcha: ${reto.titulo}.${reto.limite ? ` Tienes ${reto.limite} ${reto.limite === 1 ? 'operación' : 'operaciones'}.` : ''}`;
		this.laboratorio.el.scrollIntoView({ block: 'nearest' });
	}

	comprobarReto() {
		const { reto, clave, desde } = this.reto;
		const hechas = this.sesion.operacion + 1 - desde;
		if (hechas <= 0) {
			return;
		}
		if (seLogra(reto, this.sesion, desde)) {
			const { id } = this.sesion.estructura;
			const previos = leer('progreso', {})[id]?.retos || [];
			anotar(id, { retos: [...new Set([...previos, clave])] });
			this.reto = null;
			this.pintarPractica();
			this.salidaReto.hidden = false;
			this.salidaReto.className = 'salida-reto logrado';
			this.salidaReto.textContent = `Conseguido: ${reto.titulo}.`;
		}
		else if (reto.limite && hechas >= reto.limite) {
			this.salidaReto.className = 'salida-reto fallado';
			this.salidaReto.textContent = `Aún no, y ya has usado ${reto.limite === 1 ? 'la operación' : `las ${reto.limite} operaciones`}. Pulsa «Intentarlo» para volver a empezar.`;
		}
	}
}
