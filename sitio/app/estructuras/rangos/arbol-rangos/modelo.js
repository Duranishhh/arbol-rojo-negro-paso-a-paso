import { Modelo } from '../../../nucleo/modelo.js';

export const PLANO = { ancho: 20, alto: 14 };
export const TOPE = 12;

const INICIALES = [[1, 10], [2, 3], [4, 12], [6, 6], [7, 1], [9, 9], [11, 4], [12, 8], [14, 12], [15, 1], [17, 7], [19, 11]];
// Sin la I, que se confunde con un uno.
const LETRAS = 'ABCDEFGHJKLM';

/** La x en la que separa un nodo, enlazada con su dibujo. */
const suX = n => ({ texto: n.x, id: n.id });
const enLista = puntos => puntos.map(p => p.v).join(', ').replace(/, ([^,]+)$/, ' y $1');

/**
 * Árbol de rangos en dos dimensiones. Los puntos están en las hojas, ordenados
 * por x; cada nodo separa en la x mayor de su mitad izquierda y guarda, además,
 * la lista de todos los puntos que cuelgan de él, ordenados por y.
 *
 * Cada nodo cubre los puntos de «desde» a «hasta», contados de izquierda a derecha.
 */
export class ArbolRangos extends Modelo {
	crear() {
		this.montar(INICIALES);
		this.nodos().forEach(n => { n.lista = this.porY(n); });
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		this.pedido = null;
		// Los nodos que caen enteros en la franja, en el orden en que se toman.
		this.trozos = [];
		// Por dónde se ha pasado y qué se ha descartado, para señalarlo.
		this.vistos = null;
		// Mientras se construye, al principio solo están las hojas.
		this.soloHojas = false;
	}

	// ---- Construir ------------------------------------------------------------------------

	/** El árbol con sus hojas y sus separaciones, pero con las listas por hacer. */
	montar(pares) {
		const distintos = [...new Map(pares.map(p => [p.join(), p])).values()];
		// Si dos puntos tienen la misma x, decide la y: así nunca hay dos iguales.
		distintos.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
		this.puntos = distintos.map(([x, y], i) => ({ id: LETRAS[i], v: LETRAS[i], x, y }));
		this.raiz = this.partir(0, this.puntos.length - 1, 0);
	}

	partir(desde, hasta, nivel) {
		const n = { id: this.id(), desde, hasta, nivel, x: this.puntos[hasta].x, lista: null, izq: null, der: null };
		if (desde < hasta) {
			const medio = Math.floor((desde + hasta) / 2);
			n.x = this.puntos[medio].x;
			n.izq = this.partir(desde, medio, nivel + 1);
			n.der = this.partir(medio + 1, hasta, nivel + 1);
		}
		return n;
	}

	construir({ puntos }) {
		this.montar(puntos.split(/[\s;]+/).filter(Boolean).map(p => p.split(',').map(Number)));
		this.recoger();
		const hojas = this.nodos().filter(n => !n.izq);
		hojas.forEach(n => { n.lista = this.porY(n); });
		if (!this.raiz.izq) {
			this.paso('construir.unico', { punto: this.raiz.lista[0] }, { nuevo: [this.raiz] });
			return;
		}
		this.soloHojas = true;
		this.paso('construir.ordenar', { primero: this.puntos[0], ultimo: this.puntos.at(-1) });
		this.soloHojas = false;
		this.paso('construir.partir', { x: this.raiz.x }, { activo: [this.raiz] });
		this.juntarListas();
	}

	/** De abajo arriba. La primera se cuenta despacio; las demás, nivel a nivel. */
	juntarListas() {
		const faltan = this.nodos().filter(n => n.izq);
		const [primero] = faltan.splice(faltan.findIndex(n => n.nivel === Math.max(...faltan.map(f => f.nivel))), 1);
		this.juntar(primero);
		if (primero !== this.raiz) {
			const datos = { izq: this.nombre(primero.izq), der: this.nombre(primero.der), lista: enLista(primero.lista) };
			this.paso('construir.juntar', datos, { nuevo: [primero], comparando: [primero.izq, primero.der] });
		}
		for (let nivel = primero.nivel; nivel > 0; nivel--) {
			const enNivel = faltan.filter(n => n.nivel === nivel);
			enNivel.forEach(n => this.juntar(n));
			if (enNivel.length > 0) {
				this.paso(nivel === primero.nivel ? 'construir.resto' : 'construir.sube', {}, { nuevo: enNivel });
			}
		}
		if (primero !== this.raiz) {
			this.juntar(this.raiz);
		}
		const apuntes = this.nodos().reduce((s, n) => s + n.lista.length, 0);
		this.paso('construir.raiz', { puntos: this.puntos.length, apuntes }, { nuevo: [this.raiz] });
	}

	/** Mezcla las listas de los dos hijos, que ya vienen ordenadas. */
	juntar(n) {
		const [a, b] = [[...n.izq.lista], [...n.der.lista]];
		n.lista = [];
		while (a.length > 0 && b.length > 0) {
			this.contar('comparaciones');
			n.lista.push((antesEnY(a[0], b[0]) ? a : b).shift());
		}
		n.lista.push(...a, ...b);
	}

	porY(n) {
		return this.deNodo(n).sort((p, q) => (antesEnY(p, q) ? -1 : 1));
	}

	// ---- Consultar ------------------------------------------------------------------------

	consultar({ izquierda, derecha, abajo, arriba }) {
		this.pedido = {
			x1: Math.min(izquierda, derecha), x2: Math.max(izquierda, derecha), y1: Math.min(abajo, arriba), y2: Math.max(abajo, arriba)
		};
		const { x1, x2 } = this.pedido;
		this.vistos = { visitado: [], descartado: [] };
		this.paso('consultar.pide', { ...this.pedido }, { activo: [this.raiz] });

		const n = this.bajarJuntos();
		if (n.izq) {
			this.contar('visitas');
			// Si un borde coincide con la x del nodo, preguntar sería una trampa.
			this.paso('juntos.separan', { x1, x2, x: suX(n) }, this.marcas(n), x1 < n.x && n.x < x2 ? { respuesta: 2 } : {});
			this.vistos.visitado.push(n);
			this.seguirBorde(n.izq, 'izq');
			this.seguirBorde(n.der, 'der');
		}
		else {
			this.mirarHoja(n);
		}
		this.leerListas();
		this.recoger();
	}

	/** Mientras los dos bordes caen en la misma mitad, la otra sobra entera. */
	bajarJuntos() {
		const { x1, x2 } = this.pedido;
		let n = this.raiz;
		while (n.izq && (x2 < n.x || x1 > n.x)) {
			const aIzquierda = x2 < n.x;
			const [sigue, sobra] = aIzquierda ? [n.izq, n.der] : [n.der, n.izq];
			this.contar('visitas');
			this.descartar(sobra);
			this.paso(aIzquierda ? 'juntos.izq' : 'juntos.der', { x1, x2, x: suX(n), sobra: this.nombre(sobra) }, this.marcas(n), { respuesta: aIzquierda ? 0 : 1 });
			this.vistos.visitado.push(n);
			n = sigue;
		}
		return n;
	}

	/**
	 * Sigue uno de los dos bordes hasta una hoja. En cada nodo, la mitad que mira
	 * hacia dentro se toma entera si el borde cae en la otra.
	 */
	seguirBorde(n, lado) {
		const [dentro, fuera] = lado === 'izq' ? ['der', 'izq'] : ['izq', 'der'];
		const borde = lado === 'izq' ? this.pedido.x1 : this.pedido.x2;
		while (n.izq) {
			this.contar('visitas');
			const toma = lado === 'izq' ? borde <= n.x : borde >= n.x;
			const datos = { borde, x: suX(n), dentro: this.nombre(n[dentro]), fuera: this.nombre(n[fuera]) };
			if (toma) {
				this.trozos.push(n[dentro].id);
			}
			else {
				this.descartar(n[fuera]);
			}
			this.paso(`${lado}.${toma ? 'toma' : 'salta'}`, datos, this.marcas(n), { respuesta: toma ? 0 : 1 });
			this.vistos.visitado.push(n);
			n = n[toma ? fuera : dentro];
		}
		this.mirarHoja(n);
	}

	/** Al final del camino queda un punto suelto, y hay que comprobarlo. */
	mirarHoja(n) {
		const { x1, x2 } = this.pedido;
		const [punto] = n.lista;
		const dentro = x1 <= punto.x && punto.x <= x2;
		this.contar('visitas');
		if (dentro) {
			this.trozos.push(n.id);
		}
		else {
			this.descartar(n);
		}
		this.paso(dentro ? 'hoja.dentro' : 'hoja.fuera', { punto, x: punto.x, x1, x2 }, this.marcas(n));
	}

	/** Con la x resuelta, en cada trozo solo hay que mirar la y. */
	leerListas() {
		const { x1, x2, y1, y2 } = this.pedido;
		if (this.trozos.length === 0) {
			this.paso('franja.vacia', { x1, x2 }, this.marcas());
			return;
		}
		const trozos = this.trozos.map(id => this.nodos().find(n => n.id === id));
		this.paso('franja.lista', { cuantos: trozos.length, x1, x2 }, this.marcas());
		const salen = [];
		for (const n of trozos) {
			const { primero, dentro } = this.leer(n.lista);
			salen.push(...dentro);
			this.vistos.descartado.push(...n.lista.filter(p => !dentro.includes(p)).flatMap(p => [p, `${n.id}.${p.id}`]));
			(this.vistos.encontrado ??= []).push(...dentro.flatMap(p => [p, `${n.id}.${p.id}`]));
			const datos = { lista: this.nombre(n), punto: n.lista[0], y: (primero ?? n.lista[0]).y, primero, salen: enLista(dentro), cuantos: dentro.length, y1, y2 };
			const clave = n.lista.length === 1 ? `punto.${dentro.length ? 'dentro' : 'fuera'}` : dentro.length ? 'lista.salen' : primero ? 'lista.pasa' : 'lista.ninguno';
			const opciones = ['Ninguno', ...n.lista.map((_, i) => String(i + 1))];
			this.paso(clave, datos, this.marcas(n), n.lista.length > 1 ? { respuesta: { correcta: dentro.length, opciones } } : {});
		}
		const datos = { salen: enLista(salen), cuantos: salen.length, puntos: this.puntos.length, trozos: trozos.length };
		this.paso(salen.length > 0 ? 'fin.salen' : 'fin.nada', datos, this.marcas());
	}

	/** Búsqueda binaria del primero que llega a y1; desde él, se lee hasta pasar de y2. */
	leer(lista) {
		const { y1, y2 } = this.pedido;
		let [desde, hasta] = [0, lista.length];
		while (desde < hasta) {
			const medio = Math.floor((desde + hasta) / 2);
			this.contar('comparaciones');
			if (lista[medio].y >= y1) {
				hasta = medio;
			}
			else {
				desde = medio + 1;
			}
		}
		const dentro = [];
		for (let i = desde; i < lista.length; i++) {
			this.contar('comparaciones');
			if (lista[i].y > y2) {
				break;
			}
			dentro.push(lista[i]);
		}
		return { primero: lista[desde] ?? null, dentro };
	}

	descartar(n) {
		this.vistos.descartado.push(...this.nodos(n), ...this.deNodo(n));
	}

	marcas(actual = null) {
		return { ...this.vistos, activo: [actual] };
	}

	// ---- Lo que hay -----------------------------------------------------------------------

	/** Los nodos de un subárbol, de arriba abajo. */
	nodos(n = this.raiz) {
		return [n, ...(n.izq ? [...this.nodos(n.izq), ...this.nodos(n.der)] : [])];
	}

	/** Los puntos que cuelgan de un nodo, ordenados por x. */
	deNodo(n) {
		return this.puntos.slice(n.desde, n.hasta + 1);
	}

	nombre(n) {
		return { texto: enLista(this.deNodo(n)), id: n.id };
	}

	describir() {
		return `Árbol de rangos con estos puntos: ${this.puntos.map(p => `${p.v} (${p.x}, ${p.y})`).join('; ')}.`;
	}
}

/** Orden de las listas. Con la misma y, decide la x. */
function antesEnY(p, q) {
	return p.y < q.y || (p.y === q.y && p.x < q.x);
}
