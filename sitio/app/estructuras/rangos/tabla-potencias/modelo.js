import { Modelo } from '../../../nucleo/modelo.js';

const INICIALES = [7, 3, 9, 6, 8, 5, 10, 4];

/**
 * Una tabla con el mínimo de todos los bloques que miden 1, 2, 4, 8… valores.
 * La fila k guarda los bloques de 2 elevado a k, y su casilla i es el bloque que
 * empieza en la posición i. La fila 0 son los propios valores.
 */
export class TablaPotencias extends Modelo {
	crear() {
		this.filas = [INICIALES.map(v => this.dato(v))];
		while (this.cabenEn(this.filas.length) > 0) {
			this.empezarFila();
			this.filas.at(-1).forEach((_, i) => this.rellenar(this.filas.length - 1, i));
		}
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// Corchetes sobre los valores: [{ id, desde, hasta, texto, piso }].
		this.corchetes = [];
		// De qué dos casillas sale otra: { de: [[fila, i], [fila, i]], a: [fila, i] }.
		this.union = null;
		// Los dos números que se juntan y lo que sale: { partes, total, pie }.
		this.operacion = null;
		// Al probar con sumas, los mínimos de la tabla no pintan nada.
		this.apagada = false;
	}

	get valores() {
		return this.filas[0];
	}

	/** Cuántos bloques enteros caben en una fila. */
	cabenEn(k) {
		return Math.max(0, this.valores.length - 2 ** k + 1);
	}

	/** La fila del bloque más grande que cabe en un tramo. */
	filaPara(largo) {
		let k = 0;
		while (2 ** (k + 1) <= largo) {
			k++;
		}
		return k;
	}

	// ---- Construir ----------------------------------------------------------------

	construir({ valores }) {
		this.filas = [valores.map(v => this.dato(v))];
		this.paso('construir.valores', {}, { nuevo: this.valores });
		while (this.cabenEn(this.filas.length) > 0) {
			this.construirFila();
		}
		this.union = null;
		this.corchetes = [];
		const casillas = this.filas.reduce((s, fila) => s + fila.length, 0);
		this.paso('construir.fin', { largo: 2 ** this.filas.length, valores: valores.length, casillas }, { encontrado: this.filas.at(-1) });
		this.recoger();
	}

	empezarFila() {
		this.filas.push(Array(this.cabenEn(this.filas.length)).fill(null));
	}

	construirFila() {
		this.empezarFila();
		const k = this.filas.length - 1;
		const fila = this.filas[k];
		this.union = null;
		this.corchetes = [{ id: 'ultimo', desde: fila.length - 1, hasta: this.valores.length - 1, texto: fila.length === 1 ? 'el único que cabe' : 'el último que cabe', piso: 0 }];
		this.paso('fila.nueva', { largo: 2 ** k, casillas: fila.length, ultima: fila.length - 1 }, { activo: fila.map((_, i) => `t[${k},${i}]`) });

		// Basta ver una o dos de una en una; las demás salen igual.
		const sueltas = k === 1 ? 2 : 1;
		for (let i = 0; i < fila.length; i++) {
			if (i >= sueltas && fila.length - i > 1) {
				this.rellenarResto(k, i);
				return;
			}
			this.juntarMitades(k, i);
		}
	}

	juntarMitades(k, i) {
		const mitad = 2 ** (k - 1);
		const [primera, segunda] = [this.filas[k - 1][i], this.filas[k - 1][i + mitad]];
		this.rellenar(k, i);
		this.union = { de: [[k - 1, i], [k - 1, i + mitad]], a: [k, i] };
		// Sobre un solo valor no cabe la palabra, ni hace falta.
		const rotulo = dato => (mitad === 1 ? dato.v : `mínimo ${dato.v}`);
		this.corchetes = [
			{ id: 'primero', desde: i, hasta: i + mitad - 1, texto: rotulo(primera), piso: 0 },
			{ id: 'segundo', desde: i + mitad, hasta: i + 2 * mitad - 1, texto: rotulo(segunda), piso: 0 }
		];
		const menor = this.filas[k][i];
		const datos = { largo: 2 * mitad, mitad, inicio: i, otro: i + mitad, vecina: i + 1, primera, segunda, menor };
		this.paso(k === 1 ? 'bloque.pareja' : 'bloque.junta', datos, { nuevo: [menor], comparando: [primera, segunda] }, k === 2 && i === 0 ? { respuesta: 1 } : {});
	}

	rellenarResto(k, desde) {
		const fila = this.filas[k];
		for (let i = desde; i < fila.length; i++) {
			this.rellenar(k, i);
		}
		this.union = null;
		this.corchetes = [];
		this.paso('bloque.resto', { desde, hasta: fila.length - 1 }, { nuevo: fila.slice(desde) });
	}

	/** Un bloque es dos mitades seguidas: su mínimo es el menor de los dos suyos. */
	rellenar(k, i) {
		const [a, b] = [this.filas[k - 1][i], this.filas[k - 1][i + 2 ** (k - 1)]];
		this.filas[k][i] = this.copia(b.v < a.v ? b : a);
		this.contar('comparaciones');
	}

	// ---- El mínimo de un tramo --------------------------------------------------------

	minimo({ desde, hasta }) {
		const tramo = this.situar(desde, hasta);
		if (tramo.largo === 1) {
			this.contar('accesos');
			this.paso('minimo.uno', { ...tramo, valor: this.valores[tramo.desde] }, { solucion: [this.valores[tramo.desde]] });
		}
		else {
			this.pedir(tramo);
			this.elegirTamano(tramo);
			if (tramo.largo === tramo.bloque) {
				this.leerBloqueJusto(tramo);
			}
			else {
				this.leerDosBloques(tramo);
			}
		}
		this.recoger();
	}

	/** Pone los bordes en orden y calcula qué dos bloques cubren el tramo. */
	situar(a, b) {
		const [desde, hasta] = [Math.min(a, b), Math.max(a, b)];
		const largo = hasta - desde + 1;
		const k = this.filaPara(largo);
		const bloque = 2 ** k;
		return { desde, hasta, largo, k, bloque, segundo: hasta - bloque + 1, fin: desde + bloque - 1 };
	}

	pedir(tramo) {
		this.corchetes = [{ id: 'tramo', desde: tramo.desde, hasta: tramo.hasta, texto: '¿mínimo?', piso: 0 }];
		this.paso('minimo.pide', tramo, { activo: this.valores.slice(tramo.desde, tramo.hasta + 1) });
	}

	elegirTamano(tramo) {
		const fila = this.filas[tramo.k].map((_, i) => `t[${tramo.k},${i}]`);
		const tamanos = this.filas.map((_, k) => 2 ** k).slice(1);
		const extra = tamanos.length < 2 ? {} : { respuesta: { correcta: tamanos.indexOf(tramo.bloque), opciones: tamanos.map(t => `El de ${t}`) } };
		this.paso('minimo.tamano', { ...tramo, doble: 2 * tramo.bloque }, { activo: fila }, extra);
	}

	leerBloqueJusto(tramo) {
		const casilla = this.filas[tramo.k][tramo.desde];
		this.corchetes[0].texto = `mínimo ${casilla.v}`;
		this.contar('accesos');
		this.paso('minimo.justo', { ...tramo, valor: casilla }, { solucion: [casilla] });
	}

	leerDosBloques(tramo) {
		const { desde, hasta, fin, segundo } = tramo;
		const fila = this.filas[tramo.k];
		const [a, b] = [fila[desde], fila[segundo]];
		this.operacion = { partes: [{ dato: this.copia(a), pie: 'primer bloque' }, { dato: null, pie: 'segundo bloque' }], total: null, pie: 'el menor' };
		this.corchetes[0].piso = 2;
		this.corchetes.push({ id: 'primero', desde, hasta: fin, texto: `mínimo ${a.v}`, piso: 0 });
		this.contar('accesos');
		this.paso('minimo.primero', { ...tramo, valor: a, faltan: hasta - fin }, { activo: [a] });

		this.operacion.partes[1].dato = this.copia(b);
		this.corchetes.push({ id: 'segundo', desde: segundo, hasta, texto: `mínimo ${b.v}`, piso: 1 });
		this.contar('accesos');
		this.paso('minimo.segundo', { ...tramo, valor: b, siguiente: fin + 1 }, { activo: [b] }, { respuesta: 1 });

		const repetidos = this.valores.slice(segundo, fin + 1);
		this.paso('minimo.solape', { cuantos: repetidos.length }, { visitado: repetidos }, { respuesta: 1 });

		this.operacion.total = this.copia(b.v < a.v ? b : a);
		this.corchetes[0].texto = `mínimo ${this.operacion.total.v}`;
		this.contar('comparaciones');
		const datos = { ...tramo, primero: a, otro: b, total: this.operacion.total };
		this.paso(a.v === b.v ? 'minimo.empate' : 'minimo.fin', datos, { solucion: [this.operacion.total] });
	}

	// ---- El mismo truco, con sumas ------------------------------------------------------

	probarSuma({ desde, hasta }) {
		const tramo = this.situar(desde, hasta);
		this.apagada = true;
		if (tramo.largo === tramo.bloque) {
			this.corchetes = [{ id: 'primero', desde: tramo.desde, hasta: tramo.hasta, texto: `suma ${this.sumar(tramo.desde, tramo.hasta)}`, piso: 0 }];
			this.paso('suma.justo', { ...tramo, suma: this.sumar(tramo.desde, tramo.hasta) }, { activo: this.valores.slice(tramo.desde, tramo.hasta + 1) });
		}
		else {
			this.sumarConSolape(tramo);
		}
		this.recoger();
	}

	sumarConSolape(tramo) {
		const { desde, hasta, fin, segundo } = tramo;
		const [a, b] = [this.dato(this.sumar(desde, fin)), this.dato(this.sumar(segundo, hasta))];
		this.corchetes = [
			{ id: 'primero', desde, hasta: fin, texto: `suma ${a.v}`, piso: 0 },
			{ id: 'segundo', desde: segundo, hasta, texto: `suma ${b.v}`, piso: 1 }
		];
		this.operacion = { partes: [{ dato: a, pie: 'primer bloque' }, { dato: b, pie: 'segundo bloque' }], total: null, pie: 'los dos juntos' };
		const datos = { ...tramo, primero: a, otro: b };
		this.paso('suma.bloques', datos, { activo: [a, b] });

		this.operacion.total = this.dato(a.v + b.v);
		const repetidos = this.valores.slice(segundo, fin + 1);
		const repetido = this.sumar(segundo, fin);
		this.paso('suma.mal', { ...datos, total: this.operacion.total, cuantos: repetidos.length, repetido, buena: this.sumar(desde, hasta) }, { error: [...repetidos, this.operacion.total] }, { respuesta: 1 });
	}

	sumar(desde, hasta) {
		return this.valores.slice(desde, hasta + 1).reduce((s, d) => s + d.v, 0);
	}

	describir() {
		const tamanos = this.filas.map((_, k) => 2 ** k).join(', ');
		return `Valores: ${this.valores.map(d => d.v).join(', ')}. Tamaños de bloque con el mínimo ya apuntado: ${tamanos}.`;
	}
}
