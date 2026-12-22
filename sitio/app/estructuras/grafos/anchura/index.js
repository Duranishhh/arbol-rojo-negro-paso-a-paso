import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { Anchura } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

export default definir({
	id: 'anchura',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
	variantes: {
		cola: {
			titulo: 'Con una cola',
			resumen: 'Los vértices se visitan por orden de distancia al origen.',
			modelo: Anchura,
			dibujar,
			arrastrar,
			parametros: parametrosGrafo({ dirigido: false }),
			operaciones: {
				recorrer: { titulo: 'Recorrer', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Elige por dónde empezar. También puedes tocar un vértice.' },
				...operacionesEditar()
			},
			reglas: [
				{
					texto: 'En la cola, las distancias nunca bajan ni se separan en más de 1.',
					revisar: m => {
						const d = m.cola.map(f => m.distancia[f.v]);
						return d.every((x, i) => i === 0 || (x >= d[i - 1] && x - d[0] <= 1)) || m.cola.map(f => f.v);
					}
				},
				{ texto: 'Nadie está dos veces entre la cola y los visitados.', revisar: m => new Set([...m.cola, ...m.orden].map(f => f.v)).size === m.cola.length + m.orden.length }
			],
			escenarios: [
				{ titulo: 'Desde A, por capas', texto: 'Primero los que están a un paso, luego a dos, y así.', mostrar: [['recorrer', { origen: 'A' }]], muestra: ['vecino.nuevo', 'vecino.visto', 'fin.todos'] },
				{ titulo: 'Un grafo en dos partes', texto: 'Desde un lado es imposible llegar al otro.', parametros: { ejemplo: 'dosPartes' }, mostrar: [['recorrer', { origen: 'A' }]], muestra: ['fin.faltan'] },
				{ titulo: 'En un árbol', texto: 'Recorrerlo en anchura es recorrerlo por niveles.', parametros: { ejemplo: 'arbol' }, mostrar: [['recorrer', { origen: 'A' }]], muestra: ['fin.todos'] }
			],
			retos: [
				{
					titulo: 'Todos a un paso', texto: 'En el grafo de siete vértices, consigue que desde D nadie quede a más de dos pasos.', preparar: [], limite: 2,
					pista: 'Une D con quien esté más lejos y recorre después.', solucion: [['conectar', { de: 'D', a: 'A' }], ['recorrer', { origen: 'D' }]],
					logrado: ({ modelo, claves }) => claves.includes('fin.todos') && modelo.distancia.D === 0 && Math.max(...Object.values(modelo.distancia)) <= 2
				}
			],
			casosLimite: casosLimiteGrafo
		}
	}
});
