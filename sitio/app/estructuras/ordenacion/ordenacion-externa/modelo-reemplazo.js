import { enumerar } from '../../../nucleo/textos.js';
import { Externa, posicionDelMenor } from './modelo.js';

/**
 * Selección por reemplazo: otra forma de crear los tramos. Cada valor que sale
 * de la memoria deja sitio a otro del archivo, que a menudo aún cabe en el mismo
 * tramo. Así salen más largos que la memoria.
 */
export class ExternaPorReemplazo extends Externa {
	crearTramos() {
		if (this.cuantos <= this.capacidad) {
			super.crearTramos();
			return;
		}
		const [archivo] = this.origen;
		this.memoria.forEach((_, c) => this.leerDe(archivo, c));
		this.abrirTramo();
		this.paso('reemplazo.carga', { caben: this.capacidad }, { nuevo: this.memoria });
		while (archivo.datos.some(Boolean)) {
			if (this.todosEsperan()) {
				this.cerrarTramo();
			}
			this.reemplazar(archivo);
		}
		this.vaciarMemoria();
	}

	todosEsperan() {
		return this.memoria.every((d, c) => !d || this.esperan.includes(c));
	}

	/** El menor de los que no esperan va al disco, y entra el siguiente del archivo. */
	reemplazar(archivo) {
		const c = posicionDelMenor(this.memoria, i => !this.esperan.includes(i));
		const menor = this.memoria[c];
		this.escribir(menor);
		const siguiente = this.leerDe(archivo, c);
		const cabe = siguiente.v >= menor.v;
		if (!cabe) {
			this.esperan.push(c);
		}
		const { nombre } = this.destino.at(-1);
		this.paso(cabe ? 'reemplazo.cabe' : 'reemplazo.espera', { menor, siguiente, nombre },
			{ frontera: this.losQueEsperan(), activo: [menor], nuevo: cabe ? [siguiente] : [] }, { respuesta: cabe ? 0 : 1 });
	}

	losQueEsperan() {
		return this.esperan.map(c => this.memoria[c]);
	}

	/** Ya no puede entrar nadie en el tramo: empieza otro con los que esperaban. */
	cerrarTramo() {
		const { nombre, datos } = this.destino.at(-1);
		this.esperan = [];
		const { nombre: otro } = this.abrirTramo();
		this.paso('reemplazo.cierra', { nombre, cuantos: datos.length, caben: this.capacidad, otro });
	}

	/** Se acabó el archivo: salen primero los de este tramo y luego los que esperaban. */
	vaciarMemoria() {
		const esperaban = this.losQueEsperan();
		const resto = this.memoria.filter(d => d && !esperaban.includes(d));
		if (resto.length > 0) {
			this.volcar(resto);
			this.paso(esperaban.length > 0 ? 'reemplazo.resto' : 'reemplazo.final', { resto: enumerar(resto), nombre: this.destino.at(-1).nombre }, { frontera: esperaban, activo: resto });
		}
		this.esperan = [];
		if (esperaban.length > 0) {
			const { nombre } = this.abrirTramo();
			this.volcar(esperaban);
			this.paso('reemplazo.ultimo', { esperaban: enumerar(esperaban), nombre }, { activo: esperaban });
		}
	}

	volcar(datos) {
		datos.sort((a, b) => a.v - b.v).forEach(d => {
			this.memoria[this.memoria.indexOf(d)] = null;
			this.escribir(d);
		});
	}
}
