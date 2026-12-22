// El reparto se compara con otro hecho aparte, instante a instante, que solo sabe
// cuánto pide cada uno. Se mira quién usó cada instante, cuándo termina cada proceso y
// cuánto esperó, y que las frases, las preguntas y el dibujo digan lo mismo.

import test from 'node:test';
import assert from 'node:assert/strict';
import turnos from '../../sitio/app/estructuras/colas/turnos/index.js';
import { INSTANTES, MAX_PROCESOS } from '../../sitio/app/estructuras/colas/turnos/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const usos = m => m.linea.map(c => c.proceso.v).join(' ');

/** Reparto de referencia: una lista de nombres, sus tiempos y un reloj que avanza de uno en uno. */
class Referencia {
	constructor(turno) {
		this.turno = turno;
		this.vaciar();
	}

	vaciar() {
		this.falta = {};
		this.llegada = {};
		this.fin = {};
		this.cola = [];
		this.usos = [];
		this.pedido = 0;
	}

	anadir(duracion) {
		const cuantos = Object.keys(this.falta).length;
		if (cuantos === MAX_PROCESOS || this.pedido + duracion > INSTANTES) {
			return;
		}
		const nombre = `P${cuantos + 1}`;
		this.pedido += duracion;
		this.falta[nombre] = duracion;
		this.llegada[nombre] = this.usos.length;
		this.cola.push(nombre);
	}

	darTurno() {
		const nombre = this.cola.shift();
		for (let gastado = 0; nombre && gastado < this.turno && this.falta[nombre] > 0; gastado++) {
			this.falta[nombre]--;
			this.usos.push(nombre);
		}
		if (this.falta[nombre] > 0) {
			this.cola.push(nombre);
		}
		else if (nombre) {
			this.fin[nombre] = this.usos.length;
		}
	}

	ejecutar() {
		while (this.cola.length > 0) {
			this.darTurno();
		}
	}

	/** Instantes en los que ya había llegado, no había terminado y el procesador lo usaba otro. */
	espera(nombre) {
		return this.usos.filter((quien, t) => t >= this.llegada[nombre] && t < this.fin[nombre] && quien !== nombre).length;
	}
}

test('cada instante lo usa quien le toca, y cada proceso termina cuando debe', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let referencia = null;
		alAzar(turnos, 'turnos', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			referencia ??= new Referencia(sesion.parametros.turno);
			referencia[nombre](args.valor);
			assert.equal(usos(modelo), referencia.usos.join(' '), `${contexto}: línea de tiempo`);
			assert.deepEqual(modelo.cola.map(p => p.v), referencia.cola, `${contexto}: cola`);
			assert.equal(modelo.enProcesador, null, `${contexto}: entre turnos, el procesador queda libre`);
			for (const p of modelo.procesos) {
				assert.equal(p.trozos.length, referencia.falta[p.v], `${contexto}: lo que le falta a ${p.v}`);
				assert.equal(p.fin, referencia.fin[p.v] ?? null, `${contexto}: fin de ${p.v}`);
				if (p.fin !== null) {
					assert.equal(modelo.espera(p), referencia.espera(p.v), `${contexto}: espera de ${p.v}`);
				}
			}
			clavesDe(sesion).forEach(c => vistos.add(c));
		} });
	}
	for (const caso of ['turno.corto', 'turno.justo', 'turno.solo', 'turno.vuelve', 'anadir.noCabe', 'anadir.completa', 'anadir.tope', 'nadie', 'ejecutar.fin']) {
		assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
	}
});

/** Añade los procesos, los ejecuta y devuelve la sesión. */
function repartir(turno, ...duraciones) {
	const sesion = new Sesion(turnos, { variante: 'turnos', parametros: { turno } });
	duraciones.forEach(valor => sesion.ejecutar('anadir', { valor }));
	sesion.ejecutar('ejecutar');
	return sesion;
}

const cierre = sesion => Object.fromEntries(Object.entries(sesion.traza.at(-1).datos).map(([k, d]) => [k, d.texto]));

test('un reparto hecho a mano', () => {
	// Con turnos de 2: P1 P1 | P2 P2 | P3 P3 | P1 P1 | P2 | P1.
	const sesion = repartir(2, 5, 3, 2);
	assert.equal(usos(sesion.modelo), 'P1 P1 P2 P2 P3 P3 P1 P1 P2 P1');
	assert.deepEqual(sesion.modelo.procesos.map(p => p.fin), [10, 9, 6]);
	assert.deepEqual(sesion.modelo.procesos.map(p => sesion.modelo.espera(p)), [5, 6, 4]);
	assert.deepEqual(cierre(sesion), { fin: '10', espera: '5', estreno: '2', cambios: '5' });
	assert.deepEqual(sesion.modelo.cuenta, { instantes: 10, cambios: 5 });
});

test('si el turno alcanza para todos, es una cola normal', () => {
	const { modelo } = repartir(6, 4, 6, 2);
	assert.equal(usos(modelo), [...Array(4).fill('P1'), ...Array(6).fill('P2'), ...Array(2).fill('P3')].join(' '));
	assert.deepEqual(modelo.procesos.map(p => modelo.espera(p)), [0, 4, 10]);
});

test('los ejemplos enseñan lo que dicen: los turnos ayudan a los cortos y perjudican a los iguales', () => {
	const media = (turno, ...duraciones) => Number(cierre(repartir(turno, ...duraciones)).espera.replace(',', '.'));
	assert.ok(media(2, 6, 1, 2) < media(6, 6, 1, 2));
	assert.ok(media(1, 3, 3, 3) > media(6, 3, 3, 3));
});

test('cuanto más largo es el turno, menos cambios de proceso', () => {
	let antes = Infinity;
	for (let turno = 1; turno <= 6; turno++) {
		const cambios = Number(cierre(repartir(turno, 8, 5, 7, 4)).cambios);
		assert.ok(cambios <= antes, `con turnos de ${turno} hay ${cambios} cambios y antes había ${antes}`);
		antes = cambios;
	}
	assert.equal(antes, 5);
});

test('quien llega con todo en marcha se pone detrás de todos', () => {
	const sesion = new Sesion(turnos, { variante: 'turnos', parametros: { turno: 2 } });
	for (const [nombre, valor] of [['anadir', 4], ['anadir', 3], ['darTurno'], ['anadir', 2], ['ejecutar']]) {
		sesion.ejecutar(nombre, { valor });
	}
	assert.equal(usos(sesion.modelo), 'P1 P1 P2 P2 P1 P1 P3 P3 P2');
	assert.equal(sesion.modelo.espera(sesion.modelo.procesos[2]), 4, 'la espera se cuenta desde que llega');
});

test('la regla de no acaparar salta si alguien se queda con el procesador', () => {
	const { modelo } = repartir(2, 5, 3, 2);
	const regla = turnos.variantes.turnos.reglas.find(r => r.texto.includes('seguido'));
	assert.equal(regla.revisar(modelo), true);
	const [uno, otro] = [modelo.linea[2], modelo.linea[6]];
	[modelo.linea[2], modelo.linea[6]] = [otro, uno];
	assert.deepEqual(regla.revisar(modelo), [otro.trozo], 'tres instantes seguidos de P1 con otros esperando');
});

// ---- Lo que se pregunta y lo que se dibuja ----

test('cada pregunta da por buena la respuesta cierta', () => {
	const ciertas = {
		'turno.entra': d => d.proceso.texto,
		'turno.entero': d => d.turno.texto,
		'turno.corto': d => d.falta.texto,
		'turno.vuelve': () => 'Vuelve al final de la cola'
	};
	const hechas = new Set();
	for (let semilla = 1; semilla <= 12; semilla++) {
		alAzar(turnos, 'turnos', { semilla, revisar(sesion, contexto) {
			for (const { clave, datos, respuesta } of sesion.traza.filter(c => c.respuesta !== undefined)) {
				const opciones = turnos.textos[clave].pregunta.opciones.map(o => rellenar(o, datos));
				assert.equal(opciones[respuesta], ciertas[clave](datos), `${contexto}, ${clave}`);
				assert.equal(new Set(opciones).size, opciones.length, `${contexto}, ${clave}: opciones repetidas`);
				hechas.add(clave);
			}
		} });
	}
	assert.deepEqual([...hechas].sort(), Object.keys(ciertas).sort());
});

test('en la línea de tiempo, cada trozo cae en la fila de su proceso y en su instante', () => {
	for (const vista of ['completa', 'compacta']) {
		const sesion = new Sesion(turnos, { variante: 'turnos', ajustes: { vista } });
		for (const [nombre, valor] of [['anadir', 5], ['anadir', 1], ['darTurno'], ['anadir', 3], ['ejecutar']]) {
			sesion.ejecutar(nombre, { valor });
			for (const { figura, clave } of sesion.traza) {
				const pieza = id => figura.piezas.get(id);
				const todos = sesion.modelo.procesos.flatMap(p => p.trozos).concat(sesion.modelo.linea.map(c => c.trozo));
				assert.equal(todos.filter(id => pieza(id)).length, todos.length, `${vista}, ${clave}: no se pierde ningún trozo`);
			}
			const { piezas } = sesion.traza.at(-1).figura;
			const w = piezas.get('marca2').x / 2;
			sesion.modelo.linea.forEach(({ trozo, proceso }, t) => {
				assert.equal(piezas.get(trozo).x, (t + 0.5) * w, `${vista}: instante ${t}`);
				assert.equal(piezas.get(trozo).y, piezas.get(`${proceso.id}.fila`).y, `${vista}: fila de ${proceso.v}`);
			});
			assert.equal(piezas.get('ahora').x, sesion.modelo.reloj * w, `${vista}: el reloj`);
		}
	}
});

test('las rayas de la línea de tiempo son los ratos que cada proceso pasa en la cola', () => {
	for (let semilla = 1; semilla <= 8; semilla++) {
		alAzar(turnos, 'turnos', { semilla, revisar(sesion, contexto) {
			const { modelo } = sesion;
			const piezas = [...sesion.traza.at(-1).figura.piezas.values()];
			const w = piezas.find(p => p.id === 'marca2').x / 2;
			for (const p of modelo.procesos) {
				const rayados = piezas.filter(r => r.id.startsWith(`${p.id}.espera`)).flatMap(r => {
					const [desde, hasta] = [Math.round((r.x - 3) / w), Math.round((r.x2 + 3) / w)];
					return Array.from({ length: hasta - desde }, (_, i) => desde + i);
				});
				const esperando = modelo.linea.map((c, t) => t).filter(t => t >= p.llegada && t < (p.fin ?? modelo.reloj) && modelo.linea[t].proceso !== p);
				assert.deepEqual(rayados, esperando, `${contexto}: rayas de ${p.v}`);
			}
		} });
	}
});

test('el reto de los dos turnos seguidos también vale desde el primer instante', () => {
	const { logrado } = turnos.variantes.turnos.retos.find(r => r.titulo === 'Dos turnos seguidos');
	assert.ok(logrado({ modelo: repartir(2, 3).modelo }));
	assert.ok(!logrado({ modelo: repartir(3, 3).modelo }), 'un solo turno, entero');
	assert.ok(!logrado({ modelo: repartir(1, 2, 2).modelo }), 'alternando');
});

test('el encuadre no salta mientras se dan turnos', () => {
	for (const vista of ['completa', 'compacta']) {
		const sesion = new Sesion(turnos, { variante: 'turnos', ajustes: { vista } });
		const { caja } = sesion.cuadroInicial.figura;
		for (const [nombre, valor] of [['anadir', 8], ['anadir', 8], ['anadir', 8], ['darTurno'], ['ejecutar']]) {
			sesion.ejecutar(nombre, { valor });
			sesion.traza.forEach(c => assert.deepEqual(c.figura.caja, caja, `${vista}, ${nombre}, ${c.clave}`));
		}
	}
});
