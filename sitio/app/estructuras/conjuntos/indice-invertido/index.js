import { definir, texto } from '../../../nucleo/definir.js';
import { IndiceInvertido } from './modelo.js';
import { dibujar, dibujarSoloIndice } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const VOCABULARIO = ['gato', 'perro', 'negro', 'duerme', 'come', 'mira', 'pan', 'corre', 'pez', 'luna'];

const indexar = (...documentos) => documentos.map(valor => ['indexar', { valor }]);
const buscar = palabra => ['buscar', { palabra }];
const ambas = (palabra, otra) => ['buscarAmbas', { palabra, otra }];
const alguna = (palabra, otra) => ['buscarAlguna', { palabra, otra }];

const documento = texto('valor', 'Documento', {
	largo: 35, minusculas: true, patron: /^\p{L}{1,8}(\s+\p{L}{1,8}){0,3}$/u, ayuda: 'de una a cuatro palabras, de 8 letras como mucho y sin signos.',
	proponer: (m, azar) => Array.from({ length: azar.entre(2, 4) }, () => azar.elegir(VOCABULARIO)).join(' ')
});

const palabra = (nombre, titulo) => texto(nombre, titulo, {
	largo: 8, minusculas: true, patron: /^\p{L}+$/u, ayuda: 'una sola palabra, sin espacios ni signos.',
	proponer: (m, azar) => azar.elegir(m.filas.length > 0 && azar.real() < 0.8 ? m.palabras() : VOCABULARIO)
});

const una = palabra('palabra', 'Palabra');
const otra = palabra('otra', 'Otra palabra');

const operaciones = {
	indexar: { titulo: 'Añadir documento', principal: true, campos: [documento] },
	buscar: { titulo: 'Buscar una', campos: [una] },
	buscarAmbas: { titulo: 'Buscar las dos', campos: [una, otra], ayuda: 'Los documentos que tienen las dos palabras.', frecuencia: 6 },
	buscarAlguna: { titulo: 'Buscar cualquiera', campos: [una, otra], ayuda: 'Los documentos que tienen al menos una de las dos.', frecuencia: 6 },
	vaciar: { titulo: 'Vaciar' }
};

const reglas = [
	{
		texto: 'Cada lista va de menor a mayor y sin repetir.',
		revisar: m => siNinguno(m.filas.flatMap(f => f.lista.filter((d, i) => i > 0 && f.lista[i - 1].v >= d.v)))
	},
	{
		texto: 'Cada documento está apuntado en la fila de todas sus palabras.',
		revisar: m => siNinguno(m.documentos.flatMap(doc => doc.palabras.filter(p => !m.filaDe(p.v)?.lista.some(d => d.v === doc.numero.v))))
	},
	{
		texto: 'Ninguna lista apunta un documento que no tenga la palabra.',
		revisar: m => siNinguno(m.filas.flatMap(f => f.lista.filter(d => !m.documentos[d.v - 1].palabras.some(p => p.v === f.v))))
	}
];

const siNinguno = culpables => culpables.length === 0 || culpables;

const BASE = ['gato negro duerme', 'perro negro come', 'gato mira perro', 'perro duerme', 'gato come pan', 'perro mira negro', 'perro corre'];

export default definir({
	id: 'indice-invertido',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'error'],
	variantes: {
		listas: {
			titulo: 'Listas ordenadas',
			resumen: 'Cada palabra lleva la lista, de menor a mayor, de los documentos en los que sale.',
			modelo: IndiceInvertido,
			dibujar,
			vistas: { todo: { titulo: 'Documentos e índice', dibujar }, indice: { titulo: 'Solo el índice', dibujar: dibujarSoloIndice } },
			vistaMovil: 'indice',
			leyenda: { solucion: 'Documento que responde a la búsqueda' },
			operaciones,
			reglas,
			escenarios: [
				{
					titulo: 'De los textos al índice', texto: 'Entra un documento nuevo, se apunta en la fila de cada una de sus palabras y ya se puede buscar.', preparar: indexar(...BASE.slice(0, 4)),
					mostrar: [...indexar(BASE[4]), buscar('gato')], muestra: ['indexar.llega', 'palabra.conocida', 'palabra.nueva', 'indexar.fin', 'buscar.si']
				},
				{
					titulo: 'Gato y perro a la vez', texto: 'Dos cursores recorren las dos listas y se quedan con los números que coinciden.', preparar: indexar(...BASE),
					mostrar: [ambas('gato', 'perro')], muestra: ['mezcla.filas', 'mezcla.empieza', 'ambas.menor', 'ambas.igual', 'ambas.resto', 'ambas.fin']
				},
				{
					titulo: 'Con una de las dos basta', texto: 'El mismo recorrido, pero ahora ningún número se pierde: todos van al resultado, una vez cada uno.', preparar: indexar(...BASE),
					mostrar: [alguna('negro', 'duerme')], muestra: ['alguna.igual', 'alguna.menor', 'alguna.resto', 'alguna.fin']
				},
				{
					titulo: 'Una palabra repetida', texto: '«gato» sale dos veces en el mismo documento, pero se apunta una sola.', preparar: indexar(...BASE.slice(0, 2)),
					mostrar: indexar('gato mira gato'), muestra: ['palabra.repetida', 'indexar.fin']
				},
				{
					titulo: 'Palabras que no están', texto: '«luna» no sale en ningún texto. Lo que eso significa depende de si se piden las dos palabras o basta con una.', preparar: indexar(...BASE.slice(0, 5)),
					mostrar: [buscar('luna'), ambas('gato', 'luna'), alguna('gato', 'luna')], muestra: ['buscar.no', 'ambas.falta', 'alguna.falta']
				},
				{
					titulo: 'Nunca juntas', texto: 'Cada palabra está en algún documento, pero en ninguno están las dos.', preparar: indexar(...BASE),
					mostrar: [ambas('come', 'mira')], muestra: ['ambas.menor', 'ambas.vacio']
				}
			],
			retos: [
				{
					titulo: 'Dos sin abrir filas', texto: 'Añade un documento para que «gato» y «perro» salgan juntas en dos documentos, sin que el diccionario crezca.', preparar: indexar(...BASE.slice(0, 3)), limite: 1,
					pista: 'Usa solo palabras que ya tengan fila, y que entre ellas estén esas dos.', solucion: indexar('perro mira gato'),
					logrado: ({ modelo }) => modelo.filas.length === 6 && modelo.documentos.filter(d => ['gato', 'perro'].every(p => d.palabras.some(x => x.v === p))).length === 2
				},
				{
					titulo: 'Una sola comparación', texto: 'Pide las dos palabras a la vez, elegidas para que baste una comparación y el resultado esté vacío. Las dos tienen que tener fila.', preparar: indexar(...BASE), limite: 1,
					pista: 'Busca dos palabras que salgan en un solo documento, y que no sea el mismo.', solucion: [ambas('pan', 'corre')],
					logrado: ({ claves, pasos }) => claves.includes('ambas.vacio') && pasos.at(-1).cuenta.comparaciones === 1
				}
			],
			casosLimite: [
				[['vaciar', {}], buscar('gato'), ambas('gato', 'perro'), alguna('gato', 'perro'), ['vaciar', {}], ...indexar('gato'), buscar('gato'), ambas('gato', 'gato'), alguna('luna', 'luna')],
				[...indexar(...BASE, 'gato'), buscar('perro'), ['vaciar', {}], ...indexar('pan')],
				indexar('uno dos tres cuatro', 'cinco seis siete ocho', 'nueve diez once', 'nueve diez'),
				[...indexar('murmullo mandamás hormigón mármoles', 'pan pan pan pan'), ambas('murmullo', 'mandamás'), alguna('murmullo', 'pan')]
			]
		}
	}
});
