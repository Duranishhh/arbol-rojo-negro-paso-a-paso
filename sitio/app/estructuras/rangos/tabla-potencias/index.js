import { definir, posicion, lista } from '../../../nucleo/definir.js';
import { TablaPotencias } from './modelo.js';
import { dibujarTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const ultima = m => m.valores.length - 1;

/** Los dos bordes de un tramo. Las propuestas caen cada una en su mitad. */
const tramo = [
	{ ...posicion(ultima, 'Desde la posición', 'desde'), proponer: (m, azar) => azar.entero(Math.ceil(m.valores.length / 2)) },
	{ ...posicion(ultima, 'Hasta la posición', 'hasta'), proponer: (m, azar) => ultima(m) - azar.entero(Math.ceil(m.valores.length / 2)) }
];

/** Las casillas ya rellenas que no guardan el mínimo de su bloque. */
function equivocadas(m) {
	const mal = m.filas.flatMap((fila, k) => fila.filter((d, i) => d && d.v !== Math.min(...m.valores.slice(i, i + 2 ** k).map(x => x.v))));
	return mal.length === 0 || mal;
}

const minimoDe = (desde, hasta) => ['minimo', { desde, hasta }];

const minimo = {
	titulo: 'Mínimo', resumen: 'El menor valor de cualquier tramo, mirando dos casillas.',
	modelo: TablaPotencias, dibujar: dibujarTabla,
	leyenda: { visitado: 'Está en los dos bloques' },
	operaciones: {
		minimo: { titulo: 'Mínimo de un tramo', principal: true, campos: tramo, ayuda: 'El menor valor entre dos posiciones, con dos bloques.' },
		probarSuma: { titulo: '¿Y con una suma?', campos: tramo, ayuda: 'Por qué el mismo truco no sirve para sumar.' },
		construir: { titulo: 'Construir', campos: [lista('valores', 'Valores', { maximo: 10, min: 1, max: 99 })], ayuda: 'Pon tus valores y se rellena la tabla, fila a fila.' }
	},
	reglas: [
		{ texto: 'Cada casilla guarda el mínimo de su bloque: el que empieza en su columna y mide lo que dice su fila.', revisar: equivocadas },
		{ texto: 'En cada fila están todos los bloques que caben enteros, y ninguno más.', revisar: m => m.filas.every((fila, k) => fila.length === m.cabenEn(k)) }
	],
	escenarios: [
		{
			titulo: 'Construir y preguntar', texto: 'Se rellena la tabla y, después, dos bloques que se pisan dan el mínimo.',
			mostrar: [['construir', { valores: [7, 3, 9, 6, 8, 5, 10, 4] }], minimoDe(1, 6)],
			muestra: ['fila.nueva', 'bloque.pareja', 'bloque.junta', 'construir.fin', 'minimo.primero', 'minimo.segundo', 'minimo.solape', 'minimo.fin']
		},
		{ titulo: 'Un tramo de tamaño justo', texto: 'Si mide lo mismo que un bloque, basta con una casilla.', mostrar: [minimoDe(2, 5)], muestra: ['minimo.tamano', 'minimo.justo'] },
		{ titulo: 'Un solo valor', texto: 'El tramo más corto está en la primera fila.', mostrar: [minimoDe(3, 3)], muestra: ['minimo.uno'] },
		{ titulo: 'Con sumas no funciona', texto: 'Lo que comparten los dos bloques se cuenta dos veces.', mostrar: [['probarSuma', { desde: 1, hasta: 6 }]], muestra: ['suma.bloques', 'suma.mal'] },
		{ titulo: 'Diez valores', texto: 'La cantidad no tiene por qué ser un bloque justo: la escalera se corta donde toca.', mostrar: [['construir', { valores: [14, 8, 21, 9, 17, 11, 6, 19, 5, 12] }], minimoDe(0, 8)], muestra: ['bloque.resto', 'minimo.solape', 'minimo.fin'] }
	],
	retos: [
		{
			titulo: 'El tramo más largo', texto: 'Pregunta por el tramo más largo que tenga el 5 como mínimo. Tienes una sola oportunidad.', limite: 1,
			pista: 'Extiéndete desde el 5 hacia los dos lados mientras no aparezca nada menor.', solucion: [minimoDe(2, 6)],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'minimo.empate' && pasos.at(-1).datos.total.texto === '5' && pasos.at(-1).datos.largo.texto === '5'
		},
		{
			titulo: 'Que casi no se pisen', texto: 'Pregunta por un tramo que necesite dos bloques de 4 y en el que solo compartan una posición.', limite: 2,
			pista: 'Dos bloques de 4 seguidos cubren ocho valores. Si comparten uno, cubren uno menos.', solucion: [minimoDe(0, 6)],
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'minimo.solape' && p.datos.cuantos.texto === '1') && pasos.some(p => p.clave === 'minimo.primero' && p.datos.bloque.texto === '4')
		}
	],
	casosLimite: [
		[['construir', { valores: [5] }], minimoDe(0, 0), ['probarSuma', { desde: 0, hasta: 0 }]],
		[['construir', { valores: [9, 2] }], minimoDe(1, 0), minimoDe(1, 1), ['construir', { valores: [4, 4, 4] }], minimoDe(0, 2), ['probarSuma', { desde: 2, hasta: 0 }]],
		[['construir', { valores: Array(10).fill(99) }], minimoDe(0, 9), minimoDe(1, 9), ['probarSuma', { desde: 0, hasta: 9 }], ['probarSuma', { desde: 0, hasta: 7 }]]
	]
};

export default definir({
	id: 'tabla-potencias', textos, guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'solucion', 'error'],
	variantes: { minimo }
});
