import { definir, numero, lista, opcion } from '../../../nucleo/definir.js';
import { Fenwick, tramoDe } from './modelo.js';
import { dibujarAlLado, dibujarDebajo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Las posiciones empiezan en 1. */
const enPosicion = (nombre = 'posicion', titulo = 'Posición', proponer = (m, azar) => azar.entre(1, m.tamano)) => numero(nombre, titulo, { min: 1, max: m => m.tamano, proponer });

/** Las propuestas para los dos bordes de un tramo caen cada una en su mitad. */
const mitad = m => Math.ceil(m.tamano / 2);
const tramo = [
	enPosicion('desde', 'Desde la posición', (m, azar) => azar.entre(1, mitad(m))),
	enPosicion('hasta', 'Hasta la posición', (m, azar) => azar.entre(mitad(m), m.tamano))
];

/** Los culpables, o verdadero si no hay ninguno. */
const ninguno = culpables => culpables.length === 0 || culpables;

/** Suma desde el principio dando los saltos del árbol. */
function sumaPorSaltos(m, i) {
	let suma = 0;
	for (; i > 0; i = tramoDe(i)[0] - 1) {
		suma += m.arbol[i].v;
	}
	return suma;
}

export default definir({
	id: 'fenwick',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado', 'solucion', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Cada casilla suma un tramo que acaba en ella.',
			modelo: Fenwick,
			dibujar: dibujarAlLado,
			vistas: { alLado: { titulo: 'La cuenta, al lado', dibujar: dibujarAlLado }, debajo: { titulo: 'La cuenta, debajo', dibujar: dibujarDebajo } },
			vistaMovil: 'debajo',
			parametros: { casillas: { titulo: 'Casillas', min: 4, max: 16, inicial: 8 } },
			ajustes: { binario: { titulo: 'Posiciones en binario', inicial: true } },
			leyenda: { nuevo: 'Acaba de cambiar', solucion: 'Entra en la suma', visitado: 'Ya cambiada', descartado: 'No entra en la suma' },
			operaciones: {
				sumar: { titulo: 'Sumar hasta', principal: true, campos: [enPosicion()], ayuda: 'La suma desde la primera posición hasta la que escribas.' },
				mirar: { titulo: 'Mirar', campos: [enPosicion()], ayuda: 'Qué tramo suma esa casilla, y por qué.' },
				tramo: { titulo: 'Sumar tramo', campos: tramo, ayuda: 'La suma entre dos posiciones, con una resta.' },
				cambiar: { titulo: 'Cambiar', campos: [enPosicion(), opcion('modo', 'Qué hacer', [['sumar', 'Sumarle'], ['poner', 'Poner']]), numero('cantidad', 'Cuánto', { min: -99, max: 99 })], ayuda: 'Súmale algo a una posición o pon en ella un valor nuevo.' },
				buscar: { titulo: 'Buscar', campos: [numero('meta', 'Suma a la que llegar', { min: 1, max: 1999, proponer: (m, azar) => azar.entre(1, Math.max(1, m.sumaReal(1, m.tamano))) })], ayuda: 'La primera posición en la que la suma desde el principio llega a esa cantidad.' },
				construir: { titulo: 'Construir', frecuencia: 2, campos: [lista('valores', 'Valores', { maximo: 16, min: -99, max: 99 })], ayuda: 'Pon tus valores y se calculan las sumas en una pasada.' }
			},
			reglas: [
				{ texto: 'Cada casilla guarda la suma del tramo que marca su barra.', revisar: m => ninguno(m.arbol.filter((d, i) => d && d.v !== m.sumaReal(...tramoDe(i)))) },
				{ texto: 'Saltando hacia atrás desde cualquier casilla sale la suma desde el principio.', revisar: m => ninguno(m.arbol.filter((d, i) => d && sumaPorSaltos(m, i) !== m.sumaReal(1, i))) }
			],
			escenarios: [
				{ titulo: 'Sumar los siete primeros', texto: 'Tres trozos ya sumados, en vez de siete valores.', mostrar: [['sumar', { posicion: 7 }]], muestra: ['juntar.primera', 'juntar.salta', 'sumar.fin'] },
				{ titulo: 'Cuánto abarca cada casilla', texto: 'La respuesta está en cómo se escribe su posición en binario.', mostrar: [['mirar', { posicion: 6 }], ['mirar', { posicion: 8 }], ['mirar', { posicion: 7 }]], muestra: ['mirar.binario', 'mirar.cubre'] },
				{ titulo: 'Cambiar un valor', texto: 'Los saltos van hacia delante, por las casillas que lo cubren.', mostrar: [['cambiar', { posicion: 3, modo: 'sumar', cantidad: 5 }]], muestra: ['cambiar.sumar', 'subir.salta', 'subir.fin'] },
				{ titulo: 'Un tramo de en medio', texto: 'Se suma de más y luego se quita lo que sobra.', mostrar: [['tramo', { desde: 3, hasta: 7 }]], muestra: ['tramo.lleva', 'tramo.resta'] },
				{ titulo: 'Construirlo de una pasada', texto: 'Cada casilla, al completarse, le pasa su suma a otra.', mostrar: [['construir', { valores: [12, 9, 15, 10, 20, 11, 30, 13] }]], muestra: ['construir.pasa', 'construir.resto', 'construir.fin'] },
				{ titulo: '¿De quién es la papeleta 70?', texto: 'Se busca por mitades en qué posición se llega a una suma.', mostrar: [['buscar', { meta: 70 }]], muestra: ['buscar.pasa', 'buscar.toma', 'buscar.fin'] }
			],
			retos: [
				{
					titulo: 'Con una sola casilla', texto: 'Suma desde el principio al menos cuatro valores mirando solo una casilla.', limite: 1,
					pista: 'Busca una barra que empiece en la posición 1.', solucion: [['sumar', { posicion: 8 }]],
					logrado: ({ pasos, claves }) => claves.at(-1) === 'sumar.fin' && pasos.at(-1).datos.miradas.texto === '1' && Number(pasos[0].datos.hasta.texto) >= 4
				},
				{
					titulo: 'El cambio más caro', texto: 'Cambia un valor de forma que haya que cambiar cuatro casillas.', limite: 1,
					pista: 'Cuenta cuántas barras tapan cada posición.', solucion: [['cambiar', { posicion: 1, modo: 'sumar', cantidad: 5 }]],
					logrado: ({ pasos, claves }) => claves.at(-1) === 'subir.fin' && pasos.at(-1).datos.cuantas.texto === '4'
				}
			],
			casosLimite: [
				[['construir', { valores: [5] }], ['sumar', { posicion: 1 }], ['tramo', { desde: 1, hasta: 1 }], ['cambiar', { posicion: 1, modo: 'sumar', cantidad: -9 }], ['cambiar', { posicion: 1, modo: 'poner', cantidad: -4 }], ['buscar', { meta: 3 }], ['mirar', { posicion: 1 }]],
				[['cambiar', { posicion: 2, modo: 'sumar', cantidad: 0 }], ['cambiar', { posicion: 2, modo: 'poner', cantidad: 9 }], ['buscar', { meta: 5 }], ['buscar', { meta: 1999 }], ['buscar', { meta: 120 }], ['buscar', { meta: 12 }], ['tramo', { desde: 8, hasta: 1 }], ['tramo', { desde: 5, hasta: 5 }]],
				[['construir', { valores: Array(16).fill(-99) }], ['sumar', { posicion: 15 }], ['tramo', { desde: 9, hasta: 15 }], ['cambiar', { posicion: 1, modo: 'sumar', cantidad: 99 }]],
				[['construir', { valores: [3, 0, 0, 4, 1, 1, 0, 2, 6, 5] }], ['buscar', { meta: 14 }], ['buscar', { meta: 17 }], ['buscar', { meta: 3 }], ['cambiar', { posicion: 10, modo: 'poner', cantidad: 7 }]]
			]
		}
	}
});
