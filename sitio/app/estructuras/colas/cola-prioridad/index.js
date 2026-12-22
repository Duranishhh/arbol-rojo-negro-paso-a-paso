import { definir, numero } from '../../../nucleo/definir.js';
import { SinOrden, Ordenada, Niveles, MAXIMO, MENOS_URGENTE } from './modelo.js';
import { dibujarSinOrden, dibujarOrdenada, dibujarEnFilas, dibujarEnColumnas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...prioridades) => prioridades.map(valor => ['insertar', { valor }]);
const sacar = (veces = 1) => Array.from({ length: veces }, () => ['sacar', {}]);
const ver = ['ver', {}];
const sacarTodos = ['sacarTodos', {}];

const operaciones = maximo => ({
	insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Prioridad', { min: 1, max: maximo })], ayuda: 'Llega alguien con esa prioridad. El 1 es lo más urgente' },
	sacar: { titulo: 'Sacar', frecuencia: 5, ayuda: 'Sale la persona más urgente' },
	ver: { titulo: 'Ver a quién le toca', frecuencia: 2, ayuda: 'Dice quién es la persona más urgente, sin sacarla' },
	sacarTodos: { titulo: 'Sacar a todos', frecuencia: 1, ayuda: 'Van saliendo de más a menos urgente' }
});

const capacidad = { titulo: 'Casillas', min: 4, max: MAXIMO, inicial: MAXIMO };

// ---- Reglas -------------------------------------------------------------------

/** Quienes no están bien colocados respecto de su vecino de la izquierda. */
const descolocados = (personas, bien) => {
	const mal = personas.filter((p, i) => i > 0 && !bien(personas[i - 1], p));
	return mal.length === 0 || mal;
};

const sinHuecos = {
	texto: 'Las personas ocupan casillas seguidas, desde la 0.',
	revisar: m => m.casillas.findLastIndex(Boolean) + 1 === m.enEspera.length
};

const porLlegada = {
	texto: 'Están en el orden en que llegaron.',
	revisar: m => descolocados(m.enEspera, (a, b) => a.turno < b.turno)
};

const porPrioridad = {
	texto: 'Hacia la derecha, cada persona es igual o más urgente que la anterior.',
	revisar: m => descolocados(m.enEspera, (a, b) => a.prioridad >= b.prioridad)
};

const empatesEnOrden = {
	texto: 'Entre dos iguales, quien llegó antes está más a la derecha.',
	revisar: m => descolocados(m.enEspera, (a, b) => a.prioridad !== b.prioridad || a.turno > b.turno)
};

const cadaUnoEnSuCola = {
	texto: 'Cada persona está en la cola de su prioridad.',
	revisar: m => {
		const mal = m.colas.flatMap((cola, i) => cola.filter(p => p.prioridad !== i + 1));
		return mal.length === 0 || mal;
	}
};

const colasPorLlegada = {
	texto: 'En cada cola van por orden de llegada.',
	revisar: m => m.colas.map(cola => descolocados(cola, (a, b) => a.turno < b.turno)).find(r => r !== true) || true
};

// ---- Variantes ----------------------------------------------------------------

const sinOrden = {
	titulo: 'Sin orden',
	resumen: 'Cada uno se guarda donde haya sitio. Entrar es inmediato; para sacar hay que mirar a todos.',
	modelo: SinOrden,
	dibujar: dibujarSinOrden,
	parametros: { capacidad },
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado'],
	operaciones: operaciones(MENOS_URGENTE),
	reglas: [sinHuecos, porLlegada],
	costes: [
		{ operacion: 'Insertar', medio: '1', peor: '1', porque: 'Va a la primera casilla libre, sin comparar con nadie.' },
		{ operacion: 'Sacar', medio: 'n', peor: 'n', porque: 'Hay que mirar a todos y, después, correr a los que estaban detrás.' },
		{ operacion: 'Ver a quién le toca', medio: 'n', peor: 'n' },
		{ operacion: 'Sacar a todos', medio: 'n²', peor: 'n²', porque: 'Se busca entre todos los que quedan, una vez por cada persona.' }
	],
	memoria: 'solo el arreglo.',
	escenarios: [
		{
			titulo: 'Entrar es fácil; salir, no', texto: 'Compara cuántos pasos cuesta meter a alguien y cuántos cuesta sacarlo.',
			preparar: insertar(6, 4, 8), mostrar: [...insertar(2), ...insertar(5), ...sacar()], muestra: ['sinOrden.insertar.entra', 'sinOrden.buscar.gana', 'sinOrden.buscar.sigue', 'sinOrden.sacar.sale', 'sinOrden.sacar.corren']
		},
		{
			titulo: 'Dos con la misma prisa', texto: 'El número no decide. ¿Quién sale antes?',
			preparar: insertar(7, 3, 9, 3), mostrar: sacar(2), muestra: ['sinOrden.buscar.empate', 'sinOrden.sacar.final']
		},
		{
			titulo: 'Sacarlos a todos es ordenar', texto: 'Van saliendo de más a menos urgente. Mira cómo sube la cuenta de comparaciones.',
			preparar: insertar(5, 2, 8, 2, 6, 1), mostrar: [sacarTodos], muestra: ['sinOrden.todos.sale', 'sinOrden.todos.fin']
		},
		{
			titulo: 'Mirar también cuesta', texto: 'Saber a quién le toca, aunque no salga, obliga a recorrer la cola entera.',
			preparar: insertar(4, 7, 2, 5), mostrar: [ver], muestra: ['sinOrden.ver']
		}
	],
	retos: [
		{
			titulo: 'Llegar y salir', texto: 'Mete a alguien que salga antes que todos los que ya esperaban.', preparar: insertar(5, 3, 8, 6), limite: 2,
			pista: 'Con un 3 no basta: en los empates sale antes quien llegó primero.', solucion: [...insertar(2), ...sacar()],
			logrado: ({ modelo }) => modelo.enEspera.length === 4 && modelo.enEspera.every(p => p.turno <= 4)
		},
		{
			titulo: 'Como una cola normal', texto: 'Añade a dos personas de forma que, al sacar a todos, salgan justo en el orden en que llegaron.', preparar: insertar(4, 4), limite: 3,
			pista: 'Nadie tiene que adelantar a quien llegó antes.', solucion: [...insertar(4, 4), sacarTodos],
			logrado: ({ modelo }) => modelo.salidos.length === 4 && modelo.salidos.every((p, i) => p.turno === i + 1)
		}
	],
	casosLimite: [
		[...sacar(), ver, sacarTodos, ...insertar(5), ver, ...sacar(), ...sacar()],
		[...insertar(1, 1, 1, 1, 1, 1, 1, 1, 1), ...sacar(8), ...insertar(9)],
		[...insertar(9, 8, 7, 6, 5), sacarTodos, ...insertar(3), sacarTodos]
	]
};

const ordenada = {
	titulo: 'Ordenada',
	resumen: 'Cada uno entra directamente en su sitio. Entrar cuesta; sacar es inmediato.',
	modelo: Ordenada,
	dibujar: dibujarOrdenada,
	parametros: { capacidad },
	estados: ['comparando', 'nuevo', 'borrar', 'encontrado'],
	operaciones: operaciones(MENOS_URGENTE),
	reglas: [porPrioridad, empatesEnOrden],
	costes: [
		{ operacion: 'Insertar', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que correr a todos los que salgan antes. Si llega alguien muy urgente, a nadie.' },
		{ operacion: 'Sacar', mejor: '1', medio: '1', peor: '1', porque: 'Está siempre en la última casilla ocupada.' },
		{ operacion: 'Ver a quién le toca', mejor: '1', medio: '1', peor: '1' },
		{ operacion: 'Sacar a todos', mejor: 'n', medio: 'n', peor: 'n' }
	],
	memoria: 'solo el arreglo.',
	escenarios: [
		{
			titulo: 'Entrar cuesta; salir, no', texto: 'Justo al revés que en la versión sin orden.',
			preparar: insertar(8, 2, 6, 3), mostrar: [...insertar(5), ...sacar()], muestra: ['ordenada.insertar.corre', 'ordenada.insertar.para', 'ordenada.insertar.entra', 'ordenada.sacar']
		},
		{
			titulo: 'Detrás de sus iguales', texto: 'Ya hay dos con la misma prisa que quien llega. Tiene que ponerse detrás.',
			preparar: insertar(7, 4, 4, 1), mostrar: [...insertar(4), ...sacar(2)], muestra: ['ordenada.insertar.empate', 'ordenada.insertar.para']
		},
		{
			titulo: 'El mejor caso y el peor', texto: 'Quien llega con más prisa que nadie no molesta. Quien puede esperar los mueve a todos.',
			preparar: insertar(3, 4, 5, 6), mostrar: insertar(1, 9), muestra: ['ordenada.insertar.para', 'ordenada.insertar.tope']
		},
		{
			titulo: 'Sacarlos a todos, gratis', texto: 'Los mismos que en la versión sin orden, y ni una comparación.',
			preparar: insertar(5, 2, 8, 2, 6, 1), mostrar: [ver, sacarTodos], muestra: ['ordenada.ver', 'ordenada.todos']
		}
	],
	retos: [
		{
			titulo: 'Sin mover a nadie', texto: 'Mete a alguien sin que se corra ninguna persona.', preparar: insertar(8, 6, 4, 3), limite: 1,
			pista: 'Tiene que salir antes que todos los demás. En un empate no saldría antes.', solucion: insertar(2),
			logrado: ({ claves }) => claves.includes('ordenada.insertar.entra') && !claves.includes('ordenada.insertar.corre') && !claves.includes('ordenada.insertar.empate')
		},
		{
			titulo: 'Que se muevan todos', texto: 'Mete a alguien que empate con otra persona y, aun así, obligue a correrse a las cuatro.', preparar: insertar(2, 7, 5, 3), limite: 1,
			pista: 'Busca un empate con quien más puede esperar.', solucion: insertar(7),
			logrado: ({ claves }) => claves.includes('ordenada.insertar.tope') && claves.includes('ordenada.insertar.empate')
		}
	],
	casosLimite: [
		[...sacar(), ver, sacarTodos, ...insertar(5), ver, ...sacar(), ...sacar()],
		[...insertar(1, 1, 1, 1, 1, 1, 1, 1, 1), ...sacar(8), ...insertar(9)],
		[...insertar(9, 8, 7, 6, 5), sacarTodos, ...insertar(3), sacarTodos]
	]
};

const niveles = {
	titulo: 'Por niveles',
	resumen: 'Una cola para cada prioridad. Entrar y sacar son rápidos, pero solo sirve si hay pocas prioridades distintas.',
	modelo: Niveles,
	dibujar: dibujarEnFilas,
	vistas: { filas: { titulo: 'Colas en filas', dibujar: dibujarEnFilas }, columnas: { titulo: 'Colas en columnas', dibujar: dibujarEnColumnas } },
	vistaMovil: 'columnas',
	parametros: { niveles: { titulo: 'Niveles', min: 2, max: 5, inicial: 3 } },
	estados: ['activo', 'nuevo', 'borrar', 'encontrado', 'descartado'],
	leyenda: { activo: 'La cola que toca', descartado: 'Cola sin nadie', nuevo: 'Acaba de llegar', borrar: 'Sale, o se queda fuera', encontrado: 'Quien tiene más prisa' },
	contadores: { miradas: 'Colas miradas' },
	operaciones: operaciones(m => m.colas.length),
	reglas: [cadaUnoEnSuCola, colasPorLlegada],
	costes: [
		{ operacion: 'Insertar', medio: '1', peor: '1', porque: 'El número dice a qué cola ir, y se entra por el final.' },
		{ operacion: 'Sacar', medio: '1', peor: '1', porque: 'Como mucho se miran todas las colas. Son siempre las mismas, espere quien espere.' },
		{ operacion: 'Ver a quién le toca', medio: '1', peor: '1' },
		{ operacion: 'Sacar a todos', medio: 'n', peor: 'n' }
	],
	memoria: 'una cola por cada prioridad posible, aunque esté vacía.',
	escenarios: [
		{
			titulo: 'Urgencias con tres niveles', texto: 'Quien llega va directo a su cola, y se atiende desde la 1.',
			preparar: insertar(3, 2, 3, 2), mostrar: [...insertar(2), ...sacar()], muestra: ['niveles.insertar.entra', 'niveles.buscar.vacia', 'niveles.sacar']
		},
		{
			titulo: 'Llegó antes que nadie y sigue esperando', texto: 'Ana no tiene prisa, y siempre aparece alguien que sí.',
			preparar: insertar(3, 1), mostrar: [...sacar(), ...insertar(2), ...sacar(), ...insertar(1), ...sacar()], muestra: ['niveles.sacar', 'niveles.insertar.vacia']
		},
		{
			titulo: 'Sacarlos a todos', texto: 'Basta con recoger las colas de la 1 a la 4: quedan en orden sin comparar a nadie.', parametros: { niveles: 4 },
			preparar: insertar(3, 2, 4, 2, 4, 1), mostrar: [sacarTodos], muestra: ['niveles.todos.cola', 'niveles.todos.fin']
		},
		{
			titulo: 'Las primeras colas, vacías', texto: 'Para saber a quién le toca hay que mirar alguna cola más, pero nunca más de cinco.', parametros: { niveles: 5 },
			preparar: insertar(5, 4, 4), mostrar: [ver], muestra: ['niveles.buscar.vacia', 'niveles.ver']
		}
	],
	retos: [
		{
			titulo: 'El camino más largo', texto: 'Consigue que para sacar a alguien haya que mirar las tres colas.', preparar: insertar(3, 1), limite: 2,
			pista: 'Las dos primeras tienen que estar vacías.', solucion: sacar(2),
			logrado: ({ claves }) => claves.filter(c => c === 'niveles.buscar.vacia').length === 2 && claves.at(-1) === 'niveles.sacar'
		},
		{
			titulo: 'Entre Blas y Ana', texto: 'Mete a alguien y saca a todos: tiene que salir después de Blas y antes que Ana.', preparar: insertar(3, 1, 3), limite: 2,
			pista: 'La cola 2 está vacía.', solucion: [...insertar(2), sacarTodos],
			logrado: ({ modelo }) => modelo.salidos.map(p => p.turno).join() === '2,4,1,3'
		}
	],
	casosLimite: [
		[...sacar(), ver, sacarTodos, ...insertar(3), ver, ...sacar(), ...sacar()],
		[...insertar(1, 1, 1, 1, 1, 1, 1, 1, 1), ...sacar(8), ...insertar(2)],
		[...insertar(7, 3), sacarTodos]
	]
};

export default definir({
	id: 'cola-prioridad',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'descartado'],
	leyenda: { activo: 'Se mira o se mueve ahora', nuevo: 'Acaba de llegar', borrar: 'Sale, o se queda fuera', encontrado: 'Quien tiene más prisa' },
	variantes: { sinOrden, ordenada, niveles }
});
