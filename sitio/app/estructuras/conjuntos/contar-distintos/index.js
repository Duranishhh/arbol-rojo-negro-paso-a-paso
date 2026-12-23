import { definir, numero } from '../../../nucleo/definir.js';
import { HyperLogLog, UnSoloRecord, MAX_VALOR, registro } from './modelo.js';
import { dibujarRegistros, dibujarRegistrosEstrecha, dibujarRecord, dibujarRecordEstrecha } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

/** De vez en cuando, uno que ya ha pasado: los repetidos también hay que verlos. */
const valor = numero('valor', 'Valor', {
	min: 0, max: MAX_VALOR, proponer: (m, azar) => (m.vistos.size > 0 && azar.real() < 0.25 ? azar.elegir([...m.vistos]) : azar.entero(MAX_VALOR + 1))
});
const cuantos = numero('cuantos', 'Cuántos', { min: 1, max: 1000, proponer: (m, azar) => azar.elegir([5, 12, 20, 50, 100, 200, 500]) });

const anadir = (...valores) => valores.map(v => ['anadir', { valor: v }]);
const cargar = n => [['cargar', { cuantos: n }]];
const estimar = [['estimar', {}]];
const repetir = [['repetir', {}]];

const operaciones = {
	anadir: { titulo: 'Añadir', principal: true, campos: [valor], ayuda: 'Llega un valor, nuevo o repetido' },
	cargar: { titulo: 'Añadir muchos', campos: [cuantos], ayuda: 'Valores distintos, elegidos al azar.' },
	estimar: { titulo: 'Estimar', frecuencia: 6, ayuda: 'Cuántos distintos han llegado, según el contador' },
	repetir: { titulo: 'Repetir todos', frecuencia: 2, ayuda: 'Vuelven a llegar todos los de antes' }
};

// ---- Reglas --------------------------------------------------------------------

const culpables = (m, falla) => {
	const mal = m.registros.flatMap((r, j) => (falla(r, j) ? [registro(j)] : []));
	return mal.length === 0 || mal;
};
const guardaElRecord = texto => ({
	texto,
	revisar: m => {
		const esperados = m.registrosDe(m.vistos);
		return culpables(m, (r, j) => r !== esperados[j]);
	}
});
const conTope = { texto: 'Ningún récord pasa de la posición que sigue al último bit.', revisar: m => culpables(m, r => r < 0 || r > m.tope) };

// ---- Variantes -----------------------------------------------------------------

const vistas = (ancha, estrecha) => ({ ancha: { titulo: 'Ancha', dibujar: ancha }, estrecha: { titulo: 'Estrecha', dibujar: estrecha } });

const hyperloglog = {
	titulo: 'Con registros',
	resumen: 'HyperLogLog: los valores se reparten entre varios registros y se combinan sus récords.',
	modelo: HyperLogLog, dibujar: dibujarRegistros, vistas: vistas(dibujarRegistros, dibujarRegistrosEstrecha), vistaMovil: 'estrecha',
	estados: ['activo', 'nuevo', 'visitado', 'comparando'],
	parametros: { registros: { titulo: 'Registros', opciones: [[8, '8'], [16, '16'], [32, '32']], inicial: 16 } },
	operaciones: {
		...operaciones,
		juntar: {
			titulo: 'Juntar', frecuencia: 3, ayuda: 'Se une a otro contador que ha visto otros valores y algunos de los nuestros.',
			campos: [
				numero('propios', 'Que solo ha visto el otro', { min: 0, max: 500, proponer: (m, azar) => azar.elegir([5, 10, 20, 50, 100]) }),
				numero('comunes', 'Que han visto los dos', { min: 0, max: m => m.vistos.size, proponer: (m, azar) => azar.entero(m.vistos.size + 1) })
			]
		},
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [guardaElRecord('Cada registro guarda la posición más lejana de los valores que le han tocado.'), conTope],
	escenarios: [
		{ titulo: 'Un valor nuevo y una estimación', texto: 'Los primeros bits eligen registro. En los demás solo importa dónde aparece el primer 1.', preparar: cargar(100), mostrar: [...anadir(19), ...estimar], muestra: ['hash', 'registro', 'racha', 'guardar.record', 'estimar.opiniones', 'estimar.media', 'estimar.bruta', 'estimar.final'] },
		{ titulo: 'Con pocos valores', texto: 'Los récords todavía no dicen nada. Es mejor contar cuántos registros siguen vacíos.', preparar: anadir(1, 2, 3, 4, 9), mostrar: estimar, muestra: ['estimar.pocos', 'estimar.vacios', 'estimar.clavada'] },
		{ titulo: 'Los repetidos no cuentan', texto: 'Vuelve uno, y luego vuelven todos. Nada se mueve.', preparar: anadir(1, 2, 3, 4, 9, 19), mostrar: [...anadir(4), ...repetir], muestra: ['guardar.repetido', 'repetir'] },
		{ titulo: 'Ochocientos valores en 16 números', texto: 'Llegan en tandas, cada una tan grande como todas las anteriores juntas.', mostrar: [...cargar(800), ...estimar], muestra: ['cargar.tanda', 'cargar.fin', 'estimar.final'] },
		{ titulo: 'Los mismos, con la mitad de registros', texto: 'Se ahorra memoria y se paga en error.', parametros: { registros: 8 }, preparar: cargar(800), mostrar: estimar, muestra: ['estimar.media', 'estimar.final'] },
		{ titulo: 'Juntar dos contadores', texto: 'Han visto valores distintos y algunos iguales. Los iguales no cuentan doble.', preparar: cargar(100), mostrar: [['juntar', { propios: 60, comunes: 40 }]], muestra: ['juntar.otro', 'juntar.maximo', 'juntar.fin'] }
	],
	retos: [
		{
			titulo: 'Una respuesta exacta', texto: 'Añade al menos tres valores distintos y consigue que la estimación acierte de lleno.', limite: 8,
			pista: 'Con tan pocos se cuentan los registros vacíos. Te interesa que cada valor caiga en un registro distinto.', solucion: [...anadir(1, 2, 3), ...estimar],
			logrado: ({ modelo, claves }) => modelo.vistos.size >= 3 && claves.includes('estimar.clavada')
		},
		{
			titulo: 'Juntar sin que cambie nada', texto: 'Junta este contador con otro que haya visto al menos 10 valores, sin que suba ningún récord.', preparar: cargar(30), limite: 2,
			pista: 'Piensa en lo que pasa con los valores que ya habían pasado por aquí.', solucion: [['juntar', { propios: 0, comunes: 10 }]],
			logrado: ({ pasos }) => pasos.some((p, i) => p.clave === 'juntar.maximo' && p.datos.cambian.texto === '0' && Number(pasos[i - 1].datos.cuantos.texto) >= 10)
		}
	],
	casosLimite: [
		[...estimar, ...repetir, ['juntar', { propios: 0, comunes: 0 }], ...anadir(357, 357), ...estimar, ['vaciar', {}], ...estimar],
		[...cargar(1000), ...cargar(1000), ...cargar(1), ['juntar', { propios: 1, comunes: 5 }], ['juntar', { propios: 0, comunes: 2000 }], ...estimar],
		{ parametros: { registros: 8 }, acciones: [...anadir(5), ...estimar, ['vaciar', {}], ...anadir(9477), ...estimar, ...cargar(1)] },
		{ parametros: { registros: 32 }, acciones: [...anadir(6961), ...cargar(500), ...estimar] }
	]
};

const record = {
	titulo: 'Un solo récord',
	resumen: 'La idea de partida: recordar solo lo más raro que ha pasado. Falla mucho, y se ve por qué.',
	modelo: UnSoloRecord, dibujar: dibujarRecord, vistas: vistas(dibujarRecord, dibujarRecordEstrecha), vistaMovil: 'estrecha',
	estados: ['activo', 'nuevo', 'visitado'],
	costes: [
		{ operacion: 'Añadir', medio: '1', peor: '1', porque: 'Una función hash y una comparación, lleguen los que lleguen.' },
		{ operacion: 'Estimar', medio: '1', peor: '1', porque: 'Solo hay que leer un número.' }
	],
	memoria: 'un solo número pequeño. Con 16 bits llega como mucho a 17.',
	operaciones: { ...operaciones, vaciar: { titulo: 'Vaciar' } },
	reglas: [guardaElRecord('El récord es la posición más lejana de todos los valores que han llegado.'), conTope],
	escenarios: [
		{ titulo: 'Cada columna es la mitad de la anterior', texto: 'Con mil valores se ve de dónde sale la idea.', mostrar: [...cargar(1000), ...estimar], muestra: ['uno.tanda', 'uno.reparto', 'uno.opinion', 'uno.mitad', 'uno.cerca'] },
		{ titulo: 'Un golpe de suerte lo estropea', texto: 'Han pasado veinte valores. Llega uno muy raro y la respuesta se dispara.', preparar: cargar(20), mostrar: [...anadir(986), ...estimar], muestra: ['hash', 'uno.racha', 'guardar.record', 'uno.lejos'] },
		{ titulo: 'Los repetidos no cuentan', texto: 'El mismo valor da siempre los mismos bits, así que no puede batir su propio récord.', preparar: anadir(4, 10, 42), mostrar: [...anadir(10), ...repetir], muestra: ['guardar.repetido', 'repetir'] }
	],
	retos: [
		{
			titulo: 'Cien llegadas más y el mismo récord', texto: 'Han llegado 50 valores. Haz que lleguen al menos 100 más sin que cambie la respuesta.', preparar: cargar(50), limite: 3,
			pista: 'No tienen por qué ser valores nuevos.', solucion: [...repetir, ...repetir],
			logrado: ({ modelo, claves }) => modelo.llegadas >= 150 && !claves.includes('guardar.record') && !claves.includes('uno.tanda')
		}
	],
	casosLimite: [
		[...estimar, ...repetir, ...anadir(986), ...estimar, ...anadir(0, 9999, 9999), ...estimar, ['vaciar', {}]],
		[...cargar(1000), ...cargar(1000), ...cargar(1), ...repetir, ...estimar]
	]
};

export default definir({
	id: 'contar-distintos',
	textos,
	guia,
	leyenda: { activo: 'De quién se habla ahora', nuevo: 'Ha batido su récord', visitado: 'No cambia', comparando: 'Sin estrenar' },
	variantes: { hyperloglog, record }
});
