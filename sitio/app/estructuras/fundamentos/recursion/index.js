import { definir, numero, opcion } from '../../../nucleo/definir.js';
import { Factorial, TOPE } from './modelo-factorial.js';
import { Fibonacci, MAXIMO } from './modelo-fibonacci.js';
import { Hanoi, POSTES } from './modelo-hanoi.js';
import * as factorial from './dibujo-factorial.js';
import * as fibonacci from './dibujo-fibonacci.js';
import * as hanoi from './dibujo-hanoi.js';
import textos from './textos.js';
import guia from './guia.js';

const ALTURA = { altura: 'Altura máxima de la pila' };

const numeroPequeno = numero('n', 'Número', { min: 0, max: 9, proponer: (m, azar) => azar.entre(0, TOPE + 2) });
const puesto = numero('n', 'Puesto', { min: 0, max: MAXIMO, proponer: (m, azar) => azar.entre(0, MAXIMO) });
const poste = (nombre, titulo, orden) => opcion(nombre, titulo, orden.map(p => [p, `Poste ${p}`]), { proponer: (m, azar) => azar.elegir(POSTES) });

const calcular = n => ['calcular', { n }];
const recordar = n => ['recordar', { n }];
const bucle = n => ['bucle', { n }];
/** mover('AC', 'AB'): de A a C y de A a B. */
const mover = (...jugadas) => jugadas.map(([de, a]) => ['mover', { de, a }]);

/** Los elementos de una lista que cumplen algo; o true si no hay ninguno. */
const culpables = lista => lista.length === 0 || lista;

export default definir({
	id: 'recursion',
	textos,
	guia,
	leyenda: { activo: 'La llamada que está en marcha', nuevo: 'Un resultado que acaba de llegar', encontrado: 'La respuesta', error: 'No cabe' },
	variantes: {
		factorial: {
			titulo: 'Factorial',
			resumen: 'Cada llamada hace solo una más: la pila sube hasta el caso base y vuelve a bajar.',
			modelo: Factorial,
			dibujar: factorial.dibujar,
			vistas: { cuenta: { titulo: 'La pila y la cuenta', dibujar: factorial.dibujar }, pila: { titulo: 'Solo la pila', dibujar: factorial.dibujarSoloPila } },
			vistaMovil: 'pila',
			estados: ['activo', 'nuevo', 'encontrado', 'error'],
			contadores: ALTURA,
			costes: [
				{ operacion: 'Calcular con recursión', medio: 'n', peor: 'n', porque: 'Una llamada por cada número, desde el que se pide hasta el 1.' },
				{ operacion: 'Calcular con un bucle', medio: 'n', peor: 'n' }
			],
			memoria: 'con recursión, un marco por cada número, todos a la vez. Con un bucle, uno solo.',
			operaciones: {
				calcular: { titulo: 'Calcular', principal: true, campos: [numeroPequeno], ayuda: 'El factorial, con recursión' },
				bucle: { titulo: 'Con un bucle', campos: [numeroPequeno], ayuda: 'La misma cuenta en un solo marco' },
				sinBase: { titulo: 'Olvidar el caso base', ayuda: 'Qué pasa si nadie dice cuándo parar' }
			},
			reglas: [
				{ texto: 'Solo trabaja la llamada de la cima: las de debajo aún no tienen resultado.', revisar: m => culpables(m.marcos.slice(0, -1).filter(marco => marco.resultado)) },
				{ texto: 'Encima de cada marco solo puede estar el del número anterior.', revisar: m => culpables(m.marcos.filter((marco, i) => i > 0 && marco.n !== m.marcos[i - 1].n - 1)) },
				{ texto: 'La pila no pasa de su tope.', revisar: m => culpables(m.marcos.slice(TOPE)) }
			],
			escenarios: [
				{ titulo: 'El factorial de 4', texto: 'La pila crece hasta el 1 y, al volver, cada llamada termina su cuenta.', mostrar: [calcular(4)], muestra: ['factorial.encarga', 'factorial.base', 'factorial.entrega', 'factorial.multiplica'] },
				{ titulo: 'Sin caso base', texto: 'Nadie dice cuándo parar. ¿Hasta dónde llega?', mostrar: [['sinBase', {}]], muestra: ['sinBase.pasa', 'desborda', 'desborda.sinBase'] },
				{ titulo: 'La misma cuenta con un bucle', texto: 'El mismo resultado sin apilar nada.', preparar: [calcular(4)], mostrar: [bucle(4)], muestra: ['bucle.vuelta', 'bucle.fin'] },
				{ titulo: 'Un número demasiado grande', texto: 'Hay caso base, pero la pila se acaba antes de llegar.', mostrar: [calcular(8)], muestra: ['desborda', 'desborda.grande'] }
			],
			retos: [
				{
					titulo: 'Hasta el borde', texto: 'Llena la pila del todo sin que se desborde.', limite: 1,
					pista: 'Cuenta los marcos que caben. Cada número, desde el que pides hasta el 1, ocupa uno.', solucion: [calcular(6)],
					logrado: ({ modelo, pasos }) => Boolean(modelo.pedido?.respuesta) && pasos.at(-1).cuenta.altura === TOPE
				},
				{
					titulo: 'Más allá del tope', texto: 'Consigue el factorial de 8, que con recursión no cabe en esta pila.', preparar: [calcular(8)], limite: 1,
					pista: 'Hay una forma que no apila nada.', solucion: [bucle(8)], logrado: ({ modelo }) => modelo.pedido?.respuesta?.v === 40320
				}
			],
			casosLimite: [[calcular(0), calcular(1), calcular(2), bucle(0), bucle(1), calcular(6), calcular(7), bucle(9), ['sinBase', {}], calcular(3)]]
		},

		fibonacci: {
			titulo: 'Fibonacci',
			resumen: 'Cada llamada hace otras dos, y muchas repiten lo mismo. Apuntar los resultados lo evita.',
			modelo: Fibonacci,
			dibujar: fibonacci.dibujar,
			vistas: { lado: { titulo: 'Árbol y pila', dibujar: fibonacci.dibujar }, columna: { titulo: 'En columna', dibujar: fibonacci.dibujarEnColumna } },
			vistaMovil: 'columna',
			estados: ['activo', 'nuevo', 'encontrado'],
			contadores: { ...ALTURA, repetidas: 'Llamadas repetidas', lecturas: 'Consultas al cuaderno', calculos: 'Sumas' },
			costes: [
				{ operacion: 'Sin apuntar nada', medio: '2ⁿ', peor: '2ⁿ', porque: 'Cada llamada hace otras dos. Como una de ellas es más corta, no llega a doblarse: con cada puesto, las llamadas se multiplican por 1,6 más o menos.' },
				{ operacion: 'Con un cuaderno', medio: 'n', peor: 'n', porque: 'Cada puesto se calcula una sola vez.' }
			],
			memoria: 'como mucho hay tantos marcos a la vez como indica el puesto, aunque las llamadas sean muchísimas más. El cuaderno añade una casilla por puesto.',
			operaciones: {
				calcular: { titulo: 'Calcular', principal: true, campos: [puesto], ayuda: 'Sin apuntar ningún resultado' },
				recordar: { titulo: 'Con cuaderno', campos: [puesto], ayuda: 'Apunta cada resultado para no repetirlo' }
			},
			reglas: [
				{
					texto: 'La pila es el camino que va de la primera llamada a la que está en marcha.',
					revisar: m => culpables(m.marcos.filter((marco, i) => (i === 0 ? marco.nodo !== m.raiz : !m.marcos[i - 1].nodo.hijos.includes(marco.nodo))))
				},
				{
					texto: 'Cada llamada terminada vale la suma de las dos que hizo.',
					revisar: m => culpables(m.hechas().filter(({ valor, hijos }) => valor !== null && hijos.length === 2 && valor !== hijos[0].valor + hijos[1].valor))
				}
			],
			escenarios: [
				{ titulo: 'El puesto 5, sin apuntar nada', texto: 'La serie es 0, 1, 1, 2, 3, 5. Mira cuántas veces se calcula lo mismo.', mostrar: [calcular(5)], muestra: ['fib.encarga', 'fib.suma', 'fib.repetido', 'fib.fin'] },
				{ titulo: 'El puesto 5, con un cuaderno', texto: 'Cada resultado se apunta y las ramas repetidas desaparecen.', preparar: [calcular(5)], mostrar: [recordar(5)], muestra: ['memo.apunta', 'memo.mira', 'memo.fin'] },
				{ titulo: 'Un puesto más', texto: 'Solo se sube del 5 al 6. ¿Cuántas llamadas más hacen falta?', preparar: [calcular(5)], mostrar: [calcular(6)], muestra: ['fib.repetido', 'fib.fin'] },
				{ titulo: 'Un puesto bajo', texto: 'Con el 3 todavía no se repite nada.', mostrar: [calcular(3)], muestra: ['fib.base', 'fib.otroBase', 'fib.finPoco'] }
			],
			retos: [
				{
					titulo: 'Sin derrochar', texto: 'Calcula el puesto 6 con menos de 15 llamadas.', limite: 1,
					pista: 'Sin apuntar nada hacen falta 25.', solucion: [recordar(6)], logrado: ({ modelo, pasos }) => modelo.raiz.n === 6 && pasos.at(-1).cuenta.llamadas < 15
				},
				{
					titulo: 'Nueve justas', texto: 'Haz un cálculo que gaste exactamente 9 llamadas.', limite: 1,
					pista: 'Hay dos soluciones: una con cuaderno y otra sin él.', solucion: [calcular(4)], logrado: ({ pasos }) => pasos.at(-1).cuenta.llamadas === 9
				}
			],
			casosLimite: [[0, 1, 2, 3, 4].flatMap(n => [calcular(n), recordar(n)])]
		},

		hanoi: {
			titulo: 'Torres de Hanói',
			resumen: 'Llevar una torre a otro poste, disco a disco. La pila recuerda por dónde iba cada encargo.',
			modelo: Hanoi,
			dibujar: hanoi.dibujar,
			vistas: {
				lado: { titulo: 'Postes y pila', dibujar: hanoi.dibujar }, columna: { titulo: 'En columna', dibujar: hanoi.dibujarEnColumna }, postes: { titulo: 'Solo los postes', dibujar: hanoi.dibujarSoloPostes }
			},
			vistaMovil: 'columna',
			estados: ['activo', 'comparando', 'encontrado', 'error'],
			leyenda: { activo: 'El encargo en marcha, o el disco que se acaba de mover', comparando: 'El disco del que se habla', encontrado: 'En su sitio, o listo para moverse', error: 'No se puede poner ahí' },
			contadores: ALTURA,
			costes: [{ operacion: 'Llevar una torre de n discos', medio: '2ⁿ', peor: '2ⁿ', porque: 'Con un disco más hay que llevar dos veces la torre de antes. Los movimientos exactos son 2ⁿ menos uno.' }],
			memoria: 'un marco por disco, aunque los movimientos sean muchísimos más.',
			parametros: { discos: { titulo: 'Discos', min: 1, max: 5, inicial: 3 } },
			operaciones: {
				resolver: { titulo: 'Resolver', principal: true, frecuencia: 4, ayuda: 'Desde el principio, llamada a llamada' },
				movimientos: { titulo: 'Solo los movimientos', ayuda: 'Desde el principio, sin dibujar la pila' },
				mover: { titulo: 'Mover', frecuencia: 12, campos: [poste('de', 'Desde', ['A', 'B', 'C']), poste('a', 'Hasta', ['C', 'B', 'A'])], ayuda: 'Pasa el disco de arriba. También se pueden tocar las letras de los postes.' },
				pista: { titulo: 'Pista', frecuencia: 9, ayuda: 'Qué movimiento toca ahora, y por qué' },
				reiniciar: { titulo: 'Volver a empezar', frecuencia: 1 }
			},
			reglas: [
				{ texto: 'Ningún disco está sobre otro más pequeño.', revisar: m => culpables(POSTES.flatMap(p => m.postes[p].filter((disco, i, torre) => i > 0 && torre[i - 1].v < disco.v))) },
				{ texto: 'Cada marco pide algo más pequeño que el de debajo.', revisar: m => culpables(m.marcos.filter((marco, i) => i > 0 && marco.n >= m.marcos[i - 1].n)) }
			],
			escenarios: [
				{ titulo: 'Tres discos', texto: 'Para mover el grande hay que quitar los de encima: el mismo problema, más pequeño.', mostrar: [['resolver', {}]], muestra: ['hanoi.despeja', 'hanoi.base', 'hanoi.vuelveMueve', 'hanoi.monta', 'hanoi.fin'] },
				{ titulo: 'Cuatro discos', texto: 'Solo los movimientos: siete para despejar, uno para el grande y otros siete para montar.', parametros: { discos: 4 }, mostrar: [['movimientos', {}]], muestra: ['corto.primero', 'corto.despeja', 'corto.mayor', 'corto.monta', 'corto.fin'] },
				{ titulo: 'A mano', texto: 'Un disco solo cabe en un poste vacío o encima de otro mayor.', mostrar: mover('AC', 'AC', 'AB', 'CB'), muestra: ['mover.va', 'mover.noCabe', 'mover.encima'] },
				{ titulo: 'Una pista', texto: 'La partida va por la mitad. ¿Qué toca? Se razona desde el disco mayor.', preparar: mover('AC', 'AB'), mostrar: [['pista', {}], ...mover('CB'), ['pista', {}]], muestra: ['pista.mayor', 'pista.antes', 'pista.ahora'] }
			],
			retos: [
				{
					titulo: 'Tres discos en siete', texto: 'Lleva la torre al poste C en siete movimientos, usando solo Mover.', limite: 7,
					pista: 'El primero va directo al poste C. Antes de mover el 3, los otros dos tienen que estar juntos en el B.', solucion: mover('AC', 'AB', 'CB', 'AC', 'BA', 'BC', 'AC'),
					logrado: ({ modelo, operaciones }) => modelo.postes.C.length === 3 && operaciones.every(o => o === 'mover')
				},
				{
					titulo: 'Libera al grande', texto: 'Con cuatro discos, coloca el 4 en el poste C en ocho movimientos, usando solo Mover.', parametros: { discos: 4 }, limite: 8,
					pista: 'Los otros tres tienen que esperar juntos en el poste B. Eso ya son siete movimientos.', solucion: mover('AB', 'AC', 'BC', 'AB', 'CA', 'CB', 'AB', 'AC'),
					logrado: ({ modelo, operaciones }) => modelo.postes.C[0]?.v === 4 && operaciones.every(o => o === 'mover')
				}
			],
			casosLimite: [
				[...mover('AC', 'AB', 'CB', 'AC', 'BA', 'BC', 'AC'), ['pista', {}], ...mover('AC', 'CC', 'CA'), ['resolver', {}], ['reiniciar', {}]],
				[...mover('AB', 'BC', 'AB', 'CB', 'AC', 'BA', 'BC', 'AC'), ['movimientos', {}]],
				...[1, 2, 5].map(discos => ({ parametros: { discos }, acciones: [['pista', {}], ['resolver', {}], ['movimientos', {}], ...mover('CB'), ['pista', {}]] }))
			]
		}
	}
});
