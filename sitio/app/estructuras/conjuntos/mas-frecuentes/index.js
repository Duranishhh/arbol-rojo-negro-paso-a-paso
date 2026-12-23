import { definir, texto } from '../../../nucleo/definir.js';
import { casillaLetra } from './modelo.js';
import { Mayoria, MisraGries } from './modelo-anular.js';
import { SpaceSaving } from './modelo-ahorro.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones -------------------------------------------------------------------

/** Unas letras salen mucho más que otras, para que haya algo que encontrar. */
const BOMBO = 'AAAAABBBCCDEF';
const ayuda = 'solo letras de la A a la Z, sin tildes.';
const unaLetra = texto('valor', 'Letra', { largo: 1, patron: /^[a-zñ]$/i, ayuda, proponer: (m, azar) => azar.elegir(BOMBO) });
const variasLetras = texto('letras', 'Letras', { largo: 47, patron: /^[a-zñ][a-zñ ,]*$/i, ayuda, proponer: (m, azar) => Array.from({ length: azar.entre(5, 9) }, () => azar.elegir(BOMBO)).join('') });

const llega = letra => ['llega', { valor: letra }];
const llegan = letras => ['llegan', { letras }];
const consultar = ['consultar', {}];
const comprobar = ['comprobar', {}];
const vaciar = ['vaciar', {}];

const comun = {
	dibujar,
	contadores: { leidas: 'Letras leídas' },
	operaciones: {
		llega: { titulo: 'Llega', principal: true, campos: [unaLetra], frecuencia: 9, ayuda: 'Llega una letra más por el flujo' },
		llegan: { titulo: 'Llegan varias', campos: [variasLetras], frecuencia: 2, ayuda: 'Una detrás de otra. Por ejemplo: ABACA' },
		consultar: { titulo: '¿Qué se sabe?', frecuencia: 3, ayuda: 'Lo que se puede asegurar mirando solo los contadores' },
		comprobar: { titulo: 'Comprobar', frecuencia: 3, ayuda: 'Segunda vuelta: relee el flujo y descarta las falsas' },
		vaciar: { titulo: 'Flujo nuevo' }
	}
};

const casosLimite = [
	[consultar, comprobar, llega('a'), consultar, comprobar, vaciar, comprobar],
	[llegan('ABCDEFGHIJKLMNÑOPQRSTUVW'), llega('X'), llegan('XYZ'), consultar, comprobar],
	[llegan('AAAAAAAAAAAAAAAAAAAAAAAA'), consultar, comprobar],
	[llegan('b, a, b, a, b'), llegan('CCCCCCCCCCCCCCCCCCCCCCCC'), comprobar]
];

// ---- Reglas ------------------------------------------------------------------------

const sinCulpables = culpables => culpables.length === 0 || culpables;
/** Ninguna letra frecuente se queda sin contador. Es lo que prometen los tres métodos. */
const ningunaSeEscapa = m => sinCulpables(m.flujo.filter(d => m.pasaDelLimite(d.v) && m.contadorDe(d.v) < 0));
const cuentas = falla => m => sinCulpables(m.ocupados.filter(i => falla(m.contadores[i].fichas.length, m.vecesReales(m.contadores[i].letra))).map(casillaLetra));
const gruposDistintos = m => sinCulpables(m.grupos.filter(g => new Set(g.fichas.map(f => f.v)).size !== g.fichas.length));
const cuantos = (inicial, promesa) => ({ contadores: { titulo: 'Contadores', opciones: [2, 3, 4].map(n => [n, `${n}: más de ${promesa[n]}`]), inicial } });

// ---- Variantes ------------------------------------------------------------------------

const mayoria = {
	titulo: 'Mayoría',
	resumen: 'Un solo contador, el de Boyer y Moore, para saber qué letra sale más de la mitad de las veces.',
	modelo: Mayoria,
	reglas: [
		{ texto: 'Si una letra ha salido más de la mitad de las veces, es la candidata.', revisar: ningunaSeEscapa },
		{ texto: 'En cada pareja anulada hay dos letras distintas.', revisar: gruposDistintos }
	],
	costes: [
		{ operacion: 'Cada letra que llega', medio: '1', peor: '1', porque: 'Una comparación con la candidata, y sumar o restar 1.' },
		{ operacion: 'Segunda vuelta', medio: 'n', peor: 'n', porque: 'Aquí n es el número de letras del flujo.' }
	],
	memoria: 'una letra y un número, pasen mil letras o mil millones.',
	escenarios: [
		{ titulo: 'Una mayoría que aguanta', texto: 'La A se queda a cero dos veces y, aun así, acaba ganando: sale 4 de 7.', mostrar: [llegan('ABACAAB'), comprobar], muestra: ['mayoria.entra', 'mayoria.suma', 'mayoria.empate', 'mayoria.anula', 'comprobar.mayoria'] },
		{ titulo: 'Una candidata falsa', texto: 'La C sale una sola vez, pero llega la última, cuando las demás ya se han anulado.', mostrar: [llegan('AABBC'), consultar, comprobar], muestra: ['consultar.mayoria', 'comprobar.sinMayoria'] },
		{ titulo: 'La mayoría llega tarde', texto: 'Empieza mandando la A. No importa: la B sale más de la mitad de las veces y le da la vuelta.', mostrar: [llegan('AAABBCBBB'), comprobar], muestra: ['mayoria.empate', 'comprobar.mayoria'] },
		{ titulo: 'Justo la mitad no basta', texto: 'La A sale 3 de 6 veces: hay contrarias para anularlas todas.', mostrar: [llegan('AABACC'), consultar], muestra: ['mayoria.empate', 'mayoria.nadie'] }
	],
	retos: [
		{
			titulo: 'Gana la que menos sale', texto: 'Consigue que la candidata sea una letra que ha salido una sola vez, cuando otra ha salido dos o más.', limite: 7,
			pista: 'Haz que las demás se anulen entre ellas y guarda la tuya para el final.', solucion: [llegan('AABBC')],
			logrado: ({ modelo }) => modelo.ocupados.length === 1 && modelo.vecesReales(modelo.contadores[0].letra) === 1 && modelo.flujo.some(d => modelo.vecesReales(d.v) > 1)
		}
	],
	casosLimite
};

const misraGries = {
	titulo: 'Misra-Gries',
	resumen: 'Varios contadores. Cuando no queda ninguno libre, bajan todos a la vez.',
	modelo: MisraGries,
	parametros: cuantos(2, { 2: 'un tercio', 3: 'un cuarto', 4: 'un quinto' }),
	reglas: [
		{ texto: 'Toda letra frecuente tiene contador.', revisar: ningunaSeEscapa },
		{ texto: 'Ninguna cuenta es mayor que las veces que ha salido su letra.', revisar: cuentas((cuenta, veces) => cuenta > veces) },
		{ texto: 'En cada grupo anulado todas las letras son distintas.', revisar: gruposDistintos }
	],
	costes: [
		{ operacion: 'Cada letra que llega', medio: '1 amortizado', peor: 'k', porque: 'Aquí k son los contadores. Bajarlos todos cuesta k, pero cada bajada quita algo que antes se sumó: no pueden ser muchas.' },
		{ operacion: 'Segunda vuelta', medio: 'n', peor: 'n', porque: 'Aquí n es el número de letras del flujo.' }
	],
	memoria: 'solo los contadores. Con 99 se encuentra todo lo que salga más de una vez de cada 100.',
	escenarios: [
		{ titulo: 'Dos contadores para un flujo', texto: 'Cuando llega una letra sin sitio, bajan todas. Al final hay que comprobar quién queda.', mostrar: [llegan('ABACBADBA'), comprobar], muestra: ['contador.entra', 'contador.suma', 'misra.anula', 'misra.libera', 'comprobar.si', 'comprobar.no', 'comprobar.fin'] },
		{ titulo: 'La que llega no entra', texto: 'La C deja libre un contador, pero no se lo queda.', preparar: [llegan('AAB')], mostrar: [llega('C'), llega('D')], muestra: ['misra.anula', 'misra.libera', 'contador.entra'] },
		{ titulo: 'Ninguna es frecuente', texto: 'Todas distintas. Los contadores se quedan con las últimas y la segunda vuelta las descarta.', mostrar: [llegan('ABCDE'), comprobar], muestra: ['misra.liberaVarios', 'comprobar.no', 'comprobar.ninguna'] },
		{ titulo: '¿Cuánto se equivocan las cuentas?', texto: 'Como mucho, les faltan tantas letras como grupos se han anulado.', preparar: [llegan('AABBCABDA')], mostrar: [consultar, comprobar], muestra: ['consultar.cortas', 'comprobar.fin'] },
		{ titulo: 'Más contadores, más detalle', texto: 'Con cuatro se encuentran las que salen más de un quinto de las veces.', parametros: { contadores: 4 }, mostrar: [llegan('ABCADBEABCAB'), consultar, comprobar], muestra: ['misra.anula', 'consultar.cortas', 'comprobar.fin'] }
	],
	retos: [
		{
			titulo: 'Todo a cero', texto: 'Con tres letras más, consigue que los dos contadores queden libres.', preparar: [llegan('AAB')], limite: 3,
			pista: 'Solo bajan cuando llega una letra sin contador y no queda ninguno libre. Con una vez no basta.', solucion: [llega('C'), llega('D'), llega('E')],
			logrado: ({ modelo }) => modelo.ocupados.length === 0 && modelo.pasadas <= 6
		}
	],
	casosLimite: [...casosLimite, { parametros: { contadores: 4 }, acciones: [llegan('ABCDEABCDFAABBCCDDGGAAAA'), consultar, comprobar] }]
};

const ahorro = {
	titulo: 'Space-Saving',
	resumen: 'Varios contadores que nunca bajan. Si no queda ninguno libre, el más bajo cambia de dueña.',
	modelo: SpaceSaving,
	parametros: cuantos(3, { 2: 'la mitad', 3: 'un tercio', 4: 'un cuarto' }),
	reglas: [
		{ texto: 'Toda letra frecuente tiene contador.', revisar: ningunaSeEscapa },
		{ texto: 'Ninguna cuenta es menor que las veces que ha salido su letra.', revisar: cuentas((cuenta, veces) => cuenta < veces) },
		{ texto: 'Las cuentas suman todas las letras que han pasado.', revisar: m => m.contadores.reduce((suma, c) => suma + c.fichas.length, 0) === m.pasadas }
	],
	costes: [
		{ operacion: 'Cada letra que llega', medio: '1', peor: 'k', porque: 'Aquí k son los contadores. Si se tienen ordenados por su cuenta, el más bajo está siempre a mano; si no, hay que mirarlos todos.' },
		{ operacion: 'Segunda vuelta', medio: 'n', peor: 'n', porque: 'Aquí n es el número de letras del flujo.' }
	],
	memoria: 'solo los contadores, y en cada uno, cuánto ha heredado.',
	escenarios: [
		{ titulo: 'El mismo flujo que en Misra-Gries', texto: 'Aquí ninguna cuenta baja: la D se queda con el contador más bajo.', mostrar: [llegan('ABACBADBA'), consultar], muestra: ['contador.entra', 'contador.suma', 'ahorro.menor', 'ahorro.hereda', 'consultar.largas'] },
		{ titulo: 'Heredar una cuenta', texto: 'La D no había salido nunca y empieza en 3. No es un error.', preparar: [llegan('AAABBBCC')], mostrar: [llega('D'), consultar], muestra: ['ahorro.menor', 'ahorro.hereda', 'consultar.largas'] },
		{ titulo: 'Cuentas infladas', texto: 'Seis letras distintas y todas las cuentas marcan 2. Solo la segunda vuelta lo aclara.', mostrar: [llegan('ABCDEF'), consultar, comprobar], muestra: ['ahorro.empate', 'consultar.largas', 'comprobar.ninguna'] },
		{ titulo: 'Una frecuente que llega tarde', texto: 'La D tiene que echar a otra para entrar, pero a ella ya no la echa nadie.', preparar: [llegan('ABCAB')], mostrar: [llegan('DDEDFD'), comprobar], muestra: ['ahorro.hereda', 'contador.suma', 'comprobar.si', 'comprobar.fin'] }
	],
	retos: [
		{
			titulo: 'Una cuenta muy inflada', texto: 'Con 7 letras como mucho, haz que una que ha salido una sola vez tenga una cuenta de 4 o más.', parametros: { contadores: 2 }, limite: 7,
			pista: 'La cuenta se hereda del contador más bajo. Haz que hasta el más bajo sea alto.', solucion: [llegan('AAABBBC')],
			logrado: ({ modelo }) => modelo.pasadas <= 7 && modelo.contadores.some(c => c.fichas.length >= 4 && modelo.vecesReales(c.letra) === 1)
		}
	],
	casosLimite: [...casosLimite, { parametros: { contadores: 2 }, acciones: [llegan('ABCABCABCABC'), consultar, comprobar] }]
};

export default definir({
	id: 'mas-frecuentes',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'comparando', 'encontrado', 'borrar', 'error'],
	leyenda: { activo: 'La que llega o lo que se mira', nuevo: 'Se acaba de contar', comparando: 'Apariciones de la que se repasa', encontrado: 'Frecuente de verdad', borrar: 'Se anula o pierde el contador', error: 'No era frecuente' },
	comun,
	variantes: { mayoria, misraGries, ahorro }
});
