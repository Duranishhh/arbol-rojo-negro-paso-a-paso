import { definir, numero, presente, lista, texto } from '../../../nucleo/definir.js';
import { ListaOrdenada, Polinomio, PATRON_POLINOMIO, potencia } from './modelo.js';
import { valoresEnFila, valoresEnColumna, polinomioEnFila, polinomioEnColumna } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const terminos = (...pares) => pares.map(([coeficiente, exponente]) => ['agregar', { coeficiente, exponente }]);
const exponente = { min: 0, max: 9 };

/** Un polinomio corto escrito como lo escribiría una persona. */
function proponerPolinomio(m, azar) {
	const exponentes = [...new Set(Array.from({ length: 3 }, () => azar.entre(0, 6)))].sort((x, y) => y - x);
	return exponentes.map((e, i) => {
		const signo = azar.real() < 0.35 ? '-' : i > 0 ? '+' : '';
		return `${signo}${i > 0 ? ' ' : ''}${azar.entre(2, 9)}${e === 0 ? '' : e === 1 ? 'x' : potencia(e)}`;
	}).join(' ');
}

const caminoCompleto = {
	texto: 'Desde la cabeza se llega a todos los nodos.',
	revisar: m => m.nodos.length === m.tamano
};

export default definir({
	id: 'lista-ordenada',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'descartado', 'error'],
	variantes: {
		simple: {
			titulo: 'De valores',
			estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'descartado'],
			resumen: 'De menor a mayor. Los repetidos quedan juntos, por orden de llegada.',
			modelo: ListaOrdenada,
			dibujar: valoresEnFila,
			vistas: { fila: { titulo: 'En fila', dibujar: valoresEnFila }, columna: { titulo: 'En columna', dibujar: valoresEnColumna } },
			vistaMovil: 'columna',
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Entra directamente en su sitio' },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.nodos.map(n => n.v))] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.nodos.map(n => n.v))], ayuda: 'Quita el primer nodo con ese valor' },
				mezclar: {
					titulo: 'Mezclar con otra', ayuda: 'Junta esta lista con otra ordenada. Si la escribes desordenada, se ordena antes de empezar.',
					campos: [lista('otra', 'La otra lista', { maximo: 6, proponer: (m, azar) => Array.from({ length: 3 }, () => azar.entre(1, 40)).sort((x, y) => x - y) })]
				},
				quitarRepetidos: { titulo: 'Quitar repetidos' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada valor es menor o igual que el siguiente.',
					revisar: m => {
						const mal = m.nodos.filter(n => n.sig && n.v > n.sig.v);
						return mal.length === 0 || mal;
					}
				},
				caminoCompleto
			],
			costes: [
				{ operacion: 'Insertar', mejor: '1', medio: 'n', peor: 'n', porque: 'Enganchar cuesta siempre lo mismo. Lo caro es llegar al sitio.' },
				{ operacion: 'Buscar', mejor: '1', medio: 'n', peor: 'n', porque: 'Si no está, se para en el primero que es mayor: de media, a mitad de camino.' },
				{ operacion: 'Eliminar', mejor: '1', medio: 'n', peor: 'n' },
				{ operacion: 'Consultar el menor', medio: '1', peor: '1', porque: 'Está siempre en la cabeza.' },
				{ operacion: 'Mezclar dos listas', mejor: 'n', medio: 'n', peor: 'n', porque: 'Aquí n cuenta los nodos de las dos. Cada comparación coloca un nodo en su sitio definitivo.' },
				{ operacion: 'Quitar repetidos', mejor: 'n', medio: 'n', peor: 'n', porque: 'Los iguales están juntos: basta con una pasada.' }
			],
			escenarios: [
				{ titulo: 'Encontrar su sitio', texto: 'El 12 avanza hasta ver a uno mayor y se queda justo delante.', preparar: insertar(4, 9, 15, 22), mostrar: insertar(12), muestra: ['insertar.sigue', 'insertar.para', 'insertar.enMedio'] },
				{ titulo: 'Los cuatro sitios posibles', texto: 'En una lista vacía, al inicio, al final y en medio.', mostrar: insertar(5, 1, 9, 3), muestra: ['insertar.unico', 'insertar.alInicio', 'insertar.alFinal', 'insertar.enMedio'] },
				{ titulo: 'Buscar uno que no está y quitar otro', texto: 'Buscamos el 10: al ver el 14 ya se sabe que no está. Después quitamos el 14.', preparar: insertar(3, 8, 14, 21, 30), mostrar: [['buscar', { valor: 10 }], ['eliminar', { valor: 14 }]], muestra: ['buscar.mayor', 'eliminar.salta'] },
				{ titulo: 'Mezclar dos listas', texto: 'Seis nodos, un solo recorrido y ni una copia.', preparar: insertar(1, 4, 7), mostrar: [['mezclar', { otra: [2, 3, 9] }]], muestra: ['mezclar.menor', 'mezclar.resto', 'mezclar.fin'] },
				{ titulo: 'Un valor repetido', texto: 'El 8 nuevo se coloca detrás del que ya estaba. Después quitamos los repetidos.', preparar: insertar(3, 8, 20), mostrar: [...insertar(8), ['quitarRepetidos', {}]], muestra: ['insertar.igual', 'repetidos.salta'] },
				{ titulo: 'El peor caso: ya venían en orden', texto: 'Cada valor nuevo es el mayor y obliga a recorrer toda la lista.', preparar: insertar(10, 20, 30, 40), mostrar: insertar(50, 60), muestra: ['insertar.seAcaba', 'insertar.alFinal'] }
			],
			retos: [
				{
					titulo: 'No está, y lo sabes a la primera', texto: 'Busca un valor que no esté y averígualo con una sola comparación.', preparar: insertar(10, 20, 30, 40), limite: 1,
					pista: 'Hace falta que el primero ya sea mayor.', solucion: [['buscar', { valor: 5 }]],
					logrado: ({ claves, pasos }) => claves.includes('buscar.mayor') && pasos.at(-1).cuenta.comparaciones === 1
				},
				{
					titulo: 'La mezcla más barata', texto: 'Mezcla la lista con otra de tres valores haciendo solo tres comparaciones.', preparar: insertar(10, 20, 30), limite: 1,
					pista: 'Cuando una lista se acaba, el resto de la otra entra sin comparar.', solucion: [['mezclar', { otra: [40, 50, 60] }]],
					logrado: ({ modelo, claves, pasos }) => claves.includes('mezclar.fin') && modelo.tamano === 6 && pasos.at(-1).cuenta.comparaciones === 3
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['quitarRepetidos', {}], ['mezclar', { otra: [5] }], ['eliminar', { valor: 5 }]],
				[...insertar(5, 5, 5, 5), ['quitarRepetidos', {}], ['mezclar', { otra: [5, 5] }]],
				[...insertar(...Array.from({ length: 11 }, (_, i) => 11 - i)), ['mezclar', { otra: [1] }]],
				[...insertar(-3, 7), ['buscar', { valor: 9 }], ['eliminar', { valor: -3 }], ['eliminar', { valor: 7 }]]
			]
		},
		polinomio: {
			titulo: 'Polinomio',
			estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'error'],
			resumen: 'Un nodo por término, de mayor a menor exponente. Los que valen 0 no se guardan.',
			modelo: Polinomio,
			dibujar: polinomioEnFila,
			vistas: { fila: { titulo: 'En fila', dibujar: polinomioEnFila }, columna: { titulo: 'En columna', dibujar: polinomioEnColumna } },
			vistaMovil: 'columna',
			operaciones: {
				agregar: {
					titulo: 'Añadir término', principal: true, ayuda: 'Si ya hay uno con ese exponente, se suman.',
					campos: [numero('coeficiente', 'Coeficiente', { min: -99, max: 99, proponer: (m, azar) => azar.entre(1, 9) * (azar.real() < 0.35 ? -1 : 1) }), numero('exponente', 'Exponente', { ...exponente, proponer: (m, azar) => azar.entre(0, 6) })]
				},
				sumar: {
					titulo: 'Sumar otro', ayuda: 'Escríbelo seguido, por ejemplo 5x3 - 2x2 + 4. El número de detrás de la equis es el exponente.',
					campos: [texto('otro', 'Polinomio Q', { patron: PATRON_POLINOMIO, largo: 40, ayuda: 'escríbelo como 5x3 - 2x2 + 4, con exponentes del 0 al 9.', proponer: proponerPolinomio })]
				},
				consultar: { titulo: 'Consultar', campos: [numero('exponente', 'Exponente', { ...exponente, proponer: (m, azar) => azar.entre(0, 6) })], ayuda: 'Qué coeficiente tiene una potencia' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Los exponentes van de mayor a menor, sin repetirse.',
					revisar: m => {
						const mal = m.nodos.filter(n => n.sig && n.exponente <= n.sig.exponente);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Ningún término tiene coeficiente 0.',
					revisar: m => {
						const mal = m.nodos.filter(n => n.coeficiente === 0);
						return mal.length === 0 || mal;
					}
				},
				caminoCompleto
			],
			costes: [
				{ operacion: 'Añadir un término', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n es el número de términos, no el exponente más alto.' },
				{ operacion: 'Consultar un coeficiente', mejor: '1', medio: 'n', peor: 'n' },
				{ operacion: 'Sumar dos polinomios', medio: 'n', peor: 'n', porque: 'Un solo recorrido por los dos a la vez. Aquí n cuenta los términos de ambos.' }
			],
			escenarios: [
				{ titulo: 'Sumar dos polinomios', texto: 'Los términos con x² se anulan y desaparecen de la suma.', preparar: terminos([3, 4], [2, 2], [1, 0]), mostrar: [['sumar', { otro: '5x³ - 2x² + 4' }]], muestra: ['sumar.mayor', 'sumar.iguales', 'sumar.anula', 'sumar.junta', 'sumar.fin'] },
				{ titulo: 'Añadir un término en su sitio', texto: 'Se avanza mientras los exponentes sean mayores.', preparar: terminos([4, 5], [7, 3], [2, 0]), mostrar: terminos([6, 2]), muestra: ['agregar.sigue', 'agregar.para', 'insertar.enMedio'] },
				{ titulo: 'El término ya existía', texto: 'Primero se juntan en un solo nodo. Después se añade justo el contrario y desaparece.', preparar: terminos([4, 5], [7, 3], [2, 0]), mostrar: terminos([1, 3], [-8, 3]), muestra: ['agregar.igual', 'agregar.junta', 'agregar.cero', 'eliminar.salta'] },
				{ titulo: 'Preguntar por una potencia que falta', texto: 'No hay nodo con x⁴, y eso también es una respuesta.', preparar: terminos([4, 6], [7, 5], [2, 1]), mostrar: [['consultar', { exponente: 4 }]], muestra: ['consultar.falta'] }
			],
			retos: [
				{
					titulo: 'Que desaparezca', texto: 'Deja el polinomio con solo dos términos, añadiendo uno.', preparar: terminos([3, 4], [2, 2], [1, 0]), limite: 1,
					pista: 'Un término se va cuando su coeficiente llega a 0.', solucion: terminos([-2, 2]),
					logrado: ({ modelo, claves, operaciones }) => operaciones[0] === 'agregar' && claves.includes('agregar.cero') && modelo.tamano === 2
				},
				{
					titulo: 'Una suma muy corta', texto: 'Suma un polinomio que deje el resultado en un solo término.', preparar: terminos([3, 4], [2, 2], [1, 0]), limite: 1,
					pista: 'Q puede llevar los mismos términos con el signo cambiado.', solucion: [['sumar', { otro: '-3x⁴ - 2x²' }]],
					logrado: ({ modelo, claves }) => claves.includes('sumar.fin') && modelo.tamano === 1
				}
			],
			casosLimite: [
				[['consultar', { exponente: 3 }], ['sumar', { otro: '3x2 - 3x2' }], ['sumar', { otro: '2x + 1' }], ['sumar', { otro: '-2x - 1' }]],
				[...terminos([0, 3], [5, 0], [-5, 0], [4, 1]), ['consultar', { exponente: 0 }], ['consultar', { exponente: 1 }]],
				[...Array.from({ length: 10 }, (_, e) => ['agregar', { coeficiente: 99, exponente: e }]), ['sumar', { otro: '99x9 + 99x8 - 99x7' }]]
			]
		}
	}
});
