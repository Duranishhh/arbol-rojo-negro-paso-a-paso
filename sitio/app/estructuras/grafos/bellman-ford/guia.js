export default {
	idea: 'Se repasan todas las aristas una y otra vez, corrigiendo distancias, hasta que ninguna se puede bajar.',
	analogia: 'Como un rumor de precios entre vecinos: cada uno le cuenta al siguiente cuánto cuesta llegar hasta él. Cuando en una ronda completa nadie corrige nada, todos saben ya el mejor precio.',
	partes: [
		['Peso', 'Lo que cuesta recorrer una arista. Aquí puede ser negativo: un descuento, una ganancia, energía que se recupera.'],
		['Distancia', 'Lo que suma el mejor camino encontrado desde el origen. Empieza en infinito, solo puede bajar y no es definitiva hasta el final.'],
		['Viene de', 'El vértice anterior en ese camino. Con eso basta para reconstruirlo entero.'],
		['Lista de aristas', 'Todas las aristas, en un orden cualquiera pero fijo. No hace falta saber quién es vecino de quién.'],
		['Relajar una arista', 'Probar si por ella se llega a su destino con menos de lo apuntado y, si es así, corregirlo.'],
		['Pasada', 'Un repaso de la lista entera. Bastan tantas como vértices menos una.'],
		['Ciclo que resta', 'Una vuelta cuyos pesos suman menos de cero, también llamada ciclo negativo. Si se puede llegar a ella, hay distancias que bajan sin fin.']
	],
	costes: [
		{ operacion: 'Distancias a todos', mejor: 'V + A', medio: 'V·A', peor: 'V·A', porque: 'Cada pasada mira todas las aristas, y puede haber tantas pasadas como vértices. Con un orden afortunado, la primera lo resuelve todo y la segunda lo confirma.' },
		{ operacion: 'Encontrar el ciclo que resta', medio: 'V', peor: 'V', porque: 'Una vez detectado, se va hacia atrás hasta repetir un vértice.' },
		{ operacion: 'Leer un camino en la tabla', mejor: '1', medio: 'V', peor: 'V', porque: 'Un paso atrás por cada arista del camino.' }
	],
	memoria: 'una fila de la tabla por vértice, además de la lista de aristas.',
	usos: [
		'Caminos en los que algunos tramos dan en vez de quitar: descuentos, primas o energía recuperada.',
		'Encaminamiento en redes: en el protocolo RIP cada aparato solo habla con sus vecinos y va corrigiendo distancias.',
		'Detectar cambios de moneda que, dando una vuelta, devuelven más dinero del que se puso: son ciclos que restan.'
	],
	evitar: [
		'Si ningún peso es negativo: Dijkstra obtiene lo mismo con mucho menos trabajo.',
		'Si el grafo no tiene ciclos: siguiendo un orden topológico basta con mirar cada arista una vez, aunque haya pesos negativos.'
	],
	errores: [
		'Creer que siempre hacen falta todas las pasadas. Si en una no cambia nada, se puede parar.',
		'Olvidar la pasada de comprobación: sin ella, un ciclo que resta deja distancias falsas sin avisar.',
		'Pensar que detecta cualquier ciclo que reste. Solo ve los que se alcanzan desde el origen.',
		'Dar por hecho que la arista que falla en la comprobación está en el ciclo. Puede venir después de él.',
		'Usarlo con aristas de doble sentido y peso negativo: ir y volver por una de ellas ya es un ciclo que resta.',
		'Sumar un peso a una distancia infinita guardada como un número enorme: puede parecer un camino de verdad.'
	]
};
