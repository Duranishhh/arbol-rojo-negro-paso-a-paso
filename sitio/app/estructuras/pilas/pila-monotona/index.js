import { definir, numero, lista } from '../../../nucleo/definir.js';
import { SiguienteMayor, Ventana, MAXIMO } from './modelo.js';
import { dibujarPila, dibujarVentana } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const LIMITES = { min: 1, max: 99 };

const llegar = (...valores) => valores.map(valor => ['llegar', { valor }]);
const recorrer = (...valores) => [['recorrer', { valores }]];
const terminar = ['terminar', {}];
const consultar = ['consultar', {}];
const vaciar = ['vaciar', {}];

const operacionLlegar = { titulo: 'Llega un valor', principal: true, campos: [numero('valor', 'Valor', LIMITES)], ayuda: 'Añade un valor al final de la fila' };
const operacionRecorrer = {
	titulo: 'Recorrer una fila', frecuencia: 2, ayuda: 'Empieza de nuevo con los valores que escribas',
	campos: [lista('valores', 'Valores', { ...LIMITES, maximo: MAXIMO, proponer: (_, azar) => Array.from({ length: azar.entre(4, 6) }, () => azar.entre(1, 20)) })]
};
const operacionVaciar = { titulo: 'Vaciar', frecuencia: 2, ayuda: 'Quita todos los valores' };

// ---- Reglas -------------------------------------------------------------------

/** Los que son mayores que el que tienen justo antes. */
const desordenados = datos => datos.filter((d, i) => i > 0 && d.v > datos[i - 1].v);
const sinCulpables = mal => mal.length === 0 || mal;

const pilaOrdenada = {
	texto: 'En la pila, ningún valor es mayor que el que tiene debajo.',
	revisar: m => sinCulpables(desordenados(m.pila))
};

const esperanSinRespuesta = {
	texto: 'En la pila están justo los que aún no tienen respuesta.',
	revisar: m => {
		const esperan = new Set(m.pila.map(d => d.pos));
		return sinCulpables(m.fila.filter((_, i) => esperan.has(i) === Boolean(m.respuestas[i])));
	}
};

const bicolaOrdenada = {
	texto: 'Del frente al final, los candidatos nunca aumentan.',
	revisar: m => sinCulpables(desordenados(m.bicola))
};

const dentroDeLaVentana = {
	texto: 'Todos los candidatos están dentro de la ventana.',
	revisar: m => sinCulpables(m.bicola.filter(d => d.pos < m.desde))
};

const frenteMaximo = {
	texto: 'El del frente es el máximo de la ventana.',
	revisar: m => m.fila.length === 0 || m.bicola[0]?.v === Math.max(...m.fila.slice(m.desde).map(d => d.v)) || m.bicola.slice(0, 1)
};

// ---- Variantes ----------------------------------------------------------------

const costeLlegar = {
	operacion: 'Llega un valor', mejor: '1', medio: '1 amortizado', peor: 'n',
	porque: 'Una llegada puede echar a muchos, pero cada uno solo se puede echar una vez. Repartido entre todas las llegadas, sale a muy poco cada una.'
};

const siguienteMayor = {
	titulo: 'Siguiente mayor',
	resumen: 'Para cada valor, el primero que llega después y lo supera. Con una pila.',
	modelo: SiguienteMayor,
	dibujar: dibujarPila,
	estados: ['nuevo', 'comparando', 'encontrado', 'borrar', 'activo'],
	contadores: { transito: 'Entradas y salidas' },
	operaciones: {
		llegar: operacionLlegar,
		terminar: { titulo: 'Terminar la fila', frecuencia: 2, ayuda: 'Ya no llega nadie más: se resuelven los que esperan' },
		recorrer: operacionRecorrer,
		vaciar: operacionVaciar
	},
	reglas: [pilaOrdenada, esperanSinRespuesta],
	costes: [costeLlegar, { operacion: 'Resolver la fila entera', medio: 'n', peor: 'n', porque: 'Comparar cada valor con todos los que tiene detrás costaría n².' }],
	memoria: 'un sitio en la pila por cada valor que espera. En el peor caso, con la fila de mayor a menor, esperan todos.',
	escenarios: [
		{
			titulo: 'Uno grande resuelve a varios', texto: 'Esperan tres valores. Llega un 5 y es la respuesta de dos de ellos.',
			preparar: llegar(8, 3, 2), mostrar: llegar(5), muestra: ['mayor.llega', 'mayor.anota', 'mayor.sale', 'mayor.sigue.solo', 'mayor.entra']
		},
		{
			titulo: 'Una fila completa', texto: 'De principio a fin: 2, 1, 2, 4 y 3.',
			mostrar: recorrer(2, 1, 2, 4, 3), muestra: ['recorrer', 'mayor.igual.solo', 'mayor.sale.ultimo', 'mayor.terminar', 'mayor.terminar.fin']
		},
		{
			titulo: 'Cuesta abajo', texto: 'Si cada uno es menor que el anterior, nadie encuentra respuesta y todos esperan.',
			preparar: llegar(9, 7), mostrar: [...llegar(5, 3), terminar], muestra: ['mayor.sigue', 'mayor.terminar']
		},
		{
			titulo: 'Cuesta arriba', texto: 'Si cada uno es mayor que el anterior, nadie espera más de un turno.',
			preparar: llegar(2), mostrar: llegar(4, 7), muestra: ['mayor.anota', 'mayor.sale.ultimo', 'mayor.entra.sola']
		},
		{
			titulo: 'Un empate', texto: 'Un valor igual no sirve de respuesta. Los dos esperan al mismo.',
			preparar: llegar(6), mostrar: llegar(6, 9), muestra: ['mayor.igual.solo', 'mayor.anota']
		}
	],
	retos: [
		{
			titulo: 'Tres de golpe', texto: 'Con cuatro llegadas, consigue que la última sea la respuesta de las otras tres.', limite: 4,
			pista: 'Los tres primeros tienen que seguir esperando cuando llegue el cuarto.', solucion: llegar(6, 4, 2, 9),
			logrado: ({ modelo }) => modelo.fila.length === 4 && modelo.respuestas.slice(0, 3).every(r => r?.pos === 3)
		},
		{
			titulo: 'Solo quedan dos', texto: 'Ya han llegado 9, 4 y 6. Con dos llegadas más, deja esperando solo a dos valores, y que el 9 sea uno de ellos.', preparar: llegar(9, 4, 6), limite: 2,
			pista: 'La última llegada tiene que superar a todos menos al 9.', solucion: llegar(2, 8),
			logrado: ({ modelo }) => modelo.fila.length === 5 && modelo.pila.length === 2 && modelo.pila[0].v === 9
		}
	],
	casosLimite: [
		[terminar, vaciar, ...llegar(5), terminar, terminar, ...llegar(5), vaciar, vaciar],
		[...llegar(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), terminar],
		[...llegar(99, 88, 77, 66, 55, 44, 33, 22, 11, 99), terminar],
		[...recorrer(5, 5, 5, 5), ...recorrer(1)],
		[...llegar(9, 5), ...llegar(3)]
	]
};

const ventana = {
	titulo: 'Máximo de la ventana',
	resumen: 'El mayor de los últimos valores, a medida que llegan. Con una bicola.',
	modelo: Ventana,
	dibujar: dibujarVentana,
	estados: ['nuevo', 'comparando', 'encontrado', 'descartado', 'activo'],
	contadores: { transito: 'Entradas y salidas' },
	parametros: { ancho: { titulo: 'Tamaño de la ventana', min: 2, max: 5, inicial: 3 } },
	operaciones: {
		llegar: operacionLlegar,
		consultar: { titulo: 'Mirar el máximo', frecuencia: 2, ayuda: 'Dice cuál es el mayor de la ventana' },
		recorrer: operacionRecorrer,
		vaciar: operacionVaciar
	},
	reglas: [frenteMaximo, bicolaOrdenada, dentroDeLaVentana],
	costes: [
		{ ...costeLlegar, peor: 'k', porque: `${costeLlegar.porque} Aquí k es el tamaño de la ventana.` },
		{ operacion: 'Mirar el máximo', medio: '1', peor: '1', porque: 'Siempre está en el frente.' },
		{ operacion: 'Los máximos de toda la fila', medio: 'n', peor: 'n', porque: 'Da igual lo grande que sea la ventana. Recorrerla entera en cada paso costaría n veces su tamaño.' }
	],
	memoria: 'como mucho, tantos candidatos como valores abarca la ventana.',
	escenarios: [
		{
			titulo: 'Sale el máximo', texto: 'La ventana avanza y el 9 se queda fuera. ¿Quién ocupa su puesto?',
			preparar: llegar(9, 4, 2), mostrar: llegar(6, 3), muestra: ['ventana.avanza', 'ventana.caduca', 'ventana.descarta', 'ventana.entra.solo', 'ventana.maximo', 'ventana.sigueDentro', 'ventana.aguanta.solo']
		},
		{
			titulo: 'Desde el principio', texto: 'La ventana se va llenando y, al completarse, da el primer máximo.',
			mostrar: llegar(4, 2, 7), muestra: ['ventana.falta', 'ventana.completa', 'ventana.maximo']
		},
		{
			titulo: 'Una fila completa', texto: 'De principio a fin: 4, 2, 12, 3, 5 y 1.',
			mostrar: recorrer(4, 2, 12, 3, 5, 1), muestra: ['recorrer', 'ventana.caduca', 'ventana.sigueDentro']
		},
		{
			titulo: 'Una limpieza grande', texto: 'Llega uno mayor que todos y se queda como único candidato.', parametros: { ancho: 4 },
			preparar: llegar(8, 6, 4, 2), mostrar: [...llegar(10), consultar], muestra: ['ventana.descarta', 'ventana.entra.solo', 'ventana.consultar']
		},
		{
			titulo: 'Dos máximos iguales', texto: 'Uno se queda fuera, pero el otro sigue dentro: por eso se guarda la posición.',
			preparar: llegar(5, 5, 3), mostrar: llegar(5), muestra: ['ventana.caduca', 'ventana.descarta', 'ventana.igual', 'ventana.maximo']
		}
	],
	retos: [
		{
			titulo: 'Todos candidatos', texto: 'Han llegado un 2 y un 5. Con dos llegadas más, haz que los tres valores de la ventana sean candidatos.', preparar: llegar(2, 5), limite: 2,
			pista: 'Un candidato solo sobrevive si detrás no llega nadie mayor.', solucion: llegar(4, 3),
			logrado: ({ modelo }) => modelo.fila.length === 4 && modelo.bicola.length === 3
		},
		{
			titulo: 'Que baje el máximo', texto: 'El máximo es 9. Con dos llegadas más, consigue que sea 4.', preparar: llegar(3, 9, 4), limite: 2,
			pista: 'El 9 saldrá cuando la ventana avance lo suficiente. Mientras tanto, no superes al 4.', solucion: llegar(2, 1),
			logrado: ({ modelo }) => modelo.fila.length === 5 && modelo.bicola[0].v === 4
		}
	],
	casosLimite: [
		[consultar, vaciar, ...llegar(1), consultar, vaciar, vaciar],
		[...llegar(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), consultar],
		{ parametros: { ancho: 5 }, acciones: [...llegar(99, 88, 77, 66, 55, 44, 33, 22, 11, 99), ...recorrer(5, 5, 5, 5, 5, 5)] },
		{ parametros: { ancho: 2 }, acciones: recorrer(9, 1, 1, 8, 7, 7, 2) }
	]
};

export default definir({
	id: 'pila-monotona',
	textos,
	guia,
	leyenda: { nuevo: 'Acaba de llegar o de entrar', encontrado: 'La respuesta', borrar: 'Ya tiene respuesta y va a salir', descartado: 'Deja de ser candidato' },
	variantes: { siguienteMayor, ventana }
});
