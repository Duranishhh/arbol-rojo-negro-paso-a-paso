import { Dispersa, casilla, preguntaSeguir } from './modelo.js';

/** Las dos direcciones: por la fila se avanza con «der» y por la columna, con «aba». */
const FILA = { sig: 'der', nombre: 'fila', otra: 'columna' };
const COLUMNA = { sig: 'aba', nombre: 'columna', otra: 'fila' };

/**
 * Listas cruzadas: un nodo por cada valor que no es cero, enlazado con el
 * siguiente de su fila y con el siguiente de su columna. Hay una cabecera por fila
 * y otra por columna.
 */
export class Enlazada extends Dispersa {
	vaciarMemoria() {
		const cabeceras = (cuantas, nombre) => Array.from({ length: cuantas }, (_, i) => ({ id: `${nombre}${i}`, primero: null }));
		this.fila = cabeceras(this.filas, 'fila');
		this.columna = cabeceras(this.columnas, 'columna');
		// El nodo que está a medio poner o a medio quitar.
		this.moviendo = null;
	}

	/** Los nodos de una fila o de una columna, siguiendo solo sus enlaces. */
	lista(lado, i) {
		const vistos = [];
		for (let n = this[lado.nombre][i].primero; n && !vistos.includes(n); n = n[lado.sig]) {
			vistos.push(n);
		}
		return vistos;
	}

	get porFilas() {
		return this.fila.flatMap((_, i) => this.lista(FILA, i));
	}

	get porColumnas() {
		return this.columna.flatMap((_, i) => this.lista(COLUMNA, i));
	}

	get nodos() {
		return [...new Set([...this.porFilas, ...this.porColumnas, ...(this.moviendo ? [this.moviendo] : [])])];
	}

	/** El dato de la matriz se convierte en un nodo: es el mismo valor, con enlaces. */
	comoNodo(dato, fila, columna) {
		return Object.assign(dato, { fila, columna, der: null, aba: null });
	}

	guardarFila(fila, valores, contar) {
		valores.forEach(({ c, dato }) => {
			const nodo = this.comoNodo(dato, fila, c);
			this.enlazar(FILA, nodo, this.lista(FILA, fila).at(-1) ?? null, nodo);
			this.enlazar(COLUMNA, nodo, this.lista(COLUMNA, c).at(-1) ?? null, nodo);
		});
		if (contar) {
			this.contar('reservas', valores.length);
			this.paso(valores.length ? 'enl.fila' : 'cargar.filaVacia', { fila, valores: valores.map(x => x.dato) }, { nuevo: valores.map(x => x.dato) });
		}
	}

	/** El enlace de a, o el de la cabecera del nodo si a es nulo, pasa a destino. */
	enlazar(lado, nodo, a, destino) {
		if (a) {
			a[lado.sig] = destino;
		}
		else {
			this[lado.nombre][nodo[lado.nombre]].primero = destino;
		}
		this.contar('enlaces');
	}

	/** Id de la flecha que lleva hasta un nodo. */
	flecha(lado, nodo, a) {
		return a ? `${a.id}.${lado.sig}` : `${lado.nombre}${nodo[lado.nombre]}.primero`;
	}

	// ---- Buscar -------------------------------------------------------------------

	localizar(donde) {
		const { fila, columna } = donde;
		let a = null;
		let b = this.fila[fila].primero;
		if (!b) {
			this.paso('enl.filaVacia', { fila }, { activo: [casilla(donde), `fila${fila}`] });
			return { a, b, esta: false };
		}
		while (b) {
			this.contar('comparaciones');
			const datos = { fila, columna, suya: b.columna, valor: b };
			if (b.columna === columna) {
				this.paso('busca.esta', datos, { encontrado: [b] }, { respuesta: 1 });
				return { a, b, esta: true };
			}
			const sePasa = b.columna > columna;
			this.paso(sePasa ? 'busca.sePasa' : 'busca.antes', datos, { comparando: [b], activo: [casilla(donde)] }, preguntaSeguir(sePasa, Boolean(b.der)));
			if (sePasa) {
				return { a, b, esta: false };
			}
			a = b;
			b = b.der;
		}
		this.paso('busca.filaAcaba', { fila, columna }, { activo: [casilla(donde)] });
		return { a, b: null, esta: false };
	}

	/** Baja por la columna del nodo hasta el que va justo encima de él. */
	quienVaEncima(nodo) {
		let a = null;
		const pendiente = { [this.lista(COLUMNA, nodo.columna).includes(nodo) ? 'borrar' : 'frontera']: [nodo] };
		for (let n = this.columna[nodo.columna].primero; n && n !== nodo && n.fila < nodo.fila; n = n.aba) {
			a = n;
			this.contar('comparaciones');
			this.paso('enl.baja', { valor: n, suya: n.fila, fila: nodo.fila, columna: nodo.columna }, { comparando: [n], ...pendiente });
		}
		return a;
	}

	// ---- Escribir -------------------------------------------------------------------

	cambiar({ b }, _donde, valor) {
		const viejo = b.v;
		b.v = valor;
		this.paso('escribir.cambia', { viejo, valor: b }, { nuevo: [b] });
	}

	meter({ a, b }, { fila, columna }, valor) {
		const nodo = this.comoNodo(this.valor(valor), fila, columna);
		this.matriz[fila][columna] = nodo;
		this.moviendo = nodo;
		this.contar('reservas');
		this.paso('enl.nuevo', { valor: nodo, fila, columna }, { nuevo: [nodo] });
		this.enganchar(FILA, nodo, a, b);
		this.paso('enl.faltaColumna', { valor: nodo, columna }, { frontera: [nodo], activo: [`columna${columna}`] }, { respuesta: 1 });
		const encima = this.quienVaEncima(nodo);
		this.enganchar(COLUMNA, nodo, encima, encima ? encima.aba : this.columna[columna].primero);
		this.moviendo = null;
		this.paso('enl.fin', { valor: nodo }, { nuevo: [nodo] });
	}

	/** Primero el enlace del nodo nuevo, si tiene a alguien detrás; después, el que llega a él. */
	enganchar(lado, nodo, a, b) {
		const datos = { valor: nodo, a, b, lista: lado.nombre, numero: nodo[lado.nombre] };
		if (b) {
			nodo[lado.sig] = b;
			this.contar('enlaces');
			this.paso('enl.suSiguiente', datos, { nuevo: [nodo], activo: [`${nodo.id}.${lado.sig}`] });
		}
		this.enlazar(lado, nodo, a, nodo);
		this.paso(a ? 'enl.entra' : 'enl.entraPrimero', datos, { nuevo: [nodo], activo: [this.flecha(lado, nodo, a)] });
	}

	quitar({ a, b: nodo }, { fila, columna }) {
		this.matriz[fila][columna] = null;
		this.moviendo = nodo;
		this.paso('enl.quitar', { valor: nodo }, { borrar: [nodo] });
		this.desenganchar(FILA, nodo, a);
		this.paso('enl.sigueEnColumna', { valor: nodo, columna }, { borrar: [nodo], activo: [`columna${columna}`] }, { respuesta: 1 });
		this.desenganchar(COLUMNA, nodo, this.quienVaEncima(nodo));
		this.moviendo = null;
		this.paso('enl.libera', { valor: { texto: nodo.v } });
	}

	desenganchar(lado, nodo, a) {
		const b = nodo[lado.sig];
		this.enlazar(lado, nodo, a, b);
		const datos = { valor: nodo, a, b, lista: lado.nombre, numero: nodo[lado.nombre] };
		const clave = a && b ? 'enl.salta' : a ? 'enl.quitaUltimo' : b ? 'enl.quitaPrimero' : 'enl.quitaUnico';
		this.paso(clave, datos, { borrar: [nodo], activo: [b ? this.flecha(lado, nodo, a) : a || `${lado.nombre}${nodo[lado.nombre]}`] });
	}

	// ---- Recorrer -------------------------------------------------------------------

	recorrerFila({ fila }) {
		this.recorrer(FILA, fila);
	}

	recorrerColumna({ columna }) {
		this.recorrer(COLUMNA, columna);
	}

	recorrer(lado, numero) {
		const nodos = this.lista(lado, numero);
		const datos = { lista: lado.nombre, otra: lado.otra, numero };
		if (nodos.length === 0) {
			this.paso('enl.listaNada', datos, { activo: [`${lado.nombre}${numero}`] });
			return;
		}
		nodos.forEach((n, k) => {
			this.contar('visitas');
			const marcas = { visitado: nodos.slice(0, k), activo: [n, this.flecha(lado, n, nodos[k - 1])] };
			this.paso(k === 0 ? 'enl.recorrePrimero' : 'enl.recorreSiguiente', { ...datos, valor: n, suya: n[lado.otra] }, marcas);
		});
		this.paso('enl.recorreFin', { ...datos, valores: nodos }, { visitado: nodos });
	}

	get ocupa() {
		const n = this.nodos.length;
		return { total: 5 * n + this.filas + this.columnas, cuenta: `${n} × 5 + ${this.filas + this.columnas}` };
	}
}
