import { definir, texto } from '../../../nucleo/definir.js';
import { Huffman, ESPACIO, MAX_DISTINTAS } from './modelo.js';
import { dibujarTodo, dibujarSoloArbol } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = escrito => ['construir', { texto: escrito }];
const codificar = escrito => ['codificar', { texto: escrito }];
const decodificar = bits => ['decodificar', { bits }];

// ---- Campos -------------------------------------------------------------------

const PALABRAS = ['ABRACADABRA', 'MISISIPI', 'COCODRILO', 'SUSURROS', 'BANANA', 'PARALELEPIPEDO', 'TRES TRISTES TIGRES', 'MI MAMA ME MIMA', 'ANA', 'CARACOLA', 'AAAABBBCCD', 'ABCDABCD'];
const letrasDelArbol = m => m.tabla.map(fila => (fila.letra === ESPACIO ? ' ' : fila.letra));
const deLetras = proponer => texto('texto', 'Texto', { largo: 20, patron: /^[\p{L} ]+$/u, ayuda: 'usa solo letras y espacios.', proponer });

/** Una palabra con las letras que ya tienen código. */
function inventarMensaje(m, azar) {
	const letras = letrasDelArbol(m).filter(letra => letra !== ' ');
	return letras.length ? Array.from({ length: azar.entre(3, 9) }, () => azar.elegir(letras)).join('') : azar.elegir(PALABRAS);
}

/** Bits que dicen algo con el árbol de ahora. De vez en cuando falta el último. */
function inventarBits(m, azar) {
	if (!m.raiz) {
		return '0110';
	}
	let bits = '';
	while (bits.length < 8) {
		bits += m.codigoDe(azar.elegir(m.tabla).letra);
	}
	return azar.real() < 0.15 ? bits.slice(0, -1) : bits;
}

const campoBits = texto('bits', 'Bits', { largo: 24, patron: /^[01 ]+$/, ayuda: 'usa solo ceros y unos.', proponer: inventarBits });

// ---- Reglas -------------------------------------------------------------------

const nodosDe = n => (n ? [n, ...nodosDe(n.izq), ...nodosDe(n.der)] : []);
const ninguno = mal => mal.length === 0 || mal;

const reglas = [
	{
		texto: 'Cada nodo con hijos pesa lo que suman los dos.',
		revisar: m => ninguno(m.arboles.flatMap(nodosDe).filter(n => !n.letra && n.v !== n.izq.v + n.der.v))
	},
	{
		texto: 'Los árboles en espera van del que menos pesa al que más.',
		revisar: m => ninguno(m.cola.filter((n, i) => i > 0 && n.v < m.cola[i - 1].v))
	},
	{
		texto: 'Ningún código es el comienzo de otro.',
		revisar: m => {
			const conCodigo = m.tabla.filter(fila => fila.codigo);
			return ninguno(conCodigo.filter(f => conCodigo.some(g => g !== f && g.codigo.startsWith(f.codigo))).map(f => m.casillaDe(f)));
		}
	}
];

// ---- Retos --------------------------------------------------------------------

const largos = m => m.tabla.map(fila => fila.codigo?.length);

export default definir({
	id: 'huffman',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	variantes: {
		letras: {
			titulo: 'Códigos para un texto',
			resumen: 'Se unen siempre los dos árboles que menos pesan, hasta que queda uno.',
			modelo: Huffman,
			dibujar: dibujarTodo,
			vistas: { todo: { titulo: 'Árbol y tabla', dibujar: dibujarTodo }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol } },
			vistaMovil: 'arbol',
			parametros: { empates: { titulo: 'En un empate, el árbol nuevo va', opciones: [['detras', 'detrás'], ['delante', 'delante']], inicial: 'detras' } },
			contadores: { fusiones: 'Uniones', bits: 'Bits' },
			leyenda: { comparando: 'Empatan', nuevo: 'Recién escrito o creado', encontrado: 'Terminado' },
			operaciones: {
				construir: { titulo: 'Crear el árbol', principal: true, campos: [deLetras((_, azar) => azar.elegir(PALABRAS))], ayuda: `Hasta ${MAX_DISTINTAS} letras distintas. El espacio cuenta como una más y se dibuja ${ESPACIO}` },
				codificar: { titulo: 'Codificar', campos: [deLetras(inventarMensaje)], ayuda: 'Escribe un mensaje con las letras del árbol y conviértelo en bits' },
				decodificar: { titulo: 'Decodificar', campos: [campoBits], ayuda: 'Escribe ceros y unos seguidos y mira qué mensaje esconden.' }
			},
			reglas,
			escenarios: [
				{
					titulo: 'De un texto a un árbol', texto: 'ABRACADABRA repite mucho la A y casi nada la C y la D. Se nota en sus códigos.',
					mostrar: [construir('ABRACADABRA')], muestra: ['contar', 'hojas', 'une.saca', 'une.padre', 'vuelve.detras', 'vuelve.delante', 'une.raiz', 'codigos.regla', 'codigo.rara', 'coste.menos']
				},
				{
					titulo: 'Escribir y leer un mensaje', texto: 'Los códigos van pegados, sin separadores, y aun así se leen sin dudar.',
					preparar: [construir('ABRACADABRA')], mostrar: [codificar('BARCA'), decodificar('10001110')], muestra: ['cod.letra', 'cod.menos', 'dec.baja', 'dec.letra', 'dec.fin']
				},
				{
					titulo: 'Otro árbol, los mismos bits', texto: 'Con la otra norma para los empates cambian los códigos, pero el texto sigue ocupando 23 bits.',
					parametros: { empates: 'delante' }, mostrar: [construir('ABRACADABRA')], muestra: ['vuelve.delante.empate', 'coste.menos']
				},
				{
					titulo: 'Un árbol en escalera', texto: 'Cada letra sale tanto como las dos que la siguen juntas, y el árbol nuevo vuelve a unirse enseguida.',
					mostrar: [construir('AAAAAAAABBBBBCCCDDEF')], muestra: ['codigo.rara', 'coste.menos']
				},
				{
					titulo: 'Cuando no se gana nada', texto: 'Si todas las letras salen lo mismo, todos los códigos miden igual.',
					mostrar: [construir('ABCDABCD')], muestra: ['coste.igual']
				},
				{
					titulo: 'Una sola letra', texto: 'El camino hasta la única hoja está vacío, pero algo hay que escribir.',
					mostrar: [construir('AAAA'), decodificar('000')], muestra: ['una.arbol', 'una.codigo', 'dec.una']
				}
			],
			retos: [
				{
					titulo: 'Un mensaje que sale caro', texto: 'Codifica un mensaje que con este árbol ocupe más que con 2 bits por letra.', preparar: [construir('MISISIPI')], limite: 1,
					pista: '¿Qué letras tienen los códigos más largos?', solucion: [codificar('PMPM')], logrado: ({ claves }) => claves.includes('cod.mas')
				},
				{
					titulo: 'Cuatro letras en escalera', texto: 'Crea un árbol con cuatro letras distintas y códigos de 1, 2, 3 y 3 bits.', limite: 1,
					pista: 'Haz que una letra salga mucho más que las otras tres. Después, lo mismo con las que quedan.', solucion: [construir('AAAABBCD')],
					logrado: ({ modelo }) => modelo.rotulado && largos(modelo).sort().join() === '1,2,3,3'
				}
			],
			casosLimite: [
				[codificar('HOLA'), decodificar('010')],
				[construir('MURCIELAGO'), construir('AB'), codificar('ABBA'), decodificar('0110')],
				[construir('Tres tristes tigres'), codificar('siete'), codificar('rey'), codificar('es')],
				[construir('ABRACADABRA'), codificar('CD'), decodificar('1010 0 11'), decodificar('1')],
				[construir('aaaaaaa'), codificar('AA'), codificar('AB'), decodificar('0010'), decodificar('1')],
				[construir('AABB'), construir('ABCDEFGH'), codificar('HOLA'), codificar('ABBA')],
				[construir('AAAAAB'), codificar('B'), decodificar('0')],
				[construir('Z'), codificar('Z'), decodificar('0')],
				[construir('ABC'), codificar('A'), decodificar('00000')],
				[construir('AAAAAAAAABCDEFGHHHHH'), codificar('BCDEFGHBCDEFGHBCDEFG')]
			]
		}
	}
});
