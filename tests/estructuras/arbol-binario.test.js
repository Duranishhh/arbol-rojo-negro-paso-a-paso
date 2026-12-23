import test from 'node:test';
import assert from 'node:assert/strict';
import binario from '../../sitio/app/estructuras/arboles/arbol-binario/index.js';
import { EJEMPLOS } from '../../sitio/app/estructuras/arboles/arbol-binario/ejemplos.js';
import { FORMAS, MAX_NODOS, MAX_NIVELES } from '../../sitio/app/estructuras/arboles/arbol-binario/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(binario.variantes);
const SEMILLAS = 18;

// ---- Referencia: una tabla de posición a valor --------------------------------------
// La raíz está en la 0 y los hijos de p, en 2p + 1 y 2p + 2. Con eso basta para
// decir cómo es el árbol, sin nodos, sin enlaces y sin recorrer nada.

class Tabla {
	constructor(ejemplo = 'completo') {
		this.en = new Map();
		const poner = (rama, p) => {
			if (rama) {
				this.en.set(p, rama[0]);
				poner(rama[1], 2 * p + 1);
				poner(rama[2], 2 * p + 2);
			}
		};
		poner(EJEMPLOS[ejemplo].arbol, 0);
	}

	hay(p) { return this.en.has(p); }
	get total() { return this.en.size; }
	get posiciones() { return [...this.en.keys()].sort((a, b) => a - b); }
	get ultima() { return Math.max(...this.en.keys()); }
	donde(v) { return [...this.en].find(([, w]) => w === v)?.[0]; }
	comoObjeto() { return Object.fromEntries(this.posiciones.map(p => [p, this.en.get(p)])); }

	altura(p = 0) { return this.hay(p) ? 1 + Math.max(this.altura(2 * p + 1), this.altura(2 * p + 2)) : 0; }

	formas() {
		const hijos = this.posiciones.map(p => Number(this.hay(2 * p + 1)) + Number(this.hay(2 * p + 2)));
		return {
			lleno: hijos.every(h => h !== 1),
			completo: this.ultima === this.total - 1,
			perfecto: this.total === 2 ** this.altura() - 1,
			degenerado: hijos.every(h => h < 2)
		};
	}

	admite(v) { return this.donde(v) === undefined && this.total < MAX_NODOS; }

	colgar({ valor, padre, lado }) {
		const v = valor.toUpperCase();
		if (!this.admite(v)) { return; }
		if (this.total === 0) { this.en.set(0, v); return; }
		const p = this.donde(padre);
		const sitio = 2 * p + (lado === 'izq' ? 1 : 2);
		if (p !== undefined && !this.hay(sitio) && sitio < 2 ** MAX_NIVELES - 1) { this.en.set(sitio, v); }
	}

	rellenar({ valor }) {
		const v = valor.toUpperCase();
		let p = 0;
		while (this.hay(p)) { p++; }
		if (this.admite(v)) { this.en.set(p, v); }
	}

	quitar({ nodo }) {
		const p = this.donde(nodo);
		if (p === undefined) { return; }
		const { ultima } = this;
		if (this.hay(2 * p + 1) || this.hay(2 * p + 2)) { this.en.set(p, this.en.get(ultima)); this.en.delete(ultima); }
		else { this.en.delete(p); }
	}
}

/** Lo que guarda el modelo, escrito también por posiciones. */
function posicionesDe(m) {
	const en = {};
	if (m.casillas) {
		m.casillas.forEach((d, p) => { if (d) { en[p] = d.v; } });
		return en;
	}
	(function bajar(n, p) {
		if (n) {
			en[p] = n.dato.v;
			bajar(n.izq, 2 * p + 1);
			bajar(n.der, 2 * p + 2);
		}
	})(m.raiz, 0);
	return en;
}

function comparar(variante, desde, revisar) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let tabla = null;
		alAzar(binario, variante, { semilla: semilla + desde, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			tabla ??= new Tabla(sesion.parametros.ejemplo);
			const antes = tabla.comoObjeto();
			tabla[nombre]?.(args);
			revisar({ sesion, contexto, nombre, args, tabla, antes, modelo: sesion.modelo, traza: sesion.traza, claves: sesion.traza.map(c => c.clave) });
		} });
	}
}

const ultimo = traza => traza.at(-1);
const numero = dato => Number(dato.texto);

// ---- Las dos variantes ----------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: tras cada operación, cada valor está en su sitio`, () => {
		comparar(variante, 0, ({ modelo, tabla, contexto }) => {
			assert.deepEqual(posicionesDe(modelo), tabla.comoObjeto(), contexto);
			assert.deepEqual(modelo.valores(), tabla.posiciones.map(p => tabla.en.get(p)), `${contexto}: por niveles`);
		});
	});

	test(`${variante}: las cuatro formas, según su definición`, () => {
		const vistas = new Set();
		const revisarFormas = ({ modelo, tabla, contexto, nombre, claves, traza }) => {
			if (nombre !== 'clasificar' || tabla.total === 0) {
				return;
			}
			const esperado = tabla.formas();
			assert.deepEqual(modelo.formas, esperado, contexto);
			traza.slice(0, 4).forEach((c, i) => {
				assert.ok(c.clave.endsWith(esperado[FORMAS[i]] ? '.si' : '.no'), `${contexto}: ${c.clave}`);
				assert.equal(c.respuesta, esperado[FORMAS[i]] ? 0 : 1, `${contexto}: respuesta de ${c.clave}`);
			});
			assert.equal(claves.at(-1), Object.values(esperado).some(Boolean) ? 'forma.fin' : 'forma.ninguna', contexto);
			vistas.add(JSON.stringify(esperado));
		};
		comparar(variante, 100, revisarFormas);
		assert.ok(vistas.size >= 5, `solo se han visto ${vistas.size} combinaciones`);
	});

	test(`${variante}: la altura es la del camino más largo`, () => {
		comparar(variante, 200, ({ tabla, contexto, nombre, traza }) => {
			if (nombre === 'medirAltura' && tabla.total > 0) {
				assert.equal(numero(ultimo(traza).datos.altura), tabla.altura(), contexto);
			}
		});
	});

	test(`${variante}: el padre y los hijos son los que dice la posición`, () => {
		comparar(variante, 300, ({ tabla, contexto, nombre, args, traza, claves }) => {
			if (nombre !== 'verParientes' || tabla.total === 0) {
				return;
			}
			const p = tabla.donde(args.nodo);
			const hijos = [2 * p + 1, 2 * p + 2].filter(h => tabla.hay(h)).map(h => tabla.en.get(h));
			const caso = traza.find(c => /hijos\.(dos|uno|ninguno|fuera)$/.test(c.clave));
			const dichos = { dos: d => [d.izq.texto, d.der.texto], uno: d => [d.hijo.texto] }[caso.clave.split('.').at(-1)]?.(caso.datos) ?? [];
			assert.deepEqual(dichos, hijos, contexto);
			if (p === 0) {
				assert.ok(claves.at(-1).endsWith('padre.raiz'), contexto);
			}
			else {
				assert.equal(ultimo(traza).datos.padre.texto, tabla.en.get((p - 1) >> 1), contexto);
			}
		});
	});

	test(`${variante}: al quitar, los demás no cambian de sitio salvo, si hace falta, el último`, () => {
		let conHijos = 0;
		comparar(variante, 400, ({ antes, tabla, contexto, nombre, args, claves }) => {
			if (nombre !== 'quitar' || !Object.values(antes).includes(args.nodo)) {
				return;
			}
			const sitio = Number(Object.keys(antes).find(p => antes[p] === args.nodo));
			const eraHoja = !antes[2 * sitio + 1] && !antes[2 * sitio + 2];
			conHijos += eraHoja ? 0 : 1;
			assert.equal(claves[0], eraHoja ? 'quitar.hoja' : 'quitar.interno', contexto);
			const movidos = tabla.posiciones.filter(p => antes[p] !== tabla.en.get(p));
			assert.deepEqual(movidos, eraHoja ? [] : [sitio], contexto);
		});
		assert.ok(conHijos > 10);
	});
}

test('todas las formas de árbol con hasta cinco nodos se clasifican bien', () => {
	// De cada árbol salen los de un nodo más colgando una hoja en cada hueco.
	let arboles = [[0]];
	const cuantos = [];
	for (let n = 1; n <= MAX_NIVELES; n++) {
		cuantos.push(arboles.length);
		for (const posiciones of arboles) {
			const tabla = new Tabla('vacio');
			posiciones.forEach((p, i) => tabla.en.set(p, 'ABCDE'[i]));
			for (const variante of VARIANTES) {
				const sesion = new Sesion(binario, { variante, parametros: { ejemplo: 'vacio' } });
				posiciones.forEach((p, i) => sesion.ejecutar('colgar', { valor: 'ABCDE'[i], padre: tabla.en.get((p - 1) >> 1) ?? 'raíz', lado: p % 2 ? 'izq' : 'der' }));
				sesion.ejecutar('clasificar');
				assert.deepEqual(posicionesDe(sesion.modelo), tabla.comoObjeto());
				assert.deepEqual(sesion.modelo.formas, tabla.formas(), `${variante}: ${sesion.modelo.describir()}`);
			}
		}
		const mayores = arboles.flatMap(ps => ps.flatMap(p => [2 * p + 1, 2 * p + 2]).filter(h => !ps.includes(h)).map(h => [...ps, h].sort((a, b) => a - b)));
		arboles = [...new Map(mayores.map(ps => [ps.join(), ps])).values()];
	}
	assert.deepEqual(cuantos, [1, 2, 5, 14, 42], 'los números de Catalan');
});

// ---- Lo propio de cada manera de guardarlo ------------------------------------------------

test('con enlaces siempre hay un nulo más que nodos, y un árbol lleno tiene una hoja más que nodos con hijos', () => {
	comparar('enlazado', 500, ({ modelo, tabla, contexto, traza }) => {
		const nodos = modelo.sitios();
		const hijos = nodos.map(n => [n.izq, n.der].filter(Boolean).length);
		assert.equal(nodos.length * 2 - hijos.reduce((a, b) => a + b, 0), nodos.length === 0 ? 0 : nodos.length + 1, contexto);
		assert.equal(modelo.suelto, null, contexto);
		if (tabla.total > 0 && tabla.formas().lleno) {
			assert.equal(hijos.filter(h => h === 0).length, hijos.filter(h => h === 2).length + 1, contexto);
		}
		const dibujados = [...ultimo(traza).figura.piezas.values()].filter(p => p.tipo === 'arista' && p.flecha);
		assert.equal(dibujados.length, Math.max(0, nodos.length - 1), `${contexto}: se dibujan los enlaces que hay`);
	});
});

test('el camino que se señala al medir va de la raíz al fondo y tiene un enlace menos que la altura', () => {
	comparar('enlazado', 900, ({ traza, tabla, contexto, nombre }) => {
		if (nombre !== 'medirAltura' || tabla.total < 2) {
			return;
		}
		const camino = [...ultimo(traza).figura.piezas.values()].filter(p => p.estado === 'solucion');
		assert.equal(camino.length, tabla.altura() - 1, contexto);
		camino.forEach((enlace, i) => assert.ok(i === 0 || camino.some(otro => otro.a === enlace.de), `${contexto}: ${enlace.clave} no sigue a otro`));
	});
});

test('añadir en un sitio elegido cambia un solo enlace', () => {
	comparar('enlazado', 600, ({ claves, traza, contexto }) => {
		if (claves.at(-1) === 'enlazado.engancha') {
			assert.equal(ultimo(traza).cuenta.enlaces, 1, contexto);
		}
	});
});

test('el arreglo tiene siempre niveles enteros y solo crece cuando hace falta', () => {
	let veces = 0;
	comparar('arreglo', 500, ({ modelo, contexto, traza }) => {
		assert.ok([7, 15, 31].includes(modelo.casillas.length), contexto);
		const crece = traza.find(c => c.clave === 'arreglo.crece');
		if (crece) {
			veces++;
			const { posicion, ultima, casillas } = crece.datos;
			assert.ok(numero(posicion) > numero(ultima), contexto);
			assert.equal(numero(casillas), 2 * (numero(ultima) + 1) + 1, contexto);
			assert.equal(crece.cuenta.copias, modelo.valores().length - 1, contexto);
		}
	});
	assert.ok(veces > 5);
});

test('una cadena a la derecha de cinco nodos necesita 31 casillas y deja 26 vacías', () => {
	const sesion = new Sesion(binario, { variante: 'arreglo', parametros: { ejemplo: 'cadena' } });
	sesion.ejecutar('colgar', { valor: 'D', padre: 'C', lado: 'der' });
	sesion.ejecutar('colgar', { valor: 'E', padre: 'D', lado: 'der' });
	assert.deepEqual(posicionesDe(sesion.modelo), { 0: 'A', 2: 'B', 6: 'C', 14: 'D', 30: 'E' });
	assert.equal(sesion.modelo.casillas.filter(d => !d).length, 26);
});

test('llenando siempre el primer hueco, el árbol es completo en todo momento', () => {
	for (const variante of VARIANTES) {
		const sesion = new Sesion(binario, { variante, parametros: { ejemplo: 'vacio' } });
		for (let n = 1; n <= MAX_NODOS; n++) {
			sesion.ejecutar('rellenar', { valor: `V${n}`.slice(-2) });
			sesion.ejecutar('clasificar');
			assert.equal(sesion.modelo.valores().length, n);
			assert.equal(sesion.modelo.formas.completo, true, `${variante}, ${n} nodos`);
			assert.equal(sesion.modelo.formas.perfecto, [1, 3, 7, 15].includes(n), `${variante}, ${n} nodos`);
		}
		sesion.ejecutar('rellenar', { valor: 'Z' });
		assert.equal(ultimo(sesion.traza).clave, 'colgar.tope');
	}
});

test('cada pregunta tiene la respuesta que toca y sin opciones repetidas', () => {
	const esperada = {
		'enlazado.hueco': d => `El ${d.lado.texto} de ${d.padre.texto}`,
		'arreglo.calcula': d => d.posicion.texto, 'arreglo.hijos': d => `${d.a.texto} y ${d.b.texto}`, 'altura.dos': d => d.altura.texto
	};
	const vistas = new Set();
	for (const variante of VARIANTES) {
		comparar(variante, 700, ({ traza, contexto }) => {
			traza.filter(c => c.respuesta?.opciones).forEach(({ clave, datos, respuesta: { correcta, opciones } }) => {
				assert.equal(opciones[correcta], esperada[clave](datos), `${contexto}, ${clave}`);
				assert.equal(new Set(opciones).size, opciones.length, `${contexto}, ${clave}`);
				vistas.add(clave);
			});
		});
	}
	assert.deepEqual([...vistas].sort(), Object.keys(esperada).sort());
});

test('en el arreglo solo se pregunta por posiciones que el dibujo todavía no enseña', () => {
	const sesion = new Sesion(binario, { variante: 'arreglo' });
	const pregunta = (...accion) => {
		sesion.ejecutar(...accion);
		return Boolean(sesion.traza[0].respuesta);
	};
	assert.equal(pregunta('verParientes', { nodo: 'B' }), false);
	assert.equal(pregunta('verParientes', { nodo: 'E' }), true);
	assert.equal(pregunta('colgar', { valor: 'G', padre: 'C', lado: 'der' }), false);
	assert.equal(pregunta('colgar', { valor: 'H', padre: 'E', lado: 'izq' }), true);
});

test('buscar también cuesta: lo que se mira para añadir y para quitar', () => {
	const cuenta = (variante, ...accion) => {
		const sesion = new Sesion(binario, { variante });
		sesion.ejecutar(...accion);
		return ultimo(sesion.traza).cuenta;
	};
	// A B C D E F: el primer hueco es la posición 6 y F cuelga de C, el tercero.
	assert.equal(cuenta('enlazado', 'rellenar', { valor: 'G' }).visitas, 3);
	assert.equal(cuenta('arreglo', 'rellenar', { valor: 'G' }).accesos, 7);
	assert.equal(cuenta('enlazado', 'quitar', { nodo: 'F' }).visitas, 3);
	assert.equal(cuenta('enlazado', 'quitar', { nodo: 'B' }).visitas, 6);
	assert.equal(cuenta('arreglo', 'quitar', { nodo: 'B' }).accesos, 2);
});

test('un solo nodo es las cuatro cosas a la vez, y del árbol vacío no se dice ninguna', () => {
	for (const variante of VARIANTES) {
		const sesion = new Sesion(binario, { variante, parametros: { ejemplo: 'vacio' } });
		sesion.ejecutar('clasificar');
		assert.equal(ultimo(sesion.traza).clave, 'vacio');
		assert.equal(sesion.modelo.formas, null);
		sesion.ejecutar('rellenar', { valor: 'a' });
		sesion.ejecutar('clasificar');
		assert.ok(FORMAS.every(f => sesion.modelo.formas[f]));
		sesion.ejecutar('quitar', { nodo: 'A' });
		assert.deepEqual(sesion.modelo.valores(), []);
	}
});

test('sitios ocupados, valores repetidos y niveles de más', () => {
	for (const variante of VARIANTES) {
		const sesion = new Sesion(binario, { variante, parametros: { ejemplo: 'cadena' } });
		const clave = (valor, padre, lado) => {
			sesion.ejecutar('colgar', { valor, padre, lado });
			return ultimo(sesion.traza).clave;
		};
		assert.equal(clave('X', 'A', 'der'), 'colgar.ocupado');
		assert.equal(clave('b', 'A', 'izq'), 'colgar.repetido');
		assert.equal(clave('X', 'Q', 'izq'), 'noEsta');
		clave('D', 'C', 'izq');
		clave('E', 'D', 'der');
		assert.equal(clave('F', 'E', 'der'), 'colgar.hondo');
		assert.equal(sesion.modelo.valores().length, 5);
	}
});
