import { definir, opcion } from '../../../nucleo/definir.js';
import { Constante, Logaritmico, Lineal, Cuadratico, TAMANOS } from './modelo.js';
import { vistasDe, dibujarDatos, dibujarPasadas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const probar = (...tamanos) => tamanos.map(tamano => ['probar', { tamano }]);
const doblar = ['doblar', {}];
const mil = ['mil', {}];
const suerte = ['suerte', {}];

const operaciones = conSuerte => ({
	doblar: { titulo: 'Doblar los datos', principal: true, ayuda: 'Llegan otros tantos y se repite el trabajo' },
	probar: { titulo: 'Probar con…', campos: [opcion('tamano', 'Cuántos datos', TAMANOS.map(n => [n, `${n} datos`]))], ayuda: 'Hace el trabajo con ese tamaño y apunta su barra.' },
	...(conSuerte ? { suerte: { titulo: 'Con suerte', ayuda: 'El mejor caso: aparece a la primera' } } : {}),
	mil: { titulo: '¿Y con mil?', ayuda: 'Las cuatro formas de crecer, con 10 datos y con 1000' },
	vaciar: { titulo: 'Borrar las barras' }
});

/** Cumple la condición para cada pareja de barras en la que una dobla a la otra. */
const alDoblar = condicion => m => m.barras.every(b => {
	const doble = m.barra(b.n * 2);
	return !doble || condicion(b.miradas, doble.miradas);
});

const ESCENARIO_MIL = { titulo: 'De diez datos a mil', texto: 'Las cuatro formas de crecer, una al lado de otra.', preparar: probar(4), mostrar: [mil] };
const conVistas = trabajo => {
	const vistas = vistasDe(trabajo);
	return { vistas, vistaMovil: 'apilada', dibujar: vistas.lado.dibujar };
};
const casosLimite = [[...probar(4), doblar, doblar, doblar, doblar, ['vaciar', {}], doblar], [...probar(32), doblar, ...probar(16, 8, 4)]];

export default definir({
	id: 'costes',
	textos,
	guia,
	leyenda: { activo: 'Lo que acabamos de medir', comparando: 'Se mira, o se compara', nuevo: 'Datos que llegan', visitado: 'Ya mirado', descartado: 'Descartado sin mirarlo' },
	comun: { contadores: { miradas: 'Miradas' }, casosLimite },
	variantes: {
		constante: {
			titulo: 'Constante',
			resumen: 'Leer una posición. Da igual cuántos datos haya: siempre cuesta lo mismo.',
			modelo: Constante,
			...conVistas(dibujarDatos),
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
			operaciones: operaciones(false),
			reglas: [{ texto: 'Haya los datos que haya, basta una mirada.', revisar: m => m.barras.every(b => b.miradas === 1) }],
			escenarios: [
				{ titulo: 'De 8 a 16 datos', texto: 'Hay el doble de datos. ¿Hay más trabajo?', preparar: probar(4, 8), mostrar: [doblar], muestra: ['constante.lee', 'compara.constante'] },
				{ titulo: 'Hasta 32', texto: 'Cuatro tamaños y cuatro barras iguales.', preparar: probar(4, 8, 16), mostrar: [doblar, doblar], muestra: ['compara.constante', 'tope.constante'] },
				{ ...ESCENARIO_MIL, muestra: ['mil.constante', 'mil.tiempo'] }
			]
		},
		logaritmico: {
			titulo: 'Logarítmico',
			resumen: 'Buscar por mitades en datos ordenados. Con el doble de datos, una mirada más.',
			modelo: Logaritmico,
			...conVistas(dibujarDatos),
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado'],
			operaciones: operaciones(true),
			reglas: [
				{ texto: 'Los datos están ordenados de menor a mayor.', revisar: m => m.datos.every((d, i) => i === 0 || m.datos[i - 1].v < d.v) },
				{ texto: 'Con el doble de datos, una mirada más.', revisar: alDoblar((antes, despues) => despues === antes + 1) }
			],
			escenarios: [
				{ titulo: 'De 8 a 16 datos', texto: 'Cada mirada descarta la mitad de lo que queda.', preparar: probar(4, 8), mostrar: [doblar], muestra: ['logaritmico.mira', 'compara.logaritmico'] },
				{ titulo: 'Hasta 32', texto: 'Los datos se disparan; las miradas, no.', preparar: probar(4, 8, 16), mostrar: [doblar, doblar], muestra: ['compara.logaritmico', 'tope.logaritmico'] },
				{ titulo: 'Con suerte', texto: 'Por qué el mejor caso no sirve para comparar.', preparar: probar(8, 16), mostrar: [suerte], muestra: ['suerte.medio', 'suerte.nada'] },
				{ ...ESCENARIO_MIL, muestra: ['mil.logaritmico', 'mil.tiempo'] }
			],
			retos: [
				{
					titulo: 'Seis miradas', texto: 'Con 4 datos hacen falta 3 miradas. Elige a la primera el tamaño que necesita 6.', preparar: probar(4), limite: 1,
					pista: 'Cada vez que se doblan los datos, se suma una mirada. ¿Cuántas veces hay que doblar?', solucion: probar(32),
					logrado: ({ modelo }) => modelo.barras.some(b => b.miradas === 6)
				}
			]
		},
		lineal: {
			titulo: 'Lineal',
			resumen: 'Buscar uno a uno. Con el doble de datos, el doble de trabajo.',
			modelo: Lineal,
			...conVistas(dibujarDatos),
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
			operaciones: operaciones(true),
			reglas: [{ texto: 'En el peor caso hay tantas miradas como datos.', revisar: m => m.barras.every(b => b.miradas === b.n) }],
			escenarios: [
				{ titulo: 'De 8 a 16 datos', texto: 'Para dar con el último hay que pasar por todos.', preparar: probar(4, 8), mostrar: [doblar], muestra: ['lineal.tanda', 'compara.lineal'] },
				{ titulo: 'Hasta 32', texto: 'La barra de las miradas mide lo mismo que la de los datos.', preparar: probar(4, 8, 16), mostrar: [doblar, doblar], muestra: ['compara.lineal', 'tope.lineal'] },
				{ titulo: 'Con suerte', texto: 'Por qué el mejor caso no sirve para comparar.', preparar: probar(8, 16), mostrar: [suerte], muestra: ['suerte.primero', 'suerte.nada'] },
				{ ...ESCENARIO_MIL, muestra: ['mil.lineal', 'mil.tiempo'] }
			],
			retos: [
				{
					titulo: 'Cuatro veces más trabajo', texto: 'Con 8 datos hacen falta 8 miradas. Elige a la primera el tamaño que da cuatro veces más.', preparar: probar(8), limite: 1,
					pista: 'Aquí los datos y el trabajo crecen a la par.', solucion: probar(32), logrado: ({ modelo }) => modelo.barras.some(b => b.miradas === 32)
				}
			]
		},
		cuadratico: {
			titulo: 'Cuadrático',
			resumen: 'Comparar todos con todos. Con el doble de datos, cuatro veces más trabajo.',
			modelo: Cuadratico,
			...conVistas(dibujarPasadas),
			estados: ['activo', 'comparando', 'visitado', 'nuevo'],
			leyenda: { activo: 'Lo que se acaba de contar', comparando: 'Se compara' },
			operaciones: operaciones(false),
			reglas: [{ texto: 'Con el doble de datos, cuatro veces más miradas.', revisar: alDoblar((antes, despues) => despues === antes * 4) }],
			escenarios: [
				{ titulo: 'De 4 a 8 datos', texto: 'El cuadrado de antes cabe cuatro veces en el de ahora.', preparar: probar(4), mostrar: [doblar], muestra: ['cuadratico.pasada', 'compara.cuadratico'] },
				{ titulo: 'De 16 a 32 datos', texto: 'La barra nueva es tan alta que hay que encoger las demás.', preparar: probar(4, 8, 16), mostrar: [doblar, doblar], muestra: ['cuadratico.tanda', 'compara.cuadratico', 'tope.cuadratico'] },
				{ ...ESCENARIO_MIL, muestra: ['mil.cuadratico', 'mil.tiempo'] }
			],
			retos: [
				{
					titulo: 'Dieciséis veces más', texto: 'Con 4 datos hacen falta 16 miradas. Elige a la primera el tamaño que da dieciséis veces más.', preparar: probar(4), limite: 1,
					pista: 'Doblar una vez multiplica el trabajo por cuatro. ¿Y doblar dos veces?', solucion: probar(16), logrado: ({ modelo }) => modelo.barras.some(b => b.miradas === 256)
				}
			]
		}
	}
});
