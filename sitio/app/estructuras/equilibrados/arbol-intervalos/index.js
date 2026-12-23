import { definir, texto } from '../../../nucleo/definir.js';
import { cadaNodo, reglaEquilibrio } from '../estadisticas-orden/avl-anotado.js';
import { ArbolIntervalos, comparar, FINAL, MAXIMO } from './modelo.js';
import { dibujarAlLado, dibujarDebajo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = valor => ['eliminar', { valor }];
const buscarUno = valor => ['buscarUno', { valor }];
const buscarTodos = valor => ['buscarTodos', { valor }];

/** Dos números del 0 al 30, o uno solo si es un instante. */
const INTERVALO = /^(?:[0-2]?\d|30)(?:\s*(?:-|–|,|\ba\b)\s*(?:[0-2]?\d|30))?$/;

function alAzar(azar) {
	const inicio = azar.entre(0, FINAL - 1);
	return `${inicio}–${Math.min(FINAL, inicio + azar.entre(0, 9))}`;
}

const intervalo = proponer => [texto('valor', 'Intervalo', { patron: INTERVALO, ayuda: `escribe dos números del 0 al ${FINAL}, como 15–23.`, proponer: (m, azar) => proponer(azar, m) })];
const cualquiera = intervalo(alAzar);
const guardado = intervalo((azar, m) => (m.raiz && azar.real() < 0.8 ? azar.elegir(m.valores()) : alAzar(azar)));

/** El ejemplo clásico de los libros. En este orden llena el árbol por niveles, sin girar. */
const CLASICO = insertar('16–21', '8–9', '25–30', '5–8', '15–23', '17–19', '26', '0–3', '6–10', '19–20');

const largo = v => v.split('–').reduce((inicio, fin) => fin - inicio);

export default definir({
	id: 'arbol-intervalos',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'solucion', 'descartado', 'error'],
	variantes: {
		maximos: {
			titulo: 'Con máximos',
			resumen: 'Ordenado por el inicio, y cada nodo anota hasta dónde llega su rama.',
			modelo: ArbolIntervalos,
			dibujar: dibujarAlLado,
			vistas: { alLado: { titulo: 'La recta, al lado', dibujar: dibujarAlLado }, debajo: { titulo: 'La recta, debajo', dibujar: dibujarDebajo } },
			vistaMovil: 'debajo',
			leyenda: { solucion: 'Se solapa', error: 'Se inclina demasiado' },
			contadores: { notas: 'Máximos anotados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: cualquiera },
				eliminar: { titulo: 'Eliminar', campos: guardado, frecuencia: 6 },
				buscarUno: { titulo: 'Buscar uno', ayuda: 'Uno cualquiera que se solape', campos: cualquiera },
				buscarTodos: { titulo: 'Buscar todos', ayuda: 'Todos los que se solapan', campos: cualquiera },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'El número junto a cada nodo es el máximo de su rama: el final más tardío de todos los que hay en ella.', revisar: cadaNodo((n, m) => n.nota === Math.max(...m.nodos(n).map(x => x.intervalo.fin))) },
				{
					texto: 'Leídos de izquierda a derecha, salen ordenados por su inicio.',
					revisar: m => {
						const nodos = m.nodos();
						const mal = nodos.filter((n, i) => i > 0 && comparar(nodos[i - 1].intervalo, n.intervalo) > 0);
						return mal.length === 0 || mal;
					}
				},
				reglaEquilibrio
			],
			escenarios: [
				{ titulo: 'Buscar uno que se solape', texto: 'En cada nodo, el máximo de la rama izquierda dice por qué lado seguir. Con tres nodos mirados basta.', preparar: CLASICO, mostrar: [buscarUno('22–25')], muestra: ['uno.antes', 'uno.izq', 'uno.der', 'uno.solapa'] },
				{ titulo: 'No hay ninguno', texto: 'La búsqueda llega al final sin encontrar nada, y aun así solo ha mirado tres nodos de diez.', preparar: CLASICO, mostrar: [buscarUno('11–14')], muestra: ['uno.despues', 'uno.izq', 'uno.der', 'uno.nadie'] },
				{ titulo: 'Encontrarlos todos', texto: 'Aquí puede haber que entrar en las dos ramas. Solo se salta la que seguro que no tiene ninguno.', preparar: CLASICO, mostrar: [buscarTodos('18–20')], muestra: ['todos.entraIzq', 'todos.podaIzq', 'todos.entraDer', 'todos.despues', 'todos.fin'] },
				{ titulo: 'Un giro cambia un máximo', texto: 'Entra un intervalo muy largo, los máximos suben y después el árbol gira. El que baja deja de responder por él.', preparar: insertar('20–22', '12–25', '26–27', '6–9', '15–17'), mostrar: insertar('3–29'), muestra: ['maximo.sube', 'caso.recto', 'giro.medio', 'giro.sube', 'giro.baja'] },
				{ titulo: 'Eliminar el que llegaba más lejos', texto: 'Al quitar el 25–30 nadie llega ya hasta 30, y los máximos se rehacen subiendo hasta la raíz.', preparar: CLASICO, mostrar: [eliminar('25–30')], muestra: ['eliminar.copia', 'maximo.baja'] },
				{ titulo: '¿Quién está ocupado a las 17?', texto: 'Citas de un día, varias con la misma hora de inicio. Un instante se busca igual que un intervalo.', preparar: insertar('9–18', '9–12', '19–20', '9–10', '14–15', '21–22'), mostrar: [...insertar('9–14'), buscarTodos('17')], muestra: ['bajar.empate.izq', 'bajar.empate.der', 'todos.podaIzq', 'uno.contiene', 'todos.fin'] }
			],
			retos: [
				{
					titulo: 'Un hueco en la agenda', texto: 'Busca un intervalo que dure 3 o más y no se solape con ninguno.', preparar: insertar('11–14', '2–8', '21–30', '0–4', '7–9', '19–23', '27–29', '8–12'), limite: 3,
					pista: 'Mira la recta: ¿hay algún sitio por el que se pueda bajar sin tocar ninguna barra?', solucion: [buscarUno('15–18')],
					logrado: ({ pasos }) => pasos.some(p => ['uno.nadie', 'todos.nadie'].includes(p.clave) && largo(p.datos.consulta.texto) >= 3)
				},
				{
					titulo: 'Bajar el máximo', texto: 'La raíz dice que alguien llega hasta 28. Elimina un solo intervalo para que diga 24.', preparar: insertar('14–16', '6–12', '20–24', '3–28', '10–11', '17–18', '22–23', '1–5'), limite: 1,
					pista: 'Baja desde la raíz siguiendo a los nodos que también tienen un 28.', solucion: [eliminar('3–28')], logrado: ({ modelo }) => modelo.raiz?.nota === 24
				}
			],
			casosLimite: [
				[eliminar('5–9'), buscarUno('5–9'), buscarTodos('5–9'), ...insertar('5–9', '5–9', '9–5'), buscarUno('9–12'), buscarUno('7'), buscarUno('1–2'), buscarUno('12–14'), buscarTodos('9–12'), buscarTodos('12'), buscarTodos('9'), ...insertar('7'), buscarUno('6–8'), eliminar('7'), eliminar('5–8'), eliminar('5–9'), ['vaciar', {}]],
				insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => `${i}–${i + 5}`)),
				insertar(...Array.from({ length: 10 }, (_, i) => `9–${10 + i}`)),
				[...insertar('20–22', '12–28', '26–27', '6–9', '15–17', '18–19'), buscarTodos('0–30'), eliminar('26–27')],
				[...insertar('10–12', '15–16'), buscarUno('13–14'), eliminar('10–12'), eliminar('15–16')],
				[...insertar('10–12', '4–20', '15–16', '5–6'), eliminar('10–12')],
				[...insertar('10–12', '4–20', '15–16', '2–3', '5–6'), eliminar('10–12')],
				[...insertar('5–20', '1–2', '6–8'), buscarTodos('15–16')],
				[...insertar('10–12', '4–6'), buscarUno('15–16'), buscarTodos('15–16'), buscarTodos('5')],
				insertar('20–22', '12–14', '26–30', '6–9', '15–17', '3–5'),
				[...CLASICO, buscarTodos('24–27'), eliminar('16–21'), eliminar('8–9'), eliminar('0–3')]
			]
		}
	}
});
