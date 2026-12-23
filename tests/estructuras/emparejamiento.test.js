import test from 'node:test';
import assert from 'node:assert/strict';
import emparejamiento from '../../sitio/app/estructuras/grafos/emparejamiento/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const SEMILLAS = 30;
const VARIANTES = ['uno', 'fases'];

const deLado = (m, lado) => m.vertices.filter(v => v.lado === lado).map(v => v.id);

/** Referencia: probar todos los repartos, persona a persona, sin caminos de ningún tipo. */
function mejorReparto(m) {
	const personas = deLado(m, 'persona');
	const probar = (i, cogidas) => {
		if (i === personas.length) {
			return 0;
		}
		let mejor = probar(i + 1, cogidas);
		for (const e of m.aristas) {
			if (e.de === personas[i] && !cogidas.includes(e.a)) {
				mejor = Math.max(mejor, 1 + probar(i + 1, [...cogidas, e.a]));
			}
		}
		return mejor;
	};
	return probar(0, []);
}

/** Referencia: se alargan todos los caminos que alternan sin repetir a nadie, hasta dar con una tarea libre. */
function caminoMasCorto(m, parejas) {
	const quienHace = Object.fromEntries(parejas.map(([p, t]) => [t, p]));
	const colocadas = parejas.map(([p]) => p);
	let caminos = deLado(m, 'persona').filter(p => !colocadas.includes(p)).map(p => [p]);
	for (let largo = 1; caminos.length > 0; largo += 2) {
		const alargados = caminos.flatMap(c => sabe(m, c.at(-1)).filter(t => !c.includes(t)).map(t => [...c, t]));
		if (alargados.some(c => !quienHace[c.at(-1)])) {
			return largo;
		}
		caminos = alargados.map(c => [...c, quienHace[c.at(-1)]]);
	}
	return null;
}

/** Las parejas, sacadas de lo que se ve en el dibujo: las aristas marcadas. */
function parejasDelDibujo(cuadro) {
	return [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'arista' && p.clave === p.id && p.estado === 'solucion' && !/^(tira|capa)\./.test(p.id)).map(p => [p.de, p.a]);
}

function sinRepetir(parejas, contexto) {
	const todos = parejas.flat();
	assert.equal(new Set(todos).size, todos.length, `${contexto}: alguien está en dos parejas`);
}

const claves = sesion => sesion.traza.map(c => c.clave);
const texto = (cuadro, dato) => cuadro.datos[dato].texto;
const nombres = frase => frase.split(/, | y /).filter(Boolean);
const sabe = (m, persona) => m.aristas.filter(e => e.de === persona).map(e => e.a);

function sesionCon(variante, ejemplo, ...acciones) {
	const sesion = new Sesion(emparejamiento, { variante, parametros: { ejemplo } });
	acciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

for (const variante of VARIANTES) {
	test(`${variante}: forma tantas parejas como el mejor reparto posible`, () => {
		let comprobados = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(emparejamiento, variante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
				if (sinEfecto(sesion)) {
					return;
				}
				const m = sesion.modelo;
				const parejas = parejasDelDibujo(sesion.traza.at(-1));
				sinRepetir(parejas, contexto);
				parejas.forEach(([p, t]) => assert.ok(sabe(m, p).includes(t), `${contexto}: ${p} no sabe hacer ${t}`));
				assert.equal(parejas.length, m.cuantas(), contexto);
				if (nombre === 'emparejar') {
					comprobados++;
					assert.equal(parejas.length, mejorReparto(m), contexto);
				}
			} });
		}
		assert.ok(comprobados > 100, `solo se han comprobado ${comprobados}`);
	});

	test(`${variante}: cada camino suma una pareja y nadie pierde la suya`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(emparejamiento, variante, { semilla, operaciones: 25, revisar(sesion, contexto, nombre) {
				if (nombre !== 'emparejar') {
					return;
				}
				let antes = [];
				sesion.traza.forEach((cuadro, i) => {
					const ahora = parejasDelDibujo(cuadro);
					sinRepetir(ahora, `${contexto}, paso ${i + 1}`);
					antes.flat().forEach(v => assert.ok(ahora.flat().includes(v), `${contexto}, paso ${i + 1}: ${v} se queda sin pareja`));
					if (cuadro.clave === 'voltear') {
						assert.equal(ahora.length, antes.length + 1, `${contexto}, paso ${i + 1}`);
						const { correcta, opciones } = cuadro.respuesta;
						const elegida = texto(cuadro, opciones[correcta].slice(1, -1));
						assert.ok(ahora.some(([p, t]) => p === texto(cuadro, 'quien') && t === elegida), `${contexto}: la respuesta no es lo que pasa`);
					}
					antes = ahora;
				});
			} });
		}
	});

	test(`${variante}: la cobertura toca todas las aristas y cuenta lo mismo que las parejas`, () => {
		let vistas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(emparejamiento, variante, { semilla, operaciones: 40, revisar(sesion, contexto) {
				const cuadro = sesion.traza.find(c => c.clave === 'cobertura');
				if (cuadro) {
					vistas++;
					const cubren = nombres(texto(cuadro, 'cubren'));
					assert.equal(cubren.length, sesion.modelo.cuantas(), contexto);
					sesion.modelo.aristas.forEach(e => assert.ok(cubren.includes(e.de) || cubren.includes(e.a), `${contexto}: ${e.id} no toca a nadie`));
				}
			} });
		}
		assert.ok(vistas > 20, `solo ha salido ${vistas} veces`);
	});
}

test('cuando alguien no cabe, el grupo señalado sabe hacer justo una tarea de menos', () => {
	let fallos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(emparejamiento, 'uno', { semilla, operaciones: 40, revisar(sesion, contexto) {
			sesion.traza.filter(c => c.clave === 'falla').forEach(c => {
				fallos++;
				const [quienes, cuales] = [nombres(texto(c, 'quienes')), nombres(texto(c, 'cuales'))];
				const entreTodos = [...new Set(quienes.flatMap(p => sabe(sesion.modelo, p)))].sort();
				assert.deepEqual(cuales, entreTodos, contexto);
				assert.equal(quienes.length, cuales.length + 1, contexto);
			});
		} });
	}
	assert.ok(fallos > 20, `solo ha salido ${fallos} veces`);
});

test('sin recolocar nunca se pasa del máximo, y dice la verdad sobre si llega', () => {
	const salidas = { 'voraz.corto': 0, 'voraz.justo': 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(emparejamiento, 'uno', { semilla, operaciones: 50, revisar(sesion, contexto, nombre) {
			if (nombre !== 'sinRecolocar') {
				return;
			}
			const m = sesion.modelo;
			const final = claves(sesion).at(-1);
			if (m.cuantas() === 0) {
				assert.equal(final, 'fin.nada', contexto);
				assert.equal(mejorReparto(m), 0, contexto);
				return;
			}
			salidas[final]++;
			assert.equal(final, m.cuantas() < mejorReparto(m) ? 'voraz.corto' : 'voraz.justo', contexto);
			m.libres().forEach(p => sabe(m, p).forEach(t => assert.ok(m.pareja[t], `${contexto}: ${p} podía coger ${t}`)));
			assert.equal(Number(texto(sesion.traza.at(-1), 'maximo')), mejorReparto(m), contexto);
		} });
	}
	assert.ok(salidas['voraz.corto'] > 5 && salidas['voraz.justo'] > 5, JSON.stringify(salidas));
});

test('buscar sitio a uno solo no cambia nada si no hay sitio, y si lo hay añade una pareja', () => {
	const sesion = sesionCon('uno', 'atasco', ['sinRecolocar'], ['colocar', { persona: 'C' }]);
	assert.deepEqual(sesion.modelo.pareja, { A: '2', B: '3', C: '1', 1: 'C', 2: 'A', 3: 'B' });
	const lleno = sesionCon('uno', 'sobra', ['sinRecolocar']);
	const antes = structuredClone(lleno.modelo.pareja);
	lleno.ejecutar('colocar', { persona: 'C' });
	assert.ok(claves(lleno).includes('falla'));
	assert.deepEqual(lleno.modelo.pareja, antes);
});

test('por fases, los caminos se alargan de una fase a otra y las fases son pocas', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(emparejamiento, 'fases', { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
			if (nombre !== 'emparejar') {
				return;
			}
			const largos = sesion.traza.filter(c => c.clave === 'capas.llega').map(c => Number(texto(c, 'largo')));
			assert.ok(largos.every((n, i) => n % 2 === 1 && n > (largos[i - 1] ?? 1)), `${contexto}: ${largos}`);
			sesion.traza.filter(c => ['fase.camino', 'fase.otroCamino'].includes(c.clave)).forEach(c => {
				const camino = texto(c, 'camino').split('–');
				const largo = Number(texto(sesion.traza.slice(0, sesion.traza.indexOf(c)).findLast(x => x.clave === 'capas.llega'), 'largo'));
				assert.equal(camino.length - 1, largo, contexto);
			});
			assert.ok(sesion.modelo.fase <= 2 * Math.sqrt(sesion.modelo.vertices.length) + 2, contexto);
		} });
	}
});

test('las capas miden la distancia real a la tarea libre más cercana', () => {
	let medidas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(emparejamiento, 'fases', { semilla, operaciones: 40, revisar(sesion, contexto) {
			sesion.traza.filter(c => c.clave === 'capas.llega').forEach(c => {
				medidas++;
				assert.equal(Number(texto(c, 'largo')), caminoMasCorto(sesion.modelo, parejasDelDibujo(c)), contexto);
			});
		} });
	}
	assert.ok(medidas > 20, `solo ha salido ${medidas} veces`);
});

test('se cuentan todas las aristas que se miran, también las que valen a la primera', () => {
	const [uno, voraz, fases] = [['uno', 'emparejar'], ['uno', 'sinRecolocar'], ['fases', 'emparejar']].map(([v, nombre]) => sesionCon(v, 'todos', [nombre]));
	assert.equal(voraz.traza.at(-1).cuenta.aristas, 6);
	assert.equal(fases.traza.at(-1).cuenta.aristas, 6);
	assert.ok(uno.traza.at(-1).cuenta.aristas > 3);
	assert.equal(sesionCon('uno', 'cadena', ['colocar', { persona: 'A' }]).traza.at(-1).cuenta.aristas, 1);
});

test('el equipo de seis: seis búsquedas de uno en uno, tres fases', () => {
	const [uno, fases] = VARIANTES.map(v => sesionCon(v, 'grande', ['emparejar']));
	assert.equal(uno.traza.at(-1).cuenta.busquedas, 6);
	assert.equal(fases.traza.at(-1).cuenta.busquedas, 3);
	assert.equal(uno.modelo.cuantas(), 6);
	assert.equal(fases.modelo.cuantas(), 6);
});

test('una arista solo une a una persona con una tarea, se escriba en el orden que se escriba', () => {
	const sesion = sesionCon('uno', 'atasco', ['conectar', { de: '3', a: 'C' }]);
	assert.ok(sesion.modelo.aristas.some(e => e.de === 'C' && e.a === '3'));
	const cuantas = sesion.modelo.aristas.length;
	for (const par of [{ de: 'A', a: 'B' }, { de: '1', a: '2' }, { de: 'A', a: 'A' }, { de: 'C', a: '3' }]) {
		sesion.ejecutar('conectar', par);
		assert.equal(sesion.modelo.aristas.length, cuantas);
	}
});
