import { LADOS, Rejilla, nombres } from '../../_comun/rejilla.js';
import { MAPAS } from './mapas.js';

// Hasta esta distancia la onda se cuenta de una en una. Después, de tres en tres.
const ONDAS_SUELTAS = 4;
const ONDAS_JUNTAS = 3;

/** Recorrido en anchura sobre el plano: la onda llega a la meta por el camino más corto. */
export class Anchura extends Rejilla {
	crear({ mapa = 'laberinto' } = {}) {
		this.cargar(MAPAS[mapa].plano);
	}

	limpiar() {
		// Distancia a la salida de cada casilla descubierta, y desde cuál se descubrió.
		this.numero = {};
		this.previo = {};
		this.cola = [];
		this.visitadas = [];
		this.camino = [];
	}

	buscar() {
		this.limpiar();
		this.descubrir(this.salida, null);
		this.contarPaso('inicio', { salida: this.salida }, { nuevo: [this.salida] });
		this.mirarUnaAUna(this.sacar());
		while (this.cola.length > 0 && !this.enMeta()) {
			this.seguir();
		}
		if (!this.enMeta()) {
			this.contarPaso('sinCamino', { meta: this.meta }, { descartado: [this.meta] });
			return;
		}
		this.contarPaso('llega', { meta: this.meta, distancia: this.numero[this.meta.id] }, { encontrado: [this.meta] }, { respuesta: 0 });
		this.leerCamino();
	}

	enMeta() {
		return this.meta.id in this.numero;
	}

	/** Cada vez con menos detalle: por casillas, por ondas y por grupos de ondas. */
	seguir() {
		const distancia = this.numero[this.cola[0].id];
		if (distancia === 1) {
			this.mirarDeGolpe();
		}
		else if (distancia <= ONDAS_SUELTAS) {
			this.crecer(1, 'onda');
		}
		else {
			this.crecer(ONDAS_JUNTAS, 'onda.varias');
		}
	}

	// ---- La cola --------------------------------------------------------------

	sacar() {
		const actual = this.cola.shift();
		this.visitadas.push(actual);
		this.contar('visitas');
		return actual;
	}

	descubrir(casilla, desde) {
		this.numero[casilla.id] = desde ? this.numero[desde.id] + 1 : 0;
		if (desde) {
			this.previo[casilla.id] = desde.id;
		}
		this.cola.push(casilla);
	}

	/** Descubre las vecinas sin número y las devuelve. Se detiene si alcanza la meta. */
	descubrirVecinas(actual) {
		const nuevas = [];
		for (const vecina of this.vecinas(actual)) {
			this.contar('aristas');
			if (!(vecina.id in this.numero)) {
				this.descubrir(vecina, actual);
				nuevas.push(vecina);
			}
			if (vecina === this.meta) {
				break;
			}
		}
		return nuevas;
	}

	// ---- De una en una --------------------------------------------------------

	/** La primera casilla: se mira a los cuatro lados, uno por paso. */
	mirarUnaAUna(actual) {
		this.contarPaso('sale.primera', { actual }, { activo: [actual] });
		for (const lado of LADOS) {
			if (this.enMeta()) {
				return;
			}
			this.mirar(actual, lado);
		}
	}

	mirar(actual, lado) {
		const vecina = this.junto(actual, lado);
		const datos = { actual, lado: lado.nombre };
		if (!vecina) {
			this.contarPaso('mira.fuera', datos, { activo: [actual] });
		}
		else if (vecina.muro) {
			this.contarPaso('mira.muro', { ...datos, vecina }, { activo: [actual], comparando: [vecina] });
		}
		else {
			this.contar('aristas');
			this.descubrir(vecina, actual);
			// Tocar la meta se cuenta aparte.
			if (vecina === this.meta) {
				return;
			}
			this.contarPaso('mira.nueva', { ...datos, vecina, distancia: this.numero[vecina.id] }, { activo: [actual], nuevo: [vecina] });
		}
	}

	/** Las siguientes: un paso por casilla, con todas sus vecinas a la vez. */
	mirarDeGolpe() {
		const actual = this.sacar();
		const nuevas = this.descubrirVecinas(actual);
		if (this.enMeta()) {
			return;
		}
		this.contarPaso(nuevas.length > 0 ? 'sale' : 'sale.nada', { actual, nuevas, cuantas: nuevas.length, distancia: this.numero[actual.id] + 1 }, { activo: [actual], nuevo: nuevas }, { respuesta: nuevas.length });
	}

	// ---- Por ondas ------------------------------------------------------------

	/** Deja salir hasta tantas ondas enteras. Llegar a la meta se cuenta aparte. */
	crecer(ondas, clave) {
		if (this.tocaMeta()) {
			this.salirOnda();
			return;
		}
		const distancia = this.numero[this.cola[0].id];
		const nuevas = [];
		for (let i = 0; i < ondas && this.cola.length > 0 && !this.tocaMeta(); i++) {
			nuevas.push(...this.salirOnda());
		}
		if (nuevas.length > 0) {
			this.contarPaso(clave, { distancia, siguiente: distancia + 1, hasta: this.numero[nuevas.at(-1).id] }, { nuevo: nuevas });
		}
	}

	/** Salen todas las que están a la misma distancia. Devuelve las que descubren. */
	salirOnda() {
		const distancia = this.numero[this.cola[0].id];
		const nuevas = [];
		while (this.cola.length > 0 && this.numero[this.cola[0].id] === distancia && !this.enMeta()) {
			nuevas.push(...this.descubrirVecinas(this.sacar()));
		}
		return nuevas;
	}

	tocaMeta() {
		return this.cola.some(c => this.vecinas(c).includes(this.meta));
	}

	// ---- El camino ------------------------------------------------------------

	/** De la meta a la salida, siguiendo desde dónde se descubrió cada casilla. */
	leerCamino() {
		this.camino = [this.meta];
		this.contarPaso('camino.empieza', {}, { activo: [this.meta] }, { respuesta: 1 });
		for (let i = 0; i < 2 && this.anterior() !== this.salida; i++) {
			const v = this.camino[0];
			const previa = this.anterior();
			this.camino.unshift(previa);
			this.contarPaso('camino.atras', { v, previa, distancia: this.numero[previa.id] }, { activo: [previa] });
		}
		while (this.camino[0] !== this.salida) {
			this.camino.unshift(this.anterior());
		}
		this.contarPaso('camino.fin', { salida: this.salida, distancia: this.numero[this.meta.id] });
	}

	anterior() {
		return this.casillas[this.previo[this.camino[0].id]];
	}

	// ---- Lo que se señala -----------------------------------------------------

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { ...this.marcas(), ...marcas }, extra);
	}

	marcas() {
		return { visitado: this.visitadas, frontera: this.cola, solucion: this.camino };
	}

	describir() {
		const plano = this.describirPlano();
		if (this.camino[0] === this.salida) {
			return `${plano} Camino más corto, de ${this.numero[this.meta.id]}: ${nombres(this.camino)}.`;
		}
		const cuantas = Object.keys(this.numero).length;
		return cuantas > 0 ? `${plano} Casillas con número: ${cuantas}. En la cola: ${nombres(this.cola) || 'nadie'}.` : plano;
	}
}
