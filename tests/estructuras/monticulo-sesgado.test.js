import test from 'node:test';
import assert from 'node:assert/strict';
import sesgado from '../../sitio/app/estructuras/monticulos/monticulo-sesgado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const CAPACIDAD = 15;

// Referencia: la fusión recursiva de los libros, sobre árboles [valor, izquierdo, derecho]
// que nunca se modifican.
function fusion(a, b, contar = () => {}) {
	if (!a || !b) {
		return a || b;
	}
	contar();
	const [[v, izq, der], mayor] = a[0] <= b[0] ? [a, b] : [b, a];
	return [v, fusion(der, mayor, contar), izq];
}

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const tamano = a => (a ? 1 + tamano(a[1]) + tamano(a[2]) : 0);
const largoDerecho = a => (a ? 1 + largoDerecho(a[2]) : 0);
const solo = v => [v, null, null];
const comparaciones = traza => traza.filter(p => /^fusion\.(menor|empate)/.test(p.clave)).length;

/** Lo que tendría que quedar tras una operación y cuántas comparaciones cuesta. */
function siguiente(arbol, nombre, args) {
	let hechas = 0;
	const unir = (a, b) => fusion(a, b, () => hechas++);
	if (nombre === 'insertar' && tamano(arbol) < CAPACIDAD) {
		arbol = unir(arbol, solo(args.valor));
	}
	if (nombre === 'fusionar' && tamano(arbol) + args.valores.length <= CAPACIDAD) {
		arbol = unir(arbol, args.valores.reduce((a, v) => fusion(a, solo(v)), null));
	}
	if (nombre === 'extraer' && arbol) {
		arbol = unir(arbol[1], arbol[2]);
	}
	return { arbol: nombre === 'vaciar' ? null : arbol, hechas };
}

test('tiene la forma exacta de la fusión de los libros, con las mismas comparaciones', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let arbol = null;
		alAzar(sesgado, 'clasico', {
			semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, args) {
				const esperado = siguiente(arbol, nombre, args);
				if (nombre === 'insertar') {
					assert.ok(comparaciones(traza) <= largoDerecho(arbol), `${contexto}: insertar solo baja por el camino derecho`);
				}
				arbol = esperado.arbol;
				assert.deepEqual(forma(modelo.raiz), arbol, contexto);
				assert.equal(comparaciones(traza), esperado.hechas, contexto);
			}
		});
	}
});

test('siempre sale el menor y no se pierde ninguno', () => {
	for (let semilla = 30; semilla <= 50; semilla++) {
		let dentro = [];
		alAzar(sesgado, 'clasico', {
			semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, args) {
				if (nombre === 'insertar' && dentro.length < CAPACIDAD) { dentro.push(args.valor); }
				if (nombre === 'fusionar' && dentro.length + args.valores.length <= CAPACIDAD) { dentro.push(...args.valores); }
				if (nombre === 'vaciar') { dentro = []; }
				dentro.sort((a, b) => a - b);
				if (nombre === 'extraer' && dentro.length > 0) {
					assert.equal(traza[0].datos.raiz.texto.replace('−', '-'), String(dentro.shift()), contexto);
				}
				assert.deepEqual(modelo.valores().sort((a, b) => a - b), dentro, contexto);
			}
		});
	}
});

test('el coste repartido entre todas las inserciones es logarítmico', () => {
	// Sin cambiar los hijos de lado, los valores crecientes harían un camino derecho
	// cada vez más largo: 0 + 1 + 2 + … + 14 = 105 comparaciones.
	const sesion = new Sesion(sesgado, { variante: 'clasico' });
	let total = 0;
	for (let valor = 1; valor <= CAPACIDAD; valor++) {
		sesion.ejecutar('insertar', { valor });
		total += comparaciones(sesion.traza);
	}
	assert.equal(sesion.modelo.tamano, CAPACIDAD);
	assert.ok(total <= CAPACIDAD * Math.log2(CAPACIDAD), `${total} comparaciones`);
});

test('una operación suelta recorre, como mucho, alrededor de la mitad de los nodos', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		alAzar(sesgado, 'clasico', {
			semilla, operaciones: 60, revisar({ modelo, traza }, contexto) {
				assert.ok(comparaciones(traza) <= modelo.tamano / 2 + 1, contexto);
			}
		});
	}
});

test('no se pregunta por el trozo final si dos respuestas serían la misma', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		alAzar(sesgado, 'clasico', {
			semilla, operaciones: 60, revisar({ modelo, traza }, contexto) {
				const final = traza.find(p => p.clave === 'fusion.resto');
				if (final) {
					const resto = modelo.nodos().find(n => n.id === final.datos.resto.id);
					assert.equal(final.respuesta !== null && final.respuesta !== undefined, Boolean(resto.izq), contexto);
				}
			}
		});
	}
});
