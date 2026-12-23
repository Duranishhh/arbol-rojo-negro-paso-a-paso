import { Modelo } from '../../../nucleo/modelo.js';

/** Lo que cabe en el dibujo. */
export const MAX_DOCUMENTOS = 7;
export const MAX_FILAS = 10;

const separar = texto => texto.trim().toLowerCase().split(/\s+/);

/**
 * Índice invertido: un diccionario con una fila por palabra y, en cada fila, la
 * lista ordenada de los documentos en los que aparece.
 */
export class IndiceInvertido extends Modelo {
	crear() {
		this.documentos = [];
		this.filas = [];
		// El documento que se está indexando y las listas que se están mezclando.
		this.actual = null;
		this.consulta = null;
	}

	// ---- Indexar --------------------------------------------------------------

	indexar({ valor }) {
		const palabras = separar(valor);
		if (this.documentos.length >= MAX_DOCUMENTOS) {
			this.paso('indexar.lleno', { maximo: MAX_DOCUMENTOS });
			return;
		}
		if (this.filas.length + this.nuevas(palabras).length > MAX_FILAS) {
			this.paso('indexar.sinFilas', { maximo: MAX_FILAS });
			return;
		}
		const documento = this.recibir(palabras);
		documento.palabras.forEach(palabra => this.apuntar(palabra, documento.numero));
		const n = new Set(palabras).size;
		this.paso('indexar.fin', { d: documento.numero, n }, { encontrado: [documento] });
		this.actual = null;
	}

	/** Palabras distintas que todavía no tienen fila. */
	nuevas(palabras) {
		return [...new Set(palabras)].filter(p => !this.filaDe(p));
	}

	recibir(palabras) {
		const documento = { id: this.id('doc'), numero: this.dato(this.documentos.length + 1), palabras: palabras.map(p => this.dato(p)) };
		this.documentos.push(documento);
		this.actual = documento.id;
		const clave = this.documentos.length === 1 ? 'indexar.primero' : 'indexar.llega';
		this.paso(clave, { d: documento.numero, texto: palabras.join(' ') }, { nuevo: [documento] });
		return documento;
	}

	/** Apunta el documento en la lista de la palabra, abriéndole fila si hace falta. */
	apuntar(palabra, numero) {
		this.contar('accesos');
		const fila = this.filaDe(palabra.v);
		if (!fila) {
			this.abrirFila(palabra, numero);
			return;
		}
		const ultimo = fila.lista.at(-1);
		if (ultimo.v === numero.v) {
			this.paso('palabra.repetida', { palabra, d: numero }, { activo: [palabra], encontrado: [ultimo] }, { respuesta: 1 });
			return;
		}
		const apunte = this.copia(numero);
		fila.lista.push(apunte);
		this.paso('palabra.conocida', { palabra, d: numero }, { activo: [palabra, fila], nuevo: [apunte] }, { respuesta: 1 });
	}

	abrirFila(palabra, numero) {
		const fila = { ...this.copia(palabra), lista: [this.copia(numero)] };
		this.filas.push(fila);
		this.paso('palabra.nueva', { palabra, d: numero }, { activo: [palabra], nuevo: [fila, fila.lista[0]] });
	}

	// ---- Buscar una palabra ---------------------------------------------------

	buscar({ palabra }) {
		this.contar('accesos');
		const p = palabra.toLowerCase();
		const fila = this.filaDe(p);
		if (!fila) {
			this.paso('buscar.no', { palabra: p });
			return;
		}
		this.paso('buscar.fila', { palabra: fila }, { activo: [fila] });
		const encontrados = this.documentosDe(fila.lista);
		this.paso('buscar.si', { palabra: fila, lista: fila.lista, n: fila.lista.length }, { encontrado: fila.lista, solucion: encontrados });
	}

	// ---- Buscar dos palabras --------------------------------------------------

	buscarAmbas({ palabra, otra }) {
		this.consultar('ambas', palabra, otra);
	}

	buscarAlguna({ palabra, otra }) {
		this.consultar('alguna', palabra, otra);
	}

	consultar(tipo, ...escritas) {
		const palabras = escritas.map(p => p.toLowerCase());
		if (palabras[0] === palabras[1]) {
			this.paso('mezcla.misma', { palabra: palabras[0] });
			this.buscar({ palabra: palabras[0] });
			return;
		}
		this.contar('accesos', 2);
		const filas = palabras.map(p => this.filaDe(p));
		if (filas.every(Boolean)) {
			this.paso('mezcla.filas', { una: filas[0], otra: filas[1] }, { activo: filas });
			this.juntar(filas);
			this.mezclar(tipo);
			this.concluir(tipo);
			this.consulta = null;
			return;
		}
		this.sinFila(tipo, palabras, filas);
	}

	/** Falta la fila de una de las dos palabras, o las dos. */
	sinFila(tipo, palabras, filas) {
		const queda = filas.find(Boolean);
		if (!queda) {
			this.paso('mezcla.ningunaFila', { una: palabras[0], otra: palabras[1] });
			return;
		}
		const falta = palabras[filas.indexOf(undefined)];
		if (tipo === 'ambas') {
			this.paso('ambas.falta', { falta, otra: queda }, {}, { respuesta: 1 });
			return;
		}
		this.paso('alguna.falta', { falta, otra: queda, lista: queda.lista }, { encontrado: queda.lista, solucion: this.documentosDe(queda.lista) }, { respuesta: 0 });
	}

	/** Pone una lista debajo de la otra, cada una con su cursor al principio. */
	juntar(filas) {
		const listas = filas.map(f => ({ id: `lista-${f.id}`, palabra: f.v, numeros: f.lista.map(d => this.copia(d)), cursor: 0 }));
		this.consulta = { listas, resultado: [] };
		this.paso('mezcla.empieza', {}, { activo: listas.map(l => l.numeros[0]) });
	}

	mezclar(tipo) {
		const [a, b] = this.consulta.listas;
		while (a.cursor < a.numeros.length && b.cursor < b.numeros.length) {
			this.contar('comparaciones');
			const [x, y] = [a, b].map(l => l.numeros[l.cursor]);
			if (x.v === y.v) {
				this.coinciden(tipo, x, y);
			}
			else {
				this.avanzarMenor(tipo, x, y);
			}
		}
		const queda = this.consulta.listas.find(l => l.cursor < l.numeros.length);
		if (queda) {
			this.resolverResto(tipo, queda);
		}
	}

	coinciden(tipo, x, y) {
		const { listas, resultado } = this.consulta;
		listas.forEach(l => l.cursor++);
		const nuevo = this.copia(x);
		resultado.push(nuevo);
		const respuesta = tipo === 'ambas' ? this.queCursor(2) : 0;
		this.paso(`${tipo}.igual`, { x, y, d: x }, { comparando: [x, y], nuevo: [nuevo] }, { respuesta });
	}

	avanzarMenor(tipo, x, y) {
		const { listas, resultado } = this.consulta;
		const cual = x.v < y.v ? 0 : 1;
		const [menor, mayor] = cual === 0 ? [x, y] : [y, x];
		listas[cual].cursor++;
		const datos = { x, y, menor, mayor, suya: listas[cual].palabra, otra: listas[1 - cual].palabra };
		if (tipo === 'ambas') {
			this.paso('ambas.menor', datos, { descartado: [menor], comparando: [mayor] }, { respuesta: this.queCursor(cual) });
			return;
		}
		const nuevo = this.copia(menor);
		resultado.push(nuevo);
		this.paso('alguna.menor', datos, { comparando: [x, y], nuevo: [nuevo] }, { respuesta: { correcta: cual, opciones: ['El {x}', 'El {y}', 'Los dos'] } });
	}

	queCursor(correcta) {
		const [a, b] = this.consulta.listas;
		return { correcta, opciones: [`El de «${a.palabra}»`, `El de «${b.palabra}»`, 'Los dos'] };
	}

	/** Una lista se ha acabado: lo que queda de la otra sobra entero o entra entero. */
	resolverResto(tipo, queda) {
		const { listas, resultado } = this.consulta;
		const resto = queda.numeros.slice(queda.cursor);
		queda.cursor = queda.numeros.length;
		const datos = { acabada: listas.find(l => l !== queda).palabra, otra: queda.palabra, resto, n: resto.length };
		if (tipo === 'ambas') {
			this.paso('ambas.resto', datos, { descartado: resto }, { respuesta: 0 });
			return;
		}
		const nuevos = resto.map(d => this.copia(d));
		resultado.push(...nuevos);
		this.paso('alguna.resto', datos, { nuevo: nuevos }, { respuesta: 1 });
	}

	concluir(tipo) {
		const { resultado, listas } = this.consulta;
		if (resultado.length === 0) {
			this.paso('ambas.vacio', { una: listas[0].palabra, otra: listas[1].palabra });
			return;
		}
		this.paso(`${tipo}.fin`, { lista: resultado, n: resultado.length }, { encontrado: resultado, solucion: this.documentosDe(resultado) });
	}

	vaciar() {
		if (this.documentos.length === 0) {
			this.paso('vaciar.nada');
			return;
		}
		this.crear();
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	filaDe(palabra) {
		return this.filas.find(f => f.v === palabra);
	}

	documentosDe(lista) {
		return lista.map(d => this.documentos[d.v - 1]);
	}

	palabras() {
		return this.filas.map(f => f.v);
	}

	describir() {
		if (this.documentos.length === 0) {
			return 'Índice vacío: todavía no hay documentos.';
		}
		return `Documentos: ${this.documentos.length}. ${this.filas.map(f => `${f.v}: ${f.lista.map(d => d.v).join(', ')}.`).join(' ')}`;
	}
}
