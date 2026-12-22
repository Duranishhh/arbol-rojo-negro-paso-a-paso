import { definir, numero, presente, posicion, opcion } from '../../../nucleo/definir.js';
import { ListaDoble } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);

export default definir({
	id: 'lista-doble',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado'],
	variantes: {
		extremos: {
			titulo: 'Con cabeza y cola',
			resumen: 'Los extremos son nulos y hay un puntero a cada uno.',
			modelo: ListaDoble,
			dibujar,
			operaciones: {
				insertarInicio: { titulo: 'Insertar al inicio', principal: true, campos: [numero()] },
				insertarFinal: { titulo: 'Insertar al final', campos: [numero()] },
				insertarEn: { titulo: 'Insertar en…', campos: [numero(), posicion(m => m.tamano)], ayuda: 'Lo coloca en la posición que elijas.' },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.nodos.map(n => n.v))] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.nodos.map(n => n.v))], ayuda: 'Quita el primer nodo con ese valor' },
				eliminarInicio: { titulo: 'Quitar el primero' },
				eliminarFinal: { titulo: 'Quitar el último' },
				recorrer: { titulo: 'Recorrer', campos: [opcion('sentido', 'Sentido', [['adelante', 'Hacia delante'], ['atras', 'Hacia atrás']])] },
				invertir: { titulo: 'Invertir' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Si uno es el siguiente de otro, ese otro es su anterior.',
					revisar: m => {
						const mal = m.nodos.filter(n => (n.sig && n.sig.ant !== n) || (n.ant && n.ant.sig !== n));
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'La cabeza no tiene anterior y la cola no tiene siguiente.',
					revisar: m => (!m.cabeza && !m.cola) || (Boolean(m.cabeza && m.cola) && m.cabeza.ant === null && m.cola.sig === null) || [m.cabeza, m.cola].filter(Boolean)
				}
			],
			escenarios: [
				{ titulo: 'Insertar en medio', texto: 'Los cuatro enlaces, uno a uno.', preparar: alFinal(12, 25, 40), mostrar: [['insertarEn', { valor: 31, posicion: 2 }]], muestra: ['insertar.vecinoDerecho', 'insertar.vecinoIzquierdo'] },
				{ titulo: 'Quitar el último sin recorrer', texto: 'Lo que una lista simple no puede hacer.', preparar: alFinal(5, 8, 13, 21), mostrar: [['eliminarFinal', {}]], muestra: ['eliminar.finalDirecto', 'eliminar.nuevaCola'] },
				{ titulo: 'Quitar uno de en medio', texto: 'Sus dos vecinos se enlazan entre sí.', preparar: alFinal(7, 19, 4, 30), mostrar: [['eliminar', { valor: 19 }]], muestra: ['eliminar.saltaDerecha', 'eliminar.saltaIzquierda'] },
				{ titulo: 'Llegar por el lado corto', texto: 'La posición 5 de 7 queda más cerca de la cola.', preparar: alFinal(1, 2, 3, 4, 5, 6, 7), mostrar: [['insertarEn', { valor: 99, posicion: 5 }]], muestra: ['posicion.desdeCola'] },
				{ titulo: 'Darle la vuelta', texto: 'Nadie se mueve: solo cambian los enlaces.', preparar: alFinal(10, 20, 30, 40), mostrar: [['invertir', {}]], muestra: ['invertir.nodo', 'invertir.extremos'] },
				{ titulo: 'Recorrer hacia atrás', texto: 'De la cola a la cabeza.', preparar: alFinal(3, 6, 9), mostrar: [['recorrer', { sentido: 'atras' }]], muestra: ['recorrer.fin'] }
			],
			retos: [
				{
					titulo: 'Solo dos enlaces', texto: 'Quita un nodo de en medio tocando exactamente dos enlaces.', preparar: alFinal(4, 8, 15, 16), limite: 1,
					pista: 'Los de los extremos cambian además la cabeza o la cola.', solucion: [['eliminar', { valor: 8 }]], logrado: ({ claves }) => claves.includes('eliminar.saltaIzquierda')
				},
				{
					titulo: 'Los cuatro enlaces', texto: 'Inserta un nodo que obligue a cambiar cuatro enlaces.', preparar: alFinal(10, 20), limite: 1,
					pista: 'Tiene que quedar entre dos nodos.', solucion: [['insertarEn', { valor: 15, posicion: 1 }]], logrado: ({ claves }) => claves.includes('insertar.vecinoIzquierdo')
				}
			],
			casosLimite: [
				Array.from({ length: 13 }, (_, i) => ['insertarFinal', { valor: i }]),
				[...alFinal(1), ['invertir', {}], ['eliminarInicio', {}], ['eliminarInicio', {}], ['buscar', { valor: 3 }]],
				[...alFinal(1, 2), ['buscar', { valor: 2 }], ['eliminarInicio', {}]]
			]
		}
	}
});
