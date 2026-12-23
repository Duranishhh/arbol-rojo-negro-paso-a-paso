export default {
	idea: 'Varios árboles de tamaños 1, 2, 4, 8…, como mucho uno de cada. Juntar dos montículos es hacer una suma en binario.',
	analogia: 'Como pagar con monedas de 1, 2, 4 y 8, sin tener nunca dos iguales: en cuanto hay dos de 1, se cambian por una de 2.',
	partes: [
		['Orden', 'Cuántos hijos tiene la raíz de un árbol. El de orden 0 tiene 1 nodo, y cada orden dobla al anterior: 2, 4, 8, 16…'],
		['Columna', 'El sitio de cada orden. Tiene un árbol o ninguno, igual que una cifra binaria es 1 o 0.'],
		['Raíces', 'Arriba de cada árbol está su menor valor. El mínimo de todo el montículo es la menor de las raíces.'],
		['Hijos', 'La raíz de un árbol de orden 3 tiene tres hijos, de órdenes 2, 1 y 0. Al quitarla quedan tres árboles que ya son un montículo.']
	],
	costes: [
		{ operacion: 'Insertar', mejor: '1', medio: '1 amortizado', peor: 'log n', porque: 'La mitad de las veces no hay con quién chocar. Una cadena larga de uniones deja columnas libres, y las inserciones siguientes salen baratas.' },
		{ operacion: 'Unir dos montículos', medio: 'log n', peor: 'log n', porque: 'Una unión por columna, como mucho. En un montículo binario habría que rehacerlo entero.' },
		{ operacion: 'Consultar el mínimo', medio: 'log n', peor: 'log n', porque: 'Hay que mirar todas las raíces. Guardando un puntero a la menor sería constante.' },
		{ operacion: 'Sacar el mínimo', medio: 'log n', peor: 'log n', porque: 'Mirar las raíces y hacer una suma.' },
		{ operacion: 'Disminuir un valor', medio: 'log n', peor: 'log n', porque: 'Sabiendo en qué nodo está, solo sube por su árbol, y uno de 1024 nodos tiene 11 niveles.' },
		{ operacion: 'Eliminar uno cualquiera', medio: 'log n', peor: 'log n', porque: 'Sabiendo en qué nodo está: subirlo hasta la raíz y sacarla.' }
	],
	memoria: 'un nodo por valor, con enlaces a su padre, a su primer hijo y a su hermano.',
	usos: ['Colas de prioridad que hay que juntar: dos servidores que se reparten las tareas y uno se apaga.', 'Entender el montículo de Fibonacci, que es este mismo dejando las uniones para más tarde.'],
	evitar: ['Si nunca hay que unir dos montículos, el binario es más sencillo y suele ser más rápido.', 'Buscar un valor cualquiera: hay que mirarlos todos.'],
	errores: [
		'Creer que el mínimo está en el árbol más grande. Puede estar en la raíz de cualquiera.',
		'Al sacar la raíz, sumar sus hijos en el orden en que están: van del mayor al menor, y la suma empieza por el menor.',
		'Con tres árboles del mismo orden, unir los tres. Uno se queda en su columna y se unen los otros dos.',
		'Al disminuir un valor, olvidar que lo que sube es el valor y no el nodo. Quien guardaba un puntero a ese nodo se queda mirando otro valor.',
		'Pensar que «cola binomial» es otra estructura: es el mismo montículo con otro nombre.'
	]
};
