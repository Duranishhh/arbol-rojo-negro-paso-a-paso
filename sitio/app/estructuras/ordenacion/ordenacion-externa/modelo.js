import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAXIMO = 16;
const DE_SALIDA = [31, 8, 54, 17, 42, 3, 66, 25, 12, 49];
const CUANTOS = 12;

const leer = datos => datos.map(d => (d ? d.v : 'hueco')).join(', ');

/** La posición del menor de una lista, saltando los huecos. Si empatan, el primero. */
export function posicionDelMenor(datos, vale = () => true) {
	let mejor = -1;
	datos.forEach((d, i) => {
		if (d && vale(i) && (mejor < 0 || d.v < datos[mejor].v)) {
			mejor = i;
		}
	});
	return mejor;
}

/**
 * Ordenación externa: los datos están en el disco y en la memoria caben muy
 * pocos. Primero se escriben tramos ordenados y después se mezclan entre ellos.
 *
 * Un tramo es { nombre, datos }. Leer un valor deja un hueco en su tramo.
 */
export class Externa extends Modelo {
	crear({ memoria = 4 } = {}) {
		this.capacidad = memoria;
		this.poner(DE_SALIDA);
	}

	poner(valores) {
		this.cuantos = valores.length;
		// Las dos zonas del disco: de «origen» se lee y en «destino» se escribe.
		this.origen = [{ nombre: null, datos: valores.map(v => this.dato(v)) }];
		this.destino = [];
		this.memoria = Array(this.capacidad).fill(null);
		// Mientras se mezcla, el tramo de origen que alimenta cada casilla de la memoria.
		this.fuentes = null;
		// Las casillas cuyo valor tiene que esperar al próximo tramo.
		this.esperan = [];
		this.bautizados = 0;
		this.iniciales = null;
		this.vueltas = 0;
		this.terminado = false;
		this.total = { lecturas: 0, escrituras: 0 };
	}

	// ---- Los datos ----------------------------------------------------------------

	cargar({ valores }) {
		this.poner(valores);
		this.paso('cargar', { cuantos: valores.length, caben: this.capacidad });
	}

	generar({ tipo }) {
		this.poner(this.valoresDe(tipo));
		this.paso(`generar.${tipo}`, { cuantos: CUANTOS });
	}

	valoresDe(tipo) {
		const valores = Array.from({ length: CUANTOS }, () => 1 + this.azar(99));
		if (tipo === 'reves') {
			valores.sort((a, b) => b - a);
		}
		if (tipo === 'casi') {
			valores.sort((a, b) => a - b);
			for (let i = this.azar(2); i < valores.length - 1; i += 2 + this.azar(2)) {
				[valores[i], valores[i + 1]] = [valores[i + 1], valores[i]];
			}
		}
		return valores;
	}

	// ---- Las dos operaciones del disco ----------------------------------------------

	/** Lee el siguiente valor de un tramo y lo deja en una casilla de la memoria. */
	leerDe(tramo, casilla) {
		const i = tramo.datos.findIndex(Boolean);
		const dato = tramo.datos[i] ?? null;
		if (dato) {
			tramo.datos[i] = null;
			this.contar('lecturas');
			this.total.lecturas++;
		}
		this.memoria[casilla] = dato;
		return dato;
	}

	/** Escribe un valor al final del tramo que se está creando. */
	escribir(dato) {
		this.destino.at(-1).datos.push(dato);
		this.contar('escrituras');
		this.total.escrituras++;
	}

	abrirTramo() {
		const tramo = { nombre: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[this.bautizados], datos: [] };
		this.bautizados++;
		this.destino.push(tramo);
		return tramo;
	}

	// ---- Ordenar --------------------------------------------------------------------

	ordenar() {
		if (this.terminado) {
			this.paso('terminado');
			return;
		}
		while (!this.terminado) {
			this.trabajar();
		}
	}

	/** Solo la vuelta siguiente: crear los tramos o mezclarlos una vez. */
	vuelta() {
		if (this.terminado) {
			this.paso('terminado');
			return;
		}
		this.trabajar();
	}

	/** Recorre el archivo entero una vez. */
	trabajar() {
		if (this.iniciales === null) {
			this.crearTramos();
			this.iniciales = this.destino.length;
		}
		else {
			this.mezclarVuelta();
			this.vueltas++;
		}
		if (this.destino.length === 1) {
			this.terminado = true;
			this.paso(this.vueltas === 0 ? 'fin.unTramo' : 'fin', { ...this.total, vueltas: this.vueltas });
		}
	}

	// ---- 1. Crear los tramos ----------------------------------------------------------

	/** Llena la memoria, ordena lo que haya dentro y lo escribe. Y otra vez. */
	crearTramos() {
		const { cuantos } = this;
		const [archivo] = this.origen;
		const cabe = cuantos <= this.capacidad;
		for (let hechos = 0; hechos < cuantos; hechos += this.capacidad) {
			const quedan = cuantos - hechos;
			for (let c = 0; c < this.capacidad; c++) {
				this.leerDe(archivo, c);
			}
			if (hechos === 0) {
				this.paso(cabe ? 'tramo.cabe' : 'tramo.lee', { caben: this.capacidad, cuantos }, { nuevo: this.memoria });
				this.ordenarMemoria();
				this.paso(cuantos === 1 ? 'tramo.uno' : 'tramo.ordena');
			}
			else {
				this.ordenarMemoria();
				this.paso(quedan >= this.capacidad ? 'tramo.otros' : 'tramo.ultimos', { caben: this.capacidad }, { nuevo: this.memoria });
			}
			this.volcarMemoria(cabe ? 'tramo.unico' : hechos === 0 ? 'tramo.escribe' : 'tramo.guarda');
		}
	}

	ordenarMemoria() {
		const datos = this.memoria.filter(Boolean).sort((a, b) => a.v - b.v);
		this.memoria = this.memoria.map((_, c) => datos[c] ?? null);
	}

	volcarMemoria(clave) {
		const { nombre } = this.abrirTramo();
		const datos = this.memoria.filter(Boolean);
		datos.forEach(d => this.escribir(d));
		this.memoria.fill(null);
		this.paso(clave, { nombre, cuantos: datos.length }, { activo: datos });
	}

	// ---- 2. Mezclar -------------------------------------------------------------------

	/** Junta los tramos de varios en varios. Una casilla se reserva para la salida. */
	mezclarVuelta() {
		const aLaVez = this.capacidad - 1;
		this.origen = this.destino;
		this.destino = [];
		this.paso(this.vueltas === 0 ? 'vuelta.primera' : 'vuelta.otra', { tramos: this.origen.length });
		if (this.vueltas === 0) {
			this.fuentes = this.repartirCasillas(this.origen.map((_, t) => t));
			this.paso('vuelta.reparto', { caben: this.capacidad, aLaVez }, {}, { respuesta: 0 });
		}
		for (let desde = 0; desde < this.origen.length; desde += aLaVez) {
			this.mezclarGrupo(this.origen.slice(desde, desde + aLaVez).map((_, k) => desde + k));
		}
		this.fuentes = null;
	}

	/** Un tramo por casilla; las que sobran se quedan sin ninguno. */
	repartirCasillas(posiciones) {
		return Array.from({ length: this.capacidad - 1 }, (_, c) => posiciones[c] ?? null);
	}

	/** Mezcla los tramos de origen que están en esas posiciones. */
	mezclarGrupo(posiciones) {
		if (posiciones.length === 1) {
			const [solo] = posiciones;
			const tramo = this.origen[solo];
			this.fuentes = this.repartirCasillas([]);
			this.origen[solo] = { nombre: null, datos: tramo.datos.map(() => null) };
			this.destino.push(tramo);
			this.paso('mezcla.sola', { nombre: tramo.nombre }, { activo: tramo.datos });
			return;
		}
		this.fuentes = this.repartirCasillas(posiciones);
		posiciones.forEach((p, c) => this.leerDe(this.origen[p], c));
		const nuevo = this.abrirTramo();
		this.paso('mezcla.carga', { valores: enumerar(this.memoria.filter(Boolean)) }, { nuevo: this.memoria });
		if (this.vueltas === 0 && this.destino.length === 1) {
			this.sacarDespacio(nuevo);
		}
		while (this.memoria.filter(Boolean).length > 1) {
			this.sacarMenor();
		}
		this.copiarResto();
		if (posiciones.length < this.origen.length) {
			this.paso('mezcla.fin', { nombre: nuevo.nombre, cuantos: nuevo.datos.length });
		}
	}

	/** La primera vez, cada movimiento por separado. */
	sacarDespacio(nuevo) {
		const salida = this.capacidad - 1;
		const c = posicionDelMenor(this.memoria);
		const menor = this.memoria[c];
		const empate = this.hayEmpate(menor);
		const pregunta = this.preguntarMenor(c);
		const { nombre } = this.origen[this.fuentes[c]];
		this.memoria[salida] = menor;
		this.memoria[c] = null;
		this.paso(empate ? 'mezcla.eligeEmpate' : 'mezcla.elige', { menor, nombre }, { activo: [menor] }, pregunta);
		this.memoria[salida] = null;
		this.escribir(menor);
		this.paso('mezcla.escribe', { menor, nuevo: nuevo.nombre }, { activo: [menor] });
		const siguiente = this.leerDe(this.origen[this.fuentes[c]], c);
		this.paso(siguiente ? 'mezcla.repone' : 'mezcla.noRepone', { menor, siguiente, nombre }, siguiente ? { nuevo: [siguiente] } : {});
	}

	/** El menor de la memoria va al disco y su tramo trae el siguiente. */
	sacarMenor() {
		const c = posicionDelMenor(this.memoria);
		const menor = this.memoria[c];
		const empate = this.hayEmpate(menor);
		const pregunta = empate ? {} : this.preguntarMenor(c);
		const enMemoria = enumerar(this.memoria.filter(Boolean));
		const tramo = this.origen[this.fuentes[c]];
		this.escribir(menor);
		const siguiente = this.leerDe(tramo, c);
		const [conSiguiente, sinSiguiente] = empate ? ['mezcla.empate', 'mezcla.empateAgota'] : ['mezcla.sigue', 'mezcla.agota'];
		this.paso(siguiente ? conSiguiente : sinSiguiente, { menor, enMemoria, siguiente, nombre: tramo.nombre }, { activo: [menor], nuevo: [siguiente] }, pregunta);
	}

	/** Si en la memoria hay más de un valor igual al menor. */
	hayEmpate(menor) {
		return this.memoria.filter(d => d?.v === menor.v).length > 1;
	}

	preguntarMenor(c) {
		const candidatos = this.memoria.filter(Boolean);
		if (new Set(candidatos.map(d => d.v)).size < candidatos.length) {
			return {};
		}
		return { respuesta: { correcta: candidatos.indexOf(this.memoria[c]), opciones: candidatos.map(d => String(d.v)) } };
	}

	/** Cuando solo queda un tramo ya no hay nada que comparar. */
	copiarResto() {
		const c = this.memoria.findIndex(Boolean);
		const tramo = this.origen[this.fuentes[c]];
		const resto = [];
		for (let dato = this.memoria[c]; dato; dato = this.leerDe(tramo, c)) {
			this.escribir(dato);
			resto.push(dato);
		}
		this.paso('mezcla.resto', { nombre: tramo.nombre, resto: enumerar(resto) }, { activo: resto });
	}

	// ---- En palabras --------------------------------------------------------------------

	describir() {
		if (this.terminado) {
			return `Archivo ordenado: ${leer(this.destino[0].datos)}.`;
		}
		const zona = tramos => tramos.filter(t => t.datos.some(Boolean)).map(t => `${t.nombre ? `tramo ${t.nombre}, ` : ''}${leer(t.datos.filter(Boolean))}`).join('; ') || 'nada';
		return `Por leer: ${zona(this.origen)}. En la memoria: ${leer(this.memoria)}. Escrito: ${zona(this.destino)}.`;
	}
}
