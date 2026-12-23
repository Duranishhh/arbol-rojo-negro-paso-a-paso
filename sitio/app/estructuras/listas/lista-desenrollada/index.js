import { definir, numero, posicion, lista } from '../../../nucleo/definir.js';
import { ListaDesenrollada, MAXIMO } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const insertar = (valor, donde) => ['insertarEn', { valor, posicion: donde }];
const eliminar = (...posiciones) => posiciones.map(p => ['eliminar', { posicion: p }]);
const leer = donde => ['leer', { posicion: donde }];
const decenas = n => Array.from({ length: n }, (_, i) => (i + 1) * 10);

const operaciones = {
	insertarFinal: { titulo: 'Insertar al final', principal: true, campos: [numero()] },
	insertarEn: { titulo: 'Insertar en…', campos: [numero(), posicion(m => m.tamano)], frecuencia: 9, ayuda: 'Lo coloca en la posición que elijas. La primera es la 0.' },
	eliminar: { titulo: 'Eliminar', campos: [posicion(m => m.tamano - 1)], frecuencia: 9, ayuda: 'Quita el valor que hay en esa posición.' },
	leer: { titulo: 'Ir a la posición', campos: [posicion(m => m.tamano - 1)], ayuda: 'Dice qué valor hay en esa posición.' },
	cargar: { titulo: 'Cargar varios', campos: [lista('valores', 'Valores', { maximo: MAXIMO })], frecuencia: 2, ayuda: 'Empieza de cero con estos valores y deja los nodos llenos.' },
	vaciar: { titulo: 'Vaciar' }
};

const reglas = [
	{
		texto: 'Todos los nodos, salvo el último, están al menos medio llenos.',
		revisar: m => {
			const cortos = m.nodos.slice(0, -1).filter(n => n.cuantos < m.minimo);
			return cortos.length === 0 || cortos;
		}
	},
	{
		texto: 'Dentro de cada nodo los valores van seguidos, sin huecos en medio.',
		revisar: m => {
			const conHueco = m.visibles.filter(n => n.casillas.slice(0, n.cuantos).includes(null));
			return conHueco.length === 0 || conHueco;
		}
	},
	{
		texto: 'La cuenta de cada nodo coincide con los valores que guarda.',
		revisar: m => {
			const mal = m.visibles.filter(n => m.valoresDe(n).length !== n.cuantos);
			return mal.length === 0 || mal;
		}
	}
];

export default definir({
	id: 'lista-desenrollada',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'error'],
	variantes: {
		mitades: {
			titulo: 'Partiendo por la mitad',
			resumen: 'Un nodo lleno se parte en dos. Uno que se queda corto pide un valor al de detrás o se une con él.',
			modelo: ListaDesenrollada,
			dibujar,
			parametros: { capacidad: { titulo: 'Valores por nodo', min: 3, max: 5, inicial: 4 } },
			leyenda: { activo: 'Donde estamos, o lo que acaba de cambiar', encontrado: 'Es el que buscábamos, o ya está bien', error: 'Con menos valores que el mínimo' },
			operaciones,
			reglas,
			escenarios: [
				{
					titulo: 'Insertar en un nodo lleno', texto: 'No cabe uno más: el nodo se parte en dos y se reparten los valores.', preparar: [cargar(...decenas(8))], mostrar: [insertar(55, 5)],
					muestra: ['ir.salta', 'insertar.llega', 'partir.reserva', 'partir.engancha', 'partir.reparte', 'partir.alPrimero', 'insertar.hueco', 'insertar.entra']
				},
				{ titulo: 'Insertar donde hay sitio', texto: 'Solo se mueven los valores de ese nodo.', preparar: [cargar(...decenas(9)), ...eliminar(6)], mostrar: [insertar(55, 5)], muestra: ['ir.salta', 'insertar.hueco', 'insertar.entra'] },
				{ titulo: 'Ir a la posición 10', texto: 'Se saltan nodos enteros en vez de ir valor a valor.', preparar: [cargar(...decenas(12))], mostrar: [leer(10)], muestra: ['ir.salta', 'leer.llega', 'leer.fin'] },
				{
					titulo: 'Pedir un valor y, si no se puede, unir', texto: 'Un nodo que se queda corto mira cuántos tiene el de detrás.', preparar: [cargar(...decenas(9)), ...eliminar(0, 0, 5)], mostrar: eliminar(1, 0),
					muestra: ['eliminar.corto', 'prestar.toma', 'prestar.corre', 'unir.pasan', 'unir.salta', 'liberar']
				},
				{ titulo: 'Siempre al final', texto: 'Cada nodo que se parte se queda a la mitad y ya no se vuelve a llenar.', preparar: [cargar(...decenas(4))], mostrar: alFinal(50, 60, 70), muestra: ['final.llega', 'partir.alNuevo', 'final.salta', 'insertar.entra'] },
				{ titulo: 'El último nodo es la excepción', texto: 'Puede quedarse corto, porque detrás no hay nadie. Si se vacía, desaparece.', preparar: [cargar(...decenas(6))], mostrar: eliminar(5, 4), muestra: ['eliminar.ultimoCorto', 'vacio.ultimo', 'liberar'] }
			],
			retos: [
				{
					titulo: 'Dos nodos en uno', texto: 'Consigue que dos nodos se unan. Tienes tres operaciones.', preparar: [cargar(...decenas(5))], limite: 3,
					pista: 'Un nodo solo se une cuando se queda corto y el de detrás no puede prestar.', solucion: eliminar(0, 0, 0),
					logrado: ({ claves }) => claves.includes('unir.pasan')
				},
				{
					titulo: 'Nodos medio vacíos', texto: 'Con tres inserciones, haz que los valores ocupen tres nodos.', preparar: [cargar(...decenas(4))], limite: 3,
					pista: 'Tras partir el primer nodo, llena otra vez uno de los dos.', solucion: alFinal(50, 60, 70),
					logrado: ({ modelo, operaciones: hechas }) => modelo.nodos.length === 3 && !hechas.includes('cargar')
				}
			],
			casosLimite: [
				[leer(0), ...eliminar(0), ['vaciar', {}], insertar(1, 3), insertar(1, 0), insertar(2, 9), leer(4), leer(0), ...eliminar(0), cargar(5), ['vaciar', {}]],
				[cargar(...decenas(16)), ...alFinal(1), insertar(1, 0), leer(15), ...eliminar(4, 4, 4, 4, 4, 4, 0, 0, 0)],
				{ parametros: { capacidad: 3 }, acciones: [cargar(...decenas(9)), insertar(1, 0), insertar(2, 1), insertar(3, 3), insertar(4, 6), ...eliminar(0, 0, 0, 0, 0, 0, 0)] },
				{ parametros: { capacidad: 5 }, acciones: [cargar(...decenas(11)), insertar(1, 2), insertar(2, 8), ...alFinal(3), ...eliminar(0, 0, 0, 4, 4, 4, 0, 0)] },
				[cargar(-999, 999, -888, 777, -999, 999, -888, 777), insertar(-999, 4), leer(4), ...eliminar(4)]
			]
		}
	}
});
