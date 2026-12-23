export default {
	idea: 'Una pila que, además, sabe en todo momento cuál es su valor más pequeño, sin tener que buscarlo.',
	analogia: 'Como un montón de facturas en el que, al dejar cada una, escribes en una esquina el importe más bajo que hay hasta ahí. Quitas la de arriba y la siguiente ya tiene escrita la respuesta.',
	partes: [
		['Cima', 'El último valor que entró. Es el único que puede salir.'],
		['Mínimo', 'El menor de todos los que están dentro. Puede estar en cualquier sitio de la pila.'],
		['Apunte', 'Una copia de un valor, guardada para no tener que buscarlo. En el dibujo van en azul.'],
		['Pila auxiliar', 'Una segunda pila donde solo hay apuntes. El de arriba es siempre el mínimo actual, y debajo esperan los que lo fueron antes.'],
		['La línea discontinua', 'Une cada apunte de la auxiliar con el valor del que es copia.']
	],
	costes: [
		{ operacion: 'Apilar', medio: '1', peor: '1', porque: 'Como mucho, una comparación más que en una pila normal.' },
		{ operacion: 'Desapilar', medio: '1', peor: '1' },
		{ operacion: 'Ver el mínimo', medio: '1', peor: '1', porque: 'Está siempre en el mismo sitio: arriba, entre los apuntes.' },
		{ operacion: 'Buscarlo sin apuntes', medio: 'n', peor: 'n', porque: 'Hay que mirar todos los valores cada vez que se pregunta.' }
	],
	usos: [
		'Una cola que también sepa su mínimo: se hace con dos pilas como esta.',
		'El valor más bajo de los últimos siete días, calculado día a día sin volver a mirar toda la semana.',
		'Preguntas de entrevista de trabajo: es un clásico, y casi siempre cae el caso de los repetidos.'
	],
	evitar: [
		'Si hay que sacar el menor, y no solo verlo: para eso está el montículo.',
		'Si el mínimo se pide muy de vez en cuando: quizá compense buscarlo y no guardar apuntes.'
	],
	errores: [
		'Guardar un único mínimo para toda la pila. Cuando ese valor sale, no hay forma de saber cuál era el anterior.',
		'En la auxiliar, apuntar solo los que son menores y olvidarse de los iguales. Es lo que enseña la variante con fallo.',
		'Desapilar y olvidarse de quitar el apunte de la auxiliar.',
		'Comparar el que llega con el de la cima, y no con el mínimo.'
	]
};
