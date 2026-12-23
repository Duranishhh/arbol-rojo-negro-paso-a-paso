export default {
	idea: 'Por delante pasan millones de cosas y solo puedes apuntar unas pocas. Aun así, ninguna que salga mucho se te escapa.',
	analogia: 'Como una sala en la que cada persona discute con otra de distinto partido y las dos se marchan. Si un partido tiene más de la mitad de la gente, no hay contrarios para todos, y al final los que quedan dentro son suyos.',
	partes: [
		['Flujo', 'Lo que va llegando, de una en una. Aquí son letras; en la realidad, palabras buscadas, productos o direcciones.'],
		['Contador', 'Una letra y su cuenta. Hay muy pocos, y son siempre los mismos por largo que sea el flujo.'],
		['Frecuente', 'La que sale más veces que el límite: por ejemplo, más de un tercio de todas.'],
		['Grupo anulado', 'En Mayoría y en Misra-Gries: letras distintas que se descuentan juntas.'],
		['Cuenta heredada', 'En Space-Saving: lo que ya marcaba el contador cuando cambió de dueña. Se dibuja con una interrogación, porque no se sabe de quién es.'],
		['Segunda vuelta', 'Releer el flujo contando solo las letras que tienen contador, para saber cuáles son frecuentes de verdad. Solo se puede hacer si el flujo se puede volver a leer, como un archivo.']
	],
	usos: [
		'Encontrar, en un nodo de internet por el que pasa todo, las pocas conexiones que se comen casi todo el tráfico.',
		'Saber qué es lo más buscado o lo más vendido en este momento, sin guardar cada búsqueda ni cada venta.',
		'En las bases de datos, descubrir qué valores se repiten mucho en una tabla enorme para elegir cómo leerla.'
	],
	evitar: [
		'Si hacen falta las cuentas exactas de todo: entonces hay que contar cada cosa, con una tabla hash.',
		'Si interesan las cosas raras: las que salen poco son justo las que se olvidan.',
		'Si lo que importa es lo de la última hora: estos contadores cuentan desde el principio.'
	],
	errores: [
		'Dar por buenas las candidatas sin comprobarlas. Si ninguna letra es frecuente, los contadores se quedan igualmente con alguna.',
		'Leer las cuentas como si fueran exactas. En Misra-Gries pueden quedarse cortas y en Space-Saving pueden pasarse.',
		'En Misra-Gries, darle a la que acaba de llegar el contador que ella misma ha dejado libre.',
		'Confundir la mayoría con la más repetida. Con 4 de 10 se puede ser la más repetida sin tener mayoría, y entonces Mayoría puede señalar a otra.'
	]
};
