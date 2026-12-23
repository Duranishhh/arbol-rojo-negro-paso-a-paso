import { definir, numero } from '../../../nucleo/definir.js';
import { DuplicaCapacidad, SumaCuatro, TambienEncoge } from './modelo.js';
import { dibujarConGrafica, dibujarEstrecho } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const anadir = (...valores) => valores.map(valor => ['anadir', { valor }]);
const quitar = (veces = 1) => Array.from({ length: veces }, () => ['quitar', {}]);
const rellenar = ['rellenar', {}];
const vaciar = ['vaciar', {}];

const TRECE = [12, 30, 7, 45, 21, 64, 18, 53, 36, 9, 72, 27, 40];
const mudanzas = claves => claves.filter(c => c === 'mudanza.libera').length;

const comun = {
	dibujar: dibujarConGrafica,
	vistas: { grafica: { titulo: 'Bloques y gráfica', dibujar: dibujarConGrafica }, estrecha: { titulo: 'Solo los bloques', dibujar: dibujarEstrecho } },
	vistaMovil: 'estrecha',
	contadores: { escrituras: 'Escrituras' },
	estados: ['activo', 'nuevo', 'frontera', 'borrar', 'error'],
	leyenda: { activo: 'Lo que se copia o cambia', nuevo: 'Recién llegado', frontera: 'Espera sitio', borrar: 'Sale', error: 'No cabe' },
	operaciones: {
		anadir: { titulo: 'Añadir', principal: true, campos: [numero()], ayuda: 'Lo pone detrás del último' },
		rellenar: { titulo: 'Añadir hasta llenarlo', frecuencia: 2, ayuda: 'Ocupa de golpe las casillas libres' },
		quitar: { titulo: 'Quitar el último', frecuencia: 6 },
		vaciar: { titulo: 'Empezar de cero', frecuencia: 1, ayuda: 'Vacía el arreglo y borra las cuentas' }
	}
};

const reglas = [
	{
		texto: 'Los valores van seguidos desde la posición 0, todos en el mismo bloque.',
		revisar: m => {
			const mal = m.bloque.casillas.flatMap((d, i) => (Boolean(d) === (i < m.tamano) ? [] : [`${m.bloque.id}[${i}]`]));
			return mal.length === 0 || mal;
		}
	},
	{ texto: 'El tamaño nunca pasa de la capacidad.', revisar: m => m.tamano <= m.capacidad }
];

const leer = { operacion: 'Leer o cambiar una posición', mejor: '1', medio: '1', peor: '1', porque: 'Los valores están seguidos: una cuenta dice dónde está cada uno.' };
const casosLimite = [
	[...quitar(), ...anadir(5), ...quitar(2), rellenar, rellenar, vaciar, ...anadir(-999, 999)],
	[...anadir(...TRECE), rellenar, rellenar, ...anadir(50), ...quitar(16), ...quitar()],
	[...anadir(...TRECE), ...quitar(13), ...anadir(...TRECE)]
];

const duplicar = {
	titulo: 'Duplicar', resumen: 'Cuando se llena, se muda a un bloque el doble de grande.',
	modelo: DuplicaCapacidad,
	parametros: { inicial: { titulo: 'Capacidad al empezar', opciones: [[1, '1'], [2, '2'], [4, '4'], [8, '8']], inicial: 4 } },
	reglas: [...reglas, { texto: 'De media, nunca hay más de 3 escrituras por operación.', revisar: m => m.escrituras <= 3 * m.operaciones }],
	costes: [
		leer,
		{ operacion: 'Añadir al final', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Casi siempre es una escritura. Cuando toca mudanza se copian todos, pero eso pasa cada vez menos.' },
		{ operacion: 'Quitar el último', mejor: '1', medio: '1', peor: '1', porque: 'El bloque nunca se encoge, así que no hay nada que copiar.' }
	],
	memoria: 'mientras solo se añade, y sin contar el primer bloque, menos del doble de lo que se usa. Si luego se quitan muchos, el bloque se queda igual de grande. Durante la mudanza hay dos bloques a la vez.',
	escenarios: [
		{ titulo: 'Se llena y se muda', texto: 'Llega el quinto valor a un bloque de cuatro.', preparar: anadir(12, 30, 7, 45), mostrar: anadir(21), muestra: ['anadir.lleno', 'reserva.doble', 'copia.primera', 'copia.resto', 'mudanza.libera', 'cuenta.doble'] },
		{ titulo: 'Cada mudanza tarda más en llegar', texto: 'Empezando con una sola casilla, del quinto valor al noveno: dos mudanzas y, entre ellas, solo añadidos baratos.', parametros: { inicial: 1 }, preparar: anadir(12, 30, 7, 45), mostrar: anadir(21, 64, 18, 53, 36), muestra: ['anadir.cabe', 'anadir.guarda', 'cuenta.doble'] },
		{ titulo: 'Quitar no devuelve el sitio', texto: 'El bloque creció para nueve valores y así se queda, aunque se vayan casi todos.', preparar: [...anadir(...TRECE.slice(0, 9)), ...quitar(6)], mostrar: quitar(2), muestra: ['quitar.queda'] }
	],
	retos: [
		{
			titulo: 'Ocho copias en dos operaciones', texto: 'Provoca una mudanza en la que haya que copiar ocho valores.', preparar: anadir(12, 30, 7, 45, 21), limite: 2,
			pista: 'Solo hay mudanza si el bloque está lleno del todo.', solucion: [rellenar, ...anadir(50)],
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'mudanza.libera' && p.cuenta.copias === 8)
		}
	],
	casosLimite
};

const sumar = {
	titulo: 'Sumar cuatro', resumen: 'Cuando se llena, se muda a un bloque con solo cuatro casillas más. Parece prudente, pero sale carísimo.',
	modelo: SumaCuatro,
	reglas: [...reglas, { texto: 'La capacidad crece de cuatro en cuatro.', revisar: m => m.capacidad % 4 === 0 }],
	costes: [
		leer,
		{ operacion: 'Añadir al final', mejor: '1', medio: 'n', peor: 'n', porque: 'Una de cada cuatro veces se copia todo. Repartido, sigue creciendo con el número de valores.' },
		{ operacion: 'Quitar el último', mejor: '1', medio: '1', peor: '1' }
	],
	memoria: 'mientras solo se añade, nunca sobran más de tres casillas. Ese ahorro se paga en copias.',
	escenarios: [
		{ titulo: 'De ocho a doce', texto: 'Se copian ocho valores para ganar solo cuatro casillas.', preparar: anadir(...TRECE.slice(0, 8)), mostrar: anadir(36), muestra: ['reserva.cuatro', 'copia.resto', 'cuenta.cuatro'] },
		{ titulo: 'Una mudanza cada cuatro añadidos', texto: 'Las mudanzas son cada vez más caras y llegan siempre igual de seguidas. Con trece valores van 24 copias; duplicando serían 12.', preparar: anadir(...TRECE.slice(0, 8)), mostrar: [...anadir(36), rellenar, ...anadir(40)], muestra: ['rellenar', 'cuenta.cuatro'] },
		{ titulo: 'Al principio no se nota', texto: 'La primera mudanza cuesta lo mismo que duplicando: cuatro copias para llegar a ocho casillas. La diferencia viene después.', preparar: anadir(12, 30, 7, 45), mostrar: [...anadir(21), rellenar], muestra: ['reserva.cuatro', 'cuenta.cuatro', 'rellenar'] }
	],
	retos: [
		{
			titulo: 'Una media desastrosa', texto: 'Consigue que la media pase de 2,5 escrituras por operación.', preparar: anadir(12, 30, 7, 45, 21), limite: 4,
			pista: 'Lo que encarece la media son las mudanzas, y para que haya una el bloque tiene que estar lleno.', solucion: [rellenar, ...anadir(50), rellenar, ...anadir(60)],
			logrado: ({ modelo }) => modelo.media > 2.5
		}
	],
	casosLimite
};

const encoger = {
	titulo: 'También encoger', resumen: 'Duplica al llenarse y, si se queda casi vacío, se muda a un bloque de la mitad.',
	modelo: TambienEncoge,
	parametros: { umbral: { titulo: 'Se encoge', opciones: [[4, 'al bajar de un cuarto'], [2, 'al quedar medio lleno']], inicial: 4 } },
	reglas: [...reglas, {
		texto: 'Salvo en el bloque más pequeño, nunca sobra más sitio del que permite el límite elegido.',
		// Si hay un valor esperando, el bloque acaba de crecer para él.
		revisar: m => !m.sobra || m.papel === 'espera'
	}],
	costes: [
		leer,
		{ operacion: 'Añadir al final', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Igual que al duplicar: las mudanzas son raras.' },
		{ operacion: 'Quitar el último', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Con el límite en un cuarto. Si se encogiera al quedar medio lleno, podría haber una mudanza cada vez.' }
	],
	memoria: 'como mucho, unas cuatro casillas por valor, también después de quitar muchos.',
	escenarios: [
		{ titulo: 'Se queda casi vacío', texto: 'Con tres valores en dieciséis casillas, toca mudarse a un bloque de ocho.', preparar: [...anadir(...TRECE.slice(0, 9)), ...quitar(5)], mostrar: quitar(), muestra: ['quitar.sobraCuarto', 'reserva.mitad', 'cuenta.cuarto'] },
		{ titulo: 'Justo en la frontera', texto: 'Añadir y quitar una y otra vez en el borde: una mudanza y ninguna más.', preparar: anadir(12, 30, 7, 45), mostrar: [...anadir(21), ...quitar(), ...anadir(64), ...quitar()], muestra: ['cuenta.cuarto', 'quitar.aguantaCuarto', 'anadir.cabe'] },
		{ titulo: 'Si se encogiera demasiado pronto', texto: 'Lo mismo, encogiendo al quedar medio lleno: una mudanza en cada operación.', parametros: { umbral: 2 }, preparar: anadir(12, 30, 7, 45), mostrar: [...anadir(21), ...quitar(), ...anadir(64)], muestra: ['quitar.sobraMitad', 'cuenta.mitad'] }
	],
	retos: [
		{
			titulo: 'Tres de tres', texto: 'Aquí el bloque se encoge al quedar medio lleno. Consigue tres mudanzas en tres operaciones.', parametros: { umbral: 2 }, preparar: anadir(12, 30, 7, 45), limite: 3,
			pista: 'Después de cada mudanza, piensa qué operación obliga a la siguiente.', solucion: [...anadir(50), ...quitar(), ...anadir(60)],
			logrado: ({ claves }) => mudanzas(claves) === 3
		},
		{
			titulo: 'Encoger dos veces', texto: 'Quedan cuatro valores en un bloque de dieciséis. Haz que acabe en uno de cuatro casillas, en tres operaciones.', preparar: [...anadir(...TRECE.slice(0, 9)), ...quitar(5)], limite: 3,
			pista: 'De dieciséis se pasa a ocho al bajar de cuatro valores. ¿Y de ocho a cuatro?', solucion: quitar(3),
			logrado: ({ modelo }) => modelo.capacidad === 4
		}
	],
	casosLimite: [...casosLimite, [...anadir(1, 2, 3), ...quitar(3)]]
};

export default definir({ id: 'arreglo-dinamico', textos, guia, comun, variantes: { duplicar, sumar, encoger } });
