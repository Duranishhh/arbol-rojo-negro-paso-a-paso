import { definir, numero, posicion, lista } from '../../../nucleo/definir.js';
import { BloquesSuma, BloquesMinimo } from './modelo.js';
import { dibujarSuma, dibujarMinimo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const ultima = m => m.valores.length - 1;
const mitad = m => Math.ceil(m.valores.length / 2);

/** Las propuestas de los dos bordes caen cada una en su mitad: así salen tramos largos. */
const tramo = [
	{ ...posicion(ultima, 'Desde la posición', 'desde'), proponer: (m, azar) => azar.entero(mitad(m)) },
	{ ...posicion(ultima, 'Hasta la posición', 'hasta'), proponer: (m, azar) => ultima(m) - azar.entero(mitad(m)) }
];
const cambio = [numero('valor', 'Valor', { min: -99, max: 99 }), posicion(ultima)];
const valores = [lista('valores', 'Valores', { maximo: 16, min: -99, max: 99 })];

const construir = { titulo: 'Construir', campos: valores, ayuda: 'Pon tus valores, hasta 16, y se reparten en bloques.' };

const consultar = (desde, hasta) => ['consultar', { desde, hasta }];
const cambiar = (valor, posicionElegida) => ['cambiar', { valor, posicion: posicionElegida }];

const DIECISEIS = [7, 4, 9, 12, 15, 6, 11, 8, 10, 14, 3, 16, 5, 13, 2, 18];
const DIEZ = [6, 3, 8, 5, 9, 4, 7, 12, 11, 2];

/** Los resúmenes ya calculados que no dicen la verdad. */
function resumenesFalsos(m, resumir) {
	const mal = m.resumenes.filter((r, b) => r && r.v !== resumir(m.valores.slice(b * m.tamano, (b + 1) * m.tamano).map(d => d.v)));
	return mal.length === 0 || mal;
}

const reglaTamano = {
	texto: 'Un bloque mide la raíz cuadrada del número de valores, redondeada hacia arriba. Solo el último puede quedarse corto.',
	revisar: m => m.tamano ** 2 >= m.valores.length && (m.tamano - 1) ** 2 < m.valores.length && m.resumenes.length === Math.ceil(m.valores.length / m.tamano)
};

const costesDeCambiar = {
	suma: { operacion: 'Cambiar un valor', medio: '1', peor: '1', porque: 'El resumen sube o baja lo mismo que el valor.' },
	minimo: { operacion: 'Cambiar un valor', mejor: '1', medio: '1', peor: '√n', porque: 'Solo hay que repasar el bloque cuando se va su menor valor, y eso ocurre pocas veces.' }
};

const costes = variante => [
	{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Cada valor se mira una vez.' },
	{ operacion: 'Consultar un tramo', mejor: '1', medio: '√n', peor: '√n', porque: 'Hay unos √n bloques, y en cada borde quedan menos de √n valores sueltos.' },
	costesDeCambiar[variante]
];

const casosLimite = [
	[['construir', { valores: [5] }], consultar(0, 0), cambiar(9, 0), cambiar(9, 0), cambiar(-3, 0)],
	[['construir', { valores: [4, 4] }], consultar(0, 1), consultar(1, 1), cambiar(8, 0), cambiar(8, 1)],
	[['construir', { valores: [1, 2, 3, 4, 5, 6, 7] }], consultar(0, 6), consultar(6, 6), consultar(5, 2), cambiar(30, 6), cambiar(-30, 6)],
	[['construir', { valores: Array(16).fill(-99) }], consultar(15, 0), consultar(1, 14), consultar(3, 4), cambiar(99, 3)]
];

const ultimoPaso = pasos => pasos.at(-1);

const suma = {
	titulo: 'Suma', resumen: 'Cada bloque guarda la suma de sus valores.',
	modelo: BloquesSuma, dibujar: dibujarSuma,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'error'],
	leyenda: { descartado: 'Resumen que no sirve aquí', error: 'Resumen que ya no vale' },
	costes: costes('suma'),
	operaciones: {
		consultar: { titulo: 'Sumar un tramo', principal: true, campos: tramo, ayuda: 'La suma entre dos posiciones, con bloques enteros y valores sueltos.' },
		cambiar: { titulo: 'Cambiar un valor', campos: cambio, ayuda: 'Solo hay que corregir el resumen de su bloque.' },
		construir
	},
	reglas: [{ texto: 'El resumen de cada bloque es la suma de sus valores.', revisar: m => resumenesFalsos(m, vs => vs.reduce((s, v) => s + v, 0)) }, reglaTamano],
	escenarios: [
		{ titulo: 'Construir y sumar un tramo', texto: 'Dieciséis valores en cuatro bloques, y un tramo que corta los dos de los extremos.', mostrar: [['construir', { valores: DIECISEIS }], consultar(2, 13)], muestra: ['construir.parte', 'suma.resume', 'suma.sueltos', 'suma.entero', 'suma.fin'] },
		{ titulo: 'El arreglo entero', texto: 'El mejor caso: no queda ningún valor suelto.', mostrar: [consultar(0, 15)], muestra: ['suma.entero', 'suma.fin'] },
		{ titulo: 'Un tramo dentro de un bloque', texto: 'Aquí los resúmenes no ayudan.', mostrar: [consultar(4, 6)], muestra: ['suma.dentro', 'suma.finSinAhorro'] },
		{ titulo: 'Diez valores', texto: 'La raíz no es exacta y el último bloque se queda corto.', mostrar: [['construir', { valores: DIEZ }], consultar(3, 9)], muestra: ['construir.redondea', 'suma.resumeCorto', 'suma.entero'] },
		{ titulo: 'Cambiar un valor', texto: 'Un cambio estropea un solo resumen, y se arregla con una cuenta.', mostrar: [cambiar(20, 5)], muestra: ['suma.cambia', 'suma.sube'] }
	],
	retos: [
		{
			titulo: 'Ocho valores con dos números', texto: 'Suma un tramo de ocho valores tomando solo dos números. Tienes una sola oportunidad.', limite: 1,
			pista: 'No puede quedar ningún valor suelto.', solucion: [consultar(4, 11)],
			logrado: ({ pasos }) => ultimoPaso(pasos).clave === 'suma.fin' && ultimoPaso(pasos).datos.cuantos.texto === '8' && ultimoPaso(pasos).datos.miradas.texto === '2'
		}
	],
	casosLimite
};

const minimo = {
	titulo: 'Mínimo', resumen: 'Cada bloque guarda el menor de sus valores.',
	modelo: BloquesMinimo, dibujar: dibujarMinimo,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'error'],
	leyenda: { descartado: 'Resumen que no sirve aquí', error: 'Resumen que ya no vale' },
	costes: costes('minimo'),
	operaciones: {
		consultar: { titulo: 'Mínimo de un tramo', principal: true, campos: tramo, ayuda: 'El menor valor entre dos posiciones.' },
		cambiar: { titulo: 'Cambiar un valor', campos: cambio, ayuda: 'Si se va el menor de un bloque, hay que repasarlo.' },
		construir
	},
	reglas: [{ texto: 'El resumen de cada bloque es el menor de sus valores.', revisar: m => resumenesFalsos(m, vs => Math.min(...vs)) }, reglaTamano],
	escenarios: [
		{ titulo: 'El menor de un tramo', texto: 'En el último bloque, el resumen es un valor de fuera del tramo: fiarse de él sería un error.', mostrar: [consultar(2, 13)], muestra: ['minimo.sueltos', 'minimo.entero', 'minimo.fin'] },
		{ titulo: 'Se va el menor de un bloque', texto: 'El resumen no recuerda quién era el segundo.', mostrar: [cambiar(17, 10)], muestra: ['minimo.cambia', 'minimo.repasa', 'minimo.recalculado'] },
		{ titulo: 'Dos cambios baratos', texto: 'Uno que no toca el mínimo y otro que lo mejora.', mostrar: [cambiar(9, 4), cambiar(1, 7)], muestra: ['minimo.sigue', 'minimo.gana'] },
		{ titulo: 'Construir con diez valores', texto: 'La raíz no es exacta y el último bloque se queda corto.', mostrar: [['construir', { valores: DIEZ }], consultar(0, 9)], muestra: ['construir.redondea', 'minimo.resumeCorto', 'minimo.entero'] },
		{ titulo: 'Un tramo dentro de un bloque', texto: 'El menor del bloque está fuera del tramo: su resumen daría una respuesta falsa.', mostrar: [consultar(8, 9)], muestra: ['minimo.dentro', 'minimo.finSinAhorro'] }
	],
	retos: [
		{
			titulo: 'Que ningún bloque baje de 5', texto: 'Consigue que todos los resúmenes sean 5 o más, con tres cambios.', limite: 3,
			pista: 'Los resúmenes te dicen qué bloques tienen un valor menor que 5.', solucion: [cambiar(20, 1), cambiar(20, 10), cambiar(20, 14)],
			logrado: ({ modelo }) => modelo.valores.length === 16 && modelo.resumenes.every(r => r.v >= 5)
		}
	],
	casosLimite: [...casosLimite, [['construir', { valores: [3, 3, 8, 9] }], cambiar(7, 0), cambiar(3, 2), cambiar(6, 1)]]
};

export default definir({ id: 'raiz-cuadrada', textos, guia, variantes: { suma, minimo } });
