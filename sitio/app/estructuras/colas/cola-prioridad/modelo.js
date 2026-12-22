import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 8;
export const MENOS_URGENTE = 9;

/** Por orden alfabético: así el nombre de cada persona dice también quién llegó antes. */
const NOMBRES = [
	'Ana', 'Blas', 'Cora', 'Dani', 'Eva', 'Fran', 'Gema', 'Hugo', 'Inés', 'Juan', 'Kira', 'Leo', 'Mar',
	'Nico', 'Olga', 'Paco', 'Quim', 'Rita', 'Saúl', 'Tina', 'Unai', 'Vera', 'Wen', 'Xana', 'Yago', 'Zoe'
];

/** Lo que comparten las tres: quién llega, quién está fuera y quién ha salido ya. */
class ColaPrioridad extends Modelo {
	empezar() {
		this.llegadas = 0;
		// Quien está fuera de la cola: el que llega y aún no tiene sitio, o el que sale.
		this.fuera = null;
		// Al sacarlos a todos, en el orden en que salieron.
		this.salidos = [];
	}

	despejar() {
		this.fuera = null;
		this.salidos = [];
	}

	persona(prioridad) {
		const dentro = new Set(this.enEspera.map(p => p.v));
		let nombre;
		do {
			nombre = NOMBRES[this.llegadas % NOMBRES.length];
			this.llegadas++;
		} while (dentro.has(nombre));
		return { id: this.id('p'), v: nombre, prioridad, turno: this.llegadas };
	}

	/** Lo que las frases dicen de alguien. */
	ficha(persona) {
		return { valor: persona, suya: persona.prioridad };
	}

	sacar() {
		this.despejar();
		if (this.enEspera.length === 0) {
			this.paso('vacia');
			return;
		}
		this.sacarUno();
		this.fuera = null;
	}

	ver() {
		this.despejar();
		if (this.enEspera.length === 0) {
			this.paso('vacia');
			return;
		}
		this.verUno();
	}

	sacarTodos() {
		this.despejar();
		if (this.enEspera.length === 0) {
			this.paso('vacia');
			return;
		}
		this.sacarSeguidos();
	}
}

// ---- Sobre un arreglo ---------------------------------------------------------

/** Las personas ocupan casillas seguidas desde la 0. */
class EnArreglo extends ColaPrioridad {
	crear({ capacidad = MAXIMO } = {}) {
		this.empezar();
		this.casillas = Array(capacidad).fill(null);
	}

	get enEspera() {
		return this.casillas.filter(Boolean);
	}

	insertar({ valor: prioridad }) {
		this.despejar();
		const { length: cuantos } = this.enEspera;
		const persona = this.persona(prioridad);
		if (cuantos === this.casillas.length) {
			this.fuera = { persona, sobre: cuantos - 1, papel: 'llega' };
			this.paso('llena', { ...this.ficha(persona), capacidad: cuantos }, { borrar: [persona] });
			this.fuera = null;
		}
		else if (cuantos === 0) {
			this.colocar(persona, 0);
			this.paso('insertar.primero', this.ficha(persona), { nuevo: [persona] });
		}
		else {
			this.fuera = { persona, sobre: cuantos, papel: 'llega' };
			this.hacerSitio(persona, cuantos);
		}
	}

	colocar(persona, posicion) {
		this.casillas[posicion] = persona;
		this.fuera = null;
		this.contar('movimientos');
	}

	mover(desde, hasta) {
		this.casillas[hasta] = this.casillas[desde];
		this.casillas[desde] = null;
		this.contar('movimientos');
	}

	sacarUno() {
		const [primera, segunda] = this.enEspera;
		if (segunda) {
			this.sacarElegido();
			return;
		}
		this.casillas[0] = null;
		this.fuera = { persona: primera, sobre: 0, papel: 'sale' };
		this.paso('sacar.unico', this.ficha(primera), { borrar: [primera] });
	}

	/** Con una sola persona no hay ningún orden que enseñar. */
	sacarSeguidos() {
		if (this.enEspera.length > 1) {
			this.sacarVarios();
			return;
		}
		this.salidos = this.enEspera;
		this.casillas.fill(null);
		this.paso('sacar.unico', this.ficha(this.salidos[0]), { activo: this.salidos });
	}
}

/** Se guarda por orden de llegada. Entrar es inmediato; para sacar hay que mirar a todos. */
export class SinOrden extends EnArreglo {
	crear(parametros) {
		super.crear(parametros);
		// Posición de quien va ganando mientras se busca al más urgente.
		this.ganando = null;
	}

	hacerSitio(persona, libre) {
		this.paso('sinOrden.insertar.llega', this.ficha(persona), { nuevo: [persona] });
		this.colocar(persona, libre);
		this.paso('sinOrden.insertar.entra', { ...this.ficha(persona), posicion: libre }, { nuevo: [persona] }, { respuesta: 0 });
	}

	sacarElegido() {
		const posicion = this.buscar();
		const persona = this.casillas[posicion];
		this.casillas[posicion] = null;
		this.fuera = { persona, sobre: posicion, papel: 'sale' };
		const detras = this.casillas.slice(posicion + 1).filter(Boolean);
		this.paso(detras.length > 0 ? 'sinOrden.sacar.sale' : 'sinOrden.sacar.final', { ...this.ficha(persona), comparaciones: this.cuenta.comparaciones }, { borrar: [persona] });
		if (detras.length > 0) {
			this.cerrarHueco(posicion);
			this.paso('sinOrden.sacar.corren', { valor: persona }, { borrar: [persona], activo: detras });
		}
	}

	/** Recorre las casillas quedándose con quien gana. Devuelve su posición. */
	buscar() {
		const personas = this.enEspera;
		this.ganando = 0;
		this.paso('sinOrden.buscar.inicio', this.ficha(personas[0]), { activo: [personas[0]] }, { respuesta: 1 });
		for (let i = 1; i < personas.length; i++) {
			const mejor = personas[this.ganando];
			const otro = personas[i];
			this.contar('comparaciones');
			const resultado = this.comparar(otro, mejor);
			if (resultado === 'gana') {
				this.ganando = i;
			}
			this.paso(`sinOrden.buscar.${resultado}`, { mejor, suya: mejor.prioridad, otro, otra: otro.prioridad }, { comparando: [mejor, otro] }, resultado === 'empate' ? { respuesta: 0 } : {});
		}
		const posicion = this.ganando;
		this.ganando = null;
		return posicion;
	}

	/** Qué pasa con quien iba ganando. En un empate sigue, porque llegó antes. */
	comparar(otro, mejor) {
		if (otro.prioridad === mejor.prioridad) {
			return 'empate';
		}
		return otro.prioridad < mejor.prioridad ? 'gana' : 'sigue';
	}

	/** Todos los de detrás avanzan una casilla: así siguen en el orden en que llegaron. */
	cerrarHueco(posicion) {
		for (let i = posicion + 1; i < this.casillas.length && this.casillas[i]; i++) {
			this.mover(i, i - 1);
		}
	}

	verUno() {
		const personas = this.enEspera;
		if (personas.length === 1) {
			this.paso('ver.unico', { valor: personas[0] }, { encontrado: personas });
			return;
		}
		const persona = personas[this.buscar()];
		this.paso('sinOrden.ver', this.ficha(persona), { encontrado: [persona] });
	}

	/** Cada búsqueda se cuenta en un solo paso: por dentro ya se vio en sacar(). */
	sacarVarios() {
		for (let quedan = this.enEspera; quedan.length > 0; quedan = this.enEspera) {
			const persona = quedan.reduce((mejor, otro) => (otro.prioridad < mejor.prioridad ? otro : mejor));
			if (quedan.length > 1) {
				this.contar('comparaciones', quedan.length - 1);
			}
			const posicion = quedan.indexOf(persona);
			this.casillas[posicion] = null;
			this.cerrarHueco(posicion);
			this.salidos.push(persona);
			this.paso(quedan.length > 1 ? 'sinOrden.todos.sale' : 'sinOrden.todos.ultimo', { ...this.ficha(persona), cuantas: quedan.length }, { activo: [persona] });
		}
		this.paso('sinOrden.todos.fin', { comparaciones: this.cuenta.comparaciones });
	}

	describir() {
		return this.enEspera.length === 0 ? 'No espera nadie.' : `Por orden de llegada: ${enLista(this.enEspera)}.`;
	}
}

/**
 * Siempre en orden, con el más urgente a la derecha del todo: quitar el último de
 * un arreglo no obliga a mover a nadie. El trabajo se hace al entrar.
 */
export class Ordenada extends EnArreglo {
	/** «hueco» es la casilla libre. Va hacia la izquierda mientras alguien deba salir antes. */
	hacerSitio(persona, libre) {
		let hueco = libre;
		this.paso('ordenada.insertar.llega', { ...this.ficha(persona), vecino: this.casillas[hueco - 1] }, { nuevo: [persona] });
		while (hueco > 0 && this.saleAntes(this.casillas[hueco - 1], persona)) {
			this.mover(hueco - 1, hueco);
			hueco--;
			this.fuera.sobre = hueco;
			const vecino = this.casillas[hueco + 1];
			const clave = vecino.prioridad === persona.prioridad ? 'ordenada.insertar.empate' : 'ordenada.insertar.corre';
			this.compararCon(vecino, persona, clave, 0);
		}
		if (hueco > 0) {
			this.compararCon(this.casillas[hueco - 1], persona, 'ordenada.insertar.para', 1);
		}
		else {
			this.paso('ordenada.insertar.tope', { valor: persona }, { nuevo: [persona] });
		}
		this.colocar(persona, hueco);
		this.paso('ordenada.insertar.entra', { valor: persona, posicion: hueco }, { nuevo: [persona] });
	}

	/** Con la misma prioridad sale antes quien ya estaba dentro. */
	saleAntes(quienEsta, quienLlega) {
		return quienEsta.prioridad <= quienLlega.prioridad;
	}

	compararCon(vecino, persona, clave, respuesta) {
		this.contar('comparaciones');
		this.paso(clave, { ...this.ficha(persona), vecino, otra: vecino.prioridad }, { nuevo: [persona], comparando: [vecino] }, { respuesta });
	}

	sacarElegido() {
		const ultima = this.enEspera.length - 1;
		const persona = this.casillas[ultima];
		this.casillas[ultima] = null;
		this.fuera = { persona, sobre: ultima, papel: 'sale' };
		this.paso('ordenada.sacar', { valor: persona, siguiente: this.casillas[ultima - 1] }, { borrar: [persona] }, { respuesta: 0 });
	}

	verUno() {
		const persona = this.enEspera.at(-1);
		this.paso(this.enEspera.length === 1 ? 'ver.unico' : 'ordenada.ver', { valor: persona }, { encontrado: [persona] });
	}

	/** Sin comparar ni mover a nadie, no hay nada que contar uno a uno. */
	sacarVarios() {
		this.salidos = this.enEspera.reverse();
		this.casillas.fill(null);
		this.paso('ordenada.todos');
	}

	describir() {
		return this.enEspera.length === 0 ? 'No espera nadie.' : `De menos a más urgentes: ${enLista(this.enEspera)}.`;
	}
}

// ---- Una cola por nivel ---------------------------------------------------------

/** La prioridad dice directamente a qué cola se va. Dentro de cada una manda la llegada. */
export class Niveles extends ColaPrioridad {
	crear({ niveles = 3 } = {}) {
		this.empezar();
		this.colas = Array.from({ length: niveles }, () => []);
	}

	get enEspera() {
		return this.colas.flat();
	}

	insertar({ valor: prioridad }) {
		this.despejar();
		const persona = this.persona(prioridad);
		const cola = this.colas[prioridad - 1];
		this.fuera = { persona, papel: 'llega' };
		if (!cola) {
			this.paso('niveles.insertar.sinCola', { ...this.ficha(persona), niveles: this.colas.length }, { borrar: [persona] });
		}
		else if (this.enEspera.length >= MAXIMO) {
			this.paso('niveles.insertar.tope', { valor: persona, maximo: MAXIMO }, { borrar: [persona] });
		}
		else {
			this.paso('niveles.insertar.llega', this.ficha(persona), { nuevo: [persona] });
			this.ponerAlFinal(persona, cola);
		}
		this.fuera = null;
	}

	ponerAlFinal(persona, cola) {
		const ultimo = cola.at(-1);
		cola.push(persona);
		this.fuera = null;
		this.contar('movimientos');
		const marcas = { nuevo: [persona], activo: [this.nombre(persona.prioridad - 1)] };
		if (ultimo) {
			this.paso('niveles.insertar.entra', { ...this.ficha(persona), ultimo }, marcas, { respuesta: 1 });
		}
		else {
			this.paso('niveles.insertar.vacia', this.ficha(persona), marcas);
		}
	}

	nombre(nivel) {
		return `nivel[${nivel}]`;
	}

	/** Las primeras colas, ya miradas y sin nadie. */
	vacias(cuantas) {
		return this.colas.slice(0, cuantas).map((_, i) => this.nombre(i));
	}

	/** Mira las colas en orden desde una. Devuelve cuál es la primera con alguien dentro. */
	buscarCola(desde = 0) {
		for (let i = desde; ; i++) {
			this.contar('miradas');
			if (this.colas[i].length > 0) {
				return i;
			}
			this.paso('niveles.buscar.vacia', { cola: i + 1 }, { descartado: this.vacias(i + 1) });
		}
	}

	sacarUno() {
		const nivel = this.buscarCola();
		const dudosos = this.quienesPodrianSalir(this.colas[nivel]);
		const persona = this.colas[nivel].shift();
		this.fuera = { persona, papel: 'sale' };
		const extra = dudosos.length > 1 ? { respuesta: { correcta: dudosos.indexOf(persona), opciones: dudosos.map((_, i) => `{duda${i}}`) } } : {};
		this.paso('niveles.sacar', { ...this.ficha(persona), cola: nivel + 1, ...Object.fromEntries(dudosos.map((p, i) => [`duda${i}`, p])) },
			{ borrar: [persona], activo: [this.nombre(nivel)], descartado: this.vacias(nivel) }, extra);
	}

	/** Opciones para la pregunta: el del frente, el último de su cola y quien llegó antes que nadie. */
	quienesPodrianSalir(cola) {
		const primeroDeTodos = this.enEspera.reduce((a, b) => (b.turno < a.turno ? b : a));
		return [...new Set([cola[0], cola.at(-1), primeroDeTodos])].sort((a, b) => a.turno - b.turno);
	}

	verUno() {
		const nivel = this.buscarCola();
		const persona = this.colas[nivel][0];
		this.paso('niveles.ver', { valor: persona, cola: nivel + 1 }, { encontrado: [persona], activo: [this.nombre(nivel)], descartado: this.vacias(nivel) });
	}

	/** Las colas se vacían enteras, una detrás de otra. No hace falta volver a la primera. */
	sacarSeguidos() {
		let nivel = -1;
		while (this.enEspera.length > 0) {
			nivel = this.buscarCola(nivel + 1);
			const personas = this.colas[nivel];
			this.colas[nivel] = [];
			this.salidos.push(...personas);
			this.paso('niveles.todos.cola', { cola: nivel + 1, valores: personas }, { activo: [this.nombre(nivel)], descartado: this.vacias(nivel) });
		}
		this.paso('niveles.todos.fin');
	}

	describir() {
		return this.colas.map((cola, i) => `Cola ${i + 1}: ${cola.length === 0 ? 'nadie' : cola.map(p => p.v).join(', ')}.`).join(' ');
	}
}

const enLista = personas => personas.map(p => `${p.v} (${p.prioridad})`).join(', ');
