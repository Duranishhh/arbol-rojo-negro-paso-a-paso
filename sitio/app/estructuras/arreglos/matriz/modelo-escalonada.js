import { Modelo } from '../../../nucleo/modelo.js';

const INICIALES = [[42, 75, 28], [53, 36, 84, 47, 22], [69], [31, 58, 96, 25]];

/**
 * Arreglo de arreglos: el principal guarda dónde está cada fila, y cada fila es
 * un arreglo aparte con la longitud que haga falta.
 */
export class MatrizEscalonada extends Modelo {
	crear() {
		// Los trozos nunca se mueven; lo que cambia es a cuál señala cada fila.
		this.trozos = INICIALES.map(valores => ({ id: this.id('t'), casillas: valores.map(v => this.dato(v)) }));
		this.principal = this.trozos.map(t => t.id);
		// El enlace que se guarda aparte al cambiar dos filas.
		this.aparte = null;
		this.pedida = null;
	}

	/** El trozo de memoria donde está una fila. */
	trozo(fila) {
		return this.trozos.find(t => t.id === this.principal[fila]);
	}

	leer({ fila, columna }) {
		if (this.llegar(fila, columna)) {
			const valor = this.trozo(fila).casillas[columna];
			this.contar('accesos');
			this.paso('escalonada.lee', { valor, fila, columna }, { encontrado: [valor] });
		}
		this.pedida = null;
	}

	escribir({ valor, fila, columna }) {
		if (this.llegar(fila, columna)) {
			const { casillas } = this.trozo(fila);
			const viejo = casillas[columna];
			casillas[columna] = this.dato(valor);
			this.contar('accesos');
			this.paso('escalonada.escribe', { valor: casillas[columna], viejo: { texto: viejo.v }, fila, columna }, { nuevo: [casillas[columna]] });
		}
		this.pedida = null;
	}

	/** Los dos saltos: al arreglo principal y, desde ahí, a la fila. */
	llegar(fila, columna) {
		const { id, casillas } = this.trozo(fila);
		this.contar('accesos');
		this.paso('escalonada.principal', { fila, columna }, { activo: [`p[${fila}]`] });
		this.paso('escalonada.sigue', { fila, largo: casillas.length, primero: casillas[0] }, { activo: [`p[${fila}].fila`, casillas[0]] });
		if (columna < casillas.length) {
			return true;
		}
		this.pedida = { trozo: id, columna };
		const otrasSi = this.trozos.some(t => columna < t.casillas.length);
		this.paso(otrasSi ? 'escalonada.corta' : 'escalonada.ninguna', { fila, columna, ultima: casillas.length - 1 }, { error: ['fuera'] });
		return false;
	}

	/** Cambiar dos filas es cambiar dos enlaces: los valores no se mueven. */
	intercambiar({ una, otra }) {
		if (una === otra) {
			this.paso('escalonada.misma', { una });
			return;
		}
		const [a, b] = [this.trozo(una), this.trozo(otra)];
		this.aparte = a.id;
		this.paso('escalonada.aparta', { una, otra, primero: a.casillas[0] }, { frontera: [a.casillas[0]] }, { respuesta: 1 });
		this.principal[una] = b.id;
		this.contar('enlaces');
		this.paso('escalonada.primerEnlace', { una, primero: b.casillas[0], otra }, { activo: [`p[${una}].fila`] });
		this.principal[otra] = a.id;
		this.aparte = null;
		this.contar('enlaces');
		this.paso('escalonada.segundoEnlace', { otra, primero: a.casillas[0] }, { activo: [`p[${otra}].fila`] });
	}

	describir() {
		return `Arreglo de arreglos con ${this.principal.length} filas: ${this.principal.map((_, f) => this.trozo(f).casillas.map(d => d.v).join(', ')).join('; ')}.`;
	}
}
