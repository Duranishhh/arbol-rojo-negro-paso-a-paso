import test from 'node:test';
import assert from 'node:assert/strict';
import general from '../../sitio/app/estructuras/arboles/arbol-general/index.js';
import { EJEMPLOS } from '../../sitio/app/estructuras/arboles/arbol-general/ejemplos.js';
import { MAX_NODOS, MAX_NIVELES } from '../../sitio/app/estructuras/arboles/arbol-general/modelo.js';
import { trazar } from '../../sitio/app/motor/trazado.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(general.variantes);
const SEMILLAS = 18;

// ---- Referencia: una tabla que dice, de cada nombre, los nombres de sus hijos --------

class Tabla {
	constructor(ejemplo = 'carpetas') {
		this.hijos = new Map();
		this.raiz = null;
		const plantar = rama => {
			const [nombre, ...ramas] = [rama].flat();
			this.hijos.set(nombre, ramas.map(plantar));
			return nombre;
		};
		const { arbol } = EJEMPLOS[ejemplo];
		this.raiz = arbol && plantar(arbol);
	}

	preorden(n = this.raiz) { return n === null ? [] : [n, ...this.hijos.get(n).flatMap(h => this.preorden(h))]; }
	postorden(n = this.raiz) { return n === null ? [] : [...this.hijos.get(n).flatMap(h => this.postorden(h)), n]; }
	altura(n = this.raiz) { return n === null ? 0 : 1 + Math.max(0, ...this.hijos.get(n).map(h => this.altura(h))); }
	padre(n) { return [...this.hijos].find(([, hijos]) => hijos.includes(n))?.[0]; }
	nivel(n) { return n === this.raiz ? 1 : 1 + this.nivel(this.padre(n)); }

	niveles() {
		const filas = [];
		for (let fila = this.raiz === null ? [] : [this.raiz]; fila.length; fila = fila.flatMap(n => this.hijos.get(n))) {
			filas.push(fila);
		}
		return filas;
	}

	agregar({ nombre: escrito, padre, lugar }) {
		const nombre = escrito[0].toUpperCase() + escrito.slice(1).toLowerCase();
		if (this.hijos.has(nombre) || this.hijos.size >= MAX_NODOS) { return false; }
		if (this.raiz === null) { this.raiz = nombre; }
		else {
			if (!this.hijos.has(padre) || this.nivel(padre) >= MAX_NIVELES) { return false; }
			this.hijos.get(padre)[lugar === 'primero' ? 'unshift' : 'push'](nombre);
		}
		this.hijos.set(nombre, []);
		return true;
	}

	quitar({ nodo }) {
		if (!this.hijos.has(nodo)) { return []; }
		const rama = this.postorden(nodo);
		const padre = this.padre(nodo);
		if (padre) { this.hijos.get(padre).splice(this.hijos.get(padre).indexOf(nodo), 1); }
		else { this.raiz = null; }
		rama.forEach(n => this.hijos.delete(n));
		return rama;
	}
}

/** El árbol entero escrito con listas, para comparar forma y orden de una vez. */
const forma = (hijosDe, n) => (n === null ? null : [n.v ?? n, ...hijosDe(n).map(h => forma(hijosDe, h))]);
const formaDe = m => forma(n => m.hijosDe(n), m.raiz);
const nombres = datos => datos.map(d => d.v);

/** Operaciones al azar llevando la tabla en paralelo. */
function comparar(variante, desde, revisar) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let tabla = null;
		alAzar(general, variante, { semilla: semilla + desde, operaciones: 45, revisar(sesion, contexto, nombre, args) {
			tabla ??= new Tabla(sesion.parametros.ejemplo);
			const hecho = ['agregar', 'quitar'].includes(nombre) ? tabla[nombre](args) : null;
			revisar({ sesion, contexto, nombre, args, tabla, hecho, modelo: sesion.modelo, traza: sesion.traza, claves: sesion.traza.map(c => c.clave) });
		} });
	}
}

// ---- Las dos variantes -------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: tras cada operación el árbol es el de la tabla`, () => {
		comparar(variante, 0, ({ modelo, tabla, contexto }) => {
			assert.deepEqual(formaDe(modelo), forma(n => tabla.hijos.get(n), tabla.raiz), contexto);
			assert.equal(modelo.suelto, null, `${contexto}: no queda ninguna rama suelta`);
			assert.equal(modelo.altura(), tabla.altura(), contexto);
		});
	});

	test(`${variante}: cada recorrido saca lo que dice su definición`, () => {
		let hechos = 0;
		comparar(variante, 100, ({ modelo, tabla, contexto, nombre, args }) => {
			if (nombre !== 'recorrer') {
				assert.deepEqual(modelo.salida, [], contexto);
				return;
			}
			hechos++;
			const esperado = { preorden: tabla.preorden(), postorden: tabla.postorden(), niveles: tabla.niveles().flat() }[args.orden];
			assert.deepEqual(nombres(modelo.salida), esperado, contexto);
			modelo.salida.forEach(s => assert.equal(s.nivel, tabla.nivel(s.v), contexto));
		});
		assert.ok(hechos > 40);
	});

	test(`${variante}: la altura y los grados que se escriben junto a cada nodo son los suyos`, () => {
		comparar(variante, 200, ({ modelo, tabla, contexto, nombre, args, traza }) => {
			if (tabla.raiz === null) {
				return;
			}
			if (nombre === 'medirAltura') {
				tabla.preorden().forEach(n => assert.equal(modelo.medidas[n], tabla.altura(n), `${contexto}: altura de ${n}`));
				if (tabla.hijos.size > 1) {
					assert.equal(traza.at(-1).datos.altura.texto, String(tabla.altura()), contexto);
				}
			}
			if (nombre === 'verGrado') {
				tabla.preorden().forEach(n => assert.equal(modelo.medidas[n], tabla.hijos.get(n).length, `${contexto}: grado de ${n}`));
				assert.equal(traza.at(-1).datos.grado.texto, String(Math.max(...[...tabla.hijos.values()].map(h => h.length))), contexto);
				const suyo = traza.at(-2);
				assert.equal(suyo.datos.grado?.texto ?? '0', String(tabla.hijos.get(args.nodo).length), contexto);
			}
		});
	});

	test(`${variante}: al quitar una rama se libera entera, cada hijo antes que su padre`, () => {
		let ramas = 0;
		comparar(variante, 300, ({ traza, claves, contexto, nombre, hecho }) => {
			if (nombre === 'quitar' && claves.includes('quitar.libera')) {
				ramas++;
				assert.deepEqual(traza.at(-1).datos.orden.texto.split(/, | [ye] /), hecho, contexto);
			}
		});
		assert.ok(ramas > 5);
	});

	test(`${variante}: la respuesta de cada pregunta es quien sale en ese paso`, () => {
		comparar(variante, 400, ({ traza, contexto, nombre }) => {
			traza.filter(c => c.respuesta?.opciones).forEach(c => {
				const elegida = c.respuesta.opciones[c.respuesta.correcta];
				assert.equal(elegida, nombre === 'medirAltura' ? c.datos.altura.texto : c.datos.nodo.texto, `${contexto}, ${c.clave}`);
				assert.equal(new Set(c.respuesta.opciones).size, c.respuesta.opciones.length, contexto);
			});
		});
	});

	test(`${variante}: se dibujan exactamente los enlaces que existen`, () => {
		comparar(variante, 500, ({ modelo, traza, contexto }) => {
			const dibujados = [...traza.at(-1).figura.piezas.values()].filter(p => p.tipo === 'arista' && !p.clave.startsWith('clave/')).map(p => `${p.de.split('.')[0]} ${p.a}`);
			const reales = modelo.nodos().flatMap(n => modelo.enlacesDe(n).map(d => `${n.id} ${d.id}`));
			assert.deepEqual(dibujados.sort(), reales.sort(), contexto);
			assert.equal(reales.length, Math.max(0, modelo.nodos().length - 1), `${contexto}: un enlace menos que nodos`);
		});
	});
}

// ---- Lo que cuesta en cada una --------------------------------------------------------

test('con lista de hijos, añadir al final toca un enlace; al principio, corre a los demás', () => {
	comparar('hijos', 600, ({ traza, claves, contexto, nombre, args, hecho, tabla }) => {
		if (nombre !== 'agregar' || !hecho || claves.includes('agregar.raiz')) {
			return;
		}
		const { cuenta } = traza.at(-1);
		assert.equal(cuenta.enlaces, 1, contexto);
		assert.equal(cuenta.movimientos || 0, args.lugar === 'primero' ? tabla.hijos.get(args.padre).length - 1 : 0, contexto);
	});
});

test('con hermanos, al principio bastan dos enlaces; al final hay que pasar por todos', () => {
	comparar('hermano', 600, ({ traza, claves, contexto, nombre, args, hecho, tabla }) => {
		if (nombre !== 'agregar' || !hecho || claves.includes('agregar.raiz')) {
			return;
		}
		const { cuenta } = traza.at(-1);
		const habia = tabla.hijos.get(args.padre).length - 1;
		assert.equal(cuenta.enlaces, args.lugar === 'primero' && habia > 0 ? 2 : 1, contexto);
		assert.equal(cuenta.visitas || 0, args.lugar === 'primero' ? 0 : habia, contexto);
	});
});

test('con hermanos, quitar pasa por los que van delante y nunca pierde a los de detrás', () => {
	const sesion = new Sesion(general, { variante: 'hermano' });
	sesion.ejecutar('quitar', { nodo: 'Gatos' });
	assert.equal(sesion.traza.at(-1).cuenta.visitas, 2, 'Playa y Nieve');
	sesion.ejecutar('quitar', { nodo: 'Fotos' });
	assert.deepEqual(formaDe(sesion.modelo), ['Disco', ['Música'], ['Textos', ['Cartas'], ['Clases', ['Notas']]]]);
	assert.ok(sesion.traza.some(c => c.clave === 'hermano.quitar.corta'), 'se corta el enlace a Música antes de liberar la rama');
});

// ---- El mismo árbol como binario -----------------------------------------------------------

test('girado como binario: izquierda es primer hijo, derecha es siguiente hermano', () => {
	const preordenBinario = n => (n ? [n.v, ...preordenBinario(n.hijo), ...preordenBinario(n.sig)] : []);
	const inordenBinario = n => (n ? [...inordenBinario(n.hijo), n.v, ...inordenBinario(n.sig)] : []);
	const alturaBinaria = n => (n ? 1 + Math.max(alturaBinaria(n.hijo), alturaBinaria(n.sig)) : 0);
	comparar('hermano', 700, ({ modelo, tabla, contexto }) => {
		assert.deepEqual(preordenBinario(modelo.raiz), tabla.preorden(), `${contexto}: mismo preorden`);
		assert.deepEqual(inordenBinario(modelo.raiz), tabla.postorden(), `${contexto}: su inorden es el postorden del general`);
		assert.equal(modelo.alturaBinaria(), alturaBinaria(modelo.raiz), contexto);
		assert.ok(!modelo.raiz || modelo.raiz.sig === null, contexto);
	});
});

test('girar no cambia ni un enlace, y en el dibujo cada hijo queda a su lado', () => {
	comparar('hermano', 800, ({ modelo, tabla, traza, contexto, nombre }) => {
		if (nombre !== 'girar' || !modelo.raiz) {
			return;
		}
		assert.deepEqual(formaDe(modelo), forma(n => tabla.hijos.get(n), tabla.raiz), contexto);
		assert.equal(traza.at(-1).cuenta.enlaces, undefined, contexto);
		const { piezas } = traza.at(-1).figura;
		if (modelo.girado) {
			modelo.nodos().forEach(n => {
				const { x, y } = piezas.get(n.id);
				if (n.hijo) { assert.ok(piezas.get(n.hijo.id).x < x && piezas.get(n.hijo.id).y > y, `${contexto}: ${n.v}`); }
				if (n.sig) { assert.ok(piezas.get(n.sig.id).x > x && piezas.get(n.sig.id).y > y, `${contexto}: ${n.v}`); }
			});
		}
		else {
			modelo.nodos().forEach(n => { if (n.sig) { assert.equal(piezas.get(n.sig.id).y, piezas.get(n.id).y, `${contexto}: los hermanos, en la misma fila`); } });
		}
	});
});

test('girado, los enlaces que saltan la rama suelta no pasan por detrás de ninguna ficha', () => {
	/** Puntos de un tramo recto o de un arco, sacados de lo que se pinta. */
	const puntosDe = d => {
		const [x1, y1, cx, cy, x2 = cx, y2 = cy] = d.match(/-?[\d.]+/g).map(Number);
		const [qx, qy] = d.includes('Q') ? [cx, cy] : [(x1 + x2) / 2, (y1 + y2) / 2];
		return Array.from({ length: 41 }, (_, i) => i / 40).map(t => [[x1, qx, x2], [y1, qy, y2]].map(([a, q, b]) => (1 - t) ** 2 * a + 2 * t * (1 - t) * q + t * t * b));
	};
	let saltos = 0;
	comparar('hermano', 900, ({ traza, contexto }) => {
		traza.forEach(({ figura: { piezas } }, i) => {
			const fichas = [...piezas.values()].filter(p => p.tipo === 'ficha');
			[...piezas.values()].filter(p => p.ruta === 'arco').forEach(enlace => {
				saltos++;
				const [o, d] = [piezas.get(enlace.de), piezas.get(enlace.a)];
				const pisada = fichas.find(f => f !== o && f !== d && puntosDe(trazar(enlace, o, o, d, d).d).some(([x, y]) => Math.abs(x - f.x) < f.w / 2 && Math.abs(y - f.y) < f.h / 2));
				assert.equal(pisada?.clave, undefined, `${contexto}, paso ${i + 1}: ${enlace.clave}`);
			});
		});
	});
	assert.ok(saltos > 20);
});

test('por niveles, el dibujo girado se endereza antes de empezar', () => {
	const sesion = new Sesion(general, { variante: 'hermano' });
	sesion.ejecutar('girar');
	sesion.ejecutar('recorrer', { orden: 'niveles' });
	assert.equal(sesion.traza[0].clave, 'niv.endereza');
	assert.equal(sesion.modelo.girado, false);
	assert.deepEqual(nombres(sesion.modelo.salida), new Tabla().niveles().flat());
	const { piezas } = sesion.traza.at(-1).figura;
	new Tabla().niveles().forEach(fila => assert.equal(new Set(fila.map(n => piezas.get(n).y)).size, 1, 'cada nivel, en una fila'));
});

test('muchos hermanos son una cadena a la derecha; hijos únicos, una a la izquierda', () => {
	const con = ejemplo => new Sesion(general, { variante: 'hermano', parametros: { ejemplo } }).modelo;
	assert.deepEqual([con('estrella').altura(), con('estrella').alturaBinaria()], [2, 6]);
	assert.deepEqual([con('cadena').altura(), con('cadena').alturaBinaria()], [5, 5]);
	assert.ok(con('cadena').nodos().every(n => n.sig === null));
});

// ---- Límites ----------------------------------------------------------------------------

test('nombres repetidos, padres que no están y topes', () => {
	for (const variante of VARIANTES) {
		const sesion = new Sesion(general, { variante });
		const clave = (nombre, padre) => {
			sesion.ejecutar('agregar', { nombre, padre, lugar: 'final' });
			return sesion.traza.at(-1).clave;
		};
		assert.equal(clave('fotos', 'Disco'), 'agregar.repetido', 'da igual cómo se escriba');
		assert.equal(clave('Uno', 'Nadie'), 'noEsta');
		assert.equal(clave('Uno', 'Notas'), `${variante}.agregar.unico`);
		assert.equal(clave('Dos', 'Uno'), `${variante}.agregar.unico`);
		assert.equal(clave('Tres', 'Dos'), 'agregar.hondo');
		assert.equal(clave('Tres', 'Disco'), `${variante}.agregar.final`);
		assert.equal(clave('Cuatro', 'Disco'), `${variante}.agregar.final`);
		assert.equal(clave('Cinco', 'Disco'), 'agregar.lleno');
		assert.equal(sesion.modelo.nodos().length, MAX_NODOS);
		sesion.ejecutar('quitar', { nodo: 'Disco' });
		assert.equal(sesion.modelo.raiz, null);
		assert.equal(clave('Nueva', 'raíz'), 'agregar.raiz');
		sesion.ejecutar('quitar', { nodo: 'Nueva' });
		assert.deepEqual(sesion.traza.map(c => c.clave), ['quitar.raizSola', 'quitar.todo'], 'de una raíz sola no cuelga nadie');
	}
});
