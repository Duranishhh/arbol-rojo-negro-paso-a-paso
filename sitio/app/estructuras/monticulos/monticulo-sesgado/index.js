import { definir, numero, lista } from '../../../nucleo/definir.js';
import { MonticuloSesgado, CAPACIDAD, caminoDerecho } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const fusionar = (...valores) => ['fusionar', { valores }];
const extraer = ['extraer', {}];

const comparaciones = claves => claves.filter(c => /^fusion\.(menor|empate)/.test(c)).length;

export default definir({
	id: 'monticulo-sesgado',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'De mínimos: en la raíz está el menor, y los hijos se cambian de lado en cada fusión.',
			modelo: MonticuloSesgado,
			dibujar,
			leyenda: { activo: 'Lo que se acaba de colocar o soltar', comparando: 'Ha perdido la comparación y espera', encontrado: 'La raíz: el menor' },
			ajustes: { trabajo: { titulo: 'Comparaciones de cada operación', inicial: false } },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Fusiona con un montículo de un nodo' },
				extraer: { titulo: 'Sacar el menor', ayuda: 'Quita la raíz y fusiona sus dos subárboles' },
				consultar: { titulo: 'Consultar', ayuda: 'Mira el menor sin sacarlo' },
				fusionar: {
					titulo: 'Fusionar con otro', ayuda: 'Une un segundo montículo hecho con estos valores',
					campos: [lista('valores', 'Valores del otro', { maximo: 8, proponer: (m, azar) => Array.from({ length: azar.entre(2, 5) }, () => azar.entre(1, 99)) })]
				},
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada padre es menor o igual que sus hijos.',
					revisar: m => {
						const mal = m.nodos().flatMap(n => [n.izq, n.der].filter(h => h && h.v < n.v));
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Todo cuelga de una sola raíz.',
					revisar: m => m.raices().length <= 1 || m.raices()
				}
			],
			escenarios: [
				{
					titulo: 'Fusionar dos montículos', texto: 'Gana la raíz menor, y lo que tenía a la izquierda pasa a la derecha. Así hasta que uno se acaba.',
					preparar: insertar(10, 4, 15, 7, 20), mostrar: [fusionar(6, 12, 9, 25)], muestra: ['fusion.separa', 'fusion.cruza', 'fusion.fin']
				},
				{
					titulo: 'Insertar es fusionar', texto: 'El valor nuevo es un montículo de un solo nodo.',
					preparar: insertar(5, 12, 8, 20, 17), mostrar: insertar(10), muestra: ['insertar.nuevo', 'fusion.menor']
				},
				{
					titulo: 'Sacar el menor', texto: 'Sin la raíz quedan dos montículos, y se fusionan.',
					preparar: insertar(3, 9, 5, 14, 11, 8, 20), mostrar: [extraer], muestra: ['extraer.dos', 'fusion.separa']
				},
				{
					titulo: 'Una cara y otra barata', texto: 'El camino derecho tiene 5 nodos y la primera inserción los recorre todos. La siguiente ya encuentra uno corto.',
					ajustes: { trabajo: true }, preparar: insertar(14, 40, 18, 12, 31, 9, 24, 6, 15), mostrar: insertar(45, 48), muestra: ['fusion.menor', 'fusion.hoja']
				},
				{
					titulo: 'Una cadena no es un problema', texto: 'Al insertar valores cada vez menores sale una cadena. Pero va por la izquierda, y las fusiones bajan por la derecha.',
					preparar: insertar(50, 40, 30, 20), mostrar: [...insertar(10), extraer], muestra: ['fusion.hoja', 'extraer.unHijo']
				},
				{
					titulo: 'Valores cada vez mayores', texto: 'Cada uno baja por la derecha, pero el cambio de lado los va repartiendo.',
					preparar: insertar(1, 2, 3, 4, 5), mostrar: insertar(6, 7), muestra: ['fusion.cruza', 'fusion.fin']
				}
			],
			retos: [
				{
					titulo: 'La más cara', texto: 'Inserta un solo valor que obligue a hacer 5 comparaciones.', preparar: insertar(30, 26, 34, 16, 21, 12, 15, 5, 25), limite: 1,
					pista: 'Tiene que perder contra todos los del camino derecho.', solucion: insertar(60), logrado: ({ claves }) => claves.includes('insertar.nuevo') && comparaciones(claves) === 5
				},
				{
					titulo: 'Una cadena', texto: 'Con cuatro valores, consigue que ningún nodo tenga hijo derecho.', limite: 4,
					pista: 'Si el que llega es menor que la raíz, todo lo demás se cuelga a su izquierda.', solucion: insertar(40, 30, 20, 10),
					logrado: ({ modelo }) => modelo.tamano === 4 && modelo.nodos().every(n => caminoDerecho(n).length === 1)
				}
			],
			casosLimite: [
				[extraer, ['consultar', {}], ...insertar(5), ['consultar', {}], extraer, extraer],
				[...insertar(3, 3, 3, 3, 3), fusionar(3, 3, 3), extraer, extraer, extraer],
				Array.from({ length: CAPACIDAD + 1 }, (_, i) => ['insertar', { valor: i }]),
				Array.from({ length: CAPACIDAD + 1 }, (_, i) => ['insertar', { valor: -i }]),
				[fusionar(8), fusionar(4), fusionar(9, 1, 5, 7, 2, 6, 3, 8), fusionar(1, 2, 3, 4, 5, 6), ['vaciar', {}], fusionar(2, 1)]
			]
		}
	}
});
