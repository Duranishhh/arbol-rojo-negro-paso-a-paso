import { definir, numero, lista } from '../../../nucleo/definir.js';
import { MonticuloIzquierdista, altura, medirDistancia } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const unir = (...valores) => ['unir', { valores }];
const extraer = ['extraer', {}];

const hastaDiez = Array.from({ length: 10 }, (_, i) => i + 1);

const todosMenos = culpables => culpables.length === 0 || culpables;

const reglas = [
	{
		texto: 'Cada padre es menor o igual que sus hijos.',
		revisar: m => todosMenos(m.nodos().flatMap(n => [n.izq, n.der].filter(h => h && h.v < n.v)))
	},
	{
		texto: 'En cada nodo, la distancia de la izquierda es mayor o igual que la de la derecha.',
		revisar: m => todosMenos(m.nodos().filter(n => medirDistancia(n.izq) < medirDistancia(n.der)))
	},
	{
		texto: 'La distancia anotada en cada nodo es la que hay hasta su hueco más cercano.',
		revisar: m => todosMenos(m.nodos().filter(n => n.d !== medirDistancia(n)))
	}
];

export default definir({
	id: 'monticulo-izquierdista',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'De mínimos: la raíz es el menor valor y el lado derecho, siempre el corto.',
			modelo: MonticuloIzquierdista,
			dibujar,
			reglas,
			ajustes: { nulos: { titulo: 'Mostrar los huecos', inicial: false } },
			leyenda: { encontrado: 'La raíz, que es el mínimo', frontera: 'Falta revisarlo al subir' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Fusiona con un montículo de un solo nodo' },
				extraer: { titulo: 'Sacar el mínimo', ayuda: 'Quita la raíz y fusiona sus dos lados' },
				unir: {
					titulo: 'Fusionar con otro', ayuda: 'Une un segundo montículo hecho con estos valores',
					campos: [lista('valores', 'Valores del otro', { maximo: 8, proponer: (m, azar) => Array.from({ length: azar.entre(2, 6) }, () => azar.entre(1, 99)) })]
				},
				consultar: { titulo: 'Consultar el mínimo', ayuda: 'Mira la raíz sin sacarla' },
				vaciar: { titulo: 'Vaciar' }
			},
			escenarios: [
				{
					titulo: 'Fusionar dos montículos', texto: 'Se baja por los dos caminos derechos y se vuelve subiendo, dejando el lado corto a la derecha.',
					preparar: insertar(3, 10, 8, 21, 14, 17), mostrar: [unir(6, 12, 7, 18, 24)], muestra: ['compara', 'resto', 'vuelta.cambiados', 'fusion.fin']
				},
				{
					titulo: 'Insertar es fusionar', texto: 'El nuevo valor llega como un montículo de un nodo y baja por la derecha.',
					preparar: insertar(2, 9, 5, 16, 11), mostrar: insertar(7), muestra: ['insertar.llega', 'compara']
				},
				{
					titulo: 'Sacar el mínimo', texto: 'Al quitar la raíz quedan dos montículos sueltos, y se fusionan.',
					preparar: insertar(4, 9, 6, 15, 12, 20, 8), mostrar: [extraer], muestra: ['extraer.quedan', 'compara', 'fusion.fin']
				},
				{
					titulo: 'Una cadena que es correcta', texto: 'Cada valor es menor que los anteriores: todo cae hacia la izquierda y cada inserción cuesta una comparación.',
					preparar: insertar(30, 24), mostrar: insertar(18, 11, 5), muestra: ['arriba.sinDerecho', 'vuelta.pasa']
				},
				{
					titulo: 'En orden creciente', texto: 'Cada valor es mayor que los anteriores y baja hasta el final del camino derecho.',
					preparar: insertar(1, 2, 3, 4), mostrar: insertar(5, 6), muestra: ['cuelga.sinDerecho', 'vuelta.deja']
				}
			],
			retos: [
				{
					titulo: 'Todo a la izquierda', texto: 'Inserta 4 valores de forma que los 5 nodos queden en fila, uno debajo de otro.',
					preparar: insertar(40), limite: 4, pista: 'Un nodo sin hijo derecho aparece cuando el recién llegado queda por encima de todos.',
					solucion: insertar(30, 20, 10, 5), logrado: ({ modelo }) => modelo.tamano() === 5 && altura(modelo.raiz) === 5
				},
				{
					titulo: 'Nadie cambia de lado', texto: 'Inserta un solo valor sin que ningún nodo tenga que cambiar sus hijos de lado.',
					preparar: insertar(20, 10), limite: 1, pista: 'La raíz ya tiene un hijo a la izquierda. ¿Qué valores se colgarían a su derecha?',
					solucion: insertar(15), logrado: ({ claves }) => claves.includes('fusion.fin') && !claves.includes('vuelta.pasa') && !claves.includes('vuelta.cambiados')
				}
			],
			casosLimite: [
				[extraer, ['consultar', {}], ...insertar(5), ['consultar', {}], extraer, unir(9), unir(4), extraer, extraer, ['vaciar', {}]],
				[unir(4, 4, 4), ...insertar(4, 4), unir(4, 4), extraer, extraer, extraer, extraer, extraer, extraer, extraer],
				[...insertar(...hastaDiez), unir(20, 21, 22, 23, 24, 25), unir(20, 21, 22, 23, 24), ...insertar(9), extraer],
				[...insertar(...[...hastaDiez].reverse(), 0, -1, -2, -3, -4, -5), extraer]
			]
		}
	}
});
