// El laboratorio: lienzo, operaciones, explicación del paso y reproducción.
// No conoce ninguna estructura en concreto; todo lo pregunta a la sesión.

import { h, icono, botonIcono, conFichas } from './dom.js';
import { Escena } from '../motor/escena.js';
import { trocear } from '../nucleo/textos.js';
import { Operaciones } from './operaciones.js';
import { leer, guardar, quiereCalma } from './preferencias.js';

const VELOCIDADES = [[0.5, '0,5×'], [1, '1×'], [1.5, '1,5×'], [2, '2×'], [3, '3×'], [0, 'Sin animación']];

export class Laboratorio {
	/**
	 * @param {Sesion} sesion
	 * @param {object} [opciones] { compacto, alEjecutar, alCambiar }
	 */
	constructor(sesion, opciones = {}) {
		this.sesion = sesion;
		this.opciones = opciones;
		this.prediciendo = false;
		this.aciertos = { bien: 0, total: 0 };
		this.pregunta = null;
		this.reproduciendo = false;
		this.velocidad = leer('velocidad', 1);
		this.verPorque = leer('porque', false);

		this.operaciones = new Operaciones(sesion, (nombre, args) => this.ejecutar(nombre, args));
		this.lienzo = h('div.lienzo');
		this.frase = h('p.frase', { role: 'status' });
		this.caso = h('span.caso', { hidden: true });
		this.porque = h('p.porque', { hidden: true });
		this.botonPorque = h('button.enlace-boton', { type: 'button', 'aria-expanded': 'false', onclick: () => this.alternarPorque() }, '¿Por qué?');
		this.tarjeta = h('div.pregunta', { hidden: true });
		this.subtitulo = h('div.subtitulo', {}, h('div.linea-caso', {}, this.caso, this.botonPorque), this.frase, this.porque, this.tarjeta);
		this.barra = this.crearReproduccion();
		this.zoom = h('div.zoom', { role: 'group', 'aria-label': 'Zoom' },
			botonIcono('menos', 'Alejar', () => this.escena.zoom(1 / 1.25)),
			botonIcono('encajar', 'Encajar en la vista', () => this.escena.encajar()),
			botonIcono('mas', 'Acercar', () => this.escena.zoom(1.25)));
		this.medidores = h('div.medidores', { 'aria-label': 'Trabajo de esta operación' });
		this.marcoLienzo = h('div.marco-lienzo', {}, this.lienzo, this.medidores, this.zoom);
		this.el = h('section.laboratorio', { 'aria-label': 'Laboratorio' }, this.operaciones.el, this.marcoLienzo, this.subtitulo, this.barra);

		this.escena = new Escena(this.lienzo, {
			alTocar: id => this.tocar(id),
			puedeArrastrar: id => Boolean(this.sesion.variante.arrastrar?.(this.sesion.modelo, id)),
			alArrastrar: (id, x, y, fin) => this.arrastrar(id, x, y, fin)
		});
		this.escena.sinMovimiento = this.velocidad === 0 || quiereCalma();
		this.soltar = sesion.alCambiar(() => this.actualizar());
		this.escucharTeclado();
		this.actualizar(false);
	}

	destruir() {
		this.pausar();
		this.soltar();
		this.escena.destruir();
		document.removeEventListener('keydown', this.alTeclear);
		this.el.remove();
	}



	// ---- Acciones -------------------------------------------------------------

	ejecutar(nombre, args) {
		this.pausar();
		this.cerrarPregunta();
		if (this.opciones.alEjecutar) {
			this.opciones.alEjecutar(nombre, args);
			return;
		}
		// Al predecir, la decisión puede estar en el primer paso: se queda justo
		// antes y avanzar() pregunta si hace falta.
		this.sesion.ejecutar(nombre, args, { sinEnsenar: this.prediciendo });
		if (this.prediciendo) {
			this.avanzar();
		}
	}

	/** Mover un vértice no es una operación: solo cambia dónde se dibuja. */
	arrastrar(id, x, y) {
		this.velocidadReal = this.velocidad;
		this.velocidad = 0;
		this.sesion.ajustar({ posiciones: { ...this.sesion.ajustes.posiciones, [id]: [Math.round(x), Math.round(y)] } });
		this.velocidad = this.velocidadReal;
	}

	avanzar() {
		if (this.pregunta) {
			return false;
		}
		if (this.escena.animando) {
			this.escena.completar();
		}
		const proximo = this.sesion.proximo;
		if (this.prediciendo && proximo?.respuesta !== undefined && !this.respondida) {
			this.preguntar(proximo);
			return false;
		}
		this.respondida = false;
		return this.sesion.avanzar();
	}

	retroceder() {
		this.pausar();
		this.cerrarPregunta();
		this.sesion.retroceder();
	}

	irA(paso) {
		this.pausar();
		this.cerrarPregunta();
		this.sesion.irA(paso);
	}

	// ---- Reproducir -----------------------------------------------------------

	alternar() {
		if (this.reproduciendo) {
			this.pausar();
		}
		else {
			this.reproducir();
		}
	}

	async reproducir() {
		if (!this.sesion.puedeAvanzar) {
			this.sesion.irA(1);
		}
		this.reproduciendo = true;
		const turno = this.turno = (this.turno || 0) + 1;
		this.pintarReproduccion();
		const vivo = () => this.reproduciendo && this.turno === turno;
		while (vivo()) {
			await this.animacion;
			// Tiempo para leer la frase antes de que cambie el dibujo.
			const letras = this.frase.textContent.length;
			await espera(Math.min(4500, 900 + 45 * letras) / (this.velocidad || 1));
			if (!vivo() || !this.avanzar()) {
				break;
			}
		}
		if (this.turno === turno) {
			this.pausar();
		}
	}

	pausar() {
		this.reproduciendo = false;
		this.pintarReproduccion();
	}

	// ---- Predecir -------------------------------------------------------------

	alternarPrediccion(encender = !this.prediciendo) {
		this.prediciendo = encender;
		this.aciertos = { bien: 0, total: 0 };
		this.cerrarPregunta();
		this.pintarReproduccion();
	}

	preguntar(proximo) {
		const { pregunta } = this.sesion.estructura.textos[proximo.clave];
		this.pregunta = proximo;
		this.pausar();
		const opciones = (pregunta.opciones || proximo.respuesta.opciones).map((o, i) => h('button.boton', { type: 'button', onclick: () => this.responder(i) }, conFichas(trocear(o, proximo.datos))));
		// Con tres o más opciones se barajan, para que la buena no esté siempre en el mismo sitio.
		this.ordenOpciones = opciones.map((_, i) => i);
		if (opciones.length > 2) {
			barajar(this.ordenOpciones);
		}
		this.tarjeta.replaceChildren(
			h('p.pregunta-texto', {}, h('strong', {}, '¿Qué pasará ahora? '), conFichas(trocear(pregunta.t, proximo.datos), id => this.escena.resaltar(id))),
			h('div.pregunta-opciones', {}, this.ordenOpciones.map(i => opciones[i])),
			h('p.pregunta-respuesta', { role: 'status', hidden: true })
		);
		this.tarjeta.hidden = false;
		this.subtitulo.classList.add('preguntando');
		opciones[this.ordenOpciones[0]].focus({ preventScroll: true });
		this.pintarReproduccion();
	}

	responder(i) {
		const { respuesta, clave, datos } = this.pregunta;
		const correcta = typeof respuesta === 'object' ? respuesta.correcta : respuesta;
		const pintados = [...this.tarjeta.querySelectorAll('.pregunta-opciones button')];
		const botones = this.ordenOpciones.map((_, k) => pintados[this.ordenOpciones.indexOf(k)]);
		const bien = i === correcta;
		if (!this.yaFallo) {
			this.aciertos.total++;
			this.aciertos.bien += bien ? 1 : 0;
		}
		const texto = this.sesion.estructura.textos[clave];
		const salida = this.tarjeta.querySelector('.pregunta-respuesta');
		botones[i].classList.add(bien ? 'acierto' : 'fallo');
		if (!bien && !this.yaFallo && botones.length > 2) {
			this.yaFallo = true;
			botones[i].disabled = true;
			salida.textContent = 'No es esa. Mira bien el dibujo y prueba otra vez.';
			salida.hidden = false;
			return;
		}
		botones.forEach((b, k) => {
			b.disabled = true;
			if (k === correcta) {
				b.classList.add('acierto');
			}
		});
		this.yaFallo = false;
		salida.replaceChildren(h('strong', {}, bien ? 'Sí. ' : 'No. '), ...conFichas(trocear(texto.porque || texto.t, datos)));
		salida.hidden = false;
		const seguir = h('button.boton.principal', { type: 'button', onclick: () => {
			this.cerrarPregunta();
			this.respondida = true;
			this.avanzar();
		} }, 'Verlo');
		this.tarjeta.append(seguir);
		seguir.focus({ preventScroll: true });
		this.pintarReproduccion();
	}

	cerrarPregunta() {
		this.pregunta = null;
		this.yaFallo = false;
		this.respondida = false;
		this.tarjeta.hidden = true;
		this.subtitulo.classList.remove('preguntando');
	}

	// ---- Pintar ---------------------------------------------------------------

	actualizar(animar = true) {
		const { sesion } = this;
		const cuadro = sesion.cuadro;
		// Primero los contadores: el dibujo se encuadra dejándoles el sitio que ocupan.
		this.pintarMedidores(cuadro);
		const encima = getComputedStyle(this.medidores).position === 'absolute';
		this.escena.pie = encima ? Math.max(this.escena.pie, 48, this.medidores.offsetHeight + 20) : 48;
		this.animacion = this.escena.mostrar(cuadro.figura, {
			animar: animar && this.velocidad !== 0, velocidad: this.velocidad || 1, encuadre: this.encuadreDe()
		});
		this.escena.raiz.setAttribute('aria-label', cuadro.descripcion || 'Dibujo de la estructura');
		this.pintarFrase(cuadro);
		this.pintarReproduccion();
		this.opciones.alCambiar?.();
	}

	/** La vista no cambia durante una operación: cabe todo lo que va a pasar. */
	encuadreDe() {
		const { sesion } = this;
		const cajas = (sesion.operacion < 0 ? [sesion.cuadroInicial] : sesion.traza).map(c => c.figura.caja).filter(Boolean);
		if (cajas.length === 0) {
			return null;
		}
		return {
			x1: Math.min(...cajas.map(c => c.x1)), y1: Math.min(...cajas.map(c => c.y1)),
			x2: Math.max(...cajas.map(c => c.x2)), y2: Math.max(...cajas.map(c => c.y2))
		};
	}

	pintarFrase(cuadro) {
		const senalar = id => this.escena.resaltar(id);
		if (!cuadro.clave) {
			this.frase.replaceChildren('Elige una operación para empezar, o abre un ejemplo.');
			this.caso.hidden = this.botonPorque.hidden = this.porque.hidden = true;
			return;
		}
		const texto = this.sesion.estructura.textos[cuadro.clave];
		this.frase.replaceChildren(...conFichas(trocear(texto.t, cuadro.datos), senalar));
		this.caso.textContent = texto.caso || '';
		this.caso.hidden = !texto.caso;
		this.botonPorque.hidden = !texto.porque;
		this.botonPorque.setAttribute('aria-expanded', String(this.verPorque));
		this.porque.hidden = !texto.porque || !this.verPorque;
		this.porque.replaceChildren(...(texto.porque ? conFichas(trocear(texto.porque, cuadro.datos), senalar) : []));
	}

	alternarPorque() {
		this.verPorque = !this.verPorque;
		guardar('porque', this.verPorque);
		this.pintarFrase(this.sesion.cuadro);
	}

	pintarMedidores(cuadro) {
		const nombres = this.sesion.nombresContadores;
		this.medidores.replaceChildren(...Object.entries(cuadro.cuenta).filter(([, n]) => n > 0).map(([k, n]) => h('span.medidor', {}, nombres(k), ' ', h('b', {}, n))));
	}

	crearReproduccion() {
		this.botones = {
			inicio: botonIcono('inicio', 'Primer paso (Inicio)', () => this.irA(1)),
			atras: h('button.boton.paso', { type: 'button', title: 'Paso anterior (flecha izquierda)', onclick: () => this.retroceder() }, icono('atras'), h('span', {}, 'Anterior')),
			jugar: botonIcono('reproducir', 'Reproducir (Espacio)', () => this.alternar(), 'jugar'),
			adelante: h('button.boton.principal.paso', { type: 'button', title: 'Paso siguiente (flecha derecha)', onclick: () => { this.pausar(); this.avanzar(); } }, h('span', {}, 'Siguiente'), icono('adelante')),
			fin: botonIcono('fin', 'Último paso (Fin)', () => this.irA(Infinity))
		};
		this.linea = h('input.linea-tiempo', { type: 'range', min: 1, max: 1, value: 1, 'aria-label': 'Paso de la operación', oninput: () => this.irA(Number(this.linea.value)) });
		this.contador = h('span.contador');
		this.selectorVelocidad = h('select.campo.velocidad', {
			'aria-label': 'Velocidad', title: 'Velocidad', onchange: e => {
				this.velocidad = Number(e.target.value);
				this.escena.sinMovimiento = this.velocidad === 0 || quiereCalma();
				guardar('velocidad', this.velocidad);
			}
		}, VELOCIDADES.map(([v, t]) => h('option', { value: v, selected: v === this.velocidad }, t)));
		this.interruptor = h('button.interruptor', { type: 'button', 'aria-pressed': 'false', title: 'Antes de cada decisión te pregunta qué va a pasar', onclick: () => this.alternarPrediccion() }, 'Predecir');
		return h('div.reproduccion', { role: 'toolbar', 'aria-label': 'Reproducción' },
			h('div.botones-paso', {}, this.botones.inicio, this.botones.atras, this.botones.jugar, this.botones.adelante, this.botones.fin),
			h('div.avance', {}, this.linea, this.contador),
			h('div.modos', {}, !this.opciones.compacto && this.interruptor, this.selectorVelocidad));
	}

	pintarReproduccion() {
		if (!this.barra) {
			return;
		}
		const { sesion } = this;
		const total = sesion.operacion < 0 ? 0 : sesion.traza.length;
		const cola = sesion.historial.length - sesion.operacion - 1;
		this.linea.max = Math.max(1, total);
		this.linea.value = sesion.paso;
		this.linea.disabled = total < 2;
		this.linea.style.setProperty('--avance', `${total > 1 ? ((sesion.paso - 1) / (total - 1)) * 100 : 0}%`);
		this.linea.setAttribute('aria-valuetext', `Paso ${sesion.paso} de ${total}`);
		this.contador.replaceChildren(total ? `Paso ${sesion.paso} de ${total}` : 'Sin pasos', cola > 0 ? h('small', {}, ` y ${cola} ${cola === 1 ? 'operación más' : 'operaciones más'}`) : '');
		this.botones.inicio.disabled = sesion.paso <= 1;
		this.botones.atras.disabled = !sesion.puedeRetroceder;
		this.botones.adelante.disabled = !sesion.puedeAvanzar || Boolean(this.pregunta);
		this.botones.fin.disabled = sesion.paso >= total;
		this.botones.jugar.disabled = total === 0 || Boolean(this.pregunta);
		const titulo = this.reproduciendo ? 'Pausar (Espacio)' : 'Reproducir (Espacio)';
		this.botones.jugar.replaceChildren(icono(this.reproduciendo ? 'pausa' : 'reproducir'));
		this.botones.jugar.title = titulo;
		this.botones.jugar.setAttribute('aria-label', titulo);
		this.interruptor.setAttribute('aria-pressed', String(this.prediciendo));
		this.interruptor.textContent = this.prediciendo && this.aciertos.total ? `Predecir ${this.aciertos.bien}/${this.aciertos.total}` : 'Predecir';
	}

	tocar(id) {
		const pieza = [...this.sesion.cuadro.figura.piezas.values()].find(p => p.id === id && (p.texto || p.campos));
		const texto = pieza?.texto || pieza?.campos?.find(c => c.nombre === 'dato')?.texto;
		this.operaciones.recibir(id, texto);
	}

	// ---- Teclado --------------------------------------------------------------

	escucharTeclado() {
		let conTab = false;
		document.addEventListener('pointerdown', () => { conTab = false; });
		this.alTeclear = e => {
			if (e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) {
				return;
			}
			if (e.key === 'Tab') {
				conTab = true;
				return;
			}
			const foco = document.activeElement;
			if (e.key === 'Escape') {
				this.operaciones.cerrar(true);
				return;
			}
			if (foco?.tagName === 'SELECT' || foco?.type === 'range' || foco?.type === 'search' || (foco?.tagName === 'INPUT' && foco.type === 'text' && foco.value !== '')) {
				return;
			}
			// Con el tabulador, Espacio pulsa el botón enfocado; con ratón, reproduce.
			if (e.key === ' ' && conTab && foco && foco !== document.body && foco.tagName !== 'INPUT') {
				return;
			}
			const accion = {
				ArrowRight: () => { this.pausar(); this.avanzar(); }, ArrowLeft: () => this.retroceder(), ' ': () => this.alternar(), Home: () => this.irA(1), End: () => this.irA(Infinity),
				'+': () => this.escena.zoom(1.25), '-': () => foco?.tagName !== 'INPUT' && this.escena.zoom(1 / 1.25), 0: () => foco?.tagName !== 'INPUT' && this.escena.encajar()
			}[e.key];
			if (accion && !(foco?.tagName === 'INPUT' && !e.key.startsWith('Arrow') && e.key !== ' ' && e.key !== 'Home' && e.key !== 'End')) {
				e.preventDefault();
				accion();
			}
		};
		document.addEventListener('keydown', this.alTeclear);
	}
}

const espera = ms => new Promise(listo => setTimeout(listo, ms));

/** Desordena sin preferir ningún orden (Fisher-Yates). */
function barajar(lista) {
	for (let i = lista.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[lista[i], lista[j]] = [lista[j], lista[i]];
	}
}
