import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

const INICIALES = [12, 9, 15, 10, 20, 11, 30, 13, 14, 18, 25, 16, 22, 17, 28, 19];

/** El último 1 de un número en binario con los ceros que lleva detrás: 6 es 110 y da 10, o sea 2. */
export const ultimoUno = i => i & -i;

export const enBinario = i => i.toString(2);

/** La primera y la última posición que suma la casilla i. */
export const tramoDe = i => [i - ultimoUno(i) + 1, i];

const enPalabras = (desde, hasta) => (desde === hasta ? `solo la ${hasta}` : `de la ${desde} a la ${hasta}`);
const cubre = i => enPalabras(...tramoDe(i));
const barra = i => `tramo${i}`;

/**
 * Árbol de Fenwick. Es un arreglo con una casilla por valor, y las posiciones
 * empiezan en 1: el hueco 0 de los dos arreglos no se usa. La casilla i suma los
 * valores del tramo que acaba en i y mide lo que diga su último 1.
 */
export class Fenwick extends Modelo {
	crear({ casillas = 8 } = {}) {
		this.poner(INICIALES.slice(0, casillas));
		this.arbol = [null, ...this.valores.slice(1).map((_, k) => this.dato(this.sumaReal(...tramoDe(k + 1))))];
		this.recoger();
	}

	poner(valores) {
		this.valores = [null, ...valores.map(v => this.dato(v))];
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// Corchetes sobre los valores: [{ id, desde, hasta, texto, piso }].
		this.corchetes = [];
		// Las flechas de casilla a casilla: [{ de, a }].
		this.saltos = [];
		// Las sumas que se van juntando: [{ id, titulo, signo, partes, total }].
		this.cuentas = [];
		// La casilla cuyo número en binario se está mirando.
		this.mirada = null;
		// Al construir, las casillas a las que todavía les falta algo.
		this.aMedias = [];
	}

	get tamano() {
		return this.valores.length - 1;
	}

	sumaReal(desde, hasta) {
		return this.valores.slice(desde, hasta + 1).reduce((s, d) => s + d.v, 0);
	}

	// ---- Qué suma una casilla ---------------------------------------------------

	mirar({ posicion: i }) {
		const cuantas = ultimoUno(i);
		const casilla = this.arbol[i];
		this.mirada = i;
		this.paso('mirar.binario', { casilla: i, binario: enBinario(i), cola: enBinario(cuantas), cuantas }, { activo: [casilla] });
		const [desde, hasta] = tramoDe(i);
		this.corchetes = [{ id: 'cubre', desde, hasta, texto: casilla.v, piso: 0 }];
		this.paso('mirar.cubre', { casilla: i, cuantas, cubre: cubre(i), suma: casilla }, { solucion: [barra(i), casilla] });
		this.recoger();
	}

	// ---- Sumar --------------------------------------------------------------------

	sumar({ posicion: hasta }) {
		const pedido = { id: 'pedido', desde: 1, hasta, texto: '?', piso: 1 };
		this.corchetes = [pedido];
		this.paso('sumar.pide', { hasta }, { activo: [this.valores[hasta]] });
		const { total, trozos } = this.juntar(hasta);
		pedido.texto = total.v;
		this.paso('sumar.fin', { total, miradas: trozos.length }, { solucion: [...trozos.map(barra), total] });
		this.recoger();
	}

	tramo({ desde, hasta }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		const pedido = { id: 'pedido', desde, hasta, texto: '?', piso: 1 };
		this.corchetes = [pedido];
		this.paso('tramo.pide', { desde, hasta }, { activo: this.valores.slice(desde, hasta + 1) });
		const { total, trozos } = this.juntar(hasta);
		if (desde === 1) {
			pedido.texto = total.v;
			this.paso('tramo.desdeUno', { total }, { solucion: [...trozos.map(barra), total] });
			this.recoger();
			return;
		}
		this.corchetes.push({ id: 'falta', desde: 1, hasta: desde - 1, texto: 'sobra', piso: 0 });
		this.paso('tramo.lleva', { hasta, total, sobra: enPalabras(1, desde - 1) }, { solucion: trozos.map(barra), descartado: this.valores.slice(1, desde) });
		const sobra = this.juntar(desde - 1, trozos);
		this.saltos = [];
		const queda = this.dato(total.v - sobra.total.v);
		pedido.texto = queda.v;
		this.cuentas.push({ id: 'tramo', titulo: enPalabras(desde, hasta), signo: '−', partes: [this.copia(total), this.copia(sobra.total)], total: queda });
		this.contar('calculos');
		this.paso('tramo.resta', { total, sobra: entreParentesis(sobra.total), queda }, { solucion: [queda, ...this.valores.slice(desde, hasta + 1)] });
		this.recoger();
	}

	/**
	 * Junta los trozos que forman la suma desde el principio hasta una posición, de
	 * atrás hacia delante. Con «sumados», lo que se junta es para quitarlo.
	 */
	juntar(hasta, sumados = null) {
		const cuenta = { id: sumados ? 'sobra' : 'hasta', titulo: enPalabras(1, hasta), signo: '+', partes: [], total: this.dato(0) };
		const trozos = [];
		this.cuentas.push(cuenta);
		this.saltos = [];
		let previa = null;
		for (let i = hasta; i > 0; i -= ultimoUno(i)) {
			const casilla = this.arbol[i];
			if (previa) {
				this.saltos.push({ de: previa, a: i });
			}
			cuenta.partes.push(this.copia(casilla));
			cuenta.total.v += casilla.v;
			this.contar('accesos');
			this.faltaHasta(i - ultimoUno(i));
			const marcas = { solucion: (sumados || trozos).map(barra), descartado: sumados ? trozos.map(barra) : [], activo: [casilla, barra(i)] };
			const datos = { casilla: i, valor: casilla, cubre: cubre(i), falta: enPalabras(1, i) };
			if (previa) {
				this.paso('juntar.salta', { ...datos, previa, largo: ultimoUno(previa) }, marcas, elegir(i, [previa - 1, previa >> 1, i - ultimoUno(i), i - 1]));
			}
			else {
				this.paso('juntar.primera', datos, marcas);
			}
			trozos.push(i);
			previa = i;
		}
		this.saltos.push({ de: previa, a: 0 });
		// Con un solo trozo no hay nada que sumar: el total es él mismo.
		return { total: trozos.length > 1 ? cuenta.total : cuenta.partes[0], trozos };
	}

	/** El corchete encoge hasta dejar solo lo que queda por sumar. */
	faltaHasta(hasta) {
		this.corchetes = this.corchetes.filter(c => c.id !== 'falta');
		if (hasta > 0) {
			this.corchetes.push({ id: 'falta', desde: 1, hasta, texto: 'falta', piso: 0 });
		}
	}

	// ---- Cambiar ------------------------------------------------------------------

	/** Sumarle una cantidad a una posición, o poner en ella un valor nuevo. */
	cambiar({ posicion, modo, cantidad }) {
		const valor = this.valores[posicion];
		const antes = valor.v;
		const diferencia = modo === 'poner' ? cantidad - antes : cantidad;
		if (diferencia === 0) {
			this.paso('cambiar.igual', { posicion, valor }, { activo: [valor] });
			return;
		}
		valor.v += diferencia;
		this.paso(modo === 'poner' ? 'cambiar.poner' : 'cambiar.sumar', { posicion, antes, ahora: valor, accion: accion(diferencia) }, { nuevo: [valor] });
		this.subir(posicion, diferencia);
	}

	/** Suma lo mismo a todas las casillas que cubren una posición, de la más corta a la más larga. */
	subir(posicion, cantidad) {
		const cambiadas = [];
		let previa = null;
		let i = posicion;
		for (; i <= this.tamano; i += ultimoUno(i)) {
			const casilla = this.arbol[i];
			const antes = casilla.v;
			casilla.v += cantidad;
			this.contar('calculos');
			const marcas = { nuevo: [this.valores[posicion], ...cambiadas.map(c => this.arbol[c])], visitado: cambiadas.map(barra), activo: [casilla, barra(i)] };
			const datos = { posicion, casilla: i, antes, ahora: casilla };
			if (previa) {
				this.saltos.push({ de: previa, a: i });
				this.paso('subir.salta', { ...datos, previa, largo: ultimoUno(previa) }, marcas, elegir(i, [previa + 1, previa + 2, previa * 2, i + 1]));
			}
			else {
				this.paso('subir.primera', datos, marcas);
			}
			cambiadas.push(i);
			previa = i;
		}
		this.saltos.push({ de: previa, a: i });
		this.paso('subir.fin', { previa, largo: ultimoUno(previa), fuera: i, tamano: this.tamano, cuantas: cambiadas.length },
			{ encontrado: cambiadas.flatMap(c => [this.arbol[c], barra(c)]), nuevo: [this.valores[posicion]] });
		this.recoger();
	}

	// ---- Construir ------------------------------------------------------------------

	/** Cada casilla, cuando está completa, le pasa su suma a la siguiente que la cubre. */
	construir({ valores }) {
		this.recoger();
		this.poner(valores);
		const n = valores.length;
		this.arbol = [null, ...this.valores.slice(1).map(d => this.copia(d))];
		if (n === 1) {
			this.paso('construir.unValor', { valor: this.arbol[1] }, { encontrado: [this.arbol[1]] });
			return;
		}
		this.aMedias = Array.from({ length: n }, (_, k) => k + 1).filter(i => ultimoUno(i) > 1);
		this.paso('construir.copia', {}, { nuevo: this.arbol.slice(1) });
		for (let i = 1; i <= n; i++) {
			if (i > 4 && i < n - 1) {
				this.pasarElResto(i);
				break;
			}
			this.pasar(i);
		}
		this.aMedias = [];
		this.saltos = [];
		this.paso('construir.fin', { sumas: this.cuenta.calculos || 0 }, { encontrado: this.arbol.slice(1) });
		this.recoger();
	}

	/** Suma la casilla i, que ya está completa, en la siguiente que la cubre. */
	darSuma(i) {
		const j = i + ultimoUno(i);
		if (j > this.tamano) {
			return null;
		}
		const recibe = this.arbol[j];
		const antes = recibe.v;
		recibe.v += this.arbol[i].v;
		this.contar('calculos');
		// La última que le suma algo a una casilla es la de su izquierda.
		if (j === i + 1) {
			this.aMedias = this.aMedias.filter(c => c !== j);
		}
		this.saltos.push({ de: i, a: j });
		return { j, antes, recibe };
	}

	pasar(i) {
		this.saltos = [];
		const dada = this.darSuma(i);
		if (dada) {
			const { j, antes, recibe } = dada;
			this.paso('construir.pasa', { casilla: i, suma: this.arbol[i], siguiente: j, antes, ahora: recibe }, { activo: [this.arbol[i], barra(i)], nuevo: [recibe, barra(j)] },
				elegir(j, [i + 1, i + 2, i * 2, j * 2]));
		}
	}

	/** Todas las que quedan, sin flechas: serían demasiadas a la vez. */
	pasarElResto(desde) {
		const reciben = [];
		for (let i = desde; i <= this.tamano; i++) {
			reciben.push(this.darSuma(i)?.recibe);
		}
		this.saltos = [];
		this.paso('construir.resto', { desde }, { nuevo: reciben.filter(Boolean) });
	}

	// ---- Buscar por suma --------------------------------------------------------------

	/** La primera posición en la que la suma desde el principio llega a la meta. */
	buscar({ meta }) {
		const negativo = this.valores.find(d => d?.v < 0);
		if (negativo) {
			this.paso('buscar.negativos', { valor: negativo }, { error: [negativo] });
			return;
		}
		const cuenta = { id: 'llevamos', titulo: `para llegar a ${meta}`, signo: '+', partes: [], total: this.dato(0) };
		this.cuentas = [cuenta];
		let salto = 1;
		while (salto * 2 <= this.tamano) {
			salto *= 2;
		}
		this.paso('buscar.pide', { meta, primera: salto });
		const pasadas = [];
		const tomadas = [];
		let llega = 0;
		for (; salto > 0 && llega < this.tamano; salto >>= 1) {
			const i = llega + salto;
			if (i > this.tamano) {
				this.paso('buscar.noExiste', { casilla: i, tamano: this.tamano }, { solucion: tomadas.map(barra), descartado: pasadas.map(barra) });
				continue;
			}
			const casilla = this.arbol[i];
			const faltaba = meta - cuenta.total.v;
			const cabe = casilla.v < faltaba;
			this.contar('comparaciones');
			if (cabe) {
				this.saltos.push({ de: llega, a: i });
				cuenta.partes.push(this.copia(casilla));
				cuenta.total.v += casilla.v;
				llega = i;
			}
			const marcas = { solucion: tomadas.map(barra), descartado: pasadas.map(barra), [cabe ? 'activo' : 'comparando']: [casilla, barra(i)] };
			(cabe ? tomadas : pasadas).push(i);
			this.paso(cabe ? 'buscar.toma' : 'buscar.pasa', { casilla: i, suma: casilla, faltaba, falta: faltaba - casilla.v }, marcas, { respuesta: cabe ? 0 : 1 });
		}
		this.concluir(meta, llega, cuenta.total, tomadas);
		this.recoger();
	}

	concluir(meta, llega, total, tomadas) {
		if (llega === this.tamano) {
			this.paso('buscar.noHay', { meta, total }, { activo: [total] });
			return;
		}
		const valor = this.valores[llega + 1];
		this.paso(llega === 0 ? 'buscar.laPrimera' : 'buscar.fin', { meta, llega: enPalabras(1, llega), total, valor, posicion: llega + 1 }, { solucion: tomadas.map(barra), encontrado: [valor] });
	}

	describir() {
		const lista = datos => datos.slice(1).map(d => d.v).join(', ');
		return `Valores: ${lista(this.valores)}. Árbol: ${lista(this.arbol)}.`;
	}
}

/** Restar un número negativo se escribe con paréntesis: 5 − (−3). */
const entreParentesis = dato => (dato.v < 0 ? { texto: `(${mostrar(dato.v)})`, id: dato.id } : dato);

const accion = cantidad => (cantidad > 0 ? `sumar ${cantidad}` : `restar ${-cantidad}`);

/** Pregunta por la casilla siguiente: la buena entre las que se confunden con ella. */
function elegir(buena, parecidas) {
	const otras = [...new Set(parecidas)].filter(i => i > 0 && i !== buena).slice(0, 2);
	if (otras.length === 0) {
		return {};
	}
	const opciones = [buena, ...otras].sort((a, b) => a - b);
	return { respuesta: { correcta: opciones.indexOf(buena), opciones: opciones.map(i => `La ${i}`) } };
}
