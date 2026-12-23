export default {
	idea: 'Un árbol que separa las paredes de una escena a base de cortes. Con él se sabe, desde cualquier sitio, qué hay que pintar antes para que lo cercano tape a lo lejano.',
	analogia: 'Como un decorado de teatro. Si sabes a qué lado de cada panel estás, sabes qué paneles pueden taparte la vista y cuáles quedan al otro lado.',
	partes: [
		['Pared', 'Un segmento del plano. Si un corte la atraviesa, se parte en trozos: A se convierte en A1 y A2.'],
		['Corte', 'La recta de una pared, alargada hasta los bordes de su región. En el plano es la raya discontinua.'],
		['Delante y detrás', 'Los dos lados de un corte y las dos ramas de su nodo. Son nombres fijos: no dependen de dónde esté el observador.'],
		['Región', 'La parte del plano que le toca a un nodo. Todo lo que cuelga de él está ahí dentro.'],
		['Franja', 'Lo que ve el observador al girar sobre sí mismo. En el centro está lo que tiene de frente y en las puntas, lo de su espalda.']
	],
	costes: [
		{ operacion: 'Construir', medio: 'n²', peor: 'n³', porque: 'En cada nodo hay que mirar todas las paredes de su región, y con malos cortes salen muchos trozos. Probar todas antes de elegir cuesta todavía más.' },
		{ operacion: 'Pintar', medio: 'n', peor: 'n²', porque: 'Se pasa una vez por cada trozo. Lo malo es que los trozos pueden ser muchos más que las paredes.' },
		{ operacion: 'Saber en qué región cae un punto', medio: 'log n', peor: 'n', porque: 'Se baja por una sola rama. Si todos los cortes dejan todo al mismo lado, el árbol es tan largo como una lista.' }
	],
	memoria: 'un nodo por trozo, con dos enlaces. Los trozos suelen ser algo más que las paredes, pero con cortes muy malos pueden llegar a n².',
	usos: [
		'Juegos de los noventa como Doom y Quake: el mapa se corta una vez, al crearlo, y al jugar basta con recorrer el árbol.',
		'Saber con qué choca un personaje o una bala: se baja por el árbol en vez de mirar todas las paredes.',
		'Programas de diseño en 3D, para sumar y restar cuerpos sólidos.'
	],
	evitar: [
		'Si las paredes se mueven: el árbol deja de valer y rehacerlo es caro. Lo que se mueve se suele tratar aparte.',
		'Si la tarjeta gráfica ya compara la distancia de cada punto de la imagen, como hacen todas las actuales. Para dibujar, el orden ya casi no importa.',
		'Si solo hay puntos y no paredes: un árbol k-d es más sencillo.'
	],
	errores: [
		'Creer que el árbol depende del observador. Lo que cambia al moverse es el recorrido; el árbol es el mismo.',
		'Ordenar las paredes por distancia. Una pared larga puede tener un extremo más cerca que otra y, aun así, quedar detrás.',
		'No partir las paredes atravesadas. Una parte quedaría en el lado equivocado.',
		'Cambiar qué lado es «delante» a mitad de camino. Cada pared lo decide una vez y sus trozos lo heredan.',
		'Elegir los cortes sin mirar. Una pared que atraviesa muchas otras las parte todas, y el árbol crece.'
	]
};
