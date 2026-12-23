import { Modelo } from '../../../nucleo/modelo.js';

export const TAMANOS = [4, 8, 16, 32];
const TOPE = TAMANOS.at(-1);

/** Las cuatro formas de crecer, con las miradas que hacen en el peor caso. */
export const FORMAS = {
	constante: { tarea: 'leer una posición', miradas: () => 1, tiempo: 'una milésima' },
	logaritmico: { tarea: 'buscar por mitades', miradas: n => Math.floor(Math.log2(n)) + 1, tiempo: 'una centésima' },
	lineal: { tarea: 'buscar uno a uno', miradas: n => n, tiempo: 'un segundo' },
	cuadratico: { tarea: 'comparar todos con todos', miradas: n => n * n, tiempo: 'casi 17 minutos' }
};

/**
 * Hace el mismo trabajo con distintos tamaños y apunta en una barra cuántas
 * veces ha tenido que mirar una casilla. Cada forma solo cambia trabajar().
 */
class Medidor extends Modelo {
	crear() {
		this.datos = [];
		this.anadir(TAMANOS[0]);
		this.barras = [];
		// Cuántas miradas caben en la barra más alta del dibujo.
		this.escala = TOPE;
		this.recoger();
	}

	// ---- Los datos ------------------------------------------------------------

	/** Valores distintos, del 1 al 99. */
	anadir(cuantos) {
		const usados = new Set(this.datos.map(d => d.v));
		const libres = Array.from({ length: 99 }, (_, i) => i + 1).filter(v => !usados.has(v));
		const nuevos = Array.from({ length: cuantos }, () => this.dato(libres.splice(this.azar(libres.length), 1)[0]));
		this.datos.push(...nuevos);
		this.colocar();
		return nuevos;
	}

	/** La búsqueda por mitades los necesita en orden; a las demás les da igual. */
	colocar() {}

	/** Las casillas de unos datos, para pintar el trabajo sobre ellas. */
	casillas(datos) {
		return datos.map(d => `a[${this.datos.indexOf(d)}]`);
	}

	/** Qué se señala cuando llegan datos nuevos. */
	llegan(nuevos) {
		return this.casillas(nuevos);
	}

	barra(n) {
		return this.barras.find(b => b.n === n);
	}

	// ---- Medir ----------------------------------------------------------------

	probar({ tamano }) {
		this.recoger();
		this.datos = [];
		this.anadir(tamano);
		this.paso('probar', { n: tamano });
		this.medir();
	}

	doblar() {
		this.recoger();
		const antes = this.datos.length;
		const n = antes * 2;
		const previa = this.barra(antes);
		const datos = { antes, n, a: previa?.miradas };
		// Si la barra de ese tamaño ya está dibujada, la respuesta estaría a la vista.
		const extra = previa && !this.barra(n) ? this.preguntar(previa.miradas, n) : {};
		if (n > TOPE) {
			this.paso(`tope.${this.forma}`, { ...datos, miradas: FORMAS[this.forma].miradas(n) }, {}, extra);
			return;
		}
		const nuevos = this.anadir(antes);
		this.paso(previa ? `doblar.${this.forma}` : 'doblar.primera', datos, { nuevo: this.llegan(nuevos) }, extra);
		this.medir();
	}

	/** ¿Cuántas miradas harán falta con n datos? Se ofrecen las cuatro formas de crecer. */
	preguntar(antes, n) {
		const opciones = [];
		for (const [rotulo, cuantas] of [['las mismas', antes], ['una más', antes + 1], ['el doble', antes * 2], ['cuatro veces más', antes * 4]]) {
			if (!opciones.some(o => o.cuantas === cuantas)) {
				opciones.push({ rotulo, cuantas });
			}
		}
		const correcta = opciones.findIndex(o => o.cuantas === FORMAS[this.forma].miradas(n));
		return { respuesta: { correcta, opciones: opciones.map(o => `${o.cuantas}, ${o.rotulo}`) } };
	}

	medir() {
		this.trabajar();
		const n = this.datos.length;
		const { miradas } = this.cuenta;
		if (miradas > this.escala) {
			this.escala = miradas;
			this.paso('escala', { n, miradas }, this.huella);
		}
		this.barras = [...this.barras.filter(b => b.n !== n), { id: `barra${n}`, n, miradas }].sort((a, b) => a.n - b.n);
		this.paso('barra', { n, miradas }, { ...this.huella, activo: [this.barra(n)] });
		const mitad = this.barra(n / 2);
		if (mitad) {
			this.comparando = true;
			this.paso(`compara.${this.forma}`, { antes: mitad.n, n, a: mitad.miradas, b: miradas }, { ...this.huella, comparando: [mitad], activo: [this.barra(n)] });
		}
		this.recoger();
	}

	/** Quita del dibujo lo que solo hacía falta durante el trabajo. */
	recoger() {
		this.objetivo = null;
		// Qué filas del cuadrado se hacen en este paso: desde una hasta antes de otra.
		this.pasadas = [0, 0];
		this.creciendo = false;
		this.comparando = false;
		this.huella = {};
		this.tabla = null;
	}

	vaciar() {
		this.crear();
		this.paso('vaciar', { n: this.datos.length });
	}

	// ---- De diez a mil ----------------------------------------------------------

	mil() {
		this.recoger();
		const formas = Object.keys(FORMAS);
		const fila = formas.indexOf(this.forma);
		const { tarea, miradas, tiempo } = FORMAS[this.forma];
		const casillas = columnas => columnas.map(c => `t[${fila},${c}]`);

		this.tabla = { columnas: 1, forma: this.forma };
		this.paso('mil.diez', { tarea, miradas: miradas(10) }, { activo: casillas([0]) });
		this.tabla.columnas = 2;
		this.paso(`mil.${this.forma}`, { diez: miradas(10) }, { activo: casillas([0, 1]) }, { respuesta: fila });
		this.tabla.columnas = 3;
		this.paso('mil.tiempo', { tarea, tiempo }, { activo: casillas([2]) });
		this.recoger();
	}

	describir() {
		const barras = this.barras.map(b => `con ${b.n} datos, ${b.miradas}`);
		return `${this.datos.length} datos. ${barras.length ? `Miradas: ${barras.join('; ')}.` : 'Todavía no hay ninguna medida.'}`;
	}
}

// ---- Constante: leer una posición ----------------------------------------------

export class Constante extends Medidor {
	get forma() {
		return 'constante';
	}

	trabajar() {
		const posicion = this.azar(this.datos.length);
		const dato = this.datos[posicion];
		this.objetivo = `Leer la posición ${posicion}`;
		this.paso('constante.empieza', { posicion });
		this.contar('miradas');
		this.huella = { visitado: this.casillas([dato]) };
		this.paso('constante.lee', { posicion, dato }, { encontrado: [dato] });
	}
}

// ---- Logarítmico: buscar por mitades ----------------------------------------------

export class Logaritmico extends Medidor {
	get forma() {
		return 'logaritmico';
	}

	colocar() {
		this.datos.sort((a, b) => a.v - b.v);
	}

	/** El último es el que más miradas necesita: es el peor caso. */
	trabajar() {
		const buscado = this.datos.at(-1);
		this.objetivo = `Buscar el ${buscado.v}`;
		this.paso('logaritmico.empieza', { buscado });
		const vistos = [];
		let desde = 0;
		const hasta = this.datos.length - 1;
		while (desde < hasta) {
			const medio = Math.floor((desde + hasta) / 2);
			this.contar('miradas');
			const posibles = hasta - desde + 1;
			desde = medio + 1;
			this.paso('logaritmico.mira', { posibles, medio: this.datos[medio], buscado, quedan: hasta - desde + 1 }, { ...this.descartar(medio, vistos), comparando: this.casillas([this.datos[medio]]) });
			vistos.push(this.datos[medio]);
		}
		this.contar('miradas');
		this.huella = this.descartar(hasta, [...vistos, buscado]);
		this.paso('logaritmico.encuentra', { buscado, miradas: this.cuenta.miradas, sinMirar: this.datos.length - this.cuenta.miradas }, { ...this.huella, encontrado: [buscado] });
	}

	/** Los que se han mirado y los que se han descartado sin mirarlos. */
	descartar(hasta, vistos) {
		const sinMirar = this.datos.slice(0, hasta).filter(d => !vistos.includes(d));
		return { descartado: [...sinMirar, ...this.casillas(sinMirar)], visitado: this.casillas(vistos) };
	}

	suerte() {
		this.recoger();
		const dato = this.datos[this.datos.length / 2 - 1];
		this.objetivo = `Buscar el ${dato.v}`;
		this.contar('miradas');
		this.paso('suerte.medio', { dato }, { encontrado: [dato] });
		this.paso('suerte.nada', {}, { encontrado: [dato] });
		this.recoger();
	}
}

// ---- Lineal: buscar uno a uno -------------------------------------------------------

export class Lineal extends Medidor {
	get forma() {
		return 'lineal';
	}

	trabajar() {
		const { datos } = this;
		const n = datos.length;
		const buscado = datos.at(-1);
		this.objetivo = `Buscar el ${buscado.v}`;
		this.paso('lineal.empieza', { buscado });
		this.contar('miradas');
		this.paso('lineal.primera', { dato: datos[0], buscado }, { comparando: this.casillas([datos[0]]) });
		// Mirar 32 casillas de una en una no enseña más que mirarlas a tandas.
		let vistas = 1;
		for (const parada of [4, 8, 16, n - 1].filter(p => p < n).sort((a, b) => a - b)) {
			const tanda = datos.slice(vistas, parada);
			if (tanda.length > 0) {
				this.contar('miradas', tanda.length);
				this.paso('lineal.tanda', { cuantas: tanda.length, buscado, miradas: parada, n }, { visitado: this.casillas(datos.slice(0, vistas)), comparando: this.casillas(tanda) });
				vistas = parada;
			}
		}
		this.contar('miradas');
		this.huella = { visitado: this.casillas(datos) };
		this.paso('lineal.ultima', { buscado, n }, { ...this.huella, encontrado: [buscado] });
	}

	suerte() {
		this.recoger();
		const dato = this.datos[0];
		this.objetivo = `Buscar el ${dato.v}`;
		this.contar('miradas');
		this.paso('suerte.primero', { dato }, { encontrado: [dato] });
		this.paso('suerte.nada', {}, { encontrado: [dato] });
		this.recoger();
	}
}

// ---- Cuadrático: comparar todos con todos ---------------------------------------------

export class Cuadratico extends Medidor {
	get forma() {
		return 'cuadratico';
	}

	/** El puesto de un dato es uno más que los que hay menores que él. */
	puesto(dato) {
		return this.datos.filter(otro => otro.v < dato.v).length + 1;
	}

	/** Cada dato que llega es una fila más y, además, una columna más. */
	llegan(nuevos) {
		this.creciendo = true;
		this.pasadas = [this.datos.length - nuevos.length, this.datos.length];
		return ['tanda', 'columnas'];
	}

	trabajar() {
		const { datos } = this;
		const n = datos.length;
		this.creciendo = false;
		this.pasadas = [0, 0];
		this.paso('cuadratico.empieza', { n });
		for (const i of [0, 1]) {
			this.pasadas = [i, i + 1];
			this.contar('miradas', n);
			const puesto = this.puesto(datos[i]);
			this.paso('cuadratico.pasada', { dato: { texto: datos[i].v, id: 'tanda' }, n, menores: puesto - 1, puesto }, { activo: ['tanda'] });
		}
		// Las demás son iguales: cada tanda hace tantas como todas las anteriores.
		for (let hechas = 2; hechas < n; hechas *= 2) {
			this.pasadas = [hechas, hechas * 2];
			this.contar('miradas', hechas * n);
			this.paso('cuadratico.tanda', { cuantas: hechas, miradas: this.cuenta.miradas }, { activo: ['tanda'] });
		}
		this.pasadas = [n, n];
	}
}
