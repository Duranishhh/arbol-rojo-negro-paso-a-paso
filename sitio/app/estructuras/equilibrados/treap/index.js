import { definir, numero, presente } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, casosLimiteArbol } from '../../_comun/arbol.js';
import { TreapGiros, TreapPartir, PRIORIDAD_MAXIMA } from './modelo.js';
import { dibujarNiveles, dibujarAlturas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];
const partir = valor => ['partir', { valor }];
const unir = ['unir', {}];
const vaciar = ['vaciar', {}];

/** Parejas [valor, prioridad]. */
const conPrioridad = (...parejas) => parejas.map(([valor, prioridad]) => ['insertarCon', { valor, prioridad }]);

const { insertar: insertarSorteando, ...otras } = operacionesArbol;
const operaciones = {
	insertar: insertarSorteando,
	insertarCon: {
		titulo: 'Insertar eligiendo prioridad', ayuda: 'Para hacer pruebas: lo normal es sortearla', frecuencia: 4,
		campos: [numero(), numero('prioridad', 'Prioridad', { min: 1, max: PRIORIDAD_MAXIMA })]
	},
	...otras
};

const todos = m => m.arboles().flatMap(a => m.nodos(a.raiz));
const cumplen = mal => mal.length === 0 || mal;

const reglas = [
	{
		texto: 'De izquierda a derecha, los valores salen en orden.',
		revisar: m => cumplen(m.arboles().flatMap(a => m.nodos(a.raiz).filter((n, i, fila) => i > 0 && fila[i - 1].v > n.v)))
	},
	{ texto: 'Ningún hijo tiene más prioridad que su padre.', revisar: m => cumplen(todos(m).filter(n => n.padre && n.prioridad > n.padre.prioridad)) }
];

const vistas = {
	niveles: { titulo: 'Por niveles', dibujar: dibujarNiveles },
	alturas: { titulo: 'A la altura de su prioridad', dibujar: dibujarAlturas }
};

const EJEMPLO = [[50, 90], [30, 58], [70, 55], [40, 28], [48, 20], [20, 12], [80, 35]];
const PARA_PARTIR = [[40, 92], [20, 75], [60, 81], [10, 33], [30, 58], [50, 64], [70, 47], [35, 16], [55, 22]];
const PARA_QUITAR = [[50, 95], [30, 70], [70, 82], [20, 25], [40, 61], [60, 44], [80, 38]];
const CUATRO = [[10, 45], [20, 80], [30, 25], [40, 60]];

const casosLimite = [
	...casosLimiteArbol,
	conPrioridad([5, 10], [8, 10]),
	[...insertar(7, 7, 7, 7, 7), eliminar(7), eliminar(7), eliminar(7)],
	[...conPrioridad([10, 90], [20, 50]), eliminar(10), eliminar(20)]
];

export default definir({
	id: 'treap',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera', 'visitado', 'error'],
	comun: { vistas, reglas },
	variantes: {
		giros: {
			titulo: 'Con giros',
			resumen: 'El nodo nuevo se cuelga abajo y sube girando hasta donde diga su prioridad.',
			modelo: TreapGiros,
			dibujar: dibujarNiveles,
			operaciones,
			escenarios: [
				{ titulo: 'Insertar y subir girando', texto: 'Al 45 le toca una prioridad alta: se cuelga abajo del todo y va adelantando a sus padres.', preparar: conPrioridad(...EJEMPLO), mostrar: insertar(45), muestra: ['sorteo', 'insertar.hoja', 'subir.giro', 'subir.giro.medio', 'subir.para'] },
				{ titulo: 'Valores en orden', texto: 'Un árbol corriente se volvería una lista. Aquí el sorteo reparte los nodos, aunque lleguen de menor a mayor.', preparar: insertar(1, 2, 3, 4, 5, 6), mostrar: insertar(7, 8), muestra: ['sorteo', 'subir.giro', 'subir.para'] },
				{ titulo: 'Eliminar la raíz', texto: 'El 50 baja girando hasta quedarse sin hijos. En cada nivel sube el hijo con más prioridad.', preparar: conPrioridad(...PARA_QUITAR), mostrar: [eliminar(50)], muestra: ['eliminar.cero', 'hundir.dos', 'hundir.dos.medio', 'eliminar.abajo'] },
				{ titulo: 'Otro orden, el mismo árbol', texto: 'Cuatro nodos entran de menor a mayor. Después, los mismos cuatro, al revés. Compara cómo quedan.', preparar: conPrioridad(...CUATRO.slice(0, 3)), mostrar: [...conPrioridad(CUATRO[3]), vaciar, ...conPrioridad(...CUATRO.toReversed())], muestra: ['elegida', 'subir.giro', 'subir.raiz'] },
				{ titulo: 'Sin sorteo se estropea', texto: 'Aquí cada valor trae menos prioridad que el anterior. Nadie sube, y el árbol acaba siendo una lista.', preparar: conPrioridad([10, 90], [20, 75], [30, 60], [40, 45]), mostrar: conPrioridad([50, 30]), muestra: ['elegida', 'subir.para'] }
			],
			retos: [
				{
					titulo: 'De hoja a raíz', texto: 'Inserta un solo valor que se cuelgue debajo del 40 y termine siendo la raíz.', preparar: conPrioridad([50, 80], [30, 60], [40, 35], [70, 50]), limite: 1,
					pista: 'La raíz es siempre el nodo con más prioridad. El valor decide por dónde baja; la prioridad, hasta dónde sube.', solucion: conPrioridad([45, 95]),
					// Debajo del 40 solo se cuelga lo que va entre el 30 y el 50.
					logrado: ({ modelo }) => modelo.raiz.v >= 30 && modelo.raiz.v < 50
				},
				{
					titulo: 'El peor sorteo', texto: 'Inserta cinco valores de forma que el árbol acabe teniendo cinco niveles.', limite: 5,
					pista: 'Elige tú las prioridades: que cada nodo nuevo quede siempre debajo del anterior.', solucion: conPrioridad([10, 90], [20, 80], [30, 70], [40, 60], [50, 50]),
					logrado: ({ modelo }) => modelo.tamano === 5 && modelo.altura() === 5
				}
			],
			casosLimite
		},
		partir: {
			titulo: 'Partir y unir',
			resumen: 'Sin giros: el árbol se corta en dos por un valor y se vuelve a unir por prioridad.',
			modelo: TreapPartir,
			dibujar: dibujarNiveles,
			leyenda: { frontera: 'Rama suelta, por colocar' },
			operaciones: {
				...operaciones,
				partir: { titulo: 'Partir', ayuda: 'Separa los valores que no pasan de uno dado de los mayores', campos: [presente(m => m.valores())], frecuencia: 3 },
				unir: { titulo: 'Unir', ayuda: 'Junta los dos árboles que quedan al partir', frecuencia: 9 }
			},
			escenarios: [
				{ titulo: 'Insertar partiendo una rama', texto: 'El 45 baja hasta donde le toca por prioridad, y reparte a sus dos lados la rama que encuentra.', preparar: conPrioridad(...EJEMPLO), mostrar: insertar(45), muestra: ['llegar.izq', 'insertar.sitio', 'repartir.izq.cuelga', 'repartir.der.cuelga', 'insertar.listo'] },
				{ titulo: 'Partir en dos', texto: 'Se cortan los valores por el 32. Solo se miran los nodos de un camino: los demás van detrás de ellos.', preparar: conPrioridad(...PARA_PARTIR), mostrar: [partir(32)], muestra: ['partir.empieza', 'repartir.der.raiz', 'repartir.izq.raiz', 'repartir.izq.cuelga', 'partir.fin'] },
				{ titulo: 'Volver a unir', texto: 'Las dos raíces compiten por prioridad, nivel a nivel. El resultado es el árbol de antes del corte.', preparar: [...conPrioridad(...PARA_PARTIR), partir(32)], mostrar: [unir], muestra: ['unir.empieza', 'unir.izq', 'unir.der', 'unir.ultima', 'unir.fin'] },
				{ titulo: 'Eliminar uniendo las ramas', texto: 'Al quitar el 50 quedan dos ramas sueltas. Se unen en una sola, que ocupa su sitio.', preparar: conPrioridad(...PARA_QUITAR), mostrar: [eliminar(50)], muestra: ['eliminar.hueco', 'unir.der', 'unir.izq', 'unir.ultima'] },
				{ titulo: 'Cuando no hay nada que partir', texto: 'Con una prioridad baja, el 65 llega a un sitio libre y se cuelga sin más.', preparar: conPrioridad(...EJEMPLO), mostrar: conPrioridad([65, 8]), muestra: ['llegar.der', 'llegar.izq', 'insertar.libre'] }
			],
			retos: [
				{
					titulo: 'A partes iguales', texto: 'Parte el árbol de una sola vez en dos que tengan los mismos nodos.', preparar: conPrioridad([25, 60], [10, 88], [33, 71], [47, 93], [52, 20], [64, 45], [81, 79], [90, 30]), limite: 1,
					pista: 'No mires los niveles: cuenta los nodos de izquierda a derecha.', solucion: [partir(47)],
					logrado: ({ modelo }) => modelo.partido && modelo.nodos().length === modelo.nodos(modelo.mayores).length
				}
			],
			casosLimite: [
				...casosLimite,
				[partir(5), unir, ...insertar(5), partir(5), unir, partir(4), unir],
				[...insertar(5, 5, 5, 8), partir(5), ...insertar(1), eliminar(5), ['buscar', { valor: 5 }], ['recorrer', {}], partir(1), unir, unir],
				[...insertar(3, 6), partir(3), vaciar, unir, ...insertar(1)]
			]
		}
	}
});
