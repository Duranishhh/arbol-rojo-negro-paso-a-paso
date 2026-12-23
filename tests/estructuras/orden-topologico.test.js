import test from 'node:test';
import assert from 'node:assert/strict';
import ordenTopologico from '../../sitio/app/estructuras/grafos/orden-topologico/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 18;
const GRAFOS = ['pasta', 'seis', 'cinco', 'circulo'];

// ---- Referencias ------------------------------------------------------------------

/** Las tareas a las que se llega siguiendo flechas, sin contar la de salida salvo que se vuelva a ella. */
function detrasDe(id, aristas) {
	const vistas = new Set();
	const cola = [id];
	while (cola.length > 0) {
		const v = cola.pop();
		for (const e of aristas.filter(x => x.de === v && !vistas.has(x.a))) {
			vistas.add(e.a);
			cola.push(e.a);
		}
	}
	return vistas;
}

/** Las que están en algún ciclo: siguiendo flechas se vuelve a ellas. */
const enCiclo = ({ vertices, aristas }) => vertices.map(v => v.id).filter(id => detrasDe(id, aristas).has(id));

/** ¿Cuántos órdenes hay? Prueba todas las formas y se detiene al encontrar dos. */
function cuantosOrdenes({ vertices, aristas }) {
	let hallados = 0;
	const probar = quedan => {
		if (quedan.length === 0) {
			hallados++;
			return;
		}
		for (const id of quedan) {
			if (hallados < 2 && !aristas.some(e => e.a === id && quedan.includes(e.de))) {
				probar(quedan.filter(x => x !== id));
			}
		}
	};
	probar(vertices.map(v => v.id));
	return hallados;
}

/** Kahn sin números: en cada vuelta se vuelve a mirar quién no espera a nadie. */
function ordenDirecto({ vertices, aristas }, turno) {
	const puestas = [];
	const disponibles = [];
	for (;;) {
		const libres = vertices.map(v => v.id).filter(id => !puestas.includes(id) && !disponibles.includes(id) && aristas.every(e => e.a !== id || puestas.includes(e.de)));
		libres.sort().forEach(id => (turno === 'pila' ? disponibles.unshift(id) : disponibles.push(id)));
		if (turno === 'letra') {
			disponibles.sort();
		}
		if (disponibles.length === 0) {
			return puestas;
		}
		puestas.push(disponibles.shift());
	}
}

/** El orden de salida de un recorrido en profundidad, leído al revés. */
function salidasAlReves({ vertices, aristas }, origen) {
	const vistas = new Set();
	const salidas = [];
	const entrar = id => {
		if (vistas.has(id)) {
			return;
		}
		vistas.add(id);
		aristas.filter(e => e.de === id).map(e => e.a).sort().forEach(entrar);
		salidas.push(id);
	};
	[origen, ...vertices.map(v => v.id)].forEach(entrar);
	return salidas.reverse();
}

// ---- Comprobaciones ---------------------------------------------------------------

function esUnOrden(modelo, contexto) {
	const { puestos, vertices, aristas } = modelo;
	assert.deepEqual([...puestos].sort(), vertices.map(v => v.id).sort(), `${contexto}: falta o sobra alguna tarea`);
	aristas.forEach(e => assert.ok(puestos.indexOf(e.de) < puestos.indexOf(e.a), `${contexto}: ${e.de} tenía que ir antes que ${e.a}`));
}

/** El ciclo que se cuenta tiene que existir flecha por flecha. */
function esUnCiclo(modelo, paso, contexto) {
	const ciclo = paso.datos.ciclo.texto.split(' → ');
	assert.ok(ciclo.length >= 3 && ciclo[0] === ciclo.at(-1), `${contexto}: ${ciclo}`);
	assert.equal(new Set(ciclo).size, ciclo.length - 1, `${contexto}: repite alguna tarea`);
	ciclo.slice(1).forEach((v, i) => assert.ok(modelo.aristas.some(e => e.de === ciclo[i] && e.a === v), `${contexto}: no hay flecha de ${ciclo[i]} a ${v}`));
}

/** Se llama tras cada operación: lo que las dos variantes prometen. */
function revisarFinal(modelo, traza, contexto) {
	const ultimo = traza.at(-1);
	const conCiclo = enCiclo(modelo).length > 0;
	assert.equal(ultimo.clave === 'ciclo', conCiclo, `${contexto}: ciclo mal detectado`);
	if (conCiclo) {
		assert.ok(!modelo.enFila, contexto);
		esUnCiclo(modelo, ultimo, contexto);
		return false;
	}
	esUnOrden(modelo, contexto);
	if (modelo.vertices.length > 1) {
		assert.equal(ultimo.clave, cuantosOrdenes(modelo) === 1 ? 'fin.unico' : 'fin.varios', `${contexto}: ¿es el único orden?`);
	}
	return true;
}

// ---- Pruebas ----------------------------------------------------------------------

test('Kahn da un orden válido, o encuentra un ciclo de verdad', () => {
	const vistos = { orden: 0, ciclo: 0 };
	for (const ejemplo of GRAFOS) {
		for (const turno of ['cola', 'pila', 'letra']) {
			for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
				alAzar(ordenTopologico, 'kahn', { semilla, parametros: { ejemplo, turno }, operaciones: 20, revisar({ modelo, traza }, contexto, nombre) {
					if (nombre !== 'ordenar' || modelo.vertices.length === 0) {
						return;
					}
					const bien = revisarFinal(modelo, traza, contexto);
					vistos[bien ? 'orden' : 'ciclo']++;
					assert.deepEqual(modelo.puestos.filter(Boolean), ordenDirecto(modelo, turno), `${contexto}: elige mal entre las disponibles`);
				} });
			}
		}
	}
	assert.ok(vistos.orden > 200 && vistos.ciclo > 60, JSON.stringify(vistos));
});

test('con un ciclo, Kahn deja sin puesto justo a las del ciclo y a las que van detrás', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(ordenTopologico, 'kahn', { semilla: semilla + 100, parametros: { ejemplo: semilla % 2 ? 'circulo' : 'pasta' }, operaciones: 40, revisar({ modelo, traza }, contexto, nombre) {
			const atasco = traza.find(c => c.clave === 'atasco' || c.clave === 'atasco.inicio');
			if (nombre !== 'ordenar' || !atasco) {
				return;
			}
			const culpables = enCiclo(modelo);
			const atascadas = new Set(culpables.flatMap(id => [id, ...detrasDe(id, modelo.aristas)]));
			assert.deepEqual(modelo.pendientes().map(v => v.id).sort(), [...atascadas].sort(), contexto);
			assert.equal(atasco.clave === 'atasco.inicio', atascadas.size === modelo.vertices.length, contexto);
		} });
	}
});

test('Kahn descuenta cada flecha una vez y dice bien quién queda libre', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(ordenTopologico, 'kahn', { semilla: semilla + 200, operaciones: 40, revisar({ modelo, traza }, contexto, nombre) {
			if (nombre !== 'ordenar') {
				return;
			}
			const puestas = [];
			const bajadas = new Set();
			for (const { clave, datos } of traza) {
				if (clave.startsWith('coloca')) {
					puestas.push(datos.v.texto);
					assert.equal(Number(datos.puesto.texto), puestas.length, contexto);
				}
				if (clave.startsWith('baja')) {
					const [v, w] = [datos.v.texto, datos.w.texto];
					bajadas.add(`${v}>${w}`);
					const faltan = modelo.aristas.filter(e => e.a === w && !puestas.includes(e.de)).length;
					assert.equal(clave, faltan === 0 ? 'baja.cero' : 'baja.sigue', `${contexto}: ${v} y ${w}`);
				}
			}
			assert.equal(traza.filter(c => c.clave.startsWith('baja')).length, bajadas.size, `${contexto}: alguna flecha se descuenta dos veces`);
			assert.equal(bajadas.size, modelo.aristas.filter(e => modelo.tienePuesto(e.de)).length, contexto);
		} });
	}
});

test('en profundidad sale el orden de salida al revés, o se encuentra un ciclo de verdad', () => {
	const vistos = { orden: 0, ciclo: 0 };
	for (const ejemplo of GRAFOS) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(ordenTopologico, 'profundidad', { semilla, parametros: { ejemplo }, operaciones: 40, revisar({ modelo, traza }, contexto, nombre, { origen } = {}) {
				if (nombre !== 'ordenar') {
					return;
				}
				const bien = revisarFinal(modelo, traza, contexto);
				vistos[bien ? 'orden' : 'ciclo']++;
				if (bien) {
					assert.deepEqual(modelo.puestos, salidasAlReves(modelo, origen), contexto);
					assert.deepEqual(modelo.aMedias, [], contexto);
				}
			} });
		}
	}
	assert.ok(vistos.orden > 150 && vistos.ciclo > 60, JSON.stringify(vistos));
});

test('se puede empezar por cualquier tarea, y los dos métodos sirven para la misma receta', () => {
	const profundidad = new Sesion(ordenTopologico, { variante: 'profundidad' });
	for (const { id } of [...profundidad.modelo.vertices]) {
		profundidad.ejecutar('ordenar', { origen: id });
		esUnOrden(profundidad.modelo, `desde ${id}`);
	}
	const ordenes = ['cola', 'pila', 'letra'].map(turno => {
		const sesion = new Sesion(ordenTopologico, { variante: 'kahn', parametros: { turno } });
		sesion.ejecutar('ordenar');
		esUnOrden(sesion.modelo, turno);
		return sesion.modelo.puestos.join();
	});
	assert.equal(new Set(ordenes).size, 3, 'cada forma de elegir tenía que dar un orden distinto');
});
