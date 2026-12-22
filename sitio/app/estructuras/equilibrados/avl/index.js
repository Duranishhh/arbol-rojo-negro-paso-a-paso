import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ArbolAVL } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];

/** Regla que tienen que cumplir todos los nodos. */
const cadaNodo = cumple => m => {
	const mal = m.nodos().filter(n => !cumple(n, m.altura(n.der) - m.altura(n.izq)));
	return mal.length === 0 || mal;
};

const arreglos = claves => claves.filter(c => c.startsWith('caso.')).length;

export default definir({
	id: 'avl',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera', 'visitado', 'error'],
	leyenda: { frontera: 'Falta revisarlo', error: 'Se inclina demasiado', encontrado: 'Encontrado, o aquí se termina' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Cada nodo anota cuánto se inclina y se arregla al volver hacia la raíz.',
			modelo: ArbolAVL,
			dibujar,
			ajustes: { alturas: { titulo: 'Altura debajo de cada nodo', inicial: false } },
			contadores: { factores: 'Factores calculados' },
			operaciones: operacionesArbol,
			reglas: [
				{ texto: 'En cada nodo, una rama tiene como mucho un nivel más que la otra.', revisar: cadaNodo((n, factor) => Math.abs(factor) <= 1) },
				{ texto: 'El número junto a cada nodo es su factor: niveles a la derecha menos niveles a la izquierda.', revisar: cadaNodo((n, factor) => n.factor === factor) },
				reglaOrden
			],
			escenarios: [
				{ titulo: 'Un giro: izquierda-izquierda', texto: 'El 5 alarga la rama de fuera y la raíz se inclina demasiado.', preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(5), muestra: ['crece.rompe', 'caso.II', 'giro.unico.medio'] },
				{ titulo: 'Dos giros: izquierda-derecha', texto: 'El mismo árbol, pero el 35 entra por dentro y la rama larga hace un codo.', preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(35), muestra: ['caso.ID', 'giro.primero', 'giro.segundo.medio'] },
				{ titulo: 'Valores en orden', texto: 'Un árbol corriente se volvería una lista. Este va girando y acaba con todos sus niveles llenos.', preparar: insertar(1, 2, 3, 4, 5), mostrar: insertar(6, 7), muestra: ['caso.DD', 'giro.unico', 'giro.unico.medio'] },
				{ titulo: 'Cuándo se deja de subir', texto: 'El 30 solo rellena la rama corta. El 80 hace un codo del otro lado, derecha-izquierda. La raíz no se entera de ninguno.', preparar: insertar(50, 20, 70, 10, 90), mostrar: insertar(30, 80), muestra: ['crece.para', 'caso.DI', 'crece.arreglado.para'] },
				{ titulo: 'Eliminar un nodo con dos hijos', texto: 'Su sitio lo ocupa el mayor de los menores. Después, un hijo con factor 0 permite parar pronto.', preparar: insertar(40, 20, 60, 10, 30, 50, 70, 5, 15), mostrar: [eliminar(40)], muestra: ['eliminar.copia', 'caso.II.empate', 'mengua.arreglado.para'] },
				{ titulo: 'Un borrado que llega a la raíz', texto: 'Al quitar el 18 se para enseguida. Quedan los nodos justos para esa altura, y quitar el 45 obliga a dos arreglos.', preparar: insertar(40, 25, 50, 15, 35, 45, 55, 10, 20, 30, 60, 5, 18), mostrar: [eliminar(18), eliminar(45)], muestra: ['mengua.sigue', 'mengua.para', 'mengua.arreglado.sigue', 'mengua.arreglado.raiz'] }
			],
			retos: [
				{
					titulo: 'Siete valores sin un solo giro', texto: 'Inserta siete valores, los que quieras, sin que el árbol tenga que girar.', limite: 7,
					pista: 'Empieza por el de en medio y ve llenando el árbol nivel a nivel.', solucion: insertar(40, 20, 60, 10, 30, 50, 70),
					logrado: ({ modelo, claves }) => modelo.tamano === 7 && arreglos(claves) === 0
				},
				{
					titulo: 'Un borrado, dos arreglos', texto: 'Elimina un solo valor de forma que haya que arreglar el árbol dos veces.', preparar: insertar(50, 30, 80, 20, 40, 60, 100, 10, 70, 90, 110, 120), limite: 1,
					pista: 'Busca la hoja que está más cerca de la raíz.', solucion: [eliminar(40)], logrado: ({ claves }) => arreglos(claves) === 2
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[...insertar(5, 8), eliminar(5), eliminar(8)],
				[...insertar(2, 1), eliminar(1)],
				[...insertar(40, 20, 60, 10, 30), eliminar(60)],
				[...insertar(40, 20, 60, 50, 70), eliminar(20)],
				[...insertar(7, 7, 7, 7, 7), eliminar(7), eliminar(7)]
			]
		}
	}
});
