import { definir, texto } from '../../../nucleo/definir.js';
import { AhoCorasick, finalMasLargo } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const DE_PRUEBA = ['he', 'she', 'his', 'hers', 'ola', 'cola', 'colas', 'las', 'sol', 'solo', 'loro', 'oro', 'a', 'aa', 'ana', 'nada', 'dan', 'mana', 'casa', 'asa', 'sal', 'cal'];
const letras = { minusculas: true, patron: /^[a-záéíóúüñ]+$/i, ayuda: 'solo letras, sin espacios ni números.' };

const palabra = texto('palabra', 'Palabra', { ...letras, largo: 6, proponer: (m, azar) => azar.elegir(DE_PRUEBA) });

/** Trozos de las palabras guardadas, pegados: así casi siempre aparece alguna. */
const enTexto = texto('texto', 'Texto', {
	...letras, largo: 12,
	proponer: (m, azar) => {
		const guardadas = m.palabras();
		const trozo = () => {
			const elegida = azar.elegir(guardadas.length > 0 && azar.real() < 0.85 ? guardadas : DE_PRUEBA);
			return azar.real() < 0.6 ? elegida : elegida.slice(0, azar.entre(1, elegida.length));
		};
		return (trozo() + trozo() + trozo()).slice(0, 12);
	}
});

const agregar = (...palabras) => palabras.map(p => ['agregar', { palabra: p }]);
const buscar = escrito => [['buscar', { texto: escrito }]];
const enlazar = [['enlazar', {}]];

const todosOCulpables = mal => mal.length === 0 || mal;

const reglas = [
	{
		texto: 'Cada enlace de fallo lleva al final más largo de ese texto que está en el trie.',
		revisar: m => {
			const textosDelTrie = new Set(m.nodos().map(n => n.texto));
			return todosOCulpables(m.nodos().filter(n => n.fallo && n.fallo.texto !== finalMasLargo(n.texto, t => textosDelTrie.has(t))));
		}
	},
	{
		texto: 'Cada enlace de salida lleva a la palabra guardada más larga en la que termina ese texto.',
		revisar: m => {
			const guardadas = m.palabras();
			return todosOCulpables(m.nodos().filter(n => n.salida && n.salida.texto !== finalMasLargo(n.texto, t => guardadas.includes(t))));
		}
	}
];

const APARICIONES = ['buscar.propia', 'buscar.salida', 'buscar.soloSalida'];

export default definir({
	id: 'aho-corasick',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'encontrado', 'descartado'],
	variantes: {
		clasico: {
			titulo: 'Con enlaces de fallo',
			resumen: 'Primero las palabras, después los enlaces y al final el texto.',
			modelo: AhoCorasick,
			dibujar,
			leyenda: { frontera: 'Entra en la cola', encontrado: 'Palabra o destino del enlace', descartado: 'Letra que no abre ninguna palabra' },
			contadores: { creados: 'Nodos creados', enlaces: 'Enlaces de fallo puestos', letras: 'Letras leídas', saltos: 'Saltos por enlaces de fallo', apariciones: 'Apariciones' },
			operaciones: {
				agregar: { titulo: 'Añadir palabra', principal: true, campos: [palabra], frecuencia: 6 },
				enlazar: { titulo: 'Poner enlaces', ayuda: 'Calcula los enlaces de fallo y de salida, por niveles', frecuencia: 5 },
				buscar: { titulo: 'Leer un texto', campos: [enTexto], ayuda: 'Encuentra todas las apariciones de todas las palabras', frecuencia: 5 },
				vaciar: { titulo: 'Vaciar', frecuencia: 2 }
			},
			reglas,
			escenarios: [
				{
					titulo: 'Cuatro palabras en una pasada', texto: 'Buscamos «he», «she», «his» y «hers» dentro de «ushers», leyendo cada letra una sola vez.',
					preparar: [...agregar('he', 'she', 'his', 'hers'), ...enlazar], mostrar: buscar('ushers'), muestra: ['buscar.nada', 'buscar.propia', 'buscar.salida', 'buscar.falla', 'buscar.fin']
				},
				{
					titulo: 'Cómo se ponen los enlaces', texto: 'Nivel a nivel y con una cola: el enlace de cada nodo sale del de su padre.',
					preparar: agregar('he', 'she', 'his'), mostrar: enlazar, muestra: ['enlazar.unaLetra', 'enlazar.desde', 'enlazar.pone', 'enlazar.aRaiz', 'enlazar.salida', 'enlazar.fin']
				},
				{
					titulo: 'Una palabra dentro de otra', texto: 'En «abcd», la palabra «bc» solo se descubre gracias al enlace de salida.',
					preparar: [...agregar('abcd', 'bc'), ...enlazar], mostrar: buscar('abcd'), muestra: ['buscar.soloSalida', 'buscar.propia']
				},
				{
					titulo: 'Apariciones que se pisan', texto: '«a», «aa» y «aaa» en «aaaa»: en una sola letra pueden terminar las tres.',
					preparar: [...agregar('a', 'aa', 'aaa'), ...enlazar], mostrar: buscar('aaaa'), muestra: ['buscar.propia', 'buscar.salida', 'buscar.falla']
				},
				{
					titulo: 'Varios saltos para un enlace', texto: 'Con «ababac», la última letra no encaja a la primera y hay que seguir varios enlaces de fallo.',
					preparar: agregar('ababac'), mostrar: enlazar, muestra: ['enlazar.salta', 'enlazar.aRaiz']
				},
				{
					titulo: 'Llega otra palabra', texto: 'Al añadir «ola» hay que rehacer los enlaces. Entonces sí aparece dentro de «colas».',
					preparar: [...agregar('colas'), ...enlazar], mostrar: [...agregar('ola'), ...enlazar, ...buscar('colas')], muestra: ['agregar.caducan', 'agregar.crea', 'enlazar.salida', 'buscar.soloSalida']
				}
			],
			retos: [
				{
					titulo: 'Tres en cinco letras', texto: 'Escribe un texto de cinco letras en el que haya, al menos, tres apariciones de estas palabras.', preparar: [...agregar('he', 'she', 'his', 'hers'), ...enlazar], limite: 1,
					pista: '«she» ya trae otra palabra dentro. ¿Se puede alargar por el final?', solucion: buscar('shers'),
					logrado: ({ claves }) => claves.filter(c => APARICIONES.includes(c)).length >= 3 && claves.filter(c => c === 'buscar.avanza' || c === 'buscar.nada').length === 5
				},
				{
					titulo: 'Dentro, pero no al final', texto: 'Con dos palabras, consigue un enlace de salida que nazca en un nodo que no sea una palabra.', limite: 3,
					pista: 'La corta tiene que estar en medio de la larga. No olvides poner los enlaces.', solucion: [...agregar('nadar', 'ad'), ...enlazar],
					logrado: ({ modelo: m }) => m.construido && m.palabras().length === 2 && m.nodos().some(n => n.salida && !n.fin)
				}
			],
			casosLimite: [
				[...enlazar, ...buscar('a'), ['vaciar', {}]],
				[...agregar('a'), ...buscar('a'), ...enlazar, ...enlazar, ...buscar('b'), ...buscar('a'), ...agregar('a')],
				// Una palabra que es el principio de otra, añadida después.
				[...agregar('solo', 'sol'), ...enlazar, ...buscar('solosol')],
				// La salida pasa por un nodo que no es palabra.
				[...agregar('xabcd', 'abcz', 'c'), ...enlazar, ...buscar('xabcz')],
				// Lo más grande que cabe, y una palabra de más.
				[...agregar('abcdef', 'bcdefg', 'cdefgh', 'defghi', 'efghij', 'fghijk', 'z'), ...enlazar, ...buscar('abcdefghijkl')],
				[...agregar('a', 'aa', 'aaa', 'aaaa', 'aaaaa', 'aaaaaa'), ...enlazar, ...buscar('aaaaaaaaaaaa')]
			]
		}
	}
});
