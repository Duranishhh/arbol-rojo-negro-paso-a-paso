export default {
	idea: 'Se avanza en círculos: primero los vecinos, después los vecinos de los vecinos.',
	analogia: 'Como una onda en el agua: llega a la vez a todo lo que está a la misma distancia.',
	partes: [
		['Cola', 'Los descubiertos que esperan turno. El primero que entra es el primero que sale.'],
		['Descubierto', 'Ya se sabe cómo llegar a él, aunque todavía no se hayan mirado sus vecinos.'],
		['Distancia', 'Cuántas aristas hay, como mínimo, desde el origen.']
	],
	costes: [{ operacion: 'Recorrer el grafo', medio: 'n', peor: 'n', porque: 'Cada vértice entra una vez en la cola y cada arista se mira una vez por cada extremo: vértices más aristas.' }],
	memoria: 'la cola y una marca por vértice.',
	usos: ['El camino con menos paradas en una red de transporte.', 'Los contactos a dos o tres saltos en una red social.', 'Rellenar una zona de un dibujo.'],
	evitar: ['Si las aristas tienen distinto peso: menos aristas no significa camino más corto. Para eso está Dijkstra.'],
	errores: ['Marcar un vértice al sacarlo de la cola en vez de al meterlo: puede entrar varias veces.', 'Usar una pila en lugar de una cola: sale otro recorrido, el de profundidad.', 'Olvidar que un grafo puede tener partes separadas.']
};
