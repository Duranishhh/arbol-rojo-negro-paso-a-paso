import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ListaCursores, NADIE } from './modelo.js';
import { dibujarAmbas, dibujarSoloTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alInicio = (...valores) => valores.map(valor => ['insertarInicio', { valor }]);
const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const detras = (de, valor) => ['insertarDetras', { valor, de }];
const existente = (extra = {}) => presente(m => m.datos.map(c => c.v), extra);

export default definir({
	id: 'lista-cursores',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	variantes: {
		libres: {
			titulo: 'Con lista de libres',
			resumen: 'Los datos y las casillas sin usar forman dos listas en el mismo arreglo.',
			modelo: ListaCursores,
			dibujar: dibujarAmbas,
			vistas: { ambas: { titulo: 'El arreglo y las listas', dibujar: dibujarAmbas }, tabla: { titulo: 'Solo el arreglo', dibujar: dibujarSoloTabla } },
			vistaMovil: 'tabla',
			leyenda: { error: 'Algo se ha acabado o se ha perdido' },
			parametros: { capacidad: { titulo: 'Casillas', min: 4, max: 8, inicial: 6 } },
			operaciones: {
				insertarInicio: { titulo: 'Insertar al inicio', principal: true, campos: [numero()] },
				insertarFinal: { titulo: 'Insertar al final', campos: [numero()] },
				insertarDetras: { titulo: 'Insertar detrás de…', campos: [numero(), existente({ nombre: 'de', titulo: 'Detrás de' })], ayuda: 'Lo pone justo detrás de un dato que ya esté en la lista.' },
				buscar: { titulo: 'Buscar', campos: [existente()] },
				eliminar: { titulo: 'Eliminar', campos: [existente()], ayuda: 'Quita el primero que tenga ese valor.' },
				eliminarSinDevolver: { titulo: 'Eliminar sin devolver', campos: [existente()], frecuencia: 2, ayuda: 'Qué pasaría si la casilla no volviera con las libres.' },
				recorrer: { titulo: 'Recorrer' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada casilla está en la lista o entre las libres, nunca en las dos.',
					revisar: m => {
						const [datos, libres] = [m.datos, m.libres];
						const mal = m.casillas.filter(c => datos.includes(c) === libres.includes(c));
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Siguiendo los números, las dos listas acaban en −1.',
					revisar: m => {
						const mal = [m.datos, m.libres].map(camino => camino.at(-1)).filter(c => c && c.sig !== NADIE);
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{ titulo: 'La casilla que vuelve es la primera en usarse', texto: 'Sale el 20 y entra el 40 en su misma casilla, pero en otro puesto de la lista.', preparar: alFinal(10, 20, 30), mostrar: [...eliminar(20), ...alInicio(40)], muestra: ['eliminar.enMedio', 'devolver.primera', 'tomar.primera', 'insertar.alInicio'] },
				{ titulo: 'Insertar en medio sin mover a nadie', texto: 'En la lista, el 25 va justo detrás del 20. En el arreglo, está en la casilla 3.', preparar: alFinal(10, 20, 30), mostrar: [detras(20, 25)], muestra: ['buscar.salta', 'insertar.copiaSiguiente', 'insertar.enMedio'] },
				{ titulo: 'Dos órdenes distintos', texto: 'La lista está ordenada. Las casillas, no.', preparar: [...alInicio(30, 10), detras(10, 20), ...alFinal(40)], mostrar: [['recorrer', {}]], muestra: ['recorrer.visita', 'recorrer.fin'] },
				{ titulo: 'Se acaban las casillas', texto: 'Aunque sea una lista enlazada, el arreglo no crece.', parametros: { capacidad: 4 }, preparar: alFinal(17, 43, 29), mostrar: alFinal(55, 80), muestra: ['tomar.ultima', 'final.llega', 'lleno'] },
				{ titulo: 'La casilla perdida', texto: 'Quitar el dato no basta: hay que devolver su casilla.', preparar: alFinal(16, 34, 22), mostrar: [['eliminarSinDevolver', { valor: 34 }]], muestra: ['mal.perdida', 'devolver.enlaza'] },
				{ titulo: 'Vaciarla de golpe', texto: 'La lista entera se engancha delante de las libres.', preparar: alInicio(38, 24, 15), mostrar: [['vaciar', {}]], muestra: ['vaciar.llega', 'vaciar.une', 'vaciar.libre', 'vaciar.fin'] }
			],
			retos: [
				{
					titulo: 'Elegir la casilla', texto: 'Consigue que el 99 quede guardado en la casilla 1.', preparar: alFinal(15, 26, 37), limite: 2,
					pista: 'Un dato nuevo cae siempre en la primera libre. ¿Cómo haces que sea la 1?', solucion: [...eliminar(26), ...alInicio(99)],
					logrado: ({ modelo }) => modelo.casillas[1].v === 99
				},
				{
					titulo: 'Al revés que las casillas', texto: 'Con el arreglo vacío, haz que la lista se lea 10, 20, 30 y que esos datos estén en las casillas 2, 1 y 0.', limite: 3,
					pista: 'El primero que insertes caerá en la casilla 0. ¿Cuál tiene que ser?', solucion: alInicio(30, 20, 10),
					logrado: ({ modelo }) => modelo.datos.map(c => `${c.v}:${c.n}`).join() === '10:2,20:1,30:0'
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['recorrer', {}], ['vaciar', {}], detras(1, 2), ...alInicio(4), ...eliminar(4)],
				[...alFinal(1, 2, 3, 4, 5, 6, 7), ...eliminar(6, 1), detras(3, 8), ['buscar', { valor: 99 }], ['eliminarSinDevolver', { valor: 2 }]],
				[...alInicio(1, 2, 3, 4, 5, 6), ['vaciar', {}], ...alFinal(9), ['recorrer', {}]],
				[...alFinal(-999, 999, 5, 5), ...eliminar(5), detras(5, 5)],
				[...alFinal(5, 7, 5), ...eliminar(7), ['vaciar', {}], ...alFinal(8), ['recorrer', {}], ['vaciar', {}]],
				{ parametros: { capacidad: 4 }, acciones: [...alFinal(1, 2, 3, 4), ['vaciar', {}], ...alInicio(7)] }
			]
		}
	}
});
