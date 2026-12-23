import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Hierholzer, Fleury } from './modelo.js';
import { dibujarConPila, dibujarTrazo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const recorrer = origen => ['recorrer', { origen }];
const comprobar = ['comprobar', {}];
const unir = (de, a) => ['conectar', { de, a }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitar = letras => [...letras].map(v => ['quitarVertice', { vertice: v }]);
const cumplen = mal => mal.length === 0 || mal;

const operaciones = {
	recorrer: { titulo: 'Buscar recorrido', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Elige por dónde empezar. También puedes tocar un vértice.' },
	comprobar: { titulo: 'Comprobar si existe', frecuencia: 3, ayuda: 'Solo mira si se puede, sin construir el recorrido.' },
	...operacionesEditar()
};

// ---- Reglas ---------------------------------------------------------------------

const unaVezCadaArista = {
	texto: 'Ninguna arista se cruza dos veces.',
	revisar: m => cumplen(m.usadas.filter((id, i) => m.usadas.indexOf(id) !== i))
};

/** Las paradas que no están unidas a la anterior por la arista que dicen. */
const saltos = (m, paradas) => paradas.slice(1).filter((parada, i) => {
	const e = m.aristas.find(x => x.id === parada.arista);
	const anterior = paradas[i].v;
	return !e || !((e.de === anterior && e.a === parada.v) || (!m.dirigido && e.a === anterior && e.de === parada.v));
});
const sinSaltos = {
	texto: 'En el recorrido, cada vértice está unido al siguiente por una arista.',
	revisar: m => cumplen(saltos(m, m.recorrido))
};
const pilaSinSaltos = {
	texto: 'La pila y el recorrido son caminos: cada vértice está unido al siguiente por una arista.',
	revisar: m => cumplen([...saltos(m, m.pila), ...saltos(m, m.recorrido)])
};
const nadaPendiente = {
	texto: 'A un vértice que ya se ha sacado de la pila no le quedan aristas sin usar, salvo que siga también en ella.',
	revisar: m => cumplen(m.recorrido.filter(p => m.libres(p.v).length > 0 && !m.pila.some(q => q.v === p.v)))
};
const todoAlAlcance = {
	texto: 'Desde donde estamos se puede llegar a todas las aristas sin usar.',
	revisar: m => {
		if (m.recorrido.length === 0) {
			return true;
		}
		const cerca = m.alcanzables(m.recorrido.at(-1).v);
		return cumplen(m.aristas.filter(e => !m.usadas.includes(e.id) && !cerca.includes(e.de)).map(e => e.id));
	}
};

// ---- Lo que comparten las pruebas de las dos variantes ----------------------------

const casosLimite = [
	...casosLimiteGrafo,
	[recorrer('Z'), ...quitar('ABCD'), comprobar, recorrer('E'), ...quitar('E'), comprobar, recorrer('E')],
	[['agregarVertice', {}], recorrer('F'), unir('A', 'B'), unir('B', 'A'), recorrer('C')],
	[...quitar('CDE'), recorrer('B'), unir('A', 'B'), recorrer('B'), unir('A', 'B')]
];

// ---- Variantes ------------------------------------------------------------------

export default definir({
	id: 'euleriano',
	textos,
	guia,
	comun: { arrastrar, operaciones, casosLimite },
	variantes: {
		hierholzer: {
			titulo: 'Hierholzer',
			resumen: 'Avanza hasta atascarse y después retrocede con una pila, intercalando los rodeos que faltaban. Cada arista se cruza una vez.',
			modelo: Hierholzer,
			dibujar: dibujarConPila,
			estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'encontrado', 'descartado', 'solucion', 'error', 'borrar'],
			leyenda: { comparando: 'Principio y final', frontera: 'Cruzada, sin puesto aún', visitado: 'Al alcance', descartado: 'No sirve de salida', solucion: 'Con su puesto definitivo', error: 'Lo hace imposible', encontrado: 'Principio y final' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS, dirigido: false }),
			contadores: { aristas: 'Aristas cruzadas' },
			costes: [
				{ operacion: 'Comprobar si existe', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de aristas. Se cuentan los grados y se mira si hay una sola pieza.' },
				{ operacion: 'Construir el recorrido', medio: 'V + A', peor: 'V + A', porque: 'Cada arista se cruza una vez al avanzar y se escribe una vez al retroceder.' }
			],
			memoria: 'una marca por arista y la pila, que puede llegar a tener una entrada más que aristas hay.',
			reglas: [unaVezCadaArista, pilaSinSaltos, nadaPendiente],
			escenarios: [
				{ titulo: 'Un rodeo que se intercala', texto: 'Saliendo de A se vuelve enseguida a A, y falta medio dibujo. Fíjate en cómo se arregla sin empezar de nuevo.', mostrar: [recorrer('A')], muestra: ['grados.pares', 'piezas.una', 'pila.atasco', 'pila.saca', 'pila.rodeo', 'pila.vacia', 'fin.circuito'] },
				{ titulo: 'La casa de un solo trazo', texto: 'Se puede dibujar sin levantar el lápiz, pero no empezando por el tejado.', parametros: { ejemplo: 'casa' }, mostrar: [recorrer('A')], muestra: ['grados.dos', 'salida.par', 'pila.avanza', 'fin.camino'] },
				{ titulo: 'Los puentes de Königsberg', texto: '¿Se puede dar un paseo que cruce los siete puentes una sola vez? Con esta pregunta empezó la teoría de grafos.', parametros: { ejemplo: 'puentes' }, mostrar: [recorrer('A')], muestra: ['grados.impares'] },
				{ titulo: 'Grados pares, pero en dos piezas', texto: 'Mirar solo los grados engaña.', parametros: { ejemplo: 'aparte' }, mostrar: [recorrer('A')], muestra: ['grados.pares', 'piezas.separadas'] },
				{ titulo: 'Reconstruir una cadena de ADN', texto: 'Cada flecha es un trozo de tres letras: la de AT a TG es ATG. Un camino que las use todas junta los trozos en una sola cadena.', parametros: { ejemplo: 'adn', dirigido: true }, mostrar: [recorrer('AT')], muestra: ['flechas.dos', 'pila.atasco', 'pila.rodeo', 'fin.camino'] }
			],
			retos: [
				{
					titulo: 'Un puente más', texto: 'Construye un puente nuevo en Königsberg para que el paseo sea posible, y recórrelo.', parametros: { ejemplo: 'puentes' }, limite: 2,
					pista: 'Sobran dos vértices de grado impar. Una arista entre dos de ellos los vuelve pares.', solucion: [unir('B', 'C'), recorrer('A')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 4 && modelo.aristas.length === 8 && claves.includes('fin.camino')
				},
				{
					titulo: 'La casa, de ida y vuelta', texto: 'Quita una sola arista de la casa para que el recorrido acabe donde empezó.', parametros: { ejemplo: 'casa' }, limite: 2,
					pista: 'Para que haya circuito no puede quedar ningún grado impar. Mira cuáles lo son ahora.', solucion: [cortar('D', 'E'), recorrer('A')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 5 && modelo.aristas.length === 7 && claves.includes('fin.circuito')
				}
			],
			casosLimite: [...casosLimite, { parametros: { dirigido: true }, acciones: [recorrer('B'), ['agregarVertice', {}], recorrer('F')] }]
		},
		fleury: {
			titulo: 'Fleury',
			resumen: 'Un solo trazo, sin volver atrás: antes de cruzar una arista comprueba que no sea un puente, salvo que sea la única salida. Es más fácil de explicar, pero más lento.',
			modelo: Fleury,
			dibujar: dibujarTrazo,
			estados: ['activo', 'comparando', 'nuevo', 'visitado', 'encontrado', 'descartado', 'solucion', 'error', 'borrar'],
			leyenda: { comparando: 'Principio y final, o adonde lleva el puente', visitado: 'Al alcance', descartado: 'No sirve, o se deja para luego', error: 'Lo hace imposible', encontrado: 'Principio y final', solucion: 'Ya cruzada' },
			parametros: parametrosGrafo({ ejemplos: Object.fromEntries(Object.entries(GRAFOS).filter(([id]) => id !== 'adn')), inicial: 'pesa' }),
			contadores: { aristas: 'Aristas cruzadas', miradas: 'Aristas miradas buscando puentes' },
			costes: [
				{ operacion: 'Comprobar si existe', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de aristas. Se cuentan los grados y se mira si hay una sola pieza.' },
				{ operacion: 'Construir el recorrido', medio: 'A²', peor: 'A²', porque: 'Antes de cruzar cada una hay que volver a recorrer lo que queda para saber si es un puente.' }
			],
			memoria: 'una marca por arista y, en cada comprobación, una por vértice.',
			reglas: [unaVezCadaArista, sinSaltos, todoAlAlcance],
			escenarios: [
				{ titulo: 'El puente, para luego', texto: 'Al salir de D hay tres aristas, y una de ellas no tiene vuelta.', mostrar: [recorrer('D')], muestra: ['grados.dos', 'trazo.puente', 'trazo.cruza', 'trazo.unica', 'fin.camino'] },
				{ titulo: 'Sin atascos', texto: 'Con estos dos triángulos, avanzar sin mirar puede llevar a un atasco. Aquí se evita antes de que ocurra.', parametros: { ejemplo: 'lazo' }, mostrar: [recorrer('A')], muestra: ['grados.pares', 'trazo.puente', 'fin.circuito'] },
				{ titulo: 'La casa de un solo trazo', texto: 'Solo se puede empezar por una de las dos esquinas de abajo.', parametros: { ejemplo: 'casa' }, mostrar: [recorrer('D')], muestra: ['grados.dos', 'trazo.cruza', 'fin.camino'] },
				{ titulo: 'Un vértice suelto no estorba', texto: 'Se añade un vértice sin aristas. El recorrido pasa por las aristas, no por los vértices.', parametros: { ejemplo: 'lazo' }, preparar: [['agregarVertice', {}]], mostrar: [comprobar], muestra: ['piezas.sueltos'] }
			],
			retos: [
				{
					titulo: 'Sin ningún puente', texto: 'Añade una arista a los dos triángulos unidos para que se puedan recorrer volviendo al punto de partida.', limite: 2,
					pista: 'Hay dos vértices de grado impar, y entre los mismos dos vértices caben dos aristas.', solucion: [unir('C', 'D'), recorrer('A')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 6 && modelo.aristas.length === 8 && claves.includes('fin.circuito')
				}
			],
			casosLimite: [...casosLimite, [unir('A', 'B'), unir('A', 'B'), cortar('A', 'B'), cortar('A', 'B'), cortar('A', 'B')]]
		}
	}
});
