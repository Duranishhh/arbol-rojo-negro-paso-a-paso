import { definir, numero, presente, opcion } from '../../../nucleo/definir.js';
import { ListaXor } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const valores = m => m.nodos.map(n => n.v);

/** Nodos cuyo campo no es la mezcla de los dos que tiene al lado. */
function camposMalos(m) {
	const enLista = (m.fila || m.nodos).filter(n => n !== m.fuera);
	return enLista.filter((n, i) => n.campo !== ((enLista[i - 1]?.dir ?? 0) ^ (enLista[i + 1]?.dir ?? 0)));
}

function seLeeIgualAlReves(m) {
	const ida = m.nodos;
	const vuelta = m.desde(m.cola).reverse();
	return ida.length === vuelta.length && ida.every((n, i) => n === vuelta[i]);
}

export default definir({
	id: 'lista-xor',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'error'],
	variantes: {
		xor: {
			titulo: 'Con O exclusivo',
			resumen: 'Cada nodo mezcla en un solo campo las direcciones de sus dos vecinos.',
			modelo: ListaXor,
			dibujar,
			leyenda: { error: 'No se puede quitar así' },
			contadores: { campos: 'Campos cambiados' },
			operaciones: {
				insertarInicio: { titulo: 'Insertar al inicio', principal: true, campos: [numero()] },
				insertarFinal: { titulo: 'Insertar al final', campos: [numero()] },
				recorrer: { titulo: 'Recorrer', campos: [opcion('sentido', 'Sentido', [['adelante', 'Hacia delante'], ['atras', 'Hacia atrás']])] },
				eliminarInicio: { titulo: 'Quitar el primero' },
				eliminarFinal: { titulo: 'Quitar el último' },
				eliminar: { titulo: 'Eliminar', campos: [presente(valores)], ayuda: 'Recorre desde la cabeza y quita el primer nodo con ese valor.' },
				quitarACiegas: { titulo: 'Quitar a ciegas', campos: [presente(valores)], ayuda: 'Intenta quitar un nodo conociendo solo su dirección.' },
				invertir: { titulo: 'Invertir' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'El campo de cada nodo es el O exclusivo de las direcciones de sus dos vecinos; el que falta cuenta como 0.',
					revisar: m => {
						const mal = camposMalos(m);
						return mal.length === 0 || mal;
					}
				},
				{ texto: 'Desde la cabeza y desde la cola se visitan los mismos nodos, en orden contrario.', revisar: seLeeIgualAlReves }
			],
			escenarios: [
				{ titulo: 'Recorrer deduciendo', texto: 'Nadie guarda la dirección siguiente: se calcula en cada nodo.', preparar: alFinal(31, 25, 40, 68), mostrar: [['recorrer', { sentido: 'adelante' }]], muestra: ['recorrer.calcula', 'recorrer.fin'] },
				{ titulo: 'La misma cuenta, hacia atrás', texto: 'Solo cambia el extremo por el que se entra.', preparar: alFinal(31, 25, 40, 68), mostrar: [['recorrer', { sentido: 'atras' }]], muestra: ['recorrer.sale', 'recorrer.fin'] },
				{ titulo: 'Insertar al final', texto: 'La antigua cola gana un vecino y su campo cambia.', preparar: alFinal(27, 19, 30), mostrar: [['insertarFinal', { valor: 52 }]], muestra: ['insertar.suCampo', 'insertar.vecino'] },
				{ titulo: 'Quitar el primero', texto: 'Combinar otra vez con una dirección la borra de la mezcla.', preparar: alFinal(50, 36, 73, 21), mostrar: [['eliminarInicio', {}]], muestra: ['eliminar.suVecino', 'eliminar.descuenta'] },
				{ titulo: 'Quitar a ciegas', texto: 'Con la dirección de un nodo no basta. Recorriendo, sí.', preparar: alFinal(29, 44, 37, 60), mostrar: [['quitarACiegas', { valor: 44 }], ['eliminar', { valor: 44 }]], muestra: ['ciegas.parejas', 'eliminar.cambia'] },
				{ titulo: 'Darle la vuelta', texto: 'La lista se invierte sin tocar ni un nodo.', preparar: alFinal(20, 30, 40, 50), mostrar: [['invertir', {}]], muestra: ['invertir.extremos'] }
			],
			retos: [
				{
					titulo: 'Al revés sin tocar los nodos', texto: 'Consigue que la lista se lea 23, 22, 21 con una sola operación.', preparar: alFinal(21, 22, 23), limite: 1,
					pista: 'El campo de cada nodo no dice cuál de sus vecinos va delante.', solucion: [['invertir', {}]], logrado: ({ modelo }) => valores(modelo).join() === '23,22,21'
				},
				{
					titulo: 'Un campo a 0', texto: 'Deja la lista con un solo nodo, el 18, y su campo a 0.', preparar: alFinal(36, 18, 24), limite: 2,
					pista: 'Un campo vale 0 cuando el nodo no tiene ningún vecino.', solucion: [['eliminarInicio', {}], ['eliminarFinal', {}]], logrado: ({ modelo }) => valores(modelo).join() === '18' && modelo.nodos[0].campo === 0
				}
			],
			casosLimite: [
				[['eliminarInicio', {}], ['eliminarFinal', {}], ['recorrer', { sentido: 'atras' }], ['eliminar', { valor: 1 }], ['quitarACiegas', { valor: 1 }], ['invertir', {}]],
				[...alFinal(4), ['recorrer', { sentido: 'adelante' }], ['quitarACiegas', { valor: 4 }], ['eliminar', { valor: 9 }], ['eliminar', { valor: 4 }]],
				[...alFinal(1, 2, 3, 4, 5, 6, 7, 8, 9), ['recorrer', { sentido: 'atras' }]],
				[...alFinal(5, 5, 5), ['eliminar', { valor: 5 }], ['quitarACiegas', { valor: 8 }], ['eliminarFinal', {}], ['vaciar', {}]]
			]
		}
	}
});
