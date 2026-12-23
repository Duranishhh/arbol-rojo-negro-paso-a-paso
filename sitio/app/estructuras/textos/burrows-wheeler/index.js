import { definir, texto } from '../../../nucleo/definir.js';
import { Transformar, Deshacer, Buscar, MARCA, MAX_LETRAS, ordenarRotaciones, rotar } from './modelo.js';
import { transformarAlLado, transformarDebajo, dibujarDeshacer, buscarEnTabla, buscarEnColumnas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const DE_PRUEBA = ['banana', 'abracadabra', 'patata', 'cascada', 'sassafras', 'camarada', 'mississippi', 'cocodrilo', 'tarantara', 'ananas', 'luz', 'aaaa', 'ababab', 'barbacoa'];

const soloLetras = { largo: MAX_LETRAS, minusculas: true, patron: /^[a-zñ]+$/i, ayuda: 'solo letras sin tilde, sin espacios ni números.' };
const campoTexto = (nombre, titulo) => texto(nombre, titulo, { ...soloLetras, proponer: (m, azar) => azar.elegir(DE_PRUEBA) });

const transformada = palabra => ordenarRotaciones(palabra + MARCA).map(i => rotar(palabra + MARCA, i).at(-1)).join('');

/** Casi siempre sale de una palabra; a veces, letras mezcladas que quizá no valgan. */
const campoColumna = texto('valor', 'Transformada', {
	largo: MAX_LETRAS + 1, minusculas: true, patron: /^(?=.*[a-zñ])[a-zñ]*\$[a-zñ]*$/i, ayuda: 'letras sin tilde y un solo signo $.',
	proponer: (m, azar) => {
		const columna = transformada(azar.elegir(DE_PRUEBA));
		return azar.real() < 0.8 ? columna : [...columna].reverse().join('');
	}
});

/** Un trozo del texto, a veces con una letra de más. */
const campoPatron = texto('valor', 'Patrón', {
	...soloLetras,
	proponer: (m, azar) => {
		const base = m.texto ? m.texto.slice(0, -1) : azar.elegir(DE_PRUEBA);
		const desde = azar.entero(base.length);
		const trozo = base.slice(desde, desde + azar.entre(1, 4));
		return azar.real() < 0.25 ? azar.elegir('abcz') + trozo : trozo;
	}
});

const con = (operacion, valor) => [[operacion, { valor }]];
const ordenadas = letras => [...letras].sort().join('');
const contenido = columna => columna.map(d => d.v).join('');

export default definir({
	id: 'burrows-wheeler',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'error'],
	leyenda: { nuevo: 'Letra que acaba de salir', error: 'Aquí falla' },
	variantes: {
		transformar: {
			titulo: 'Transformar',
			resumen: 'Se ordenan todas las rotaciones del texto y se guarda la última columna.',
			modelo: Transformar,
			dibujar: transformarAlLado,
			vistas: { lado: { titulo: 'Tabla y texto al lado', dibujar: transformarAlLado }, debajo: { titulo: 'Texto debajo de la tabla', dibujar: transformarDebajo } },
			vistaMovil: 'debajo',
			contadores: { escritas: 'Letras escritas', consultadas: 'Letras consultadas' },
			operaciones: {
				transformar: { titulo: 'Transformar', principal: true, campos: [campoTexto('valor', 'Texto')], ayuda: 'Escribe la tabla de rotaciones y la ordena' },
				sinTabla: { titulo: 'Sin escribir la tabla', ayuda: 'Llega a lo mismo solo con las posiciones donde empieza cada fila' }
			},
			reglas: [
				{ texto: 'Cada fila tiene todas las letras del texto y la marca.', revisar: m => m.filas.every((_, k) => ordenadas(m.fila(k)) === ordenadas(m.texto)) },
				{ texto: 'La última columna tiene las mismas letras que el texto, en otro orden.', revisar: m => !m.salida || ordenadas(contenido(m.salida)) === ordenadas(m.texto) },
				{ texto: 'Las filas están en orden alfabético.', revisar: m => m.filas.join() === ordenarRotaciones(m.texto).join() }
			],
			escenarios: [
				{ titulo: '«banana», de principio a fin', texto: 'Siete rotaciones, dos empates al ordenarlas y una columna con las letras más juntas.', mostrar: con('transformar', 'banana'), muestra: ['rota', 'ordena.primera', 'ordena.empate', 'columna', 'rachas.menos'] },
				{ titulo: '«abracadabra»', texto: 'Cinco filas empiezan por «a». Al final, cuatro «a» quedan seguidas.', mostrar: con('transformar', 'abracadabra'), muestra: ['ordena.empate', 'rachas.menos'] },
				{ titulo: 'Sin escribir la tabla', texto: 'La misma columna, solo con el texto y las posiciones ordenadas.', preparar: con('transformar', 'banana'), mostrar: [['sinTabla', {}]], muestra: ['sufijos.inicio', 'sufijos.primera', 'sufijos.cero', 'sufijos.resto'] },
				{ titulo: 'Cuando no ayuda', texto: 'Una palabra sin trozos repetidos no tiene nada que juntar.', mostrar: con('transformar', 'luz'), muestra: ['rachas.igual'] }
			],
			retos: [
				{
					titulo: 'Tres y tres', texto: 'Con tres «a» y tres «b», escribe un texto que las deje en dos grupos: todas las «a» juntas y todas las «b» juntas.', limite: 3,
					pista: 'Haz que delante de cada «b» vaya siempre lo mismo.', solucion: con('transformar', 'ababab'),
					logrado: ({ modelo }) => modelo.texto.length === 7 && /aaa/.test(modelo.ultimaColumna) && /bbb/.test(modelo.ultimaColumna)
				}
			],
			casosLimite: [
				[['sinTabla', {}], ...con('transformar', 'a'), ['sinTabla', {}]],
				[...con('transformar', 'aaaaaaaaaaa'), ['sinTabla', {}]],
				[...con('transformar', 'mississippi'), ['sinTabla', {}], ...con('transformar', 'ñu')]
			]
		},
		deshacer: {
			titulo: 'Deshacer',
			resumen: 'De la última columna sale el texto entero, empezando por el final.',
			modelo: Deshacer,
			dibujar: dibujarDeshacer,
			contadores: { saltos: 'Saltos' },
			operaciones: { deshacer: { titulo: 'Recuperar el texto', principal: true, campos: [campoColumna], ayuda: 'Escribe una transformada, con su marca $' } },
			reglas: [
				{ texto: 'Las dos columnas tienen las mismas letras.', revisar: m => m.primera.length === 0 || ordenadas(contenido(m.primera)) === ordenadas(contenido(m.ultima)) },
				{ texto: 'Ninguna fila se lee dos veces.', revisar: m => new Set(m.leidas).size === m.leidas.length }
			],
			escenarios: [
				{ titulo: 'De «annb$aa» a la palabra', texto: 'Siete letras desordenadas y una marca bastan para recuperar el texto.', mostrar: con('deshacer', 'annb$aa'), muestra: ['deshacer.primera', 'deshacer.numerar', 'leer.primera', 'leer.sigue', 'leer.fin'] },
				{ titulo: 'Con más letras repetidas', texto: 'Cinco «a» en cada columna: sin los números no se sabría a cuál saltar.', mostrar: con('deshacer', 'ard$rcaaaabb'), muestra: ['leer.sigue', 'leer.fin'] },
				{ titulo: 'Una columna que no sale de ningún texto', texto: 'Parece una transformada, pero los saltos vuelven a la marca antes de tiempo.', mostrar: con('deshacer', 'nab$ana'), muestra: ['leer.corta'] }
			],
			retos: [
				{
					titulo: 'Imposible', texto: 'Escribe una columna con dos letras y la marca que no salga de ningún texto.', limite: 3,
					pista: 'La primera fila empieza por la marca. ¿Qué pasaría si también terminase en ella?', solucion: con('deshacer', '$ab'),
					logrado: ({ claves, modelo }) => claves.includes('leer.corta') && modelo.ultima.length === 3
				}
			],
			casosLimite: [con('deshacer', 'a$'), con('deshacer', '$a'), con('deshacer', 'aaaaaaaaaaa$'), con('deshacer', 'a$b'), con('deshacer', 'zul$')]
		},
		buscar: {
			titulo: 'Buscar',
			resumen: 'Cuenta cuántas veces aparece un patrón leyéndolo de atrás adelante. Se llama índice FM.',
			modelo: Buscar,
			dibujar: buscarEnTabla,
			vistas: { tabla: { titulo: 'La tabla entera', dibujar: buscarEnTabla }, columnas: { titulo: 'Solo las dos columnas', dibujar: buscarEnColumnas } },
			vistaMovil: 'columnas',
			contadores: { consultas: 'Consultas' },
			operaciones: {
				buscar: { titulo: 'Buscar', principal: true, campos: [campoPatron], ayuda: 'Cuenta cuántas veces aparece en el texto' },
				preparar: { titulo: 'Cambiar el texto', campos: [campoTexto('texto', 'Texto')], frecuencia: 3 }
			},
			reglas: [
				{ texto: 'La primera columna tiene las mismas letras que la última, ordenadas.', revisar: m => ordenadas(contenido(m.primera)) === ordenadas(contenido(m.ultima)) },
				{
					texto: 'Las filas marcadas son todas las que empiezan por lo leído del patrón, y ninguna más.',
					revisar: m => !m.tramo || m.filasCon(m.leido()).join() === m.primera.map((_, i) => i).filter(i => i >= m.tramo.desde && i <= m.tramo.hasta).join()
				}
			],
			escenarios: [
				{ titulo: '«ana» en «banana»', texto: 'Tres letras, tres pasos. Las dos apariciones se pisan y se cuentan las dos.', preparar: [['preparar', { texto: 'banana' }]], mostrar: con('buscar', 'ana'), muestra: ['buscar.ultima', 'buscar.mira', 'buscar.salta', 'buscar.fin', 'buscar.donde'] },
				{ titulo: '«bra» en «abracadabra»', texto: 'De cinco filas a dos: se quedan las que llevan delante la letra que toca.', preparar: [['preparar', { texto: 'abracadabra' }]], mostrar: con('buscar', 'bra'), muestra: ['buscar.salta', 'buscar.donde'] },
				{ titulo: 'Un patrón que casi está', texto: '«abra» aparece dos veces, pero nunca con una «c» delante.', preparar: [['preparar', { texto: 'abracadabra' }]], mostrar: con('buscar', 'cabra'), muestra: ['buscar.nadie'] },
				{ titulo: 'Preparar el texto', texto: 'Qué se guarda para poder buscar después.', mostrar: [['preparar', { texto: 'patata' }], ...con('buscar', 'ta')], muestra: ['preparar.tabla', 'preparar.numerar'] }
			],
			retos: [
				{
					titulo: 'Dos letras, tres veces', texto: 'Encuentra un trozo de dos letras que aparezca tres veces.', preparar: [['preparar', { texto: 'tictictic' }]], limite: 4,
					pista: 'Mira en la tabla qué filas seguidas empiezan por las mismas dos letras.', solucion: con('buscar', 'ti'),
					logrado: ({ pasos }) => pasos.some(p => p.clave === 'buscar.fin' && Number(p.datos.cuantas.texto) === 3 && p.datos.patron.texto.length === 4)
				}
			],
			casosLimite: [
				[...con('buscar', 'a'), ['preparar', { texto: 'a' }], ...con('buscar', 'a'), ...con('buscar', 'aa'), ...con('buscar', 'b')],
				[['preparar', { texto: 'aaaaaaaaaaa' }], ...con('buscar', 'aaa'), ...con('buscar', 'aaaaaaaaaaa')],
				[['preparar', { texto: 'luz' }], ...con('buscar', 'luz'), ...con('buscar', 'zul')]
			]
		}
	}
});
