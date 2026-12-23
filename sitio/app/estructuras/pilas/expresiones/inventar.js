// Expresiones al azar bien escritas, para el botón de proponer y las pruebas.

import { prioridad } from '../../_comun/expresiones.js';

const SIGNOS = ['+', '−', '×', '÷'];

/** Un número suelto o [izquierda, signo, derecha], con otras cuentas dentro. */
function inventar(azar, cuantosNumeros) {
	if (cuantosNumeros === 1) {
		return String(azar.entre(1, azar.real() < 0.8 ? 9 : 30));
	}
	const aLaIzquierda = azar.entre(1, cuantosNumeros - 1);
	return [inventar(azar, aLaIzquierda), azar.elegir(SIGNOS), inventar(azar, cuantosNumeros - aLaIzquierda)];
}

const enPostfija = e => (Array.isArray(e) ? `${enPostfija(e[0])} ${enPostfija(e[2])} ${e[1]}` : e);

function enInfija(e) {
	if (!Array.isArray(e)) {
		return e;
	}
	const [izq, signo, der] = e;
	const nivel = prioridad({ v: signo });
	const nivelDe = lado => (Array.isArray(lado) ? prioridad({ v: lado[1] }) : Infinity);
	// A la derecha también hacen falta con la misma prioridad: 9 − (4 − 2).
	const conParentesis = (lado, necesita) => (necesita ? `(${enInfija(lado)})` : enInfija(lado));
	return `${conParentesis(izq, nivelDe(izq) < nivel)} ${signo} ${conParentesis(der, nivelDe(der) <= nivel)}`;
}

export const inventarPostfija = azar => enPostfija(inventar(azar, azar.entre(3, 5)));
export const inventarInfija = azar => enInfija(inventar(azar, azar.entre(3, 5)));
