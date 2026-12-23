import test from 'node:test';
import assert from 'node:assert/strict';
import rotaciones from '../../sitio/app/estructuras/arboles/rotaciones/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/arboles/rotaciones/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: los giros sobre árboles que no se modifican, solo se copian --------

const crear = (v, izq = null, der = null) => ({ v, izq, der });

function meter(n, v) {
	if (!n) {
		return crear(v);
	}
	return v < n.v ? crear(n.v, meter(n.izq, v), n.der) : crear(n.v, n.izq, meter(n.der, v));
}

const aDerecha = q => crear(q.izq.v, q.izq.izq, crear(q.v, q.izq.der, q.der));
const aIzquierda = p => crear(p.der.v, crear(p.v, p.izq, p.der.izq), p.der.der);

/** El mismo árbol con cambio(n) en el lugar del nodo que vale v. */
function enNodo(n, v, cambio) {
	if (n.v === v) {
		return cambio(n);
	}
	return v < n.v ? crear(n.v, enNodo(n.izq, v, cambio), n.der) : crear(n.v, n.izq, enNodo(n.der, v, cambio));
}

function girarEn(n, sentido) {
	if (sentido === 'derecha') {
		return n.izq ? aDerecha(n) : n;
	}
	return n.der ? aIzquierda(n) : n;
}

function girarDobleEn(n, sentido) {
	if (sentido === 'derecha') {
		return n.izq?.der ? aDerecha(crear(n.v, aIzquierda(n.izq), n.der)) : n;
	}
	return n.der?.izq ? aIzquierda(crear(n.v, n.izq, aDerecha(n.der))) : n;
}

/** Sube v a la raíz: primero lo sube dentro de su rama y después gira esta raíz. */
function subirA(n, v) {
	if (n.v === v) {
		return n;
	}
	return v < n.v ? aDerecha(crear(n.v, subirA(n.izq, v), n.der)) : aIzquierda(crear(n.v, n.izq, subirA(n.der, v)));
}

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const valoresDe = n => (n ? [...valoresDe(n.izq), n.v, ...valoresDe(n.der)] : []);
const profundidad = (n, v) => (n.v === v ? 0 : 1 + profundidad(v < n.v ? n.izq : n.der, v));
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function sesionCon(valores) {
	const sesion = new Sesion(rotaciones);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

const idDe = (sesion, v) => sesion.modelo.orden.find(n => n.v === v).id;

/** Los enlaces del modelo: quién señala a quién, y la raíz. */
const enlacesDe = m => new Map([['raíz', m.raiz?.id], ...m.orden.flatMap(n => ['izq', 'der'].map(lado => [`${n.id}.${lado}`, n[lado]?.id]))]);

/** Llama a mirar(clave, cuadro) en cada paso, con el modelo tal como está en ese momento. */
function espiar(sesion, mirar) {
	const { fotograma } = sesion;
	sesion.fotograma = (clave, datos, marcas, extra) => {
		const cuadro = fotograma.call(sesion, clave, datos, marcas, extra);
		mirar(clave, cuadro);
		return cuadro;
	};
}

function revisarNodos(n, padre, nivel, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		assert.equal(n.nivel, nivel, `${contexto}: nivel de ${n.v}`);
		revisarNodos(n.izq, n, nivel + 1, contexto);
		revisarNodos(n.der, n, nivel + 1, contexto);
	}
}

/** Lo que cada operación le hace al árbol de referencia. */
const CAMBIOS = {
	insertar: (raiz, { valor }) => (valoresDe(raiz).includes(valor) || valoresDe(raiz).length === MAXIMO ? raiz : meter(raiz, valor)),
	girar: (raiz, { sentido }, v) => enNodo(raiz, v, n => girarEn(n, sentido)),
	girarDoble: (raiz, { sentido }, v) => enNodo(raiz, v, n => girarDobleEn(n, sentido)),
	subir: (raiz, _, v) => subirA(raiz, v),
	vaciar: () => null
};

// ---- Pruebas ---------------------------------------------------------------------

test('cada operación deja el mismo árbol que girar copiando', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		alAzar(rotaciones, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const elegido = args.nodo && modelo.orden.find(n => n.id === args.nodo).v;
			const antes = valoresDe(esperado);
			esperado = CAMBIOS[nombre](esperado, args, elegido);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			if (args.nodo) {
				assert.deepEqual(modelo.valores(), antes, `${contexto}: girar no puede cambiar el orden`);
			}
			assert.deepEqual(modelo.orden.map(n => n.v), [...valoresDe(esperado)].sort((a, b) => a - b), contexto);
			assert.equal(modelo.tamano, modelo.orden.length, contexto);
			assert.deepEqual(modelo.ramas, [], contexto);
			revisarNodos(modelo.raiz, null, 0, contexto);
		} });
	}
});

test('un giro cambia tres enlaces, uno en cada paso, y solo el tercero recompone el árbol', () => {
	let giros = 0;
	for (let semilla = 1; semilla <= 60; semilla++) {
		const { modelo } = alAzar(rotaciones, 'clasico', { semilla: semilla + 100, operaciones: 40 });
		for (const { id } of [...modelo.orden]) {
			for (const sentido of ['derecha', 'izquierda']) {
				const sesion = new Sesion(rotaciones);
				sesion.modelo.restaurar(modelo.fotografiar());
				let anterior = enlacesDe(sesion.modelo);
				const cambios = [];
				espiar(sesion, () => {
					const ahora = enlacesDe(sesion.modelo);
					cambios.push([...ahora].filter(([enlace, a]) => anterior.get(enlace) !== a).length);
					anterior = ahora;
				});
				sesion.ejecutar('girar', { nodo: id, sentido });
				if (clavesDe(sesion)[0] === 'girar.no') {
					assert.deepEqual(cambios, [0]);
					continue;
				}
				giros++;
				assert.deepEqual(cambios, [0, 1, 1, 1, 0]);
				assert.deepEqual(sesion.traza.map(c => c.reglas[1].cumple), [true, false, false, true, true], 'mientras tanto hay nodos sin alcanzar');
				assert.ok(sesion.traza.at(-1).reglas.every(r => r.cumple));
				assert.equal(sesion.traza.at(-1).cuenta.enlaces, 3);
			}
		}
	}
	assert.ok(giros > 100, `solo ha habido ${giros} giros`);
});

test('nadie se mueve de su columna, y los enlaces dibujados son los que hay', () => {
	const sesion = sesionCon([70, 50, 80, 30, 60, 20, 40, 10]);
	const columnas = figura => sesion.modelo.orden.map(n => [figura.piezas.get(n.id).x, figura.piezas.get(`v${n.id}`).x]);
	const primera = columnas(sesion.traza.at(-1).figura);
	espiar(sesion, (clave, { figura }) => {
		assert.deepEqual(columnas(figura), primera, clave);
		primera.forEach(([nodo, valor]) => assert.equal(nodo, valor, 'cada nodo, debajo de su valor'));
		const reales = [...enlacesDe(sesion.modelo)].filter(([enlace, a]) => a && enlace !== 'raíz').sort();
		const dibujados = [...figura.piezas.values()].filter(p => p.tipo === 'arista').map(p => [p.id, p.a]).sort();
		assert.deepEqual(dibujados, reales, clave);
		assert.equal(figura.piezas.get('puntero:raíz').a, sesion.modelo.raiz.id, clave);
	});
	sesion.ejecutar('girar', { nodo: idDe(sesion, 50), sentido: 'derecha' });
	sesion.ejecutar('girar', { nodo: idDe(sesion, 70), sentido: 'derecha' });
	sesion.ejecutar('girar', { nodo: idDe(sesion, 30), sentido: 'izquierda' });
	sesion.ejecutar('girarDoble', { nodo: idDe(sesion, 30), sentido: 'izquierda' });
	sesion.ejecutar('subir', { nodo: idDe(sesion, 60) });
});

test('girar el que ha subido hacia el otro lado deshace el giro', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const { modelo } = alAzar(rotaciones, 'clasico', { semilla: semilla + 200, operaciones: 40 });
		const sesion = new Sesion(rotaciones);
		sesion.modelo.restaurar(modelo.fotografiar());
		for (const [sentido, contrario, sube] of [['derecha', 'izquierda', 'izq'], ['izquierda', 'derecha', 'der']]) {
			for (const { id, hijo } of sesion.modelo.orden.filter(n => n[sube]).map(n => ({ id: n.id, hijo: n[sube].id }))) {
				const antes = forma(sesion.modelo.raiz);
				sesion.ejecutar('girar', { nodo: id, sentido });
				assert.notDeepEqual(forma(sesion.modelo.raiz), antes);
				sesion.ejecutar('girar', { nodo: hijo, sentido: contrario });
				assert.deepEqual(forma(sesion.modelo.raiz), antes);
			}
		}
	}
});

test('subir hace un giro por nivel, y lo que se dice de la altura es verdad', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let antes = 0;
		let fondo = new Map();
		alAzar(rotaciones, 'clasico', { semilla: semilla + 300, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { raiz, orden } = sesion.modelo;
			const { clave, cuenta } = sesion.traza.at(-1);
			const ahora = altura(raiz);
			const final = /\.(masBajo|igual|masAlto)$/.exec(clave)?.[1];
			if (final) {
				assert.equal(final, ahora < antes ? 'masBajo' : ahora > antes ? 'masAlto' : 'igual', contexto);
			}
			if (nombre === 'subir') {
				assert.equal(raiz.id, args.nodo, contexto);
				assert.equal(cuenta.rotaciones || 0, fondo.get(args.nodo), `${contexto}: un giro por nivel`);
			}
			antes = ahora;
			fondo = new Map(orden.map(n => [n.id, profundidad(raiz, n.v)]));
		} });
	}
});

test('las ramas llevan sus letras en orden, y las preguntas dan por bueno lo que después pasa', () => {
	let codos = 0;
	for (let semilla = 1; semilla <= 40; semilla++) {
		const { modelo } = alAzar(rotaciones, 'clasico', { semilla: semilla + 400, operaciones: 40 });
		for (const { id } of [...modelo.orden]) {
			for (const [nombre, sentido] of [['girar', 'derecha'], ['girar', 'izquierda'], ['girarDoble', 'derecha'], ['girarDoble', 'izquierda']]) {
				const sesion = new Sesion(rotaciones);
				sesion.modelo.restaurar(modelo.fotografiar());
				espiar(sesion, (clave, { respuesta }) => {
					const { ramas, orden } = sesion.modelo;
					const letras = ramas.map(r => r.letra);
					assert.deepEqual(letras, [...letras].sort(), clave);
					ramas.slice(1).forEach((r, i) => assert.ok(ramas[i].raiz.v < r.raiz.v, `${clave}: ${ramas[i].letra} va antes que ${r.letra}`));
					const elegida = respuesta !== undefined && rotaciones.textos[clave].pregunta.opciones[respuesta];
					const sube = sentido === 'derecha' ? 'izq' : 'der';
					if (clave === 'girar.ver') {
						assert.equal(elegida, sube === 'izq' ? 'Su hijo izquierdo' : 'Su hijo derecho');
					}
					if (clave === 'girar.medio') {
						const rama = ramas.find(r => r.letra === 'B').raiz;
						assert.equal(orden.find(n => n.id === id)[sube], rama, 'la rama B ya cuelga del que baja');
						assert.equal(elegida, `Pasa a colgar a la ${sube === 'izq' ? 'izquierda' : 'derecha'} de {nodo}`);
					}
					if (clave.startsWith('doble.primero')) {
						assert.match(elegida, /^Girar \{hijo\}/);
						codos++;
					}
				});
				sesion.ejecutar(nombre, { nodo: id, sentido });
			}
		}
	}
	assert.ok(codos > 20, `solo ha habido ${codos} codos`);
});

test('un codo de tres no se arregla con un giro, pero sí con uno doble', () => {
	for (const [valores, sentido] of [[[30, 10, 20], 'derecha'], [[10, 30, 20], 'izquierda']]) {
		const simple = sesionCon(valores);
		simple.ejecutar('girar', { nodo: 'n1', sentido });
		assert.equal(altura(simple.modelo.raiz), 3);
		const doble = sesionCon(valores);
		doble.ejecutar('girarDoble', { nodo: 'n1', sentido });
		assert.deepEqual(forma(doble.modelo.raiz), [20, [10, null, null], [30, null, null]]);
		assert.equal(doble.traza.at(-1).cuenta.rotaciones, 2);
	}
});

test('sin el hijo o el nieto que hace falta, no se toca nada', () => {
	const sesion = sesionCon([20, 10, 30]);
	const antes = forma(sesion.modelo.raiz);
	for (const [nombre, args, clave] of [
		['girar', { nodo: 'n2', sentido: 'derecha' }, 'girar.no'], ['girar', { nodo: 'n3', sentido: 'izquierda' }, 'girar.no'],
		['girarDoble', { nodo: 'n1', sentido: 'derecha' }, 'doble.no'], ['girarDoble', { nodo: 'n2', sentido: 'izquierda' }, 'doble.no'],
		['subir', { nodo: 'n1' }, 'subir.yaEsta'], ['girar', { nodo: 'n9', sentido: 'derecha' }, 'noEsta']
	]) {
		sesion.ejecutar(nombre, args);
		assert.deepEqual(clavesDe(sesion), [clave]);
		assert.deepEqual(forma(sesion.modelo.raiz), antes);
	}
});
