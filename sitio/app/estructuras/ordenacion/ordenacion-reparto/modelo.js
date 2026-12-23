import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar, enumerar as enFrase } from '../../../nucleo/textos.js';

export const MAXIMO = 10;

/** Cómo se lee un dato: con su letra si está repetido. */
export const nombreDe = dato => dato.texto ?? mostrar(dato.v);

/**
 * Lo que comparten las tres formas de ordenar repartiendo. Cada una define
 * deSalida, valoresDe(tipo), reiniciar() y trabajar(), que hace una fase entera
 * y pone «terminado» cuando ya no queda nada.
 */
export class Reparto extends Modelo {
	crear() {
		this.poner(this.deSalida);
	}

	// ---- Los datos --------------------------------------------------------------

	poner(valores) {
		this.fila = this.datosDe(valores);
		this.terminado = false;
		this.reiniciar();
	}

	/** Los repetidos llevan letra (3a, 3b) para ver si alguno adelanta a otro. */
	datosDe(valores) {
		const vistos = {};
		return valores.map(v => {
			const dato = this.dato(v);
			if (valores.filter(x => x === v).length > 1) {
				vistos[v] = (vistos[v] ?? 0) + 1;
				dato.letra = 'abcdefghij'[vistos[v] - 1];
				dato.texto = mostrar(v) + dato.letra;
			}
			return dato;
		});
	}

	cargar({ valores }) {
		this.poner(valores);
		this.presentar('cargar');
	}

	generar({ tipo }) {
		this.poner(this.valoresDe(tipo));
		this.presentar(`generar.${tipo}`);
	}

	presentar(clave) {
		this.paso(clave, { valores: this.fila });
		const segundo = this.fila.find(d => d.letra === 'b');
		if (segundo) {
			const primero = this.fila.find(d => d.v === segundo.v);
			this.paso('repetidos.letras', { primero, segundo }, { activo: [primero, segundo] });
		}
	}

	/** Valores al azar entre dos números, los dos incluidos. */
	valoresEntre(cuantos, minimo, maximo) {
		return Array.from({ length: cuantos }, () => minimo + this.azar(maximo - minimo + 1));
	}

	// ---- Ordenar ----------------------------------------------------------------

	ordenar() {
		if (this.nadaQueHacer()) {
			return;
		}
		while (!this.terminado) {
			this.trabajar();
		}
	}

	/** Solo la fase siguiente, para ir despacio. */
	fase() {
		if (!this.nadaQueHacer()) {
			this.trabajar();
		}
	}

	nadaQueHacer() {
		if (this.terminado) {
			this.paso('terminado');
			return true;
		}
		if (this.fila.length > 1) {
			return false;
		}
		this.terminado = true;
		this.paso('trivial', { valor: this.fila[0] });
		return true;
	}

	/** Si había repetidos, qué ha pasado con ellos. */
	contarRepetidos(final) {
		const repetidos = final.filter(d => d.letra);
		if (repetidos.length === 0) {
			return;
		}
		const i = final.findIndex((d, k) => k > 0 && d.v === final[k - 1].v && d.letra < final[k - 1].letra);
		if (i > 0) {
			const [delante, detras] = [final[i - 1], final[i]];
			this.paso('repetidos.alReves', { delante, detras }, { activo: [delante, detras] });
			return;
		}
		this.paso('repetidos.conservan', { repetidos });
	}

	/** Una pregunta con la respuesta buena entre otras que también suenan bien. */
	elegirEntre(correcta, otras) {
		const malas = [...new Set(otras)].filter(o => o !== correcta).slice(0, 2);
		const opciones = [correcta, ...malas].sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(correcta), opciones: opciones.map(String) } };
	}
}

/** El contenido de unas casillas, para leerlo en voz alta: «3a, 1, hueco». */
export const leer = datos => datos.map(d => (d ? nombreDe(d) : 'hueco')).join(', ');

/** «52, 57 y 60». */
export const enumerar = datos => enFrase(datos.map(nombreDe));
