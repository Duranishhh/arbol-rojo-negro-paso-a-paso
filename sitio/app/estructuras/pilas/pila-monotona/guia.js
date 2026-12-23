export default {
	idea: 'Se guardan solo los valores que aún importan. Cada uno que llega echa a los que ha dejado sin nada que hacer.',
	analogia: 'Como una fila de personas mirando a la derecha: cada una quiere saber quién es la primera más alta que ella. En cuanto llega alguien alto, los bajitos que esperaban ya tienen respuesta y se van.',
	partes: [
		['Barras', 'Los valores de la fila: cuanto mayor es el valor, más alta es la barra. Las que solo tienen el borde punteado ya no hay que tenerlas en cuenta.'],
		['Monótona', 'Que va siempre en el mismo sentido. Aquí, de la base a la cima, o del frente al final, los valores nunca aumentan.'],
		['Siguiente mayor', 'El primero que llega después de un valor y lo supera. No es el más grande de todos, sino el más cercano.'],
		['Pila', 'Guarda a los que todavía esperan a su siguiente mayor. El menor está en la cima, así que se resuelve primero.'],
		['Ventana', 'Un tramo de la fila de tamaño fijo. Con cada llegada avanza una posición: entra uno y sale el más antiguo.'],
		['Bicola', 'Una fila en la que se puede añadir y quitar por los dos extremos. Aquí se entra siempre por el final. Por el frente salen los que se quedan fuera de la ventana; por el final, los que han sido superados.'],
		['Posición', 'El sitio de cada valor en la fila. Se guarda junto al valor para saber dónde anotar su respuesta o cuándo sale de la ventana.']
	],
	usos: [
		'Saber cuántos días hay que esperar a que haga más calor que hoy.',
		'El precio más alto de los últimos treinta días, actualizado cada día.',
		'Encontrar el mayor rectángulo que cabe debajo de unas barras.',
		'Suavizar o vigilar medidas que llegan sin parar, como las de un sensor.'
	],
	evitar: [
		'Si hay que preguntar por tramos cualesquiera, y no por una ventana que solo avanza: para eso están el árbol de segmentos o la tabla dispersa.',
		'Si más tarde harán falta los valores descartados: aquí ya no están.'
	],
	errores: [
		'Pensar que es lento porque una llegada puede echar a muchos. Cada valor entra una vez y sale como mucho una vez, así que en total el trabajo crece igual que la fila.',
		'Guardar solo los valores, sin su posición. No se sabría dónde anotar la respuesta ni cuándo sale cada uno de la ventana.',
		'Olvidarse de quitar del frente el que se ha quedado fuera de la ventana: se daría por máximo un valor que ya no está.',
		'Confundir los empates. Si se busca uno mayor, un valor igual no sirve de respuesta.',
		'Olvidarse de los que siguen en la pila al acabar la fila: son los que no tienen siguiente mayor.'
	]
};
