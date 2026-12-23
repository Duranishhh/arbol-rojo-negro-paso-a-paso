import { LADOS, Rejilla, elegirCasilla, nombres } from '../../_comun/rejilla.js';
import { MAPAS } from './mapas.js';

/** Recorrido en profundidad sobre el plano: un pasillo hasta el fondo y, si falla, atrás. */
export class Profundidad extends Rejilla {
	crear({ mapa = 'laberinto' } = {}) {
		this.cargar(MAPAS[mapa].plano);
	}

	limpiar() {
		// Pasos desde la salida por el pasillo recorrido.
		this.numero = {};
		this.previo = {};
		// El pasillo: de la salida (la base) a donde estamos (la cima).
		this.pila = [];
		this.agotadas = [];
		this.camino = [];
	}

	buscar() {
		this.limpiar();
		this.pisar(this.salida);
		this.contarPaso('prof.inicio', { salida: this.salida }, { nuevo: [this.salida] });
		while (this.pila.length > 0 && this.cima !== this.meta) {
			const lado = this.primerLado(this.cima);
			if (lado) {
				this.avanzar(lado);
			}
			else {
				this.retroceder();
			}
		}
		if (this.pila.length > 0) {
			this.terminar();
		}
	}

	get cima() { return this.pila.at(-1); }

	pisar(casilla) {
		const anterior = this.cima;
		this.numero[casilla.id] = this.pila.length;
		if (anterior) {
			this.previo[casilla.id] = anterior.id;
		}
		this.pila.push(casilla);
		this.contar('visitas');
	}

	sePuedePisar(casilla) {
		return Boolean(casilla) && !casilla.muro && !(casilla.id in this.numero);
	}

	ladosLibres(casilla) {
		return LADOS.filter(lado => this.sePuedePisar(this.junto(casilla, lado)));
	}

	/** Se prueba siempre en el mismo orden y vale el primero que esté libre. */
	primerLado(casilla) {
		return this.ladosLibres(casilla)[0];
	}

	// ---- Avanzar --------------------------------------------------------------

	/** Un tramo recto: sigue mientras el primer lado libre sea el mismo. */
	avanzar(lado) {
		const desde = this.cima;
		const libres = this.ladosLibres(desde);
		const indice = LADOS.indexOf(lado);
		const tramo = [];
		do {
			this.pisar(this.junto(this.cima, lado));
			tramo.push(this.cima);
		} while (this.cima !== this.meta && this.primerLado(this.cima) === lado);
		this.contarPaso(indice === 0 ? 'avanza.arriba' : 'avanza', { desde, hasta: this.cima, lado: lado.nombre, cerrados: juntarLados(LADOS.slice(0, indice)) },
			{ nuevo: tramo }, libres.length > 1 ? { respuesta: indice } : {});
	}

	// ---- Volver ---------------------------------------------------------------

	retroceder() {
		const v = this.cima;
		if (v === this.salida) {
			this.agotadas.push(this.pila.pop());
			this.contarPaso('prof.encerrada', { salida: v, meta: this.meta }, { descartado: [this.meta] });
			return;
		}
		this.contarPaso('callejon', { v }, { activo: [v] });
		while (this.pila.length > 0 && !this.primerLado(this.cima)) {
			this.agotadas.push(this.pila.pop());
		}
		if (this.pila.length === 0) {
			this.contarPaso('prof.sinCamino', { salida: this.salida, meta: this.meta }, { descartado: [this.meta] });
			return;
		}
		const cruce = this.cima;
		const { datos, extra } = elegirCasilla([this.casillas[this.previo[v.id]], this.salida, this.agotadas.at(-1)].filter(c => c && c !== v), cruce);
		this.contarPaso('retrocede', { v, cruce, ...datos }, { activo: [cruce] }, extra);
	}

	// ---- Terminar -------------------------------------------------------------

	terminar() {
		const pasos = this.pila.length - 1;
		this.camino = [...this.pila];
		this.contarPaso('prof.llega', { meta: this.meta, pasos });
		const corto = this.caminoMasCorto();
		if (corto.length < this.camino.length) {
			this.contarPaso('prof.largo', { corto: corto.length - 1, pasos }, { comparando: corto });
		}
		else {
			this.contarPaso('prof.corto', {});
		}
	}

	/** El que daría la anchura. Solo para comparar, así que no se cuenta. */
	caminoMasCorto() {
		const caminos = [[this.salida]];
		const vistas = new Set([this.salida]);
		for (const camino of caminos) {
			if (camino.at(-1) === this.meta) {
				return camino;
			}
			for (const vecina of this.vecinas(camino.at(-1)).filter(v => !vistas.has(v))) {
				vistas.add(vecina);
				caminos.push([...camino, vecina]);
			}
		}
		return [];
	}

	// ---- Lo que se señala -----------------------------------------------------

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { ...this.marcas(), ...marcas }, extra);
	}

	marcas() {
		return this.camino.length > 0 ? { visitado: this.agotadas, solucion: this.camino } : { visitado: this.agotadas, frontera: this.pila };
	}

	describir() {
		const plano = this.describirPlano();
		if (this.camino.length > 0) {
			return `${plano} Camino encontrado, de ${this.camino.length - 1}: ${nombres(this.camino)}.`;
		}
		return Object.keys(this.numero).length > 0 ? `${plano} Pila, de la base a la cima: ${nombres(this.pila) || 'vacía'}.` : plano;
	}
}

/** «arriba», «arriba ni a la derecha», «arriba, a la derecha ni abajo». */
function juntarLados(lados) {
	const partes = lados.map(l => l.nombre);
	return partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} ni ${partes.at(-1)}`;
}
