// El motor. Muestra una figura y, cuando llega otra, anima la diferencia.
//
// Hereda la idea del motor de David Galles (un paso = un bloque de cambios que
// se animan juntos), pero no guarda comandos ni pila de deshacer: cada figura es
// completa, así que avanzar, retroceder y saltar son la misma operación.

import { conciliar } from './conciliar.js';
import { trazar } from './trazado.js';
import { svg, CAPAS, CAPA_DE, DIBUJOS } from './piezas.js';

const VACIA = { piezas: new Map(), caja: null };
const NUMEROS = ['x', 'y', 'w', 'h', 'x2', 'y2'];

let escenas = 0;

const suave = t => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
const ventana = (t, a, b) => suave((t - a) / (b - a));
const entre = (a, b, t) => a + (b - a) * t;

export class Escena {
	/**
	 * @param {HTMLElement} contenedor
	 * @param {object} [avisos] { alTocar(id, pieza), alArrastrar(id, x, y, fin), alTocarFondo(x, y) }
	 * @param {number} [pie] Sitio que se deja abajo para lo que haya encima del lienzo.
	 */
	constructor(contenedor, avisos = {}, pie = 48) {
		this.pie = pie;
		this.contenedor = contenedor;
		this.avisos = avisos;
		this.actores = new Map();
		this.figura = VACIA;
		this.camara = { x: 0, y: 0, escala: 1 };
		this.objetivo = null;
		this.zoomUsuario = 1;
		this.desvio = { x: 0, y: 0 };
		this.sinMovimiento = false;

		this.mundo = svg('g', { class: 'mundo' });
		this.capas = {};
		for (const capa of CAPAS) {
			this.capas[capa] = this.mundo.appendChild(svg('g', { class: `capa-${capa}` }));
		}
		const puntos = `puntos-${++escenas}`;
		this.raiz = svg('svg', { class: 'escena', role: 'img', tabindex: '0' }, defs(puntos),
			svg('rect', { class: 'reticula', width: '100%', height: '100%', fill: `url(#${puntos})` }), this.mundo);
		contenedor.append(this.raiz);

		this.observador = new ResizeObserver(() => this.encuadrar(this.cajaVisible, false));
		this.observador.observe(contenedor);
		this.escucharPuntero();
	}

	destruir() {
		cancelAnimationFrame(this.pendiente);
		cancelAnimationFrame(this.pendienteCamara);
		this.observador.disconnect();
		this.raiz.remove();
	}

	// ---- Mostrar --------------------------------------------------------------

	/**
	 * @param {object} figura
	 * @param {object} [opciones] { animar, velocidad, encuadre: caja que debe caber }
	 * @returns {Promise<void>} Se cumple al terminar la animación o si se completa antes.
	 */
	mostrar(figura, { animar = true, velocidad = 1, encuadre = figura.caja } = {}) {
		this.completar();
		const cambio = conciliar(this.figura, figura);
		const huella = new Map([...this.actores].map(([clave, actor]) => [clave, { ...actor.val }]));
		this.figura = figura;

		for (const pieza of cambio.salen) {
			const actor = this.actores.get(pieza.clave);
			actor.sale = true;
			// Se aparta ya, por si entra otra pieza con la misma clave.
			this.actores.delete(pieza.clave);
			this.actores.set(`saliente:${pieza.clave}`, actor);
		}
		for (const [vieja, nueva] of cambio.siguen) {
			const actor = this.actores.get(nueva.clave);
			actor.desde = { ...actor.val };
			actor.hasta = numeros(nueva);
			actor.anterior = vieja.tipo === 'arista' && vieja.a !== nueva.a ? vieja : null;
			this.vestir(actor, nueva);
		}
		for (const pieza of cambio.entran) {
			const actor = { val: {}, el: svg('g') };
			actor.hasta = numeros(pieza);
			// «/id» señala una pieza de fuera del grupo; «id», una del mismo.
			const origen = pieza.desde && huella.get(pieza.desde.startsWith('/') ? pieza.desde.slice(1) : pieza.clave.slice(0, pieza.clave.length - pieza.id.length) + pieza.desde);
			actor.desde = origen ? { ...actor.hasta, x: origen.x, y: origen.y } : { ...actor.hasta };
			actor.entra = true;
			actor.copia = Boolean(origen);
			this.actores.set(pieza.clave, actor);
			this.vestir(actor, pieza);
			this.capas[CAPA_DE[pieza.tipo]].append(actor.el);
		}

		this.cajaVisible = encuadre;
		const quieta = !animar || this.sinMovimiento || !cambio.cambia;
		this.encuadrar(encuadre, animar && !this.sinMovimiento);
		if (quieta) {
			this.pintar(1);
			this.asentar();
			return Promise.resolve();
		}

		const duracion = Math.min(820, 430 + cambio.distancia * 0.9) / velocidad;
		return new Promise(resuelta => {
			this.alTerminar = resuelta;
			const inicio = performance.now();
			const cuadro = ahora => {
				const t = Math.min(1, (ahora - inicio) / duracion);
				this.pintar(t);
				if (t < 1) {
					this.pendiente = requestAnimationFrame(cuadro);
				}
				else {
					this.completar();
				}
			};
			this.pendiente = requestAnimationFrame(cuadro);
			this.pintar(0);
		});
	}

	get animando() {
		return Boolean(this.alTerminar);
	}

	/** Termina de golpe lo que se esté animando: cada pieza llega a su sitio. */
	completar() {
		if (!this.alTerminar) {
			return;
		}
		cancelAnimationFrame(this.pendiente);
		const avisar = this.alTerminar;
		this.alTerminar = null;
		this.pintar(1);
		this.asentar();
		avisar();
	}

	asentar() {
		for (const [clave, actor] of this.actores) {
			if (actor.sale) {
				actor.el.remove();
				this.actores.delete(clave);
			}
			actor.entra = actor.copia = false;
			actor.anterior = null;
		}
	}

	/** Pone la forma, el texto, el tono y el estado. Solo rehace lo que cambió. */
	vestir(actor, pieza) {
		const { x, y, x2, y2, clave, desde, a, de, ...aspecto } = pieza;
		const firma = JSON.stringify(aspecto);
		actor.pieza = pieza;
		if (actor.firma === firma) {
			return;
		}
		actor.firma = firma;
		actor.el.setAttribute('class', ['pieza', pieza.tipo, `tono-${pieza.tono || 'normal'}`, pieza.estado && `estado-${pieza.estado}`,
			pieza.trazo && `trazo-${pieza.trazo}`, pieza.fijo && 'fijo', pieza.forma && `forma-${pieza.forma}`].filter(Boolean).join(' '));
		actor.el.dataset.id = pieza.id;
		actor.el.replaceChildren(...DIBUJOS[pieza.tipo](pieza).filter(Boolean));
		if (pieza.tipo === 'arista' || pieza.tipo === 'linea') {
			actor.trazo = actor.el.querySelector('.trazo');
			actor.punta = actor.el.querySelector('.punta');
			actor.peso = actor.el.querySelector('.peso');
			if (pieza.tipo === 'linea' && !pieza.flecha) {
				actor.punta.remove();
				actor.punta = null;
			}
		}
	}

	/** Coloca todo en el instante t (de 0 a 1) de la transición. */
	pintar(t) {
		const mover = ventana(t, 0.12, 0.88);
		const salir = ventana(t, 0, 0.4);
		const entrar = ventana(t, 0.3, 0.9);
		for (const actor of this.actores.values()) {
			const p = actor.pieza;
			if (p.tipo === 'arista') {
				continue;
			}
			const val = actor.val;
			const de = actor.desde || actor.hasta;
			for (const c of NUMEROS) {
				if (actor.hasta[c] !== undefined) {
					val[c] = actor.sale ? de[c] : entre(de[c] ?? actor.hasta[c], actor.hasta[c], mover);
				}
			}
			let alfa = 1;
			let escala = 1;
			if (actor.sale) {
				alfa = 1 - salir;
				escala = p.tipo === 'casilla' || p.tipo === 'rotulo' ? 1 : 1 - 0.15 * salir;
			}
			else if (actor.entra && !actor.copia) {
				alfa = entrar;
				escala = ['nodo', 'ficha', 'valor', 'marco'].includes(p.tipo) ? 0.7 + 0.3 * entrar : 1;
			}
			val.alfa = alfa;
			if (p.tipo === 'linea') {
				actor.trazo.setAttribute('d', `M${val.x} ${val.y}L${val.x2} ${val.y2}`);
				actor.punta?.setAttribute('transform', `translate(${val.x2} ${val.y2}) rotate(${Math.atan2(val.y2 - val.y, val.x2 - val.x) * 180 / Math.PI})`);
			}
			else {
				actor.el.setAttribute('transform', `translate(${red(val.x)} ${red(val.y)})${escala === 1 ? '' : ` scale(${red(escala)})`}`);
			}
			actor.el.style.opacity = alfa === 1 ? '' : red(alfa);
		}
		// Los enlaces se calculan después, con las piezas ya en su sitio.
		const girar = ventana(t, 0, 0.6);
		const crecer = ventana(t, 0.4, 1);
		for (const actor of this.actores.values()) {
			if (actor.pieza.tipo === 'arista') {
				this.pintarArista(actor, { girar, crecer, salir });
			}
		}
	}

	pintarArista(actor, { girar, crecer, salir }) {
		const p = actor.pieza;
		const o = this.buscar(p.de, actor.sale);
		const d = this.buscar(p.a, actor.sale);
		if (!o || !d) {
			actor.el.style.opacity = 0;
			return;
		}
		let alfa = 1;
		let avance = 1;
		if (actor.sale) {
			alfa = 1 - salir;
			avance = 1 - salir;
		}
		else if (actor.entra) {
			alfa = Math.min(1, crecer * 3);
			avance = crecer;
		}
		let r = trazar(p, o.pieza, o.val, d.pieza, d.val, p.ruta === 'recta' || p.ruta === 'arco' ? avance : 1);
		const viejo = actor.anterior && girar < 1 && this.buscar(actor.anterior.a, true);
		if (viejo && p.ruta === 'recta' && actor.anterior.ruta === 'recta') {
			// La flecha gira de su destino anterior al nuevo.
			const v = trazar(actor.anterior, o.pieza, o.val, viejo.pieza, viejo.val);
			const fin = [entre(v.fin[0], r.fin[0], girar), entre(v.fin[1], r.fin[1], girar)];
			const [ax, ay] = r.d.slice(1).split('L')[0].split(' ').map(Number);
			r = { d: `M${ax} ${ay}L${red(fin[0])} ${red(fin[1])}`, fin, angulo: Math.atan2(fin[1] - ay, fin[0] - ax) * 180 / Math.PI, medio: [(ax + fin[0]) / 2, (ay + fin[1]) / 2] };
		}
		else if (viejo) {
			alfa = girar;
		}
		actor.trazo.setAttribute('d', r.d);
		actor.punta?.setAttribute('transform', `translate(${red(r.fin[0])} ${red(r.fin[1])}) rotate(${red(r.angulo)})`);
		actor.peso?.setAttribute('transform', `translate(${red(r.medio[0])} ${red(r.medio[1])})`);
		actor.el.style.opacity = alfa === 1 ? '' : red(alfa * Math.min(o.val.alfa ?? 1, d.val.alfa ?? 1));
	}

	/** Un enlace que se va mira primero a los que se van: su clave puede ser ya de otro. */
	buscar(clave, seVa = false) {
		const [actual, saliente] = [this.actores.get(clave), this.actores.get(`saliente:${clave}`)];
		return seVa ? saliente || actual : actual || saliente;
	}

	/** Señala una pieza mientras se apunta a su valor en el texto. */
	resaltar(id) {
		this.mundo.querySelectorAll('.resaltada').forEach(el => el.classList.remove('resaltada'));
		if (id) {
			for (const actor of this.actores.values()) {
				if (actor.pieza.id === id) {
					actor.el.classList.add('resaltada');
				}
			}
		}
	}

	// ---- Cámara ---------------------------------------------------------------

	encuadrar(caja, suavemente = true) {
		const { clientWidth: ancho, clientHeight: alto } = this.contenedor;
		if (!ancho || !alto) {
			return;
		}
		const c = caja || { x1: -60, y1: -40, x2: 60, y2: 40 };
		const margen = Math.min(36, ancho * 0.05);
		const pie = Math.max(margen, this.pie);
		const cabe = Math.min((ancho - 2 * margen) / Math.max(1, c.x2 - c.x1), (alto - margen - pie) / Math.max(1, c.y2 - c.y1));
		const escala = Math.max(0.2, Math.min(1.3, cabe)) * this.zoomUsuario;
		const meta = {
			escala,
			x: ancho / 2 - ((c.x1 + c.x2) / 2 + this.desvio.x) * escala,
			y: (margen + alto - pie) / 2 - ((c.y1 + c.y2) / 2 + this.desvio.y) * escala
		};
		cancelAnimationFrame(this.pendienteCamara);
		if (!suavemente || !this.camaraPuesta) {
			this.camaraPuesta = true;
			this.ponerCamara(meta);
			return;
		}
		const desde = { ...this.camara };
		const inicio = performance.now();
		const cuadro = ahora => {
			const t = suave((ahora - inicio) / 420);
			this.ponerCamara({ x: entre(desde.x, meta.x, t), y: entre(desde.y, meta.y, t), escala: entre(desde.escala, meta.escala, t) });
			if (t < 1) {
				this.pendienteCamara = requestAnimationFrame(cuadro);
			}
		};
		this.pendienteCamara = requestAnimationFrame(cuadro);
	}

	ponerCamara(c) {
		this.camara = c;
		this.mundo.setAttribute('transform', `translate(${red(c.x)} ${red(c.y)}) scale(${red(c.escala, 1000)})`);
		const paso = 24 * c.escala;
		const trama = this.raiz.querySelector('.trama-puntos');
		trama.setAttribute('patternTransform', `translate(${red(c.x)} ${red(c.y)}) scale(${red(c.escala, 1000)})`);
		this.raiz.classList.toggle('lejos', paso < 13);
	}

	zoom(factor) {
		this.zoomUsuario = Math.max(0.4, Math.min(4, this.zoomUsuario * factor));
		this.encuadrar(this.cajaVisible, !this.sinMovimiento);
	}

	encajar() {
		this.zoomUsuario = 1;
		this.desvio = { x: 0, y: 0 };
		this.encuadrar(this.cajaVisible, !this.sinMovimiento);
	}

	/** De píxeles de la página a unidades del lienzo. */
	aMundo(clientX, clientY) {
		const r = this.raiz.getBoundingClientRect();
		return [(clientX - r.left - this.camara.x) / this.camara.escala, (clientY - r.top - this.camara.y) / this.camara.escala];
	}

	// ---- Ratón y dedos --------------------------------------------------------

	escucharPuntero() {
		const dedos = new Map();
		let gesto = null;
		const piezaDe = e => e.target.closest?.('.pieza');

		this.raiz.addEventListener('pointerdown', e => {
			if (e.button !== 0) {
				return;
			}
			dedos.set(e.pointerId, [e.clientX, e.clientY]);
			this.raiz.setPointerCapture(e.pointerId);
			const pieza = piezaDe(e);
			gesto = { x: e.clientX, y: e.clientY, id: pieza?.dataset.id, movido: false, desvio: { ...this.desvio }, arrastra: false };
			if (dedos.size === 2) {
				const [a, b] = [...dedos.values()];
				gesto = { pellizco: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: this.zoomUsuario, movido: true };
			}
		});
		this.raiz.addEventListener('pointermove', e => {
			if (!dedos.has(e.pointerId) || !gesto) {
				return;
			}
			dedos.set(e.pointerId, [e.clientX, e.clientY]);
			if (gesto.pellizco && dedos.size === 2) {
				const [a, b] = [...dedos.values()];
				this.zoomUsuario = Math.max(0.4, Math.min(4, gesto.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / gesto.pellizco));
				this.encuadrar(this.cajaVisible, false);
				return;
			}
			const [dx, dy] = [e.clientX - gesto.x, e.clientY - gesto.y];
			if (!gesto.movido && Math.hypot(dx, dy) < 5) {
				return;
			}
			if (!gesto.movido) {
				gesto.movido = true;
				gesto.arrastra = Boolean(gesto.id && this.avisos.puedeArrastrar?.(gesto.id));
			}
			if (gesto.arrastra) {
				this.avisos.alArrastrar(gesto.id, ...this.aMundo(e.clientX, e.clientY), false);
			}
			else {
				this.desvio = { x: gesto.desvio.x - dx / this.camara.escala, y: gesto.desvio.y - dy / this.camara.escala };
				this.encuadrar(this.cajaVisible, false);
			}
		});
		const soltar = e => {
			if (!dedos.delete(e.pointerId) || !gesto) {
				return;
			}
			const g = gesto;
			gesto = null;
			if (e.type === 'pointercancel' || g.pellizco) {
				return;
			}
			if (g.arrastra) {
				this.avisos.alArrastrar(g.id, ...this.aMundo(e.clientX, e.clientY), true);
			}
			else if (!g.movido && g.id) {
				this.avisos.alTocar?.(g.id);
			}
			else if (!g.movido) {
				this.avisos.alTocarFondo?.(...this.aMundo(e.clientX, e.clientY));
			}
		};
		this.raiz.addEventListener('pointerup', soltar);
		this.raiz.addEventListener('pointercancel', soltar);
		this.raiz.addEventListener('wheel', e => {
			// La rueda sola desplaza la página; con Ctrl o con el foco aquí, amplía.
			if (e.ctrlKey || document.activeElement === this.raiz) {
				e.preventDefault();
				this.zoomUsuario = Math.max(0.4, Math.min(4, this.zoomUsuario * Math.exp(-e.deltaY / 500)));
				this.encuadrar(this.cajaVisible, false);
			}
		}, { passive: false });
	}
}

function numeros(p) {
	const v = {};
	for (const c of NUMEROS) {
		if (p[c] !== undefined) {
			v[c] = p[c];
		}
	}
	return v;
}

const red = (v, k = 100) => Math.round(v * k) / k;

function defs(id) {
	const puntos = svg('pattern', { id, class: 'trama-puntos', width: 24, height: 24, patternUnits: 'userSpaceOnUse' }, svg('circle', { cx: 12, cy: 12, r: 1.1 }));
	const rayas = svg('pattern', { id: 'rayas', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('path', { d: 'M0 0V7' }));
	return svg('defs', {}, puntos, rayas);
}
