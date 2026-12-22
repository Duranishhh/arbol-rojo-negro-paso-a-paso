import test from 'node:test';
import assert from 'node:assert/strict';
import arreglo from '../../sitio/app/estructuras/arreglos/arreglo/index.js';
import { Arreglo, ArregloEnMemoria, esGuardado } from '../../sitio/app/estructuras/arreglos/arreglo/modelo.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

/** Lo que debería pasar, hecho con un arreglo normal. Devuelve los movimientos. */
const REFERENCIA = {
	insertarFinal: (r, cabe, { valor }) => { cabe && r.push(valor); return 0; },
	insertarEn(r, cabe, { valor, posicion }) {
		if (!cabe || posicion > r.length) { return 0; }
		r.splice(posicion, 0, valor);
		return r.length - 1 - posicion;
	},
	eliminarEn(r, _, { posicion }) {
		if (posicion >= r.length) { return 0; }
		r.splice(posicion, 1);
		return r.length - posicion;
	},
	eliminarRapido(r, _, { posicion }) {
		if (posicion >= r.length) { return 0; }
		const ultimo = r.pop();
		if (posicion === r.length) { return 0; }
		r[posicion] = ultimo;
		return 1;
	},
	escribir(r, _, { valor, posicion }) { if (posicion < r.length) { r[posicion] = valor; } return 0; },
	vaciar(r) { r.length = 0; return 0; }
};

test('guarda lo mismo que un arreglo normal y mueve justo lo necesario', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = [];
		alAzar(arreglo, 'sin-orden', { semilla, operaciones: 80, revisar({ modelo, traza }, contexto, nombre, args) {
			const cabe = esperado.length < modelo.capacidad;
			const movidos = REFERENCIA[nombre]?.(esperado, cabe, args) ?? 0;
			assert.deepEqual(modelo.valores(), esperado, contexto);
			assert.equal(traza.at(-1).cuenta.movimientos ?? 0, movidos, `${contexto}: movimientos`);
			assert.equal(modelo.aparte, null, `${contexto}: queda algo fuera de la fila`);
			assert.ok(modelo.casillas.slice(modelo.tamano).every(d => !esGuardado(d)), `${contexto}: hay valores fuera del tamaño`);
		} });
	}
});

test('las dos búsquedas dicen la verdad y encuentran el primero', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(arreglo, 'sin-orden', { semilla, operaciones: 80, revisar({ modelo, traza }, contexto, nombre, args) {
			if (!nombre.startsWith('buscar') || modelo.tamano === 0) {
				return;
			}
			const donde = modelo.valores().indexOf(args.valor);
			const { clave, datos, cuenta } = traza.at(-1);
			const conCentinela = clave.startsWith('centinela');
			assert.equal(clave.endsWith('.si'), donde >= 0, contexto);
			assert.equal(cuenta.comparaciones, donde < 0 ? modelo.tamano + (conCentinela ? 1 : 0) : donde + 1, contexto);
			// Con centinela solo se pregunta por el final una vez.
			assert.equal(cuenta.finales, conCentinela ? 1 : donde < 0 ? modelo.tamano + 1 : donde + 1, contexto);
			if (donde >= 0) {
				assert.equal(datos.posicion.texto, String(donde), contexto);
			}
		} });
	}
});

test('ningún valor se pierde a mitad de una operación', () => {
	for (let n = 1; n <= 7; n++) {
		for (let posicion = 0; posicion <= n; posicion++) {
			for (const operacion of ['insertarEn', 'eliminarEn', 'eliminarRapido']) {
				if (operacion !== 'insertarEn' && posicion === n) {
					continue;
				}
				const m = new Arreglo();
				m.crear({ capacidad: 8 });
				Array.from({ length: n }, (_, i) => m.insertarFinal({ valor: i }));
				const sigue = Array.from({ length: n }, (_, i) => i).filter(v => operacion === 'insertarEn' || v !== posicion);
				m.grabador = { pasos: 0, alPaso(clave) {
					const vivos = m.casillas.filter(esGuardado).map(d => d.v).filter(v => v !== 99);
					assert.deepEqual([...vivos].sort(), sigue, `${operacion} en ${posicion} de ${n}, ${clave}`);
				} };
				m[operacion]({ valor: 99, posicion });
			}
		}
	}
});

test('lo que no se puede hacer no cambia nada', () => {
	const m = new Arreglo();
	m.crear({ capacidad: 4 });
	[1, 2, 3].forEach(valor => m.insertarFinal({ valor }));
	const intentos = [['insertarEn', { valor: 9, posicion: 4 }], ['eliminarEn', { posicion: 3 }], ['eliminarRapido', { posicion: 4 }], ['leer', { posicion: 3 }], ['escribir', { valor: 9, posicion: 50 }]];
	for (const [nombre, args] of intentos) {
		m[nombre](args);
		assert.deepEqual(m.valores(), [1, 2, 3], nombre);
	}
	m.insertarFinal({ valor: 4 });
	m.insertarEn({ valor: 5, posicion: 0 });
	assert.deepEqual(m.valores(), [1, 2, 3, 4]);
});

test('una copia vieja no se encuentra, aunque siga en su casilla', () => {
	const m = new Arreglo();
	m.crear({ capacidad: 5 });
	[4, 8, 15].forEach(valor => m.insertarFinal({ valor }));
	m.eliminarEn({ posicion: 2 });
	assert.equal(m.casillas[2].v, 15);
	assert.equal(pasosDe(m, 'buscar', { valor: 15 }).at(-1).clave, 'buscar.soloCopia');
	assert.equal(pasosDe(m, 'buscar', { valor: 16 }).at(-1).clave, 'buscar.no');
	assert.equal(pasosDe(m, 'buscarCentinela', { valor: 15 }).at(-1).clave, 'centinela.no');
	assert.deepEqual(m.valores(), [4, 8]);
});

/** Los pasos de una operación, con las casillas tal y como están en cada uno. */
function pasosDe(m, operacion, args) {
	const pasos = [];
	m.grabador = { pasos: 0, alPaso: (clave, datos) => pasos.push({ clave, datos, casillas: m.casillas.map(d => d && { ...d }) }) };
	m[operacion](args);
	m.grabador = null;
	return pasos;
}

test('cada movimiento copia el valor que dice, donde dice y encima de lo que dice', () => {
	for (let n = 1; n <= 7; n++) {
		for (let posicion = 0; posicion < n; posicion++) {
			for (const operacion of ['insertarEn', 'eliminarEn', 'eliminarRapido']) {
				const m = new Arreglo();
				m.crear({ capacidad: 8 });
				Array.from({ length: n }, (_, i) => m.insertarFinal({ valor: -10 * (i + 1) }));
				const pasos = pasosDe(m, operacion, { valor: 99, posicion });
				const donde = `${operacion} en ${posicion} de ${n}`;
				pasos.forEach(({ clave, datos, casillas }, i) => {
					if (datos.a === undefined) {
						return;
					}
					const antes = pasos[i - 1].casillas;
					const movido = datos.dato ?? datos.ultimo;
					assert.equal(casillas[datos.a].id, movido.id, `${donde}, ${clave}: no es ese valor`);
					assert.ok(!esGuardado(antes[datos.a]), `${donde}, ${clave}: pisa un valor que aún hacía falta`);
					assert.equal(datos.pisado ?? antes[datos.a]?.v, antes[datos.a]?.v, `${donde}, ${clave}: dice que pisa otra cosa`);
				});
			}
		}
	}
});

test('si detrás solo queda uno, las dos formas de eliminar hacen lo mismo', () => {
	const [despacio, rapido] = ['eliminarEn', 'eliminarRapido'].map(operacion => {
		const m = new Arreglo();
		m.crear({ capacidad: 5 });
		[4, 8, 15].forEach(valor => m.insertarFinal({ valor }));
		return { m, claves: pasosDe(m, operacion, { posicion: 1 }).map(p => p.clave) };
	});
	assert.deepEqual(despacio.m.valores(), [4, 15]);
	assert.deepEqual(rapido.m.valores(), [4, 15]);
	assert.deepEqual(despacio.claves, rapido.claves);
});

/** La memoria byte a byte: de quién es cada dirección. */
function repartir({ base, bytes, capacidad }) {
	const duenos = new Map();
	let direccion = base;
	for (let i = 0; i < capacidad; i++) {
		for (let b = 0; b < bytes; b++) {
			duenos.set(direccion++, i);
		}
	}
	return duenos;
}

test('cada dirección calculada es el primer byte de su posición', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let esperado = null;
		alAzar(arreglo, 'direcciones', { semilla, operaciones: 40, revisar({ modelo, traza }, contexto, nombre, args) {
			// El contenido inicial se toma antes de que lo cambie nada.
			esperado ??= inicial(modelo);
			const duenos = repartir(modelo);
			const { clave, datos, cuenta } = traza.at(-1);
			if (nombre === 'recorrer') {
				assert.equal(cuenta.accesos, modelo.capacidad, contexto);
				return;
			}
			const direccion = Number(datos.direccion.texto);
			if (args.posicion >= modelo.capacidad) {
				assert.equal(clave, 'memoria.fuera', contexto);
				assert.ok(!duenos.has(direccion), `${contexto}: esa dirección sí es del arreglo`);
				assert.equal(Number(datos.fin.texto), Math.max(...duenos.keys()), contexto);
				assert.equal(cuenta.accesos, undefined, contexto);
			}
			else {
				assert.equal(duenos.get(direccion), args.posicion, contexto);
				assert.notEqual(duenos.get(direccion - 1), args.posicion, contexto);
				if (nombre === 'escribir') {
					esperado[args.posicion] = args.valor;
				}
				else {
					assert.equal(datos.valor.texto, String(esperado[args.posicion]), contexto);
				}
			}
			assert.deepEqual(modelo.casillas.map(d => d.v), esperado, contexto);
			revisarPregunta(traza, modelo, args.posicion, contexto);
		} });
	}
});

function inicial({ capacidad, bytes, base }) {
	const m = new ArregloEnMemoria();
	m.crear({ capacidad, bytes, base });
	return m.casillas.map(d => d.v);
}

function revisarPregunta(traza, modelo, posicion, contexto) {
	const salto = traza.find(c => c.clave === 'memoria.salto');
	if (!salto) {
		assert.equal(posicion, 0, contexto);
		return;
	}
	const opciones = ['a', 'b', 'c'].map(k => Number(salto.datos[k].texto));
	assert.equal(new Set(opciones).size, 3, `${contexto}: hay opciones repetidas`);
	assert.equal(modelo.base + opciones[salto.respuesta.correcta], modelo.direccion(posicion), contexto);
}
