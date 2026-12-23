import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 15;

// Fila, columna y valor de lo que no es cero.
const EJEMPLO = [[0, 1, 12], [0, 4, 7], [1, 3, 25], [2, 0, 9], [2, 2, 31], [2, 5, 4], [3, 4, 18], [4, 1, 50], [4, 3, 6]];
const FILA_VACIA = [[0, 0, 8], [0, 3, 15], [2, 1, 6], [2, 4, 22], [3, 2, 40], [4, 0, 11]];
const en = (ternas, f, c) => ternas.find(([tf, tc]) => tf === f && tc === c)?.[2] ?? 0;

const MATRICES = {
	ejemplo: (f, c) => en(EJEMPLO, f, c),
	filaVacia: (f, c) => en(FILA_VACIA, f, c),
	diagonal: (f, c) => (f === c ? (f + 1) * 11 : 0),
	tablero: (f, c) => ((f + c) % 2 === 0 ? f * 10 + c + 1 : 0),
	ceros: () => 0
};

/**
 * Lo común a las tres formas de guardarla. «matriz» es la tabla completa, la que
 * se quiere representar: un dato en cada casilla que no es cero y nulo en las demás.
 *
 * Cada forma aporta vaciarMemoria, guardarFila, localizar, meter y quitar.
 */
export class Dispersa extends Modelo {
	crear({ filas, columnas }) {
		this.filas = filas;
		this.columnas = columnas;
		// Mientras se carga una matriz, la memoria está a medias a propósito.
		this.cargando = false;
		this.cargar({ cual: 'ejemplo' });
	}

	/** Un valor. En pantalla nace de la casilla de la matriz en la que está. */
	valor(v) {
		const dato = this.dato(v);
		dato.desde = `m.${dato.id}`;
		return dato;
	}

	get total() {
		return this.matriz.flat().filter(Boolean).length;
	}

	// ---- Cargar una matriz entera ---------------------------------------------

	cargar({ cual }) {
		let caben = MAXIMO;
		const alAzar = () => (this.azar(4) === 0 && caben-- > 0 ? this.azar(98) + 1 : 0);
		const generar = cual === 'azar' ? alAzar : MATRICES[cual];
		const numeros = Array.from({ length: this.filas }, (_, f) => Array.from({ length: this.columnas }, (__, c) => generar(f, c)));
		this.matriz = numeros.map(fila => fila.map(v => (v ? this.valor(v) : null)));
		this.vaciarMemoria();
		const casillas = this.filas * this.columnas;
		if (this.total === 0) {
			this.matriz.forEach((_, f) => this.guardarFila(f, [], false));
			this.paso('cargar.ceros');
			return;
		}
		this.cargando = true;
		this.paso('cargar.empieza', { casillas, total: this.total });
		this.matriz.forEach((fila, f) => this.guardarFila(f, fila.map((dato, c) => ({ dato, c })).filter(x => x.dato), true));
		this.cargando = false;
		const { total: ocupa, cuenta } = this.ocupa;
		this.paso(ocupa < casillas ? 'cargar.ahorra' : 'cargar.noAhorra', { cuenta, ocupa, casillas });
	}

	// ---- Leer y escribir --------------------------------------------------------

	leer(donde) {
		this.paso('leer.pide', donde, { activo: [casilla(donde)] });
		const { esta } = this.localizar(donde);
		this.tramo = null;
		if (!esta) {
			this.paso('leer.cero', donde, { encontrado: [casilla(donde)] });
		}
	}

	escribir({ valor, fila, columna }) {
		const donde = { fila, columna };
		this.paso('escribir.pide', { valor, ...donde }, { activo: [casilla(donde)] });
		const sitio = this.localizar(donde);
		this.tramo = null;
		const viejo = this.matriz[fila][columna];
		if (viejo?.v === valor) {
			this.paso('escribir.igual', { valor: viejo, ...donde }, { encontrado: [viejo] });
		}
		else if (viejo && valor !== 0) {
			this.cambiar(sitio, donde, valor);
		}
		else if (viejo) {
			this.quitar(sitio, donde, viejo);
		}
		else if (valor === 0) {
			this.paso('escribir.nada', donde, { activo: [casilla(donde)] });
		}
		else if (this.total >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
		}
		else {
			this.meter(sitio, donde, valor);
		}
	}

	describir() {
		const filas = this.matriz.map(fila => fila.map(d => d?.v ?? 0).join(' '));
		return `Matriz de ${this.filas} filas y ${this.columnas} columnas: ${filas.join(' / ')}. Valores guardados: ${this.total}.`;
	}
}

/** Si no hay siguiente en la fila, «seguir» y «parar» serían lo mismo: no se pregunta. */
export function preguntaSeguir(sePasa, haySiguiente) {
	if (sePasa) {
		return { respuesta: 2 };
	}
	return haySiguiente ? { respuesta: 0 } : {};
}

/** Id de una casilla de la matriz completa. */
export const casilla = ({ fila, columna }) => `m[${fila},${columna}]`;

/**
 * Los valores en arreglos paralelos, fila a fila. Cada entrada es una posición:
 * { f?, c, dato }. Una entrada nula es un hueco a medio abrir o a medio cerrar.
 */
export class EnArreglos extends Dispersa {
	vaciarMemoria() {
		this.entradas = [];
		// Las posiciones de la fila que se está mirando: { fila, desde, hasta }.
		this.tramo = null;
	}

	/** Mira las columnas de una fila hasta dar con la buscada o pasarse de ella. */
	mirarColumnas(desde, hasta, donde) {
		const { fila, columna } = donde;
		for (let i = desde; i < hasta; i++) {
			const { c, dato } = this.entradas[i];
			this.contar('comparaciones');
			const datos = { fila, columna, suya: c, valor: dato };
			if (c.v === columna) {
				this.paso('busca.esta', datos, { encontrado: [c, dato] }, { respuesta: 1 });
				return { i, esta: true };
			}
			const sePasa = c.v > columna;
			this.paso(sePasa ? 'busca.sePasa' : 'busca.antes', datos, { comparando: [c], activo: [casilla(donde)] }, preguntaSeguir(sePasa, i + 1 < hasta));
			if (sePasa) {
				return { i, esta: false };
			}
		}
		if (hasta > desde) {
			this.paso('busca.filaAcaba', { fila, columna }, { activo: [casilla(donde)] });
		}
		return { i: hasta, esta: false };
	}

	cambiar({ i }, { fila, columna }, valor) {
		const viejo = this.entradas[i].dato.v;
		const dato = this.valor(valor);
		this.entradas[i].dato = dato;
		this.matriz[fila][columna] = dato;
		this.paso('escribir.cambia', { viejo, valor: dato }, { nuevo: [dato] });
	}

	/** Abre un hueco en la posición i. Devuelve cuántos se han movido. */
	abrirHueco(i) {
		const detras = this.entradas.length - i;
		this.entradas.splice(i, 0, null);
		this.contar('movimientos', detras);
		return detras;
	}

	// ---- Recorrer ---------------------------------------------------------------

	recorrerFila({ fila }) {
		this.paso('recorrer.pideFila', { fila }, { activo: this.casillasDeFila(fila) });
		const [desde, hasta] = this.irAFila(fila);
		const vistos = this.entradas.slice(desde, hasta).map(e => e.dato);
		vistos.forEach((dato, k) => {
			this.contar('visitas');
			const { c } = this.entradas[desde + k];
			this.paso('recorrer.valor', { valor: dato, columna: c }, { visitado: vistos.slice(0, k), activo: [c, dato] });
		});
		this.tramo = null;
		if (vistos.length > 0) {
			this.paso('recorrer.finFila', { fila, valores: vistos }, { visitado: vistos });
		}
		else {
			this.paso('recorrer.filaNada', { fila }, { activo: this.casillasDeFila(fila) });
		}
	}

	casillasDeFila(fila) {
		return this.matriz[fila].map((_, columna) => casilla({ fila, columna }));
	}

	/** Lo guardado va por filas: para sacar una columna hay que mirar en todas. */
	recorrerColumna({ columna }) {
		this.paso('columna.pide', { columna }, { activo: this.matriz.map((_, fila) => casilla({ fila, columna })) });
		const hallados = [];
		for (let fila = 0; fila < this.filas; fila++) {
			const [desde, hasta] = this.tramoDe(fila);
			this.tramo = { fila, desde, hasta };
			const miradas = this.miradasEnFila(this.entradas.slice(desde, hasta), columna);
			this.contar('comparaciones', miradas.length);
			const hallada = miradas.find(e => e.c.v === columna);
			const marcas = { visitado: [...hallados], comparando: miradas.filter(e => e !== hallada).map(e => e.c) };
			if (hallada) {
				this.paso('columna.hay', { fila, columna, valor: hallada.dato }, { ...marcas, encontrado: [hallada.c, hallada.dato] });
				hallados.push(hallada.dato);
			}
			else {
				this.paso('columna.noHay', { fila, columna }, { ...marcas, activo: [casilla({ fila, columna })] });
			}
		}
		this.tramo = null;
		const datos = { columna, valores: hallados, miradas: this.cuenta.comparaciones || 0, total: this.total };
		this.paso(hallados.length > 0 ? 'columna.fin' : 'columna.finNada', datos, { visitado: hallados });
	}
}

// ---- Coordenadas ------------------------------------------------------------------

/** Una tripleta por valor: su fila, su columna y él. Ordenadas por fila y columna. */
export class Coordenadas extends EnArreglos {
	/** Sin inicios no se puede saltar a la fila siguiente: hay que pasar por toda la fila. */
	miradasEnFila(entradas) {
		return entradas;
	}

	tripleta(fila, columna, dato) {
		return { f: this.dato(fila), c: this.dato(columna), dato };
	}

	guardarFila(fila, valores, contar) {
		const esPrimera = this.entradas.length === 0;
		valores.forEach(({ c, dato }) => this.entradas.push(this.tripleta(fila, c, dato)));
		if (contar) {
			this.contar('copias', valores.length);
			const clave = valores.length === 0 ? 'cargar.filaVacia' : esPrimera ? 'coo.fila' : 'coo.otraFila';
			this.paso(clave, { fila, valores: valores.map(x => x.dato), cuantas: valores.length }, { nuevo: valores.map(x => x.dato) });
		}
	}

	tramoDe(fila) {
		const antes = this.entradas.filter(e => e.f.v < fila).length;
		return [antes, antes + this.entradas.filter(e => e.f.v === fila).length];
	}

	/** Hasta llegar a una fila hay que pasar por las tripletas de las anteriores. */
	irAFila(fila, donde) {
		const [desde, hasta] = this.tramoDe(fila);
		if (desde > 0) {
			const pasadas = this.entradas.slice(0, desde).flatMap(e => [e.f, e.c, e.dato]);
			this.contar('comparaciones', desde);
			this.paso('coo.salta', { fila, cuantas: desde }, { descartado: pasadas, activo: donde ? [casilla(donde)] : [] });
		}
		if (desde === hasta) {
			this.paso('coo.sinFila', { fila }, { activo: donde ? [casilla(donde)] : [] });
		}
		return [desde, hasta];
	}

	localizar(donde) {
		return this.mirarColumnas(...this.irAFila(donde.fila, donde), donde);
	}

	meter({ i }, { fila, columna }, valor) {
		const detras = this.abrirHueco(i);
		if (detras > 0) {
			this.paso('coo.hueco', { posicion: i, cuantas: detras }, { activo: [`valor[${i}]`, `columna[${i}]`, `fila[${i}]`] });
		}
		const dato = this.valor(valor);
		const nueva = this.tripleta(fila, columna, dato);
		this.entradas[i] = nueva;
		this.matriz[fila][columna] = dato;
		this.paso(detras > 0 ? 'coo.entra' : 'coo.alFinal', { valor: dato, fila, columna }, { nuevo: [nueva.f, nueva.c, dato] });
	}

	quitar({ i }, { fila, columna }, viejo) {
		const detras = this.entradas.length - i - 1;
		this.entradas[i] = null;
		this.matriz[fila][columna] = null;
		this.paso('coo.quita', { viejo: { texto: viejo.v } }, { activo: [casilla({ fila, columna })] });
		this.entradas.splice(i, 1);
		this.contar('movimientos', detras);
		this.paso(detras > 0 ? 'coo.cierra' : 'coo.eraUltima', { cuantas: detras, total: this.total });
	}

	/** Cambiar cada fila por su columna, y volver a poner las tripletas en orden. */
	trasponer() {
		this.paso('trasponer.pide', { filas: this.filas, columnas: this.columnas });
		[this.filas, this.columnas] = [this.columnas, this.filas];
		this.matriz = Array.from({ length: this.filas }, (_, f) => this.matriz.map(fila => fila[f]));
		if (this.total === 0) {
			this.paso('trasponer.ceros');
			return;
		}
		this.entradas.forEach(e => { [e.f, e.c] = [e.c, e.f]; });
		this.contar('intercambios', this.entradas.length);
		this.paso('trasponer.cambia', { total: this.total }, { activo: ['rotulo.fila', 'rotulo.columna'] });
		const antes = [...this.entradas];
		this.entradas.sort((x, y) => x.f.v - y.f.v || x.c.v - y.c.v);
		const movidas = this.entradas.filter((e, i) => e !== antes[i]).length;
		this.contar('movimientos', movidas);
		this.paso(movidas > 0 ? 'trasponer.ordena' : 'trasponer.yaOrdenadas', { movidas }, {}, { respuesta: movidas > 0 ? 1 : 0 });
	}

	/** La matriz que sale leyendo solo lo guardado. */
	leida() {
		const tabla = Array.from({ length: this.filas }, () => Array(this.columnas).fill(0));
		this.entradas.filter(Boolean).forEach(e => { tabla[e.f.v][e.c.v] = e.dato.v; });
		return tabla;
	}

	get ocupa() {
		const n = this.entradas.length;
		return { total: 3 * n, cuenta: `${n} × 3` };
	}
}
