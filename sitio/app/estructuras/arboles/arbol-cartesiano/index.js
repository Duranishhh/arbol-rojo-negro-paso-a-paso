import { definir, numero, posicion, lista } from '../../../nucleo/definir.js';
import { ArbolCartesiano, MAXIMO } from './modelo.js';
import { dibujarPorNiveles, dibujarPorValor } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = (...valores) => ['construir', { valores }];
const agregar = valor => ['agregar', { valor }];
const minimo = (desde, hasta) => ['minimo', { desde, hasta }];

// ---- Campos -------------------------------------------------------------------

/** Números pequeños, para que salga algún empate. */
const valores = lista('valores', 'Valores', { maximo: MAXIMO, proponer: (_, azar) => Array.from({ length: azar.entre(5, 10) }, () => azar.entre(1, 30)) });

/** Los dos bordes del tramo: cada propuesta cae en su mitad. */
const ultima = m => m.valores.length - 1;
const mitad = m => Math.ceil(m.valores.length / 2);
const tramo = [
	{ ...posicion(ultima, 'Desde la posición', 'desde'), proponer: (m, azar) => azar.entero(mitad(m)) },
	{ ...posicion(ultima, 'Hasta la posición', 'hasta'), proponer: (m, azar) => ultima(m) - azar.entero(mitad(m)) }
];

// ---- Reglas -------------------------------------------------------------------

const ninguno = mal => mal.length === 0 || mal;

const reglas = [
	{
		texto: 'Leído de izquierda a derecha, el árbol da los valores en el mismo orden en que venían.',
		revisar: m => ninguno(m.nodos().filter((n, i) => n.i !== i || n.v !== m.valores[i].v))
	},
	{
		texto: 'Ningún padre es mayor que sus hijos.',
		revisar: m => ninguno(m.nodos().filter(n => [n.izq, n.der].some(h => h && h.v < n.v)))
	},
	{
		texto: 'La pila guarda justo la rama derecha.',
		revisar: m => {
			const rama = m.ramaDerecha();
			return ninguno([...rama.filter((n, i) => m.pila[i] !== n), ...m.pila.slice(rama.length)]);
		}
	}
];

// ---- Retos --------------------------------------------------------------------

const soloIzquierdas = m => m.nodos().every(n => !n.der);

export default definir({
	id: 'arbol-cartesiano',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado'],
	variantes: {
		minimos: {
			titulo: 'De mínimos',
			resumen: 'El menor queda en la raíz. Con el mayor arriba funcionaría igual.',
			modelo: ArbolCartesiano,
			dibujar: dibujarPorNiveles,
			vistas: { niveles: { titulo: 'Por niveles', dibujar: dibujarPorNiveles }, valor: { titulo: 'Según el valor', dibujar: dibujarPorValor } },
			leyenda: { activo: 'El que busca su sitio', descartado: 'Fuera del tramo' },
			contadores: { apilados: 'Entran en la pila', desapilados: 'Salen de la pila' },
			operaciones: {
				agregar: { titulo: 'Añadir al final', principal: true, campos: [numero()] },
				construir: { titulo: 'Construir', campos: [valores], ayuda: `Escribe hasta ${MAXIMO} números separados por comas.` },
				minimo: { titulo: 'El menor de un tramo', campos: tramo, frecuencia: 6, ayuda: 'Entre dos posiciones de la fila, las dos incluidas.' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas,
			escenarios: [
				{
					titulo: 'Construirlo con una pila', texto: 'Cada valor saca de la pila a los mayores que él, y esos pasan a su izquierda.',
					mostrar: [construir(4, 9, 6, 2, 7, 5, 8)], muestra: ['primero', 'directo', 'saca', 'para', 'izquierda', 'hueco', 'sacaOtro', 'raizNueva', 'construir.fin']
				},
				{
					titulo: 'El menor de un tramo', texto: 'Se baja desde la raíz hasta el primer nodo que cae dentro. No hace falta mirar los demás.',
					preparar: [construir(9, 3, 7, 1, 8, 12, 10, 20, 15, 18, 5)], mostrar: [minimo(5, 9)], muestra: ['minimo.pedido', 'minimo.der', 'minimo.izq', 'minimo.fin']
				},
				{
					titulo: 'Uno que saca a casi todos', texto: 'Con valores crecientes la pila no deja de crecer, hasta que llega uno pequeño. Los que salen ya no vuelven.',
					preparar: [construir(2, 5, 7, 9, 12)], mostrar: [agregar(4)], muestra: ['saca', 'sacaOtro', 'para', 'izquierda', 'hueco']
				},
				{
					titulo: 'Cada vez menores', texto: 'Cada uno es menor que todos los anteriores: siempre hay nueva raíz y el árbol se inclina a la izquierda.',
					mostrar: [construir(9, 7, 4, 2)], muestra: ['saca', 'izquierda', 'raizNueva']
				},
				{
					titulo: 'Valores repetidos', texto: 'En un empate, el que estaba antes se queda por encima.',
					mostrar: [construir(2, 5, 5, 3, 3)], muestra: ['empate', 'sacaOtro']
				}
			],
			retos: [
				{
					titulo: 'Lo más bajo posible', texto: 'Construye un árbol con siete valores y solo tres niveles.', limite: 1,
					pista: 'El menor tiene que estar en el centro de la fila. Y en cada mitad, lo mismo.', solucion: [construir(4, 2, 5, 1, 6, 3, 7)],
					logrado: ({ modelo }) => modelo.nodos().length === 7 && modelo.altura() === 3
				},
				{
					titulo: 'Inclinado a la izquierda', texto: 'Construye un árbol con cinco valores o más en el que nadie tenga hijo derecho.', limite: 1,
					pista: 'Cada valor que llega tiene que sacar de la pila al anterior.', solucion: [construir(9, 8, 6, 4, 1)],
					logrado: ({ modelo }) => modelo.nodos().length >= 5 && soloIzquierdas(modelo)
				}
			],
			casosLimite: [
				[minimo(0, 0), construir(5), minimo(0, 0), agregar(5), agregar(-3), minimo(2, 0), ['vaciar', {}], agregar(8)],
				[construir(...Array.from({ length: MAXIMO }, (_, i) => i)), agregar(7), minimo(3, 11), minimo(11, 11)],
				[construir(...Array.from({ length: MAXIMO }, (_, i) => -i)), minimo(0, 0), minimo(0, 11)],
				[construir(...Array(MAXIMO).fill(-999)), minimo(4, 7)]
			]
		}
	}
});
