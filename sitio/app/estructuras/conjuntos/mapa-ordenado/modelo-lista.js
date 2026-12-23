import { MapaOrdenado } from './modelo.js';

/** Entradas que admite el dibujo. */
export const MAXIMO = 7;

/**
 * Tabla hash con cadenas en la que cada entrada pertenece, además, a una lista
 * doble que las une todas por orden de llegada: la fila.
 *
 * Cada entrada tiene tres enlaces: cadena (la siguiente de su cubeta) y ant y
 * sig (sus vecinas en la fila).
 */
export class MapaEnLista extends MapaOrdenado {
	crear({ cubetas = 5, orden = 'llegada' } = {}) {
		// En cada cubeta, la primera entrada de su cadena.
		this.cubetas = Array(cubetas).fill(null);
		// 'llegada', o 'uso' si consultar una clave la manda al final.
		this.orden = orden;
		this.primera = null;
		this.ultima = null;
		this.turno = 1;
		this.limpiar();
	}

	limpiar() {
		this.calculo = null;
		this.actual = null;
		// Lo que se ve mientras alguna entrada no está bien enganchada en la fila.
		this.visibles = null;
	}

	/** Las entradas, siguiendo la fila. */
	get entradas() {
		const lista = [];
		for (let e = this.primera; e && !lista.includes(e); e = e.sig) {
			lista.push(e);
		}
		return lista;
	}

	cadena(i) {
		const lista = [];
		for (let e = this.cubetas[i]; e && !lista.includes(e); e = e.cadena) {
			lista.push(e);
		}
		return lista;
	}

	// ---- La cubeta: encontrar una clave ---------------------------------------------

	/** Devuelve la entrada de la clave, o null, y la que va antes en su cadena. */
	localizar(clave) {
		const m = this.cubetas.length;
		const i = clave % m;
		this.calculo = { dato: this.dato(clave), i };
		this.contar('calculos');
		this.paso('cubeta', { clave: this.calculo.dato, m, i, ultima: m - 1 }, { activo: [this.calculo.dato, `t[${i}]`] }, { respuesta: this.candidatas(clave, m) });
		let anterior = null;
		for (const entrada of this.cadena(i)) {
			this.contar('comparaciones');
			if (entrada.v === clave) {
				return { i, anterior, entrada };
			}
			this.paso(entrada.cadena ? 'cadena.otra' : 'cadena.ultima', { clave: this.calculo.dato, otra: entrada }, { comparando: [entrada] });
			anterior = entrada;
		}
		return { i, anterior, entrada: null };
	}

	contarQueNoEsta(i) {
		this.paso('cubeta.no', { clave: this.calculo.dato, i }, { activo: [`t[${i}]`] });
		this.limpiar();
	}

	// ---- Poner ----------------------------------------------------------------------

	poner({ clave, valor }) {
		this.limpiar();
		const { i, anterior, entrada } = this.localizar(clave);
		if (entrada) {
			this.cambiarValor(entrada, valor, this.orden === 'uso' ? 'poner.cambiaPorUso' : 'poner.cambia');
			this.usar(entrada);
		}
		else if (this.entradas.length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO, clave: this.calculo.dato });
		}
		else {
			this.estrenar(i, anterior, clave, valor);
		}
		this.limpiar();
	}

	estrenar(i, anterior, clave, valor) {
		const nueva = { ...this.nuevaEntrada(clave, valor), cadena: null, ant: null, sig: null, desde: this.calculo.dato.id };
		this.visibles = [...this.entradas, nueva];
		this.contar('reservas');
		this.paso('poner.nueva', { clave: nueva, valor: nueva.valor }, { nuevo: [nueva] }, this.primera ? { respuesta: 1 } : {});
		this.apuntarCadena(i, anterior, nueva);
		this.paso(anterior ? 'poner.enCadena' : 'poner.enCubeta', { clave: nueva, i, a: anterior }, { activo: [enlaceDeCadena(i, anterior)] });
		this.calculo = null;
		this.engancharAlFinal(nueva);
	}

	/** Lo que señalaba a una entrada de la cadena (otra, o la cubeta) pasa a señalar a b. */
	apuntarCadena(i, a, b) {
		if (a) {
			a.cadena = b;
		}
		else {
			this.cubetas[i] = b;
		}
		this.contar('enlaces');
	}

	/** Dos enlaces: la nueva señala a la última, y la última, a la nueva. */
	engancharAlFinal(nueva) {
		const a = this.ultima;
		if (!a) {
			this.contar('enlaces', 2);
			this.primera = nueva;
			this.ultima = nueva;
			this.paso('fila.unica', { clave: nueva }, { nuevo: [nueva] });
			return;
		}
		nueva.ant = a;
		this.contar('enlaces');
		this.paso('fila.anterior', { clave: nueva, a }, { activo: [`${nueva.id}.ant`] });
		this.cerrarFila(a, nueva);
	}

	cerrarFila(a, entrada) {
		a.sig = entrada;
		this.ultima = entrada;
		this.contar('enlaces');
		this.paso('fila.siguiente', { clave: entrada, a }, { activo: [`${a.id}.sig`] });
	}

	// ---- Buscar ---------------------------------------------------------------------

	buscar({ clave }) {
		this.limpiar();
		const { i, entrada } = this.localizar(clave);
		if (!entrada) {
			this.contarQueNoEsta(i);
			return;
		}
		this.paso('buscar.si', { clave: entrada, valor: entrada.valor, veces: this.cuenta.comparaciones }, { encontrado: [entrada] });
		this.usar(entrada);
		this.limpiar();
	}

	/** Con orden de uso, la entrada que se acaba de tocar pasa al final de la fila. */
	usar(entrada) {
		if (this.orden !== 'uso') {
			return;
		}
		this.calculo = null;
		entrada.turno = this.turno++;
		if (entrada === this.ultima) {
			this.paso('uso.yaEsLaUltima', { clave: entrada }, { activo: [entrada] });
			return;
		}
		this.visibles = this.entradas;
		this.paso('uso.seMueve', { clave: entrada }, { activo: [entrada] }, { respuesta: 1 });
		this.soltarDeLaFila(entrada);
		this.visibles = [...this.entradas, entrada];
		const a = this.ultima;
		entrada.ant = a;
		entrada.sig = null;
		this.contar('enlaces', 2);
		this.paso('uso.anterior', { clave: entrada, a }, { activo: [`${entrada.id}.ant`] });
		this.cerrarFila(a, entrada);
	}

	// ---- Quitar ---------------------------------------------------------------------

	quitar({ clave }) {
		this.limpiar();
		const { i, anterior, entrada } = this.localizar(clave);
		if (!entrada) {
			this.contarQueNoEsta(i);
			return;
		}
		this.paso('quitar.esta', { clave: entrada }, { borrar: [entrada] });
		this.visibles = this.entradas;
		this.soltarDeLaCubeta(i, anterior, entrada);
		this.calculo = null;
		this.soltarDeLaFila(entrada, { borrar: [entrada] });
		this.visibles = null;
		this.paso('quitar.fin', { clave: { texto: entrada.v }, quedan: this.entradas.length });
		this.limpiar();
	}

	soltarDeLaCubeta(i, a, entrada) {
		const b = entrada.cadena;
		this.apuntarCadena(i, a, b);
		entrada.cadena = null;
		const caso = a ? (b ? 'cadena.salta' : 'cadena.termina') : (b ? 'cubeta.salta' : 'cubeta.vacia');
		this.paso(caso, { clave: entrada, i, a, b }, { borrar: [entrada], activo: [b ? enlaceDeCadena(i, a) : a || `t[${i}]`] });
	}

	/** Sus vecinas se enlazan entre sí. No hay que buscarlas: la entrada las conoce. */
	soltarDeLaFila(entrada, marcas = {}) {
		const { ant: a, sig: b } = entrada;
		if (a && b) {
			a.sig = b;
			this.contar('enlaces');
			this.paso('fila.saltaSiguiente', { clave: entrada, a, b }, { ...marcas, activo: [`${a.id}.sig`] });
			b.ant = a;
			this.contar('enlaces');
			this.paso('fila.saltaAnterior', { clave: entrada, a, b }, { ...marcas, activo: [`${b.id}.ant`] });
			return;
		}
		this.contar('enlaces', 2);
		if (b) {
			this.primera = b;
			b.ant = null;
			this.paso('fila.nuevaPrimera', { clave: entrada, b }, { ...marcas, activo: [b] });
		}
		else if (a) {
			this.ultima = a;
			a.sig = null;
			this.paso('fila.nuevaUltima', { clave: entrada, a }, { ...marcas, activo: [a] });
		}
		else {
			this.primera = null;
			this.ultima = null;
			this.paso('fila.vacia', { clave: entrada }, marcas);
		}
	}

	// ---- Recorrer -------------------------------------------------------------------

	recorrer() {
		this.limpiar();
		if (!this.primera) {
			this.paso('vacio');
			return;
		}
		const vistas = [];
		const variasEntradas = this.primera !== this.ultima;
		for (let e = this.primera; e; e = e.sig) {
			this.actual = e;
			this.contar('visitas');
			const caso = e.sig ? (e.ant ? 'recorrer.visita' : 'recorrer.primera') : (e.ant ? 'recorrer.ultima' : 'recorrer.unica');
			this.paso(caso, { clave: e, valor: e.valor }, { visitado: [...vistas], activo: [e] });
			vistas.push(e);
		}
		this.actual = null;
		const porCubetas = this.cubetas.flatMap((_, i) => this.cadena(i));
		const final = this.orden === 'uso' ? 'recorrer.finPorUso' : 'recorrer.fin';
		this.paso(variasEntradas ? final : 'recorrer.finUna', { claves: vistas, porCubetas }, { visitado: vistas });
	}

	vaciar() {
		this.crear({ cubetas: this.cubetas.length, orden: this.orden });
		this.paso('vaciar');
	}
}

const enlaceDeCadena = (i, a) => (a ? `${a.id}.cadena` : `t[${i}].cadena`);
