import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol, MAXIMO } from '../../_comun/arbol.js';
import { ChivoExpiatorio } from './modelo.js';
import { dibujarAlLado, dibujarDebajo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const TOLERANCIAS = [55, 60, 70, 80, 90];
const EN_ORDEN = Array.from({ length: MAXIMO + 1 }, (_, i) => i);

export default definir({
	id: 'chivo-expiatorio',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'error'],
	leyenda: { error: 'El chivo expiatorio' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Sin nada apuntado en los nodos: si uno queda muy abajo, se rehace la rama culpable.',
			modelo: ChivoExpiatorio,
			dibujar: dibujarAlLado,
			vistas: { alLado: { titulo: 'La fila, al lado', dibujar: dibujarAlLado }, debajo: { titulo: 'La fila, debajo', dibujar: dibujarDebajo } },
			vistaMovil: 'debajo',
			parametros: { alfa: { titulo: 'Tolerancia (alfa)', opciones: TOLERANCIAS.map(t => [t, `${t} %`]), inicial: 60 } },
			ajustes: { tamanos: { titulo: 'Tamaño de cada rama', inicial: false } },
			contadores: { contados: 'Nodos contados', recolocados: 'Nodos recolocados' },
			operaciones: operacionesArbol,
			reglas: [
				{
					texto: 'Ningún nodo está por debajo del límite de profundidad.',
					revisar: m => {
						const mal = m.nodos().filter(n => m.profundidadDe(n) > m.limite);
						return mal.length === 0 || mal;
					}
				},
				{ texto: 'Los nodos que hay no bajan del porcentaje elegido del récord.', revisar: m => 100 * m.tamano >= m.alfa * m.record || [] },
				reglaOrden
			],
			escenarios: [
				{
					titulo: 'A la caza del culpable', texto: 'El 60 queda demasiado abajo. El culpable no es su padre ni la raíz, y solo se rehace su rama.',
					parametros: { alfa: 60 }, preparar: insertar(35, 90, 20, 80, 30, 15, 45, 40, 50), mostrar: insertar(60), muestra: ['insertar.pasa', 'subir.bien', 'subir.culpable', 'rehacer.fin']
				},
				{
					titulo: 'Valores en orden, con poca paciencia', texto: 'Con una tolerancia del 55 % salta enseguida. Primero se rehace una rama pequeña y después, el árbol entero.',
					parametros: { alfa: 55 }, preparar: insertar(1, 2, 3, 4), mostrar: insertar(5, 6), muestra: ['rehacer.fin', 'rehacer.finEntero']
				},
				{
					titulo: 'Los mismos valores, con mucha paciencia', texto: 'Con un 90 % se perdona casi todo: no se rehace nada, pero el árbol se vuelve una lista y buscar cuesta más.',
					parametros: { alfa: 90 }, preparar: insertar(1, 2, 3, 4, 5), mostrar: insertar(6), muestra: ['insertar.cabe']
				},
				{
					titulo: 'La inserción más cara', texto: 'El 15 queda demasiado abajo y, subiendo, nadie se pasa del porcentaje hasta llegar a la raíz. Hay que mover el árbol entero.',
					parametros: { alfa: 55 }, preparar: [...insertar(10, 5, 50, 30, 70, 3, 20, 40, 60), ...eliminar(3), ...insertar(80)], mostrar: insertar(15), muestra: ['subir.bien', 'rehacer.filaEntera', 'rehacer.finEntero']
				},
				{
					titulo: 'Muchos borrados', texto: 'Quitar nodos no hace más hondo el árbol, pero llega un momento en que es demasiado alto para lo que guarda.',
					parametros: { alfa: 60 }, preparar: [...insertar(30, 10, 50, 20, 40, 60, 70, 80), ...eliminar(20, 10)], mostrar: eliminar(50, 30), muestra: ['eliminar.relevo', 'record.llega', 'record.noLlega', 'record.nuevo']
				}
			],
			retos: [
				{
					titulo: 'Que salte la alarma', texto: 'Con cuatro inserciones, haz que alguien quede demasiado abajo y haya que buscar un culpable.', parametros: { alfa: 60 }, limite: 4,
					pista: 'Haz que cada uno cuelgue del anterior.', solucion: insertar(10, 20, 30, 40), logrado: ({ claves }) => claves.includes('subir.culpable')
				},
				{
					titulo: 'Rehacerlo todo a base de borrar', texto: 'Con tres borrados, consigue que se rehaga el árbol entero.', parametros: { alfa: 60 }, preparar: insertar(40, 20, 60, 10, 30, 50), limite: 3,
					pista: 'Mira cuántos nodos son el 60 % del récord.', solucion: eliminar(10, 30, 20), logrado: ({ claves }) => claves.includes('record.nuevo')
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				...TOLERANCIAS.map(alfa => ({ parametros: { alfa }, acciones: insertar(...EN_ORDEN) })),
				[...insertar(5, 8), ...eliminar(5, 8)],
				{ parametros: { alfa: 55 }, acciones: [...insertar(20, 10, 30, 40), ...eliminar(40, 10)] },
				[...insertar(7, 7, 7, 7, 7, 7, 7), ...eliminar(7, 7, 7, 7, 7)],
				{ parametros: { alfa: 90 }, acciones: [...insertar(1, 2, 3), ...eliminar(1), ...insertar(-999, -998)] }
			]
		}
	}
});
