import { definir, numero, texto } from '../../../nucleo/definir.js';
import { CacheLFU } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const LETRAS = [...'ABCDEFGH'];
const poner = (clave, valor) => ['poner', { clave, valor }];
const obtener = (...claves) => claves.map(clave => ['obtener', { clave }]);
const minima = ['minima', {}];

const campoClave = proponer => texto('clave', 'Clave', { largo: 1, patron: /^[A-Za-zÑñ]$/, ayuda: 'tiene que ser una sola letra.', proponer });
const cualquiera = (m, azar) => azar.elegir(LETRAS);
const guardada = (m, azar) => {
	const dentro = m.fichas().map(f => f.v);
	return dentro.length > 0 && azar.real() < 0.8 ? azar.elegir(dentro) : cualquiera(m, azar);
};

const operaciones = {
	poner: { titulo: 'Poner', principal: true, campos: [campoClave(cualquiera), numero('valor', 'Valor', { min: 0, max: 999 })], ayuda: 'Guarda un valor con su clave. Si la clave ya está, cambia su valor.', frecuencia: 5 },
	obtener: { titulo: 'Obtener', campos: [campoClave(guardada)], ayuda: 'Pide el valor de una clave. Si está, cuenta como un uso.', frecuencia: 7 },
	minima: { titulo: 'Quién saldría', ayuda: 'Qué clave se echaría ahora mismo si hiciera falta sitio.' },
	vaciar: { titulo: 'Vaciar' }
};

const oCulpables = lista => lista.length === 0 || lista;
const reglas = [
	{ texto: 'Cada clave está en el grupo de sus usos.', revisar: m => oCulpables(m.fichas().filter(f => f.grupo?.usos !== f.usos)) },
	{ texto: 'Los grupos van de menos a más usos.', revisar: m => oCulpables(m.listaDeGrupos().filter(g => g.ant && g.ant.usos >= g.usos)) },
	{ texto: 'No hay ningún grupo vacío.', revisar: m => oCulpables(m.listaDeGrupos().filter(g => !g.primera)) }
];

const cabenTres = { capacidad: 3 };

export default definir({
	id: 'cache-lfu',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	variantes: {
		grupos: {
			titulo: 'Con listas por frecuencia',
			resumen: 'Un grupo por cada número de usos. Si hay empate, sale la que lleva más tiempo sin usarse.',
			modelo: CacheLFU,
			dibujar,
			operaciones,
			reglas,
			parametros: { capacidad: { titulo: 'Capacidad', min: 0, max: 6, inicial: 4 } },
			escenarios: [
				{
					titulo: 'Sale la menos usada', texto: 'Usar D la cambia de grupo. Después llega E, ya no cabe, y sale la que tiene menos usos.',
					preparar: [poner('A', 10), poner('B', 20), poner('C', 30), poner('D', 40), ...obtener('A', 'A', 'C')],
					mostrar: [...obtener('D'), poner('E', 50)], muestra: ['obtener.si', 'subir.entra.detras', 'poner.llena', 'expulsar.unica', 'alta.sola']
				},
				{
					titulo: 'Un empate', texto: 'A y C tienen los mismos usos. Al llegar D sale A, que lleva más tiempo sin usarse.', parametros: { capacidad: 2 },
					preparar: [poner('A', 10), poner('B', 20), ...obtener('A'), poner('C', 30)],
					mostrar: [...obtener('C'), poner('D', 40)], muestra: ['grupo.fuera.primero', 'expulsar.empate', 'alta.grupo']
				},
				{
					titulo: 'Grupos que nacen y desaparecen', texto: 'Solo hay un grupo para cada número de usos que exista de verdad.', parametros: cabenTres,
					preparar: [poner('A', 10), poner('B', 20), poner('C', 30), ...obtener('A', 'A', 'A')],
					mostrar: obtener('B', 'B', 'B'), muestra: ['subir.crearEnMedio', 'grupo.fuera.enMedio', 'subir.entra.detras']
				},
				{
					titulo: 'Una vieja gloria', texto: 'A se usó mucho hace tiempo y ya nadie la pide. Aun así se queda, y las recién llegadas se echan unas a otras.', parametros: cabenTres,
					preparar: [poner('A', 10), ...obtener('A', 'A', 'A', 'A'), poner('B', 20), ...obtener('B'), poner('C', 30)],
					mostrar: [poner('D', 40), poner('E', 50), ...obtener('C')], muestra: ['expulsar.unica.noLru', 'obtener.no']
				},
				{
					titulo: 'Cambiar un valor también es usar', texto: 'B ya estaba, así que no se echa a nadie. Y B deja de ser la próxima en salir.', parametros: cabenTres,
					preparar: [poner('A', 10), poner('B', 20), poner('C', 30), ...obtener('A')],
					mostrar: [minima, poner('B', 99), minima], muestra: ['minima.empate', 'poner.cambia', 'minima.unica']
				}
			],
			retos: [
				{
					titulo: 'Salva a B', texto: 'La caché está llena y B es la próxima en salir. Guarda D consiguiendo que salga C.', parametros: cabenTres,
					preparar: [poner('A', 10), poner('B', 20), poner('C', 30), ...obtener('A')], limite: 2,
					pista: 'B sale primero porque empata con C y lleva más tiempo sin usarse. ¿Qué rompe el empate?', solucion: [...obtener('B'), poner('D', 40)],
					logrado: ({ modelo }) => modelo.fichas().map(f => f.v).sort().join('') === 'ABD'
				},
				{
					titulo: 'Echa a la más antigua', texto: 'A tiene 2 usos y es la que lleva más tiempo sin usarse. Consigue que salga ella al guardar D.', parametros: cabenTres,
					preparar: [poner('A', 10), ...obtener('A'), poner('B', 20), poner('C', 30)], limite: 3,
					pista: 'Mientras haya alguna clave con 1 uso, A no saldrá.', solucion: [...obtener('B', 'C'), poner('D', 40)],
					logrado: ({ modelo }) => modelo.fichas().map(f => f.v).sort().join('') === 'BCD'
				}
			],
			casosLimite: [
				[minima, ...obtener('A'), ['vaciar', {}], poner('a', 0), ...obtener('A', 'a'), poner('A', 0), minima],
				{ parametros: { capacidad: 0 }, acciones: [poner('A', 1), ...obtener('A'), minima, ['vaciar', {}]] },
				{ parametros: { capacidad: 1 }, acciones: [poner('A', 1), poner('B', 2), ...obtener('B'), poner('C', 3), ...obtener('B', 'C')] },
				{ parametros: cabenTres, acciones: [poner('A', 1), poner('B', 2), poner('C', 3), ...obtener('B', 'C', 'A', 'C'), poner('D', 4), poner('E', 5)] },
				// Sale la de en medio de un grupo y entra en otro que ya existía.
				[poner('A', 1), ...obtener('A'), poner('B', 2), poner('C', 3), poner('D', 4), ...obtener('C')],
				// Un empate con otra más antigua en un grupo superior.
				{ parametros: cabenTres, acciones: [poner('A', 1), ...obtener('A', 'A'), poner('B', 2), poner('C', 3), poner('D', 4)] },
				{ parametros: { capacidad: 6 }, acciones: [...'ABCDEF'].flatMap((c, k) => [poner(c, 999), ...obtener(...Array(k).fill(c))]) }
			]
		}
	}
});
