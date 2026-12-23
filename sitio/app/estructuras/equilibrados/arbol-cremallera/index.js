import { definir, numero, opcion } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ArbolCremallera, RANGO_MAXIMO } from './modelo.js';
import { porRangos, porNiveles } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Pares de valor y rango: así los ejemplos no dependen de la moneda. */
const conRango = (...pares) => pares.map(([valor, rango]) => ['insertarCon', { valor, rango: String(rango) }]);
const eliminar = valor => ['eliminar', { valor }];

const rangos = Array.from({ length: RANGO_MAXIMO + 1 }, (_, i) => [String(i), String(i)]);

const reglaRangos = {
	texto: 'Un hijo izquierdo tiene menos rango que su padre; uno derecho, menos o el mismo.',
	revisar: m => {
		const mal = m.nodos().flatMap(n => [n.izq?.rango >= n.rango && n.izq, n.der?.rango > n.rango && n.der]).filter(Boolean);
		return mal.length === 0 || mal;
	}
};

const ZIGZAG = conRango([60, 3], [20, 1], [80, 2], [50, 1], [10, 0], [30, 0], [40, 0], [70, 0], [90, 1]);

export default definir({
	id: 'arbol-cremallera',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera', 'visitado'],
	leyenda: { frontera: 'Rama suelta', encontrado: 'Encontrado, o ya en su sitio' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Una moneda da el rango; se inserta y se elimina sin giros.',
			modelo: ArbolCremallera,
			dibujar: porRangos,
			vistas: { rangos: { titulo: 'Por rangos', dibujar: porRangos }, niveles: { titulo: 'Por niveles', dibujar: porNiveles } },
			operaciones: {
				insertar: { ...operacionesArbol.insertar, ayuda: 'Una moneda decide el rango' },
				insertarCon: { titulo: 'Insertar con rango', campos: [numero(), opcion('rango', 'Rango', rangos)], ayuda: 'Eliges tú el rango, sin moneda' },
				buscar: operacionesArbol.buscar,
				eliminar: operacionesArbol.eliminar,
				recorrer: operacionesArbol.recorrer,
				vaciar: operacionesArbol.vaciar
			},
			reglas: [reglaRangos, reglaOrden],
			escenarios: [
				{ titulo: 'Abrir la cremallera', texto: 'El 35 tiene más rango que el 20 y ocupa su sitio. El camino de debajo se reparte: menores a un lado, mayores al otro.', preparar: ZIGZAG, mostrar: conRango([35, 2]), muestra: ['para.rango', 'abre.menores', 'abre.cruza.mayores', 'abre.cruza.menores', 'abre.fin'] },
				{ titulo: 'Cerrar la cremallera', texto: 'Al quitar el 35 se deshace lo anterior: sus dos ramas se unen en un solo camino.', preparar: [...ZIGZAG, ...conRango([35, 2])], mostrar: [eliminar(35)], muestra: ['eliminar.quita', 'cierra.primero.empate', 'cierra.cruza.rango', 'cierra.ultimo', 'cierra.fin'] },
				{ titulo: 'Una raíz nueva', texto: 'El 45 supera en rango a todos: pasa a ser la raíz y el corte recorre el árbol de arriba abajo.', preparar: conRango([70, 3], [60, 2], [20, 1], [30, 1], [50, 0], [10, 0], [90, 1]), mostrar: conRango([45, 4]), muestra: ['abre.mayores', 'abre.sigue.mayores', 'abre.cruza.menores', 'abre.sigue.menores', 'abre.cruza.mayores'] },
				{ titulo: 'Rangos empatados', texto: 'En un empate va arriba el menor. El 50 pasa por debajo del 30, pero por encima del 70.', preparar: conRango([30, 2], [70, 2], [10, 1], [60, 1], [90, 0]), mostrar: conRango([50, 2]), muestra: ['baja.empate', 'para.empate'] },
				{ titulo: 'A cara o cruz', texto: 'Valores que llegan en orden. En un árbol corriente harían una lista; aquí la moneda los reparte.', preparar: insertar(10), mostrar: insertar(20, 30), muestra: ['rango.nace', 'rango.cara', 'rango.cruz'] }
			],
			retos: [
				{
					titulo: 'Tres niveles, sin moneda', texto: 'Inserta 1, 2, 3, 4, 5, 6 y 7 en ese orden, eligiendo sus rangos, y consigue un árbol de solo tres niveles.', limite: 7,
					pista: 'El 4 tiene que acabar arriba del todo. Y a la izquierda no se admiten empates.', solucion: conRango([1, 0], [2, 1], [3, 0], [4, 2], [5, 0], [6, 1], [7, 0]),
					logrado: ({ modelo }) => modelo.valores().join() === '1,2,3,4,5,6,7' && modelo.altura() === 3
				},
				{
					titulo: 'Tres cambios de lado', texto: 'Inserta un solo valor de forma que, al abrir la cremallera, tres nodos tengan que pasar al otro lado.', preparar: ZIGZAG, limite: 1,
					pista: 'Hace falta un valor que quede en mitad del camino más torcido, con rango suficiente para ponerse encima de él.', solucion: conRango([35, 2]),
					logrado: ({ claves }) => claves.filter(c => c.startsWith('abre.cruza')).length >= 3
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				// Tantas tiradas que alguna llega al rango máximo.
				Array.from({ length: 6 }, () => [...insertar(...Array.from({ length: 20 }, (_, i) => i)), ['vaciar', {}]]).flat(),
				[...insertar(7, 7, 7, 7), eliminar(7), eliminar(7), eliminar(7), eliminar(7)],
				[...conRango([5, 2], [5, 2], [5, 3], [5, 0]), eliminar(5), eliminar(5)],
				[...conRango([9, 1], [5, 0], [5, 2]), eliminar(5), eliminar(5)],
				[...conRango([5, 1], [3, 0]), eliminar(5), eliminar(3)],
				[...conRango([50, 4], [20, 1], [80, 1], [40, 1], [60, 0]), eliminar(50)],
				[...conRango([50, 5], [20, 3], [30, 2], [40, 1], [80, 1], [70, 0]), eliminar(50)]
			]
		}
	}
});
