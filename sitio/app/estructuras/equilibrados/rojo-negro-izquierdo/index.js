import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { RojoNegroInclinado, esRojo } from './modelo.js';
import { dibujar, dibujarDoble } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];
const quitarMenor = ['eliminarMenor', {}];

const { insertar: opInsertar, buscar, eliminar: opEliminar, ...restoOperaciones } = operacionesArbol;

/** Todo va bien si no hay culpables. */
const sinCulpables = buscarlos => m => {
	const mal = buscarlos(m);
	return mal.length === 0 || mal;
};

/** Nodos en los que una rama tiene más negros que la otra. */
function negrosDesiguales(m) {
	const mal = [];
	(function contar(n) {
		if (!n) {
			return 0;
		}
		const [izq, der] = [contar(n.izq), contar(n.der)];
		if (izq !== der) {
			mal.push(n);
		}
		return Math.max(izq, der) + (n.rojo ? 0 : 1);
	})(m.raiz);
	return mal;
}

export default definir({
	id: 'rojo-negro-izquierdo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'error'],
	leyenda: { error: 'Rojos mal puestos', borrar: 'Lo que se va a quitar', encontrado: 'Encontrado, o aquí se termina' },
	variantes: {
		clasico: {
			titulo: 'Versión 2-3',
			resumen: 'Como mucho un rojo por nodo negro, siempre a la izquierda. Se arregla al volver.',
			modelo: RojoNegroInclinado,
			dibujar: dibujarDoble,
			vistas: {
				doble: { titulo: 'Con su árbol 2-3', dibujar: dibujarDoble },
				arbol: { titulo: 'Solo el rojo-negro', dibujar }
			},
			vistaMovil: 'arbol',
			ajustes: { horizontales: { titulo: 'Enlaces rojos en horizontal', inicial: false } },
			operaciones: {
				insertar: opInsertar,
				buscar,
				eliminar: opEliminar,
				eliminarMenor: { titulo: 'Quitar el menor', frecuencia: 3 },
				...restoOperaciones
			},
			reglas: [
				{ texto: 'Un rojo siempre es hijo izquierdo.', revisar: sinCulpables(m => m.nodos().map(n => n.der).filter(esRojo)) },
				{ texto: 'Nunca hay dos rojos seguidos.', revisar: sinCulpables(m => m.nodos().filter(n => n.rojo && esRojo(n.padre))) },
				{ texto: 'La raíz es negra.', revisar: sinCulpables(m => [m.raiz].filter(esRojo)) },
				{ texto: 'Todos los caminos hacia abajo tienen los mismos negros.', revisar: sinCulpables(negrosDesiguales) },
				reglaOrden
			],
			escenarios: [
				{
					titulo: 'Los tres arreglos, uno tras otro', texto: 'El 55 cae entre los dos valores de un nodo lleno. Hace falta un giro a cada lado, invertir colores y un último giro más arriba.',
					preparar: insertar(40, 20, 60, 50), mostrar: insertar(55), muestra: ['derecho.gira', 'seguidos.gira', 'colores', 'volver.para']
				},
				{
					titulo: 'El menor y el mayor', texto: 'Si el nuevo es el mayor de tres, basta con invertir colores. Si es el menor, antes hay que girar.',
					preparar: insertar(40, 20, 60, 10, 50), mostrar: insertar(70, 5), muestra: ['colores', 'volver.sigue', 'seguidos.gira']
				},
				{
					titulo: 'Valores en orden', texto: 'Entran de menor a mayor y el árbol crece por arriba: con el 7, los cambios de color llegan hasta la raíz.',
					preparar: insertar(1, 2, 3, 4, 5), mostrar: insertar(6, 7), muestra: ['derecho.gira', 'colores', 'raiz.negra']
				},
				{
					titulo: 'Quitar el menor', texto: 'Todos los nodos son negros. La raíz se pinta de rojo y ese rojo va bajando hasta donde hace falta.',
					preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: [quitarMenor], muestra: ['eliminar.raizRoja', 'fundir', 'quitar.hoja', 'derecho.gira']
				},
				{
					titulo: 'Eliminar pidiendo prestado', texto: 'El 5 no se puede quitar sin más, porque es negro. Su hermano tiene un rojo de sobra.',
					preparar: insertar(45, 10, 50, 5, 15, 30), mostrar: [eliminar(5)], muestra: ['prestar.colores', 'prestar.gira', 'prestar.sube', 'prestar.fin']
				},
				{
					titulo: 'Eliminar un nodo con dos hijos', texto: 'El rojo está en el lado contrario y hay que pasarlo. Después, el sucesor ocupa el sitio de la raíz.',
					preparar: insertar(45, 10, 50, 5, 15, 30), mostrar: [eliminar(45)], muestra: ['enfrente.gira', 'prestar.colores', 'sucesor.copia', 'quitar.hoja.abajo']
				}
			],
			retos: [
				{
					titulo: 'Hasta la raíz sin girar', texto: 'Con tres inserciones, haz que la raíz se ponga en rojo sin que haga falta ningún giro.', limite: 3,
					pista: 'La raíz tiene que acabar con un hijo rojo a cada lado. ¿Cuál de los dos puede esperar solo?', solucion: insertar(20, 10, 30),
					logrado: ({ claves }) => claves.includes('raiz.negra') && !claves.some(c => c.endsWith('.gira'))
				},
				{
					titulo: 'Un borrado sin preparativos', texto: 'Elimina un valor sin que haya que juntar nodos ni pedir prestado.', preparar: insertar(20, 70, 30, 50, 10, 80), limite: 1,
					pista: 'Sigue los rojos: hay una rama en la que siempre tienes uno a mano.', solucion: [eliminar(10)],
					logrado: ({ claves }) => claves.includes('quitar.hoja') && !claves.some(c => c === 'fundir' || c === 'prestar.colores')
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[quitarMenor, ...insertar(5), quitarMenor, ...insertar(2, 1), quitarMenor, quitarMenor],
				[...insertar(7, 7, 7, 7, 7, 7), eliminar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7)],
				[...insertar(3, 1), eliminar(3), eliminar(1)]
			]
		}
	}
});
