import { Modelo } from '../../../nucleo/modelo.js';

const INICIALES = [12, 9, 15, 10, 20, 11, 30, 13, 14, 18];

/** Cómo queda el tramo de un nodo frente al que se pide. */
const DENTRO = 0;
const A_MEDIAS = 1;
const FUERA = 2;

const nombre = n => ({ texto: n.desde === n.hasta ? n.desde : `${n.desde} a ${n.hasta}`, id: n.id });
const posicionesDe = n => ({ texto: n.desde === n.hasta ? `posición ${n.desde}` : `posiciones ${n.desde} a ${n.hasta}`, id: n.id });
const pedidoEnPalabras = (desde, hasta) => (desde === hasta ? `de la posición ${desde}` : `de la posición ${desde} a la ${hasta}`);
const valoresEnPalabras = (desde, hasta) => (desde === hasta ? `al valor de la posición ${desde}` : `a los valores de la posición ${desde} a la ${hasta}`);
export const largoDe = n => n.hasta - n.desde + 1;
export const conSigno = v => (v > 0 ? `+${v}` : `−${-v}`);

/**
 * Árbol de segmentos. Cada nodo cubre un tramo del arreglo y guarda su resumen;
 * sus dos hijos cubren las dos mitades. Las hojas son los valores. El «lugar» es
 * la casilla que ocuparía en un arreglo: los hijos de i van en 2i y 2i + 1.
 */
class ArbolSegmentos extends Modelo {
	crear({ posiciones = 8 } = {}) {
		this.montar(INICIALES.slice(0, posiciones));
		this.nodos().reverse().forEach(n => this.resumir(n));
		this.recoger();
	}

	/** El árbol con los valores en las hojas y lo demás por calcular. */
	montar(valores) {
		const partir = (desde, hasta, lugar) => {
			const n = { id: this.id(), desde, hasta, lugar, dato: null, pendiente: null, izq: null, der: null };
			if (desde === hasta) {
				n.dato = this.dato(valores[desde]);
				return n;
			}
			const medio = Math.floor((desde + hasta) / 2);
			n.izq = partir(desde, medio, 2 * lugar);
			n.der = partir(medio + 1, hasta, 2 * lugar + 1);
			return n;
		};
		this.tamano = valores.length;
		this.raiz = partir(0, valores.length - 1, 1);
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// El tramo que se pide: { desde, hasta, texto }.
		this.pedido = null;
		// Lo que aportan los nodos tomados: { partes, total, caben }.
		this.llevamos = null;
	}

	/** Todos los nodos, cada uno antes que sus hijos. */
	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.izq), ...this.nodos(n.der)] : [];
	}

	hojas() {
		return this.nodos().filter(n => !n.izq);
	}

	/** Los nodos que cubren una posición, de la raíz a su hoja. */
	caminoA(posicion) {
		return this.nodos().filter(n => n.desde <= posicion && posicion <= n.hasta);
	}

	/** Calcula un nodo a partir de sus hijos. */
	resumir(n) {
		if (n.izq) {
			n.dato = { ...this.copia(n.izq.dato), v: this.juntar(n.izq.dato.v, n.der.dato.v) };
		}
	}

	frenteAlPedido(n) {
		const { desde, hasta } = this.pedido;
		return n.hasta < desde || hasta < n.desde ? FUERA : desde <= n.desde && n.hasta <= hasta ? DENTRO : A_MEDIAS;
	}

	// ---- Preguntar por un tramo -----------------------------------------------------

	consultar({ desde, hasta }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		this.pedido = { desde, hasta, texto: 'pedimos' };
		this.llevamos = { partes: [], total: null, caben: this.cuantosDentro(this.raiz) };
		const vistos = { visitado: [], solucion: [], descartado: [] };
		this.paso(`consultar.${this.modo}`, { tramo: pedidoEnPalabras(desde, hasta) }, { activo: [this.raiz] });
		this.mirar(this.raiz, vistos);
		const { partes, total } = this.llevamos;
		// Con un solo nodo no hay nada que juntar: la respuesta es él mismo.
		const respuesta = partes.length > 1 ? total : partes[0];
		this.paso(`respuesta.${this.modo}`, { respuesta, tomados: partes.length, posiciones: hasta - desde + 1 }, { ...vistos, encontrado: [respuesta] });
		this.recoger();
	}

	/** Los tres casos de cada nodo: fuera, dentro o a medias. */
	mirar(n, vistos) {
		const caso = this.frenteAlPedido(n);
		const datos = { nodo: nombre(n), valor: n.dato };
		const marcas = { ...vistos, activo: [n] };
		this.contar('visitas');
		if (caso === FUERA) {
			this.paso('mirar.fuera', datos, marcas, { respuesta: caso });
			vistos.descartado.push(n);
			return;
		}
		if (caso === DENTRO) {
			this.tomar(n);
			this.paso('mirar.dentro', datos, marcas, { respuesta: caso });
			vistos.solucion.push(n);
			return;
		}
		this.paso('mirar.parte', datos, marcas, { respuesta: caso });
		vistos.visitado.push(n);
		this.entregar(n, vistos);
		this.mirar(n.izq, vistos);
		this.mirar(n.der, vistos);
	}

	/** Los nodos que se van a tomar. Solo sirve para guardarles sitio en el dibujo. */
	cuantosDentro(n) {
		const caso = this.frenteAlPedido(n);
		return caso === A_MEDIAS ? this.cuantosDentro(n.izq) + this.cuantosDentro(n.der) : caso === DENTRO ? 1 : 0;
	}

	tomar(n) {
		const { partes, total } = this.llevamos;
		partes.push(this.copia(n.dato));
		this.llevamos.total = { id: total?.id ?? this.id('d'), v: total ? this.juntar(total.v, n.dato.v) : n.dato.v };
	}

	/** Solo tiene trabajo en el árbol perezoso. */
	entregar() {}

	// ---- Cambiar un valor -------------------------------------------------------------

	cambiar({ posicion, valor }) {
		const camino = this.caminoA(posicion);
		const hoja = camino.pop();
		if (hoja.dato.v === valor) {
			this.paso('cambiar.igual', { posicion, valor: hoja.dato }, { activo: [hoja] });
			return;
		}
		const viejo = { texto: hoja.dato.v };
		hoja.dato = this.dato(valor);
		if (camino.length === 0) {
			this.paso('cambiar.unico', { posicion, valor: hoja.dato, viejo }, { nuevo: [hoja] });
			return;
		}
		this.paso('cambiar.hoja', { posicion, valor: hoja.dato, viejo, cuantos: camino.length }, { nuevo: [hoja], frontera: camino });
		const hechos = [hoja];
		while (camino.length > 0) {
			const n = camino.pop();
			this.rehacer(n, { nuevo: hechos, frontera: camino });
			hechos.push(n);
		}
		this.paso('cambiar.fin', { cambiados: hechos.length, nodos: this.nodos().length }, { encontrado: hechos });
	}

	/** Un nodo se vuelve a calcular con lo que digan ahora sus hijos. */
	rehacer(n, marcas = {}) {
		const viejo = n.dato.v;
		n.dato = { id: n.dato.id, v: this.juntar(n.izq.dato.v, n.der.dato.v) };
		this.contar('calculos');
		this.paso(`rehacer.${this.modo}`, { nodo: nombre(n), izq: n.izq.dato, der: n.der.dato, valor: n.dato }, { ...marcas, activo: [n], comparando: [n.izq, n.der] }, this.opcionesDeRehacer(n, viejo));
	}

	opcionesDeRehacer() {
		return {};
	}

	// ---- Construir ----------------------------------------------------------------------

	construir({ valores }) {
		this.montar(valores);
		if (valores.length === 1) {
			this.paso('construir.unico', { valor: this.raiz.dato }, { nuevo: [this.raiz] });
			return;
		}
		this.paso('construir.parte', { ultima: valores.length - 1 }, { nuevo: this.hojas() });
		const niveles = this.porNiveles();
		this.juntarPrimero(niveles[0].shift());
		niveles.forEach((nivel, i) => {
			nivel.forEach(n => this.calcular(n));
			// La raíz, sola en el último nivel, se cuenta al final.
			if (nivel.length > 0 && nivel[0] !== this.raiz) {
				this.paso(i === 0 ? 'construir.resto' : 'construir.sube', {}, { nuevo: nivel });
			}
		});
		this.paso(`construir.${this.modo}`, { valor: this.raiz.dato, nodos: this.nodos().length, valores: valores.length }, { encontrado: [this.raiz] });
	}

	/** Los nodos que tienen hijos, agrupados por nivel, del más hondo a la raíz. */
	porNiveles() {
		const niveles = [];
		for (const n of this.nodos().filter(m => m.izq)) {
			const hondo = Math.floor(Math.log2(n.lugar));
			(niveles[hondo] ??= []).push(n);
		}
		return niveles.reverse();
	}

	calcular(n) {
		this.resumir(n);
		this.contar('calculos');
	}

	juntarPrimero(n) {
		this.calcular(n);
		this.paso(`juntar.${this.modo}`, { izq: n.izq.dato, der: n.der.dato, valor: n.dato, nodo: nombre(n) }, { nuevo: [n], comparando: [n.izq, n.der] });
	}

	describir() {
		const nodo = n => `${nombre(n).texto}: ${n.dato?.v ?? 'sin calcular'}${n.pendiente ? ` (apuntado ${conSigno(n.pendiente.v)})` : ''}`;
		return `Árbol de ${this.tamano === 1 ? 'una posición' : `${this.tamano} posiciones`}. ${this.nodos().map(nodo).join('; ')}.`;
	}
}

export class SegmentosSuma extends ArbolSegmentos {
	get modo() { return 'suma'; }
	juntar(a, b) { return a + b; }
}

export class SegmentosMinimo extends ArbolSegmentos {
	get modo() { return 'minimo'; }
	juntar(a, b) { return Math.min(a, b); }

	/** ¿Con cuál se queda? El de un hijo, el del otro o el que ya tenía. */
	opcionesDeRehacer(n, viejo) {
		const opciones = [...new Set([n.izq.dato.v, n.der.dato.v, viejo])].sort((a, b) => a - b);
		return opciones.length < 2 ? {} : { respuesta: { correcta: opciones.indexOf(n.dato.v), opciones: opciones.map(v => String(v).replace('-', '−')) } };
	}

	/** El primero, de izquierda a derecha, que no pasa de un tope. */
	buscar({ valor: tope }) {
		let n = this.raiz;
		this.contar('comparaciones');
		if (n.dato.v > tope) {
			this.paso('buscar.no', { tope, minimo: n.dato }, { activo: [n] });
			return;
		}
		this.paso('buscar.hay', { tope, minimo: n.dato }, { activo: [n] });
		const vistos = { visitado: [], descartado: [] };
		while (n.izq) {
			this.contar('comparaciones');
			const izquierda = n.izq.dato.v <= tope;
			const datos = { tope, minimo: n.izq.dato, izq: posicionesDe(n.izq), der: posicionesDe(n.der) };
			vistos.visitado.push(n);
			this.paso(izquierda ? 'buscar.izq' : 'buscar.der', datos, { ...vistos, comparando: [n.izq], activo: izquierda ? [] : [n.der] }, { respuesta: izquierda ? 0 : 1 });
			vistos.descartado.push(izquierda ? n.der : n.izq);
			n = izquierda ? n.izq : n.der;
		}
		this.paso('buscar.hoja', { posicion: n.desde, valor: n.dato, tope }, { ...vistos, encontrado: [n] });
	}
}

/**
 * Árbol perezoso: suma algo a un tramo entero sin llegar a las hojas. La etiqueta
 * de un nodo ya está contada en él; es lo que les debe a sus hijos.
 */
export class SegmentosPerezosa extends ArbolSegmentos {
	get modo() { return 'suma'; }
	juntar(a, b) { return a + b; }

	montar(valores) {
		super.montar(valores);
		// Lo que vale de verdad cada posición. Solo sirve para comprobar las reglas.
		this.reales = [...valores];
	}

	sumarTramo({ valor, desde, hasta }) {
		if (valor === 0) {
			this.paso('tramo.cero');
			return;
		}
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		const cambio = conSigno(valor);
		this.pedido = { desde, hasta, texto: `${cambio} por posición` };
		this.reales = this.reales.map((v, i) => (desde <= i && i <= hasta ? v + valor : v));
		this.paso('tramo.pide', { cambio, tramo: valoresEnPalabras(desde, hasta) }, { activo: [this.raiz] });
		const vistos = { visitado: [], solucion: [], descartado: [] };
		this.sumarEn(this.raiz, valor, vistos);
		this.paso('tramo.fin', { tocados: vistos.solucion.length, posiciones: hasta - desde + 1 }, { encontrado: vistos.solucion });
		this.recoger();
	}

	sumarEn(n, valor, vistos) {
		const caso = this.frenteAlPedido(n);
		this.contar('visitas');
		if (caso === FUERA) {
			this.paso('tramo.fuera', { nodo: nombre(n) }, { ...vistos, activo: [n] }, { respuesta: caso });
			vistos.descartado.push(n);
			return;
		}
		if (caso === DENTRO) {
			this.contarSuma(n, valor, vistos);
			vistos.solucion.push(n);
			return;
		}
		this.paso('tramo.parte', { nodo: nombre(n) }, { ...vistos, activo: [n] }, { respuesta: caso });
		vistos.visitado.push(n);
		this.entregar(n, vistos);
		this.sumarEn(n.izq, valor, vistos);
		this.sumarEn(n.der, valor, vistos);
		this.rehacer(n, vistos);
	}

	/** El nodo cae entero dentro: se suma en él y a sus hijos se les deja apuntado. */
	contarSuma(n, valor, vistos) {
		const antes = n.pendiente?.v ?? 0;
		this.apuntar(n, valor);
		const datos = { nodo: nombre(n), largo: largoDe(n), cambio: conSigno(valor), total: conSigno(valor * largoDe(n)), ahora: n.dato, antes: conSigno(antes), etiqueta: n.pendiente ? { texto: conSigno(n.pendiente.v), id: n.pendiente.id } : '' };
		const clave = !n.izq ? 'tramo.hoja' : !n.pendiente ? 'tramo.anula' : antes ? 'tramo.acumula' : 'tramo.dentro';
		this.paso(clave, datos, { ...vistos, activo: [n] }, { respuesta: DENTRO });
	}

	/** Suma el valor a todas las posiciones de un nodo, pero solo en él. */
	apuntar(n, valor, etiqueta = null) {
		n.dato = { id: n.dato.id, v: n.dato.v + valor * largoDe(n) };
		this.contar('calculos');
		if (n.izq) {
			const nueva = etiqueta ? this.copia(etiqueta) : this.dato(valor);
			nueva.v = valor + (n.pendiente?.v ?? 0);
			n.pendiente = nueva.v === 0 ? null : nueva;
		}
	}

	/** Antes de bajar por un nodo, su etiqueta pasa a sus hijos. */
	entregar(n, vistos) {
		const etiqueta = n.pendiente;
		if (!etiqueta) {
			return;
		}
		n.pendiente = null;
		this.apuntar(n.izq, etiqueta.v, etiqueta);
		this.apuntar(n.der, etiqueta.v, etiqueta);
		this.contar('entregas');
		this.paso('entregar', { nodo: nombre(n), cambio: conSigno(etiqueta.v), izq: nombre(n.izq), der: nombre(n.der) }, { ...vistos, activo: [n], nuevo: [n.izq, n.der] }, { respuesta: 1 });
	}
}
