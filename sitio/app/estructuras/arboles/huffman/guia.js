export default {
	idea: 'Si unas letras salen mucho más que otras, conviene darles códigos más cortos. Este árbol reparte los códigos de la mejor manera posible.',
	analogia: 'Como los apodos: a quien nombras a todas horas lo llamas con una sílaba, y a quien nombras una vez al año, con nombre y apellidos.',
	partes: [
		['Bit', 'Un 0 o un 1. Todo lo que guarda un ordenador está escrito así.'],
		['Peso', 'En una hoja, las veces que sale su letra. En los demás nodos, la suma de sus dos hijos.'],
		['Hojas', 'Las letras. Están solo en las puntas del árbol.'],
		['Código', 'El camino desde la raíz hasta la letra: 0 a la izquierda, 1 a la derecha.'],
		['Árboles en espera', 'Lo que queda por unir, del que menos pesa al que más. Se suelen guardar en un montículo.']
	],
	costes: [
		{ operacion: 'Contar las letras del texto', medio: 'n', peor: 'n' },
		{ operacion: 'Crear el árbol', medio: 'n log n', peor: 'n log n', porque: 'Aquí n son las letras distintas, que suelen ser pocas. Cada unión saca dos árboles de un montículo y mete uno.' },
		{ operacion: 'Codificar', medio: 'n', peor: 'n', porque: 'Lo que cuesta son los bits que se escriben. Con la tabla hecha, no hay que recorrer el árbol.' },
		{ operacion: 'Decodificar', medio: 'n', peor: 'n', porque: 'Un paso por cada bit que se lee.' }
	],
	memoria: 'un nodo por cada letra distinta y otro por cada unión. Hay una unión menos que letras.',
	usos: [
		'Los archivos ZIP y las imágenes PNG, como última etapa de la compresión.',
		'Las fotos JPEG y la música MP3, para guardar los números que quedan tras simplificar la imagen o el sonido.',
		'Cualquier formato en el que unos símbolos salgan mucho más que otros.'
	],
	evitar: [
		'Si todos los símbolos salen parecido: apenas hay ahorro y encima hay que guardar el árbol.',
		'Con textos muy cortos: el árbol que hay que enviar junto a los bits puede ocupar más que lo ahorrado.'
	],
	errores: [
		'Pensar que solo hay un árbol correcto. Con los empates salen árboles distintos y todos gastan los mismos bits.',
		'Olvidar que quien lee necesita el árbol o la tabla. Los bits solos no dicen nada.',
		'Unir siempre el árbol nuevo con la letra siguiente. Vuelve a la espera y puede que le toque más tarde.',
		'Leer el código desde la letra hacia arriba: sale del revés.',
		'Dejar sin código a un texto de una sola letra. El camino mide cero, pero hay que darle un bit.'
	]
};
