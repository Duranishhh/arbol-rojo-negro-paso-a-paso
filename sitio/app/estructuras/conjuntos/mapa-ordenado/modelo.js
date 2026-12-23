import { Modelo } from '../../../nucleo/modelo.js';

/**
 * Un mapa guarda parejas de clave y valor. Este, además, recuerda en qué orden
 * llegaron. Aquí está lo que comparten las dos maneras de conseguirlo.
 *
 * Cada variante define crear(), entradas (las que hay, en orden) y las operaciones.
 */
export class MapaOrdenado extends Modelo {
	/** El turno crece con cada llegada: sirve para comprobar que el orden se respeta. */
	nuevaEntrada(clave, valor) {
		return { id: this.id('e'), v: clave, valor: this.dato(valor), turno: this.turno++ };
	}

	/** Tres casillas creíbles para la pregunta; una es el cociente, que se confunde con el resto. */
	candidatas(clave, m) {
		const i = clave % m;
		const posibles = [i, Math.floor(clave / m), clave % 10, (i + 1) % m, (i + 2) % m].filter(c => c < m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(i), opciones: elegidas.map(c => `La ${c}`) };
	}

	/** Cambia el valor de una clave que ya estaba. Si es la última no se pregunta dónde queda: las dos opciones coincidirían. */
	cambiarValor(entrada, valor, clave = 'poner.cambia') {
		const viejo = { texto: entrada.valor.v };
		const sePregunta = clave === 'poner.cambia' && entrada !== this.entradas.at(-1);
		entrada.valor = this.dato(valor);
		this.paso(clave, { clave: entrada, viejo, nuevo: entrada.valor }, { nuevo: [entrada.valor] }, sePregunta ? { respuesta: 0 } : {});
	}

	describir() {
		const { entradas } = this;
		if (entradas.length === 0) {
			return 'Mapa vacío.';
		}
		return `Mapa con ${entradas.length} ${entradas.length === 1 ? 'entrada' : 'entradas'}. En orden: ${entradas.map(e => `${e.v} ${e.valor.v}`).join(', ')}.`;
	}
}
