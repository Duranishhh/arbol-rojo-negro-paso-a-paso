import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar as enFrase } from '../../../nucleo/textos.js';

export const MARCA = '$';
export const MAX_LETRAS = 11;

const ALFABETO = '$abcdefghijklmnñopqrstuvwxyz';
const compararLetras = (a, b) => ALFABETO.indexOf(a) - ALFABETO.indexOf(b);

function compararTextos(a, b) {
	const i = [...a].findIndex((letra, k) => letra !== b[k]);
	return i < 0 ? 0 : compararLetras(a[i], b[i]);
}

/** El texto empezado a leer por otra posición. Al llegar al final sigue por el principio. */
export const rotar = (texto, inicio) => texto.slice(inicio) + texto.slice(0, inicio);

/** Las posiciones por las que empiezan las rotaciones, ya en orden alfabético. */
export const ordenarRotaciones = texto => [...texto].map((_, i) => i).sort((a, b) => compararTextos(rotar(texto, a), rotar(texto, b)));

/** Grupos de letras iguales seguidas: [{ desde, hasta }]. */
export function rachas(texto) {
	const grupos = [];
	[...texto].forEach((letra, i) => {
		if (i > 0 && letra === texto[i - 1]) {
			grupos.at(-1).hasta = i;
		}
		else {
			grupos.push({ desde: i, hasta: i });
		}
	});
	return grupos;
}

const entreComillas = (escrito, id) => ({ texto: `«${escrito}»`, id });

/** Hasta tres elementos seguidos de una lista, con uno de ellos dentro: para preguntar por él. */
function alrededor(lista, elegido) {
	const desde = Math.max(0, Math.min(lista.indexOf(elegido) - 1, lista.length - 3));
	return lista.slice(desde, desde + 3);
}

// ---- Transformar ------------------------------------------------------------------

/** Escribe todas las rotaciones, las ordena y se queda con la última columna. */
export class Transformar extends Modelo {
	crear() {
		// Con la marca puesta.
		this.texto = '';
		// Por qué posición del texto empieza cada fila de la tabla.
		this.filas = [];
		this.salida = null;
		this.soltar();
	}

	soltar() {
		// Filas que se están ordenando: { desde, hasta }.
		this.bloque = null;
		this.porPrimera = false;
		// Sin tabla: de cada fila solo se conoce su posición, y qué últimas letras se han hallado ya.
		this.halladas = null;
	}

	/** Nombre de cada letra de la tabla, por la posición donde empieza su fila y su columna. */
	letra(inicio, columna) {
		return `${this.tabla}.${inicio}.${columna}`;
	}

	fila(k) {
		return rotar(this.texto, this.filas[k]);
	}

	get ultimaColumna() {
		return this.filas.map((_, k) => this.fila(k).at(-1)).join('');
	}

	transformar({ valor }) {
		this.texto = valor + MARCA;
		this.tabla = this.id('t');
		this.salida = null;
		this.contadas = false;
		const n = this.texto.length;

		this.filas = [0];
		this.paso('marca', { texto: entreComillas(valor), marca: entreComillas(MARCA) }, { nuevo: [this.letra(0, n - 1)] });
		this.filas = [0, 1];
		this.contar('escritas', 2 * n);
		this.paso('rota', { letra: entreComillas(this.texto[0]), fila: entreComillas(this.fila(1)) }, { activo: [this.letra(0, 0)], nuevo: [this.letra(1, n - 1)] });
		if (n > 2) {
			this.filas = [...this.texto].map((_, i) => i);
			this.contar('escritas', (n - 2) * n);
			this.paso('todas', { cuantas: n });
		}
		this.ordenar();
		this.sacarColumna();
	}

	/** Primero por la primera letra; después se deshacen los empates, letra por letra. */
	ordenar() {
		this.filas.sort((a, b) => compararLetras(this.texto[a], this.texto[b]) || a - b);
		this.porPrimera = true;
		this.paso('ordena.primera', { marca: entreComillas(MARCA) }, { activo: [this.letra(this.texto.length - 1, 0)] });
		this.porPrimera = false;
		const primeras = this.filas.map((_, k) => this.fila(k)[0]).join('');
		for (const { desde, hasta } of rachas(primeras).filter(r => r.hasta > r.desde)) {
			const empatadas = this.filas.slice(desde, hasta + 1);
			const ordenadas = empatadas.toSorted((a, b) => compararTextos(rotar(this.texto, a), rotar(this.texto, b)));
			this.filas.splice(desde, ordenadas.length, ...ordenadas);
			this.bloque = { desde, hasta };
			const opciones = alrededor(empatadas, ordenadas[0]);
			this.paso('ordena.empate', { letra: entreComillas(primeras[desde]), primera: entreComillas(this.fila(desde)) }, { activo: ['bloque'] },
				{ respuesta: { correcta: opciones.indexOf(ordenadas[0]), opciones: opciones.map(i => `«${rotar(this.texto, i)}»`) } });
		}
		this.bloque = null;
	}

	sacarColumna() {
		const columna = this.ultimaColumna;
		const n = this.texto.length;
		this.salida = this.filas.map(i => ({ id: this.id('d'), v: rotar(this.texto, i).at(-1), desde: `/${this.letra(i, n - 1)}` }));
		this.paso('columna', { salida: entreComillas(columna) });
		this.contadas = true;
		const [antes, ahora] = [rachas(this.texto).length, rachas(columna).length];
		this.paso(ahora < antes ? 'rachas.menos' : 'rachas.igual', { antes, ahora, salida: entreComillas(columna) });
	}

	// ---- Lo mismo sin escribir la tabla -------------------------------------------

	sinTabla() {
		if (!this.salida) {
			this.paso('sinTexto', { boton: 'Transformar' });
			return;
		}
		this.halladas = [];
		this.salida = null;
		this.contadas = false;
		this.paso('sufijos.inicio', { marca: entreComillas(MARCA) });
		this.hallar(0, 'sufijos.primera');
		this.hallar(this.filas.indexOf(0), 'sufijos.cero');
		const faltan = this.filas.map((_, k) => k).filter(k => !this.halladas.includes(k));
		this.halladas = this.filas.map((_, k) => k);
		this.salida = [...this.ultimaColumna].map(v => this.dato(v));
		this.contar('consultadas', faltan.length);
		this.paso(faltan.length > 0 ? 'sufijos.resto' : 'sufijos.nada', { salida: entreComillas(this.ultimaColumna), faltan: faltan.length }, { activo: ['ultima'] });
		this.soltar();
	}

	/** La última letra de una fila es la que va en el texto justo antes de donde empieza. */
	hallar(k, clave) {
		const inicio = this.filas[k];
		const n = this.texto.length;
		const previa = (inicio + n - 1) % n;
		this.halladas = [...this.halladas, k];
		this.contar('consultadas');
		const datos = { inicio, previa, letra: entreComillas(this.texto[previa], `ultima.${k}`), suya: entreComillas(this.texto[inicio]), marca: entreComillas(MARCA) };
		this.paso(clave, datos, { comparando: [`texto[${inicio}]`], activo: [`texto[${previa}]`, `posicion.${inicio}`], nuevo: [`ultima.${k}`] }, clave === 'sufijos.primera' ? { respuesta: 0 } : {});
	}

	describir() {
		if (!this.texto) {
			return 'Todavía no hay texto.';
		}
		const texto = `Texto con la marca: ${this.texto}. Filas: ${this.filas.map((_, k) => this.fila(k)).join(', ')}.`;
		return this.salida ? `${texto} Transformada: ${this.ultimaColumna}.` : texto;
	}
}

// ---- Las dos columnas -------------------------------------------------------------

/** Lo que comparten deshacer y buscar: la última columna, la primera y cómo saltar de una a otra. */
class ConColumnas extends Modelo {
	crear() {
		this.ultima = [];
		this.primera = [];
		this.salto = [];
		this.numeradas = false;
	}

	/** Con la última columna basta: la primera son las mismas letras, ordenadas. */
	montar(letras) {
		this.ultima = [...letras].map(v => this.dato(v));
		const orden = this.ultima.map((_, i) => i).sort((a, b) => compararLetras(letras[a], letras[b]) || a - b);
		this.primera = orden.map(i => this.copia(this.ultima[i]));
		// En qué fila de la primera columna está cada letra de la última. Las iguales conservan su orden.
		this.salto = this.ultima.map((_, i) => orden.indexOf(i));
	}

	/** Las letras repetidas se distinguen por su número, contando de arriba abajo. */
	rotulo(columna, i) {
		const { v } = columna[i];
		const iguales = columna.filter(d => d.v === v).length;
		const numero = columna.slice(0, i + 1).filter(d => d.v === v).length;
		return this.numeradas && iguales > 1 ? v + [...String(numero)].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('') : v;
	}

	/** Las filas que empiezan por una letra. */
	filasDe(letra) {
		return this.primera.map((_, i) => i).filter(i => this.primera[i].v === letra);
	}

	/** Una letra repetida, para poner un ejemplo. */
	repetida() {
		return this.ultima.find((d, i) => this.ultima.findIndex(o => o.v === d.v) < i)?.v;
	}

	nombrar(columna, i) {
		return entreComillas(this.rotulo(columna, i), columna[i].id);
	}
}

// ---- Deshacer ---------------------------------------------------------------------

/** Recupera el texto a partir de la transformada, de la última letra a la primera. */
export class Deshacer extends ConColumnas {
	crear() {
		super.crear();
		this.recuperado = [];
		this.leidas = [];
		this.soltar();
	}

	soltar() {
		this.actual = null;
		this.arco = null;
	}

	deshacer({ valor }) {
		this.montar(valor);
		const { primera } = this;
		this.primera = [];
		this.numeradas = false;
		this.leidas = [];
		this.recuperado = Array(valor.length).fill(null);
		this.paso('deshacer.inicio', { transformada: entreComillas(valor) });
		this.primera = primera;
		this.paso('deshacer.primera');
		if (this.repetida()) {
			this.numeradas = true;
			this.paso('deshacer.numerar', { letra: entreComillas(this.repetida()) }, {}, { respuesta: 1 });
		}
		this.leer(valor);
		this.soltar();
	}

	leer(valor) {
		let hueco = valor.length - 1;
		this.recuperado[hueco] = this.volar(this.primera[0]);
		this.actual = 0;
		while (this.ultima[this.actual].v !== MARCA) {
			const { actual, arco } = this;
			this.recuperado[--hueco] = this.volar(this.ultima[actual]);
			this.leidas = [...this.leidas, actual];
			this.contar('saltos', arco ? 1 : 0);
			const datos = { ...this.situar(), letra: this.nombrar(this.ultima, actual) };
			this.paso(arco ? 'leer.sigue' : 'leer.primera', datos, { activo: [this.primera[actual], this.ultima[actual]], nuevo: [this.recuperado[hueco]] }, this.preguntarFinal());
			this.arco = { de: actual, a: this.salto[actual] };
			this.actual = this.salto[actual];
		}
		this.terminar(valor, hueco);
	}

	/** Copia de una letra que sale de su columna y va al texto recuperado. */
	volar(dato) {
		return { ...this.copia(dato), desde: `/${dato.id}` };
	}

	/** La fila en la que estamos y la letra que nos ha traído hasta ella. */
	situar() {
		return { fila: this.actual, anterior: this.arco ? this.nombrar(this.primera, this.actual) : '' };
	}

	/** Solo hay duda si la letra que se busca abre varias filas y no es la primera de ellas. */
	preguntarFinal() {
		const filas = this.filasDe(this.primera[this.actual].v);
		if (this.actual === filas[0]) {
			return {};
		}
		const opciones = alrededor(filas, this.actual);
		return { respuesta: { correcta: opciones.indexOf(this.actual), opciones: opciones.map(f => `En ${this.nombrar(this.ultima, f).texto}`) } };
	}

	/** Al llegar a la marca, o se ha leído todo o la columna no salía de ningún texto. */
	terminar(valor, hueco) {
		const marcas = { activo: [this.primera[this.actual], this.ultima[this.actual]] };
		this.contar('saltos', this.arco ? 1 : 0);
		if (hueco > 0) {
			const faltan = this.ultima.filter((d, i) => d.v !== MARCA && !this.leidas.includes(i));
			this.paso('leer.corta', { ...this.situar(), transformada: entreComillas(valor), cuantas: faltan.length, faltan: faltan.map(d => entreComillas(this.rotulo(this.ultima, this.ultima.indexOf(d)))) }, { ...marcas, error: faltan });
			return;
		}
		this.paso('leer.fin', { ...this.situar(), texto: entreComillas(this.textoRecuperado.slice(0, -1)) }, { ...marcas, encontrado: this.recuperado.slice(0, -1).map((_, i) => `hueco[${i}]`) }, this.preguntarFinal());
	}

	get textoRecuperado() {
		return this.recuperado.map(d => d?.v ?? '').join('');
	}

	describir() {
		if (this.ultima.length === 0) {
			return 'Todavía no hay ninguna columna.';
		}
		const columnas = `Última columna: ${this.ultima.map(d => d.v).join('')}. Primera: ${this.primera.map(d => d.v).join('') || 'sin calcular'}.`;
		return this.textoRecuperado ? `${columnas} Texto recuperado hasta ahora: ${this.textoRecuperado}.` : columnas;
	}
}

// ---- Buscar -----------------------------------------------------------------------

/** Cuenta las apariciones de un patrón leyéndolo hacia atrás. Es la base del índice FM. */
export class Buscar extends ConColumnas {
	crear() {
		super.crear();
		this.texto = '';
		// Por qué posición del texto empieza cada fila.
		this.inicios = [];
		this.soltar();
	}

	soltar() {
		this.patron = null;
		this.leidas = 0;
		// Filas que empiezan por lo que ya se ha leído del patrón: { desde, hasta }.
		this.tramo = null;
		this.arcos = [];
		this.situadas = false;
	}

	preparar({ texto }) {
		this.texto = texto + MARCA;
		this.inicios = ordenarRotaciones(this.texto);
		this.numeradas = false;
		this.montar(this.inicios.map(i => rotar(this.texto, i).at(-1)).join(''));
		this.paso('preparar.tabla', { texto: entreComillas(texto) });
		this.numeradas = true;
		this.paso(this.repetida() ? 'preparar.numerar' : 'preparar.sinRepetidas', { letra: this.repetida() ? entreComillas(this.repetida()) : '' });
	}

	/** En qué fila empieza el bloque de cada letra: [{ letra, fila }]. */
	comienzos() {
		return this.primera.map((d, fila) => ({ letra: d.v, fila })).filter(({ letra }, i) => i === 0 || this.primera[i - 1].v !== letra);
	}

	buscar({ valor }) {
		if (!this.texto) {
			this.paso('sinTexto', { boton: 'Cambiar el texto' });
			return;
		}
		this.patron = [...valor].map(v => this.dato(v));
		this.paso('buscar.inicio', { patron: entreComillas(valor) });
		if (this.empezar(valor) && this.seguir(valor)) {
			this.contarFilas(valor);
		}
		this.soltar();
	}

	/** Lo que ya se ha leído del patrón: su final. */
	leido() {
		return this.patron.slice(this.patron.length - this.leidas).map(d => d.v).join('');
	}

	/** La última letra del patrón: sus filas son un bloque entero de la primera columna. */
	empezar(valor) {
		const dato = this.patron.at(-1);
		const filas = this.filasDe(dato.v);
		const datos = { letra: entreComillas(dato.v, dato.id), patron: entreComillas(valor), filas: enumerar(filas), cuantas: filas.length };
		this.contar('consultas');
		if (filas.length === 0) {
			this.paso('buscar.sinLetra', datos, { error: [dato] });
			return false;
		}
		this.tramo = { desde: filas[0], hasta: filas.at(-1) };
		this.leidas = 1;
		this.paso('buscar.ultima', datos, { activo: [dato, 'tramo'], comparando: [`comienzo.${dato.v}`] });
		return true;
	}

	/** Las demás letras: cada una estrecha el tramo. */
	seguir(valor) {
		while (this.leidas < valor.length) {
			const dato = this.patron[valor.length - 1 - this.leidas];
			const { desde, hasta } = this.tramo;
			const delante = this.ultima.map((_, i) => i).filter(i => i >= desde && i <= hasta && this.ultima[i].v === dato.v);
			const datos = { letra: entreComillas(dato.v, dato.id), leido: entreComillas(this.leido()), patron: entreComillas(valor), marcadas: hasta - desde + 1 };
			this.arcos = [];
			this.contar('consultas', 2);
			if (delante.length === 0) {
				this.paso('buscar.nadie', datos, { activo: ['tramo'], error: [dato] });
				return false;
			}
			this.paso('buscar.mira', { ...datos, halladas: enumerar(delante.map(i => entreComillas(this.rotulo(this.ultima, i)).texto)) }, { activo: [dato, 'tramo'], comparando: delante.map(i => this.ultima[i]) });
			this.saltar(delante, datos, dato);
		}
		return true;
	}

	/** Las letras halladas al final de las filas abren otras: ese es el tramo nuevo. */
	saltar(delante, datos, dato) {
		const antes = this.ultima.slice(0, this.tramo.desde).filter(d => d.v === dato.v).length;
		const { fila: comienzo } = this.comienzos().find(c => c.letra === dato.v);
		const filas = delante.map(i => this.salto[i]);
		const bloque = this.filasDe(dato.v);
		this.arcos = delante.map(i => ({ de: i, a: this.salto[i] }));
		this.tramo = { desde: filas[0], hasta: filas.at(-1) };
		this.leidas++;
		this.paso('buscar.salta', { ...datos, nuevo: entreComillas(this.leido()), filas: enumerar(filas), cuantas: filas.length, antes, comienzo, desde: filas[0] },
			{ activo: ['tramo', dato], comparando: filas.map(f => this.primera[f]) }, this.preguntarTramo(filas, bloque));
	}

	/** Si no valen todas las filas de esa letra, hay que pensar cuáles son. Se ofrecen otras tantas, seguidas. */
	preguntarTramo(filas, bloque) {
		if (filas.length === bloque.length) {
			return {};
		}
		const huecos = bloque.slice(0, bloque.length - filas.length + 1);
		const opciones = alrededor(huecos, filas[0]);
		const nombrar = desde => `${filas.length > 1 ? 'En las filas' : 'En la fila'} ${enumerar(filas.map((_, i) => desde + i))}`;
		return { respuesta: { correcta: opciones.indexOf(filas[0]), opciones: opciones.map(nombrar) } };
	}

	contarFilas(valor) {
		const { desde, hasta } = this.tramo;
		this.arcos = [];
		this.paso('buscar.fin', { patron: entreComillas(valor), cuantas: hasta - desde + 1 }, { encontrado: ['tramo'] });
		this.situadas = true;
		const posiciones = this.inicios.slice(desde, hasta + 1).sort((a, b) => a - b);
		this.paso('buscar.donde', { patron: entreComillas(valor), posiciones: enumerar(posiciones), cuantas: posiciones.length }, { encontrado: ['tramo'] });
	}

	/** Filas que empiezan por un trozo, mirando la tabla entera. Es lo que comprueba la regla. */
	filasCon(trozo) {
		return this.inicios.map((inicio, k) => (rotar(this.texto, inicio).startsWith(trozo) ? k : -1)).filter(k => k >= 0);
	}

	describir() {
		if (!this.texto) {
			return 'Todavía no hay texto.';
		}
		const base = `Texto con la marca: ${this.texto}. Última columna: ${this.ultima.map(d => d.v).join('')}.`;
		return this.tramo ? `${base} Filas que empiezan por «${this.leido()}»: ${enumerar(this.filasCon(this.leido()))}.` : base;
	}
}

/** Lista leída en voz alta: 1, 2 y 3. */
export function enumerar(lista) {
	return enFrase(lista) || 'ninguna';
}
