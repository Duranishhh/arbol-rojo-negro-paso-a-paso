import { definir, texto } from '../../../nucleo/definir.js';
import { Ingenua } from './modelo.js';
import { Kmp } from './kmp.js';
import { BoyerMoore } from './boyer-moore.js';
import { RabinKarp } from './rabin-karp.js';
import { dibujarIngenua, dibujarKmp, dibujarBoyerMoore, dibujarRabinKarp } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const TEXTO_MAXIMO = 18;
const PALABRA_MAXIMA = 8;
const TEXTOS = ['abracadabra', 'banananas', 'lacasadelacalle', 'aabaabaaabaab', 'tresristestigres', 'cocodrilo', 'aaaaaaaab', 'acatagatacata', 'elperrodesanroque'];

const soloLetras = { patron: /^[a-zA-Z]+$/, minusculas: true, ayuda: 'solo letras de la a a la z, sin acentos, sin eñes y sin espacios.' };

/** Letras al azar de un abecedario corto, para que haya repeticiones. */
const palabraAlAzar = (azar, largo, abecedario = 'abc') => Array.from({ length: largo }, () => azar.elegir([...abecedario])).join('');

/** Casi siempre un trozo del propio texto; a veces, algo que puede no estar. */
function proponerPalabra(m, azar) {
	const letras = m.texto.map(d => d.v);
	const largo = azar.entre(1, PALABRA_MAXIMA);
	if (azar.real() < 0.6) {
		const desde = azar.entero(letras.length);
		return letras.slice(desde, desde + Math.max(2, largo)).join('');
	}
	return palabraAlAzar(azar, largo, azar.real() < 0.7 ? letras : 'abz');
}

const campoTexto = texto('texto', 'Texto', {
	...soloLetras, largo: TEXTO_MAXIMO,
	proponer: (m, azar) => (azar.real() < 0.4 ? azar.elegir(TEXTOS) : palabraAlAzar(azar, azar.entre(1, TEXTO_MAXIMO), azar.real() < 0.5 ? 'ab' : 'abc'))
});
const campoPalabra = texto('valor', 'Palabra', { ...soloLetras, largo: PALABRA_MAXIMA, proponer: proponerPalabra });

const buscar = { titulo: 'Buscar', principal: true, campos: [campoPalabra], ayuda: 'Encuentra todas las veces que aparece la palabra' };
const cambiarTexto = { titulo: 'Cambiar el texto', frecuencia: 5, campos: [campoTexto], ayuda: `Hasta ${TEXTO_MAXIMO} letras, sin espacios.` };

const en = escrito => [['cambiarTexto', { texto: escrito }]];
const busca = (...palabras) => palabras.map(valor => ['buscar', { valor }]);

const comun = {
	operaciones: { buscar, cambiarTexto },
	contadores: { preparacion: 'Trabajo de preparación' },
	reglas: [
		{ texto: 'Donde se señala una aparición, la palabra coincide letra a letra.', revisar: m => m.apariciones.every(s => m.estaEn(s)) },
		{
			texto: 'Al avanzar no se deja atrás ninguna aparición sin señalar.',
			revisar: m => {
				const olvidadas = m.olvidadas();
				return olvidadas.length === 0 || olvidadas;
			}
		}
	],
	casosLimite: [
		[...en('a'), ...busca('a', 'b', 'ab')],
		[...en('aaaaaaaaaaaaaaaaaa'), ...busca('a', 'aaa', 'aaaaaaaa', 'aaab', 'baaa')],
		[...en('abcabcab'), ...busca('abcabcab', 'abcabcaz', 'cab', 'zzz', 'bz')],
		[...en('zyzzyzzyx'), ...busca('zyzzyx', 'zzyzz', 'mmmmwmmm')]
	]
};
const leyenda = { encontrado: 'Coincide', error: 'No coincide', activo: 'Lo que se mueve o se consulta', nuevo: 'Recién anotado', solucion: 'Donde empieza cada aparición' };

const ingenua = {
	titulo: 'Probar todas',
	resumen: 'Prueba la palabra en todas las posiciones, una a una, y vuelve a empezar de cero en cada una.',
	modelo: Ingenua, dibujar: dibujarIngenua, leyenda,
	estados: ['activo', 'encontrado', 'error', 'nuevo', 'solucion'],
	costes: [
		{ operacion: 'Buscar en un texto normal de n letras', medio: 'n', peor: 'n²', porque: 'Casi siempre falla a la primera o a la segunda letra.' },
		{ operacion: 'El peor texto posible', medio: 'n²', peor: 'n²', porque: 'Se compara la palabra entera en cada posición: las letras del texto por las de la palabra. Si esta mide la mitad que el texto, crece con el cuadrado.' }
	],
	memoria: 'nada aparte del texto y la palabra.',
	escenarios: [
		{ titulo: 'Buscar «abra»', texto: 'La palabra recorre el texto de posición en posición. Aparece dos veces.', preparar: en('abracadabra'), mostrar: busca('abra'), muestra: ['ingenua.empezar', 'ingenua.una', 'avanza.falla', 'fin.si'] },
		{ titulo: 'Apariciones que se pisan', texto: 'Una puede empezar antes de que acabe la anterior.', preparar: en('banananas'), mostrar: busca('ana'), muestra: ['avanza.aparece', 'ingenua.una', 'fin.si'] },
		{ titulo: 'El peor caso', texto: 'Casi coincide en todas partes, y cada vez hay que empezar de nuevo. Mira cuántas veces se lee cada letra.', preparar: en('aaaaaaaab'), mostrar: busca('aaab'), muestra: ['coinciden', 'falla', 'ingenua.una'] },
		{ titulo: 'Una palabra que no está', texto: 'Para decir que no, hay que llegar hasta el final.', preparar: en('cocodrilo'), mostrar: busca('coral'), muestra: ['fin.no'] },
		{ titulo: 'Más larga que el texto', texto: 'No hay ninguna posición donde quepa.', preparar: en('sol'), mostrar: busca('soles'), muestra: ['noCabe'] }
	],
	retos: [{
		titulo: 'Haz que trabaje mucho', texto: 'Busca en este texto una palabra que obligue a hacer 20 comparaciones o más.', preparar: en('aaaaaaaaaa'), limite: 1,
		pista: 'Tiene que coincidir mucho en todas las posiciones. Una palabra muy larga cabe en pocas.', solucion: busca('aaaa'),
		logrado: ({ pasos }) => pasos.at(-1).cuenta.comparaciones >= 20
	}]
};

const kmp = {
	titulo: 'Knuth-Morris-Pratt',
	resumen: 'Estudia antes la palabra, y así nunca vuelve atrás en el texto.',
	modelo: Kmp, dibujar: dibujarKmp, leyenda,
	estados: ['activo', 'encontrado', 'error', 'nuevo', 'solucion'],
	operaciones: { buscar, tabla: { titulo: 'Solo la tabla', campos: [campoPalabra], ayuda: 'Prepara la tabla de bordes de una palabra, sin buscarla' }, cambiarTexto },
	reglas: [...comun.reglas, {
		texto: 'Bajo cada letra está el borde más largo de la palabra hasta ahí.',
		revisar: m => {
			const mal = (m.bordes ?? []).flatMap((b, i) => (b === null || b === bordeDe(m.palabra.slice(0, i + 1).map(d => d.v).join('')) ? [] : [`borde[${i}]`]));
			return mal.length === 0 || mal;
		}
	}],
	costes: [
		{ operacion: 'Preparar la tabla', medio: 'largo', peor: 'largo', porque: 'Cada letra de la palabra hace crecer el borde como mucho en 1, y solo se puede acortar lo que antes creció.' },
		{ operacion: 'Buscar en un texto de n letras', medio: 'n', peor: 'n', porque: 'Tras cada comparación se pasa a la letra siguiente del texto o la palabra avanza. En total nunca hay más comparaciones que el doble de las letras del texto.' }
	],
	memoria: 'un número por cada letra de la palabra.',
	escenarios: [
		{ titulo: 'Conservar lo que ya coincide', texto: 'Primero se prepara la tabla. Después, cada fallo dice cuántas letras se salvan.', preparar: en('ababacababc'), mostrar: busca('ababc'), muestra: ['tabla.crece', 'tabla.cero', 'kmp.conserva', 'kmp.nada', 'fin.si'] },
		{ titulo: 'Una tabla con tropiezos', texto: 'A veces el borde no puede crecer y hay que probar con otro más corto.', preparar: en('aabaabaaabaab'), mostrar: [['tabla', { valor: 'aabaaab' }]], muestra: ['tabla.choca', 'tabla.acorta', 'tabla.hecha'] },
		{ titulo: 'El peor caso ya no lo es', texto: 'Un texto como el que hacía sufrir al método de probar todas. Ahora ninguna letra se mira más de dos veces.', preparar: en('aaaaaab'), mostrar: busca('aaab'), muestra: ['kmp.conserva', 'fin.si'] },
		{ titulo: 'Apariciones que se pisan', texto: 'Tras encontrar una, el borde de la palabra entera dice cuánto avanzar.', preparar: en('banananas'), mostrar: busca('ana'), muestra: ['avanza.aparece', 'aparece', 'kmp.conserva'] }
	],
	retos: [{
		titulo: 'Una palabra con mucho borde', texto: 'Prepara la tabla de una palabra de 6 letras o más, que no sean todas iguales, y que acabe con un borde de 4.', limite: 1,
		pista: 'Las cuatro primeras letras tienen que ser también las cuatro últimas. Pueden pisarse.', solucion: [['tabla', { valor: 'ababab' }]],
		logrado: ({ modelo }) => modelo.palabra.length >= 6 && modelo.bordes?.at(-1) === 4
	}]
};

/** El borde más largo, probando todos los tamaños. */
function bordeDe(trozo) {
	let largo = trozo.length - 1;
	while (!trozo.endsWith(trozo.slice(0, largo))) {
		largo--;
	}
	return largo;
}

const boyerMoore = {
	titulo: 'Boyer-Moore',
	resumen: 'Compara desde el final de la palabra, y puede saltarse letras del texto sin mirarlas.',
	modelo: BoyerMoore, dibujar: dibujarBoyerMoore,
	leyenda: { ...leyenda, descartado: 'Ya no puede ser', frontera: 'Nunca se ha mirado' },
	estados: ['activo', 'encontrado', 'error', 'nuevo', 'descartado', 'frontera', 'solucion'],
	parametros: { reglas: { titulo: 'Avanza según', opciones: [['una', 'La letra que falla'], ['dos', 'La letra y el final que coincide']], inicial: 'una' } },
	costes: [
		{ operacion: 'Preparar las tablas', medio: 'largo', peor: 'largo', porque: 'La de avances también se puede calcular en ese tiempo. Aquí se prueban avances hasta dar con el bueno, que es más fácil de seguir.' },
		{ operacion: 'Buscar en un texto de n letras', mejor: 'n', medio: 'n', peor: 'n²', porque: 'En el mejor caso solo mira una letra de cada tramo tan largo como la palabra: n dividido entre lo que mide. Con textos muy repetitivos puede acabar comparando la palabra entera en cada posición.' }
	],
	memoria: 'un número por cada letra distinta y, con dos ayudas, otro por cada letra de la palabra.',
	escenarios: [
		{ titulo: 'Saltar sin mirar', texto: 'Una letra que no está en la palabra descarta varias posiciones de golpe.', preparar: en('elperrodesanroque'), mostrar: busca('roque'), muestra: ['bm.ultimas', 'bm.noEsta', 'bm.ahorro', 'fin.si'] },
		{ titulo: 'Poner la letra debajo', texto: 'Si la letra sí está en la palabra, se avanza hasta que las dos queden juntas.', preparar: en('matematematica'), mostrar: busca('matica'), muestra: ['bm.alinea', 'bm.coinciden'] },
		{ titulo: 'Cuando la letra no ayuda', texto: 'La letra que falla está más a la derecha en la palabra, y solo se puede avanzar 1.', preparar: en('aaaaaaaa'), mostrar: busca('baaa'), muestra: ['bm.atras', 'fin.no'] },
		{ titulo: 'Dos ayudas mejor que una', texto: 'También cuenta el final que ya había coincidido. Se toma el avance mayor.', parametros: { reglas: 'dos' }, preparar: en('lapatatadelata'), mostrar: busca('lata'), muestra: ['final.vuelve', 'final.nada', 'bm.ganaLetra', 'bm.ganaFinal'] },
		{ titulo: 'Gana el final', texto: 'El mismo texto que antes no dejaba avanzar.', parametros: { reglas: 'dos' }, preparar: en('aaaaaaaa'), mostrar: busca('baaa'), muestra: ['bm.ganaFinal'] }
	],
	retos: [{
		titulo: 'Casi sin mirar', texto: 'Busca una palabra de 4 letras o más y termina con 4 comparaciones como mucho.', preparar: en('tresristestigres'), limite: 1,
		pista: 'Cuanto más larga y más distinta del texto, más largos son los saltos.', solucion: busca('caballo'),
		logrado: ({ modelo, pasos }) => modelo.palabra.length >= 4 && pasos.at(-1).clave.startsWith('fin') && pasos.at(-1).cuenta.comparaciones <= 4
	}],
	casosLimite: [...comun.casosLimite, ...comun.casosLimite.map(acciones => ({ parametros: { reglas: 'dos' }, acciones }))]
};

const rabinKarp = {
	titulo: 'Rabin-Karp',
	resumen: 'Resume cada trozo en un número y solo compara letras cuando los números coinciden.',
	modelo: RabinKarp, dibujar: dibujarRabinKarp,
	leyenda: { ...leyenda, descartado: 'Huella distinta', borrar: 'Sale del trozo', nuevo: 'Entra o se acaba de calcular', comparando: 'Huellas iguales' },
	estados: ['activo', 'comparando', 'encontrado', 'error', 'nuevo', 'borrar', 'descartado', 'solucion'],
	parametros: { modulo: { titulo: 'Se divide entre', opciones: [[11, '11'], [31, '31'], [101, '101']], inicial: 101 } },
	reglas: [...comun.reglas, {
		texto: 'La huella del trozo es la misma que saldría calculándola entera.',
		revisar: m => m.huella.trozo === null || m.huella.trozo === m.huellaDe(m.trozo()) || ['huella.trozo']
	}],
	costes: [
		{ operacion: 'Calcular la primera huella', medio: 'largo', peor: 'largo', porque: 'Una cuenta por cada letra de la palabra.' },
		{ operacion: 'Pasar al trozo siguiente', medio: '1', peor: '1', porque: 'Sale una letra y entra otra, por larga que sea la palabra.' },
		{ operacion: 'Buscar en un texto de n letras', medio: 'n', peor: 'n²', porque: 'El peor caso llega si las huellas coinciden en todas partes: hay que comparar las letras cada vez.' }
	],
	memoria: 'dos huellas y el peso de la primera letra, da igual lo larga que sea la palabra.',
	escenarios: [
		{ titulo: 'Buscar por huellas', texto: 'El trozo avanza y su huella se actualiza con una sola cuenta.', preparar: en('abracadabra'), mostrar: busca('cada'), muestra: ['rk.resto', 'rk.quita', 'rk.ruedaDistinta', 'rk.sospecha', 'fin.si'] },
		{ titulo: 'Un falso aviso', texto: 'Al dividir entre 11 hay pocas huellas, y dos trozos distintos pueden compartirla.', parametros: { modulo: 11 }, preparar: en('lacasadel'), mostrar: busca('sol'), muestra: ['rk.sospecha', 'rk.falsa'] },
		{ titulo: 'Todas las huellas iguales', texto: 'Si la palabra aparece en todas partes, hay que comparar las letras cada vez.', preparar: en('aaaaaa'), mostrar: busca('aaa'), muestra: ['rk.rueda', 'aparece'] },
		{ titulo: 'Decir que no sin mirar letras', texto: 'Si ninguna huella coincide, no se compara ni una letra.', preparar: en('cocodrilo'), mostrar: busca('cobra'), muestra: ['rk.distinta', 'fin.no'] }
	],
	retos: [{
		titulo: 'Provoca un falso aviso', texto: 'Busca una palabra de una sola letra que no esté en el texto, pero cuya huella sí coincida.', parametros: { modulo: 11 }, preparar: en('abracadabra'), limite: 1,
		pista: 'Dos letras separadas por 11 puestos en el abecedario dan el mismo resto.', solucion: busca('l'),
		logrado: ({ modelo, claves }) => claves.includes('rk.falsa') && modelo.palabra.length === 1 && modelo.apariciones.length === 0
	}],
	casosLimite: [...comun.casosLimite, { parametros: { modulo: 11 }, acciones: [...en('abzlkw'), ...busca('l', 'zz', 'abzlkw')] }]
};

export default definir({ id: 'busqueda-patron', textos, guia, comun, variantes: { ingenua, kmp, boyerMoore, rabinKarp } });
