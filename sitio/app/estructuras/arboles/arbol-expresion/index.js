import { definir, texto, elemento, numero } from '../../../nucleo/definir.js';
import { DesdePostfija, DesdeInfija } from './modelo.js';
import { dibujarPostfija, dibujarInfija } from './dibujo.js';
import { esOperador, esOperando, enInfija, hijosDe, inventarInfija, inventarPostfija, niveles, postorden, preorden } from './lectura.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones --------------------------------------------------------------

// Números de una o dos cifras. Los signos se admiten también como salen del teclado.
const POSTFIJA = /^(?!.*\d{3})[\da-z\s+*/^~×÷·:−–-]+$/i;
const INFIJA = /^(?!.*\d{3})[\da-z\s()+*/^×÷·:−–-]+$/i;
const TECLAS = 'Para × y ÷ sirven las teclas * y /.';

const campoPostfija = texto('expresion', 'Expresión', {
	largo: 44, patron: POSTFIJA, ayuda: 'solo números de una o dos cifras, letras sueltas y los signos + − × ÷ ^ ~, separados por espacios.', proponer: (m, azar) => inventarPostfija(azar)
});
const campoInfija = texto('expresion', 'Expresión', {
	largo: 44, patron: INFIJA, ayuda: 'solo números de una o dos cifras, letras sueltas, los signos + − × ÷ ^ y paréntesis.', proponer: (m, azar) => inventarInfija(azar)
});

const comunes = {
	evaluar: { titulo: 'Evaluar', ayuda: 'Calcula lo que vale, de las hojas a la raíz' },
	asignar: {
		titulo: 'Dar valor', ayuda: 'Pone un número en el lugar de una letra',
		campos: [elemento('variable', 'Letra', m => m.letras()), numero('valor', 'Valor', { min: -99, max: 99 })]
	},
	notaciones: { titulo: 'Tres notaciones', ayuda: 'Escribe el árbol en prefija, en postfija y en infija' }
};

const construir = expresion => ['construir', { expresion }];
const asignar = (variable, valor) => ['asignar', { variable, valor }];
const EVALUAR = ['evaluar', {}];
const NOTACIONES = ['notaciones', {}];
const TODO = expresion => [construir(expresion), EVALUAR, NOTACIONES];

// ---- Reglas -------------------------------------------------------------------

/** Los árboles que hay ahora, de izquierda a derecha según la expresión. */
const arboles = m => (m.construyendo ? [...m.pila, m.montaje].filter(Boolean) : [m.raiz]);
const completos = m => arboles(m).filter(n => n !== m.montaje);

const hijosJustos = {
	texto: 'En los árboles ya montados, cada operando es una hoja y cada operador tiene dos hijos, o uno si es ~.',
	revisar: m => {
		const debe = n => (!esOperador(n) ? 0 : n.v === '~' ? 1 : 2);
		const mal = completos(m).flatMap(preorden).filter(n => hijosDe(n).length !== debe(n));
		return mal.length === 0 || mal;
	}
};

const postordenIgual = {
	texto: 'Los árboles, leídos en postorden uno tras otro, repiten lo que ya se ha leído de la expresión.',
	revisar: m => m.montaje !== null || completos(m).flatMap(postorden).map(n => n.v).join(' ') === m.simbolos.slice(0, m.leidos).map(s => s.v).join(' ')
};

const mismasHojas = {
	texto: 'Las hojas, de izquierda a derecha, están en el mismo orden que en la expresión.',
	revisar: m => arboles(m).flatMap(preorden).filter(esOperando).map(n => n.v).join(' ') === m.simbolos.slice(0, m.leidos).filter(esOperando).map(s => s.v).join(' ')
};

const unaHojaMas = {
	texto: 'En cada árbol montado hay una hoja más que operadores de dos hijos.',
	revisar: m => {
		const mal = completos(m).filter(raiz => preorden(raiz).filter(esOperando).length !== preorden(raiz).filter(n => hijosDe(n).length === 2).length + 1);
		return mal.length === 0 || mal;
	}
};

// ---- Variantes ----------------------------------------------------------------

const infijaDe = m => (m.raiz ? enInfija(m.raiz) : '');

const postfija = {
	titulo: 'Desde una postfija',
	resumen: 'Cada operador saca dos árboles de la pila, los une y deja uno.',
	modelo: DesdePostfija,
	dibujar: dibujarPostfija,
	operaciones: { construir: { titulo: 'Construir', principal: true, campos: [campoPostfija], ayuda: `Cada signo, detrás de lo que opera: 3 4 + es 3 + 4. El cambio de signo es ~. ${TECLAS}` }, ...comunes },
	reglas: [hijosJustos, postordenIgual, unaHojaMas],
	escenarios: [
		{ titulo: 'De hojas sueltas a un árbol', texto: 'Los árboles pequeños esperan en la pila hasta que llega el operador que los une.', mostrar: [construir('a b + c d e + × ×')], muestra: ['hoja', 'toma.derecho', 'toma.izquierdo', 'apila', 'fin'] },
		{ titulo: 'Calcular de abajo arriba', texto: 'Cada operador espera a que sus hijos tengan valor. La raíz es la última.', preparar: [construir('8 2 − 3 1 + ×')], mostrar: [EVALUAR], muestra: ['evaluar.inicio', 'evaluar.cuenta', 'evaluar.fin'] },
		{ titulo: 'Letras que cambian de valor', texto: 'El árbol se construye una vez y sirve para muchas cuentas.', preparar: [construir('a b 2 × +')], mostrar: [EVALUAR, asignar('a', 5), asignar('b', 3), EVALUAR, asignar('b', -4), EVALUAR], muestra: ['evaluar.sinValor', 'asignar', 'evaluar.cuenta'] },
		{ titulo: 'Un árbol, tres escrituras', texto: 'La prefija y la postfija salen directas. En la infija hay que decidir dónde van los paréntesis.', preparar: [construir('3 4 + 2 × 5 −')], mostrar: [NOTACIONES], muestra: ['notas.prefija', 'notas.postfija', 'notas.libre', 'notas.menor', 'notas.fin'] },
		{ titulo: 'Un operador con un solo hijo', texto: 'El cambio de signo se escribe ~ para no confundirlo con la resta.', mostrar: [construir('5 3 ~ −'), EVALUAR], muestra: ['toma.unico', 'evaluar.unico'] },
		{ titulo: 'Expresiones mal escritas', texto: 'En la primera falta un operando. En la segunda, un operador.', mostrar: [construir('a b + ×'), construir('a b c +')], muestra: ['faltan', 'sobran'] }
	],
	retos: [
		{
			titulo: 'La resta, dentro de la resta', texto: 'Escribe en postfija a − (b − c) y construye su árbol.', limite: 1,
			pista: 'La resta de b y c tiene que estar montada cuando llegue la otra. ¿Quién espera debajo?', solucion: [construir('a b c − −')],
			logrado: ({ modelo: m }) => infijaDe(m) === 'a − (b − c)'
		},
		{
			titulo: 'Que valga 20', texto: 'Con los números 2, 3 y 4, uno de cada, construye un árbol que valga 20 y evalúalo.', limite: 2,
			pista: '20 es 5 por 4. La multiplicación tiene que quedar en la raíz.', solucion: [construir('2 3 + 4 ×'), EVALUAR],
			logrado: ({ modelo: m }) => m.raiz !== null && m.valores[m.raiz.id]?.v === '20' && preorden(m.raiz).filter(esOperando).map(n => n.v).sort().join('') === '234'
		}
	],
	casosLimite: [
		[EVALUAR, NOTACIONES, asignar('a', 1), ...TODO('7'), asignar('a', 1), ...TODO('a'), asignar('a', 0), EVALUAR],
		[construir('+'), EVALUAR, construir('~'), construir('5 ×'), NOTACIONES],
		[...TODO('1 3 ÷ 3 ×'), ...TODO('4 1 2 ÷ ^'), ...TODO('99 99 × 99 ×'), ...TODO('0 1 ~ ^'), ...TODO('99 99 ^')],
		[...TODO('2 10 ~ ^'), ...TODO('1 99 ÷ 99 ÷ 99 ÷'), ...TODO('1 3 ÷ ~ 0 ×'), ...TODO('2 ~ 3 ^')],
		[...TODO('1 2 3 4 5 6 7 8 + + + + + + +'), ...TODO('1 1 + 1 + 1 + 1 + 1 + 1 + 1 +'), construir('1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1')],
		[...TODO('2 3 ~ ~ ×'), ...TODO('9 4 2 − −'), ...TODO('2 3 ^ 2 ^'), ...TODO('2 3 2 ^ ^'), ...TODO('5 3 ~ 2 × −')]
	]
};

const infija = {
	titulo: 'Desde una infija',
	resumen: 'Dos pilas: los operadores esperan en una y los árboles ya montados, en la otra.',
	modelo: DesdeInfija,
	dibujar: dibujarInfija,
	operaciones: { construir: { titulo: 'Construir', principal: true, campos: [campoInfija], ayuda: `Escríbela como siempre, con paréntesis si hacen falta. ^ es la potencia. ${TECLAS}` }, ...comunes },
	reglas: [hijosJustos, mismasHojas, unaHojaMas],
	contadores: { leidos: 'Símbolos leídos', comparaciones: 'Prioridades comparadas' },
	escenarios: [
		{ titulo: 'Quién se monta antes', texto: 'La multiplicación adelanta a la suma, y por eso queda más abajo en el árbol.', mostrar: [construir('a + b × c − d')], muestra: ['espera.encima', 'sale.mayor', 'sale.igual', 'toma.dos', 'fin'] },
		{ titulo: 'Los paréntesis se vuelven forma', texto: 'Obligan a montar antes la suma. En el árbol ya no aparecen.', mostrar: [construir('(a + b) × c')], muestra: ['abre', 'espera.tope', 'sale.cierra', 'pareja'] },
		{ titulo: 'Potencias seguidas', texto: 'Son la excepción: se agrupan por la derecha.', mostrar: [construir('2 ^ 3 ^ 2'), EVALUAR], muestra: ['espera.potencia', 'evaluar.cuenta', 'evaluar.fin'] },
		{ titulo: 'Un menos que no resta', texto: 'Si justo delante no hay ningún valor, el guion cambia el signo de lo que viene.', mostrar: [construir('−a × b')], muestra: ['espera.cambio', 'toma.unico'] },
		{ titulo: 'Qué paréntesis hacen falta', texto: 'La misma resta los necesita o no, según el lado en que cuelgue.', preparar: [construir('(9 − 4) − (3 − 2)')], mostrar: [NOTACIONES], muestra: ['notas.libre.igual', 'notas.igual', 'notas.fin'] },
		{ titulo: 'Dividir entre cero', texto: 'El árbol se construye sin problemas. El cero aparece al calcular.', preparar: [construir('8 ÷ (4 − 2 × 2)')], mostrar: [EVALUAR], muestra: ['evaluar.cuenta', 'evaluar.cero'] }
	],
	retos: [
		{
			titulo: 'Cambia la raíz', texto: 'La raíz de 2 + 3 × 4 es la suma. Añade paréntesis para que sea la multiplicación.', limite: 1,
			pista: 'La raíz es lo último que se calcula. ¿Qué tendría que ir antes?', solucion: [construir('(2 + 3) × 4')],
			logrado: ({ modelo: m }) => infijaDe(m) === '(2 + 3) × 4'
		},
		{
			titulo: 'Más bajo', texto: 'El árbol de 1 + 2 + 3 + 4 tiene cuatro niveles. Suma esos mismos números, en el mismo orden, con un árbol de tres.', limite: 1,
			pista: 'Haz dos sumas por separado y une sus resultados.', solucion: [construir('(1 + 2) + (3 + 4)')],
			logrado: ({ modelo: m }) => m.raiz !== null && niveles(m.raiz) === 3 && postorden(m.raiz).map(n => n.v).join(' ') === '1 2 + 3 4 + +'
		}
	],
	casosLimite: [
		[EVALUAR, ...TODO('7'), ...TODO('((a))'), asignar('z', 1), construir('()'), construir(')'), construir('5 + × 3')],
		[construir('5 6 + 1'), construir('4 +'), construir('3 (4 + 1)'), construir('4 + 5) × 2'), construir('(6 + 2 × 3'), construir('−'), EVALUAR],
		[...TODO('−2 ^ 2'), ...TODO('(−2) ^ 2'), ...TODO('2 ^ −1'), ...TODO('2 ^ −1 × 4'), ...TODO('−−3'), ...TODO('5 − −3'), ...TODO('−(2 + 3)'), ...TODO('0 ^ −1')],
		[...TODO('1 ÷ 3 × 3'), ...TODO('4 ^ (1 ÷ 2)'), ...TODO('99 × 99 × 99'), ...TODO('1 + 1 + 1 + 1 + 1 + 1 + 1 + 1'), ...TODO('2 ^ (3 ^ 2)'), ...TODO('(2 ^ 3) ^ 2')],
		[construir('(((1+2×(3+4×5'), construir('1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1'), ...TODO('A*b/a-B')]
	]
};

export default definir({
	id: 'arbol-expresion',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	comun: { contadores: { leidos: 'Símbolos leídos' }, leyenda: { encontrado: 'El árbol o el valor final', error: 'Lo que impide seguir' } },
	variantes: { postfija, infija }
});
