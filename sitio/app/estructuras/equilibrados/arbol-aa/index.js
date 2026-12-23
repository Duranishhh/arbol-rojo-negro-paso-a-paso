import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ArbolAA, nivelDe } from './modelo.js';
import { dibujarPorNiveles, dibujarCorriente } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];

/** Regla que tienen que cumplir todos los nodos. */
const cadaNodo = cumple => m => {
	const mal = m.nodos().filter(n => !cumple(n));
	return mal.length === 0 || mal;
};

const cuantos = (claves, que) => claves.filter(c => c.startsWith(`${que}.hace`)).length;

export default definir({
	id: 'arbol-aa',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'error'],
	leyenda: { error: 'Enlace que hay que arreglar', encontrado: 'Encontrado, o aquí se termina' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Cada nodo anota su nivel y se arregla al volver hacia la raíz.',
			modelo: ArbolAA,
			dibujar: dibujarPorNiveles,
			vistas: {
				niveles: { titulo: 'Por niveles', dibujar: dibujarPorNiveles },
				corriente: { titulo: 'Como un árbol corriente', dibujar: dibujarCorriente }
			},
			contadores: { niveles: 'Cambios de nivel' },
			operaciones: operacionesArbol,
			reglas: [
				{ texto: 'Un hijo izquierdo siempre está por debajo de su padre.', revisar: cadaNodo(n => nivelDe(n.izq) < n.nivel) },
				{ texto: 'Hacia la derecha puede haber un enlace horizontal, pero no dos seguidos.', revisar: cadaNodo(n => nivelDe(n.der?.der) < n.nivel) },
				{ texto: 'Ningún nodo está a más de un nivel de sus hijos. Un hueco cuenta como nivel 0.', revisar: cadaNodo(n => n.nivel - Math.min(nivelDe(n.izq), nivelDe(n.der)) <= 1) },
				reglaOrden
			],
			escenarios: [
				{
					titulo: 'Torcer, partir y torcer', texto: 'El 20 entra por la izquierda, y ahí no puede haber enlaces horizontales. Arreglarlo sube a otro nodo, que cae en el mismo problema.',
					preparar: insertar(50, 30, 60, 40), mostrar: insertar(20), muestra: ['torcer.hace', 'partir.hace', 'torcer.hace.medio']
				},
				{
					titulo: 'Valores en orden', texto: 'Un árbol corriente se volvería una lista. Aquí las filas se van partiendo y el árbol crece por arriba.',
					preparar: insertar(1, 2, 3, 4, 5, 6), mostrar: insertar(7), muestra: ['horizontal.sigue', 'partir.hace', 'partir.hace.medio', 'subir.raiz']
				},
				{
					titulo: 'Valores al revés', texto: 'De mayor a menor, cada valor nuevo entra por la izquierda y siempre hay que torcer.',
					preparar: insertar(60, 50, 40), mostrar: insertar(30, 20), muestra: ['torcer.hace', 'subir.para', 'partir.hace']
				},
				{
					titulo: 'Eliminar la raíz', texto: 'Su sitio lo ocupa el mayor de los menores. El hueco que queda abajo hace que el árbol pierda un nivel.',
					preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: [eliminar(40)], muestra: ['eliminar.copia', 'nivel.baja', 'torcer.hace', 'bajar.raiz']
				},
				{
					titulo: 'Seis en la misma fila', texto: 'Al quitar el 10 bajan dos nodos a la vez y se juntan seis en el nivel 1. Se deshace torciendo dos veces y partiendo otras dos.',
					preparar: insertar(20, 10, 50, 30, 60, 40, 70), mostrar: [eliminar(10)], muestra: ['nivel.bajan', 'torcer.hace', 'partir.hace', 'bajar.igual']
				},
				{
					titulo: 'Un borrado que lo usa todo', texto: 'Quitar el 25 obliga a bajar de nivel en dos sitios, torcer tres veces y partir dos.',
					preparar: insertar(30, 80, 10, 70, 45, 65, 20, 25, 50, 55, 75, 85, 60), mostrar: [eliminar(25)], muestra: ['nivel.baja', 'nivel.bajan', 'torcer.hace.medio', 'partir.hace.medio']
				}
			],
			retos: [
				{
					titulo: 'Cinco valores sin torcer', texto: 'Inserta cinco valores, los que quieras, sin que haya que torcer ningún enlace.', limite: 5,
					pista: 'Los enlaces horizontales solo molestan cuando van hacia la izquierda.', solucion: insertar(10, 20, 30, 40, 50),
					logrado: ({ modelo, claves }) => modelo.tamano === 5 && cuantos(claves, 'torcer') === 0
				},
				{
					titulo: 'Una inserción, dos particiones', texto: 'Inserta un solo valor de forma que haya que partir dos veces.', preparar: insertar(10, 20, 30, 40, 50, 60), limite: 1,
					pista: 'Busca abajo una fila que ya tenga dos nodos.', solucion: insertar(70), logrado: ({ claves }) => cuantos(claves, 'partir') === 2
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[...insertar(20, 10, 30), eliminar(20)],
				[...insertar(5, 8), eliminar(5), eliminar(8)],
				[...insertar(7, 7, 7, 7, 7, 7), eliminar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7), eliminar(7)]
			]
		}
	}
});
