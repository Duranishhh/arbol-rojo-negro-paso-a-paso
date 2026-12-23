import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

const TEXTO_INICIAL = 'abracadabra';

/**
 * Lo que comparten las cuatro formas de buscar: un texto fijo y una palabra que
 * se desliza por debajo. Cada variante decide en recorrer() cuánto avanza.
 */
export class Buscador extends Modelo {
	crear() {
		this.escribirTexto(TEXTO_INICIAL);
	}

	escribirTexto(texto) {
		this.texto = this.letras(texto);
		this.preparar('');
	}

	/** Deja todo listo para una búsqueda nueva, sin rastro de la anterior. */
	preparar(palabra) {
		this.palabra = this.letras(palabra);
		// Posición del texto bajo la que empieza la palabra; nulo si aún no se ha colocado.
		this.inicio = null;
		this.apariciones = [];
		// Cuántas veces se ha mirado cada letra del texto.
		this.miradas = this.texto.map(() => 0);
	}

	letras(texto) {
		return [...texto].map(letra => this.dato(letra));
	}

	/** Última posición en la que la palabra todavía cabe. */
	get ultima() {
		return this.texto.length - this.palabra.length;
	}

	// ---- Operaciones ----------------------------------------------------------

	cambiarTexto({ texto }) {
		this.escribirTexto(texto);
		this.paso('texto', { letras: texto.length }, { nuevo: this.texto });
	}

	buscar({ valor }) {
		this.preparar(valor);
		if (this.ultima < 0) {
			this.inicio = 0;
			this.paso('noCabe', { palabra: valor, m: valor.length, n: this.texto.length }, { error: this.palabra.slice(this.texto.length) });
			return;
		}
		this.recorrer();
		this.acabar();
	}

	acabar() {
		const datos = { palabra: juntar(this.palabra), comparaciones: this.cuenta.comparaciones ?? 0 };
		if (this.apariciones.length === 0) {
			this.paso('fin.no', datos);
			return;
		}
		this.paso('fin.si', { ...datos, veces: this.apariciones.length, posiciones: this.apariciones }, { solucion: this.apariciones.map(s => this.texto[s]) });
	}

	// ---- Comparar letras ------------------------------------------------------

	coincide(j) {
		return this.texto[this.inicio + j].v === this.palabra[j].v;
	}

	/**
	 * Compara las letras de la palabra en el orden dado, hasta que una falle.
	 * Devuelve la posición de la que falla, o nulo si está la palabra entera.
	 * El prefijo cambia la frase del primer paso; sabidas son las letras que ya
	 * se sabe que coinciden y no se vuelven a mirar.
	 */
	comparar(orden, { prefijo = '', sabidas = [] } = {}) {
		const falla = orden.findIndex(j => !this.coincide(j));
		const iguales = falla < 0 ? orden : orden.slice(0, falla);
		const encajan = this.parejas([...sabidas, ...iguales]);
		iguales.forEach(j => this.mirar(j));
		if (falla < 0) {
			this.apariciones.push(this.inicio);
			this.paso(`${prefijo}aparece`, { palabra: juntar(this.palabra), posicion: this.inicio }, { encontrado: encajan });
			return null;
		}
		if (iguales.length > 0) {
			const trozo = juntar([...iguales].sort((a, b) => a - b).map(j => this.palabra[j]));
			this.paso(sabidas.length > 0 ? 'coinciden.mas' : `${prefijo}coinciden`, { cuantas: iguales.length, trozo, posicion: this.inicio }, { encontrado: encajan });
		}
		const j = orden[falla];
		this.mirar(j);
		const clave = iguales.length > 0 ? 'falla' : `${prefijo}falla`;
		this.paso(clave, { lugar: this.inicio + j, letra: this.texto[this.inicio + j], otra: this.palabra[j], posicion: this.inicio }, { encontrado: encajan, error: this.parejas([j]) });
		return j;
	}

	mirar(j) {
		this.contar('comparaciones');
		this.miradas[this.inicio + j]++;
	}

	/** Cada letra de la palabra y la del texto que tiene encima. */
	parejas(posiciones) {
		return posiciones.flatMap(j => [this.texto[this.inicio + j], this.palabra[j]]);
	}

	// ---- Comprobaciones -------------------------------------------------------

	/** ¿Está la palabra en esa posición? Lo mira directamente, sin contarlo. */
	estaEn(s) {
		return this.palabra.every((dato, j) => this.texto[s + j]?.v === dato.v);
	}

	/** Las apariciones que la palabra ya ha dejado atrás sin señalarlas. */
	olvidadas() {
		return this.texto.filter((_, s) => s < this.inicio && this.estaEn(s) && !this.apariciones.includes(s));
	}

	describir() {
		const texto = `Texto: «${juntar(this.texto)}».`;
		if (this.palabra.length === 0) {
			return texto;
		}
		if (this.inicio === null) {
			return `${texto} Palabra: «${juntar(this.palabra)}», todavía sin colocar.`;
		}
		const donde = this.apariciones.length === 0 ? 'sin apariciones señaladas'
			: `señalada en ${this.apariciones.length === 1 ? 'la posición' : 'las posiciones'} ${enumerar(this.apariciones)}`;
		return `${texto} Palabra buscada: «${juntar(this.palabra)}», ${donde}.`;
	}
}

export const juntar = datos => datos.map(d => d.v).join('');

export const hasta = (n, desde = 0) => Array.from({ length: n - desde }, (_, i) => desde + i);

/**
 * Pregunta «¿cuánto avanza?» con la respuesta buena y los despistes típicos, de
 * menor a mayor. Si todos coinciden no hay nada que preguntar.
 */
export function preguntarNumero(correcta, despistes, uno, varios) {
	const numeros = [...new Set([correcta, ...despistes])].sort((a, b) => a - b);
	if (numeros.length < 2) {
		return {};
	}
	return { respuesta: { correcta: numeros.indexOf(correcta), opciones: numeros.map(n => `${n} ${n === 1 ? uno : varios}`) } };
}

export const preguntarSalto = (correcta, ...despistes) => preguntarNumero(correcta, despistes, 'posición', 'posiciones');

/** Prueba todas las posiciones, una a una, empezando siempre por la primera letra. */
export class Ingenua extends Buscador {
	recorrer() {
		const orden = hasta(this.palabra.length);
		let prefijo = '';
		let preguntado = false;
		this.inicio = 0;
		this.paso('ingenua.empezar', { palabra: juntar(this.palabra) }, { activo: this.palabra });
		for (;;) {
			const falla = this.comparar(orden, { prefijo });
			if (this.inicio === this.ultima) {
				return;
			}
			this.inicio++;
			const coincidian = falla ?? this.palabra.length;
			// Si apenas coincidía nada, avanzar y volver a comparar se cuenta de una vez.
			prefijo = coincidian < 2 ? 'avanza.' : '';
			if (coincidian >= 2) {
				this.paso('ingenua.una', { coincidian, posicion: this.inicio }, { activo: this.palabra }, preguntado ? {} : preguntarSalto(1, coincidian));
				preguntado = true;
			}
		}
	}
}
