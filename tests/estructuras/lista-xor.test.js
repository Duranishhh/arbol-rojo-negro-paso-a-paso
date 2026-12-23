import test from 'node:test';
import assert from 'node:assert/strict';
import lista from '../../sitio/app/estructuras/listas/lista-xor/index.js';
import { ListaXor, MAXIMO } from '../../sitio/app/estructuras/listas/lista-xor/modelo.js';
import { alAzar } from '../kit/bateria.js';

/** Recorre la memoria a mano, solo con números, desde una de las dos entradas. */
function leer({ memoria }, entrada) {
	const direcciones = [];
	let [anterior, actual] = [0, entrada];
	while (actual !== 0) {
		assert.ok(memoria[actual], `la dirección ${actual} está vacía`);
		assert.ok(!direcciones.includes(actual), 'el recorrido da vueltas');
		direcciones.push(actual);
		[anterior, actual] = [actual, anterior ^ memoria[actual].campo];
	}
	return direcciones;
}

/** Lo que haría cada operación sobre un arreglo corriente. */
function aplicar(esperado, nombre, valor) {
	const donde = esperado.indexOf(valor);
	const cabe = esperado.length < MAXIMO;
	const operaciones = {
		insertarInicio: () => cabe && esperado.unshift(valor),
		insertarFinal: () => cabe && esperado.push(valor),
		eliminarInicio: () => esperado.shift(),
		eliminarFinal: () => esperado.pop(),
		eliminar: () => donde >= 0 && esperado.splice(donde, 1),
		invertir: () => esperado.reverse(),
		vaciar: () => esperado.splice(0)
	};
	operaciones[nombre]?.();
}

test('se comporta como un arreglo, leída en los dos sentidos', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const esperado = [];
		alAzar(lista, 'xor', {
			semilla, operaciones: 80, revisar({ modelo }, contexto, nombre, { valor }) {
				aplicar(esperado, nombre, valor);
				const ida = leer(modelo, modelo.cabeza);
				assert.deepEqual(ida.map(d => modelo.memoria[d].v), esperado, contexto);
				assert.deepEqual(leer(modelo, modelo.cola).reverse(), ida, `${contexto}, hacia atrás`);
				assert.equal(modelo.memoria.filter(Boolean).length, esperado.length, `${contexto}: quedan nodos perdidos`);
				assert.equal(modelo.tamano, esperado.length, contexto);
				ida.forEach((d, i) => assert.equal(modelo.memoria[d].campo, (ida[i - 1] ?? 0) ^ (ida[i + 1] ?? 0), contexto));
			}
		});
	}
});

test('las direcciones ocupadas y las libres se reparten la memoria sin repetirse', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(lista, 'xor', {
			semilla, operaciones: 80, revisar({ modelo }, contexto) {
				const ocupadas = modelo.memoria.flatMap((n, d) => (n ? [d] : []));
				ocupadas.forEach(d => assert.equal(modelo.memoria[d].dir, d, contexto));
				assert.deepEqual([...ocupadas, ...modelo.libres].sort((a, b) => a - b), Array.from({ length: 15 }, (_, i) => i + 1), contexto);
			}
		});
	}
});

test('recorrer da los valores en el sentido pedido, con una visita y una cuenta por nodo', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const esperado = [];
		alAzar(lista, 'xor', {
			semilla, operaciones: 60, revisar(sesion, contexto, nombre, { valor, sentido }) {
				aplicar(esperado, nombre, valor);
				if (nombre !== 'recorrer' || esperado.length === 0) {
					return;
				}
				const { datos, cuenta } = sesion.traza.at(-1);
				assert.deepEqual(datos.valores.texto.match(/-?\d+/g).map(Number), sentido === 'atras' ? esperado.toReversed() : esperado, contexto);
				assert.equal(cuenta.visitas, esperado.length, contexto);
				assert.equal(cuenta.calculos, esperado.length, contexto);
			}
		});
	}
});

test('los extremos cuestan siempre lo mismo; invertir y quitar a ciegas no tocan ningún nodo', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		let antes = '';
		alAzar(lista, 'xor', {
			semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
				const { cuenta } = sesion.traza.at(-1);
				const ahora = JSON.stringify(sesion.modelo.memoria);
				if (/^(insertar|eliminar)(Inicio|Final)$/.test(nombre)) {
					assert.ok((cuenta.campos || 0) <= 2 && !cuenta.visitas, contexto);
				}
				if (['invertir', 'quitarACiegas', 'recorrer'].includes(nombre) && antes) {
					assert.equal(ahora, antes, contexto);
				}
				antes = ahora;
			}
		});
	}
});

test('quitar a ciegas enseña todas las parejas posibles, y la de verdad está entre ellas', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(lista, 'xor', {
			semilla, operaciones: 60, revisar({ modelo }, contexto) {
				const ida = leer(modelo, modelo.cabeza);
				ida.slice(1, -1).forEach((d, i) => {
					const { campo } = modelo.memoria[d];
					const parejas = modelo.parejasDe(modelo.memoria[d]);
					const vecinos = [ida[i], ida[i + 2]].sort((a, b) => a - b);
					assert.ok(parejas.some(p => p.join() === vecinos.join()), contexto);
					assert.ok(parejas.length > 1, `${contexto}: con una sola pareja sí se podría quitar`);
					assert.ok(parejas.every(([a, b]) => (a ^ b) === campo && a !== d && b !== d), contexto);
				});
			}
		});
	}
});

test('la pregunta del campo nuevo ofrece tres respuestas distintas y señala la buena', () => {
	const { opciones } = ListaXor.prototype;
	for (let a = 1; a < 16; a++) {
		for (let b = 1; b < 16; b++) {
			if (a !== b) {
				const { datos, extra } = opciones(a, b, a ^ b);
				const textos = Object.values(datos);
				assert.equal(new Set(textos).size, 3, `${a} y ${b}`);
				assert.equal(parseInt(textos[extra.respuesta], 2), a ^ b);
			}
		}
	}
});
