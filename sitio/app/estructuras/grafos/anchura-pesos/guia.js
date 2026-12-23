export default {
	idea: 'Si los pesos son enteros pequeños, se puede saber en qué sitio espera cada vértice sin ordenar nada: sale siempre el más cercano, como en Dijkstra, pero más barato.',
	analogia: 'Como repartir el correo en casilleros numerados: cada carta va directa al suyo, sin compararla con las demás, y luego se vacían en orden.',
	partes: [
		['Peso', 'Lo que cuesta recorrer una arista. Aquí es un entero pequeño y nunca negativo. Las de peso 0 se dibujan a trazos: por ellas se pasa gratis.'],
		['Distancia', 'Lo que suma el mejor camino encontrado desde el origen. Está junto a cada vértice, y empieza en infinito (∞).'],
		['Ficha', 'Lo que espera: un vértice y la distancia con la que entró.'],
		['Bicola', 'Para pesos 0 y 1. Es una cola con dos entradas: con peso 0 se entra por el frente y con peso 1, por el final. Nunca contiene más de dos distancias distintas a la vez.'],
		['Cubetas', 'Para pesos enteros hasta un máximo. Hay una por cada distancia que puede estar esperando, y al llegar a la última se vuelve a la primera.'],
		['Turno', 'La cubeta que se está vaciando: la de los más cercanos.'],
		['Ficha vieja', 'La que se queda atrás cuando su vértice encuentra un camino mejor. Se tira al salir.'],
		['Arista gruesa', 'Por donde se llega ahora a ese vértice.']
	],
	memoria: 'una distancia por vértice y las fichas que esperan. Con cubetas, además, las propias cubetas: una más que el peso máximo.',
	usos: [
		'Rutas con el menor número de transbordos: seguir en la misma línea pesa 0 y cambiar pesa 1.',
		'Laberintos en los que se quiere girar poco o romper pocos muros.',
		'Mapas de juegos en los que cada terreno cuesta unos pocos puntos de movimiento.'
	],
	evitar: [
		'Si los pesos tienen decimales o son muy grandes: harían falta demasiadas cubetas. Para eso está Dijkstra con un montículo.',
		'Si todas las aristas pesan lo mismo: basta un recorrido en anchura con una cola normal.',
		'Si hay pesos negativos: una distancia definitiva podría ser falsa.'
	],
	errores: [
		'Meter siempre por el final. La bicola se desordena y salen distancias equivocadas.',
		'Dar la distancia por definitiva al entrar. Solo lo es al salir: antes aún puede aparecer un camino mejor.',
		'No tirar las fichas viejas, y repetir trabajo.',
		'Reservar una cubeta menos: hace falta una más que el peso máximo, o dos distancias acabarían mezcladas.'
	]
};
