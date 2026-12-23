import { EnArreglos, casilla } from './modelo.js';

/**
 * Tres respuestas creíbles para «¿cuántos valores tiene?», de menor a mayor. Una es
 * el segundo inicio tal cual, salvo que coincida con otra.
 */
function opcionesTramo(desde, hasta) {
	const correcta = hasta - desde;
	const opciones = [correcta, correcta + 1, desde > 1 ? hasta : correcta - 1].sort((x, y) => x - y);
	return { correcta: opciones.indexOf(correcta), opciones: opciones.map(String) };
}

/**
 * Filas comprimidas. La fila ya no se guarda con cada valor: basta con saber en
 * qué posición empieza cada una. Hay un inicio de más, que marca el final.
 */
export class PorFilas extends EnArreglos {
	vaciarMemoria() {
		super.vaciarMemoria();
		this.inicio = Array(this.filas + 1).fill(null);
	}

	guardarFila(fila, valores, contar) {
		if (fila === 0) {
			this.inicio[0] = this.dato(0);
			if (contar) {
				this.paso('csr.primero', {}, { nuevo: [this.inicio[0]] });
			}
		}
		valores.forEach(({ c, dato }) => this.entradas.push({ c: this.dato(c), dato }));
		if (contar && valores.length > 0) {
			this.contar('copias', valores.length);
			this.paso('csr.fila', { fila, valores: valores.map(x => x.dato) }, { nuevo: valores.map(x => x.dato) });
		}
		if (contar && valores.length === 0 && fila + 1 === this.filas) {
			this.paso('cargar.filaVacia', { fila });
		}
		const siguiente = this.dato(this.entradas.length);
		this.inicio[fila + 1] = siguiente;
		if (contar) {
			const datos = { fila, siguiente: fila + 1, posicion: siguiente };
			const clave = fila + 1 === this.filas ? 'csr.final' : valores.length > 0 ? 'csr.siguiente' : 'csr.filaVacia';
			this.paso(clave, datos, { nuevo: [siguiente, `inicio[${fila + 1}].flecha`] });
		}
	}

	/** Al pasarse de la columna se deja la fila: el inicio siguiente dice dónde seguir. */
	miradasEnFila(entradas, columna) {
		const parada = entradas.findIndex(e => e.c.v >= columna);
		return parada < 0 ? entradas : entradas.slice(0, parada + 1);
	}

	tramoDe(fila) {
		return [this.inicio[fila].v, this.inicio[fila + 1].v];
	}

	/** Dos inicios bastan para saber dónde está una fila, sin pasar por las demás. */
	irAFila(fila, donde) {
		const [desde, hasta] = this.tramoDe(fila);
		this.tramo = { fila, desde, hasta };
		this.contar('accesos', 2);
		const marcas = { activo: [this.inicio[fila], this.inicio[fila + 1], donde && casilla(donde)] };
		const datos = { fila, desde, hasta, cuantos: hasta - desde };
		this.paso(desde === hasta ? 'csr.tramoVacio' : 'csr.tramo', datos, marcas, { respuesta: desde === hasta ? 1 : opcionesTramo(desde, hasta) });
		return [desde, hasta];
	}

	localizar(donde) {
		return this.mirarColumnas(...this.irAFila(donde.fila, donde), donde);
	}

	meter({ i }, { fila, columna }, valor) {
		const detras = this.abrirHueco(i);
		if (detras > 0) {
			this.paso('csr.hueco', { posicion: i, cuantos: detras }, { activo: [`valor[${i}]`, `columna[${i}]`] });
		}
		const dato = this.valor(valor);
		this.entradas[i] = { c: this.dato(columna), dato };
		this.matriz[fila][columna] = dato;
		this.paso(detras > 0 ? 'csr.entra' : 'csr.alFinal', { valor: dato, columna }, { nuevo: [this.entradas[i].c, dato] });
		this.correrInicios(fila, 1, 'csr.sumaInicios');
	}

	quitar({ i }, { fila, columna }, viejo) {
		const detras = this.entradas.length - i - 1;
		this.entradas[i] = null;
		this.matriz[fila][columna] = null;
		this.paso('csr.quita', { viejo: { texto: viejo.v } }, { activo: [casilla({ fila, columna })] });
		this.entradas.splice(i, 1);
		this.contar('movimientos', detras);
		this.paso(detras > 0 ? 'csr.cierra' : 'csr.eraUltimo', { cuantos: detras });
		this.correrInicios(fila, -1, 'csr.restaInicios');
	}

	/** Las filas de detrás empiezan una posición más allá, o una menos. */
	correrInicios(fila, cuanto, clave) {
		const cambian = this.inicio.slice(fila + 1);
		cambian.forEach(d => { d.v += cuanto; });
		this.contar('cambios', cambian.length);
		this.paso(clave, { fila, cuantos: cambian.length }, { activo: cambian }, { respuesta: 2 });
	}

	leida() {
		return this.matriz.map((_, f) => {
			const fila = Array(this.columnas).fill(0);
			this.entradas.slice(...this.tramoDe(f)).filter(Boolean).forEach(e => { fila[e.c.v] = e.dato.v; });
			return fila;
		});
	}

	get ocupa() {
		const n = this.entradas.length;
		return { total: 2 * n + this.filas + 1, cuenta: `${n} × 2 + ${this.filas + 1}` };
	}
}
