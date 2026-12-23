import { definir, texto } from '../../../nucleo/definir.js';
import { ArregloSufijos, MAX_LETRAS, compararTextos, letrasComunes } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const DE_PRUEBA = ['banana', 'abracadabra', 'patata', 'cascada', 'camarada', 'mississippi', 'cocodrilo', 'tarantara', 'ananas', 'luz', 'aaaa', 'ababab', 'barbacoa', 'araña'];

const soloLetras = { largo: MAX_LETRAS, minusculas: true, patron: /^[a-zñ]+$/i, ayuda: 'solo letras sin tilde, sin espacios ni números.' };

/** Un trozo del texto, a veces con una letra de más. */
const campoTrozo = texto('valor', 'Trozo', {
	...soloLetras,
	proponer: (m, azar) => {
		const base = m.texto || azar.elegir(DE_PRUEBA);
		const desde = azar.entero(base.length);
		const trozo = base.slice(desde, desde + azar.entre(1, 4));
		return azar.real() < 0.25 ? azar.elegir('abcz') + trozo : trozo;
	}
});

const construir = palabra => ['construir', { texto: palabra }];
const comparar = ['comparar', {}];
const repetido = ['repetido', {}];
const buscar = valor => ['buscar', { valor }];

export default definir({
	id: 'arreglo-sufijos',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	leyenda: { activo: 'Lo que miramos ahora', comparando: 'Letras que deciden', nuevo: 'Recién apuntado', error: 'No empieza así' },
	variantes: {
		basico: {
			titulo: 'Arreglo de sufijos',
			resumen: 'Los finales del texto en orden alfabético, para buscar en él como en un diccionario.',
			modelo: ArregloSufijos,
			dibujar,
			contadores: { letras: 'Letras miradas', filas: 'Filas miradas' },
			operaciones: {
				buscar: { titulo: 'Buscar un trozo', principal: true, campos: [campoTrozo], ayuda: 'Encuentra todas las apariciones en el texto' },
				construir: { titulo: 'Ordenar los finales', campos: [texto('texto', 'Texto', { ...soloLetras, proponer: (m, azar) => azar.elegir(DE_PRUEBA) })], ayuda: 'Pone un texto y ordena sus finales', frecuencia: 2 },
				comparar: { titulo: 'Comparar vecinos', ayuda: 'Cuenta las letras comunes de cada fila con la de encima' },
				repetido: { titulo: 'Trozo repetido más largo', ayuda: 'Se lee en la columna de letras comunes' }
			},
			reglas: [
				{ texto: 'Cada posición del texto está en una sola fila.', revisar: m => m.filas.length === m.texto.length && new Set(m.filas).size === m.filas.length && m.filas.every(i => i >= 0 && i < m.texto.length) },
				{ texto: 'Cada final va antes que el de la fila siguiente.', revisar: m => m.filas.every((_, k) => k === 0 || compararTextos(m.final(k - 1), m.final(k)) < 0) },
				{
					texto: 'El número de letras comunes es el que tienen de verdad una fila y la de encima.',
					revisar: m => !m.comunes || m.comunes.every((c, k) => c === null || c === (k === 0 ? 0 : letrasComunes(m.final(k - 1), m.final(k))))
				}
			],
			escenarios: [
				{ titulo: 'Los finales de «banana»', texto: 'Seis finales, dos empates y una lista de seis números que los guarda todos.', mostrar: [construir('banana')], muestra: ['lista.entero', 'lista.todos', 'ordena.primera', 'ordena.acaba', 'guardado'] },
				{ titulo: 'Buscar «abra» en «abracadabra»', texto: 'Mirando filas del medio se halla dónde empieza el grupo y dónde acaba.', preparar: [construir('abracadabra')], mostrar: [buscar('abra')], muestra: ['primera.despues', 'primera.empieza', 'primera.hallada', 'ultima.fuera', 'buscar.fin'] },
				{ titulo: 'Comparar cada fila con la de encima', texto: 'Cada cuenta aprovecha la anterior, y casi nada se mira dos veces.', preparar: [construir('banana')], mostrar: [comparar], muestra: ['vecinos.arriba', 'vecinos.cuenta', 'vecinos.aprovecha', 'vecinos.fin'] },
				{ titulo: 'Lo que más se repite en «mississippi»', texto: 'El número más alto de la columna señala el trozo repetido más largo.', preparar: [construir('mississippi'), comparar], mostrar: [repetido], muestra: ['repetido.maximo', 'distintos'] },
				{ titulo: 'Un trozo que no está', texto: '«cabra» se parece, pero la búsqueda acaba en el hueco donde tendría que ir.', preparar: [construir('abracadabra')], mostrar: [buscar('cabra')], muestra: ['primera.antes', 'primera.falta'] }
			],
			retos: [
				{
					titulo: 'Repetición de cuatro', texto: 'Pon un texto en el que el trozo repetido más largo tenga justo cuatro letras, y compruébalo.', limite: 4,
					pista: 'Hay palabras que empiezan y acaban igual. También vale una con un trozo que se pise a sí mismo.', solucion: [construir('abracadabra'), comparar, repetido],
					logrado: ({ modelo, claves }) => claves.includes('repetido.maximo') && Math.max(...modelo.comunes) === 4
				},
				{
					titulo: 'Tres letras, dos veces', texto: 'Busca en «mississippi» un trozo de tres letras que aparezca dos veces.', preparar: [construir('mississippi'), comparar], limite: 3,
					pista: 'Mira qué filas tienen tres letras comunes o más con la de encima.', solucion: [buscar('iss')],
					logrado: ({ modelo, pasos }) => modelo.texto === 'mississippi' && pasos.some(p => p.clave === 'buscar.fin' && Number(p.datos.cuantas.texto) === 2 && p.datos.patron.texto.length === 5)
				}
			],
			casosLimite: [
				[buscar('a'), comparar, repetido, construir('a'), repetido, comparar, repetido, buscar('a'), buscar('aa'), buscar('b')],
				[construir('aaaaaaaaaaa'), comparar, repetido, buscar('aaa'), buscar('aaaaaaaaaaa')],
				[construir('luz'), comparar, repetido, buscar('zul'), buscar('luz'), buscar('zz')],
				[construir('abracadabra'), buscar('a'), buscar('ra')],
				[construir('ñandu'), buscar('ñ'), buscar('o'), construir('mississippi'), comparar, buscar('si')],
				[construir('araña'), comparar, repetido],
				[construir('aaaaaaaaaaa'), buscar('aaaaaa')],
				[construir('ab'), comparar, repetido, construir('aa'), comparar, repetido]
			]
		}
	}
});
