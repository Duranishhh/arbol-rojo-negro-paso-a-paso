import test from 'node:test';
import assert from 'node:assert/strict';
import funciones from '../../sitio/app/estructuras/hash/funciones-hash/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';

// ---- Referencia: cada función escrita de otra forma, sin atajos ----------------

/** Resto a base de restar. */
function resto(n, m) {
	while (n >= m) {
		n -= m * Math.max(1, Math.floor(n / m / 2));
	}
	return n;
}

const REFERENCIA = {
	division: (clave, { casillas }) => resto(clave, casillas),
	// La casilla i va de i/m a (i + 1)/m: se busca en cuál cae el punto.
	multiplicacion: (clave, { casillas }) => {
		const punto = (BigInt(clave) * 618n) % 1000n;
		return Array.from({ length: casillas }, (_, i) => BigInt(i)).findIndex(i => punto * BigInt(casillas) >= i * 1000n && punto * BigInt(casillas) < (i + 1n) * 1000n);
	},
	plegado: (clave, { casillas, trozo, modo }) => {
		let total = 0;
		let cifras = String(clave);
		for (let alReves = true; cifras; alReves = !alReves, cifras = cifras.slice(trozo)) {
			const parte = cifras.slice(0, trozo);
			total += Number(modo === 'frontera' && alReves ? parte.split('').reverse().join('') : parte);
		}
		return resto(total, casillas);
	},
	// El número entero completo, sin quedarse con el resto en cada letra.
	texto: (clave, { casillas, metodo }) => {
		const base = metodo === 'suma' ? 1n : 31n;
		const total = [...clave].reduce((s, letra, k) => s + BigInt(ALFABETO.indexOf(letra) + 1) * base ** BigInt(clave.length - 1 - k), 0n);
		return Number(total % BigInt(casillas));
	},
	directa: (clave, { primera }) => clave - primera
};

const clavesDe = args => args.claves ?? args.palabras?.split(/[ ,]+/) ?? [args.valor];
const casillaDe = (modelo, clave) => modelo.casillas.findIndex(c => c.some(d => d.v === clave));

for (const variante of Object.keys(funciones.variantes)) {
	test(`${variante}: cada clave acaba donde dice la referencia`, () => {
		const cabe = (clave, p) => variante !== 'directa' || (clave >= p.primera && clave < p.primera + p.casillas);
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let esperadas = new Set();
			let casillas = null;
			alAzar(funciones, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				casillas ??= sesion.parametros.casillas;
				const llena = sesion.traza[0].clave === 'lleno';
				if (nombre === 'cambiar') { casillas = args.casillas; }
				if (nombre === 'vaciar' || nombre === 'cargar') { esperadas = new Set(); }
				if ((nombre === 'calcular' || nombre === 'cargar') && !llena) {
					clavesDe(args).filter(c => cabe(c, sesion.parametros)).forEach(c => esperadas.add(c));
				}
				const p = { ...sesion.parametros, casillas };
				assert.equal(sesion.modelo.m, casillas, contexto);
				assert.deepEqual(new Set(sesion.modelo.claves.map(d => d.v)), esperadas, contexto);
				assert.equal(sesion.modelo.claves.length, esperadas.size, `${contexto}: hay claves repetidas`);
				for (const clave of esperadas) {
					assert.equal(casillaDe(sesion.modelo, clave), REFERENCIA[variante](clave, p), `${contexto}: ${clave}`);
				}
			} });
		}
	});
}

// ---- Los ejemplos de los libros ------------------------------------------------

const pasos = (variante, parametros, acciones) => {
	const sesion = new Sesion(funciones, { variante, parametros });
	const claves = [];
	for (const [nombre, args] of acciones) {
		sesion.ejecutar(nombre, args);
		claves.push(...sesion.traza);
	}
	return { sesion, traza: claves, claves: claves.map(c => c.clave) };
};

test('plegado de 123456789: 1368 tal cual y 1764 por frontera', () => {
	const total = modo => pasos('plegado', { modo }, [['calcular', { valor: 123456789 }]]).traza.find(c => c.clave === 'plegado.suma').datos.total.texto;
	assert.equal(total('desplazamiento'), '1368');
	assert.equal(total('frontera'), '1764');
});

test('las cuentas que se enseñan al dividir cuadran', () => {
	for (let clave = 0; clave < 400; clave += 7) {
		for (const casillas of [5, 8, 11, 16]) {
			const { datos } = pasos('division', { casillas }, [['calcular', { valor: clave }]]).traza[2];
			assert.equal(Number(datos.producto.texto) + Number(datos.i.texto), clave);
			assert.ok(Number(datos.i.texto) < casillas);
		}
	}
});

test('la pregunta de la casilla tiene como respuesta la casilla', () => {
	for (const [variante, valor] of [['division', 47], ['multiplicacion', 63], ['plegado', 987654], ['texto', 'lista']]) {
		const { traza, sesion } = pasos(variante, {}, [['calcular', { valor }]]);
		const { correcta, opciones } = traza.find(c => c.respuesta?.opciones).respuesta;
		assert.equal(opciones[correcta], `En la ${casillaDe(sesion.modelo, valor)}`, variante);
		assert.equal(new Set(opciones).size, opciones.length);
	}
});

// ---- Lo que se afirma al ver el reparto ----------------------------------------

test('con múltiplos de 10, una tabla de 10 los junta y una de 11 los separa', () => {
	const claves = [10, 20, 30, 40, 50, 60, 70, 80];
	const { claves: vistos, sesion } = pasos('division', { casillas: 10 }, [['cargar', { claves }], ['cambiar', { casillas: 11 }]]);
	assert.ok(vistos.includes('reparto.mismoResto'));
	assert.equal(vistos.at(-1), 'reparto.limpio');
	assert.ok(sesion.modelo.casillas.every(c => c.length <= 1));
});

test('cuando se dice que solo se pueden usar algunas casillas, es verdad', () => {
	let veces = 0;
	for (const casillas of [6, 8, 9, 10, 12, 15, 16]) {
		for (const salto of [2, 3, 4, 5, 6, 8]) {
			for (const desde of [0, 1, 7]) {
				const claves = Array.from({ length: 7 }, (_, i) => desde + i * salto);
				const { traza } = pasos('division', { casillas }, [['cargar', { claves }]]);
				const patron = traza.find(c => c.clave === 'reparto.patron');
				if (patron) {
					veces++;
					const alcanzables = new Set(Array.from({ length: 200 }, (_, i) => (desde + i * salto) % casillas));
					assert.equal(Number(patron.datos.posibles.texto), alcanzables.size, `${casillas} casillas, de ${salto} en ${salto}`);
				}
			}
		}
	}
	assert.ok(veces > 20);
});

test('los anagramas chocan siempre al sumar; al multiplicar, solo si la base deja resto 1', () => {
	const palabras = 'roma amor mora ramo';
	for (let casillas = 5; casillas <= 16; casillas++) {
		const suma = pasos('texto', { casillas, metodo: 'suma' }, [['cargar', { palabras }]]);
		assert.equal(suma.claves.at(-1), 'reparto.anagramas');
		assert.ok(suma.sesion.modelo.casillas.some(c => c.length === 4));
		const orden = pasos('texto', { casillas, metodo: 'posicion' }, [['cargar', { palabras }]]);
		assert.equal(orden.claves.at(-1) === 'reparto.base', 31 % casillas === 1, `${casillas} casillas`);
	}
});

test('solo se dice que tienen las mismas letras las palabras que las tienen', () => {
	// Con 5 casillas, casa y saca (suman 25) caen en la 0; abg y gba (suman 10), también.
	const { traza } = pasos('texto', { casillas: 5, metodo: 'suma' }, [['cargar', { palabras: 'casa abg saca gba' }]]);
	assert.equal(traza.at(-1).clave, 'reparto.anagramas');
	assert.equal(traza.at(-1).datos.palabras.texto, 'casa y saca');
});

test('al chocar se nombra la palabra de las mismas letras, aunque no sea la primera', () => {
	const { traza } = pasos('texto', { casillas: 5, metodo: 'suma' }, ['abg', 'casa', 'saca'].map(valor => ['calcular', { valor }]));
	assert.equal(traza.at(-1).clave, 'cae.anagrama');
	assert.equal(traza.at(-1).datos.otra.texto, 'casa');
});

test('un reto no se da por logrado con otras claves', () => {
	const reto = funciones.variantes.division.retos[1];
	const con = (...acciones) => reto.logrado({ modelo: pasos('division', { casillas: 10 }, acciones).sesion.modelo });
	assert.equal(con(['cargar', { claves: [1] }]), false);
	assert.equal(con(...reto.preparar), false);
	assert.equal(con(...reto.preparar, ...reto.solucion), true);
});

test('la tabla directa rechaza lo que no tiene casilla', () => {
	const { claves, sesion } = pasos('directa', { casillas: 12, primera: 2010 }, [2009, 2010, 2021, 2022].map(valor => ['calcular', { valor }]));
	assert.deepEqual(claves.filter(c => c !== 'cae.libre'), ['directa.antes', 'directa.resta', 'directa.resta', 'directa.fuera']);
	assert.deepEqual(sesion.modelo.claves.map(d => d.v), [2010, 2021]);
});

test('una clave repetida no se apunta dos veces y lleva a la misma casilla', () => {
	for (const [variante, valor] of [['division', 47], ['multiplicacion', 63], ['plegado', 987654], ['texto', 'lista'], ['directa', 4]]) {
		const { claves, sesion } = pasos(variante, {}, [['calcular', { valor }], ['calcular', { valor }]]);
		assert.equal(claves.at(-1), 'cae.repetida', variante);
		assert.equal(sesion.modelo.claves.length, 1, variante);
	}
});
