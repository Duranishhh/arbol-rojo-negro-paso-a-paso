import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO = 7;
/** Con más opciones, la pregunta deja de poder hacerse de cabeza. */
const MAX_OPCIONES = 4;

/** Nombre de la casilla del tramo que va del valor i al valor j. */
export const casilla = (i, j) => `c[${i},${j}]`;

/**
 * Árbol binario de búsqueda óptimo, con programación dinámica.
 *
 * - datos: los valores en orden, cada uno con las veces que se busca.
 * - tabla: lo mínimo que cuesta cada tramo de valores seguidos y qué raíz lo consigue.
 * - arbol: el que se arma leyendo las raíces de la tabla.
 *
 * El coste de un árbol son las comparaciones de todas las búsquedas juntas: las
 * veces de cada valor por su nivel, contando la raíz como nivel 1.
 */
export class ArbolOptimo extends Modelo {
	crear() {
		this.datos = [];
		this.olvidar();
	}

	/** Deja solo los datos. prueba y otro existen mientras dura una operación. */
	olvidar() {
		this.tabla = null;
		this.arbol = null;
		this.prueba = null;
		this.otro = null;
	}

	// ---- Los datos ----------------------------------------------------------------

	poner({ valor, veces }) {
		const dato = this.datos.find(d => d.v === valor);
		if (dato) {
			this.cambiarVeces(dato, veces);
			return;
		}
		if (this.datos.length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		this.caducar();
		const nuevo = { id: this.id(), v: valor, veces };
		this.datos.push(nuevo);
		this.datos.sort((a, b) => a.v - b.v);
		this.paso('poner.nuevo', { valor: nuevo, veces }, { nuevo: [nuevo] });
	}

	cambiarVeces(dato, veces) {
		const antes = dato.veces;
		if (antes === veces) {
			this.paso('poner.igual', { valor: dato, veces }, { activo: [dato] });
			return;
		}
		this.caducar();
		dato.veces = veces;
		this.paso('poner.cambia', { valor: dato, antes, veces }, { activo: [dato] });
	}

	quitar({ valor }) {
		const sitio = this.datos.findIndex(d => d.v === valor);
		if (sitio < 0) {
			this.paso(this.datos.length ? 'quitar.no' : 'vacio', { valor });
			return;
		}
		this.caducar();
		this.datos.splice(sitio, 1);
		this.paso('quitar.sale', { valor });
	}

	vaciar() {
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		this.crear();
		this.paso('vaciar');
	}

	/** La tabla se hizo con los datos de antes: si cambian, deja de valer. */
	caducar() {
		if (this.tabla) {
			const clave = this.arbol ? 'caduca.todo' : 'caduca.tabla';
			this.olvidar();
			this.paso(clave);
		}
	}

	// ---- Rellenar la tabla ----------------------------------------------------------

	calcular() {
		const n = this.datos.length;
		if (n === 0) {
			this.paso('vacio');
			return;
		}
		if (this.tabla) {
			this.olvidar();
			this.paso('repite');
		}
		this.paso('inicio.coste');
		this.tabla = {};
		this.paso('inicio.tabla');
		this.rellenarSolos();
		for (let largo = 2; largo <= n; largo++) {
			this.rellenarDiagonal(largo);
		}
		const { coste, raiz } = this.leer(0, n - 1);
		this.paso('fin', { coste, raiz: this.datos[raiz] }, { encontrado: [casilla(0, n - 1)] });
		this.prueba = null;
	}

	rellenarSolos() {
		this.datos.forEach((d, i) => {
			this.tabla[casilla(i, i)] = { coste: d.veces, raiz: i };
		});
		this.paso('solos', {}, { nuevo: this.datos.map((_, i) => casilla(i, i)) });
	}

	/** Todos los tramos del mismo largo. El primero de los cortos y el último de todos, suma a suma. */
	rellenarDiagonal(largo) {
		const n = this.datos.length;
		const tramos = Array.from({ length: n - largo + 1 }, (_, i) => [i, i + largo - 1]);
		this.prueba = null;
		this.paso(largo === n ? 'diagonal.ultima' : 'diagonal', { largo }, { frontera: tramos.map(([i, j]) => casilla(i, j)) });
		for (const [i, j] of tramos) {
			if (largo === n || (largo <= 3 && i === 0)) {
				this.rellenarDespacio(i, j);
			}
			else {
				this.rellenarDeUnaVez(i, j);
			}
		}
	}

	rellenarDespacio(i, j) {
		this.prueba = { i, j, raiz: i, sumas: [] };
		for (let r = i; r <= j; r++) {
			const suma = this.sumar(i, j, r);
			this.prueba.raiz = r;
			this.prueba.sumas.push(suma);
			const clave = r === i ? 'prueba.sinIzquierda' : r === j ? 'prueba.sinDerecha' : 'prueba.dosRamas';
			this.paso(clave, { ...this.extremos(i, j), ...suma, raiz: this.datos[r] }, { activo: [casilla(i, j)], comparando: this.ramas(i, j, r) });
		}
		this.apuntar('gana');
	}

	rellenarDeUnaVez(i, j) {
		const sumas = [];
		for (let r = i; r <= j; r++) {
			sumas.push(this.sumar(i, j, r));
		}
		this.prueba = { i, j, raiz: i, sumas };
		this.apuntar('tramo');
	}

	/** Lo que cuesta el tramo con r de raíz. Un tramo vacío no cuesta nada. */
	sumar(i, j, r) {
		this.contar('calculos');
		const izq = this.costeDe(i, r - 1);
		const der = this.costeDe(r + 1, j);
		const peso = this.pesoDe(i, j);
		return { r, izq, der, peso, total: izq + der + peso };
	}

	/** Guarda en la casilla la suma menor. Si hay empate, la primera. */
	apuntar(textos) {
		const { i, j, sumas } = this.prueba;
		const total = Math.min(...sumas.map(s => s.total));
		const ganadoras = sumas.filter(s => s.total === total);
		const raiz = ganadoras[0].r;
		this.prueba.raiz = raiz;
		this.tabla[casilla(i, j)] = { coste: total, raiz };
		const empate = ganadoras.length > 1;
		const pregunta = textos === 'tramo' && !empate ? this.preguntarValor(i, j, raiz) : {};
		this.paso(`${textos}${empate ? '.empate' : ''}`,
			{ ...this.extremos(i, j), n: sumas.length, total, raiz: this.datos[raiz], varias: ganadoras.map(s => this.datos[s.r]) },
			{ nuevo: [casilla(i, j)], encontrado: [`suma:${raiz}`] }, pregunta);
	}

	/** Las opciones son los valores del tramo, si no son demasiados. */
	preguntarValor(i, j, correcta) {
		if (j - i >= MAX_OPCIONES) {
			return {};
		}
		return { respuesta: { correcta: correcta - i, opciones: this.datos.slice(i, j + 1).map(d => `El ${mostrar(d.v)}`) } };
	}

	/** Lo que hay que mirar para una suma: las casillas de las dos ramas, y las ramas dibujadas. */
	ramas(i, j, r) {
		return [
			...(r > i ? [casilla(i, r - 1), 'rama.izq'] : []),
			...(r < j ? [casilla(r + 1, j), 'rama.der'] : [])
		];
	}

	leer(i, j) {
		return this.tabla?.[casilla(i, j)];
	}

	costeDe(i, j) {
		return i > j ? 0 : this.leer(i, j).coste;
	}

	/** Cuántas búsquedas caen en el tramo. */
	pesoDe(i, j) {
		return this.datos.slice(i, j + 1).reduce((suma, d) => suma + d.veces, 0);
	}

	extremos(i, j) {
		return { de: this.datos[i], a: this.datos[j] };
	}

	// ---- Armar el árbol --------------------------------------------------------------

	armar() {
		if (!this.tabla) {
			this.paso(this.datos.length ? 'armar.sinTabla' : 'vacio');
			return;
		}
		const ultimo = this.datos.length - 1;
		const { raiz, coste } = this.leer(0, ultimo);
		this.arbol = this.nodoPara(raiz, 1, 't');
		this.paso('armar.raiz', { raiz: this.arbol }, { activo: [casilla(0, ultimo)], nuevo: [this.arbol] });
		this.colgarRamas(this.arbol, 0, ultimo, raiz);
		this.paso('armar.fin', { coste });
	}

	colgarRamas(padre, i, j, r) {
		this.colgar(padre, 'izq', i, r - 1);
		this.colgar(padre, 'der', r + 1, j);
	}

	colgar(padre, lado, i, j) {
		if (i > j) {
			return;
		}
		const { raiz } = this.leer(i, j);
		const hijo = this.nodoPara(raiz, padre.nivel + 1, 't');
		padre[lado] = hijo;
		this.contar('enlaces');
		const solo = i === j;
		this.paso(solo ? 'armar.solo' : 'armar.hijo', { ...this.extremos(i, j), padre, hijo, lado: lado === 'izq' ? 'izquierda' : 'derecha' },
			{ activo: [casilla(i, j)], nuevo: [hijo, `${padre.id}.${lado}`] }, solo ? {} : this.preguntarValor(i, j, raiz));
		this.colgarRamas(hijo, i, j, raiz);
	}

	/** El nodo nace sobre su valor, encima de la tabla. */
	nodoPara(r, nivel, prefijo) {
		const { id, v, veces } = this.datos[r];
		return { id: prefijo + id, v, veces, nivel, izq: null, der: null, desde: `/${id}` };
	}

	// ---- Comparar con otro árbol --------------------------------------------------------

	comparar({ otro }) {
		if (!this.arbol) {
			this.paso(this.datos.length ? 'comparar.sinArbol' : 'vacio');
			return;
		}
		if (this.datos.length === 1) {
			this.paso('comparar.uno', { valor: this.arbol });
			return;
		}
		const raiz = this.repartir(0, this.datos.length - 1, ELEGIR[otro], 1);
		this.otro = { raiz, forma: otro, coste: null };
		this.paso(`otro.${otro}`, { raiz });
		this.contarDiferencia();
		this.otro = null;
	}

	contarDiferencia() {
		const [mio, suyo] = [costeDelArbol(this.arbol), costeDelArbol(this.otro.raiz)];
		this.otro.coste = suyo;
		if (mismaForma(this.arbol, this.otro.raiz)) {
			this.paso('comparar.mismo', { coste: mio });
			return;
		}
		if (mio === suyo) {
			this.paso('comparar.empata', { coste: mio }, {}, { respuesta: 2 });
			return;
		}
		this.paso('comparar.caro', { mio, suyo, ahorro: suyo - mio }, {}, { respuesta: 0 });
		const { aqui, alli } = this.mayorAhorro();
		this.paso('comparar.donde', { valor: aqui, veces: aqui.veces, aqui: aqui.nivel, alli: alli.nivel }, { solucion: [aqui, alli] });
	}

	/** El valor que más comparaciones se ahorra, en los dos árboles. */
	mayorAhorro() {
		const alli = nodosDe(this.otro.raiz);
		const parejas = nodosDe(this.arbol).map((aqui, i) => ({ aqui, alli: alli[i] }));
		const ahorro = p => p.aqui.veces * (p.alli.nivel - p.aqui.nivel);
		return parejas.reduce((mejor, p) => (ahorro(p) > ahorro(mejor) ? p : mejor));
	}

	/** Un árbol de búsqueda en el que elegir() decide la raíz de cada tramo. */
	repartir(i, j, elegir, nivel) {
		if (i > j) {
			return null;
		}
		const r = elegir(this.datos, i, j);
		const n = this.nodoPara(r, nivel, 'o');
		n.desde = `/t${this.datos[r].id}`;
		n.izq = this.repartir(i, r - 1, elegir, nivel + 1);
		n.der = this.repartir(r + 1, j, elegir, nivel + 1);
		return n;
	}

	// ---- Consultas -----------------------------------------------------------------------

	valores() {
		return this.datos.map(d => d.v);
	}

	/** Un árbol a medio armar todavía no tiene todos los valores. */
	get completo() {
		return this.arbol !== null && nodosDe(this.arbol).length === this.datos.length;
	}

	describir() {
		if (this.datos.length === 0) {
			return 'No hay valores.';
		}
		const datos = this.datos.map(d => `${mostrar(d.v)} (${d.veces})`).join(', ');
		const total = this.leer(0, this.datos.length - 1);
		const tabla = total ? `Coste mínimo: ${total.coste}.` : 'La tabla no está completa.';
		const arbol = this.arbol ? ` Árbol: ${escribir(this.arbol)}.` : '';
		return `Valores y cuántas veces se busca cada uno: ${datos}. ${tabla}${arbol}`;
	}
}

// ---- Maneras de elegir la raíz de un tramo ---------------------------------------------

const ELEGIR = {
	bajo: (datos, i, j) => (i + j) >> 1,
	voraz: (datos, i, j) => {
		let mejor = i;
		for (let r = i + 1; r <= j; r++) {
			if (datos[r].veces > datos[mejor].veces) {
				mejor = r;
			}
		}
		return mejor;
	},
	fila: (datos, i) => i
};

// ---- Funciones sobre árboles --------------------------------------------------------------

/** Los nodos en orden, de izquierda a derecha. */
export const nodosDe = n => (n ? [...nodosDe(n.izq), n, ...nodosDe(n.der)] : []);

export const costeDelArbol = raiz => nodosDe(raiz).reduce((suma, n) => suma + n.veces * n.nivel, 0);

function mismaForma(a, b) {
	return a === b || Boolean(a && b && a.v === b.v && mismaForma(a.izq, b.izq) && mismaForma(a.der, b.der));
}

function escribir(n) {
	const ramas = [n.izq && `izquierda: ${escribir(n.izq)}`, n.der && `derecha: ${escribir(n.der)}`].filter(Boolean);
	return ramas.length ? `${mostrar(n.v)} (${ramas.join('; ')})` : mostrar(n.v);
}
