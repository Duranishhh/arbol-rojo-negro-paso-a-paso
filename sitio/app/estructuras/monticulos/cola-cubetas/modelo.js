import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAXIMO = 10;

/** Sin la I ni la O, que parecen un uno y un cero, ni la Y, que en una frase parece una conjunción. */
const NOMBRES = [...'ABCDEFGHJKLMNPQRSTUVWXZ'];

/** Con más cubetas vacías seguidas que estas, el recorrido se resume. */
const VACIAS_UNA_A_UNA = 3;

/** Lo que comparten las dos: tareas con un número, repartidas en cubetas. */
class ConCubetas extends Modelo {
	empezar(cuantas) {
		this.cubetas = Array.from({ length: cuantas }, () => []);
		this.llegadas = 0;
		// La tarea que está fuera de las cubetas: llega, sale o cambia de sitio.
		this.fuera = null;
	}

	get enEspera() {
		return this.cubetas.flat();
	}

	nueva(prioridad) {
		const dentro = new Set(this.enEspera.map(t => t.v));
		let nombre;
		do {
			nombre = NOMBRES[this.llegadas % NOMBRES.length];
			this.llegadas++;
		} while (dentro.has(nombre));
		return { id: this.id('t'), v: nombre, prioridad };
	}

	/** Lo que las frases dicen de una tarea. */
	ficha(tarea) {
		return { valor: tarea, suya: tarea.prioridad };
	}

	nombre(cubeta) {
		return `cubeta[${cubeta}]`;
	}

	nombres(desde, hasta) {
		return Array.from({ length: hasta - desde }, (_, i) => this.nombre(desde + i));
	}

	insertar({ valor: prioridad }) {
		const llena = this.enEspera.length >= MAXIMO;
		const tarea = this.nueva(prioridad);
		this.fuera = { tarea, sobre: this.sitioDeLlegada(prioridad), papel: 'llega' };
		if (llena) {
			this.paso('tope', { valor: tarea, maximo: MAXIMO }, { borrar: [tarea] });
		}
		else if (this.cubetaDe(prioridad) < 0) {
			this.rechazar(tarea);
		}
		else {
			this.paso('insertar.llega', this.ficha(tarea), { nuevo: [tarea] });
			this.guardar(tarea);
		}
		this.fuera = null;
	}

	/** Con un número menor, la tarea saldrá antes. Es lo que en los libros se llama «disminuir la clave». */
	adelantar({ tarea: id, valor: prioridad }) {
		const tarea = this.enEspera.find(t => t.id === id);
		if (!tarea) {
			this.paso('adelantar.nadie');
			return;
		}
		if (prioridad >= tarea.prioridad) {
			this.paso('adelantar.no', { ...this.ficha(tarea), nueva: prioridad }, { activo: [tarea] });
			return;
		}
		const destino = this.cubetaDe(prioridad);
		if (destino < 0) {
			this.paso('radix.adelantar.baja', { valor: tarea, nueva: prioridad, suelo: this.suelo }, { activo: [tarea] });
			return;
		}
		this.cambiarNumero(tarea, prioridad, destino);
		this.fuera = null;
	}

	cambiarNumero(tarea, prioridad, destino) {
		const origen = this.cubetas.findIndex(c => c.includes(tarea));
		const antes = tarea.prioridad;
		tarea.prioridad = prioridad;
		if (origen === destino) {
			this.paso('radix.adelantar.misma', { ...this.ficha(tarea), antes, cubeta: origen, tramo: this.tramoEscrito(origen) }, { activo: [tarea] });
			return;
		}
		this.quitar(tarea, origen, 'cambia');
		this.paso('adelantar.sale', { ...this.ficha(tarea), antes, cubeta: origen }, { activo: [tarea] });
		this.guardar(tarea);
	}

	quitar(tarea, cubeta, papel) {
		this.cubetas[cubeta] = this.cubetas[cubeta].filter(t => t !== tarea);
		this.fuera = { tarea, sobre: cubeta, papel };
	}

	/** Dentro de una cubeta se entra por el final. */
	poner(tarea, cubeta) {
		this.cubetas[cubeta].push(tarea);
		this.fuera = null;
		this.contar('movimientos');
	}

	extraer() {
		if (this.enEspera.length === 0) {
			this.paso('vacia');
			return;
		}
		this.sacarMenor();
		this.fuera = null;
	}

	contenido() {
		const ocupadas = this.cubetas.map((c, i) => [c, i]).filter(([c]) => c.length > 0);
		if (ocupadas.length === 0) {
			return 'No espera ninguna tarea.';
		}
		return ocupadas.map(([c, i]) => `Cubeta ${i}: ${enumerar(c.map(t => `${t.v} (${t.prioridad})`))}.`).join(' ');
	}
}

// ---- Una cubeta por número ------------------------------------------------------

/** El cursor se queda en la última cubeta mirada: antes de ella no hay nada. */
export class UnaPorNumero extends ConCubetas {
	crear({ cubetas = 8 } = {}) {
		this.empezar(cubetas);
		this.cursor = 0;
	}

	cubetaDe(prioridad) {
		return prioridad < this.cubetas.length ? prioridad : -1;
	}

	sitioDeLlegada(prioridad) {
		return Math.min(prioridad, this.cubetas.length - 1);
	}

	rechazar(tarea) {
		this.paso('cubetas.sinCubeta', { ...this.ficha(tarea), ultima: this.cubetas.length - 1 }, { borrar: [tarea] });
	}

	guardar(tarea) {
		const cubeta = tarea.prioridad;
		const delante = this.cubetas[cubeta].at(-1);
		this.poner(tarea, cubeta);
		const datos = { ...this.ficha(tarea), cubeta };
		const marcas = { nuevo: [tarea], activo: [this.nombre(cubeta)] };
		if (delante) {
			this.paso('cubetas.entra.detras', { ...datos, delante }, marcas);
		}
		else {
			this.paso('cubetas.entra', datos, marcas);
		}
		// Desde la cubeta 0 no se puede retroceder: no hay nada que decidir.
		if (this.cursor > 0) {
			this.revisarCursor(tarea);
		}
	}

	revisarCursor(tarea) {
		const antes = this.cursor;
		const retrocede = tarea.prioridad < antes;
		if (retrocede) {
			this.cursor = tarea.prioridad;
		}
		this.paso(retrocede ? 'cubetas.cursor.retrocede' : 'cubetas.cursor.quieto', { ...this.ficha(tarea), antes }, { activo: [this.nombre(this.cursor)] }, { respuesta: retrocede ? 0 : 1 });
	}

	sacarMenor() {
		this.avanzarCursor();
		const cola = this.cubetas[this.cursor];
		const [tarea, ...resto] = cola;
		const dudosas = this.quienesPodrianSalir(cola);
		this.quitar(tarea, this.cursor, 'sale');
		const datos = { ...this.ficha(tarea), cubeta: this.cursor };
		const marcas = { borrar: [tarea], activo: [this.nombre(this.cursor)] };
		if (resto.length === 0) {
			this.paso('cubetas.sale.unica', datos, marcas);
			return;
		}
		dudosas.forEach((t, i) => { datos[`duda${i}`] = t; });
		this.paso('cubetas.sale', { ...datos, siguiente: resto[0] }, marcas, { respuesta: { correcta: dudosas.indexOf(tarea), opciones: dudosas.map((_, i) => `{duda${i}}`) } });
	}

	/** Opciones para la pregunta: la primera y la última de la cubeta, y la última de todas. */
	quienesPodrianSalir(cola) {
		return [...new Set([cola[0], cola.at(-1), this.enEspera.at(-1)])].sort((a, b) => (a.v < b.v ? -1 : 1));
	}

	avanzarCursor() {
		const inicio = this.cursor;
		const destino = this.cubetas.findIndex((c, i) => i >= inicio && c.length > 0);
		const sueltas = destino - inicio > VACIAS_UNA_A_UNA ? 1 : destino - inicio;
		this.contar('miradas', destino - inicio + 1);
		for (let i = 0; i < sueltas; i++) {
			this.cursor++;
			this.paso('cubetas.avanza', { vacia: this.cursor - 1, cubeta: this.cursor }, { descartado: this.nombres(inicio, this.cursor) });
		}
		if (this.cursor < destino) {
			const vacias = Array.from({ length: destino - this.cursor }, (_, i) => this.cursor + i);
			this.cursor = destino;
			this.paso('cubetas.avanza.varias', { vacias, cubeta: destino }, { descartado: this.nombres(inicio, destino) });
		}
	}

	describir() {
		return `${this.contenido()} El cursor está en la cubeta ${this.cursor}.`;
	}
}

// ---- Montículo radix --------------------------------------------------------------

/**
 * Reparte los números de «de» a «a» entre las primeras cubetas. Las dos primeras
 * guardan un solo número; después, cada una el doble que la anterior.
 */
export function repartirTramo(cuantas, de, a) {
	let inicio = de;
	return Array.from({ length: cuantas }, (_, i) => {
		if (inicio > a) {
			return null;
		}
		const fin = Math.min(a, inicio + 2 ** Math.max(0, i - 1) - 1);
		const tramo = { de: inicio, a: fin };
		inicio = fin + 1;
		return tramo;
	});
}

/** Los tramos van seguidos desde el suelo, que es el último número que salió. */
export class Radix extends ConCubetas {
	crear({ mayor = 31 } = {}) {
		this.mayor = mayor;
		this.empezar(Math.log2(mayor + 1) + 1);
		this.ponerAlPrincipio();
	}

	ponerAlPrincipio() {
		this.suelo = 0;
		this.tramos = repartirTramo(this.cubetas.length, 0, this.mayor);
	}

	cubetaDe(prioridad) {
		return this.tramos.findIndex(t => t && prioridad >= t.de && prioridad <= t.a);
	}

	/** En medio, para no desvelar en qué cubeta va a caer. */
	sitioDeLlegada() {
		return Math.floor(this.cubetas.length / 2);
	}

	tramoEscrito(cubeta) {
		const { de, a } = this.tramos[cubeta];
		return de === a ? `solo el ${de}` : `del ${de} al ${a}`;
	}

	rechazar(tarea) {
		if (tarea.prioridad > this.mayor) {
			this.paso('radix.grande', { ...this.ficha(tarea), mayor: this.mayor }, { borrar: [tarea] });
			return;
		}
		this.paso('radix.baja', { ...this.ficha(tarea), suelo: this.suelo }, { borrar: [tarea] });
	}

	guardar(tarea) {
		this.colocar(tarea, 'radix.entra', 'nuevo');
	}

	/** Mete la tarea en la cubeta de su tramo y lo cuenta. */
	colocar(tarea, clave, estado) {
		const cubeta = this.cubetaDe(tarea.prioridad);
		const posibles = this.cubetasParecidas(cubeta);
		this.poner(tarea, cubeta);
		const datos = { ...this.ficha(tarea), cubeta, tramo: this.tramoEscrito(cubeta) };
		posibles.forEach((c, i) => { datos[`duda${i}`] = c; });
		this.paso(clave, datos, { [estado]: [tarea], activo: [this.nombre(cubeta)] },
			posibles.length > 1 ? { respuesta: { correcta: posibles.indexOf(cubeta), opciones: posibles.map((_, i) => `En la {duda${i}}`) } } : {});
	}

	/** La cubeta buena y las dos más cercanas que tengan tramo. */
	cubetasParecidas(cubeta) {
		return this.tramos.flatMap((t, i) => (t ? [i] : []))
			.sort((a, b) => Math.abs(a - cubeta) - Math.abs(b - cubeta))
			.slice(0, 3)
			.sort((a, b) => a - b);
	}

	sacarMenor() {
		const cubeta = this.cubetas.findIndex(c => c.length > 0);
		this.contar('miradas', cubeta + 1);
		if (cubeta > 0) {
			this.repartir(cubeta);
		}
		const [tarea] = this.cubetas[0];
		this.quitar(tarea, 0, 'sale');
		this.paso(cubeta > 0 ? 'radix.sale' : 'radix.sale.directa', this.ficha(tarea), { borrar: [tarea], activo: [this.nombre(0)] });
	}

	/** Las tareas de una cubeta ancha pasan a otras más estrechas, y las menores acaban en la 0. */
	repartir(cubeta) {
		const menor = this.buscarMenor(cubeta);
		this.suelo = menor.prioridad;
		const { a } = this.tramos[cubeta];
		this.tramos.splice(0, cubeta + 1, ...repartirTramo(cubeta, this.suelo, a), null);
		const conTramo = this.nombres(0, cubeta).filter((_, i) => this.tramos[i]);
		this.paso(this.suelo === a ? 'radix.tramos.una' : 'radix.tramos', { ...this.ficha(menor), cubeta, fin: a }, { activo: conTramo });
		for (const tarea of [...this.cubetas[cubeta]]) {
			this.quitar(tarea, cubeta, 'cambia');
			if (tarea.prioridad === this.suelo) {
				this.poner(tarea, 0);
				this.paso('radix.reparte.suelo', this.ficha(tarea), { activo: [tarea, this.nombre(0)] });
			}
			else {
				this.colocar(tarea, 'radix.reparte', 'activo');
			}
		}
	}

	buscarMenor(cubeta) {
		const tareas = this.cubetas[cubeta];
		const { de, a } = this.tramos[cubeta];
		const datos = { cubeta, tramo: this.tramoEscrito(cubeta) };
		const marcas = { activo: [this.nombre(cubeta)], descartado: this.nombres(0, cubeta) };
		if (tareas.length === 1) {
			this.paso('radix.busca.una', { ...datos, ...this.ficha(tareas[0]) }, marcas);
			return tareas[0];
		}
		if (de === a) {
			this.paso('radix.busca.iguales', { cubeta, suya: de }, marcas);
			return tareas[0];
		}
		this.paso('radix.busca', datos, marcas);
		const menor = tareas.reduce((mejor, t) => (t.prioridad < mejor.prioridad ? t : mejor));
		this.contar('comparaciones', tareas.length - 1);
		const hayMas = this.cubetas.slice(cubeta + 1).some(c => c.length > 0);
		this.paso(hayMas ? 'radix.menor' : 'radix.menor.solas', { suya: menor.prioridad, cuantas: tareas.length, cubeta }, { comparando: tareas }, hayMas ? { respuesta: 0 } : {});
		return menor;
	}

	vaciar() {
		this.cubetas = this.cubetas.map(() => []);
		this.ponerAlPrincipio();
		this.paso('radix.vaciar');
	}

	describir() {
		return `${this.contenido()} El suelo es ${this.suelo}.`;
	}
}
