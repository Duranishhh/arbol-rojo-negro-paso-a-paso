export default {
	idea: 'Se busca el camino más barato probando antes por donde parece más corto: cuenta lo ya recorrido y, además, lo que se calcula que falta.',
	analogia: 'Como andar por una ciudad desconocida viendo a lo lejos la torre a la que vas. Las calles pueden dar rodeos, pero no empezarías caminando en sentido contrario.',
	partes: [
		['Recorrido', 'Lo que cuesta llegar desde la salida por el mejor camino conocido. Entrar en una casilla cuesta 1, y 3 si hay arena. En los libros suele llamarse g.'],
		['Estimado', 'Lo que falta hasta la meta contando solo columnas y filas, como si no hubiera nada en medio. Es la heurística; en los libros, h.'],
		['Suma', 'Recorrido más estimado: el número que decide a quién le toca. En los libros, f.'],
		['En espera', 'Casillas descubiertas que aún no han salido, ordenadas de menor a mayor número. Es una cola de prioridad.'],
		['Flecha', 'Lleva a la casilla por la que pasa su mejor camino.'],
		['Arena', 'Casillas amarillas. Se pueden pisar, pero salen caras.']
	],
	costes: [
		{ operacion: 'Buscar un camino', medio: 'n log n', peor: 'n log n', porque: 'Con n casillas. En el peor caso salen todas, igual que con Dijkstra. Con la estimación exagerada, además, alguna puede salir más de una vez. La estimación no baja esa cota, pero en la práctica suelen salir muchas menos.' },
		{ operacion: 'Estimar lo que falta', medio: '1', peor: '1', porque: 'Dos restas. Si la estimación fuera lenta de calcular, se perdería lo ganado.' }
	],
	memoria: 'dos números y una flecha por casilla descubierta. En planos enormes suele ser lo primero que se agota.',
	usos: [
		'Personajes de videojuegos que rodean obstáculos.',
		'Robots y brazos mecánicos que planean sus movimientos.',
		'Rutas en un mapa, estimando con la distancia en línea recta.',
		'Puzles como el de las quince fichas, donde cada posición es un vértice.'
	],
	evitar: [
		'Si se quieren los caminos a todas partes, no a una meta: la estimación no aporta nada y basta Dijkstra.',
		'Si no hay una manera rápida de estimar lo que falta sin pasarse.'
	],
	errores: [
		'Dar por bueno el camino en cuanto la meta aparece en la espera, sin aguardar a que salga.',
		'Usar una estimación que a veces se pasa: el camino puede no ser el más barato.',
		'Contar filas y columnas cuando se puede andar en diagonal. Una diagonal avanza las dos cosas en un solo paso, así que esa cuenta se pasa.',
		'Olvidar lo recorrido y ordenar solo por lo que falta. Eso ya no es A*, es la búsqueda voraz.',
		'Creer que siempre explora poco. Si los muros engañan a la estimación, acaba mirando casi lo mismo que Dijkstra.'
	]
};
