import test from 'node:test';
import assert from 'node:assert/strict';
import redispersion from '../../sitio/app/estructuras/hash/redispersion/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const pasos = sesion => sesion.traza.map(c => c.clave);
const numeros = (a, b) => a - b;
const FUERA = ['fuera.tabla', 'fuera.cubeta'];

const preparar = (variante, acciones, parametros) => {
	const sesion = new Sesion(redispersion, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};
const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cubetas = tabla => tabla.cubetas.map(c => c.map(d => d.v));

/** Referencia: un conjunto. Solo se admite que una clave se quede fuera si el paso lo dice. */
function aplicar(esperado, sesion, nombre, args, contexto) {
	const vistos = pasos(sesion);
	const estaba = esperado.has(args.clave);
	if (nombre === 'insertar') {
		assert.equal(vistos.includes('insertar.repetida'), estaba, contexto);
		comprobarFuera(esperado, sesion.modelo, args.clave, vistos, contexto);
		if (!vistos.some(c => FUERA.includes(c))) { esperado.add(args.clave); }
	}
	if (nombre === 'cargar') {
		args.claves.forEach((clave, k) => {
			assert.equal(vistos[k] === 'cargar.repetida', esperado.has(clave), contexto);
			if (vistos[k] !== 'cargar.fuera') { esperado.add(clave); }
		});
	}
	if (nombre === 'buscar') {
		assert.equal(vistos.includes('buscar.si') || vistos.includes('buscar.siVieja'), estaba, contexto);
	}
	if (nombre === 'eliminar') {
		assert.equal(vistos.includes('eliminar.fin'), estaba, contexto);
		esperado.delete(args.clave);
	}
	if (nombre === 'vaciar') { esperado.clear(); }
}

/** Una clave solo se queda fuera si de verdad no cabe en el dibujo. */
function comprobarFuera(esperado, modelo, clave, vistos, contexto) {
	if (vistos.includes('fuera.tabla')) {
		assert.ok((esperado.size + 1) / 16 > modelo.umbral, `${contexto}: cabía en la tabla`);
	}
	if (vistos.includes('fuera.cubeta')) {
		const iguales = [...esperado].filter(v => (v - clave) % 4 === 0);
		assert.ok(iguales.length >= 5, `${contexto}: cabía en la cubeta`);
	}
}

function comprobarForma(modelo, contexto) {
	const m = modelo.tabla.cubetas.length;
	assert.ok([4, 8, 16].includes(m), contexto);
	modelo.tablas().forEach(t => t.cubetas.forEach((c, i) => c.forEach(d => assert.equal(d.v % t.cubetas.length, i, contexto))));
	if (!modelo.vieja) {
		assert.ok(modelo.carga() <= modelo.umbral, `${contexto}: demasiado llena`);
		assert.ok(m === 4 || modelo.carga() >= modelo.umbral / 4, `${contexto}: demasiado vacía`);
	}
	assert.equal(modelo.calculo, null, contexto);
}

for (const variante of ['deGolpe', 'incremental']) {
	test(`${variante}: guarda lo mismo que un conjunto y respeta los umbrales`, () => {
		for (const umbral of [50, 75, 100]) {
			for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
				const esperado = new Set();
				alAzar(redispersion, variante, { semilla, operaciones: 60, parametros: { umbral }, revisar(sesion, contexto, nombre, args) {
					aplicar(esperado, sesion, nombre, args, contexto);
					assert.deepEqual(sesion.modelo.claves().sort(numeros), [...esperado].sort(numeros), contexto);
					comprobarForma(sesion.modelo, contexto);
				} });
			}
		}
	});

	test(`${variante}: ninguna clave se pierde ni se duplica en ningún paso`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(redispersion, variante, { semilla, revisar(sesion, contexto) {
				sesion.traza.forEach(c => c.reglas.slice(0, 2).forEach(r => assert.ok(r.cumple, `${contexto}, ${c.clave}`)));
			} });
		}
	});
}

test('de golpe nunca queda una mudanza a medias y se mudan todas', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(redispersion, 'deGolpe', { semilla, revisar(sesion, contexto, nombre) {
			assert.equal(sesion.modelo.vieja, null, contexto);
			if (nombre === 'insertar' && pasos(sesion).includes('nueva.grande')) {
				assert.equal(pasos(sesion).filter(c => c.startsWith('mover.')).length, sesion.modelo.tamano, contexto);
			}
		} });
	}
});

test('poco a poco, cada operación vacía exactamente una cubeta si hay mudanza', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let antes = null;
		alAzar(redispersion, 'incremental', { semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
			const { modelo } = sesion;
			if (!['cargar', 'vaciar'].includes(nombre)) {
				const primera = antes?.find(c => c.length > 0) || [];
				assert.equal(modelo.historial.at(-1).v, primera.length, contexto);
				assert.equal(pasos(sesion).filter(c => c === 'turno').length, antes ? 1 : 0, contexto);
			}
			antes = modelo.vieja && cubetas(modelo.vieja);
			if (antes) {
				assert.ok(antes.flat().length > 0, `${contexto}: la vieja está vacía y no se ha descartado`);
				assert.ok(antes.slice(0, modelo.siguiente).every(c => c.length === 0), contexto);
			}
		} });
	}
});

test('al duplicar, cada clave conserva su número o pasa a ese número más el tamaño anterior', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(redispersion, 'deGolpe', { semilla, revisar(sesion, contexto) {
			sesion.traza.filter(c => c.clave === 'mover.sigue' || c.clave === 'mover.cambia').forEach(({ clave, datos, respuesta }) => {
				const [v, i, j, m, antes] = ['clave', 'i', 'j', 'm', 'antes'].map(k => Number(datos[k].texto));
				assert.equal(m, 2 * antes, contexto);
				assert.equal(j, v % m, contexto);
				assert.equal(j, clave === 'mover.sigue' ? i : i + antes, contexto);
				assert.ok(!respuesta || respuesta.opciones[respuesta.correcta] === `A la ${j}`, contexto);
			});
		} });
	}
});

test('se crece al pasar del umbral, no al llegar', () => {
	for (const [umbral, caben] of [[50, 2], [75, 3], [100, 4]]) {
		const sesion = preparar('deGolpe', insertar(...[1, 2, 3, 4].slice(0, caben)), { umbral });
		assert.equal(pasos(sesion).at(-1), 'carga.justa');
		assert.equal(sesion.modelo.tabla.cubetas.length, 4);
		sesion.ejecutar('insertar', { clave: 9 });
		assert.equal(sesion.modelo.tabla.cubetas.length, 8);
	}
});

test('si se borran todas, la tabla vuelve a su tamaño mínimo y no baja de ahí', () => {
	for (const variante of ['deGolpe', 'incremental']) {
		for (const umbral of [50, 75, 100]) {
			const claves = [13, 6, 9, 20, 35, 18, 27];
			const sesion = preparar(variante, [...insertar(...claves), ...claves.map(clave => ['eliminar', { clave }])], { umbral });
			assert.deepEqual([sesion.modelo.tamano, sesion.modelo.vieja, sesion.modelo.tabla.cubetas.length], [0, null, 4], `${variante}, ${umbral}`);
			sesion.ejecutar('insertar', { clave: 5 });
			sesion.ejecutar('eliminar', { clave: 5 });
			assert.equal(pasos(sesion).at(-1), 'carga.minima');
		}
	}
});

test('alternar un alta y una baja junto al umbral no provoca mudanzas', () => {
	const sesion = preparar('deGolpe', insertar(1, 2, 3, 4));
	for (let k = 0; k < 10; k++) {
		sesion.ejecutar(k % 2 ? 'insertar' : 'eliminar', { clave: 4 });
		assert.ok(!pasos(sesion).some(c => c.startsWith('nueva.')));
	}
});

test('la mudanza respeta el orden de cada cadena y reparte las que estaban juntas', () => {
	const sesion = preparar('deGolpe', insertar(3, 11, 19, 27, 35, 8, 14));
	const quedan = cubetas(sesion.modelo.tabla);
	assert.deepEqual([quedan[3], quedan[11]], [[3, 19, 35], [11, 27]]);
});

test('las doce altas: la media es la misma idea, el pico no', () => {
	const doce = [13, 6, 9, 20, 35, 18, 27, 40, 7, 62, 17, 44];
	const pico = variante => Math.max(...preparar(variante, [['cargar', { claves: doce }]]).modelo.historial.map(o => o.v));
	assert.equal(pico('deGolpe'), 7);
	assert.ok(pico('incremental') <= 2, `pico ${pico('incremental')}`);
});
