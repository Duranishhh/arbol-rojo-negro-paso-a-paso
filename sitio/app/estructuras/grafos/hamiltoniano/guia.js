export default {
	idea: 'Pasar por todos los vértices una sola vez y volver al principio. Si cada viaje tiene un precio, además se busca la vuelta más barata.',
	analogia: 'Como un cartero que quiere pasar una vez por cada pueblo y dormir en casa. Se va por un camino y, si no lleva a ninguna parte, se vuelve al último cruce y se prueba otro.',
	partes: [
		['Ciclo hamiltoniano', 'Una vuelta que pasa una sola vez por cada vértice y termina donde empezó.'],
		['Camino hamiltoniano', 'Lo mismo, pero sin tener que volver.'],
		['Vuelta atrás', 'Quitar lo último que se añadió al camino para probar otra cosa. Se deshace lo menos posible.'],
		['Poda', 'Abandonar un camino a medias porque ya cuesta tanto como la mejor ruta conocida. Con él se descartan de golpe todos los que empiezan igual.'],
		['Vecino más cercano', 'Una regla rápida: ir siempre a la ciudad sin visitar más barata. Da una ruta aceptable, no siempre la mejor.']
	],
	memoria: 'el camino y, por cada vértice que hay en él, los vecinos ya probados.',
	usos: [
		'Rutas de reparto y de recogida.',
		'El orden en que una máquina taladra o suelda los puntos de una placa.',
		'Recorrer un tablero de ajedrez con un caballo sin repetir casilla.',
		'Ordenar trozos de ADN según cuánto se solapan unos con otros.'
	],
	evitar: ['Con muchas ciudades, si se exige la mejor ruta por este método. Con 15 ya hay más de 43 000 millones de vueltas distintas. Se usan métodos más finos o se acepta una ruta buena.'],
	errores: [
		'Confundirlo con el recorrido euleriano, que pasa una vez por cada arista. Para ese basta con mirar cuántas aristas tiene cada vértice; para este no se conoce ningún atajo parecido.',
		'Creer que la regla del vecino más cercano da la ruta más barata. La última vuelta a casa puede salir carísima.',
		'Pensar que, si todos los vértices tienen varias aristas, tiene que haber ciclo. El grafo de Petersen tiene tres en cada uno y no lo hay.',
		'Creer que hacen falta muchas aristas. Si cada vértice está unido al menos a la mitad del total, con tres vértices o más, hay ciclo seguro; pero también puede haberlo con muchas menos.',
		'Al volver atrás, olvidar dejar libre el vértice que se quita: otro camino puede necesitarlo.',
		'Dar por buena una ruta que pasa por todos sin mirar si desde el último se puede volver al primero.',
		'Esperar un método rápido para todos los casos. Nadie lo conoce, y se cree que no existe.'
	]
};
