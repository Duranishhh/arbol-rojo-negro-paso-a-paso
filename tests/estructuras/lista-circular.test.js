import test from 'node:test';
import assert from 'node:assert/strict';
import circular from '../../sitio/app/estructuras/listas/lista-circular/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

const VARIANTES = Object.keys(circular.variantes);
const MAXIMO = 12;

// ---- Referencia: un arreglo corriente, donde girar es cortar y pegar ---------------

const cortar = (a, k) => [...a.slice(k), ...a.slice(0, k)];

/** Josefo contando con los dedos: orden en que salen y quién queda. */
function josefo(personas, salto) {
	const corro = [...personas];
	const salen = [];
	let i = 0;
	while (corro.length > 1) {
		i = (i + salto - 1) % corro.length;
		salen.push(...corro.splice(i, 1));
	}
	return { salen, queda: corro[0] };
}

function aplicar(a, nombre, args) {
	const n = a.length;
	switch (nombre) {
		case 'insertarInicio': return n < MAXIMO ? [args.valor, ...a] : a;
		case 'insertarFinal': return n < MAXIMO ? [...a, args.valor] : a;
		case 'eliminar': return a.includes(args.valor) ? a.toSpliced(a.indexOf(args.valor), 1) : a;
		case 'eliminarInicio': return a.slice(1);
		case 'eliminarFinal': return a.slice(0, -1);
		case 'girar': return n < 2 ? a : cortar(a, args.sentido === 'atras' ? (n - args.veces % n) % n : args.veces % n);
		case 'josefo': return n < 2 ? a : [josefo(a, args.salto).queda];
		case 'vaciar': return [];
		default: return a;
	}
}

// ---- Ayudas ------------------------------------------------------------------------

const valores = m => m.nodos.map(n => n.v);

/** Da exactamente una vuelta por un campo y comprueba que se cierra. */
function anillo(m, campo) {
	const inicio = m.centinela || (campo === 'sig' ? m.primero : m.ultimo);
	if (!inicio) {
		return [];
	}
	const total = m.tamano + (m.centinela ? 1 : 0);
	const vistos = [];
	let n = inicio;
	for (let i = 0; i < total; i++) {
		assert.ok(n, 'hay un enlace nulo dentro del anillo');
		vistos.push(n);
		n = n[campo];
	}
	assert.equal(n, inicio, 'el anillo no se cierra tras visitar a todos');
	assert.equal(new Set(vistos).size, total, 'algún nodo se repite antes de cerrar la vuelta');
	return vistos.filter(x => x !== m.centinela).map(x => x.v);
}

function hacer(variante, acciones) {
	const sesion = new Sesion(circular, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave), cuenta: sesion.traza.at(-1).cuenta };
}

const llenar = (...lista) => lista.map(valor => ['insertarFinal', { valor }]);

// ---- Pruebas -----------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: hace lo mismo que un arreglo y el anillo siempre se cierra`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let esperado = [];
			alAzar(circular, variante, { semilla, operaciones: 60, revisar({ modelo: m }, contexto, nombre, args) {
				esperado = aplicar(esperado, nombre, args);
				assert.deepEqual(valores(m), esperado, contexto);
				assert.equal(m.tamano, esperado.length, contexto);
				assert.deepEqual(anillo(m, 'sig'), esperado, contexto);
				if (variante !== 'simple') {
					assert.deepEqual(anillo(m, 'ant'), esperado.toReversed(), contexto);
				}
				assert.equal(m.suelto, null, contexto);
				assert.equal(m.circulo.length, esperado.length + (m.centinela ? 1 : 0), contexto);
			} });
		}
	});
}

test('un solo nodo se señala a sí mismo, y sin él no queda puntero', () => {
	for (const variante of ['simple', 'doble']) {
		const { m } = hacer(variante, llenar(5));
		assert.equal(m.primero.sig, m.primero);
		assert.equal(m.ultimo, m.primero);
		for (const quitar of [['eliminarInicio'], ['eliminarFinal'], ['eliminar', { valor: 5 }]]) {
			const { m: vacia, claves } = hacer(variante, [...llenar(5), quitar]);
			assert.equal(vacia.primero, null);
			assert.ok(claves.includes('eliminar.unico'));
		}
	}
});

test('al inicio y al final se cambian los mismos enlaces; solo difiere el puntero', () => {
	for (const variante of ['simple', 'doble']) {
		const inicio = hacer(variante, [...llenar(1, 2, 3), ['insertarInicio', { valor: 9 }]]);
		const final = hacer(variante, [...llenar(1, 2, 3), ['insertarFinal', { valor: 9 }]]);
		assert.equal(inicio.cuenta.enlaces, variante === 'simple' ? 2 : 4);
		assert.equal(final.cuenta.enlaces, inicio.cuenta.enlaces);
		assert.deepEqual(valores(inicio.m), cortar(valores(final.m), 3), 'es el mismo anillo leído desde otro sitio');
	}
});

test('quitar el último cuesta una vuelta en la simple y nada en la doble', () => {
	const lista = Array.from({ length: 10 }, (_, i) => i);
	assert.equal(hacer('simple', [...llenar(...lista), ['eliminarFinal']]).cuenta.visitas, 9);
	assert.equal(hacer('doble', [...llenar(...lista), ['eliminarFinal']]).cuenta.visitas, undefined);
});

test('girar no cambia ningún enlace ni mueve a nadie en el dibujo', () => {
	for (const variante of ['simple', 'doble']) {
		const sesion = new Sesion(circular, { variante });
		sesion.ejecutarVarias(llenar(1, 2, 3, 4, 5), Infinity);
		const foto = () => sesion.modelo.circulo.map(n => [n.id, n.sig.id]);
		const sitios = () => [...sesion.cuadro.figura.piezas.values()].filter(p => p.tipo === 'nodo').map(p => [p.id, p.x, p.y]);
		const [enlaces, donde] = [foto(), sitios()];
		sesion.ejecutar('girar', { veces: 3, sentido: 'adelante' });
		sesion.irAlFinal();
		assert.deepEqual(foto(), enlaces);
		assert.deepEqual(sitios(), donde);
		assert.equal(sesion.cuadro.cuenta.enlaces, undefined);
	}
});

test('Josefo: los casos conocidos y todos los tamaños contra la cuenta a mano', () => {
	assert.deepEqual(josefo([1, 2, 3, 4, 5, 6, 7], 2), { salen: [2, 4, 6, 1, 5, 3], queda: 7 });
	assert.equal(josefo(Array.from({ length: 41 }, (_, i) => i + 1), 3).queda, 31, 'el caso histórico que cita la guía');
	for (const variante of ['simple', 'doble']) {
		for (let n = 2; n <= MAXIMO; n++) {
			for (let salto = 1; salto <= 9; salto++) {
				const personas = Array.from({ length: n }, (_, i) => i + 1);
				const { m, sesion } = hacer(variante, [...llenar(...personas), ['josefo', { salto }]]);
				const { salen, queda } = josefo(personas, salto);
				const fin = sesion.traza.at(-1);
				assert.deepEqual(valores(m), [queda], `${variante}, ${n} personas, salto ${salto}`);
				assert.equal(fin.datos.salidos.texto, enumerar(salen), `${variante}, ${n} personas, salto ${salto}`);
				assert.equal(m.primero.sig, m.primero);
				sesion.traza.filter(c => c.respuesta !== undefined).forEach(c => {
					const { correcta, opciones } = c.respuesta;
					assert.equal(new Set(opciones).size, opciones.length);
					assert.equal(c.datos[opciones[correcta].slice(1, -1)].texto, c.datos.quien.texto);
				});
			}
		}
	}
});

test('Josefo: el puntero solo se muda cuando sale quien lo tenía, y contando hasta uno no se pregunta', () => {
	const ocho = llenar(1, 2, 3, 4, 5, 6, 7, 8);
	const { claves } = hacer('doble', [...ocho, ['josefo', { salto: 3 }]]);
	assert.equal(claves.filter(c => c === 'josefo.mudaPuntero').length, 3, 'salen el 1, el 2 y el 4 cuando eran el primero');
	const deUnoEnUno = hacer('simple', [...ocho, ['josefo', { salto: 1 }]]);
	assert.ok(deUnoEnUno.sesion.traza.every(c => c.respuesta === undefined));
});

test('vaciar una lista vacía no dice que se suelte ningún anillo', () => {
	for (const variante of VARIANTES) {
		assert.deepEqual(hacer(variante, [['vaciar']]).claves, [variante === 'centinela' ? 'centinela.vacia' : 'vacia']);
	}
});

test('el dibujo no adelanta quién es el primero antes de preguntarlo', () => {
	const sesion = new Sesion(circular, { variante: 'simple' });
	sesion.ejecutarVarias(llenar(1, 2, 3), Infinity);
	sesion.ejecutar('insertarInicio', { valor: 9 });
	const rotulado = clave => {
		sesion.irA(sesion.traza.findIndex(c => c.clave === clave) + 1);
		return sesion.cuadro.figura.piezas.has('otro');
	};
	assert.equal(rotulado('insertar.cierra'), false);
	assert.equal(rotulado('insertar.noMueve'), true);
});

test('recorrer se para justo al volver, y esperar un nulo da vueltas de más', () => {
	const cinco = llenar(1, 2, 3, 4, 5);
	assert.equal(hacer('simple', [...cinco, ['recorrer', { parada: 'vuelta' }]]).cuenta.visitas, 5);
	assert.equal(hacer('simple', [...llenar(8), ['recorrer', { parada: 'vuelta' }]]).cuenta.visitas, 1);
	assert.ok(hacer('simple', [...cinco, ['recorrer', { parada: 'nulo' }]]).cuenta.visitas > 5);
	const atras = hacer('doble', [...cinco, ['recorrer', { sentido: 'atras' }]]).sesion.traza.at(-1);
	assert.equal(atras.datos.valores.texto, '5, 4, 3, 2 y 1');
});

test('con centinela la inserción y el borrado son siempre el mismo guion', () => {
	const guion = acciones => hacer('centinela', acciones).claves;
	const enVacia = guion(llenar(1));
	assert.deepEqual(guion(llenar(1, 2, 3)), enVacia);
	assert.deepEqual(guion([...llenar(1, 2), ['insertarInicio', { valor: 0 }]]), enVacia);
	assert.deepEqual(guion([...llenar(1), ['eliminarFinal']]), guion([...llenar(1, 2, 3), ['eliminarInicio']]));
	const { m } = hacer('centinela', [...llenar(4, 6), ['buscar', { valor: 99 }]]);
	assert.equal(m.clave, null, 'el valor buscado no se queda en el centinela');
	assert.deepEqual(valores(m), [4, 6]);
});
