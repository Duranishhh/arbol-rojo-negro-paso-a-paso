import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAX_LETRAS = 11;

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';

/** Orden de diccionario. Si uno se acaba y hasta ahí eran iguales, va antes el corto. */
export function compararTextos(a, b) {
	const comunes = letrasComunes(a, b);
	if (comunes === a.length || comunes === b.length) {
		return a.length - b.length;
	}
	return ALFABETO.indexOf(a[comunes]) - ALFABETO.indexOf(b[comunes]);
}

/** Cuántas letras iguales tienen dos textos desde el principio. */
export function letrasComunes(a, b) {
	let k = 0;
	while (k < a.length && k < b.length && a[k] === b[k]) {
		k++;
	}
	return k;
}

/** Letras que hay que mirar para deshacer un empate: en cada ronda, una por final al que le queden. */
function letrasParaDesempatar(finales, columna) {
	if (finales.length < 2) {
		return 0;
	}
	const grupos = Object.values(Object.groupBy(finales, f => f[columna] ?? 'fin'));
	const miradas = finales.filter(f => f.length > columna).length;
	return miradas + grupos.reduce((suma, grupo) => suma + letrasParaDesempatar(grupo, columna + 1), 0);
}

const entreComillas = (escrito, id) => ({ texto: `«${escrito}»`, id });

/** Los finales de un texto, puestos en orden. Solo se guarda dónde empieza cada uno. */
export class ArregloSufijos extends Modelo {
	crear() {
		this.texto = '';
		// El arreglo de sufijos: en qué posición del texto empieza el final de cada fila.
		this.filas = [];
		// Letras iguales al principio de cada fila y de la de encima. Nulo si aún no se ha calculado.
		this.comunes = null;
		this.soltar();
	}

	/** Lo que solo importa mientras dura una operación. */
	soltar() {
		this.porPrimera = false;
		// Filas que se están ordenando o comparando: { desde, hasta }.
		this.bloque = null;
		this.patron = null;
		// Filas en duda durante la búsqueda: { desde, hasta }, sin contar la última.
		this.zona = null;
		this.medio = null;
		// Desde esta fila hacia abajo ya se sabe que ninguna sirve.
		this.tope = null;
		// Filas que empiezan por lo buscado: { desde, hasta }.
		this.grupo = null;
		// Trozo señalado en el texto: { inicios, largo }.
		this.apariciones = null;
	}

	/** Nombre de cada letra de la tabla: el final al que pertenece y su puesto en él. */
	letra(inicio, columna) {
		return `${this.tabla}.${inicio}.${columna}`;
	}

	/** El final escrito en una fila. */
	final(k) {
		return this.texto.slice(this.filas[k]);
	}

	nombrar(k) {
		return entreComillas(this.final(k), `arreglo[${k}]`);
	}

	// ---- Listar y ordenar ---------------------------------------------------------

	construir({ texto }) {
		this.texto = texto;
		this.tabla = this.id('t');
		this.comunes = null;
		this.filas = [0];
		this.paso('lista.entero', { texto: entreComillas(texto) }, { nuevo: ['arreglo[0]'] });
		if (texto.length === 1) {
			this.paso('lista.unico', { texto: entreComillas(texto) }, { encontrado: ['arreglo[0]'] });
			return;
		}
		this.filas = [...texto].map((_, i) => i);
		this.paso('lista.todos', { segundo: entreComillas(texto.slice(1)), cuantos: texto.length });
		this.ordenar();
		this.paso('guardado', { posiciones: [...this.filas] }, { encontrado: this.filas.map((_, k) => `arreglo[${k}]`) });
	}

	/** Primero por la primera letra; después se deshace cada empate. */
	ordenar() {
		this.filas.sort((a, b) => compararTextos(this.texto[a], this.texto[b]) || a - b);
		this.contar('letras', this.filas.length);
		this.porPrimera = true;
		this.paso('ordena.primera');
		this.porPrimera = false;
		for (const empate of this.empates()) {
			this.desempatar(empate);
		}
		this.soltar();
	}

	/** Grupos de dos filas o más que empiezan por la misma letra. */
	empates() {
		const letras = this.filas.map(i => this.texto[i]);
		return [...new Set(letras)].map(v => ({ desde: letras.indexOf(v), hasta: letras.lastIndexOf(v) })).filter(g => g.hasta > g.desde);
	}

	desempatar({ desde, hasta }) {
		const empatadas = this.filas.slice(desde, hasta + 1);
		const final = i => this.texto.slice(i);
		const ordenadas = empatadas.toSorted((a, b) => compararTextos(final(a), final(b)));
		this.filas.splice(desde, ordenadas.length, ...ordenadas);
		this.bloque = { desde, hasta };
		this.contar('letras', letrasParaDesempatar(empatadas.map(final), 1));
		const [primera, segunda] = ordenadas;
		const seAcaba = final(segunda).startsWith(final(primera));
		const datos = { letra: entreComillas(this.texto[primera]), cuantas: ordenadas.length, primera: this.nombrar(desde), segunda: this.nombrar(desde + 1) };
		const opciones = [primera, segunda, ...ordenadas.slice(2, 3)].sort((a, b) => a - b);
		this.paso(seAcaba ? 'ordena.acaba' : 'ordena.empate', datos, { activo: ['bloque'] },
			{ respuesta: { correcta: opciones.indexOf(primera), opciones: opciones.map(i => `«${final(i)}»`) } });
	}

	// ---- Comparar vecinos ---------------------------------------------------------

	/**
	 * Método de Kasai: se recorren los finales en el orden del texto, no en el de la
	 * tabla, porque así cada uno aprovecha casi todo lo averiguado con el anterior.
	 */
	comparar() {
		if (!this.texto) {
			this.avisarSinTexto();
			return;
		}
		this.comunes = this.filas.map(() => null);
		this.paso('vecinos.inicio');
		let antes = 0;
		let preguntado = false;
		for (let inicio = 0; inicio < this.texto.length; inicio++) {
			const preguntar = antes > 1 && !preguntado;
			preguntado ||= preguntar;
			antes = this.compararConVecino(inicio, antes, preguntar);
		}
		this.bloque = null;
		this.paso(this.comunes.some(c => c > 0) ? 'vecinos.fin' : 'vecinos.finCeros');
	}

	/** Compara un final con el de encima y devuelve cuántas letras comparten. */
	compararConVecino(inicio, antes, preguntar) {
		const k = this.filas.indexOf(inicio);
		if (k === 0) {
			this.bloque = { desde: 0, hasta: 0 };
			this.comunes[0] = 0;
			this.paso('vecinos.arriba', { final: this.nombrar(0), inicio }, { nuevo: ['comunes[0]'] });
			return 0;
		}
		const total = letrasComunes(this.final(k), this.final(k - 1));
		const seguras = Math.max(antes - 1, 0);
		const decisivas = [k - 1, k].filter(f => total < this.final(f).length).map(f => this.letra(this.filas[f], total));
		this.contar('letras', total - seguras + (decisivas.length === 2 ? 1 : 0));
		this.bloque = { desde: k - 1, hasta: k };
		this.comunes[k] = total;
		const datos = { final: this.nombrar(k), vecino: this.nombrar(k - 1), inicio, total, antes, seguras };
		const clave = seguras > 0 ? 'vecinos.aprovecha' : total > 0 ? 'vecinos.cuenta' : 'vecinos.ninguna';
		this.paso(clave, datos, { nuevo: [`comunes[${k}]`], comparando: decisivas },
			preguntar ? { respuesta: { correcta: 1, opciones: ['Ninguna', `${seguras}`, `${antes}`] } } : {});
		return total;
	}

	// ---- Lo que se lee en la tabla de comunes -------------------------------------

	repetido() {
		if (!this.texto) {
			this.avisarSinTexto();
			return;
		}
		if (!this.comunes) {
			this.paso('repetido.falta', { boton: 'Comparar vecinos' });
			return;
		}
		const largo = Math.max(...this.comunes);
		if (largo === 0) {
			this.paso('repetido.nada', { texto: entreComillas(this.texto) });
		}
		else {
			this.senalarRepetido(largo);
		}
		this.soltar();
		this.contarDistintos();
	}

	senalarRepetido(largo) {
		const k = this.comunes.indexOf(largo);
		const veces = this.comunes.filter(c => c === largo).length;
		const trozo = this.final(k).slice(0, largo);
		const filas = this.filasCon(trozo);
		this.grupo = { desde: filas[0], hasta: filas.at(-1) };
		this.apariciones = { inicios: this.iniciosDelGrupo(), largo };
		this.paso(veces > 1 ? 'repetido.empate' : 'repetido.maximo', { largo, veces, fila: k, trozo: entreComillas(trozo), posiciones: this.apariciones.inicios }, { encontrado: [`comunes[${k}]`, 'grupo'] });
	}

	/** Cada trozo es el principio de algún final. Los que ya abren la fila de encima no cuentan otra vez. */
	contarDistintos() {
		const n = this.texto.length;
		const todas = n * (n + 1) / 2;
		const sombreadas = this.comunes.reduce((suma, c) => suma + c, 0);
		this.paso(sombreadas > 0 ? 'distintos' : 'distintos.todos', { todas, sombreadas, distintos: todas - sombreadas });
	}

	// ---- Buscar -------------------------------------------------------------------

	buscar({ valor }) {
		if (!this.texto) {
			this.avisarSinTexto();
			return;
		}
		this.patron = [...valor].map(v => this.dato(v));
		this.tope = this.filas.length;
		this.zona = { desde: 0, hasta: this.tope };
		this.paso('buscar.inicio', { patron: entreComillas(valor) });
		if (this.buscarPrimera(valor)) {
			this.buscarUltima(valor);
			this.contarApariciones(valor);
		}
		this.soltar();
	}

	/** Compara lo buscado con la fila del medio y señala las letras que deciden. */
	mirarMedio(valor) {
		this.medio = Math.floor((this.zona.desde + this.zona.hasta) / 2);
		const final = this.final(this.medio);
		const iguales = letrasComunes(final, valor);
		this.contar('filas');
		this.contar('letras', Math.min(iguales + 1, valor.length, final.length));
		const empieza = iguales === valor.length;
		const deciden = empieza ? [] : [this.patron[iguales], ...(iguales < final.length ? [this.letra(this.filas[this.medio], iguales)] : [])];
		return {
			empieza,
			vaAntes: !empieza && compararTextos(final, valor) < 0,
			datos: { enDuda: this.zona.hasta - this.zona.desde, fila: this.medio, final: this.nombrar(this.medio), patron: entreComillas(valor) },
			marcas: { activo: [`arreglo[${this.medio}]`], comparando: deciden }
		};
	}

	/** Primera búsqueda binaria. Dice si alguna fila empieza por lo buscado. */
	buscarPrimera(valor) {
		while (this.zona.desde < this.zona.hasta) {
			const { empieza, vaAntes, datos, marcas } = this.mirarMedio(valor);
			this.zona = vaAntes ? { ...this.zona, desde: this.medio + 1 } : { ...this.zona, hasta: this.medio };
			if (empieza) {
				this.grupo = { desde: this.medio, hasta: this.grupo?.hasta ?? this.medio };
			}
			else if (!vaAntes) {
				this.tope = this.medio;
			}
			const caso = empieza ? 'empieza' : vaAntes ? 'antes' : 'despues';
			const esLaPrimera = empieza && this.zona.desde === this.zona.hasta;
			this.paso(esLaPrimera ? 'primera.empiezaYa' : `primera.${caso}`, datos, marcas, { respuesta: ['despues', 'antes', 'empieza'].indexOf(caso) });
		}
		return this.cerrarPrimera(valor);
	}

	cerrarPrimera(valor) {
		const fila = this.zona.desde;
		const patron = entreComillas(valor);
		this.medio = null;
		this.zona = null;
		if (fila === this.filas.length) {
			this.paso('primera.ninguna', { patron });
			return false;
		}
		if (!this.grupo) {
			this.paso('primera.falta', { patron, fila, final: this.nombrar(fila) }, { error: [`arreglo[${fila}]`] });
			return false;
		}
		// Lo averiguado hasta aquí no se vuelve a mirar: solo quedan dudas entre el grupo y el tope.
		this.zona = { desde: this.grupo.hasta + 1, hasta: this.tope };
		const quedan = this.zona.hasta - this.zona.desde;
		this.paso(quedan > 0 ? 'primera.hallada' : 'primera.completa', { patron, fila, quedan }, { encontrado: [`arreglo[${fila}]`] });
		return true;
	}

	/** Segunda búsqueda binaria: dónde acaba el grupo que empieza por lo buscado. */
	buscarUltima(valor) {
		while (this.zona.desde < this.zona.hasta) {
			const { empieza, datos, marcas } = this.mirarMedio(valor);
			if (empieza) {
				this.zona = { ...this.zona, desde: this.medio + 1 };
				this.grupo = { ...this.grupo, hasta: this.medio };
			}
			else {
				this.zona = { ...this.zona, hasta: this.medio };
			}
			this.paso(empieza ? 'ultima.dentro' : 'ultima.fuera', datos, marcas);
		}
		this.zona = null;
		this.medio = null;
	}

	contarApariciones(valor) {
		const inicios = this.iniciosDelGrupo();
		this.apariciones = { inicios, largo: valor.length };
		this.paso('buscar.fin', { patron: entreComillas(valor), cuantas: inicios.length, posiciones: inicios }, { encontrado: ['grupo'] });
	}

	/** Las posiciones del grupo, en el orden del texto. */
	iniciosDelGrupo() {
		return this.filas.slice(this.grupo.desde, this.grupo.hasta + 1).sort((a, b) => a - b);
	}

	filasCon(trozo) {
		return this.filas.map((_, k) => k).filter(k => this.final(k).startsWith(trozo));
	}

	avisarSinTexto() {
		this.paso('sinTexto', { boton: 'Ordenar los finales' });
	}

	describir() {
		if (!this.texto) {
			return 'Todavía no hay texto.';
		}
		const tabla = `Texto: ${this.texto}. Finales, de arriba abajo: ${enumerar(this.filas.map((i, k) => `${this.final(k)} desde la posición ${i}`))}.`;
		return this.comunes?.every(c => c !== null) ? `${tabla} Letras comunes con la fila de encima: ${enumerar(this.comunes)}.` : tabla;
	}
}
