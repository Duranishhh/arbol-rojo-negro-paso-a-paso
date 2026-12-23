import { definir, texto } from '../../../nucleo/definir.js';
import { Postfija, Conversion, Calculo } from './modelo.js';
import { dibujarPostfija, dibujarConversion, dibujarCalculo } from './dibujo.js';
import { esNumero, esSigno, prioridad } from '../../_comun/expresiones.js';
import { inventarPostfija, inventarInfija } from './inventar.js';
import textos from './textos.js';
import guia from './guia.js';

const evaluar = expresion => [['evaluar', { expresion }]];
const resolver = expresion => [['resolver', { expresion }]];

// Números de una o dos cifras. Los signos se admiten también como salen del teclado.
const POSTFIJA = /^(?!.*\d{3})[\d\s+*/x×÷·:−–-]+$/i;
const INFIJA = /^(?!.*\d{3})[\d\s()+*/x×÷·:−–-]+$/i;
const TECLAS = 'Para × y ÷ sirven las teclas * y /.';

const campoPostfija = texto('expresion', 'Expresión', {
	largo: 44, patron: POSTFIJA, ayuda: 'solo números de una o dos cifras, separados por espacios, y los signos + − × ÷.', proponer: (m, azar) => inventarPostfija(azar)
});
const campoInfija = texto('expresion', 'Expresión', {
	largo: 44, patron: INFIJA, ayuda: 'solo números de una o dos cifras, los signos + − × ÷ y paréntesis.', proponer: (m, azar) => inventarInfija(azar)
});

// ---- Reglas -------------------------------------------------------------------

/** Cada número leído suma uno a la pila; cada signo aplicado quita dos y pone uno. */
const alturaDeLaPila = {
	texto: 'Mientras se pueda seguir, en la pila hay tantos números como los leídos, menos uno por cada signo leído.',
	revisar: m => {
		const leidos = m.simbolos.slice(0, m.leidos);
		return m.detenida || m.numeros.length === leidos.filter(esNumero).length - leidos.filter(esSigno).length;
	}
};

const prioridadCreciente = {
	texto: 'Un signo solo se apila sobre otro si tiene más prioridad que él.',
	revisar: m => {
		const mal = m.signos.filter((s, i) => esSigno(s) && esSigno(m.signos[i - 1]) && prioridad(s) <= prioridad(m.signos[i - 1]));
		return mal.length === 0 || mal;
	}
};

const numerosEnOrden = {
	texto: 'Los números de la salida están en el mismo orden que en la expresión.',
	revisar: m => {
		const orden = m.salida.filter(esNumero).map(n => m.simbolos.indexOf(n));
		return orden.every((lugar, i) => i === 0 || lugar > orden[i - 1]);
	}
};

const unNumeroPorSigno = {
	texto: 'Mientras se pueda seguir, hay tantos números como signos en espera, o uno más.',
	revisar: m => {
		const sobran = m.numeros.length - m.signos.filter(esSigno).length;
		return m.detenida || sobran === 0 || sobran === 1 || m.simbolos.length === 0;
	}
};

// ---- Variantes ----------------------------------------------------------------

const escritos = lista => lista.map(d => d.v).join(' ');
const sinParentesis = m => escritos(m.simbolos.filter(s => s.v !== '(' && s.v !== ')'));

const postfija = {
	titulo: 'Evaluar una postfija',
	resumen: 'Los números esperan en la pila; cada signo saca dos y deja el resultado.',
	modelo: Postfija,
	dibujar: dibujarPostfija,
	estados: ['activo', 'nuevo', 'encontrado', 'error'],
	contadores: { leidos: 'Símbolos leídos' },
	operaciones: { evaluar: { titulo: 'Evaluar', principal: true, campos: [campoPostfija], ayuda: `Cada signo, detrás de sus dos números: 3 4 + es 3 + 4. ${TECLAS}` } },
	reglas: [alturaDeLaPila],
	escenarios: [
		{ titulo: 'De principio a fin', texto: 'Es 3 + 4 × 2, con cada signo detrás de sus números.', mostrar: evaluar('3 4 2 × +'), muestra: ['evaluar.derecho', 'evaluar.izquierdo', 'cuenta.resultado', 'evaluar.fin'] },
		{ titulo: 'Qué número va a cada lado', texto: 'Al restar y al dividir, el orden importa.', mostrar: evaluar('12 7 3 − ÷'), muestra: ['evaluar.derecho', 'evaluar.izquierdo'] },
		{ titulo: 'Una cuenta más larga', texto: 'Los resultados a medias vuelven a la pila y se usan después.', mostrar: evaluar('5 1 2 + 4 × + 3 −'), muestra: ['cuenta.resultado', 'evaluar.fin'] },
		{ titulo: 'Un signo sin números', texto: 'La multiplicación llega cuando solo queda un número.', mostrar: evaluar('3 4 + ×'), muestra: ['evaluar.faltan'] },
		{ titulo: 'Números sin signo', texto: 'Se acaba la lectura y sobra un número en la pila.', mostrar: evaluar('6 2 3 +'), muestra: ['evaluar.sobran'] },
		{ titulo: 'Dividir entre cero', texto: 'El cero no estaba escrito: sale de una resta.', mostrar: evaluar('8 4 4 − ÷'), muestra: ['cero'] }
	],
	retos: [
		{
			titulo: 'Escríbela tú', texto: 'Escribe en postfija 8 − (3 + 2) y evalúala.', limite: 1,
			pista: 'La suma tiene que estar hecha cuando llegue la resta. ¿Qué número debe esperar debajo?', solucion: evaluar('8 3 2 + −'),
			logrado: ({ modelo: m }) => ['8 3 2 + −', '8 2 3 + −'].includes(escritos(m.simbolos))
		},
		{
			titulo: 'Los signos, al final', texto: 'Consigue 10 con cuatro números escritos seguidos y los tres signos detrás.', limite: 1,
			pista: 'Primero se opera el último par. Prueba a empezar con sumas.', solucion: evaluar('1 2 3 4 + + +'),
			logrado: ({ modelo: m }) => !m.detenida && m.simbolos.length === 7 && m.simbolos.slice(0, 4).every(esNumero) && m.numeros.length === 1 && m.numeros[0].n === 10 && m.numeros[0].d === 1
		}
	],
	casosLimite: [
		evaluar('7'),
		evaluar('+'),
		evaluar('5 ×'),
		evaluar('1 3 ÷ 3 ×'),
		evaluar('1 99 ÷ 99 ÷ 99 ÷ 0 ×'),
		evaluar('99 99 × 99 × 99 ×'),
		evaluar('1 2 3 4 5 6 7 8 + + + + + + +'),
		evaluar('1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1'),
		evaluar('3 5 − 4 ×')
	]
};

const conversion = {
	titulo: 'De infija a postfija',
	resumen: 'Los números pasan de largo; los signos esperan en la pila hasta que les toca.',
	modelo: Conversion,
	dibujar: dibujarConversion,
	estados: ['activo', 'comparando', 'nuevo', 'error'],
	contadores: { leidos: 'Símbolos leídos', comparaciones: 'Prioridades comparadas' },
	operaciones: { resolver: { titulo: 'Convertir', principal: true, campos: [campoInfija], ayuda: `Escríbela como siempre, con paréntesis si hacen falta. ${TECLAS}` } },
	reglas: [prioridadCreciente, numerosEnOrden],
	escenarios: [
		{ titulo: 'Quién sale antes', texto: 'La multiplicación adelanta a la suma, aunque llegó después.', mostrar: resolver('3 + 4 × 2 − 5'), muestra: ['signo.encima', 'convertir.mayor', 'convertir.igual', 'convertir.fin'] },
		{ titulo: 'Con paréntesis', texto: 'Los mismos números y signos en otro orden: ahora la suma va antes.', mostrar: resolver('(3 + 4) × 2'), muestra: ['abre', 'signo.tope', 'convertir.cierra', 'convertir.pareja'] },
		{ titulo: 'Con la misma prioridad', texto: 'Dos restas seguidas se hacen de izquierda a derecha.', mostrar: resolver('9 − 4 − 2'), muestra: ['convertir.igual'] },
		{ titulo: 'Uno dentro de otro', texto: 'Cada paréntesis hace de tope para los signos que tiene encima.', mostrar: resolver('2 × (8 − (1 + 3))'), muestra: ['signo.tope', 'convertir.pareja'] },
		{ titulo: 'Nadie lo cierra', texto: 'El paréntesis abierto aparece al vaciar la pila.', mostrar: resolver('(6 + 2 × 3'), muestra: ['cierre.falta'] },
		{ titulo: 'Un cierre de más', texto: 'La pila se vacía buscando una pareja que no existe.', mostrar: resolver('4 + 5) × 2'), muestra: ['cierre.sobra'] }
	],
	retos: [
		{
			titulo: 'Al revés', texto: 'Escribe una expresión que, convertida, dé 6 2 − 3 ×.', limite: 1,
			pista: 'La resta tiene que salir antes que la multiplicación, y por prioridad no saldría.', solucion: resolver('(6 − 2) × 3'),
			logrado: ({ modelo: m, claves }) => claves.includes('convertir.fin') && escritos(m.salida) === '6 2 − 3 ×'
		},
		{
			titulo: 'Todos los signos juntos', texto: 'Con cuatro números, consigue que los tres signos queden juntos al final de la salida.', limite: 1,
			pista: 'Ninguno puede salir hasta que hayan pasado todos los números. Un paréntesis ayuda.', solucion: resolver('1 + 2 × (3 − 4)'),
			logrado: ({ modelo: m, claves }) => claves.includes('convertir.fin') && m.salida.length === 7 && m.salida.slice(4).every(esSigno)
		}
	],
	casosLimite: [
		resolver('7'),
		resolver('((4))'),
		resolver('5 + × 3'),
		resolver('5 6 + 1'),
		resolver('4 +'),
		resolver('()'),
		resolver('3 (4 + 1)'),
		resolver(')'),
		resolver('1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1'),
		resolver('(((1+2×(3+4×5')
	]
};

const calculo = {
	titulo: 'Calcular con dos pilas',
	resumen: 'Sin escribir la postfija: una pila para los números y otra para los signos.',
	modelo: Calculo,
	dibujar: dibujarCalculo,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	contadores: { leidos: 'Símbolos leídos', comparaciones: 'Prioridades comparadas' },
	operaciones: { resolver: { titulo: 'Calcular', principal: true, campos: [campoInfija], ayuda: `Escríbela como siempre, con paréntesis si hacen falta. ${TECLAS}` } },
	reglas: [prioridadCreciente, unNumeroPorSigno],
	escenarios: [
		{ titulo: 'Qué cuenta va antes', texto: 'La suma espera debajo mientras se multiplica.', mostrar: resolver('3 + 4 × 2 − 5'), muestra: ['signo.encima', 'calcular.mayor', 'calcular.igual', 'calcular.fin'] },
		{ titulo: 'Con paréntesis', texto: 'Al cerrarlo, lo de dentro queda convertido en un solo número.', mostrar: resolver('(3 + 4) × 2'), muestra: ['abre', 'calcular.cierra', 'calcular.pareja'] },
		{ titulo: 'Con la misma prioridad', texto: 'Dos restas seguidas: primero la de la izquierda.', mostrar: resolver('9 − 4 − 2'), muestra: ['calcular.igual'] },
		{ titulo: 'Dividir entre cero', texto: 'El cero aparece al resolver el paréntesis.', mostrar: resolver('20 ÷ (6 − 3 × 2)'), muestra: ['cero'] },
		{ titulo: 'Dos signos seguidos', texto: 'Se detecta en cuanto se lee el segundo.', mostrar: resolver('5 + × 3'), muestra: ['mal.faltaNumero'] }
	],
	retos: [
		{
			titulo: 'Cambia el resultado', texto: '2 + 3 × 4 da 14. Añade paréntesis para que dé 20.', limite: 1,
			pista: 'La suma tiene que hacerse antes.', solucion: resolver('(2 + 3) × 4'),
			logrado: ({ modelo: m, claves }) => claves.includes('calcular.fin') && sinParentesis(m) === '2 + 3 × 4' && m.numeros[0].v === '20'
		},
		{
			titulo: 'Todo a última hora', texto: 'Con tres números y sin paréntesis, consigue que no se haga ninguna cuenta hasta haberlo leído todo.', limite: 1,
			pista: 'El segundo signo tiene que poder ponerse encima del primero.', solucion: resolver('1 + 2 × 3'),
			logrado: ({ modelo: m, claves }) => claves.includes('calcular.fin') && m.simbolos.length === 5 && !m.simbolos.some(s => s.v === '(') && !claves.includes('calcular.mayor') && !claves.includes('calcular.igual')
		}
	],
	casosLimite: [
		resolver('7'),
		resolver('1 ÷ 3 × 3'),
		resolver('4 ÷ 0 + 1'),
		resolver('2 + 6 ÷ 0'),
		resolver('99 × 99 × 99'),
		resolver('(2 + 3'),
		resolver('2 + 3)'),
		resolver('2 +'),
		resolver('3 − 5 − (2 − 9)')
	]
};

export default definir({
	id: 'expresiones',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	variantes: { evaluar: postfija, convertir: conversion, infija: calculo }
});
