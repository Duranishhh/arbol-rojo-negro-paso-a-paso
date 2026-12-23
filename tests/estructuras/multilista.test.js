import test from 'node:test';
import assert from 'node:assert/strict';
import multilista from '../../sitio/app/estructuras/listas/multilista/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

const SEMILLAS = 20;
const MAXIMO = 6;

function hacer(variante, acciones) {
	const sesion = new Sesion(multilista, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { m: sesion.modelo, claves: sesion.traza.map(c => c.clave), cuenta: sesion.traza.at(-1).cuenta, traza: sesion.traza };
}

// ---- Los mismos registros en dos órdenes ---------------------------------------------
//
// La referencia es un arreglo en orden de llegada, que se ordena cada vez que hace falta.

const mayuscula = t => t[0].toUpperCase() + t.slice(1).toLowerCase();
const porNombre = a => [...a].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
const porEdad = a => a.map((x, i) => [x, i]).sort(([x, i], [y, j]) => x.edad - y.edad || i - j).map(([x]) => x);
const leer = (m, lista) => m.nodos(lista).map(n => ({ nombre: n.v, edad: n.edad.v }));

function aplicar(a, nombre, args) {
	const quien = args.nombre && mayuscula(args.nombre);
	const actual = a.find(x => x.nombre === quien);
	const otros = a.filter(x => x !== actual);
	switch (nombre) {
		case 'insertar': return actual || a.length >= MAXIMO ? a : [...a, { nombre: quien, edad: args.edad }];
		case 'eliminar': return otros;
		// Quien cambia de edad cuenta como recién llegado entre los de su nueva edad.
		case 'cambiarEdad': return actual && actual.edad !== args.edad ? [...otros, { nombre: quien, edad: args.edad }] : a;
		case 'vaciar': return [];
		default: return a;
	}
}

test('dos órdenes: cada lista es el mismo arreglo ordenado de otra manera', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperado = [];
		alAzar(multilista, 'dosOrdenes', { semilla, operaciones: 70, revisar({ modelo: m, traza }, contexto, nombre, args) {
			esperado = aplicar(esperado, nombre, args);
			assert.deepEqual(leer(m, 'nombre'), porNombre(esperado), contexto);
			assert.deepEqual(leer(m, 'edad'), porEdad(esperado), contexto);
			assert.equal(m.moviendo, null, contexto);
			assert.deepEqual(new Set(m.nodos('nombre')), new Set(m.nodos('edad')), `${contexto}: no son los mismos nodos`);
			if (nombre === 'listar' && esperado.length > 0) {
				const orden = args.orden === 'nombre' ? porNombre : porEdad;
				assert.equal(traza.at(-1).datos.nombres.texto, enumerar(orden(esperado).map(x => x.nombre)), contexto);
			}
		} });
	}
});

const personas = (...pares) => pares.map(([nombre, edad]) => ['insertar', { nombre, edad }]);
const CUATRO = personas(['Carla', 19], ['Ana', 34], ['Gema', 27], ['Diego', 52]);

test('dos órdenes: entrar en medio de las dos listas son cuatro enlaces, y salir, dos', () => {
	assert.equal(hacer('dosOrdenes', [...CUATRO, ...personas(['Elena', 23])]).cuenta.enlaces, 4);
	assert.equal(hacer('dosOrdenes', [...CUATRO, ['eliminar', { nombre: 'Carla' }]]).cuenta.enlaces, 2);
});

test('dos órdenes: cambiar la edad no toca la lista por nombre en ningún paso', () => {
	for (const nombre of ['Ana', 'Carla', 'Diego', 'Gema']) {
		for (const edad of [5, 20, 30, 40, 90]) {
			const { traza } = hacer('dosOrdenes', [...CUATRO, ['cambiarEdad', { nombre, edad }]]);
			traza.forEach(c => assert.match(c.descripcion, /^Por nombre: Ana \(\d+\), Carla \(\d+\), Diego \(\d+\), Gema \(\d+\)\./, `${nombre} a ${edad}`));
		}
	}
});

test('dos órdenes: a igual edad se respeta la llegada, y un nombre repetido no entra', () => {
	const { m } = hacer('dosOrdenes', personas(['Rosa', 30], ['Ana', 30], ['Leo', 30]));
	assert.deepEqual(m.nodos('edad').map(n => n.v), ['Rosa', 'Ana', 'Leo']);
	const { m: otra, claves } = hacer('dosOrdenes', personas(['Ana', 30], ['aNA', 8]));
	assert.equal(claves.at(-1), 'insertar.descarta');
	assert.deepEqual(leer(otra, 'edad'), [{ nombre: 'Ana', edad: 30 }]);
});

test('dos órdenes: mientras falta una de las dos listas, la regla está rota y se ve', () => {
	const { traza } = hacer('dosOrdenes', [...CUATRO, ...personas(['Elena', 23])]);
	assert.equal(traza.find(c => c.clave === 'insertar.falta').reglas[0].cumple, false);
	const { traza: otra } = hacer('dosOrdenes', [...CUATRO, ['eliminar', { nombre: 'Gema' }]]);
	assert.equal(otra.find(c => c.clave === 'eliminar.falta').reglas[0].cumple, false);
	assert.ok([...traza.at(-1).reglas, ...otra.at(-1).reglas].every(r => r.cumple));
});

// ---- Alumnos y asignaturas --------------------------------------------------------------
//
// La referencia es una tabla de notas de 4 × 4 con huecos.

const indice = id => Number(id.slice(2));
const enFila = (tabla, i) => tabla[i].map((nota, j) => [j, nota]).filter(([, nota]) => nota !== null);
const enColumna = (tabla, j) => tabla.map((fila, i) => [i, fila[j]]).filter(([, nota]) => nota !== null);

test('alumnos y asignaturas: las filas y las columnas son las de una tabla', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let tabla = Array.from({ length: 4 }, () => Array(4).fill(null));
		alAzar(multilista, 'cruzada', { semilla, operaciones: 70, revisar({ modelo: m, traza }, contexto, nombre, args) {
			const [i, j] = [args.alumno && indice(args.alumno), args.asignatura && indice(args.asignatura)];
			if (nombre === 'apuntar') { tabla[i][j] = args.nota; }
			if (nombre === 'borrar') { tabla[i][j] = null; }
			if (nombre === 'vaciar') { tabla = tabla.map(fila => fila.map(() => null)); }
			for (let k = 0; k < 4; k++) {
				assert.deepEqual(m.lista(m.alumno[k], 'der').map(n => [n.asignatura, n.v]), enFila(tabla, k), `${contexto}: fila ${k}`);
				assert.deepEqual(m.lista(m.asignatura[k], 'aba').map(n => [n.alumno, n.v]), enColumna(tabla, k), `${contexto}: columna ${k}`);
			}
			assert.equal(m.matriculas.length, tabla.flat().filter(x => x !== null).length, contexto);
			const esperados = nombre === 'verAlumno' ? enFila(tabla, i).map(([k]) => m.asignatura[k].v) : nombre === 'verAsignatura' ? enColumna(tabla, j).map(([k]) => m.alumno[k].v) : null;
			if (esperados?.length) {
				assert.equal(traza.at(-1).datos.nombres.texto, enumerar(esperados), contexto);
				assert.equal(traza.at(-1).cuenta.visitas, esperados.length, `${contexto}: ha mirado nodos de más`);
			}
		} });
	}
});

test('alumnos y asignaturas: volver a apuntar cambia la nota sin crear nodos ni tocar enlaces', () => {
	const primera = ['apuntar', { alumno: 'al1', asignatura: 'as2', nota: 4 }];
	const { m, claves, cuenta } = hacer('cruzada', [primera, ['apuntar', { alumno: 'al1', asignatura: 'as2', nota: 9 }]]);
	assert.equal(claves.at(-1), 'apuntar.yaEstaba');
	assert.deepEqual(m.matriculas.map(n => n.v), [9]);
	assert.equal(cuenta.enlaces, undefined);
	assert.equal(cuenta.reservas, undefined);
});

test('alumnos y asignaturas: entrar entre cuatro vecinos cambia cuatro enlaces, y salir, dos', () => {
	const vecinos = [[1, 0], [1, 3], [0, 2], [3, 2]].map(([i, j]) => ['apuntar', { alumno: `al${i}`, asignatura: `as${j}`, nota: 5 }]);
	const centro = { alumno: 'al1', asignatura: 'as2' };
	const dentro = [...vecinos, ['apuntar', { ...centro, nota: 7 }]];
	assert.equal(hacer('cruzada', dentro).cuenta.enlaces, 4);
	assert.equal(hacer('cruzada', [...dentro, ['borrar', centro]]).cuenta.enlaces, 2);
});

test('alumnos y asignaturas: al borrar lo que no está no se habla de ponerlo en su sitio', () => {
	const uno = ['apuntar', { alumno: 'al1', asignatura: 'as1', nota: 5 }];
	const borrar = asignatura => ['borrar', { alumno: 'al1', asignatura }];
	const claves = acciones => hacer('cruzada', acciones).claves.slice(-2);
	assert.deepEqual(claves([borrar('as1')]), ['borrar.vacia', 'borrar.noEsta']);
	assert.deepEqual(claves([uno, borrar('as0')]), ['borrar.para', 'borrar.noEsta']);
	assert.deepEqual(claves([uno, borrar('as2')]), ['borrar.seAcaba', 'borrar.noEsta']);
	assert.equal(claves([uno, uno]).at(-1), 'apuntar.igual');
});

test('dos órdenes: quien cambia de edad entra detrás de los que ya la tenían', () => {
	const { m, claves } = hacer('dosOrdenes', [...CUATRO, ['cambiarEdad', { nombre: 'Carla', edad: 27 }]]);
	assert.ok(claves.includes('edad.igual'));
	assert.deepEqual(m.nodos('edad').map(n => n.v), ['Gema', 'Carla', 'Ana', 'Diego']);
});
