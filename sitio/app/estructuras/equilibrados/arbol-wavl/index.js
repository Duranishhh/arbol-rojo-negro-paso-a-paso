import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ArbolWAVL, diferencia, esHoja } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);

const LADOS = ['izq', 'der'];

/** Regla que tienen que cumplir todos los nodos. */
const cadaNodo = cumple => m => {
	const mal = m.nodos().filter(n => !cumple(n));
	return mal.length === 0 || mal;
};

/** Con hijos a los dos lados y los dos a diferencia 2: en un AVL no puede ocurrir. */
const holgado = n => LADOS.every(lado => n[lado] && diferencia(n, lado) === 2);

const giros = claves => claves.filter(c => c.startsWith('giro.')).length;

export default definir({
	id: 'arbol-wavl',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'error'],
	leyenda: { error: 'Diferencia prohibida', encontrado: 'Encontrado, o aquí se termina' },
	variantes: {
		ascendente: {
			titulo: 'Con arreglo hacia arriba',
			resumen: 'Se baja a insertar o eliminar y se arregla al volver hacia la raíz.',
			modelo: ArbolWAVL,
			dibujar,
			ajustes: {
				huecos: { titulo: 'Mostrar todos los huecos', inicial: false },
				niveles: { titulo: 'Contar los niveles de cada nodo', inicial: false }
			},
			contadores: { rangos: 'Cambios de rango' },
			operaciones: operacionesArbol,
			reglas: [
				{ texto: 'Cada padre tiene 1 o 2 de rango más que lo que hay a cada lado; un hueco cuenta 0.', revisar: cadaNodo(n => LADOS.every(lado => [1, 2].includes(diferencia(n, lado)))) },
				{ texto: 'Un nodo sin hijos tiene rango 1.', revisar: cadaNodo(n => !esHoja(n) || n.rango === 1) },
				reglaOrden
			],
			escenarios: [
				{ titulo: 'Insertar: subir rangos y girar', texto: 'El 5 empata con su padre. El empate sube de nivel en nivel hasta que ya no cabe, y un giro lo resuelve.', preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(5), muestra: ['insertar.choca', 'sube.uno.sigue', 'sube.caso.recto', 'giro.unico.medio'] },
				{ titulo: 'Insertar: dos giros', texto: 'El mismo árbol, pero el 35 entra por dentro y la rama que crece hace un codo.', preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(35), muestra: ['sube.caso.codo', 'giro.primero', 'giro.segundo.medio', 'sube.rangos.codo'] },
				{ titulo: 'Eliminar bajando rangos', texto: 'Al quitar el 10 no se mueve nadie: basta con bajar rangos hasta la raíz.', preparar: [...insertar(15, 55, 20, 60, 10, 30, 70), ...eliminar(30)], mostrar: eliminar(10), muestra: ['baja.hoja.sigue', 'baja.dos.raiz'] },
				{ titulo: 'Eliminar con dos giros', texto: 'Tras bajar un rango aparece una diferencia 3 que ya no se puede arreglar cambiando números.', preparar: insertar(75, 80, 45, 70, 35, 30, 50), mostrar: eliminar(30), muestra: ['baja.hoja.sigue', 'baja.caso.codo', 'baja.rangos.codo'] },
				{ titulo: 'Diferencia 2 a los dos lados', texto: 'Al quitar el 60, el 20 acaba con rango 3 y solo dos niveles. En un AVL, donde se cuentan niveles, eso no puede pasar.', preparar: insertar(40, 20, 60, 10), mostrar: eliminar(60), muestra: ['quitado.tres', 'baja.caso.recto', 'baja.rangos.hoja'] },
				{ titulo: 'Aquí un AVL tendría que girar', texto: 'Al quitar el 85, la rama derecha se queda en dos niveles y la izquierda sigue con cuatro: un AVL giraría en la raíz. Aquí ninguna diferencia pasa de 2 y no hay nada que arreglar.', preparar: insertar(55, 5, 65, 30, 10, 85, 50, 15, 45, 60, 95, 25), mostrar: eliminar(85), muestra: ['quitado.cabe'] }
			],
			retos: [
				{
					titulo: 'Lo que un AVL no puede tener', texto: 'Consigue un nodo con dos hijos, los dos a diferencia 2.', limite: 5,
					pista: 'Insertando no sale nunca. Haz un árbol de cuatro valores y quita el que está solo en su lado.', solucion: [...insertar(40, 20, 60, 10), ...eliminar(60)],
					logrado: ({ modelo }) => modelo.nodos().some(holgado)
				},
				{
					titulo: 'Bajar la raíz sin girar', texto: 'Elimina dos valores de modo que la raíz acabe con un rango menos y no haya ningún giro.', preparar: insertar(50, 80, 70, 30, 40, 20, 90), limite: 2,
					pista: 'Empieza por la rama más alta: su primer nodo tiene que quedar con diferencia 2 a los dos lados.', solucion: eliminar(80, 30),
					logrado: ({ modelo, claves }) => modelo.raiz?.rango === 3 && giros(claves) === 0
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[...insertar(5, 8), ...eliminar(5, 8)],
				[...insertar(2, 1), ...eliminar(1)],
				[...insertar(40, 20, 60, 10), ...eliminar(60, 10, 40)],
				[...insertar(7, 7, 7, 7, 7), ...eliminar(7, 7)],
				// Bajar rangos y que el problema siga subiendo pide árboles grandes: el azar casi nunca los encuentra.
				[...insertar(35, 30, 55, 40, 25, 90, 65), ...eliminar(40, 90)],
				[...insertar(26, 24, 62, 5, 8, 38, 72, 71, 73, 88, 98, 21, 97), ...eliminar(26, 24)],
				[...insertar(90, 40, 80, 85, 47, 67, 74, 62, 82, 68, 91, 21), ...eliminar(21, 80)],
				[...insertar(32, 64, 28, 98, 76, 37, 54, 88, 59, 57, 65, 23, 26, 85, 42, 78, 15, 49, 84, 52), ...eliminar(85, 98)]
			]
		}
	}
});
