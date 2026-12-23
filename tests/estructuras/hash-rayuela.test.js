import test from 'node:test';
import assert from 'node:assert/strict';
import rayuela from '../../sitio/app/estructuras/hash/hash-rayuela/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

const tabla = modelo => modelo.casillas.map(d => (d ? d.v : null));

/** Dónde puede vivir cada clave, contado casilla a casilla. */
function vecindario(clave, m, H) {
	const casillas = [];
	for (let i = clave % m; casillas.length < H; i = i + 1 === m ? 0 : i + 1) {
		casillas.push(i);
	}
	return casillas;
}

/** ¿Hay alguna forma de colocarlas a todas en su vecindario? Emparejamiento por fuerza bruta, sin saber nada de saltos. */
function caben(claves, m, H) {
	const duena = Array(m).fill(null);
	const colocar = (clave, vistas) => vecindario(clave, m, H).some(i => {
		if (vistas.has(i)) {
			return false;
		}
		vistas.add(i);
		if (duena[i] === null || colocar(duena[i], vistas)) {
			duena[i] = clave;
			return true;
		}
		return false;
	});
	return claves.every(clave => colocar(clave, new Set()));
}

/** Cada clave en su vecindario, y los mapas iguales que si se escribieran desde cero. */
function comprobarTabla(modelo, H, contexto) {
	const casillas = tabla(modelo);
	const m = casillas.length;
	const mapas = Array.from({ length: m }, () => Array(H).fill(false));
	casillas.forEach((clave, i) => {
		if (clave !== null) {
			const paso = vecindario(clave, m, H).indexOf(i);
			assert.ok(paso >= 0, `${contexto}: ${clave} vive en la ${i}, lejos de su casilla natural`);
			mapas[clave % m][paso] = true;
		}
	});
	assert.deepEqual(modelo.mapas, mapas, contexto);
}

function hacer(parametros, acciones) {
	const sesion = new Sesion(rayuela, { variante: 'mapa', parametros });
	const trazas = acciones.map(([nombre, clave]) => {
		sesion.ejecutar(nombre, { clave });
		return sesion.traza;
	});
	return { sesion, trazas, vistos: trazas.flat().map(c => c.clave), tabla: tabla(sesion.modelo) };
}
const insertar = (...claves) => claves.map(k => ['insertar', k]);

test('se comporta como un conjunto y ninguna clave sale de su vecindario', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Set();
		alAzar(rayuela, 'mapa', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { clave }) {
			const vistos = sesion.traza.map(c => c.clave);
			if (nombre === 'insertar') {
				assert.equal(vistos.includes('insertar.repetida'), esperado.has(clave), contexto);
				if (!vistos.includes('crecer.no')) { esperado.add(clave); }
			}
			if (nombre === 'buscar') { assert.equal(vistos.at(-1) === 'buscar.si', esperado.has(clave), contexto); }
			if (nombre === 'eliminar') { assert.equal(esperado.delete(clave), vistos.at(-1) === 'eliminar.mapa', contexto); }
			if (nombre === 'vaciar') { esperado.clear(); }
			assert.deepEqual(tabla(sesion.modelo).filter(k => k !== null).sort((a, b) => a - b), [...esperado].sort((a, b) => a - b), contexto);
			comprobarTabla(sesion.modelo, sesion.parametros.vecindario, contexto);
		} });
	}
});

test('sin borrados, solo se rinde cuando de verdad no hay forma de colocarlas', () => {
	let rendiciones = 0;
	for (let semilla = 1; semilla <= 150; semilla++) {
		const parametros = { casillas: 8 + semilla % 5, vecindario: 3 + semilla % 2 };
		const H = parametros.vecindario;
		const sesion = new Sesion(rayuela, { parametros });
		let azar = semilla * 7919;
		for (let k = 0; k < 30; k++) {
			azar = (azar * 48271) % 2147483647;
			const clave = azar % 200;
			const antes = tabla(sesion.modelo).filter(v => v !== null);
			const m = sesion.modelo.casillas.length;
			sesion.ejecutar('insertar', { clave });
			const vistos = sesion.traza.map(c => c.clave);
			if (vistos.includes('insertar.repetida')) {
				continue;
			}
			const seRinde = vistos.includes('crecer.tabla') || vistos.includes('crecer.no');
			assert.equal(seRinde, !caben([...antes, clave], m, H), `semilla ${semilla}, ${clave} en ${antes}`);
			rendiciones += seRinde ? 1 : 0;
			// Al crecer no se pierde a nadie.
			assert.deepEqual(antes.filter(v => !tabla(sesion.modelo).includes(v)), []);
			if (vistos.includes('crecer.no')) {
				// Los saltos que ya se habían dado se quedan, y dejan un hueco como el de un borrado.
				break;
			}
		}
	}
	assert.ok(rendiciones > 100);
});

test('cada salto lleva una clave al hueco sin sacarla de su vecindario, y el hueco siempre retrocede', () => {
	let saltos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rayuela, 'mapa', { semilla, operaciones: 60, revisar(sesion, contexto) {
			const H = sesion.parametros.vecindario;
			let m;
			for (const { clave, datos } of sesion.traza) {
				const n = nombre => Number(datos[nombre].texto);
				if (clave === 'calculo') { m = n('m'); }
				if (clave === 'salto.si' || clave === 'salto.no') {
					const pasos = Number(datos.pasos.texto.match(/\d+/)[0]);
					assert.equal(pasos < H, clave === 'salto.si', contexto);
					assert.equal(pasos, (n('hueco') - n('suya') + m) % m, contexto);
					assert.equal(n('suya'), Number(datos.otra.texto) % m, contexto);
					// El hueco se va a la casilla que deja la clave: detrás, y a menos de un vecindario.
					const retrocede = (n('hueco') - n('i') + m) % m;
					assert.ok(retrocede > 0 && retrocede < H, contexto);
					saltos += clave === 'salto.si' ? 1 : 0;
				}
			}
		} });
	}
	assert.ok(saltos > 30);
});

test('el ejemplo clásico con 16 casillas y vecindario de 3', () => {
	const parametros = { casillas: 16, vecindario: 3 };
	const base = hacer(parametros, insertar(4, 20, 5, 6));
	assert.deepEqual(base.tabla.slice(4, 9), [4, 20, 5, 6, null]);
	const { trazas, tabla: queda } = hacer(parametros, insertar(4, 20, 5, 6, 36));
	assert.deepEqual(queda.slice(4, 9), [4, 20, 36, 5, 6]);
	const saltos = trazas.at(-1).filter(c => c.clave === 'salto.si').map(c => [c.datos.otra.texto, c.datos.hueco.texto]);
	assert.deepEqual(saltos, [['6', '8'], ['5', '7']]);
	// La cuarta de la 4 ya no cabe, con 11 casillas vacías.
	const lleno = hacer(parametros, insertar(4, 20, 5, 6, 36, 52));
	assert.ok(lleno.vistos.includes('mapa.lleno'));
	assert.equal(lleno.tabla.length, 32);
	assert.deepEqual(lleno.tabla.slice(4, 9), [4, 36, 5, 6, null]);
	assert.deepEqual(lleno.tabla.slice(20, 22), [20, 52]);
});

test('si pueden saltar varias, salta la más lejana del hueco', () => {
	// Hasta la 8 podrían ir 45, desde la 6, y 26, desde la 7. Con 45 basta un salto.
	const { trazas, tabla: queda } = hacer({}, insertar(34, 14, 45, 26, 24));
	assert.deepEqual(queda.slice(4, 9), [34, 14, 24, 26, 45]);
	assert.deepEqual(trazas.at(-1).filter(c => c.clave === 'salto.si').map(c => c.datos.otra.texto), ['45']);
});

test('si al crecer las claves siguen juntas, se explica por qué la nueva se queda fuera', () => {
	const { trazas, sesion } = hacer({}, insertar(20, 40, 60, 80, 100));
	assert.deepEqual(trazas.at(-1).map(c => c.clave), ['calculo', 'mapa.lleno', 'crecer.tabla', 'crecer.reparte', 'calculo', 'mapa.lleno', 'crecer.no']);
	assert.deepEqual(tabla(sesion.modelo).slice(0, 5), [20, 40, 60, 80, null]);
});

test('buscar nunca mira más casillas que las de un vecindario, y ninguna si el mapa está vacío', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(rayuela, 'mapa', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { clave }) {
			if (nombre !== 'buscar') {
				return;
			}
			const casillas = tabla(sesion.modelo);
			const suyas = casillas.filter(k => k !== null && k % casillas.length === clave % casillas.length).length;
			const miradas = sesion.traza.at(-1).cuenta.sondeos || 0;
			assert.ok(miradas <= sesion.parametros.vecindario, contexto);
			assert.equal(sesion.traza.some(c => c.clave === 'buscar.mapaVacio'), suyas === 0, contexto);
			if (!casillas.includes(clave)) { assert.equal(miradas, suyas, contexto); }
		} });
	}
});

test('eliminar no mueve a nadie y el hueco no estorba a las demás', () => {
	const { sesion, tabla: queda } = hacer({}, [...insertar(34, 14, 54, 28), ['eliminar', 14]]);
	assert.deepEqual(queda, [null, null, null, null, 34, null, 54, null, 28, null]);
	sesion.ejecutar('buscar', { clave: 54 });
	assert.equal(sesion.traza.at(-1).clave, 'buscar.si');
	// El hueco se aprovecha para una clave de cualquier otra casilla.
	sesion.ejecutar('insertar', { clave: 5 });
	assert.equal(tabla(sesion.modelo)[5], 5);
});

test('el vecindario da la vuelta por el final de la tabla', () => {
	const { tabla: queda, trazas } = hacer({}, insertar(28, 19, 18, 39, 10, 48));
	assert.deepEqual(queda, [18, 39, 19, 10, null, null, null, null, 28, 48]);
	assert.equal(trazas.at(-1).filter(c => c.clave === 'salto.si').length, 2);
});

test('la pregunta por la casilla natural acierta y no repite opciones', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(rayuela, 'mapa', { semilla, revisar(sesion, contexto) {
			for (const { clave, respuesta, datos } of sesion.traza) {
				if (respuesta?.opciones) {
					assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, contexto);
				}
				if (clave === 'calculo') {
					assert.equal(Number(datos.i.texto), Number(datos.clave.texto) % Number(datos.m.texto), contexto);
					assert.equal(respuesta.opciones[respuesta.correcta], `La ${datos.i.texto}`, contexto);
				}
			}
		} });
	}
});
