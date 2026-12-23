import { definir, texto } from '../../../nucleo/definir.js';
import { leer } from '../../_comun/palabras.js';
import { TrieDeSufijos, textoDe } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const MAX_LETRAS = 8;
const DE_PRUEBA = ['banana', 'papaya', 'patata', 'ananas', 'barbara', 'cancan', 'salsa', 'tartar', 'luna', 'abcabc', 'aaabbb', 'aaaaaaaa', 'ñandú', 'cocotero', 'a'];

const letras = { largo: MAX_LETRAS, minusculas: true, patron: /^[a-záéíóúüñ]+$/i, ayuda: 'solo letras, sin espacios ni números.' };

const campoTexto = texto('texto', 'Texto', { ...letras, proponer: (m, azar) => azar.elegir(DE_PRUEBA) });

/** Casi siempre algo que está en el texto. */
const campoTrozo = texto('trozo', 'Trozo', {
	...letras, proponer: (m, azar) => {
		const dentro = leer(m.letrasDelTexto);
		const de = dentro && azar.real() < 0.85 ? dentro : azar.elegir(DE_PRUEBA);
		const desde = azar.entero(de.length);
		return de.slice(desde, desde + azar.entre(1, 4));
	}
});

const construir = escrito => ['construir', { texto: escrito }];
const con = (operacion, trozo) => [operacion, { trozo }];

const caminosDelTexto = {
	texto: 'Lo que se lee desde la raíz hasta cualquier nodo es un trozo del texto.',
	revisar: m => {
		const mal = m.caminos().filter(c => !leer(m.texto).includes(textoDe(c))).map(c => c.at(-1));
		return mal.length === 0 || mal;
	}
};

const numerosJustos = {
	texto: 'Hasta un nodo con número se lee el sufijo que empieza en esa posición.',
	revisar: m => {
		const mal = m.caminos().filter(c => c.at(-1).posicion !== null && textoDe(c) !== leer(m.texto.slice(c.at(-1).posicion))).map(c => c.at(-1));
		return mal.length === 0 || mal;
	}
};

const unaHojaPorSufijo = {
	texto: 'Si el texto acaba en «$», los números están en las hojas, y solo en ellas.',
	revisar: m => {
		const mal = m.caminos().slice(1).map(c => c.at(-1)).filter(n => (n.posicion !== null) !== (n.hijos.length === 0));
		return !m.conMarca || mal.length === 0 || mal;
	}
};

/** Lo que mide el trozo más largo que está al menos dos veces. */
function largoRepetido(escrito) {
	for (let n = escrito.length - 1; n > 0; n--) {
		for (let i = 0; i + n < escrito.length; i++) {
			if (escrito.includes(escrito.slice(i, i + n), i + 1)) {
				return n;
			}
		}
	}
	return 0;
}

export default definir({
	id: 'trie-sufijos',
	textos,
	guia,
	estados: ['activo', 'visitado', 'nuevo', 'comparando', 'frontera', 'encontrado'],
	leyenda: { visitado: 'Ya tenía camino', comparando: 'Letra sin rama', frontera: 'Aquí se separan', encontrado: 'Una aparición' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Una letra en cada rama.',
			modelo: TrieDeSufijos,
			dibujar,
			parametros: { marca: { titulo: 'Final del texto', opciones: [['si', 'con «$»'], ['no', 'sin «$»']], inicial: 'si' } },
			contadores: { letras: 'Letras leídas', creados: 'Nodos creados' },
			operaciones: {
				construir: { titulo: 'Construir', principal: true, campos: [campoTexto], ayuda: 'Guarda todos los finales de un texto, de hasta ocho letras', frecuencia: 4 },
				buscar: { titulo: 'Buscar', campos: [campoTrozo], ayuda: 'Dice si el trozo está en el texto' },
				contarApariciones: { titulo: 'Contar', campos: [campoTrozo], ayuda: 'Cuántas veces está el trozo, y dónde' },
				comprobarFinal: { titulo: '¿Acaba así?', campos: [campoTrozo], ayuda: 'Dice si el texto termina en ese trozo' },
				masRepetido: { titulo: 'Repetido más largo', ayuda: 'El trozo más largo que está al menos dos veces' }
			},
			reglas: [caminosDelTexto, numerosJustos, unaHojaPorSufijo],
			escenarios: [
				{
					titulo: 'Todos los finales de «banana»', texto: 'Siete sufijos con la marca del final. Las partes repetidas comparten camino.',
					mostrar: [construir('banana')], muestra: ['construir.inicio', 'construir.primero', 'construir.entero', 'construir.comparte', 'construir.sigue', 'construir.fin']
				},
				{
					titulo: '¿Está dentro? ¿Acaba así?', texto: '«nan» está en mitad de «banana», «nab» no está y «na» está también al final.',
					preparar: [construir('banana')], mostrar: [con('buscar', 'nan'), con('buscar', 'nab'), con('comprobarFinal', 'na')], muestra: ['seguir.rama', 'buscar.si', 'seguir.falta', 'final.si']
				},
				{
					titulo: 'Contar apariciones', texto: 'Basta con mirar cuántos sufijos pasan por el nodo.',
					preparar: [construir('banana')], mostrar: [con('contarApariciones', 'ana')], muestra: ['contar.hojas']
				},
				{
					titulo: 'El trozo repetido más largo', texto: 'Está donde los sufijos se separan, lo más lejos posible de la raíz.',
					preparar: [construir('papaya')], mostrar: [['masRepetido', {}]], muestra: ['repetido.separan', 'repetido.fin']
				},
				{
					titulo: 'Sin la marca del final', texto: 'Tres sufijos se quedan a mitad del camino de otros y no tienen hoja propia.',
					parametros: { marca: 'no' }, mostrar: [construir('banana')], muestra: ['construir.inicioSin', 'construir.todo', 'construir.dentro']
				},
				{
					titulo: 'Lo que llega a crecer', texto: 'Seis letras distintas: los sufijos no comparten nada y salen casi treinta nodos.',
					mostrar: [construir('murcia')], muestra: ['construir.entero', 'construir.fin']
				}
			],
			retos: [
				{
					titulo: 'Repetido de tres', texto: 'Con seis letras, y usando solo dos distintas, construye un texto cuyo trozo repetido más largo tenga justo tres.', limite: 1,
					pista: 'Escribe un trozo de tres letras dos veces seguidas. Si las letras se van alternando, sale uno más largo.', solucion: [construir('aabaab')],
					logrado: ({ modelo: m }) => {
						const escrito = leer(m.letrasDelTexto);
						return escrito.length === 6 && new Set(escrito).size === 2 && largoRepetido(escrito) === 3;
					}
				},
				{
					titulo: 'El trie más pequeño', texto: 'Construye el trie de un texto de seis letras con el menor número de nodos posible.', limite: 1,
					pista: 'Hay un nodo por cada trozo distinto. ¿Qué texto tiene menos trozos distintos?', solucion: [construir('aaaaaa')],
					logrado: ({ modelo: m }) => m.letrasDelTexto.length === 6 && new Set(leer(m.letrasDelTexto)).size === 1
				}
			],
			casosLimite: [
				[con('buscar', 'a'), con('contarApariciones', 'a'), con('comprobarFinal', 'a'), ['masRepetido', {}]],
				[construir('a'), con('buscar', 'a'), con('buscar', 'aa'), con('contarApariciones', 'a'), con('comprobarFinal', 'a'), ['masRepetido', {}]],
				[construir('aaaaaaaa'), con('contarApariciones', 'aaaa'), con('comprobarFinal', 'aaa'), ['masRepetido', {}], construir('abcdefgh'), ['masRepetido', {}]],
				[construir('ñoñería'), con('buscar', 'ñ'), con('comprobarFinal', 'ñ')],
				{ parametros: { marca: 'no' }, acciones: [['masRepetido', {}], construir('aaaa'), ['masRepetido', {}], con('contarApariciones', 'aa'), con('comprobarFinal', 'aa'), construir('ab'), ['masRepetido', {}], con('comprobarFinal', 'a')] }
			]
		}
	}
});
