import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ArbolBiselado } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const buscar = (...valores) => valores.map(valor => ['buscar', { valor }]);
const eliminar = valor => ['eliminar', { valor }];
const CADENA = insertar(10, 20, 30, 40, 50, 60, 70);

export default definir({
	id: 'splay',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera', 'visitado'],
	leyenda: { activo: 'El que sube, o lo que acaba de cambiar', frontera: 'Los que giran con él', encontrado: 'Encontrado, o ya en la raíz' },
	variantes: {
		ascendente: {
			titulo: 'Ascendente',
			resumen: 'Baja buscando y después sube por el mismo camino, de dos en dos niveles.',
			modelo: ArbolBiselado,
			dibujar,
			ajustes: { niveles: { titulo: 'Nivel de cada nodo', inicial: false } },
			operaciones: operacionesArbol,
			reglas: [
				{
					texto: 'El último nodo al que se ha llegado, al buscar o al insertar, es la raíz.',
					revisar: m => !m.tocado || m.tocado === m.raiz || [m.tocado]
				},
				reglaOrden
			],
			escenarios: [
				{
					titulo: 'Insertar y subir a la raíz', texto: 'El 45 entra abajo del todo. Sube primero en zigzag y después en línea.',
					preparar: insertar(10, 60, 50, 30, 40, 20, 80, 70), mostrar: insertar(45), muestra: ['insertar.hoja', 'caso.codo', 'giro.codo.segundo', 'caso.linea', 'giro.linea.primero', 'fin.cambia']
				},
				{
					titulo: 'Un camino largo se acorta', texto: 'Insertar en orden deja una cadena. Buscar el 10 obliga a recorrerla entera, pero el árbol pasa de 7 a 5 niveles.',
					preparar: CADENA, mostrar: buscar(10), muestra: ['buscar.si', 'caso.linea', 'giro.linea.segundo.medio', 'fin.cambia']
				},
				{
					titulo: 'Lo que se usa se queda cerca', texto: 'El 30 sube a la raíz. Aunque después se busque el 50, el 30 sigue arriba, a un solo giro de volver.',
					preparar: insertar(80, 70, 40, 60, 20, 30, 10, 50), mostrar: buscar(30, 50, 30), muestra: ['caso.codo', 'caso.uno', 'giro.uno.medio']
				},
				{
					titulo: 'Buscar un valor que no está', texto: 'El 45 no está, pero el camino se ha recorrido igual: sube el último visitado.',
					preparar: insertar(10, 40, 80, 70, 50, 20, 30, 60), mostrar: buscar(45), muestra: ['buscar.no', 'caso.codo']
				},
				{
					titulo: 'Eliminar: partir y unir', texto: 'El 50 sube a la raíz y se quita. Quedan dos árboles, y el 40 sube en el suyo para poder unirlos.',
					preparar: insertar(80, 10, 60, 40, 30, 20, 50, 70), mostrar: [eliminar(50)], muestra: ['eliminar.partir', 'unir.buscar', 'unir.hueco', 'unir.cuelga']
				}
			],
			retos: [
				{
					titulo: 'Una cadena, a propósito', texto: 'Inserta siete valores de forma que el árbol quede con siete niveles, uno por nodo.', limite: 7,
					pista: 'El último en llegar siempre queda en la raíz. ¿Y si es mayor que todos los de antes?', solucion: CADENA,
					logrado: ({ modelo }) => modelo.tamano === 7 && modelo.altura() === 7
				},
				{
					titulo: 'De siete niveles a tres', texto: 'El árbol es una cadena. Déjalo en tres niveles, con todos sus valores, usando solo tres búsquedas.', preparar: CADENA, limite: 3,
					pista: 'Empieza por el fondo, que es lo que más acorta, y termina con el valor que quieras en la raíz.', solucion: buscar(10, 20, 40),
					logrado: ({ modelo }) => modelo.tamano === 7 && modelo.altura() === 3
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[...insertar(5, 8), eliminar(5), eliminar(8)],
				[...insertar(8, 5), eliminar(5), eliminar(8)],
				[...insertar(10, 20, 30), eliminar(20)],
				[...insertar(30, 20, 10), eliminar(20)],
				[...CADENA, ...buscar(5, 5, 99, 99, 45), eliminar(1), eliminar(45)],
				[...insertar(7, 7, 7, 7, 7), ...buscar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7)]
			]
		}
	}
});
